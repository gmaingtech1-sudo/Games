#!/usr/bin/env python3
"""Build the soundtrack and the timeline of "The Magic Ruby" film from screenplay.json.

Every spoken line is voiced with the Kokoro text-to-speech model (run locally, offline);
the music score and the sound effects are synthesised from scratch in numpy.

    python build_audio.py --models DIR --cache DIR --wav OUT.wav

DIR must hold kokoro-v1.0.onnx and voices-v1.0.bin, from
https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0

Writes ../js/timeline.js (scene, line and cue times the film is driven by),
../audio/film.m4a (the soundtrack the web player streams) and OUT.wav (lossless, for the video).
"""
import argparse
import hashlib
import json
import math
import os
import subprocess
from fractions import Fraction

import numpy as np
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


# ----------------------------------------------------------------------------- helpers

def rng(seed):
    return np.random.default_rng(seed)


def sos(kind, freq, order=2):
    return butter(order, freq, kind, fs=SR, output='sos')


def filt(x, kind, freq, order=2):
    return sosfilt(sos(kind, freq, order), x, axis=0)


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def env_adsr(n, a, d, s, r_start, r):
    """Attack / decay to sustain level / release starting at sample r_start lasting r samples."""
    e = np.full(n, s, dtype=np.float64)
    a = max(1, a)
    e[:a] = np.linspace(0, 1, a)
    d_end = min(n, a + d)
    if d_end > a:
        e[a:d_end] = np.linspace(1, s, d_end - a)
    if r_start < n:
        rr = np.arange(n - r_start)
        e[r_start:] *= np.clip(1 - rr / max(1, r), 0, 1)
    return e


def pan(x, p):
    """Mono to stereo, p in [-1, 1]."""
    a = (p + 1) * math.pi / 4
    return np.stack([x * math.cos(a), x * math.sin(a)], axis=1)


def add(dst, src, at):
    """Mix src (n,2) into dst (N,2) at sample offset at, clipping to bounds."""
    if at >= len(dst):
        return
    if at < 0:
        src = src[-at:]
        at = 0
    n = min(len(src), len(dst) - at)
    if n > 0:
        dst[at:at + n] += src[:n]


def make_ir(length, decay, seed, bright=6500):
    n = int(SR * length)
    t = np.arange(n) / SR
    r = rng(seed)
    ir = r.standard_normal((n, 2)) * np.exp(-decay * t)[:, None]
    ir = filt(ir, 'low', bright)
    pre = int(0.012 * SR)
    ir[:pre] *= np.linspace(0, 1, pre)[:, None]
    ir /= np.sqrt((ir ** 2).sum() / 2)
    return ir


IR_ROOM = None
IR_HALL = None


def reverb(x, amount, hall=False):
    """x mono -> stereo wet signal (same length + tail)."""
    ir = IR_HALL if hall else IR_ROOM
    wl = fftconvolve(x, ir[:, 0])
    wr = fftconvolve(x, ir[:, 1])
    return np.stack([wl, wr], axis=1) * amount


# ----------------------------------------------------------------------------- voices

def trim(a, thr=0.006, margin=0.03, sr=24000):
    idx = np.where(np.abs(a) > thr)[0]
    if len(idx) == 0:
        return a
    m = int(margin * sr)
    return a[max(0, idx[0] - m):min(len(a), idx[-1] + m)]


