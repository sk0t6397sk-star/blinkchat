const GOOGLE_CLIENT_ID = "PASTE_GOOGLE_CLIENT_ID_HERE";
const APP_VERSION = "5";
const API_ROOT = "";

const defaultPeople = [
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
];

const defaultChats = [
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
];

const appShell = document.querySelector(".app-shell");
const loginScreen = document.querySelector("#loginScreen");
const loginUserOneButton = document.querySelector("#loginUserOneButton");
const loginUserTwoButton = document.querySelector("#loginUserTwoButton");
const loginGoogleButton = document.querySelector("#loginGoogleButton");
const chatList = document.querySelector("#chatList");
const messages = document.querySelector("#messages");
const activeAvatar = document.querySelector("#activeAvatar");
const activeName = document.querySelector("#activeName");
const activeStatus = document.querySelector("#activeStatus");
const searchInput = document.querySelector("#chatSearch");
const composer = document.querySelector("#composer");
const messageInput = document.querySelector("#messageInput");
const backButton = document.querySelector("#backButton");
const resetButton = document.querySelector("#resetButton");
const themeButton = document.querySelector("#themeButton");
const pinButton = document.querySelector("#pinButton");
const exportButton = document.querySelector("#exportButton");
const clearChatButton = document.querySelector("#clearChatButton");
const filterButtons = document.querySelectorAll(".status-pill");
const currentUserAvatar = document.querySelector("#currentUserAvatar");
const railUserAvatar = document.querySelector("#railUserAvatar");
const currentUserName = document.querySelector("#currentUserName");
const currentUserEmail = document.querySelector("#currentUserEmail");
const connectionStatus = document.querySelector("#connectionStatus");
const peopleList = document.querySelector("#peopleList");
const googleSignInButton = document.querySelector("#googleSignInButton");
const chooseUserButton = document.querySelector("#chooseUserButton");
const chooseUserPanelButton = document.querySelector("#chooseUserPanelButton");
const notifyButton = document.querySelector("#notifyButton");
const signOutButton = document.querySelector("#signOutButton");
const googleButtonSlot = document.querySelector("#googleButtonSlot");
const addDemoUserButton = document.querySelector("#addDemoUserButton");
const userDialog = document.querySelector("#userDialog");
const userForm = document.querySelector("#userForm");
const closeUserDialogButton = document.querySelector("#closeUserDialogButton");
const cancelUserDialogButton = document.querySelector("#cancelUserDialogButton");
const demoUserName = document.querySelector("#demoUserName");
const demoUserEmail = document.querySelector("#demoUserEmail");
const demoUserPhoto = document.querySelector("#demoUserPhoto");
const attachPanel = document.querySelector("#attachPanel");
const attachButton = document.querySelector("#attachButton");
const cameraButton = document.querySelector("#cameraButton");
const galleryButton = document.querySelector("#galleryButton");
const locationButton = document.querySelector("#locationButton");
const cameraInput = document.querySelector("#cameraInput");
const galleryInput = document.querySelector("#galleryInput");
const chatSearchButton = document.querySelector("#chatSearchButton");

let state = loadInitialState();
let currentUser = loadData("blinkchat-current-user", null);
let activeChatId = state.chats[0]?.id || "direct-main";
let activeFilter = "All";
let serverMode = false;
let eventSource = null;

window.addEventListener("error", (event) => {
  showAppNotice("BlinkChat handled an error and kept running.");
  console.error(event.error || event.message);
});

window.addEventListener("unhandledrejection", (event) => {
  showAppNotice("Action failed. Try again.");
  console.error(event.reason);
});

function loadInitialState() {
  if (safeStorageGet("blinkchat-version") !== APP_VERSION) {
    safeStorageSet("blinkchat-version", APP_VERSION);
    safeStorageRemove("blinkchat-chats");
    safeStorageRemove("blinkchat-google-users");
  }

  return {
    people: normalizePeople(loadData("blinkchat-google-users", defaultPeople)),
    chats: normalizeChats(loadData("blinkchat-chats", defaultChats), normalizePeople(loadData("blinkchat-google-users", defaultPeople)))
  };
}

