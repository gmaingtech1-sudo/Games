"""Synthesises the Space To Scale intro/outro sound effects as 48 kHz stereo WAVs.

Usage: python3 sfx.py [out dir]   (default: out/ next to this file)
Writes intro_sfx.wav, outro_sfx.wav (accents to lay over a video's own music)
and outro_standalone.wav (the accents over a soft pad, for the outro on its own).
The chime notes are F, A and D, so they sit well over music in D minor or F major.
"""
import os
import sys
import wave

import numpy as np

SR = 48000
rng = np.random.default_rng(3)


def buf(sec):
    return np.zeros((int(SR * sec), 2))


def env_exp(n, tau):
    return np.exp(-np.arange(n) / (SR * tau))


def add(dst, t, sig, gain=1.0, pan=0.0):
    i = int(t * SR)
    if sig.ndim == 1:
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        sig = np.stack([sig * l * 1.414, sig * r * 1.414], 1)
    n = min(len(sig), len(dst) - i)
    if n > 0:
        dst[i:i + n] += sig[:n] * gain


def onepole_lp(x, fc):
    """Low-pass with a time-varying cutoff (fc may be an array)."""
    fc = np.broadcast_to(fc, x.shape)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty_like(x)
    s = 0.0
    for i in range(len(x)):
        s = (1 - a[i]) * x[i] + a[i] * s
        y[i] = s
    return y


def bandnoise(sec, f_from, f_to, curve=1.0):
    n = int(SR * sec)
    u = np.linspace(0, 1, n) ** curve
    fc = f_from * (f_to / f_from) ** u
    w = rng.standard_normal(n)
    hp = w - onepole_lp(w, fc * 0.5)
    return onepole_lp(onepole_lp(hp, fc), fc)


def whoosh(sec, f_from, f_to, attack, curve=1.0, stereo_sweep=0.0):
    n = int(SR * sec)
    x = bandnoise(sec, f_from, f_to, curve)
    t = np.linspace(0, 1, n)
    e = np.where(t < attack, (t / attack) ** 2, np.exp(-(t - attack) / max(1e-3, (1 - attack) * 0.35)))
    x = x * e
    x /= np.abs(x).max() + 1e-9
    if stereo_sweep:
        p = np.linspace(-stereo_sweep, stereo_sweep, n)
        l, r = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)
        return np.stack([x * l * 1.414, x * r * 1.414], 1)
    return x


def boom(sec=1.6, f0=70, f1=36, tau=0.45):
    n = int(SR * sec)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t / 0.12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(2.2 * np.sin(ph)) / np.tanh(2.2) * env_exp(n, tau)  # saturate so phone speakers hear it
    click = rng.standard_normal(n) * env_exp(n, 0.004)
    x = x + 0.25 * onepole_lp(click, 2500)
    a = np.minimum(1, t / 0.004)
    return x * a


def bell(freqs, sec=3.0, tau=0.9, bright=1.0):
    n = int(SR * sec)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for k, f in enumerate(freqs):
        pan = (k / max(1, len(freqs) - 1)) * 1.2 - 0.6
        partials = [(1, 1.0, tau), (2.76, 0.35 * bright, tau * 0.35), (5.4, 0.15 * bright, tau * 0.18), (2.0, 0.2, tau * 0.6)]
        s = np.zeros(n)
        for ratio, amp, tt in partials:
            s += amp * np.sin(2 * np.pi * f * ratio * t + k) * env_exp(n, tt)
        s *= np.minimum(1, t / 0.003)
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        out[:, 0] += s * l
        out[:, 1] += s * r
    return out / len(freqs)


def tick(f=3400):
    n = int(SR * 0.09)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) * env_exp(n, 0.012)
    s += 0.6 * np.sin(2 * np.pi * f * 0.5 * t) * env_exp(n, 0.02)
    s += 0.3 * onepole_lp(rng.standard_normal(n), 6000) * env_exp(n, 0.003)
    return s


def pop():
    n = int(SR * 0.25)
    t = np.arange(n) / SR
    f = 320 + 700 * (1 - np.exp(-t / 0.03))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * env_exp(n, 0.06) * np.minimum(1, t / 0.002)
    return s


def sparkle(sec, base, count, seed):
    r = np.random.default_rng(seed)
    out = buf(sec + 0.6)
    notes = [base * m for m in (1, 1.25, 1.5, 2, 2.5, 3)]
    for i in range(count):
        tt = sec * i / count + r.uniform(0, 0.03)
        f = notes[r.integers(len(notes))]
        n = int(SR * 0.5)
        x = np.arange(n) / SR
        s = np.sin(2 * np.pi * f * x) * env_exp(n, 0.12) * np.minimum(1, x / 0.002)
        add(out, tt, s, 0.5, pan=(i / count) * 1.6 - 0.8)
    return out