def voice_line(kokoro, text, cfg, cache):
    key = hashlib.sha1(json.dumps([text, cfg], sort_keys=True).encode()).hexdigest()[:16]
    path = os.path.join(cache, key + '.npy')
    if os.path.exists(path):
        return np.load(path)
    p = cfg.get('pitch', 1.0)
    speed = min(2.0, max(0.5, cfg.get('speed', 1.0) / p))
    audio, sr = kokoro.create(text, voice=cfg['voice'], speed=speed, lang='en-gb')
    audio = trim(np.asarray(audio, dtype=np.float64), sr=sr)
    if abs(p - 1) > 1e-3:
        fr = Fraction(1 / p).limit_denominator(240)
        audio = resample_poly(audio, fr.numerator, fr.denominator)
    audio = resample_poly(audio, SR // 300, sr // 300)  # 24 kHz -> 44.1 kHz
    # loudness: normalise the RMS of the voiced part
    frame = 1024
    k = len(audio) // frame
    rms = np.sqrt((audio[:k * frame].reshape(k, frame) ** 2).mean(axis=1)) if k else np.array([0.1])
    voiced = rms[rms > rms.max() * 0.2] if rms.max() > 0 else rms
    level = float(np.sqrt((voiced ** 2).mean())) or 0.1
    audio = audio * (0.12 / level)
    peak = np.abs(audio).max()
    if peak > 0.9:
        audio *= 0.9 / peak
    if cfg.get('whisper'):
        r = rng(len(text))
        e = np.abs(audio)
        e = filt(e, 'low', 30)
        noise = filt(r.standard_normal(len(audio)), 'band', [1800, 7000]) * e * 1.4
        audio = filt(audio, 'high', 260) * 0.75 + noise
    np.save(path, audio.astype(np.float32))
    return audio.astype(np.float32)


def lip_env(audio, fps=30):
    hop = SR // fps
    n = max(1, len(audio) // hop)
    a = audio[:n * hop].reshape(n, hop)
    rms = np.sqrt((a.astype(np.float64) ** 2).mean(axis=1))
    m = rms.max() or 1
    v = np.clip(np.round(rms / m * 9 * 1.3), 0, 9).astype(int)
    return ''.join(str(x) for x in v)


# ----------------------------------------------------------------------------- music

QUAL = {'M': [0, 4, 7], 'm': [0, 3, 7], 'sus': [0, 5, 7], 'dim': [0, 3, 6], '7': [0, 4, 7, 10],
        'm7': [0, 3, 7, 10], 'add9': [0, 4, 7, 14]}
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def chord(name):
    root = NAMES[name[0]]
    rest = name[1:]
    if rest.startswith('#'):
        root += 1
        rest = rest[1:]
    elif rest.startswith('b'):
        root -= 1
        rest = rest[1:]
    q = rest or 'M'
    return root % 12, QUAL[q]


TABLE_N = 4096


def table(weights):
    ph = np.arange(TABLE_N) / TABLE_N
    w = np.zeros(TABLE_N)
    for k, a in enumerate(weights, 1):
        if a:
            w += a * np.sin(2 * np.pi * k * ph)
    w /= np.abs(w).max()
    return np.append(w, w[0])


def formant(k, f0):
    f = k * f0
    g = lambda c, b: math.exp(-((f - c) / b) ** 2)
    return (g(720, 160) + 0.7 * g(1150, 220) + 0.25 * g(2650, 320) + 0.06) / k ** 0.5


TABLES = {}


def tab(name, f0=220):
    key = (name, round(f0 / 40) if name == 'choir' else 0)
    if key in TABLES:
        return TABLES[key]
    if name == 'strings':
        w = [1 / k ** 1.05 for k in range(1, 16)]
    elif name == 'warm':
        w = [1 / k ** 2.2 for k in range(1, 10)]
    elif name == 'choir':
        w = [formant(k, f0) for k in range(1, 22)]
    elif name == 'saw':
        w = [1 / k for k in range(1, 20)]
    elif name == 'dark':
        w = [1 / k ** 1.8 for k in range(1, 8)]
    elif name == 'brass':
        w = [1 / k ** 0.8 for k in range(1, 16)]
    elif name == 'flute':
        w = [1, 0.12, 0.05, 0.02]
    else:
        w = [1]
    TABLES[key] = table(w)
    return TABLES[key]


def osc(tbl, f, n, vib=0.0, vib_rate=5.0, phase0=0.0):
    t = np.arange(n) / SR
    ph = f * t + phase0
    if vib:
        ph -= f * vib / (2 * np.pi * vib_rate) * np.cos(2 * np.pi * vib_rate * t)
    idx = (ph % 1.0) * TABLE_N
    return np.interp(idx, np.arange(TABLE_N + 1), tbl)


def note_pad(f, dur, timbre, r, rel=1.6, att=0.5):
    n = int((dur + rel) * SR)
    out = np.zeros((n, 2))
    tb = tab(timbre, f)
    for det, p in ((-6, -0.6), (6, 0.6)):
        fd = f * 2 ** (det / 1200)
        vib = 0.004 if timbre in ('strings', 'choir') else 0.0015
        x = osc(tb, fd, n, vib=vib, vib_rate=4.6 + r.uniform(-.5, .5), phase0=r.uniform())
        out += pan(x, p)
    e = env_adsr(n, int(att * SR), int(0.3 * SR), 0.85, int(dur * SR), int(rel * SR))
    return out * e[:, None] * 0.5


def note_pluck(f, dur, timbre, r, decay=2.5):
    n = int(min(dur + 1.2, 3.0) * SR)
    t = np.arange(n) / SR
    bright = osc(tab('saw'), f, n, phase0=r.uniform())
    dark = osc(tab('warm'), f, n, phase0=r.uniform())
    b = np.exp(-t * (14 if timbre == 'pizz' else 7))
    x = bright * b + dark * (1 - b)
    d = decay * (2.5 if timbre == 'pizz' else 1)
    e = np.exp(-t * d) * np.minimum(1, t / 0.003)
    return pan(x * e, r.uniform(-.4, .4))


def note_bell(f, dur, timbre, r):
    n = int(3.2 * SR)
    t = np.arange(n) / SR
    if timbre == 'celesta':
        parts = [(1, 1, 2.2), (2.0, .32, 4), (3.0, .12, 6), (4.02, .08, 8)]
    else:  # bell
        parts = [(1, 1, 1.3), (2.76, .5, 2.2), (5.4, .25, 3.5), (8.93, .12, 5), (0.5, .3, 1.0)]
    x = np.zeros(n)
    for ratio, amp, dec in parts:
        x += amp * np.sin(2 * np.pi * f * ratio * t + r.uniform(0, 6.28)) * np.exp(-t * dec)
    x *= np.minimum(1, t / 0.002)
    return pan(x * 0.5, r.uniform(-.5, .5))


def note_brass(f, dur, r):
    n = int((dur + 0.6) * SR)
    t = np.arange(n) / SR
    x = osc(tab('brass'), f, n, vib=0.003, phase0=r.uniform()) * 0.6 + osc(tab('dark'), f * 1.003, n) * 0.6
    e = env_adsr(n, int(0.05 * SR), int(0.25 * SR), 0.7, int(dur * SR), int(0.5 * SR))
    x = filt(x * e, 'low', 2600)
    return pan(x, r.uniform(-.2, .2))


def note_flute(f, dur, r):
    n = int((dur + 0.4) * SR)
    x = osc(tab('flute'), f, n, vib=0.006, vib_rate=5.2)
    breath = filt(r.standard_normal(n), 'band', [f * 1.5, min(f * 6, 16000)]) * 0.04
    e = env_adsr(n, int(0.08 * SR), int(0.2 * SR), 0.8, int(dur * SR), int(0.35 * SR))
    return pan((x + breath) * e, r.uniform(-.3, .3))


def drum(kind, r):
    if kind == 'taiko':
        n = int(1.4 * SR)
        t = np.arange(n) / SR
        f = 58 + 70 * np.exp(-t * 30)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4.5)
        x += filt(r.standard_normal(n), 'low', 500) * np.exp(-t * 28) * 0.8
        return pan(x * 0.9, r.uniform(-.15, .15))
    if kind == 'timp':
        n = int(2.4 * SR)
        t = np.arange(n) / SR
        f = 73.4 * (1 + 0.04 * np.exp(-t * 8))
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.8)
        x += 0.4 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) * np.exp(-t * 3)
        x += filt(r.standard_normal(n), 'low', 900) * np.exp(-t * 20) * 0.5
        return pan(x * 0.8, 0)
    if kind == 'tick':
        n = int(0.12 * SR)
        t = np.arange(n) / SR
        x = filt(r.standard_normal(n), 'band', [2500, 6000]) * np.exp(-t * 90)
        x += np.sin(2 * np.pi * 3100 * t) * np.exp(-t * 120) * 0.5
        return pan(x * 0.9, 0.25)
    if kind == 'snare':
        n = int(0.5 * SR)
        t = np.arange(n) / SR
        x = filt(r.standard_normal(n), 'band', [900, 7000]) * np.exp(-t * 18)
        return pan(x * 0.4, r.uniform(-.2, .2))
    raise ValueError(kind)