function loadData(key, fallback) {
  const saved = safeStorageGet(key);
  if (!saved) return cloneData(fallback);

  try {
    return JSON.parse(saved);
  } catch {
    safeStorageRemove(key);
    return cloneData(fallback);
  }
}

function cloneData(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function normalizePeople(people) {
  const unique = [];
  people.forEach((person) => {
    if (!person?.email || unique.some((item) => item.email === person.email.toLowerCase())) return;
    unique.push(normalizeUser(person));
  });

  return unique.slice(0, 2).length === 2 ? unique.slice(0, 2) : cloneData(defaultPeople);
}

function normalizeChats(chats, people = stateSafePeople()) {
  const chat = chats.find((item) => item.id === "direct-main") || cloneData(defaultChats[0]);
  chat.id = "direct-main";
  chat.participantEmails = people.map((person) => person.email);
  chat.unreadBy = chat.unreadBy || {};
  chat.messages = Array.isArray(chat.messages) ? chat.messages : [];
  return [chat];
}

function stateSafePeople() {
  const stored = loadData("blinkchat-google-users", defaultPeople);
  return Array.isArray(stored) && stored.length >= 2 ? stored.slice(0, 2).map(normalizeUser) : cloneData(defaultPeople);
}

function saveLocalState() {
  safeStorageSet("blinkchat-version", APP_VERSION);
  safeStorageSet("blinkchat-chats", JSON.stringify(state.chats));
  safeStorageSet("blinkchat-google-users", JSON.stringify(state.people));

  if (currentUser) {
    safeStorageSet("blinkchat-current-user", JSON.stringify(currentUser));
  } else {
    safeStorageRemove("blinkchat-current-user");
  }
}

function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    showAppNotice("Storage is blocked, so refresh may not save changes.");
  }
}

function safeStorageRemove(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    return false;
  }

  return true;
}

function showAppNotice(message) {
  let notice = document.querySelector(".app-notice");
  if (!notice) {
    notice = document.createElement("div");
    notice.className = "app-notice";
    document.body.appendChild(notice);
  }

  notice.textContent = message;
  window.clearTimeout(showAppNotice.timer);
  showAppNotice.timer = window.setTimeout(() => notice.remove(), 2800);
}

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "U";
}

