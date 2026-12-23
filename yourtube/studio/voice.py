"""Free narration: speaks a video's script with Kokoro, an open-source
(Apache 2.0) text-to-speech model that runs on this computer.

Usage: python3 voice.py <video id> [voice] [speed]
Reads space/footage/<id>/voice/script.txt (one narration line per line;
blank lines and lines starting with # are skipped), writes line00.mp3,
line01.mp3, ... next to it, and prints each line's length in seconds for
the video's timings in space/videos.js.

Write the script the way it should be said: numbers and units in words
("two thousand kilometers"), and names spelled as they sound ("Sharon").
The captions in videos.js can still use digits.

Setup, once:
  pip install kokoro-onnx soundfile
  mkdir -p out/kokoro && cd out/kokoro
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
  curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
Voices: af_heart (the default, the model's best), af_bella, am_michael,
bm_george, bf_emma and more; see Kokoro's VOICES.md.
"""
import os
import subprocess
import sys

import soundfile as sf
from kokoro_onnx import Kokoro

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = os.environ.get('KOKORO_DIR', os.path.join(HERE, 'out', 'kokoro'))


def main():
    vid = sys.argv[1]
    voice = sys.argv[2] if len(sys.argv) > 2 else 'af_heart'
    speed = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
    folder = os.path.join(HERE, 'space', 'footage', vid, 'voice')
    with open(os.path.join(folder, 'script.txt'), encoding='utf-8') as f:
        lines = [s.strip() for s in f if s.strip() and not s.lstrip().startswith('#')]
    tts = Kokoro(os.path.join(MODEL, 'kokoro-v1.0.onnx'), os.path.join(MODEL, 'voices-v1.0.bin'))
    lang = 'en-gb' if voice[:1] == 'b' else 'en-us'
    for i, text in enumerate(lines):
        samples, sr = tts.create(text, voice=voice, speed=speed, lang=lang)
        wav = os.path.join(folder, f'line{i:02d}.wav')
        mp3 = os.path.join(folder, f'line{i:02d}.mp3')
        sf.write(wav, samples, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-b:a', '96k', mp3], check=True)
        os.remove(wav)
        print(f'  line{i:02d}.mp3  {len(samples) / sr:.2f}s  {text}')


if __name__ == '__main__':
    main()