RUBY_MIN = [(74, 1), (69, 1), (77, 2), (76, 1), (74, 1), (72, 1), (74, 3)]
RUBY_MAJ = [(74, 1), (69, 1), (78, 2), (76, 1), (74, 1), (73, 1), (74, 3)]
FOREST = [(69, 1.5), (72, .5), (74, 2), (77, 1), (76, 1), (72, 2)]

L = lambda kind, **kw: (kind, kw)
MOODS = {
    'ruby': dict(bpm=60, bpc=4, chords=['Dm', 'Bb', 'F', 'C'], layers=[
        L('pad', tim='warm', oct=3, gain=.2), L('pad', tim='choir', oct=4, gain=.06),
        L('motif', tim='celesta', notes=RUBY_MIN, oct=0, gain=.16, start=0, every=16),
        L('bass', oct=2, gain=.13), L('shimmer', gain=.035, rate=.5)]),
    'war': dict(bpm=84, bpc=4, chords=['Dm', 'Bb', 'Gm', 'A'], layers=[
        L('pad', tim='choir', oct=4, gain=.12), L('pad', tim='strings', oct=3, gain=.13),
        L('bass', oct=2, gain=.17, pulse=2), L('perc', drum='taiko', pat='x..x..x.x.x.x...', sub=4, gain=.32),
        L('perc', drum='timp', pat='x...............', sub=4, gain=.22),
        L('stab', oct=3, gain=.09)]),
    'mystery': dict(bpm=56, bpc=4, chords=['Dm', 'Gm', 'Dm', 'A'], layers=[
        L('pad', tim='warm', oct=3, gain=.17), L('drone', note=38, gain=.08),
        L('arp', tim='harp', pat=[0, 2, 1, 3], rate=1, oct=4, gain=.06), L('shimmer', gain=.025, rate=.3)]),
    'dream': dict(bpm=50, bpc=4, chords=['D', 'E', 'Bm', 'G'], layers=[
        L('pad', tim='choir', oct=4, gain=.1), L('pad', tim='warm', oct=3, gain=.12),
        L('arp', tim='celesta', pat=[0, 1, 2, 3], rate=2, oct=5, gain=.045), L('shimmer', gain=.05, rate=.8)]),
    'town': dict(bpm=92, bpc=4, chords=['D', 'Bm', 'G', 'A'], layers=[
        L('arp', tim='pluck', pat=[0, 1, 2, 1], rate=2, oct=4, gain=.085), L('pad', tim='warm', oct=3, gain=.09),
        L('bass', oct=2, gain=.11, pulse=1), L('motif', tim='flute', notes=RUBY_MAJ, oct=0, gain=.05, start=8, every=32)]),
    'vision': dict(bpm=70, bpc=4, chords=['D', 'A', 'Bm', 'G'], layers=[
        L('pad', tim='strings', oct=3, gain=.17), L('pad', tim='choir', oct=4, gain=.14),
        L('perc', drum='timp', pat='x.......', sub=2, gain=.2), L('motif', tim='brass', notes=RUBY_MAJ, oct=-1, gain=.07, start=0, every=16),
        L('arp', tim='harp', pat=[0, 1, 2, 3], rate=3, oct=4, gain=.05), L('bass', oct=2, gain=.12)]),
    'magic': dict(bpm=100, bpc=4, chords=['Dm', 'Bb', 'Gm', 'A'], layers=[
        L('arp', tim='pizz', pat=[0, 2, 1, 2], rate=2, oct=3, gain=.12), L('motif', tim='celesta', notes=RUBY_MIN, oct=0, gain=.09, start=4, every=16),
        L('pad', tim='warm', oct=3, gain=.07), L('shimmer', gain=.03, rate=.6)]),
    'dark': dict(bpm=60, bpc=8, chords=['Dm', 'Eb', 'Dm', 'C#dim'], layers=[
        L('pad', tim='choir', oct=3, gain=.11), L('drone', note=26, gain=.14), L('pad', tim='dark', oct=2, gain=.1),
        L('perc', drum='timp', pat='x...............', sub=2, gain=.17)]),
    'wonder': dict(bpm=72, bpc=4, chords=['D', 'E', 'Bm', 'G'], layers=[
        L('pad', tim='strings', oct=3, gain=.15), L('pad', tim='choir', oct=4, gain=.07),
        L('arp', tim='harp', pat=[0, 1, 2, 3, 2, 1], rate=3, oct=4, gain=.08),
        L('motif', tim='celesta', notes=RUBY_MAJ, oct=0, gain=.08, start=0, every=16),
        L('bass', oct=2, gain=.11), L('shimmer', gain=.045, rate=.8)]),
    'playful': dict(bpm=112, bpc=4, chords=['D', 'G', 'A', 'D'], layers=[
        L('arp', tim='pizz', pat=[0, 1, 2, 1], rate=2, oct=4, gain=.1), L('arp', tim='celesta', pat=[2, 1, 0, 3], rate=1, oct=5, gain=.04),
        L('bass', oct=2, gain=.1, pulse=1), L('perc', drum='tick', pat='x.x.x.x.', sub=2, gain=.03)]),
    'tension': dict(bpm=96, bpc=4, chords=['Dm', 'Bb', 'Gm', 'A'], layers=[
        L('ost', oct=2, rate=2, gain=.1), L('pad', tim='warm', oct=3, gain=.08),
        L('perc', drum='taiko', pat='x.......', sub=2, gain=.15), L('drone', note=38, gain=.06)]),
    'warm': dict(bpm=66, bpc=4, chords=['D', 'Bm', 'G', 'A'], layers=[
        L('pad', tim='strings', oct=3, gain=.14), L('arp', tim='harp', pat=[0, 1, 2, 1], rate=2, oct=4, gain=.06),
        L('bass', oct=2, gain=.1), L('motif', tim='celesta', notes=RUBY_MAJ, oct=0, gain=.05, start=4, every=16)]),
    'solemn': dict(bpm=54, bpc=4, chords=['Dm', 'Gm', 'Bb', 'A'], layers=[
        L('pad', tim='choir', oct=4, gain=.12), L('pad', tim='strings', oct=3, gain=.11),
        L('bass', oct=2, gain=.1), L('shimmer', gain=.02, rate=.25)]),
    'forest': dict(bpm=80, bpc=4, chords=['Dm', 'C', 'Bb', 'C'], layers=[
        L('arp', tim='harp', pat=[0, 1, 2, 1, 2, 3], rate=3, oct=4, gain=.07), L('motif', tim='flute', notes=FOREST, oct=0, gain=.055, start=4, every=16),
        L('pad', tim='warm', oct=3, gain=.1), L('shimmer', gain=.035, rate=.6)]),
    'danger': dict(bpm=126, bpc=4, chords=['Dm', 'Bb', 'C', 'A'], layers=[
        L('ost', oct=2, rate=4, gain=.09), L('perc', drum='taiko', pat='x..x..x.', sub=2, gain=.28),
        L('stab', oct=3, gain=.08), L('pad', tim='strings', oct=3, gain=.09)]),
    'battle': dict(bpm=132, bpc=4, chords=['Dm', 'Bb', 'F', 'A'], layers=[
        L('perc', drum='taiko', pat='x.x.x..xx.x.x.xx', sub=4, gain=.3), L('perc', drum='snare', pat='....x.......x...', sub=4, gain=.2),
        L('ost', oct=2, rate=4, gain=.09), L('pad', tim='choir', oct=4, gain=.11), L('pad', tim='strings', oct=3, gain=.1),
        L('motif', tim='brass', notes=RUBY_MIN, oct=-1, gain=.08, start=0, every=16), L('bass', oct=2, gain=.13, pulse=2)]),
    'journey': dict(bpm=100, bpc=4, chords=['Dm', 'F', 'C', 'Bb'], layers=[
        L('ost', oct=2, rate=2, gain=.08), L('perc', drum='taiko', pat='x...x...', sub=2, gain=.13),
        L('pad', tim='strings', oct=3, gain=.1), L('motif', tim='flute', notes=RUBY_MIN, oct=0, gain=.045, start=8, every=32)]),
    'hope': dict(bpm=66, bpc=4, chords=['Bb', 'C', 'Dm', 'A'], layers=[
        L('pad', tim='strings', oct=3, gain=.15), L('pad', tim='choir', oct=4, gain=.09),
        L('arp', tim='harp', pat=[0, 1, 2, 3], rate=2, oct=4, gain=.05), L('bass', oct=2, gain=.1)]),
    'triumph': dict(bpm=76, bpc=4, chords=['D', 'A', 'Bm', 'G'], layers=[
        L('pad', tim='strings', oct=3, gain=.17), L('pad', tim='choir', oct=4, gain=.13),
        L('motif', tim='brass', notes=RUBY_MAJ, oct=0, gain=.1, start=0, every=16),
        L('perc', drum='timp', pat='x...x...', sub=2, gain=.18), L('arp', tim='harp', pat=[0, 1, 2, 3], rate=3, oct=4, gain=.05),
        L('bass', oct=2, gain=.13), L('shimmer', gain=.05, rate=1)]),
    'clock': dict(bpm=60, bpc=4, chords=['Dm', 'Bb', 'Gm', 'A'], layers=[
        L('perc', drum='tick', pat='x...', sub=4, gain=.22), L('motif', tim='celesta', notes=RUBY_MIN, oct=12, gain=.08, start=4, every=16),
        L('pad', tim='warm', oct=3, gain=.08), L('drone', note=38, gain=.05)]),
    'finale': dict(bpm=72, bpc=4, chords=['D', 'A', 'Bm', 'G'], layers=[
        L('pad', tim='strings', oct=3, gain=.16), L('pad', tim='choir', oct=4, gain=.1),
        L('motif', tim='celesta', notes=RUBY_MAJ, oct=0, gain=.12, start=0, every=16),
        L('motif', tim='brass', notes=RUBY_MAJ, oct=-12, gain=.05, start=16, every=32),
        L('arp', tim='harp', pat=[0, 1, 2, 3, 2, 1], rate=3, oct=4, gain=.06),
        L('perc', drum='timp', pat='x.......', sub=2, gain=.12), L('bass', oct=2, gain=.11), L('shimmer', gain=.04, rate=.8)]),
}


