# Put the promo together: game footage (under a caption band) + the animated overlay (anim.js: captions, labels,
# tap ripples) + the end card + music and the game's sounds.
import json, os, subprocess, random
D = os.environ.get('PROMO_WORK', '/tmp/ouk-promo')  # recordings, audio, captions and the result (see README.md)
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(D, 'out'); os.makedirs(OUT, exist_ok=True)
FPS, XF = 30, 0.35            # frame rate, cross-fade length between scenes
SEGS = [  # (clip, from, to (page time in the clip), length, framing)
    ('start',    0.05, 6.50, 6.40, 'full'),
    ('menu',     0.10, 7.10, 7.00, 'full'),
    ('play',     0.00, 9.50, 9.60, 'game'),
    ('themes',   0.05, 4.25, 4.20, 'game'),
    ('themes2d', 0.05, 5.60, 5.55, 'game'),
    ('learn',    0.05, 5.60, 5.55, 'game'),
    ('win',      0.40, 6.40, 5.60, 'game'),
]
END_LEN = 7.00
# the extra sounds, in each scene's own time: soft taps where the screen is touched (the ripples in anim.js) and a
# light whoosh as the board changes theme
TAPS = {'start': [3.3], 'menu': [2.6, 4.8]}
WHOOSH = {'themes': [0.95, 2.05, 3.15], 'themes2d': [0.95, 2.05, 3.15, 4.25]}
# 'game': the board area of the phone screen, under the caption band; 'full': the whole phone screen (menus and
# pages), under the caption band, on a blurred copy of itself
FRAMING = {
    'game': 'crop=810:1150:0:290,scale=1080:1533:flags=lanczos,pad=1080:1920:0:387:color=0x140c06[v0]',
    'full': 'split[fa][fb];[fa]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=40:2,eq=brightness=-0.3[fbg];'
            '[fb]scale=-2:1533:flags=lanczos[ffg];[fbg][ffg]overlay=(W-w)/2:387[v0]',
}
def run(cmd): subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

def footage(name, a, b, L):
    """frames of a clip between page times a and b -> a concat list for a 30 fps video of length L"""
    tl = json.load(open(os.path.join(D, 'clips', name, 'timeline.json')))
    fr = tl['frames']
    sel = [f for f in fr if a <= f['t'] <= b]
    before = [f for f in fr if f['t'] < a]
    if before: sel = [dict(before[-1], t=a)] + sel   # (the picture on screen at time a)
    lst = os.path.join(OUT, name + '.ffconcat')
    with open(lst, 'w') as fh:
        fh.write('ffconcat version 1.0\n')
        for i, f in enumerate(sel):
            nxt = sel[i + 1]['t'] if i + 1 < len(sel) else a + L
            fh.write("file '%s'\nduration %.4f\n" % (f['f'], max(0.001, nxt - f['t'])))
        fh.write("file '%s'\n" % sel[-1]['f'])
    return lst, tl['sfx']

def segment(i, name, a, b, L, framing):
    lst, sfx = footage(name, a, b, L)
    out = os.path.join(OUT, 'seg%d.mp4' % i)
    # (the last frame is held if the clip runs short, so every segment is exactly L long)
    chain = '[0]fps=%d,tpad=stop_mode=clone:stop_duration=3,trim=duration=%.3f,setpts=PTS-STARTPTS,%s' % (FPS, L, FRAMING[framing])
    run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-filter_complex', chain, '-map', '[v0]', '-r', str(FPS),
         '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', out])
    ev = [(s['kind'], s['t'] - a) for s in sfx if a - 0.05 <= s['t'] <= a + L]
    ev += [('tap', t) for t in TAPS.get(name, [])] + [('whoosh', t) for t in WHOOSH.get(name, [])]
    return out, ev

def endcard():
    out = os.path.join(OUT, 'seg_end.mp4')
    # a slow push-in on the end card (anim.js follows it for the pulse)
    run(['ffmpeg', '-y', '-v', 'error', '-loop', '1', '-framerate', str(FPS), '-t', str(END_LEN), '-i', os.path.join(D, 'ov', 'end.png'),
         '-vf', "scale=2160:3840,zoompan=z='1+0.02*on/%d':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=1080x1920:fps=%d,format=yuv420p" % (int(END_LEN * FPS), FPS),
         '-frames:v', str(int(END_LEN * FPS)), '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', out])
    return out

segs, events, start, starts = [], [], 0.0, []
for i, (name, a, b, L, framing) in enumerate(SEGS):
    path, ev = segment(i, name, a, b, L, framing)
    segs.append((path, L)); events += [(k, start + t) for k, t in ev]
    starts.append({'name': name, 'start': round(start, 3), 'length': L})
    start += L - XF
