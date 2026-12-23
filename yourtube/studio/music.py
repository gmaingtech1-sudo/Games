"""Original ambient space music, synthesised from scratch (no samples, so
nothing to clear for copyright). Each mood is a slow chord progression on a
soft pad, a deep drone, a gentle arpeggio and a long reverb tail.

Usage: python3 music.py <mood> <seconds> <out.wav>
Moods: drift, rings, storm, home, voyage, horizon, arch, summit, frost
"""
import sys
import wave

import numpy as np

SR = 44100

# Semitones above A1 (55 Hz) for each chord, and arpeggio pattern settings.
MOODS = {
    #           key root, chords (intervals from root),                       bpm, arp pattern
    'drift':   (3,  [[0, 7, 12, 16], [5, 12, 17, 21], [-3, 7, 12, 16], [2, 9, 14, 17]], 72, [0, 2, 1, 3, 2, 1]),
    'rings':   (5,  [[0, 7, 14, 16], [-4, 7, 12, 15], [-2, 5, 10, 14], [3, 10, 15, 19]], 66, [0, 1, 2, 3, 2, 1, 0, 2]),
    'storm':   (0,  [[0, 7, 12, 15], [-4, 3, 8, 12], [-2, 5, 10, 14], [-5, 2, 7, 11]], 84, [0, 2, 3, 1, 2, 3]),
    'home':    (7,  [[0, 7, 12, 16], [-3, 4, 9, 12], [5, 9, 12, 17], [-5, 2, 7, 14]], 70, [0, 1, 2, 3]),
    'voyage':  (2,  [[0, 7, 12, 15], [-2, 7, 10, 14], [-4, 3, 8, 12], [-5, 2, 7, 10]], 76, [0, 2, 1, 3, 2, 0]),
    'horizon': (-2, [[0, 7, 10, 15], [1, 8, 13, 16], [-2, 5, 10, 13], [0, 3, 7, 14]], 60, [0, 3, 2, 1]),
    'arch':    (4,  [[0, 7, 12, 16], [-5, 7, 11, 14], [-3, 7, 12, 16], [-7, 5, 9, 12]], 68, [0, 2, 1, 3, 2, 3]),
    # D minor (Dm, B-flat, F, C): the key of the intro and outro chimes.
    'summit':  (5,  [[0, 7, 12, 15], [-4, 3, 8, 12], [3, 10, 15, 19], [-2, 5, 10, 14]], 64, [0, 2, 1, 3, 2, 1]),
    # D minor too, slower and colder (Dm add9, B-flat maj7, Gm7, A sus4).
    'frost':   (5,  [[0, 7, 14, 15], [-4, 3, 9, 14], [-7, 0, 3, 8], [-5, 2, 7, 12]], 58, [0, 2, 3, 1, 3, 2]),
}


def hz(semi):
    return 55.0 * 2 ** (semi / 12)


def env(n, attack, release):
    e = np.ones(n)
    a = min(n, int(attack * SR))
    r = min(n - a, int(release * SR))
    if a:
        e[:a] = np.linspace(0, 1, a) ** 2
    if r:
        e[n - r:] = np.linspace(1, 0, r) ** 2
    return e


def pad_voice(f, n, rng):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for detune in (-0.12, 0.0, 0.13):
        ff = f * 2 ** (detune / 12)
        ph = rng.random() * 2 * np.pi
        # a soft, slightly bright tone: fundamental plus a few weak harmonics
        out += np.sin(2 * np.pi * ff * t + ph)
        out += 0.25 * np.sin(2 * np.pi * 2 * ff * t + ph * 2)
        out += 0.08 * np.sin(2 * np.pi * 3 * ff * t + ph * 3)
    lfo = 0.85 + 0.15 * np.sin(2 * np.pi * (0.11 + rng.random() * 0.1) * t + rng.random() * 6)
    return out * lfo / 3


def pluck(f, n):
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6)
    return tone * np.exp(-t * 3.2) * np.minimum(1, t * 400)


def reverb(x, seconds=3.2, mix=0.45, seed=1):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    ir = rng.standard_normal(n) * np.exp(-np.linspace(0, 7, n))
    ir[0] = 0
    size = 1 << int(np.ceil(np.log2(len(x) + n)))
    wet = np.fft.irfft(np.fft.rfft(x, size) * np.fft.rfft(ir, size), size)[: len(x)]
    wet /= np.max(np.abs(wet)) + 1e-9
    dry = x / (np.max(np.abs(x)) + 1e-9)
    return (1 - mix) * dry + mix * wet


def lowpass(x, cutoff):
    # one-pole low-pass, vectorised with an IIR via cumulative trick is messy; use FFT.
    size = 1 << int(np.ceil(np.log2(len(x))))
    spec = np.fft.rfft(x, size)
    freqs = np.fft.rfftfreq(size, 1 / SR)
    spec *= 1 / np.sqrt(1 + (freqs / cutoff) ** 4)
    return np.fft.irfft(spec, size)[: len(x)]


def make(mood, seconds, seed=0):
    root, chords, bpm, pattern = MOODS[mood]
    rng = np.random.default_rng(seed + len(mood))
    n = int(seconds * SR)
    bar = 60 / bpm * 4
    pad = np.zeros(n)
    arp = np.zeros(n)
    drone = np.zeros(n)

    t = np.arange(n) / SR
    drone += 0.5 * np.sin(2 * np.pi * hz(root - 12) * t) + 0.2 * np.sin(2 * np.pi * hz(root - 5) * t)
    drone *= 0.8 + 0.2 * np.sin(2 * np.pi * 0.05 * t)

    i = 0
    start = 0.0
    while start < seconds:
        chord = chords[i % len(chords)]
        s0 = int(start * SR)
        length = int((bar * 2 + 1.5) * SR)
        seg = np.zeros(length)
        for semi in chord:
            seg += pad_voice(hz(root + semi + 12), length, rng)
        seg *= env(length, 1.6, 2.2)
        e = min(n, s0 + length)
        pad[s0:e] += seg[: e - s0]

        step = 60 / bpm / 2
        k = 0
        while k * step < bar * 2 and start + k * step < seconds:
            if i >= 1 or k >= 8:  # let the pad breathe before the arpeggio comes in
                note = chord[pattern[k % len(pattern)] % len(chord)] + 24 + root
                if (k // len(pattern)) % 2 == 1 and rng.random() < 0.3:
                    note += 12
                p0 = int((start + k * step) * SR)
                pl = pluck(hz(note), int(1.8 * SR))
                pe = min(n, p0 + len(pl))
                arp[p0:pe] += pl[: pe - p0] * (0.55 + 0.25 * rng.random())
            k += 1
        start += bar * 2
        i += 1

    pad = lowpass(pad, 1800)
    arp = lowpass(arp, 3200)
    mix = 0.55 * pad / (np.max(np.abs(pad)) + 1e-9) + 0.28 * arp / (np.max(np.abs(arp)) + 1e-9) + 0.22 * drone
    left = reverb(mix, mix=0.5, seed=seed + 1)
    right = reverb(np.roll(mix, int(0.011 * SR)), mix=0.5, seed=seed + 2)
    stereo = np.stack([left, right], axis=1)
    stereo *= env(n, 1.5, 3.0)[:, None]
    stereo /= np.max(np.abs(stereo)) + 1e-9
    return stereo * 0.8


def main():
    mood, seconds, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
    audio = make(mood, seconds)
    pcm = (audio * 32767).astype('<i2')
    with wave.open(out, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'  wrote {out} ({seconds:.0f}s, {mood})')


if __name__ == '__main__':
    main()
