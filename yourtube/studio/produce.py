"""Adds music to the rendered clips and encodes the final videos.

Usage: python3 produce.py [video ids...]   (default: all that are rendered)
Reads out/raw/<id>.mp4 (from record.js) and writes ../videos/<id>.mp4.

A video with a `voice` list in space/videos.js gets its narration mixed in,
with the music ducked under each line. A `branded` video is joined to the
channel intro and outro from brand/out (run brand/render.js and
brand/sfx.py first), and its music carries on under the outro.
"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

import music

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'out', 'raw')
MUSIC = os.path.join(HERE, 'out', 'music')
VIDEOS = os.path.join(HERE, '..', 'videos')
BRAND = os.path.join(HERE, 'brand', 'out')

# Intro and outro lengths (seconds) and the crossfades into and out of them.
INTRO, OUTRO = 3.0, 6.5
INTRO_FADE, OUTRO_FADE = 0.35, 0.5
# Narration levels: the narration is set to VOICE_LUFS whatever made it
# (ElevenLabs or voice.py), and the music, which comes in at about -14 LUFS,
# goes down 6 dB, and 7 dB more while someone speaks.
VOICE_LUFS, MUSIC_GAIN_DB, DUCK_DB = -14.3, -6.0, -7.0

# Which soundtrack mood goes with which video.
MOODS = {'sun': 'drift', 'jupiter': 'storm', 'saturn': 'rings', 'lineup': 'voyage', 'blackhole': 'horizon', 'trailer': 'home', 'earthrings': 'arch', 'olympus': 'summit', 'pluto': 'frost'}


def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'json', path],
                         capture_output=True, text=True, check=True).stdout
    return float(json.loads(out)['format']['duration'])


def video_info(vid):
    """Reads a video's narration and branding from space/videos.js."""
    js = ("const m = await import('./space/videos.js');"
          f"const v = m.VIDEOS[{json.dumps(vid)}] || {{}};"
          "console.log(JSON.stringify({branded: !!v.branded, voice: v.voice || []}));")
    out = subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js],
                         cwd=HERE, capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def decode(path):
    """Any audio file as mono float samples at the music's sample rate."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(music.SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, '<f4').astype(np.float64)


def narration(voice, n):
    """Places each [start, file, length] voice line on one track n samples long."""
    track = np.zeros(n)
    for start, file, _ in voice:
        line = decode(os.path.join(HERE, 'space', file))
        i = int(round(start * music.SR))
        line = line[:max(0, n - i)]
        track[i:i + len(line)] += line
    return track


def loudness(audio):
    """Integrated loudness (LUFS) of stereo float samples, measured by ffmpeg."""
    err = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(music.SR), '-ac', '2', '-i', '-',
                          '-af', 'ebur128', '-f', 'null', '-'],
                         input=audio.astype('<f4').tobytes(), capture_output=True, check=True).stderr.decode()
    return float([line for line in err.splitlines() if line.strip().startswith('I:')][-1].split()[1])


def ducking(voice, depth_db, pre=0.15, hold=0.35, ramp=0.3):
    """A gain curve for the music: depth_db down from just before each line
    starts until just after it ends, with smooth ramps between."""
    block = music.SR // 100  # 10 ms blocks
    nb = -(-len(voice) // block)
    padded = np.zeros(nb * block)
    padded[:len(voice)] = voice
    speaking = np.sqrt((padded.reshape(nb, block) ** 2).mean(1)) > 10 ** (-40 / 20)
    k_pre, k_hold = int(pre * 100), int(hold * 100)
    active = np.convolve(speaking.astype(float), np.ones(k_pre + k_hold + 1))[k_pre:k_pre + nb] > 0
    gain = np.where(active, 10 ** (depth_db / 20), 1.0)
    w = int(ramp * 100)
    gain = np.convolve(np.pad(gain, (w, w), mode='edge'), np.ones(w) / w, mode='same')[w:-w]
    return np.interp(np.arange(len(voice)), np.arange(nb) * block + block / 2, gain)


def bed(vid, mood, secs, voice):
    """Music plus narration, faded out at the end, as stereo float samples."""
    n = int(round(secs * music.SR))
    audio = music.make(mood, secs + 0.5)[:n] * 10 ** (MUSIC_GAIN_DB / 20)
    if voice:
        speech = narration(voice, n)
        speech *= 10 ** ((VOICE_LUFS - loudness(np.stack([speech, speech], axis=1))) / 20)
        audio = audio * ducking(speech, DUCK_DB)[:, None] + speech[:, None]
    fade = int(1.75 * music.SR)
    audio[-fade:] *= np.linspace(1, 0, fade)[:, None] ** 2
    return audio


def produce_mixed(vid, raw, secs, info):
    """Narrated and/or branded videos: mixes the bed here, then (if branded)
    crossfades intro + video + outro and lays the intro and outro sounds on top."""
    branded = info['branded']
    # When branded, the music runs on under the outro, which starts
    # OUTRO_FADE before the end of the video.
    bed_secs = secs - OUTRO_FADE + OUTRO if branded else secs
    audio = bed(vid, MOODS[vid], bed_secs, info['voice'])
    pcm = os.path.join(MUSIC, f'{vid}.f32')
    audio.astype('<f4').tofile(pcm)
    out = os.path.join(VIDEOS, f'{vid}.mp4')
    bed_in = ['-f', 'f32le', '-ar', str(music.SR), '-ac', '2', '-i', pcm]
    tags = ['-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-color_range', 'tv']
    # record.js writes BT.601 colours (from JPEG frames); convert to BT.709 like the intro and outro.
    body = 'fps=30,scale=720:1280:in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,setsar=1,format=yuv420p'
    if branded:
        o1 = INTRO - INTRO_FADE
        o2 = o1 + secs - OUTRO_FADE
        total = o2 + OUTRO
        ms = lambda s: int(round(s * 1000))
        card = 'fps=30,setsar=1,format=yuv420p,settb=1/30000'
        graph = (f'[0:v]{card}[iv];[1:v]{body},settb=1/30000[mv];[2:v]{card}[ov];'
                 f'[iv][mv]xfade=transition=fade:duration={INTRO_FADE}:offset={o1:.3f}[x1];'
                 f'[x1][ov]xfade=transition=fade:duration={OUTRO_FADE}:offset={o2:.3f},format=yuv420p[v];'
                 f'[3:a]adelay={ms(o1)}|{ms(o1)}[ma];[4:a]anull[ia];[5:a]adelay={ms(o2)}|{ms(o2)}[oa];'
                 f'[ia][ma][oa]amix=inputs=3:normalize=0:duration=longest,atrim=0:{total:.3f},'
                 'alimiter=limit=0.95:level=false,aresample=48000[a]')
        inputs = ['-i', os.path.join(BRAND, 'intro_v.mp4'), '-i', raw, '-i', os.path.join(BRAND, 'outro_v.mp4'),
                  *bed_in, '-i', os.path.join(BRAND, 'intro_sfx.wav'), '-i', os.path.join(BRAND, 'outro_sfx.wav')]
    else:
        graph = f'[0:v]{body}[v];[1:a]alimiter=limit=0.95:level=false,aresample=48000[a]'
        inputs = ['-i', raw, *bed_in]
    subprocess.run([
        'ffmpeg', '-loglevel', 'error', '-y', *inputs, '-filter_complex', graph, '-map', '[v]', '-map', '[a]',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '19', '-profile:v', 'high', '-pix_fmt', 'yuv420p', *tags,
        '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', out,
    ], check=True)
    print(f'  {vid}: {duration(out):.1f}s, {os.path.getsize(out) / 1e6:.1f} MB -> videos/{vid}.mp4')


def produce(vid):
    raw = os.path.join(RAW, f'{vid}.mp4')
    secs = duration(raw)
    info = video_info(vid)
    if info['voice'] or info['branded']:
        os.makedirs(MUSIC, exist_ok=True)
        os.makedirs(VIDEOS, exist_ok=True)
        return produce_mixed(vid, raw, secs, info)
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
