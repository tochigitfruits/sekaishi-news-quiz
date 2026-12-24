#!/usr/bin/env python3
"""Clipchamp の「テキスト読み上げ」で番組の声を作るための原稿を書き出す。
data/clipchamp.json：原稿の一覧（週＝7回ごと × 声の役 × 約2500字ごとの塊）。clipchamp.html がこれを読む。
声の役：F（その週の女性キャスター）・M（男性キャスター）・REP（中継の記者）・G1（街の声1人目）・G2（街の声2人目）・CM。
1文が1行。読み上げには yomi（読みを確かめた文）を使う。できた音声は tools/clipchamp_split.py で1文ずつに切る。"""
import json, os, glob
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data')
LIMIT = 2500  # 1つの読み上げに入れる字数の目安（Clipchampは1回最長10分）
ROLES = [('F', '女性キャスター'), ('M', '男性キャスター'), ('REP', '中継の記者'), ('G1', '街の声（1人目）'), ('G2', '街の声（2人目）'), ('CM', 'CMの声')]

def episodes():
    eps = {}
    for f in sorted(glob.glob(os.path.join(D, 'episodes', '*.json'))):
        g = json.load(open(f, encoding='utf-8'))
        if isinstance(g, dict) and isinstance(g.get('episodes'), dict):
            for no, ep in g['episodes'].items(): eps[int(no)] = ep
    return eps

def role_of(l, s, who):
    if l.get('reporter'): return 'REP'
    if l.get('speaker'): return 'G2' if who.index(l['speaker'].get('title')) == 1 else 'G1'
    if (l.get('voice') or s.get('voice')) == 'cm': return 'CM'
    return 'M' if l.get('who') == 'm' else 'F'

def main():
    cfg = json.load(open(os.path.join(D, 'casters.json'), encoding='utf-8'))
    F, every = cfg['rotation']['female'], cfg['rotation']['every']
    eps = episodes()
    weeks = {}
    for no in sorted(eps):
        wk = (no - 1) // every + 1
        W = weeks.setdefault(wk, {r: [] for r, _ in ROLES})
        for s in eps[no]['segments']:
            who = []
            for l in s['lines']:
                if l.get('speaker') and l['speaker'].get('title') not in who: who.append(l['speaker'].get('title'))
            for l in s['lines']:
                t = (l.get('yomi') or l['text']).strip()
                W[role_of(l, s, who)].append({'no': no, 'n': l['n'], 'text': t, 'kanji': l['text'].strip()})
    def split(rows):
        """字数がそろうように塊に分ける（最後に小さな塊が残らないように）"""
        total = sum(len(x['text']) for x in rows); n = max(1, -(-total // LIMIT)); goal = total / n
        chunks, cur, size, acc = [], [], 0, 0
        for x in rows:
            if cur and (size + len(x['text']) > LIMIT or (len(chunks) < n - 1 and acc + len(x['text']) / 2 > goal * (len(chunks) + 1))):
                chunks.append(cur); cur, size = [], 0
            cur.append(x); size += len(x['text']); acc += len(x['text'])
        if cur: chunks.append(cur)
        return chunks
    def item(code, wk, r, label, caster, c):
        nos = sorted({x['no'] for x in c})
        return {'code': code, 'week': wk, 'from': nos[0], 'to': nos[-1], 'role': r, 'label': label, 'caster': caster,
                'chars': sum(len(x['text']) for x in c), 'lines': [[x['no'], x['n']] for x in c],
                'text': '\n'.join(x['text'] for x in c), 'kanji': '\n'.join(x['kanji'] for x in c)}
    out = []
    # 女性キャスターは週ごと（その週のキャスター）。ほかの声は全回を通して、回の順に詰める
    for wk in sorted(weeks):
        fc = F[(wk - 1) % len(F)]
        for i, c in enumerate(split(weeks[wk]['F']), 1): out.append(item(f'W{wk:02d}-F-{i}', wk, 'F', '女性キャスター', fc, c))
    for r, label in ROLES[1:]:
        rows = [x for wk in sorted(weeks) for x in weeks[wk][r]]
        for i, c in enumerate(split(rows), 1):
            wk = (c[0]['no'] - 1) // every + 1
            out.append(item(f'{r}-{i:03d}', wk, r, label, 'caster-m1' if r == 'M' else None, c))
    out.sort(key=lambda c: (c['from'], [x for x, _ in ROLES].index(c['role']), c['code']))
    have = lambda c: all(os.path.exists(os.path.join(ROOT, 'audio', f'{a:03d}-{b:03d}.mp3')) for a, b in c['lines'])
    for c in out: c['done'] = have(c)
    json.dump({'note': 'Clipchampの読み上げ原稿。code はできた音声のファイル名に使う。lines は [回, 文] の並びで、音声はこの順に読まれている。tools/clipchamp.py が作る。',
               'limit': LIMIT, 'roles': dict(ROLES), 'chunks': out},
              open(os.path.join(D, 'clipchamp.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('clipchamp:', len(out), '本 /', len(weeks), '週 /', sum(c['chars'] for c in out), '字')

if __name__ == '__main__': main()
