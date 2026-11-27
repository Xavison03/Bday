# A Little Universe for Uma ✨

An interactive birthday website built with React + Vite. No backend, no database, no form — just the experience.

## Run it on your laptop

Open this folder in VS Code, then in the terminal:

```bash
npm install
npm run dev
```

(On Windows PowerShell, use `npm.cmd install` and `npm.cmd run dev` if `npm` is blocked.)
Open the local address Vite prints (usually http://localhost:5173).

## What is in it

1. **Welcome** – stardust follows the cursor / finger, tapping the sky bursts sparkles.
2. **Cake** – five real-feeling candles. Blow them out by **holding the "Hold to blow" button** (a quick tap is one puff), or tap **"Blow into your mic instead"** and really blow. Flames lean with your breath, go out one by one, and leave a little smoke. Then **drag the knife down** through the cake (or tap "let me cut it for you") — the slice slides out onto its own plate with confetti.
3. **Little things** – cards that tilt and glow under your finger.
4. **Hope** – each wish appears word by word and stays ~9.5 s. Use the ‹ ❚❚ › buttons or the dots to go at your own pace.
5. **Letter** – tap the envelope; the full letter is written out line by line.
6. **Finale** – "Happy Birthday, Uma!" with live fireworks. Tap the sky to launch your own, pop the balloons, or re-read the letter.

## Change the words

Everything she reads is at the top of `src/App.jsx`: `compliments`, `hopes`, `letter`. The speed of the hope messages is `HOPE_MS` (milliseconds). The date in the top corner is in the `<header className="topline">` line.

## Microphone note

The mic only works on `https://` pages or `localhost` (GitHub Pages is https, so it works there). The browser will ask permission once. If it is blocked, the hold-to-blow button always works. Nothing is recorded or sent anywhere — the volume is only measured in the browser.

## Publish on GitHub Pages

1. Create a GitHub repository and push these files to the `main` branch.
2. In GitHub open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds and publishes the site on every push. Your link will be `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`.

The `base: './'` setting in `vite.config.js` is intentional so the site works on a project URL.