end_start = start
segs.append((endcard(), END_LEN))
total = sum(L for _, L in segs) - XF * (len(segs) - 1)
events.append(('whoosh', end_start))
json.dump({'fps': FPS, 'total': total, 'segs': starts, 'end': {'start': round(end_start, 3), 'length': END_LEN}}, open(os.path.join(OUT, 'timeline.json'), 'w'))

# the scenes joined with cross-fades
inputs, chain, prev, off = [], '', '[0:v]', 0.0
for i, (p, L) in enumerate(segs): inputs += ['-i', p]
for i in range(1, len(segs)):
    off += segs[i - 1][1] - XF
    chain += '%s[%d:v]xfade=transition=fade:duration=%.2f:offset=%.3f[x%d];' % (prev, i, XF, off, i); prev = '[x%d]' % i
raw = os.path.join(OUT, 'video_raw.mp4')
run(['ffmpeg', '-y', '-v', 'error'] + inputs + ['-filter_complex', chain.rstrip(';'), '-map', prev, '-r', str(FPS),
     '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', raw])
# the animated overlay on top
subprocess.run(['node', os.path.join(HERE, 'anim.js')], check=True)
video = os.path.join(OUT, 'video.mp4')
run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-framerate', str(FPS), '-i', os.path.join(D, 'anim', 'f_%05d.png'),
     '-filter_complex', '[0][1]overlay=0:0:shortest=1:format=auto', '-r', str(FPS), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', video])

# the soundtrack: the music kept well under the game's own sounds (and ducking further whenever one plays)
A = os.path.join(D, 'audio'); random.seed(7)
# the ad's own track (music.js) when it has been made, else the game's khmer1 music; PROMO_MUSIC picks another file
MUSIC = os.environ.get('PROMO_MUSIC') or ('music_ad.wav' if os.path.exists(os.path.join(A, 'music_ad.wav')) else 'music_khmer1.wav')
MUSIC_VOL = float(os.environ.get('PROMO_MUSIC_VOL', '0.3'))
SFX_VOL = float(os.environ.get('PROMO_SFX_VOL', '2.4'))  # the game's sounds are rendered quietly (peaks about 0.25): lifted well above the music
fade_in = 0.02 if MUSIC == 'music_ad.wav' else 0.6   # (the ad track starts on a gong)
ain = ['-i', os.path.join(A, MUSIC), '-f', 'lavfi', '-t', '%.2f' % total, '-i', 'anullsrc=r=44100:cl=stereo']
mix = '[0]atrim=0:%.2f,afade=t=in:d=%.2f,afade=t=out:st=%.2f:d=1.6,volume=%.2f,aformat=sample_rates=44100:channel_layouts=stereo[m]' % (total, fade_in, total - 1.6, MUSIC_VOL)
labels = ['[1]']
for j, (k, t) in enumerate(events):
    if k == 'tap': f, v = 'tap.wav', 1.6
    elif k == 'whoosh': f, v = 'whoosh.wav', 1.0
    elif k.startswith('end_'): f, v = ('win.wav', 1.2 * SFX_VOL) if k.startswith('end_win') else (None, 0)
    elif k == 'capture': f, v = 'capture%d.wav' % random.randint(0, 2), 1.15 * SFX_VOL
    else: f, v = 'move%d.wav' % random.randint(0, 2), SFX_VOL
    if not f or t < 0 or t > total or not os.path.exists(os.path.join(A, f)): continue
    ain += ['-i', os.path.join(A, f)]
    n = ain.count('-i') - 1   # (this sound's input number)
    mix += ';[%d]aformat=sample_rates=44100:channel_layouts=stereo,adelay=%d|%d,volume=%.2f[s%d]' % (n, int(t * 1000), int(t * 1000), v, n); labels.append('[s%d]' % n)
# the game sounds together; a copy of them pushes the music down while they play
mix += ';%samix=inputs=%d:normalize=0:duration=first,asplit=2[fx][key]' % (''.join(labels), len(labels))
mix += ';[m][key]sidechaincompress=threshold=0.03:ratio=5:attack=4:release=260:makeup=1[md]'
mix += ';[md][fx]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]'
audio = os.path.join(OUT, 'audio.m4a')
run(['ffmpeg', '-y', '-v', 'error'] + ain + ['-filter_complex', mix, '-map', '[a]', '-ac', '2', '-c:a', 'aac', '-b:a', '192k', audio])

final = os.path.join(D, 'ouk-chatrang-promo-vertical.mp4')
run(['ffmpeg', '-y', '-v', 'error', '-i', video, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'copy', '-shortest', '-movflags', '+faststart', final])
print('total %.2f s, sounds %s' % (total, [(k, round(t, 2)) for k, t in events]))
print(final)
