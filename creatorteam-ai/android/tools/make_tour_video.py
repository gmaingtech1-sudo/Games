#!/usr/bin/env python3
"""Builds the CreatorTeam AI walkthrough video from the frames rendered by VideoFramesTest.

    ./gradlew recordRoborazziDebug --tests '*VideoFramesTest'
    python3 tools/make_tour_video.py app/build/outputs/video-frames ../docs/creatorteam-ai-tour.mp4

Needs Python 3 with numpy and Pillow, and ffmpeg on the PATH. The soundtrack is
synthesised here, so there's nothing to license.
"""
import math
import os
import subprocess
import sys
import tempfile
import wave

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS = 1080, 1920, 30
SCENE_S, FADE_S, INTRO_S, OUTRO_S = 4.2, 0.5, 3.6, 4.4
HERE = os.path.dirname(os.path.abspath(__file__))
FONT_DIR = os.path.join(HERE, "..", "app", "src", "main", "res", "font")
BOLD = os.path.join(FONT_DIR, "space_grotesk_bold.ttf")
MEDIUM = os.path.join(FONT_DIR, "space_grotesk_medium.ttf")

CYAN = (34, 211, 238)
TEXT = (232, 236, 255)
MUTED = (160, 170, 210)

SCENES = [
    ("01_home", "Your dashboard", "Channel overview, active projects and what's next, in one place."),
    ("02_team", "Your AI team", "You direct. ChatGPT researches and writes. Claude reviews and checks."),
    ("03_thread_chatgpt", "Ask both at once", "Send one message to ChatGPT and Claude, then compare their answers."),
    ("04_thread_claude", "Claude checks the facts", "Approve or reject every suggestion. Nothing is used without you."),
    ("05_project", "Projects and tasks", "Give tasks to yourself, ChatGPT or Claude, with deadlines."),
    ("06_create", "Create", "Video studio, thumbnails, voice and media in one place."),
    ("07_brief", "Plan each video", "Pick the topic, style and length. It works out running time, words and scenes."),
    ("08_writing", "Script, narration, titles", "One AI drafts each section, the other reviews it, and you approve."),
    ("09_storyboard", "Scene-by-scene storyboard", "Visuals, narration, on-screen text and music for every scene."),
    ("10_thumbnail", "Thumbnail creator", "1280×720 space templates. Export it, or set it on a YouTube video."),
    ("11_media", "Voice and media", "Free phone voices now. British AI voices, music, images and video clips once connected."),
    ("12_analyser", "Performance analyser", "Enter or import your numbers and get practical next steps."),
    ("13_metric", "See what worked", "Each video is compared with your channel, number by number."),
    ("14_settings", "Your keys stay safe", "API keys live on your own backend, never on your phone."),
]


def font(path, size):
    return ImageFont.truetype(path, size)


def wrap(draw, text, fnt, width):
    words, lines, line = text.split(), [], ""
    for w in words:
        test = (line + " " + w).strip()
        if draw.textlength(test, font=fnt) <= width:
            line = test
        else:
            lines.append(line)
            line = w
    if line:
        lines.append(line)
    return lines


def starfield(seed=7, height=H + 600):
    rng = np.random.default_rng(seed)
    y = np.linspace(0, 1, height)[:, None]
    x = np.linspace(0, 1, W)[None, :]
    base = np.zeros((height, W, 3), np.float32)
    base[..., 0] = 6 + 20 * (1 - y) * x
    base[..., 1] = 9 + 6 * (1 - y)
    base[..., 2] = 28 + 40 * (1 - y) * (0.6 + 0.4 * x)
    # Soft nebula glows.
    for cx, cy, r, col in [(0.8, 0.12, 0.45, (70, 40, 140)), (0.1, 0.55, 0.5, (20, 60, 120)), (0.7, 0.9, 0.4, (40, 20, 90))]:
        d = np.sqrt((x - cx) ** 2 + ((y - cy) * height / W) ** 2)
        g = np.clip(1 - d / r, 0, 1) ** 2
        base += g[..., None] * np.array(col, np.float32) * 0.5
    img = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    for _ in range(900):
        sx, sy = rng.integers(0, W), rng.integers(0, height)
        b = int(rng.uniform(90, 255))
        r = rng.choice([0, 0, 0, 1, 1, 2], p=[0.35, 0.2, 0.15, 0.15, 0.1, 0.05])
        tint = rng.choice([(1, 1, 1), (0.8, 0.9, 1), (1, 0.95, 0.85)])
        col = tuple(int(b * t) for t in tint)
        d.ellipse([sx - r, sy - r, sx + r, sy + r], fill=col)
    return img


