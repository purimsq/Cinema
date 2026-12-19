# Cinema — Streaming Hub (Web & Electron Desktop)

A cross-platform movie, anime, and TV series streaming application built with React, TypeScript, Vite, Firebase, and Electron.

---

## Features

- **TMDB Catalog:** Trending titles, top-rated movies & series, network filters, genre browsing, live search, cast/recommendations, and official YouTube trailers.
- **Embed Servers:** Streams via **Server 1 (VidLink HD)** and **Server 2 (VidSrc Pro)** with Electron network-level popup and ad-domain blocking.
- **Cloud Accounts & Sync:** Sign up / Sign in with email OTP verification, password recovery, and Firestore cloud sync for Watchlist (`My List`) and `Continue Watching` progress.
- **Web & Windows Desktop:** Deployable to Vercel (web + `/api/send-otp`, `/api/send-welcome`) and packageable into a Windows NSIS installer via `electron-builder`.

---

## Quick Start

### Web + Electron Development
```bash
npm install
npm run dev
```

### Web Only (Vite)
```bash
npm run dev:vite
```

### Build & Package Windows Installer
```bash
npm run dist:win
```

---

## Configuration

- **Environment Variables (`.env`):** Copy `.env.example` to `.env` and configure Firebase Web keys plus `GMAIL_USER` / `GMAIL_PASS` for SMTP emails.
- **In-App Settings:** Configure an optional custom TMDB API key, toggle Auto-Play Next Episode, or clear Watchlist / History.

---

## Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| `/` | Open Search |
| `F` | Toggle Fullscreen (in player) |
| `Esc` | Close Player / Modals / Drawers |

