# CineSphere — Private Cinema & Streaming Hub

A modern, ultra-responsive cinema web and desktop application designed for private, ad-free streaming of movies, anime, and TV series with friends.

---

## ✨ Features

- **🎬 1,000,000+ Titles via TMDB:** Instant search, trending movies, popular anime, and TV shows with official artwork and descriptions.
- **⚡ Ad-Free High-Speed Streams:** Connects with Debrid APIs (Torbox or Real-Debrid) for direct HTTPS cached streams in 4K UHD and 1080p without malware, pop-ups, or iframes.
- **🎮 Custom 4K/HDR Video Player:**
  - Auto-hiding cinema HUD
  - Source & quality switcher (4K, 1080p, 720p)
  - Speed selector (0.5x – 2x)
  - Subtitles toggle
  - Volume memory & scrub timeline
  - Keyboard shortcuts (`Space`, `F`, `M`, `←`/`→`, `↑`/`↓`, `/`)
- **⏱️ "Continue Watching" & Memory:** Remembers exactly where you left off across sessions, with progress indicators and resume prompts.
- **📑 Personal Watchlist:** Save your favorites with one click.
- **🌐 Deploy Anywhere:**
  - **Web:** 100% Vercel ready (SPA routing with zero configuration).
  - **Desktop:** Ready for Tauri 2.0 compilation to a lightweight native `.exe` or Mac app.

---

## 🚀 Quick Start

### 1. Run in Development Mode
```bash
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

### 2. Deploy to Vercel (Free for you & friends)
1. Push this folder to your GitHub repository.
2. Go to [vercel.com](https://vercel.com) -> **Add New Project**.
3. Import your GitHub repository (Vite is auto-detected).
4. Click **Deploy**!

---

## 🔑 Configuration & Keys (Settings Modal)

Click the **Settings ⚙️** icon in the navbar:

1. **TMDB API Key (Free):**
   - Create a free account at [themoviedb.org](https://www.themoviedb.org/signup) and grab your API key under Settings > API.
   - Paste it into CineSphere to unlock live search across the entire global movie database.
2. **Debrid Stream Provider (Torbox / Real-Debrid):**
   - **Torbox (Recommended for groups):** Explicitly supports simultaneous streaming across multiple IP addresses without account bans.
   - **Real-Debrid:** Largest global cache of 4K remuxes.

---

## 🖥️ Building as a Desktop App (Tauri 2.0)

To compile into a native Windows `.exe`:
```bash
npm install -D @tauri-apps/cli
npx tauri init
npm run tauri build
```
The resulting executable is only ~15MB and uses native hardware acceleration for 4K playback.

---

## ⌨️ Keyboard Shortcuts Cheat Sheet

| Key | Action |
| :--- | :--- |
| `/` | Open Instant Search Modal |
| `Space` or `K` | Play / Pause Video |
| `←` / `→` | Rewind / Fast-forward 10 seconds |
| `↑` / `↓` | Volume Up / Down 10% |
| `F` | Toggle Fullscreen |
| `M` | Toggle Mute |
| `Esc` | Close Player / Modals |

