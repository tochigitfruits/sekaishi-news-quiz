#!/usr/bin/env python3
"""Clipchampで作った読み上げの音声を、1文ずつの mp3（audio/回-文.mp3）に切る。
使い方: python3 tools/clipchamp_split.py 原稿の番号 音声ファイル [音声ファイル2 …] [--dry]
  長すぎて前半・後半に分けて作ったときは、順にファイルを並べる（つないでから切る）。
  原稿の番号は data/clipchamp.json の code（例 W01-F-1、M-001）。
しくみ：無音の区間を探し、各文の長さの見込み（読みの字数と句読点）にいちばん合う切れ目を選ぶ。
見込みと大きくずれた文は一覧に出す（--dry なら書き出さずに一覧だけ）。"""
import json, os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def silences(path, noise='-38dB', d=0.18):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', f'silencedetect=noise={noise}:d={d}', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', r)]
    en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', r)]
    dur = re.search(r'Duration: (\d+):(\d+):([\d.]+)', r); total = int(dur[1]) * 3600 + int(dur[2]) * 60 + float(dur[3])
    if len(en) < len(st): en.append(total)
    return list(zip(st, en)), total

def weight(t):
    t = t.replace(' ', '').replace('　', '')
    return len(re.sub(r'[、。！？!?「」]', '', t)) + 2.0 * len(re.findall(r'[、]', t)) + 3.0 * len(re.findall(r'[。！？!?]', t[:-1]))

def align(S, total, W):
    # 声の始まりと終わり
    a = S[0][1] if S and S[0][0] <= 0.05 else 0.0
    b = S[-1][0] if S and S[-1][1] >= total - 0.05 else total
    C = [(s, e) for s, e in S if s > a and e < b]  # 文と文のあいだの候補
    N = len(W)
    if len(C) < N - 1: raise SystemExit(f'無音の切れ目が足りません（文 {N}、切れ目 {len(C)}）')
    mids = [a] + [(s + e) / 2 for s, e in C] + [b]
    gap = [0] + [e - s for s, e in C] + [0]
    speech = (b - a) - 0.0
    exp = [w / sum(W) * speech for w in W]
    INF = float('inf'); M = len(mids)
    # dp[k][j]: k文目までを、切れ目 j（mids の位置）で終える最小の費用
    dp = [[INF] * M for _ in range(N + 1)]; bk = [[-1] * M for _ in range(N + 1)]
    dp[0][0] = 0
    for k in range(1, N + 1):
        lo, hi = k, M - (N - k) - 1
        if k == N: lo = hi = M - 1
        for j in range(lo, hi + 1):
            best, arg = INF, -1
            for i in range(k - 1, j):
                if dp[k - 1][i] == INF: continue
                d = mids[j] - mids[i]
                c = dp[k - 1][i] + ((d - exp[k - 1]) / exp[k - 1]) ** 2 - (0.15 * min(gap[j], 1.2) if k < N else 0)
                if c < best: best, arg = c, i
            dp[k][j], bk[k][j] = best, arg
    cut = [M - 1]
    for k in range(N, 0, -1): cut.append(bk[k][cut[-1]])
    cut = cut[::-1]
    segs = []
    for k in range(N):
        i, j = cut[k], cut[k + 1]
        s = a if i == 0 else C[i - 1][1] - 0.12   # 前の無音の終わりの少し前から
        e = b if j == M - 1 else C[j - 1][0] + 0.15  # 次の無音の始まりの少し後まで
        if i == 0: s = max(0, a - 0.1)
        if j == M - 1: e = min(total, b + 0.15)
        segs.append((max(0, s), e, (mids[j] - mids[i]) / exp[k]))
    return segs

def main():
    if len(sys.argv) < 3: print(__doc__); sys.exit(1)
    args = [a for a in sys.argv[1:] if not a.startswith('--')]; dry = '--dry' in sys.argv
    code, files = args[0], args[1:]
    src = files[0]
    if len(files) > 1:
        src = os.path.join(tempfile.mkdtemp(), 'joined.wav'); lst = src + '.txt'
        open(lst, 'w').write(''.join(f"file '{os.path.abspath(f)}'\n" for f in files))
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-ac', '1', '-ar', '24000', src], check=True)
    D = json.load(open(os.path.join(ROOT, 'data', 'clipchamp.json'), encoding='utf-8'))
    ch = next((c for c in D['chunks'] if c['code'] == code), None)
    if not ch: raise SystemExit(f'原稿 {code} が見つかりません')
    texts = ch['text'].split('\n'); W = [max(1.0, weight(t)) for t in texts]
    S, total = silences(src)
    segs = align(S, total, W)
    bad = [(k, r) for k, (_, _, r) in enumerate(segs) if r < 0.6 or r > 1.6]
    print(f'{code}: {len(texts)}文 / 音声 {total:.1f}秒 / 無音 {len(S)}か所 / ずれの大きい文 {len(bad)}')
    for k, r in bad: print(f'  {ch["lines"][k][0]}回 {ch["lines"][k][1]}文（見込みの{r:.2f}倍）: {texts[k][:30]}')
    if dry: return
    os.makedirs(os.path.join(ROOT, 'audio'), exist_ok=True)
    for (s, e, _), (no, n) in zip(segs, ch['lines']):
        out = os.path.join(ROOT, 'audio', f'{no:03d}-{n:03d}.mp3')
        subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{s:.3f}', '-to', f'{e:.3f}', '-i', src,
                        '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '48k', out], check=True)
    print('書き出し:', len(segs), '文 → audio/')

if __name__ == '__main__': main()
