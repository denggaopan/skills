#!/usr/bin/env python3
"""本地合成短视频配乐，不联网、不扣费。旋律为公版曲或脚本自带，没有使用他人录音。

用法：py -3.14 make_music.py 输出.wav --preset jingle|warm --duration 10 --bpm 120 --hit 8
  jingle  《Jingle Bells》(1857，公版) 副歌铃铛版，适合圣诞
  warm    自带的温暖小调子，适合日常、节日通用
--hit 是落收尾主和弦的秒数，对准画面里的收尾动作。
"""
import argparse, os, wave
import numpy as np

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument('out'); a.add_argument('--preset', choices=['jingle', 'warm'], default='warm')
a.add_argument('--duration', type=float, default=10); a.add_argument('--bpm', type=float, default=120); a.add_argument('--hit', type=float)
o = a.parse_args()
hit = o.duration - 2 if o.hit is None else o.hit
if not (o.duration >= 3 and 40 <= o.bpm <= 220 and 1 <= hit <= o.duration - .5): a.error('时长至少 3 秒，速度 40–220，--hit 要在 1 秒到结尾前 0.5 秒之间')
if os.path.exists(o.out): a.error('文件已存在，换个文件名：' + o.out)
R = 48000; N = int(R * o.duration); B = 60 / o.bpm; buf = np.zeros((2, N + R * 4)); rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def add(s, t, g, pan=0.):
    i = int(round(t * R))
    if i < 0 or i >= buf.shape[1]: return
    s = s[:buf.shape[1] - i] * g
    buf[0, i:i + len(s)] += s * np.cos((pan + 1) * np.pi / 4); buf[1, i:i + len(s)] += s * np.sin((pan + 1) * np.pi / 4)
def axis(d): return np.arange(int(R * d)) / R
def bell(m, d=1.6):
    t = axis(d); f = hz(m)
    s = sum(g * np.sin(2 * np.pi * f * k * t) * np.exp(-t * c) for k, g, c in ((1, 1, 3.2), (2, .35, 5), (4, .22, 9), (6.3, .1, 18)) if f * k < 20000)
    return s * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .05)
def pluck(m, d=.5):
    t = axis(d); f = hz(m)
    return sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 * np.exp(-t * (5 + 2.5 * k)) for k in range(1, 8) if f * k < 9000) * np.minimum(1, t / .004) * np.minimum(1, (d - t) / .03)
def pad(ms, d):
    t = axis(d)
    return sum(np.sin(2 * np.pi * hz(m + c) * k * t + k) / k ** 2 for m in ms for c in (-.06, .05) for k in range(1, 5)) * np.minimum(1, t / .12) * np.minimum(1, np.maximum(0, d - t) / .25)
def sleigh(d=.16):
    t = axis(d); s = .25 * np.diff(rng.standard_normal(len(t) + 1))
    for f in (5200, 6350, 7480, 8900, 10400): s = s + np.sin(2 * np.pi * f * t + rng.random() * 6) * .3
    return s * np.exp(-t * 26) * np.minimum(1, t / .002)

C, G, A, F = (48, (60, 64, 67)), (43, (59, 62, 67)), (45, (60, 64, 69)), (41, (60, 65, 69))
if o.preset == 'jingle':   # (拍, 音)，16 拍一轮；和弦每 2 拍一个
    MEL = [(0, 76), (1, 76), (2, 76), (4, 76), (5, 76), (6, 76), (8, 76), (9, 79), (10, 72), (11.5, 74), (12, 76), (14, 79), (14.5, 81), (15, 83)]
    CH = [C, C, C, C, C, C, C, G]
else:
    MEL = [(0, 72), (1, 76), (2, 79), (3, 76), (4, 74), (5, 79), (6, 83), (8, 72), (9, 76), (10, 81), (11, 79), (12, 77), (13, 76), (14, 74), (15, 71)]
    CH = [C, C, G, G, A, A, F, G]
# 从落点往回排：hit 前一定是完整的乐句结尾
total = hit / B; shift = total % 16
for r in range(-1, int(total // 16) + 1):
    for b, m in MEL:
        t = (b + r * 16 + shift) * B
        if -1e-6 <= t < hit - .05: add(bell(m + 12), max(t, 0), .20, .15); add(bell(m, 1.2), max(t, 0), .17, -.1)
sh = total % 1; beat = 0
for beat in range(int(total) + 1):
    b = beat + sh; t = b * B
    if t >= hit - .05: break
    root, ch = CH[int(((b - shift) % 16 + 1e-6) // 2) % 8]
    if round(b - shift) % 2 == 0: add(pluck(root, .6), t, .34); add(pad(ch, min(2 * B + .1, hit - t + .05)), t, .018)
    else:
        for i, m in enumerate(ch): add(pluck(m, .35), t, .13, (-.4, 0, .4)[i])
    for h in (0, .5):
        if t + h * B < hit - .02 and o.preset == 'jingle': add(sleigh(), t + h * B, .055 if h else .10, .3)
tail = o.duration - hit
for i, m in enumerate((72, 76, 79, 96, 100)): add(bell(m, 2.0), hit + i * .03, .16, (i - 2) * .2)
add(pluck(36, 1.4), hit, .36); add(pad((60, 64, 67, 72), max(.6, tail)), hit, .024)
if o.preset == 'jingle':
    for k in range(8): add(sleigh(.22), hit + k * .06, .10 * (1 - k / 9), .3)
wet = np.zeros_like(buf)
for ch in (0, 1):
    for dl, g in ((.031 + .004 * ch, .20), (.047 - .003 * ch, .16), (.079 + .006 * ch, .12), (.127, .08), (.191 + .01 * ch, .05)):
        n = int(dl * R); wet[ch, n:] += buf[1 - ch if dl > .07 else ch, :-n] * g
x = (buf + wet)[:, :N]; k = int(min(.35, tail / 2) * R); x[:, -k:] *= np.linspace(1, 0, k) ** 1.5
h = int(.03 * R); x[:, :h] *= np.linspace(0, 1, h)   # 开头直接起重音，转 AAC 会冲高爆音
x = np.tanh(x / np.abs(x).max() * 1.15); x *= .7 / np.abs(x).max()
os.makedirs(os.path.dirname(os.path.abspath(o.out)), exist_ok=True)
with wave.open(o.out, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((x.T * 32767).astype('<i2').tobytes())
print(f'已合成 {o.out}：{o.duration:g} 秒，{o.bpm:g} 拍/分，{hit:g} 秒落主和弦')
