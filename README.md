# Cribl Pack Deploy

A cross-browser extension (Chrome + Firefox) that adds a **"Deploy to Cribl"** button on Skilljar course pages, letting students push their Cribl pack directly to a configurable Cribl Leader instance via the REST API.

## How It Works

```
Skilljar page              Extension                   Cribl Leader
─────────────              ─────────                   ────────────
 .crbl download  ──────▶  background.js  ──POST──▶  /api/v1/m/{group}/packs
   link found              (service worker)            { "source": "<pack_url>" }
```

The extension's **background service worker** makes the API call, so it bypasses the CORS restrictions that would block a normal page-level `fetch()` to `localhost` or a private network.

### Three Ways to Deploy

| Method | Where | How |
|--------|-------|-----|
| **Auto-button** | Skilljar pages (`*.skilljar.com`) | A "Deploy to Cribl" button is injected next to every `.crbl` download link |
| **Right-click** | Any page | Right-click any link → **Deploy Pack to Cribl Leader** |
| **Popup** | Anywhere | Click the extension icon → paste a pack URL (or pick a detected one) → Deploy |

## Installation

### Chrome (or any Chromium-based browser)

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select the `src/` folder (or unzip `dist/cribl-pack-deploy-chrome.zip` and point to that).

### Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on** and select any file inside `src/` (e.g. `manifest.json`).
   - For permanent install, use `dist/cribl-pack-deploy-firefox.xpi` via `about:addons`.

## Configuration

After loading the extension, open its **Settings** (right-click the extension icon → *Options*, or click "Settings" in the popup):

| Setting | Default | Description |
|---------|---------|-------------|
| **Leader URL** | `http://localhost:19000` | Base URL of your Cribl Leader |
| **Worker Group** | `default` | Worker group the pack is deployed into |
| **Auth Token** | *(empty)* | Bearer token for the Cribl REST API |

### Obtaining an Auth Token

**Option A — API Token (recommended):** In your Cribl Leader, go to *Settings → API Tokens*, create a token, and paste it.

**Option B — Login endpoint:** `POST` to `/api/v1/auth/login` with `{"username": "...", "password": "..."}` and use the returned `token` value.

Use **Test Connection** on the settings page to verify the extension can reach your leader.

## Building Distribution Packages

```bash
chmod +x build.sh
./build.sh
```

Produces:

- `dist/cribl-pack-deploy-chrome.zip` — Chrome/Chromium (Firefox-specific keys stripped)
- `dist/cribl-pack-deploy-firefox.xpi` — Firefox (includes `browser_specific_settings`)

Requires `jq` or `python3` (for Chrome manifest processing) and `zip`.

## Custom Skilljar Domains

By default the content script runs on `*.skilljar.com`. If your training portal uses a custom domain (e.g. `training.example.com`), add it to the `content_scripts.matches` array in `src/manifest.json`:

```json
"content_scripts": [
  {
    "matches": [
      "*://*.skilljar.com/*",
      "*://training.example.com/*"
    ],
    ...
  }
]
```

The **right-click** and **popup** methods work on any domain without changes.

## Limitations & Notes

- The pack URL must be directly fetchable by the Cribl Leader. If Skilljar serves the file behind authentication (session cookies), the leader won't be able to download it. Pre-signed or public URLs work out of the box.
- If your leader uses HTTPS with a self-signed certificate, `fetch()` from the service worker will reject it. Either add the certificate to your OS trust store or use a valid cert.
- Changes deployed via the API may need a **Commit & Deploy** in the Cribl UI before they take effect on worker nodes.

## File Structure

```
src/
├── manifest.json   MV3 manifest (Chrome + Firefox compatible)
├── background.js   Service worker — API calls, context menu
├── content.js      Injected on Skilljar — pack detection, deploy buttons
├── content.css     Styles for injected UI elements
├── popup.html/js/css   Extension popup — manual deploy, pack auto-detect
└── options.html/js/css Settings page — leader URL, auth token, test
```
