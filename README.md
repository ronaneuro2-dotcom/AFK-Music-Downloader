# AFK Music Downloader v1.3 — Mac

## Requirements

```bash
brew install yt-dlp ffmpeg node
```

## Run

```bash
cd afk-music-downloader
npm install
npm run dev        # test it
npm run build      # builds .app + .dmg in dist/
```

First launch of the built .app: right-click → Open → Open (Gatekeeper bypass, one time only).

## Recording (macOS only)

Needs BlackHole virtual audio driver — one-time setup, ~3 min.
The "?" help button inside the app has the full guide, or:

```bash
brew install blackhole-2ch
```

Then open Audio MIDI Setup → create Multi-Output Device → tick your speakers + BlackHole 2ch → set as output in System Settings → Sound. The app auto-detects BlackHole. When done recording, switch output back to your normal speakers.
