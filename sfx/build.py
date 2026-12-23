"""Freesound CC0 녹음(README 표)을 잘라 sfx.wav 하나와 구간표 sfx.js 를 만든다. 사용: python build.py <mp3 폴더>"""
import subprocess, sys, wave, json, pathlib, numpy as np
from scipy.signal import butter, sosfilt
SR = 44100; src = pathlib.Path(sys.argv[1]); here = pathlib.Path(__file__).parent; cache = {}
# 이름, 파일, 찾을 구간의 시작, 길이(초), 저음 자르기(Hz)
CUT = [('cue', 886454, .08, .24, 50), ('cue', 886454, 2.55, .30, 50), ('cue', 886454, 4.16, .40, 50),
       ('cueSoft', 675330, 9.63, .25, 60), ('cueSoft', 675330, 11.91, .22, 60), ('cueSoft', 675330, 12.65, .25, 60),
       ('ball', 404519, .49, .26, 150), ('ball', 703529, 3.0, .055, 150), ('ball', 703529, 9.73, .12, 150), ('ball', 539854, 0, .22, 150),
       ('ballSoft', 404519, 19.08, .16, 150), ('ballSoft', 703529, 5.43, .028, 150),
       ('rail', 404519, 4.58, .062, 45), ('rail', 404519, 6.05, .085, 45), ('rail', 404519, 18.28, .085, 45), ('rail', 404519, 31.16, .085, 45),
       ('miss', 675330, 15.05, .12, 200), ('coin', 17502, 0, 2.0, 200)]
def load(i):
    if i not in cache: cache[i] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', str(src / f'{i}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)
    return cache[i]
out, tab, pos = [], {}, 0
def add(name, s):
    global pos
    s = s / np.abs(s).max() * .9; tab.setdefault(name, []).append([round(pos / SR, 5), round(len(s) / SR, 5)]); out.extend([s, np.zeros(SR // 50)]); pos += len(s) + SR // 50
for name, i, t, d, hp in CUT:
    x = load(i)[max(0, int((t - .05) * SR)):int((t + d + .1) * SR)]; x = sosfilt(butter(2, hp, 'high', fs=SR, output='sos'), x); k = int(.05 * SR) if t > .05 else 0
    w = np.abs(x[k:k + int(.06 * SR)]) if name != 'coin' else np.abs(x); on = k + int(np.argmax(w > .2 * w.max())); a = max(0, on - 40); s = x[a:a + int(d * SR)].copy()
    n = min(40, len(s)); s[:n] *= np.linspace(0, 1, n); f = int(len(s) * .45); s[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2; add(name, s)
r = sosfilt(butter(2, [50, 1400], 'band', fs=SR, output='sos'), load(708103))[int(1.1 * SR):int(2.8 * SR)]; f = int(.4 * SR); g = np.linspace(0, np.pi / 2, f)  # 끝을 처음에 겹쳐 이음매 없는 반복
loop = r[:-f].copy(); loop[:f] = loop[:f] * np.sin(g) + r[-f:] * np.cos(g); add('roll', loop)
y = np.concatenate(out)
with wave.open(str(here / 'sfx.wav'), 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((y * 32767).astype('<i2').tobytes())
(here / 'sfx.js').write_text('// build.py 가 만든 구간표 [시작, 길이] (초)\nexport const SFX = ' + json.dumps(tab) + ';\n', encoding='utf-8'); print(round(len(y) / SR, 2), 's', {k: len(v) for k, v in tab.items()})