def pad(sec, freqs, fade_in, fade_out):
    n = int(SR * sec)
    t = np.arange(n) / SR
    out = np.zeros((n, 2))
    for k, f in enumerate(freqs):
        for d, side in ((-0.15, 0), (0.15, 1)):
            ff = f * 2 ** (d / 12)
            s = sum(np.sin(2 * np.pi * ff * h * t + k + h) / h ** 1.6 for h in range(1, 6))
            out[:, side] += s
    e = np.minimum(1, t / fade_in) * np.minimum(1, (sec - t) / fade_out)
    out *= e[:, None]
    out[:, 0] = onepole_lp(out[:, 0], 1800)
    out[:, 1] = onepole_lp(out[:, 1], 1800)
    return out / np.abs(out).max()


def reverb(x, sec=1.8, mix=0.25):
    """Cheap stereo reverb: a few decaying feedback combs."""
    out = x.copy()
    for ch in range(2):
        acc = np.zeros(len(x))
        for d, g in ((0.0297, 0.80), (0.0371, 0.78), (0.0411, 0.76), (0.0437, 0.74)):
            dd = int(d * SR * (1.0 + 0.07 * ch))
            y = x[:, ch]
            # sum of decaying echoes (a feedback comb, unrolled)
            k = 1
            while True:
                off = dd * k
                gain = g ** k
                if off >= len(y) or gain < 0.01:
                    break
                acc[off:] += x[:len(y) - off, ch] * gain
                k += 1
        out[:, ch] += onepole_lp(acc, 3500) * mix / 4
    return out


def norm_peak(x, db):
    return x / (np.abs(x).max() + 1e-9) * 10 ** (db / 20)


def write(path, x):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype('<i2')
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out')
os.makedirs(OUT, exist_ok=True)

# Chime notes: F, A, D (D minor / F major).
F5, A5, D6, F6, C6 = 698.46, 880.0, 1174.66, 1396.91, 1046.5

# ---------------- INTRO (3.0 s of picture, sound runs on 1.5 s into the video) ----------------
intro = buf(4.5)
add(intro, 0.0, whoosh(1.2, 5200, 260, attack=0.08, curve=0.6, stereo_sweep=0.0) * 0.55)    # warp braking
add(intro, 0.0, whoosh(0.32, 400, 3800, attack=0.95), 0.25)                                 # swell into the flash
add(intro, 0.22, bell([F6 * 2], sec=1.2, tau=0.25, bright=0.4), 0.35)                       # star-point glint
add(intro, 0.72, boom(1.8, 95, 46, 0.5), 0.75)                                              # badge lands
add(intro, 0.74, bell([F5, A5, D6, F6], sec=3.5, tau=1.1), 0.75)                            # golden chime
for i in range(5):                                                                          # ruler ticks
    add(intro, 1.02 + i * 0.09, tick(3000 + i * 180), 0.22, pan=-0.6 + i * 0.3)
add(intro, 1.0, whoosh(0.6, 900, 2600, attack=0.35), 0.18)                                  # title swish
add(intro, 2.2, whoosh(0.85, 300, 6500, attack=0.93, curve=1.6, stereo_sweep=0.0), 0.6)    # exit riser
add(intro, 2.2, bell([F5 / 2], sec=0.9, tau=0.5, bright=0.2) * np.linspace(0, 1, int(SR * 0.9))[:, None] ** 2, 0.25)
add(intro, 3.0, whoosh(1.4, 4000, 180, attack=0.02, curve=0.5), 0.45)                       # whoomph into the video
add(intro, 3.0, boom(1.4, 80, 42, 0.35), 0.4)
intro = reverb(intro, mix=0.35)
fade = np.ones(len(intro)); fade[-int(SR * 0.8):] = np.linspace(1, 0, int(SR * 0.8)) ** 2
intro *= fade[:, None]
intro = norm_peak(intro, -4.0)
write(os.path.join(OUT, 'intro_sfx.wav'), intro)

# ---------------- OUTRO accents (laid over the video's music) ----------------
outro = buf(7.0)
add(outro, 0.05, whoosh(0.7, 3000, 400, attack=0.5), 0.25)
add(outro, 0.5, boom(1.2, 85, 46, 0.35), 0.4)
add(outro, 0.52, bell([F5, A5, D6], sec=3.0, tau=1.0), 0.7)
for i in range(5):
    add(outro, 0.82 + i * 0.07, tick(3000 + i * 180), 0.16, pan=-0.6 + i * 0.3)
add(outro, 1.42, pop(), 0.35)
add(outro, 2.35, sparkle(0.6, D6, 6, 1), 0.16)
add(outro, 4.25, sparkle(0.6, F5 * 2, 6, 2), 0.14)
outro = reverb(outro, mix=0.35)
outro = norm_peak(outro, -9.0)
write(os.path.join(OUT, 'outro_sfx.wav'), outro)

# Stand-alone outro (for reuse on other videos): same accents over a soft pad in the same key.
p = pad(6.5, [F5 / 4, A5 / 4, D6 / 4, F5 / 2], fade_in=0.6, fade_out=1.0)
solo = buf(6.5)
add(solo, 0, p, 10 ** (-20 / 20))
add(solo, 0, outro[:len(solo)], 1.0)
fade = np.ones(len(solo)); fade[-int(SR * 0.7):] = np.linspace(1, 0, int(SR * 0.7)) ** 2
write(os.path.join(OUT, 'outro_standalone.wav'), norm_peak(solo * fade[:, None], -6.0))
print('ok')