def render_mood(mood, dur, seed):
    cfg = MOODS[mood]
    r = rng(seed)
    beat = 60.0 / cfg['bpm']
    n = int((dur + 4) * SR)
    out = np.zeros((n, 2))
    chords = [chord(c) for c in cfg['chords']]
    bpc = cfg['bpc']
    total_beats = int(dur / beat) + 2

    def chord_at(b):
        return chords[int(b // bpc) % len(chords)]

    for kind, kw in cfg['layers']:
        g = kw.get('gain', .1)
        if kind == 'pad':
            for ci in range(int(total_beats // bpc) + 1):
                root, q = chords[ci % len(chords)]
                t0 = ci * bpc * beat
                if t0 > dur + 1:
                    break
                base = 12 * (kw['oct'] + 1) + root
                notes = [base + q[0], base + q[1], base + q[2], base + 12]
                if kw['tim'] == 'choir':
                    notes = [base + q[1], base + q[2], base + 12]
                for m in notes:
                    add(out, note_pad(mtof(m), bpc * beat, kw['tim'], r) * g, int(t0 * SR))
        elif kind == 'drone':
            x = note_pad(mtof(kw['note']), dur + 1, 'warm', r, rel=2, att=2)
            add(out, x * g, 0)
        elif kind == 'bass':
            pulse = kw.get('pulse', 0)
            for ci in range(int(total_beats // bpc) + 1):
                root, q = chords[ci % len(chords)]
                t0 = ci * bpc * beat
                if t0 > dur + 1:
                    break
                f = mtof(12 * (kw['oct'] + 1) + root)
                if not pulse:
                    add(out, note_pad(f, bpc * beat, 'dark', r, rel=1.2, att=.2) * g * 1.4, int(t0 * SR))
                else:
                    step = beat / pulse
                    for i in range(int(bpc * pulse)):
                        add(out, note_pluck(f, step, 'pluck', r, decay=4) * g, int((t0 + i * step) * SR))
        elif kind == 'arp':
            step = beat / kw['rate']
            k = 0
            t = 0.0
            while t < dur:
                root, q = chord_at(t / beat)
                tones = q + [q[0] + 12, q[1] + 12]
                m = 12 * (kw['oct'] + 1) + root + tones[kw['pat'][k % len(kw['pat'])] % len(tones)]
                if kw['tim'] in ('celesta', 'bell'):
                    x = note_bell(mtof(m), step, kw['tim'], r)
                else:
                    x = note_pluck(mtof(m), step, kw['tim'], r)
                add(out, x * g * (1.0 if k % len(kw['pat']) == 0 else 0.8), int(t * SR))
                k += 1
                t += step
        elif kind == 'ost':
            step = beat / kw['rate']
            t = 0.0
            k = 0
            while t < dur:
                root, q = chord_at(t / beat)
                m = 12 * (kw['oct'] + 1) + root + (12 if k % 4 == 2 else 0)
                x = note_pluck(mtof(m), step, 'pizz', r)
                add(out, x * g * (1.2 if k % 2 == 0 else 0.8), int(t * SR))
                k += 1
                t += step
        elif kind == 'stab':
            for ci in range(int(total_beats // bpc) + 1):
                root, q = chords[ci % len(chords)]
                t0 = ci * bpc * beat
                if t0 > dur:
                    break
                for iv in q:
                    add(out, note_brass(mtof(12 * (kw['oct'] + 1) + root + iv), beat * 1.5, r) * g, int(t0 * SR))
        elif kind == 'perc':
            pat, sub = kw['pat'], kw['sub']
            step = beat / sub
            k = 0
            t = 0.0
            while t < dur:
                if pat[k % len(pat)] == 'x':
                    acc = 1.0 if k % len(pat) == 0 else 0.75
                    add(out, drum(kw['drum'], r) * g * acc, int(t * SR))
                k += 1
                t += step
        elif kind == 'motif':
            every = kw['every'] * beat
            t = kw['start'] * beat
            while t < dur:
                tt = t
                for m, b in kw['notes']:
                    if tt >= dur:
                        break
                    f = mtof(m + kw['oct'])
                    if kw['tim'] == 'celesta':
                        x = note_bell(f, b * beat, 'celesta', r)
                    elif kw['tim'] == 'brass':
                        x = note_brass(f, b * beat * 0.95, r)
                    else:
                        x = note_flute(f, b * beat * 0.95, r)
                    add(out, x * g, int(tt * SR))
                    tt += b * beat
                t += every
        elif kind == 'shimmer':
            t = r.uniform(0, 1)
            scale = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86]
            while t < dur:
                root, q = chord_at(t / beat)
                m = 12 * 6 + root + q[r.integers(len(q))] + (12 if r.uniform() < .3 else 0)
                add(out, note_bell(mtof(m), .5, 'celesta', r) * g * r.uniform(.4, 1), int(t * SR))
                t += r.exponential(1 / kw['rate'])
    return out


# ----------------------------------------------------------------------------- sound effects

def noise(n, r):
    return r.standard_normal(n)


def sfx(kind, r):
    if kind == 'boom':
        n = int(3.5 * SR)
        t = np.arange(n) / SR
        x = filt(noise(n, r), 'low', 600) * np.exp(-t * 2.2) * 1.4
        f = 30 + 60 * np.exp(-t * 5)
        x += np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 1.6) * 1.1
        x += filt(noise(n, r), 'band', [1000, 5000]) * np.exp(-t * 14) * 0.5
        return pan(x, r.uniform(-.2, .2)) * 0.9
    if kind == 'rumble':
        n = int(4 * SR)
        t = np.arange(n) / SR
        e = np.sin(np.pi * t / 4) ** 2
        x = filt(noise(n, r), 'low', 140, 4) * 3 + np.sin(2 * np.pi * 38 * t) * 0.4
        return pan(x * e, 0) * 0.8
    if kind == 'thunder':
        n = int(5 * SR)
        t = np.arange(n) / SR
        crack = filt(noise(n, r), 'high', 900) * np.exp(-t * 9) * (r.uniform(size=n) > .6)
        roll = filt(noise(n, r), 'low', 300) * np.exp(-t * .9) * (1 + .6 * np.sin(2 * np.pi * 3.3 * t))
        return pan(crack * .7 + roll * 1.3, r.uniform(-.5, .5))
    if kind in ('flash', 'sparkle', 'fireworks'):
        dur = {'flash': 2.6, 'sparkle': 1.6, 'fireworks': 2.4}[kind]
        n = int((dur + 2.5) * SR)
        out = np.zeros((n, 2))
        scale = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98]
        cnt = {'flash': 16, 'sparkle': 9, 'fireworks': 14}[kind]
        for i in range(cnt):
            if kind == 'flash':
                t0 = (i / cnt) ** 1.3 * dur * 0.7
                m = scale[min(len(scale) - 1, int(i / cnt * len(scale)))]
            else:
                t0 = r.uniform(0, dur * .8)
                m = scale[r.integers(len(scale))]
            add(out, note_bell(mtof(m), .3, 'celesta', r) * r.uniform(.25, .5), int(t0 * SR))
        if kind == 'flash':
            t = np.arange(n) / SR
            sw = filt(noise(n, r), 'band', [2000, 9000]) * np.clip(t / (dur * .75), 0, 1) ** 2 * np.exp(-np.maximum(0, t - dur * .75) * 5)
            out += pan(sw * .35, 0)
            hum = np.sin(2 * np.pi * 110 * t) * np.clip(t / dur, 0, 1) * np.exp(-np.maximum(0, t - dur) * 3)
            out += pan(hum * .25, 0)
        if kind == 'fireworks':
            for i in range(6):
                add(out, pan(filt(noise(int(.15 * SR), r), 'band', [600, 4000]) * np.exp(-np.arange(int(.15 * SR)) / SR * 30), r.uniform(-.7, .7)) * .5,
                    int(r.uniform(0, dur) * SR))
        return out
    if kind == 'whoosh':
        n = int(1.8 * SR)
        t = np.arange(n) / SR
        e = np.sin(np.pi * np.clip(t / 1.6, 0, 1)) ** 2
        x = noise(n, r)
        lo = filt(x, 'band', [300, 1200])
        hi = filt(x, 'band', [1500, 6000])
        m = np.clip(t / 1.6, 0, 1)
        y = lo * (1 - m) + hi * m
        out = np.stack([y * e * (1 - m * .6), y * e * (.4 + m * .6)], axis=1)
        return out * 0.9
    if kind in ('creak', 'grind'):
        dur = 2.2 if kind == 'creak' else 3.4
        n = int(dur * SR)
        t = np.arange(n) / SR
        if kind == 'creak':
            rate = 28 + 30 * np.sin(np.pi * t / dur) + r.uniform(-4, 4, n)
            ph = np.cumsum(rate) / SR
            clicks = (np.diff(np.floor(ph), prepend=0) > 0).astype(float)
            x = filt(clicks, 'band', [500, 1600]) * 6 + filt(clicks, 'band', [1800, 3200]) * 3
        else:
            x = filt(noise(n, r), 'low', 500) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * t + r.uniform(0, 3))))
            x += filt(noise(n, r), 'band', [1200, 3000]) * 0.25 * (r.uniform(size=n) > .97)
        e = np.minimum(1, t / .15) * np.minimum(1, (dur - t) / .4)
        return pan(x * e, r.uniform(-.3, .3)) * 0.7
    if kind == 'heartbeat':
        n = int(2.4 * SR)
        out = np.zeros((n, 2))
        for t0, a in ((0, 1), (.28, .7), (1.1, .9), (1.38, .6)):
            m = int(.35 * SR)
            tt = np.arange(m) / SR
            x = np.sin(2 * np.pi * 52 * tt) * np.exp(-tt * 14) * a
            add(out, pan(filt(x, 'low', 200), 0) * 1.4, int(t0 * SR))
        return out
    if kind == 'zap':
        n = int(1.0 * SR)
        t = np.arange(n) / SR
        f = 1600 * np.exp(-t * 5) + 200
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4)
        x += filt(noise(n, r), 'band', [3000, 8000]) * np.exp(-t * 10) * .3
        return pan(x * .5, r.uniform(-.3, .3))
    if kind == 'portal':
        n = int(5 * SR)
        t = np.arange(n) / SR
        e = np.minimum(1, t / 1.2) * np.minimum(1, (5 - t) / 1.5)
        x = (np.sin(2 * np.pi * 55 * t) + .5 * np.sin(2 * np.pi * 110.5 * t)) * (0.7 + .3 * np.sin(2 * np.pi * 5 * t))
        x += filt(noise(n, r), 'band', [400, 2500]) * .5 * (0.5 + .5 * np.sin(2 * np.pi * 1.3 * t))
        return np.stack([x * e * (0.7 + .3 * np.sin(2 * np.pi * .7 * t)), x * e * (0.7 + .3 * np.cos(2 * np.pi * .7 * t))], axis=1) * .6
    if kind == 'shield':
        n = int(2.2 * SR)
        t = np.arange(n) / SR
        x = (np.sin(2 * np.pi * 523 * t) + .6 * np.sin(2 * np.pi * 784 * t) + .3 * np.sin(2 * np.pi * 1310 * t)) * np.exp(-t * 2.5) * (1 + .3 * np.sin(2 * np.pi * 9 * t))
        x += filt(noise(n, r), 'low', 800) * np.exp(-t * 12) * 1.2
        return pan(x * .45, r.uniform(-.3, .3))
    if kind == 'tick':
        n = int(4.2 * SR)
        out = np.zeros((n, 2))
        for i in range(4):
            add(out, drum('tick', r) * (.9 if i % 2 == 0 else .7), int(i * SR))
        return out
    if kind == 'growl':
        n = int(2.0 * SR)
        t = np.arange(n) / SR
        f = 70 + 15 * np.sin(2 * np.pi * 1.5 * t) + r.uniform(-6, 6, n)
        saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
        am = 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 11 * t + r.uniform(0, 3)))
        x = filt(saw * am, 'band', [150, 900]) * 1.6 + filt(noise(n, r), 'band', [200, 1200]) * .5 * am
        e = np.minimum(1, t / .2) * np.minimum(1, (2 - t) / .6)
        return pan(x * e, r.uniform(-.3, .3)) * .9
    if kind == 'chain':
        n = int(1.6 * SR)
        out = np.zeros((n, 2))
        for i in range(10):
            t0 = i * 0.1 + r.uniform(0, .05)
            m = int(.4 * SR)
            tt = np.arange(m) / SR
            x = sum(np.sin(2 * np.pi * f0 * tt) * np.exp(-tt * d) for f0, d in ((2100 + r.uniform(-200, 200), 18), (3400, 25), (5200, 35)))
            add(out, pan(x * .18, r.uniform(-.5, .5)), int(t0 * SR))
        return out
    if kind == 'bell':
        n = int(5 * SR)
        out = note_bell(196, 4, 'bell', r)
        return out * 1.1
    if kind == 'wind':
        n = int(6 * SR)
        t = np.arange(n) / SR
        e = np.sin(np.pi * t / 6) ** 2
        x = filt(noise(n, r), 'band', [250, 900]) * (0.6 + .4 * np.sin(2 * np.pi * .4 * t + r.uniform(0, 3)))
        return np.stack([x * e, np.roll(x, 900) * e], axis=1) * .9
    if kind == 'pop':
        n = int(.3 * SR)
        t = np.arange(n) / SR
        f = 300 + 1200 * t / .3
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)
        return pan(x * .5, 0)
    if kind == 'clicks':
        n = int(3.5 * SR)
        out = np.zeros((n, 2))
        t = 0
        while t < 3.2:
            m = int(.04 * SR)
            tt = np.arange(m) / SR
            x = filt(noise(m, r), 'band', [1500, 5000]) * np.exp(-tt * 150)
            add(out, pan(x * .5, r.uniform(-.8, .8)), int(t * SR))
            t += r.exponential(.09)
        return out
    if kind == 'steps':
        n = int(4 * SR)
        out = np.zeros((n, 2))
        for i in range(5):
            m = int(.3 * SR)
            tt = np.arange(m) / SR
            x = filt(noise(m, r), 'low', 400) * np.exp(-tt * 30) + np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 25) * .6
            add(out, pan(x * .8, .2 * (-1) ** i), int(i * .72 * SR))
        return out
    raise ValueError(kind)