def phone(shot_path, target_h=1400):
    shot = Image.open(shot_path).convert("RGB")
    w = round(shot.width * target_h / shot.height)
    shot = shot.resize((w, target_h), Image.LANCZOS)
    bezel, radius = 16, 58
    pw, ph = w + 2 * bezel, target_h + 2 * bezel
    out = Image.new("RGBA", (pw + 120, ph + 120), (0, 0, 0, 0))
    glow = Image.new("RGBA", out.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).rounded_rectangle([50, 50, 70 + pw, 70 + ph], radius + 20, fill=(90, 110, 255, 120))
    out.alpha_composite(glow.filter(ImageFilter.GaussianBlur(36)))
    body = Image.new("RGBA", (pw, ph), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    bd.rounded_rectangle([0, 0, pw - 1, ph - 1], radius + bezel, fill=(10, 13, 30, 255), outline=(80, 96, 170, 255), width=3)
    mask = Image.new("L", shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, target_h - 1], radius, fill=255)
    body.paste(shot, (bezel, bezel), mask)
    out.alpha_composite(body, (60, 60))
    return out


def caption_layer(title, subtitle):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tf, sf = font(BOLD, 66), font(MEDIUM, 38)
    y = 96
    for line in wrap(d, title, tf, W - 140):
        d.text((W / 2, y), line, font=tf, fill=TEXT, anchor="mt")
        y += 78
    y += 10
    for line in wrap(d, subtitle, sf, W - 160):
        d.text((W / 2, y), line, font=sf, fill=MUTED, anchor="mt")
        y += 50
    ff = font(MEDIUM, 28)
    d.text((W / 2, H - 46), "Sample project data  ·  CreatorTeam AI for Android", font=ff, fill=(120, 130, 175), anchor="mb")
    return layer


def title_card(lines):
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    y = H / 2 - sum(l[2] for l in lines) / 2
    for text, fnt, height, colour in lines:
        d.text((W / 2, y), text, font=fnt, fill=colour, anchor="mt")
        y += height
    return layer


def ease(t):
    return 0.5 - 0.5 * math.cos(math.pi * min(max(t, 0), 1))


def render_scene_frame(bg_full, t_global, phone_img, cap, local_t, dur):
    off = int((t_global * 14) % 600)
    frame = bg_full.crop((0, off, W, off + H)).convert("RGBA")
    if phone_img is not None:
        p = local_t / dur
        scale = 1.0 + 0.035 * ease(p)
        pw, ph = phone_img.size
        img = phone_img.resize((round(pw * scale * 0.92), round(ph * scale * 0.92)), Image.BILINEAR)
        rise = int(24 * (1 - ease(min(local_t / 0.7, 1))))
        top = 318 + rise
        frame.alpha_composite(img, (round((W - img.width) / 2), top - round((img.height - ph * 0.92) / 2)))
    frame.alpha_composite(cap)
    return frame.convert("RGB")


