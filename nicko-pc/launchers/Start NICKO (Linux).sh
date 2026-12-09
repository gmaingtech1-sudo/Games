#!/bin/sh
# Opens NICKO in its own window, using Chrome, Edge, Chromium or Brave.
# NICKO gets a browser profile of its own, so your key and chats stay apart from your browsing.
here="$(cd "$(dirname "$0")" && pwd)"
page="$here/files/app/index.html"
profile="${XDG_DATA_HOME:-$HOME/.local/share}/nicko"

if [ ! -f "$page" ]; then
  echo "NICKO cannot find its files. Keep this file in the NICKO folder, next to the 'files' folder."
  exit 1
fi

# file:// address for the page, with anything unusual in the path (spaces and so on) escaped.
url="file://$(printf '%s' "$page" | od -An -tx1 -v | tr -s ' \n' '  ' | awk '{
  for (i = 1; i <= NF; i++) {
    c = $i; n = 0
    for (j = 1; j <= 2; j++) n = n * 16 + index("0123456789abcdef", substr(c, j, 1)) - 1
    if ((n >= 48 && n <= 57) || (n >= 65 && n <= 90) || (n >= 97 && n <= 122) || n == 45 || n == 46 || n == 47 || n == 95 || n == 126)
      printf "%c", n
    else
      printf "%%%s", toupper(c)
  }
}')"

for browser in google-chrome google-chrome-stable microsoft-edge microsoft-edge-stable chromium chromium-browser brave-browser; do
  if command -v "$browser" >/dev/null 2>&1; then
    mkdir -p "$profile"
    nohup "$browser" --user-data-dir="$profile" --app="$url" --class=NICKO \
      --no-first-run --no-default-browser-check --window-size=1120,820 >/dev/null 2>&1 &
    exit 0
  fi
done

echo "NICKO works best in Chrome, Edge or Chromium, which give it a window of its own."
echo "Opening it in your normal browser instead."
xdg-open "$url" >/dev/null 2>&1 &
