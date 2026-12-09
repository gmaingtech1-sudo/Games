#!/bin/bash
# Opens NICKO in its own window, using Google Chrome, Microsoft Edge, Brave or Chromium.
# NICKO gets a browser profile of its own, so your key and chats stay apart from your browsing.
here="$(cd "$(dirname "$0")" && pwd)"
page="$here/files/app/index.html"
profile="$HOME/Library/Application Support/NICKO"

if [ ! -f "$page" ]; then
  echo "NICKO cannot find its files. Keep this file in the NICKO folder, next to the 'files' folder."
  exit 1
fi

# file:// address for the page, with anything unusual in the path (spaces and so on) escaped.
urlencode() {
  local LC_ALL=C s="$1" out="" c hex i
  for ((i = 0; i < ${#s}; i++)); do
    c="${s:i:1}"
    case "$c" in
      [A-Za-z0-9/._~-]) out+="$c" ;;
      *) printf -v hex '%%%02X' "'$c"; out+="$hex" ;;
    esac
  done
  printf '%s' "$out"
}
url="file://$(urlencode "$page")"

for app in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
  if [ -d "/Applications/$app.app" ] || [ -d "$HOME/Applications/$app.app" ]; then
    mkdir -p "$profile"
    open -na "$app" --args --user-data-dir="$profile" --app="$url" \
      --no-first-run --no-default-browser-check --window-size=1120,820
    exit 0
  fi
done

echo "NICKO works best in Google Chrome or Microsoft Edge, which give it a window of its own."
echo "Opening it in your normal browser instead."
open "$url"
