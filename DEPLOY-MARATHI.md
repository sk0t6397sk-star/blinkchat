# BlinkChat public mobile-network deploy guide

He app mobile data / kontyahi network var chalvaycha asel tar public HTTPS server var deploy karava lagel.

## Option 1: Render var deploy

1. GitHub account madhe login kara.
2. `love-is-life` folder madhle he files GitHub repository madhe upload kara:
   - `index.html`
   - `style.css`
   - `app.js`
   - `server.js`
   - `package.json`
   - `render.yaml`
   - `manifest.webmanifest`
   - `sw.js`
   - `icon.svg`
3. `node_modules`, `blinkchat-data.json`, `outputs`, `scripts` upload karu naka.
4. Render.com var login kara.
5. `New` > `Web Service` select kara.
6. GitHub repo connect kara.
7. Settings:
   - Environment: `Node`
   - Build Command: blank theva kiwa `npm install`
   - Start Command: `node server.js`
8. Deploy kara.
9. Render public link deil, example:
   `https://blinkchat.onrender.com`
10. Ha link mobile data var chalel.

## Option 2: Railway var deploy

1. Railway.app var login kara.
2. `New Project` > `Deploy from GitHub repo`.
3. BlinkChat repo select kara.
4. Start command automatic `npm start` ghetil tar thik, nahi tar `node server.js` dya.
5. Public domain generate kara.

## Important

- Same Wi-Fi link `http://192.168.1.15:4173` fakt gharachya Wi-Fi var chalto.
- Mobile data sathi Render/Railway public HTTPS link vapra.
- Camera, location, notifications sathi HTTPS garjecha aahe.
- Free server sleep hou shakto. Pahilyanda link open kartana 30-60 seconds lagu shaktat.
- Production app sathi database lagel. Sadhyacha app demo/two-user chat server aahe.

## Local test command

PowerShell madhe project folder open karun:

```powershell
node server.js
```

Mag browser madhe:

```text
http://127.0.0.1:4173/index.html
```