function emailToId(email) {
  return `user-${email.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

function colorFromText(text) {
  const colors = [
    "linear-gradient(145deg, #00a884, #53bdeb)",
    "linear-gradient(145deg, #f7b267, #25d366)",
    "linear-gradient(145deg, #ff6b6b, #ffd166)",
    "linear-gradient(145deg, #90be6d, #577590)"
  ];
  let sum = 0;
  for (const char of text) sum += char.charCodeAt(0);
  return colors[sum % colors.length];
}

function normalizeUser(profile) {
  const email = String(profile.email || "").trim().toLowerCase();
  const name = String(profile.name || email.split("@")[0] || "User").trim();

  return {
    id: emailToId(email || name),
    name,
    email,
    picture: profile.picture || "",
    initials: getInitials(name),
    color: profile.color || colorFromText(email || name)
  };
}

function getActiveChat() {
  return state.chats.find((chat) => chat.id === activeChatId) || state.chats[0];
}

function getCurrentUser() {
  if (!currentUser) return null;
  return state.people.find((person) => person.email === currentUser.email) || currentUser;
}

function getOtherUser() {
  const me = getCurrentUser();
  if (!me) return state.people[1] || state.people[0];
  return state.people.find((person) => person.email !== me.email) || state.people[0];
}

function getChatTitle(chat) {
  const person = getOtherUser();
  return person?.name || "BlinkChat";
}

function getChatEmail(chat) {
  const person = getOtherUser();
  return person?.email || "";
}

function getLastMessage(chat) {
  return chat.messages.at(-1) || { text: "No messages yet", time: "" };
}

function createAvatar(profile, sizeClass = "") {
  const avatar = document.createElement("div");
  avatar.className = `avatar ${sizeClass}`.trim();
  avatar.style.background = profile.color || colorFromText(profile.email || profile.name);

  if (profile.picture) {
    const image = document.createElement("img");
    image.src = profile.picture;
    image.alt = "";
    image.addEventListener("error", () => {
      avatar.textContent = profile.initials || getInitials(profile.name);
    }, { once: true });
    avatar.appendChild(image);
  } else {
    avatar.textContent = profile.initials || getInitials(profile.name);
  }

  return avatar;
}

function render() {
  validateCurrentUser();
  renderCurrentUser();
  renderPeopleList();
  renderChatList();
  renderConversation();
}

function validateCurrentUser() {
  if (!currentUser) return;
  const match = state.people.find((person) => person.email === currentUser.email);
  if (match) currentUser = match;
}

function renderCurrentUser() {
  const profile = currentUser || {
    name: "Guest user",
    email: "Choose User One or User Two",
    initials: "G",
    color: "linear-gradient(145deg, #00a884, #53bdeb)"
  };

  const avatar = createAvatar(profile, "small");
  currentUserAvatar.replaceChildren(...avatar.childNodes);
  currentUserAvatar.style.background = profile.color;
  const railAvatar = createAvatar(profile, "small");
  railUserAvatar.replaceChildren(...railAvatar.childNodes);
  railUserAvatar.style.background = profile.color;
  currentUserName.textContent = profile.name;
  currentUserEmail.textContent = profile.email;
  signOutButton.style.display = currentUser ? "inline-grid" : "none";
  googleSignInButton.style.display = currentUser ? "none" : "inline-grid";
  chooseUserButton.textContent = currentUser ? "Switch user" : "Choose user";
  document.body.classList.toggle("signed-out", !currentUser);
}

function renderPeopleList() {
  peopleList.innerHTML = "";

  state.people.forEach((person) => {
    const button = document.createElement("button");
    const label = document.createElement("span");
    button.className = "person-chip";
    button.type = "button";
    button.title = person.email;
    label.textContent = person.name.split(" ")[0];
    button.append(createAvatar(person, "small"), label);
    button.addEventListener("click", () => {
      currentUser = person;
      activeChatId = "direct-main";
      saveLocalState();
      postServer("/api/user", { user: person });
      appShell.classList.add("chat-open");
      render();
    });
    peopleList.appendChild(button);
  });
}

function renderChatList() {
  const query = searchInput.value.trim().toLowerCase();
  const chats = state.chats
    .filter((chat) => {
      const title = getChatTitle(chat).toLowerCase();
      const email = getChatEmail(chat).toLowerCase();
      const last = messagePreview(getLastMessage(chat)).toLowerCase();
      const unread = currentUser ? (chat.unreadBy?.[currentUser.email] || 0) : 0;
      const matchesSearch = title.includes(query) || email.includes(query) || last.includes(query);
      const matchesFilter = activeFilter === "All" ||
        (activeFilter === "Unread" && unread > 0) ||
        ((activeFilter === "Pinned" || activeFilter === "Favourites") && chat.pinned);
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  chatList.innerHTML = "";

  if (!chats.length) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No chats found.";
    chatList.appendChild(empty);
    return;
  }

  chats.forEach((chat) => {
    const other = getOtherUser();
    const lastMessage = getLastMessage(chat);
    const unread = currentUser ? (chat.unreadBy?.[currentUser.email] || 0) : 0;
    const button = document.createElement("button");
    const content = document.createElement("div");
    const nameRow = document.createElement("div");
    const name = document.createElement("p");
    const preview = document.createElement("p");
    const meta = document.createElement("div");
    const time = document.createElement("span");

    button.className = `chat-item${chat.id === activeChatId ? " active" : ""}`;
    button.type = "button";
    button.setAttribute("role", "listitem");

    nameRow.className = "chat-name-row";
    name.className = "chat-name";
    name.textContent = getChatTitle(chat);
    nameRow.appendChild(name);

    if (chat.pinned) {
      const pin = document.createElement("span");
      pin.className = "pin";
      pin.textContent = "PIN";
      nameRow.appendChild(pin);
    }

    preview.className = "chat-preview";
    preview.textContent = messagePreview(lastMessage);
    content.append(nameRow, preview);

    meta.className = "chat-meta";
    time.textContent = lastMessage.time || "";
    meta.appendChild(time);

    if (unread) {
      const badge = document.createElement("span");
      badge.className = "unread";
      badge.textContent = unread;
      meta.appendChild(badge);
    }

    button.append(createAvatar(other), content, meta);
    button.addEventListener("click", () => {
      activeChatId = chat.id;
      markChatRead(chat);
      appShell.classList.add("chat-open");
      saveAndSync();
      render();
    });
    chatList.appendChild(button);
  });
}

function renderConversation() {
  const chat = getActiveChat();
  const other = getOtherUser();
  if (!chat || !other) return;

  const avatar = createAvatar(other, "large");
  activeAvatar.replaceChildren(...avatar.childNodes);
  activeAvatar.style.background = other.color;
  activeName.textContent = other.name;
  activeStatus.textContent = serverMode ? `online - ${other.email}` : `offline-ready - ${other.email}`;
  pinButton.textContent = chat.pinned ? "UP" : "P";

  messages.innerHTML = "";
  chat.messages.forEach((message) => {
    const bubble = document.createElement("article");
    const body = document.createElement("p");
    const time = document.createElement("time");
    const isMe = currentUser && message.fromEmail === currentUser.email;

    bubble.className = `message ${isMe ? "me" : "other"}`;
    renderMessageBody(message, body);
    time.textContent = message.time || "";
    bubble.append(body, time);
    messages.appendChild(bubble);
  });

  messages.scrollTop = messages.scrollHeight;
}

function renderMessageBody(message, body) {
  if (message.type === "image") {
    const image = document.createElement("img");
    image.src = message.dataUrl;
    image.alt = message.text || "Shared photo";
    body.appendChild(image);
    if (message.text) body.append(document.createTextNode(message.text));
    return;
  }

  if (message.type === "location") {
    const link = document.createElement("a");
    link.href = message.url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = message.text || "Shared location";
    body.appendChild(link);
    return;
  }

  body.textContent = message.text || "";
}

function messagePreview(message) {
  if (message.type === "image") return "Photo";
  if (message.type === "location") return "Location";
  return message.text || "No messages yet";
}

function markChatRead(chat) {
  if (!currentUser) return;
  chat.unreadBy = chat.unreadBy || {};
  chat.unreadBy[currentUser.email] = 0;
}

function getCurrentTime() {
  return new Intl.DateTimeFormat("en", {
    hour: "numeric",
    minute: "2-digit",
    hour12: false
  }).format(new Date());
}

function buildMessage(payload) {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    fromEmail: currentUser?.email || "guest",
    time: getCurrentTime(),
    ...payload
  };
}

async function addMessage(payload) {
  if (!currentUser) {
    userDialog.showModal();
    showAppNotice("Choose a user first.");
    return;
  }

  const chat = getActiveChat();
  const message = buildMessage(payload);
  chat.messages.push(message);
  chat.unreadBy = chat.unreadBy || {};
  state.people.forEach((person) => {
    if (person.email !== currentUser.email) {
      chat.unreadBy[person.email] = (chat.unreadBy[person.email] || 0) + 1;
    }
  });
  markChatRead(chat);
  saveLocalState();
  render();
  await postServer("/api/message", { chatId: chat.id, message });
}

async function saveAndSync() {
  saveLocalState();
  await postServer("/api/state", state);
}

async function postServer(path, body) {
  if (!serverMode && path !== "/api/state") return false;

  try {
    const response = await fetch(`${API_ROOT}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function loadServerState() {
  try {
    const response = await fetch(`${API_ROOT}/api/state`, { cache: "no-store" });
    if (!response.ok) throw new Error("server unavailable");
    const serverState = await response.json();
    const people = normalizePeople(serverState.people || defaultPeople);
    state = {
      people,
      chats: normalizeChats(serverState.chats || defaultChats, people)
    };
    serverMode = true;
    connectionStatus.textContent = "Online on local network";
    saveLocalState();
    render();
    connectEvents();
  } catch {
    serverMode = false;
    connectionStatus.textContent = "Offline mode";
  }
}

function connectEvents() {
  if (!window.EventSource || eventSource) return;
  eventSource = new EventSource(`${API_ROOT}/events`);
  eventSource.addEventListener("state", (event) => {
    try {
      const incoming = JSON.parse(event.data);
      const previousLast = getActiveChat()?.messages.at(-1)?.id;
      const people = normalizePeople(incoming.people || defaultPeople);
      state = {
        people,
        chats: normalizeChats(incoming.chats || defaultChats, people)
      };
      saveLocalState();
      render();
      const nextLast = getActiveChat()?.messages.at(-1);
      if (nextLast && nextLast.id !== previousLast && nextLast.fromEmail !== currentUser?.email) {
        showNotification(messagePreview(nextLast));
      }
    } catch {
      showAppNotice("Sync update failed safely.");
    }
  });
  eventSource.onerror = () => {
    serverMode = false;
    connectionStatus.textContent = "Offline mode";
  };
}

function decodeJwt(token) {
  const payload = token.split(".")[1];
  const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
  return JSON.parse(decodeURIComponent(escape(json)));
}

function handleGoogleCredential(response) {
  try {
    const profile = decodeJwt(response.credential);
    if (!profile.email || !profile.name) {
      showAppNotice("Google profile did not include name and email.");
      return;
    }
    saveUser(normalizeUser({ name: profile.name, email: profile.email, picture: profile.picture || "" }));
  } catch {
    showAppNotice("Google login failed. Use Choose user for now.");
  }
}

function initGoogleSignIn() {
  const canUseGoogle = window.google &&
    window.google.accounts &&
    GOOGLE_CLIENT_ID !== "PASTE_GOOGLE_CLIENT_ID_HERE";

  if (!canUseGoogle) return;

  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: handleGoogleCredential
  });

  window.google.accounts.id.renderButton(googleButtonSlot, {
    theme: "filled_black",
    size: "medium",
    text: "signin_with",
    shape: "rectangular"
  });
}

