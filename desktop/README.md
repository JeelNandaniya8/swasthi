# Swasthi on a computer

The same Swasthi in its own window, for Windows, Mac and Linux. Written in Rust with [Tauri](https://tauri.app), so it uses the web view the computer already has and the file stays small.

## What it adds to the website

- **A small sun by the clock.** It stands where the real one is in the day. Its menu shows the next thing.
- **One line from anywhere.** Ctrl+Shift+Space, or Cmd+Shift+Space on a Mac. The words go to the Today box and wait for Save.
- **Things said at their time.** Today is asked for in the morning and after a visit, never on a timer, because the server sleeps when nobody needs it.
- **Log in through the browser.** The app makes a secret and sends only its seal (SHA-256). The browser gives a code made for that seal. The code is good for three minutes and opens nothing without the secret. See `desk.py`.

The website cannot reach into the computer. It can ask for three things, by address: `swasthi-desk://login`, `swasthi-desk://day` and `swasthi-desk://away`. Everything else it tries to open goes to the browser.

## Build it

```bash
cd desktop
cargo test
npx @tauri-apps/cli@2 build
```

A debug build may look at a server of your own: `SWASTHI_HOME=http://127.0.0.1:5000 cargo run`. A release build only ever opens the live site.

On Linux you need `libwebkit2gtk-4.1-dev libayatana-appindicator3-dev librsvg2-dev libxdo-dev`.

## How the files reach the download page

`.github/workflows/desktop.yml` builds every file, installs it the way a person would, and looks that it stays open (`smoke.sh`). The files that passed are copied to `downloads/`, and `phone.py` serves them at `/app`.

They are not signed with a paid certificate yet. Windows says it does not know the app, and a Mac has to be told once in Privacy & Security.
