"""Unpacks the video clips in space/footage/ into numbered frames the studio can show.

Usage: python3 frames.py
Each footage/<video>/<clip>.mp4 becomes out/frames/<video>/<clip>/0001.jpg, ... at 30 frames a second.
"""
import glob
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))


def main():
    for clip in sorted(glob.glob(os.path.join(HERE, 'space', 'footage', '*', '*.mp4'))):
        video = os.path.basename(os.path.dirname(clip))
        name = os.path.splitext(os.path.basename(clip))[0]
        out = os.path.join(HERE, 'out', 'frames', video, name)
        os.makedirs(out, exist_ok=True)
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', clip, '-vf', 'fps=30',
                        '-q:v', '2', os.path.join(out, '%04d.jpg')], check=True)
        print(f'  {video}/{name}: {len(os.listdir(out))} frames')


if __name__ == '__main__':
    main()