function saveUser(user) {
  const existingIndex = state.people.findIndex((person) => person.email === user.email);
  if (existingIndex >= 0) {
    state.people[existingIndex] = { ...state.people[existingIndex], ...user };
  } else {
    state.people.unshift(user);
    state.people = state.people.slice(0, 2);
  }
  state.chats[0].participantEmails = state.people.map((person) => person.email);
  currentUser = state.people.find((person) => person.email === user.email) || state.people[0];
  activeChatId = "direct-main";
  saveLocalState();
  saveAndSync();
  render();
}

async function requestNotifications() {
  if (!("Notification" in window)) {
    showAppNotice("Notifications are not supported in this browser.");
    return;
  }

  if (Notification.permission === "granted") {
    showAppNotice("Notifications already enabled.");
    return;
  }

  const permission = await Notification.requestPermission();
  showAppNotice(permission === "granted" ? "Notifications enabled." : "Notifications blocked.");
}

function showNotification(text) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    new Notification("BlinkChat", {
      body: text,
      icon: "icon.svg"
    });
  } catch {
    return false;
  }
}

function selectUserByIndex(index) {
  const user = state.people[index];
  if (!user) {
    showAppNotice("User is not available.");
    return;
  }

  currentUser = user;
  activeChatId = "direct-main";
  saveLocalState();
  appShell.classList.add("chat-open");
  render();
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = dataUrl;
  });
}

