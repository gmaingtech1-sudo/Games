#!/usr/bin/env bash
# Builds dist/NICKO-for-PC.zip: the NICKO web app from ../nicko plus the launchers.
#
#   NICKO/
#     Install NICKO (Windows).cmd   installs it for this user (Start menu, desktop, Settings > Apps)
#     Start NICKO (Windows).cmd     opens it from this folder
#     Start NICKO (Mac).command
#     Start NICKO (Linux).sh
#     READ ME FIRST.txt
#     files/
#       app/                        the web app
#       nicko-windows.ps1, nicko.ico
set -euo pipefail
cd "$(dirname "$0")"
WEB=../nicko
OUT=build/NICKO

rm -rf build
mkdir -p "$OUT/files/app" dist
cp -R "$WEB/index.html" "$WEB/css" "$WEB/js" "$WEB/icons" "$OUT/files/app/"
# Opened from disk, the browser can't read the web manifest and only logs an error about it.
sed -i.bak '/rel="manifest"/d' "$OUT/files/app/index.html" && rm "$OUT/files/app/index.html.bak"
cp launchers/nicko-windows.ps1 launchers/nicko.ico "$OUT/files/"
cp launchers/*.cmd launchers/*.command launchers/*.sh "launchers/READ ME FIRST.txt" "$OUT/"

# Zipped with Python so the Mac and Linux launchers keep their run permission,
# and the Windows files get Windows line endings.
python3 - "$OUT" dist/NICKO-for-PC.zip <<'PY'
import os, sys, time, zipfile
src, dest = sys.argv[1], sys.argv[2]
root = os.path.dirname(src)
crlf = ('.cmd', '.ps1', '.txt')
with zipfile.ZipFile(dest, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for base, dirs, files in os.walk(src):
        dirs.sort()
        for name in sorted(files):
            path = os.path.join(base, name)
            arc = os.path.relpath(path, root).replace(os.sep, '/')
            with open(path, 'rb') as f:
                data = f.read()
            if name.endswith(crlf):
                data = data.replace(b'\r\n', b'\n').replace(b'\n', b'\r\n')
            info = zipfile.ZipInfo(arc, time.localtime(os.path.getmtime(path))[:6])
            info.compress_type = zipfile.ZIP_DEFLATED
            mode = 0o755 if name.endswith(('.command', '.sh')) else 0o644
            info.external_attr = (0o100000 | mode) << 16
            z.writestr(info, data)
PY
ls -l dist/NICKO-for-PC.zip
