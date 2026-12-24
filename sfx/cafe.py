# 카페 녹음(Freesound CC0) 다섯 개를 같은 크기로 맞추고, 튀는 그릇 소리와 웅웅거림을 눌러 cafe1~5.mp3 로
# python sfx/cafe.py <받은 mp3 폴더> [번호]
import re, subprocess, sys
from pathlib import Path
SRC, HERE = Path(sys.argv[1]), Path(__file__).parent
CUT = [(774539, 5, 445), (732984, 30, 480), (562863, 30, 480), (233281, 20, 480), (190941, 30, 480)]  # 번호, 시작, 길이(초)
def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-y', *map(str, a)], capture_output=True).stderr.decode('utf8', 'ignore')
for n, (i, t, d) in enumerate(CUT, 1):
    if len(sys.argv) > 2 and n != int(sys.argv[2]): continue
    f = 'highpass=f=90,dynaudnorm=f=1500:g=31:m=12:p=0.5,acompressor=threshold=-26dB:ratio=5:attack=3:release=250:knee=6'; inp = ['-ss', t, '-t', d, '-i', SRC / f'{i}.mp3']
    I = float(re.findall(r'I:\s*(-?[\d.]+) LUFS', ff(*inp, '-af', f + ',ebur128', '-f', 'null', '-'))[-1])
    ff(*inp, '-af', f'{f},volume={-31 - I}dB,alimiter=limit=0.16:level=0:attack=2:release=80', '-ac', 2, '-ar', 44100, '-b:a', '72k', '-map_metadata', -1, HERE / f'cafe{n}.mp3'); print(n, i, I)