SFX_GAIN = {'boom': .55, 'rumble': .5, 'thunder': .6, 'flash': .5, 'sparkle': .4, 'fireworks': .5, 'whoosh': .3,
            'creak': .35, 'grind': .45, 'heartbeat': .7, 'zap': .4, 'portal': .45, 'shield': .45, 'tick': .5,
            'growl': .6, 'chain': .55, 'bell': .5, 'wind': .35, 'pop': .45, 'clicks': .45, 'steps': .55}


# ----------------------------------------------------------------------------- build

def main():
    global IR_ROOM, IR_HALL
    ap = argparse.ArgumentParser()
    ap.add_argument('--models', required=True)
    ap.add_argument('--cache', required=True)
    ap.add_argument('--wav', required=True)
    ap.add_argument('--fps', type=int, default=24)
    args = ap.parse_args()
    os.makedirs(args.cache, exist_ok=True)

    with open(os.path.join(ROOT, 'screenplay.json')) as f:
        play = json.load(f)
    cast = play['cast']

    from kokoro_onnx import Kokoro
    kokoro = Kokoro(os.path.join(args.models, 'kokoro-v1.0.onnx'), os.path.join(args.models, 'voices-v1.0.bin'))

    # 1. voices
    audio = {}
    for si, sc in enumerate(play['scenes']):
        for li, ln in enumerate(sc['lines']):
            audio[(si, li)] = voice_line(kokoro, ln['text'], cast[ln['who']], args.cache)
        print('voiced', sc['id'], flush=True)

    # 2. timeline
    t = 0.0
    scenes = []
    for si, sc in enumerate(play['scenes']):
        start = t
        cur = start + sc.get('lead', 3.0)
        prev = None
        lines = []
        cues = {}
        for li, ln in enumerate(sc['lines']):
            if li > 0:
                cur += 0.45 if ln['who'] == prev else 0.6
            cur += ln.get('pause', 0)
            dur = len(audio[(si, li)]) / SR
            line = {'who': ln['who'], 'text': ln['text'], 'start': round(cur - start, 3), 'end': round(cur - start + dur, 3),
                    'env': lip_env(audio[(si, li)])}
            if 'cue' in ln:
                line['cue'] = ln['cue']
                cues[ln['cue']] = line['start']
            lines.append(line)
            cur += dur
            prev = ln['who']
        end = max(cur + sc.get('tail', 2.5), start + sc.get('min', 0))
        # snap scene ends to whole frames
        end = math.ceil(end * args.fps) / args.fps
        scenes.append({'id': sc['id'], 'label': sc['label'], 'title': sc['title'], 'start': round(start, 4),
                       'end': round(end, 4), 'lines': lines, 'cues': cues})
        t = end
    total = t

    def resolve(sc, at, offset=0.0):
        rel = at if isinstance(at, (int, float)) else sc['cues'][at]
        return sc['start'] + rel + offset

    # 3. voice track (+ reverb) and ducking envelope
    N = int((total + 6) * SR)
    voice = np.zeros((N, 2))
    IR_ROOM = make_ir(1.4, 4.5, 7)
    IR_HALL = make_ir(3.2, 1.9, 11, bright=5000)
    for si, sc in enumerate(play['scenes']):
        for li, ln in enumerate(sc['lines']):
            a = audio[(si, li)].astype(np.float64) * cast[ln['who']].get('gain', 1.0)
            rv = cast[ln['who']].get('reverb', 0.1)
            dry = pan(a, 0) * (1 - min(.6, rv * .6))
            wet = reverb(a, rv * 0.9, hall=rv > 0.4)
            at = int(resolve(scenes[si], scenes[si]['lines'][li]['start']) * SR)
            add(voice, dry, at)
            add(voice, wet, at)
    print('voices mixed', flush=True)

    mono = np.abs(voice).max(axis=1)
    hop = 441
    k = len(mono) // hop
    env = mono[:k * hop].reshape(k, hop).max(axis=1)
    sm = np.zeros_like(env)
    v = 0
    for i, x in enumerate(env):
        v = x if x > v else v * 0.985
        sm[i] = v
    duck = 1 - 0.5 * np.clip(sm / 0.12, 0, 1)
    duck = np.repeat(duck, hop)
    duck = np.pad(duck, (0, N - len(duck)), constant_values=1)

    # 4. music
    segs = []
    for si, sc in enumerate(play['scenes']):
        entries = sorted(((resolve(scenes[si], m['at']), m['mood']) for m in sc['music']), key=lambda e: e[0])
        for j, (s, mood) in enumerate(entries):
            e = entries[j + 1][0] if j + 1 < len(entries) else scenes[si]['end']
            if segs and segs[-1][2] == mood and abs(segs[-1][1] - s) < 0.05:
                segs[-1][1] = e
            else:
                segs.append([s, e, mood])
    music = np.zeros((N, 2))
    for i, (s, e, mood) in enumerate(segs):
        dur = e - s
        x = render_mood(mood, dur + 2.0, seed=1000 + i)
        n = len(x)
        tt = np.arange(n) / SR
        fade_in = 1.5 if s > 0.1 else 0.3
        g = np.minimum(1, tt / fade_in) * np.clip(1 - (tt - dur) / 2.5, 0, 1)
        add(music, x * g[:, None], int((s - (fade_in * .5 if s > .1 else 0)) * SR))
        print('music', mood, round(dur, 1), flush=True)
    music *= duck[:, None]

    # 5. effects
    fx = np.zeros((N, 2))
    for si, sc in enumerate(play['scenes']):
        for k_, ev in enumerate(sc.get('sfx', [])):
            at = resolve(scenes[si], ev['at'], ev.get('offset', 0))
            x = sfx(ev['type'], rng(si * 100 + k_))
            x = x * SFX_GAIN.get(ev['type'], .5)
            wet = np.stack([fftconvolve(x[:, 0], IR_HALL[:, 0]), fftconvolve(x[:, 1], IR_HALL[:, 1])], axis=1) * 0.25
            add(fx, x, int(at * SR))
            add(fx, wet, int(at * SR))

    # 6. master
    mix = voice * 1.0 + music * 0.85 + fx * 0.8
    mix = filt(mix, 'high', 28)
    end = int((total + 0.5) * SR)
    mix = mix[:end]
    fo = int(2.5 * SR)
    mix[-fo:] *= np.linspace(1, 0, fo)[:, None] ** 2
    peak = np.abs(mix).max()
    mix = np.tanh(mix / peak * 1.25) / np.tanh(1.25) * 0.94
    pcm = (mix * 32767).astype(np.int16)

    import wave
    with wave.open(args.wav, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', args.wav, '-c:a', 'aac', '-b:a', '112k',
                    os.path.join(ROOT, 'audio', 'film.m4a')], check=True)

    timeline = {'fps': args.fps, 'duration': round(total, 3), 'scenes': scenes}
    with open(os.path.join(ROOT, 'js', 'timeline.js'), 'w') as f:
        f.write('// Generated by tools/build_audio.py from screenplay.json. Do not edit by hand.\n')
        f.write('export default ' + json.dumps(timeline, separators=(',', ':')) + ';\n')
    print('total %.1f s' % total)


if __name__ == '__main__':
    main()
