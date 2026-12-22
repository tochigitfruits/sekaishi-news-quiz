"""台本の文に読み手（who）を持たせる。f＝女性キャスター（メイン）、m＝男性キャスター。
- 解説「つながり」（link）と「そのころ日本では」（japan）は m
- 特集回の特集（special）とオープニングは、2人で1文ずつ交互に読む（f から）
- それ以外のキャスターの文は f
街の声（speaker）・中継の記者（reporter）・CM の文には付けない。
使い方：python3 tools/casters.py（何度実行しても同じ結果）"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ERAS = ['kodai', 'c01-06', 'c07-12', 'c13-15', 'c16-18', 'c19', 'c20']
M_KINDS = {'link', 'japan'}

def assign(ep):
    two = ep.get('type') == 'special'
    for s in ep['segments']:
        k = s['kind']; turn = 0
        for l in s['lines']:
            if k == 'cm' or l.get('speaker') or l.get('reporter'):
                l.pop('who', None); continue
            if k in M_KINDS: w = 'm'
            elif two and k in ('special', 'opening'): w = 'fm'[turn % 2]; turn += 1
            else: w = 'f'
            l['who'] = w

def main():
    n = {'f': 0, 'm': 0}
    for e in ERAS:
        p = os.path.join(ROOT, 'data', 'episodes', f'{e}.json')
        g = json.load(open(p, encoding='utf-8'))
        for ep in g['episodes'].values():
            assign(ep)
            for s in ep['segments']:
                for l in s['lines']:
                    if 'who' in l: n[l['who']] += 1
        with open(p, 'w', encoding='utf-8') as f:
            json.dump(g, f, ensure_ascii=False, indent=1)
            f.write('\n')
    print('who: 女性', n['f'], '文 / 男性', n['m'], '文')

if __name__ == '__main__':
    main()