async function compressImageFile(file) {
  const originalDataUrl = await fileToDataUrl(file);
  const image = await loadImage(originalDataUrl);
  const maxSide = 1280;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}

async function sendImage(file) {
  if (!file) return;

  try {
    showAppNotice("Preparing photo...");
    const dataUrl = await compressImageFile(file);
    await addMessage({ type: "image", text: file.name, dataUrl });
  } catch {
    showAppNotice("Photo upload failed safely.");
  }
}

function sendLocation() {
  if (!navigator.geolocation) {
    showAppNotice("Location is not supported on this device.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
      addMessage({
        type: "location",
        text: `Location: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
        url
      });
    },
    () => showAppNotice("Location permission denied or unavailable."),
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  );
}

composer.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  messageInput.value = "";
  addMessage({ type: "text", text });
});

searchInput.addEventListener("input", renderChatList);

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    activeFilter = button.textContent;
    renderChatList();
  });
});

backButton.addEventListener("click", () => {
  appShell.classList.remove("chat-open");
});

themeButton.addEventListener("click", () => {
  const nextTheme = document.body.dataset.theme === "light" ? "dark" : "light";
  document.body.dataset.theme = nextTheme;
  safeStorageSet("blinkchat-theme", nextTheme);
});

pinButton.addEventListener("click", () => {
  const chat = getActiveChat();
  chat.pinned = !chat.pinned;
  saveAndSync();
  render();
});

clearChatButton.addEventListener("click", () => {
  const chat = getActiveChat();
  if (!chat || !window.confirm(`Clear all messages with ${getChatTitle(chat)}?`)) return;
  chat.messages = [buildMessage({ type: "text", text: "Chat cleared." })];
  chat.unreadBy = {};
  saveAndSync();
  render();
});

exportButton.addEventListener("click", async () => {
  const chat = getActiveChat();
  const transcript = chat.messages
    .map((message) => {
      const sender = state.people.find((person) => person.email === message.fromEmail)?.name || "User";
      return `[${message.time}] ${sender}: ${messagePreview(message)}`;
    })
    .join("\n");

  try {
    await navigator.clipboard.writeText(transcript);
    showAppNotice("Chat copied.");
  } catch {
    window.alert(transcript);
  }
});

attachButton.addEventListener("click", () => {
  attachPanel.classList.toggle("open");
});

cameraButton.addEventListener("click", () => {
  attachPanel.classList.remove("open");
  cameraInput.click();
});

galleryButton.addEventListener("click", () => {
  attachPanel.classList.remove("open");
  galleryInput.click();
});

locationButton.addEventListener("click", () => {
  attachPanel.classList.remove("open");
  sendLocation();
});

cameraInput.addEventListener("change", () => sendImage(cameraInput.files[0]));
galleryInput.addEventListener("change", () => sendImage(galleryInput.files[0]));
notifyButton.addEventListener("click", requestNotifications);

googleSignInButton.addEventListener("click", () => {
  if (window.google && GOOGLE_CLIENT_ID !== "PASTE_GOOGLE_CLIENT_ID_HERE") {
    window.google.accounts.id.prompt();
    return;
  }
  userDialog.showModal();
});

loginGoogleButton.addEventListener("click", () => {
  googleSignInButton.click();
});

loginUserOneButton.addEventListener("click", () => selectUserByIndex(0));
loginUserTwoButton.addEventListener("click", () => selectUserByIndex(1));
chooseUserButton.addEventListener("click", () => userDialog.showModal());
chooseUserPanelButton.addEventListener("click", () => userDialog.showModal());
addDemoUserButton.addEventListener("click", () => userDialog.showModal());
chatSearchButton.addEventListener("click", () => searchInput.focus());

function closeUserDialog() {
  userForm.reset();
  userDialog.close();
}

userDialog.addEventListener("click", (event) => {
  if (event.target === userDialog) {
    closeUserDialog();
  }
});

userDialog.addEventListener("cancel", () => {
  userForm.reset();
});

closeUserDialogButton.addEventListener("click", closeUserDialog);
cancelUserDialogButton.addEventListener("click", closeUserDialog);

userForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const profile = {
    name: demoUserName.value,
    email: demoUserEmail.value,
    picture: demoUserPhoto.value
  };

  if (!profile.name.trim() || !profile.email.trim()) {
    showAppNotice("Name and Gmail are required.");
    return;
  }

  saveUser(normalizeUser(profile));
  closeUserDialog();
});

signOutButton.addEventListener("click", () => {
  currentUser = null;
  saveLocalState();
  render();
});

resetButton.addEventListener("click", () => {
  if (!window.confirm("Reset BlinkChat on this device?")) return;
  safeStorageRemove("blinkchat-chats");
  safeStorageRemove("blinkchat-google-users");
  safeStorageRemove("blinkchat-current-user");
  safeStorageRemove("blinkchat-theme");
  safeStorageRemove("blinkchat-version");
  if (serverMode) {
    fetch("/api/reset", { method: "POST" }).catch(() => {});
  }
  window.location.reload();
});

document.body.dataset.theme = safeStorageGet("blinkchat-theme") || "dark";
window.addEventListener("load", initGoogleSignIn);
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
render();
loadServerState();
