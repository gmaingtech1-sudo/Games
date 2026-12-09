#!/usr/bin/env python3
"""Draws NICKO's app icons from the face in index.html (needs Pillow).

Writes the web icons to nicko/icons/ and, when ../nicko-android exists, the
Android launcher icons (legacy, adaptive foreground and monochrome) to its
res/mipmap-*/ folders, and the notification icon to res/drawable-*/. When
../nicko-pc exists, also writes the Windows icon, nicko.ico, to its launchers/
folder. Run from anywhere: python3 nicko/tools/make-icons.py
"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.normpath(os.path.join(HERE, '..', 'icons'))
ANDROID = os.path.normpath(os.path.join(HERE, '..', '..', 'nicko-android', 'res'))
PC = os.path.normpath(os.path.join(HERE, '..', '..', 'nicko-pc', 'launchers'))

COBALT = (42, 60, 255, 255)
WHITE = (255, 255, 255, 255)
SHADE = (207, 213, 255, 255)
INK = (13, 18, 51, 255)
CORAL = (255, 90, 79, 255)
CHEEK = (255, 90, 79, 128)
SS = 4  # supersampling

# The face lives in a 140-unit box; everything it draws sits within 60 units
# of (70, 64), from the antenna bulb's top to the bottom of the head.
CX, CY, REACH = 70, 64, 60


def face(size, radius_frac, mono=False):
    """A transparent square with the face drawn so it reaches radius_frac*size from the centre."""
    S = size * SS
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    k = radius_frac * S / REACH
    ox, oy = S / 2 - CX * k, S / 2 - CY * k
    P = lambda x, y: (ox + x * k, oy + y * k)

    def disc(d, x, y, r, fill):
        (a, b) = P(x - r, y - r)
        (c, e) = P(x + r, y + r)
        d.ellipse([a, b, c, e], fill=fill)

    def oval(d, x, y, rx, ry, fill):
        (a, b) = P(x - rx, y - ry)
        (c, e) = P(x + rx, y + ry)
        d.ellipse([a, b, c, e], fill=fill)

    d = ImageDraw.Draw(img)
    # antenna and bulb
    d.line([P(70, 30), P(70, 15)], fill=WHITE, width=max(1, round(4 * k)))
    disc(d, 70, 15, 2, WHITE)
    disc(d, 70, 11, 7, WHITE if mono else CORAL)
    # head
    disc(d, 70, 76, 48, WHITE)
    if not mono:
        # the shade: the lower half of the head outside a squashed ellipse
        shade = Image.new('L', (S, S), 0)
        sd = ImageDraw.Draw(shade)
        a, b = P(22, 28)
        c, e = P(118, 124)
        sd.pieslice([a, b, c, e], 0, 180, fill=255)
        a, b = P(22, 37)
        c, e = P(118, 115)
        sd.ellipse([a, b, c, e], fill=0)
        img.paste(Image.new('RGBA', (S, S), SHADE), (0, 0), shade)
        # Cheeks are see-through, so they go on their own layer and are composited.
        cheeks = Image.new('RGBA', (S, S), (0, 0, 0, 0))
        cd = ImageDraw.Draw(cheeks)
        disc(cd, 40, 88, 6.5, CHEEK)
        disc(cd, 100, 88, 6.5, CHEEK)
        img.alpha_composite(cheeks)
        d = ImageDraw.Draw(img)
    # Plain ImageDraw overwrites pixels, so a transparent fill punches a hole (monochrome).
    hole = (0, 0, 0, 0) if mono else INK
    oval(d, 54, 70, 7, 9.5, hole)
    oval(d, 86, 70, 7, 9.5, hole)
    if not mono:
        disc(d, 56.5, 66, 2.4, WHITE)
        disc(d, 88.5, 66, 2.4, WHITE)
    # smile: the quadratic curve M59 91 Q70 101 81 91, drawn as round dots
    w = 4 * k
    for i in range(41):
        t = i / 40
        x = (1 - t) ** 2 * 59 + 2 * (1 - t) * t * 70 + t * t * 81
        y = (1 - t) ** 2 * 91 + 2 * (1 - t) * t * 101 + t * t * 91
        cx, cy = P(x, y)
        d.ellipse([cx - w / 2, cy - w / 2, cx + w / 2, cy + w / 2], fill=hole)
    return img.resize((size, size), Image.LANCZOS)


def tile(size, radius_frac, corner_frac):
    S = size * SS
    bg = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle([0, 0, S - 1, S - 1], radius=corner_frac * S, fill=COBALT)
    bg = bg.resize((size, size), Image.LANCZOS)
    bg.alpha_composite(face(size, radius_frac))
    return bg


def main():
    os.makedirs(WEB, exist_ok=True)
    # Full-bleed squares: iOS and Android round the corners themselves, and the
    # face stays inside the maskable safe circle (40% of the size).
    for s in (180, 192, 512):
        tile(s, 0.37, 0).save(os.path.join(WEB, f'icon-{s}.png'))
    with open(os.path.join(WEB, 'icon.svg'), 'w') as f:
        f.write(SVG)
    print('web icons ->', WEB)

    if os.path.isdir(ANDROID):
        dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
        for name, m in dens.items():
            out = os.path.join(ANDROID, f'mipmap-{name}')
            os.makedirs(out, exist_ok=True)
            tile(round(48 * m), 0.36, 0.22).save(os.path.join(out, 'ic_launcher.png'))
            # adaptive layers are 108dp; launchers show the middle 72dp or less
            face(round(108 * m), 0.30).save(os.path.join(out, 'ic_launcher_foreground.png'))
            face(round(108 * m), 0.30, mono=True).save(os.path.join(out, 'ic_launcher_monochrome.png'))
            # the small white icon in the status bar for timer and reminder notifications
            stat = os.path.join(ANDROID, f'drawable-{name}')
            os.makedirs(stat, exist_ok=True)
            face(round(24 * m), 0.46, mono=True).save(os.path.join(stat, 'ic_stat_nicko.png'))
        print('android icons ->', ANDROID)

    if os.path.isdir(PC):
        # Each size drawn on its own, so the small ones stay crisp in the taskbar.
        sizes = (256, 128, 64, 48, 32, 24, 16)
        imgs = [tile(s, 0.36, 0.22) for s in sizes]
        imgs[0].save(os.path.join(PC, 'nicko.ico'), sizes=[(s, s) for s in sizes], append_images=imgs[1:])
        print('windows icon ->', PC)


SVG = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 140">
<rect width="140" height="140" fill="#2a3cff"/>
<g transform="translate(70 70) scale(0.86) translate(-70 -64)">
<line x1="70" y1="30" x2="70" y2="15" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
<circle cx="70" cy="11" r="7" fill="#ff5a4f"/>
<circle cx="70" cy="76" r="48" fill="#fff"/>
<path d="M22 76a48 48 0 0 0 96 0a48 39 0 0 1-96 0z" fill="#cfd5ff"/>
<ellipse cx="54" cy="70" rx="7" ry="9.5" fill="#0d1233"/><ellipse cx="86" cy="70" rx="7" ry="9.5" fill="#0d1233"/>
<circle cx="56.5" cy="66" r="2.4" fill="#fff"/><circle cx="88.5" cy="66" r="2.4" fill="#fff"/>
<circle cx="40" cy="88" r="6.5" fill="#ff5a4f" opacity=".5"/><circle cx="100" cy="88" r="6.5" fill="#ff5a4f" opacity=".5"/>
<path d="M59 91q11 10 22 0" fill="none" stroke="#0d1233" stroke-width="4" stroke-linecap="round"/>
</g>
</svg>
'''

if __name__ == '__main__':
    main()
