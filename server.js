const http = require("http");
const fs = require("fs");
const path = require("path");

const root = __dirname;
const dataFile = path.join(root, "blinkchat-data.json");
const port = Number(process.env.PORT || 4173);

const defaultState = {
  people: [
    {
      id: "user-one",
      name: "User One",
      email: "user1@gmail.com",
      initials: "UO",
      picture: "",
      color: "linear-gradient(145deg, #00a884, #53bdeb)"
    },
    {
      id: "user-two",
      name: "User Two",
      email: "user2@gmail.com",
      initials: "UT",
      picture: "",
      color: "linear-gradient(145deg, #f7b267, #25d366)"
    }
  ],
  chats: [
    {
      id: "direct-main",
      participantEmails: ["user1@gmail.com", "user2@gmail.com"],
      pinned: false,
      unreadBy: {},
      messages: [
        {
          id: "welcome",
          fromEmail: "user1@gmail.com",
          type: "text",
          text: "Welcome to BlinkChat. Choose User One on one mobile and User Two on another mobile.",
          time: "09:00"
        }
      ]
    }
  ]
};

const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8"
};

let state = loadState();
const clients = new Set();

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(dataFile, "utf8"));
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  fs.writeFileSync(dataFile, JSON.stringify(state, null, 2));
}

function sendJson(res, body, status = 200) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Origin": "*",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(self), geolocation=(self), microphone=()"
  });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 8_000_000) {
        reject(new Error("Request too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function broadcast() {
  const payload = `event: state\ndata: ${JSON.stringify(state)}\n\n`;
  clients.forEach((client) => client.write(payload));
}

function normalizeUser(user) {
  const email = String(user.email || "").trim().toLowerCase();
  const name = String(user.name || email.split("@")[0] || "User").trim();
  const initials = name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "U";

  return {
    id: `user-${email.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`,
    name,
    email,
    initials,
    picture: user.picture || "",
    color: user.color || "linear-gradient(145deg, #00a884, #53bdeb)"
  };
}

function serveFile(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
  const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
  const filePath = path.resolve(root, requested);

  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(filePath)] || "application/octet-stream",
      "Cache-Control": filePath.endsWith("index.html") ? "no-store" : "public, max-age=120",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Permissions-Policy": "camera=(self), geolocation=(self), microphone=()"
    });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    res.end();
    return;
  }

  if (req.method === "GET" && req.url === "/api/state") {
    sendJson(res, state);
    return;
  }

  if (req.method === "GET" && req.url === "/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
      "Connection": "keep-alive",
      "Access-Control-Allow-Origin": "*"
    });
    res.write(`event: state\ndata: ${JSON.stringify(state)}\n\n`);
    clients.add(res);
    req.on("close", () => clients.delete(res));
    return;
  }

  if (req.method === "POST" && req.url === "/api/state") {
    try {
      const next = await readJson(req);
      if (Array.isArray(next.people) && Array.isArray(next.chats)) {
        state = next;
        saveState();
        broadcast();
      }
      sendJson(res, { ok: true });
    } catch {
      sendJson(res, { ok: false }, 400);
    }
    return;
  }

  if (req.method === "POST" && req.url === "/api/user") {
    try {
      const body = await readJson(req);
      const user = normalizeUser(body.user || {});
      const existing = state.people.findIndex((person) => person.email === user.email);
      if (existing >= 0) {
        state.people[existing] = { ...state.people[existing], ...user };
      } else {
        state.people.unshift(user);
        state.people = state.people.slice(0, 2);
      }
      state.chats[0].participantEmails = state.people.map((person) => person.email);
      saveState();
      broadcast();
      sendJson(res, { ok: true, state });
    } catch {
      sendJson(res, { ok: false }, 400);
    }
    return;
  }

  if (req.method === "POST" && req.url === "/api/message") {
    try {
      const body = await readJson(req);
      const chat = state.chats.find((item) => item.id === body.chatId) || state.chats[0];
      if (!body.message || !body.message.id) throw new Error("Invalid message");
      if (!chat.messages.some((message) => message.id === body.message.id)) {
        chat.messages.push(body.message);
      }
      chat.unreadBy = chat.unreadBy || {};
      state.people.forEach((person) => {
        if (person.email !== body.message.fromEmail) {
          chat.unreadBy[person.email] = (chat.unreadBy[person.email] || 0) + 1;
        }
      });
      saveState();
      broadcast();
      sendJson(res, { ok: true, state });
    } catch {
      sendJson(res, { ok: false }, 400);
    }
    return;
  }

  if (req.method === "POST" && req.url === "/api/reset") {
    state = structuredClone(defaultState);
    saveState();
    broadcast();
    sendJson(res, { ok: true, state });
    return;
  }

  if (req.method === "GET") {
    serveFile(req, res);
    return;
  }

  res.writeHead(405);
  res.end("Method not allowed");
});

server.listen(port, "0.0.0.0", () => {
  console.log(`BlinkChat running at http://127.0.0.1:${port}`);
});
