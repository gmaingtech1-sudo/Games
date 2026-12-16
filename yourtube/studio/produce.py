"""Adds music to the rendered clips and encodes the final videos.

Usage: python3 produce.py [video ids...]   (default: all that are rendered)
Reads out/raw/<id>.mp4 (from record.js) and writes ../videos/<id>.mp4.
"""
import json
import os
import subprocess
import sys
import wave

import music

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'out', 'raw')
MUSIC = os.path.join(HERE, 'out', 'music')
VIDEOS = os.path.join(HERE, '..', 'videos')

# Which soundtrack mood goes with which video.
MOODS = {'sun': 'drift', 'jupiter': 'storm', 'saturn': 'rings', 'lineup': 'voyage', 'blackhole': 'horizon', 'trailer': 'home', 'earthrings': 'arch'}


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    return float(json.loads(out)['format']['duration'])


def produce(vid):
    raw = os.path.join(RAW, f'{vid}.mp4')
    secs = duration(raw)
    os.makedirs(MUSIC, exist_ok=True)
    os.makedirs(VIDEOS, exist_ok=True)
    wav = os.path.join(MUSIC, f'{vid}.wav')
    audio = music.make(MOODS[vid], secs + 0.5)
    with wave.open(wav, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(music.SR)
        w.writeframes((audio * 32767).astype('<i2').tobytes())
    out = os.path.join(VIDEOS, f'{vid}.mp4')
    subprocess.run([
        'ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-i', wav,
        '-map', '0:v', '-map', '1:a',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p', '-profile:v', 'high',
        '-c:a', 'aac', '-b:a', '128k', '-af', f'afade=t=out:st={secs - 2.5:.2f}:d=2.5',
        '-shortest', '-movflags', '+faststart', out,
    ], check=True)
    print(f'  {vid}: {secs:.1f}s, {os.path.getsize(out) / 1e6:.1f} MB -> videos/{vid}.mp4')


def main():
    ids = sys.argv[1:] or [f[:-4] for f in sorted(os.listdir(RAW)) if f.endswith('.mp4')]
    for vid in ids:
        produce(vid)


if __name__ == '__main__':
    main()
