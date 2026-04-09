#!/usr/bin/env bash
set -euo pipefail

DIST="dist"
rm -rf "$DIST"
mkdir -p "$DIST"

echo "=== Cribl Pack Deploy — build ==="

# Chrome: strip browser_specific_settings, convert background.scripts to service_worker
echo "Building Chrome package…"
mkdir -p "$DIST/chrome"
cp src/*.js src/*.css src/*.html "$DIST/chrome/"

if command -v jq &>/dev/null; then
  jq 'del(.browser_specific_settings) | .background = {"service_worker": .background.scripts[0]}' \
    src/manifest.json > "$DIST/chrome/manifest.json"
elif command -v python3 &>/dev/null; then
  python3 -c "
import json, sys
m = json.load(open('src/manifest.json'))
m.pop('browser_specific_settings', None)
m['background'] = {'service_worker': m['background']['scripts'][0]}
json.dump(m, sys.stdout, indent=2)
" > "$DIST/chrome/manifest.json"
else
  echo "Error: need jq or python3 to build Chrome manifest" >&2
  exit 1
fi

(cd "$DIST/chrome" && zip -qr ../cribl-pack-deploy-chrome.zip .)
echo "  -> dist/cribl-pack-deploy-chrome.zip"

# Firefox: manifest used as-is (includes gecko settings)
echo "Building Firefox package…"
mkdir -p "$DIST/firefox"
cp src/*.js src/*.css src/*.html "$DIST/firefox/"
cp src/manifest.json "$DIST/firefox/manifest.json"
(cd "$DIST/firefox" && zip -qr ../cribl-pack-deploy-firefox.xpi .)
echo "  -> dist/cribl-pack-deploy-firefox.xpi"

echo "Done."