def soundtrack(path, seconds, sr=44100):
    n = int(seconds * sr)
    t = np.arange(n) / sr
    hz = lambda name: 440 * 2 ** (({"C": -9, "C#": -8, "D": -7, "E": -5, "F": -4, "G": -2, "A": 0, "B": 2}[name[:-1]] + 12 * (int(name[-1]) - 4)) / 12)
    chords = [["A2", "E3", "A3", "C4", "E4"], ["F2", "C3", "A3", "E4"], ["C3", "G3", "C4", "E4"], ["G2", "D3", "G3", "B3", "D4"]]
    span = 8.0
    out = np.zeros(n)
    for i in range(int(seconds // span) + 2):
        start = i * span - 2
        env = np.clip((t - start) / 3, 0, 1) * np.clip((start + span + 3 - t) / 3, 0, 1)
        env = 0.5 - 0.5 * np.cos(np.pi * env)
        if not env.any():
            continue
        for note in chords[i % len(chords)]:
            f = hz(note)
            for det in (-0.35, 0.35):
                out += env * (np.sin(2 * np.pi * (f + det) * t) + 0.18 * np.sin(4 * np.pi * (f + det) * t)) / 12
    rng = np.random.default_rng(3)
    for k in range(int(seconds / 1.1)):
        start = k * 1.1 + rng.uniform(0, 0.3)
        chord = chords[int(start // span) % len(chords)]
        f = hz(chord[rng.integers(len(chord))]) * 4
        s = int(start * sr)
        m = min(n - s, int(2.5 * sr))
        if m <= 0:
            break
        tt = np.arange(m) / sr
        out[s:s + m] += 0.05 * np.sin(2 * np.pi * f * tt) * np.exp(-tt * 2.2) * np.clip(tt / 0.01, 0, 1)
    d = int(0.43 * sr)
    for i in range(d, n):
        out[i] += 0.33 * out[i - d]
    out *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.11 * t)
    out *= np.clip(t / 2.5, 0, 1) * np.clip((seconds - t) / 3.5, 0, 1)
    out = out / np.max(np.abs(out)) * 0.32
    pcm = (out * 32767).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def main():
    frames_dir, out_path = sys.argv[1], sys.argv[2]
    bg = starfield()
    intro = title_card([
        ("SPACE TO SCALE TV", font(MEDIUM, 44), 90, CYAN),
        ("CreatorTeam AI", font(BOLD, 104), 150, TEXT),
        ("You direct.", font(MEDIUM, 50), 66, MUTED),
        ("ChatGPT drafts. Claude reviews.", font(MEDIUM, 50), 66, MUTED),
        ("You approve.", font(MEDIUM, 50), 66, MUTED),
    ])
    outro = title_card([
        ("CreatorTeam AI", font(BOLD, 96), 140, TEXT),
        ("Install the APK", font(MEDIUM, 50), 70, MUTED),
        ("Connect your backend", font(MEDIUM, 50), 70, MUTED),
        ("Grow Space To Scale TV", font(MEDIUM, 50), 110, MUTED),
        ("Your channel. Your keys. Your decisions.", font(MEDIUM, 38), 60, CYAN),
    ])
    timeline = [(None, intro, INTRO_S)]
    for name, title, sub in SCENES:
        timeline.append((phone(os.path.join(frames_dir, name + ".png")), caption_layer(title, sub), SCENE_S))
    timeline.append((None, outro, OUTRO_S))
    total = sum(s[2] for s in timeline) - FADE_S * (len(timeline) - 1)

    with tempfile.TemporaryDirectory() as tmp:
        audio = os.path.join(tmp, "music.wav")
        soundtrack(audio, total)
        ff = subprocess.Popen([
            "ffmpeg", "-y", "-loglevel", "error",
            "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
            "-i", audio,
            "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
            "-c:a", "aac", "-b:a", "128k", "-shortest", out_path,
        ], stdin=subprocess.PIPE)
        starts, acc = [], 0.0
        for _, _, dur in timeline:
            starts.append(acc)
            acc += dur - FADE_S
        for fi in range(int(total * FPS)):
            tg = fi / FPS
            active = [i for i, s in enumerate(starts) if s <= tg < s + timeline[i][2]]
            imgs = []
            for i in active[-2:]:
                ph, cap, dur = timeline[i]
                local = tg - starts[i]
                img = render_scene_frame(bg, tg, ph, cap, local, dur)
                alpha = 1.0
                if i > 0 and local < FADE_S:
                    alpha = ease(local / FADE_S)
                imgs.append((np.asarray(img, np.float32), alpha))
            if len(imgs) == 2:
                (a, _), (b, al) = imgs
                frame = a * (1 - al) + b * al
            else:
                frame = imgs[0][0]
            ff.stdin.write(frame.astype(np.uint8).tobytes())
        ff.stdin.close()
        if ff.wait() != 0:
            sys.exit("ffmpeg failed")
    print(f"Wrote {out_path} ({total:.1f} s)")


if __name__ == "__main__":
    main()
