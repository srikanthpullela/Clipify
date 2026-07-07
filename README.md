# Clipify — Clipboard History Manager

**Clipify** is a beautiful, modern clipboard history manager Chrome extension. Automatically saves text you copy on any page so you never lose a snippet again.

## Features

- **Auto-capture** — saves text you copy from anywhere: any webpage, `chrome://` pages, PDFs, even other apps while Chrome is running (can be turned off in Settings)
- **Settings** — toggle auto-capture on/off; when off, use the ➕ button to save the clipboard manually
- **Modern UI** — clean card layout, smooth animations, micro-interactions
- **Light & dark mode** — auto-detects your system theme, toggle any time
- **Search** — instantly filter your history with live highlighting
- **Pin favorites** — keep important snippets at the top
- **Type badges** — auto-detects text / link / email / code
- **One-click copy** — click any card to copy it back, with a satisfying toast
- **Keyboard shortcut** — `Ctrl+Shift+V` (`Cmd+Shift+V` on Mac) to open
- **Private** — everything stays in local browser storage; nothing leaves your machine

## Install (developer / unpacked)

1. Open `chrome://extensions` in Chrome (or any Chromium browser).
2. Toggle **Developer mode** on (top-right).
3. Click **Load unpacked**.
4. Select this `ClipboardHistory` folder.
5. Pin the extension from the puzzle-piece menu for quick access.

## Usage

- Copy text anywhere — it's saved automatically.
- Click the toolbar icon (or press the shortcut) to view your history.
- Click a card to copy it back. Use the pin / delete buttons on hover.
- Search with the box at the top. Clear history with the trash icon (pinned items are kept).

## Project structure

```
ClipboardHistory/
├── manifest.json        # MV3 manifest
├── background.js        # service worker (offscreen doc lifecycle, stores clips)
├── offscreen.html/.js   # offscreen document that monitors the clipboard
├── content.js           # captures copy/cut events on pages (instant capture)
├── lib/storage.js       # storage + dedupe + type detection helpers
├── popup/
│   ├── popup.html
│   ├── popup.css        # modern styling, themes, animations
│   └── popup.js         # rendering, search, copy, pin, delete
├── icons/               # 16/48/128 px icons
└── gen-icons.js         # regenerates the PNG icons from the Lucide glyph
```

## Credits & licenses

- Icon glyph: **`clipboard-list`** from [Lucide](https://lucide.dev) — **ISC License** (open source).
- Icons are rendered from `gen-icons.js`. To regenerate them you need the dev dependency:
  ```
  npm install -D @resvg/resvg-js
  node gen-icons.js
  ```

## Privacy & Chrome Web Store

- **All data stays local** in `chrome.storage.local`. Nothing is ever sent to any server.
- Auto-capture only triggers on **your own copy action** (Ctrl/Cmd+C) — never via background polling — which keeps it within Chrome Web Store policy.
- Before publishing you must: provide a **privacy policy**, complete the **data-use disclosure** in the dashboard, and justify the `clipboardRead` + `<all_urls>` permissions in the listing.

## Notes

- Auto-capture relies on a page `copy`/`cut` event, so it works on normal web pages. Copies made in the address bar or other extensions' UIs aren't captured by design (browser security).
- History is capped at 100 items; pinned items are always kept.
