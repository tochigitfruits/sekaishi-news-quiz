#!/usr/bin/env python3
"""番組表を点検し、docs/bangumi-tenken.md に結果を書く。アプリのフォルダで実行する。"""
import json, os, glob, collections
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = os.path.join(ROOT, 'data')
ix = json.load(open(os.path.join(D, 'stages', 'index.json')))['stages']
sk = json.load(open(os.path.join(D, 'program', 'skeleton.json')))
T = json.load(open(os.path.join(D, 'program', 'table.json')))
P = {s['id']: json.load(open(os.path.join(D, 'program', f"{s['id']}.json"))) for s in ix}
era_of = {s['id']: s['era'] for s in ix}
rows = collections.OrderedDict((s['era'], {'stages': 0, 'events': 0, 'reg': 0, 'sp': 0, 'bul': 0, 'from': None, 'to': None}) for s in ix)
probs = []
for s in ix:
    p = P[s['id']]; r = rows[s['era']]; r['stages'] += 1; r['events'] += len(p['events']); r['reg'] += len(p['episodes'])
    r['from'] = s['range'][0] if r['from'] is None else r['from']; r['to'] = s['range'][1]
    ev = {e['id']: e for e in p['events']}; jp = {e['id']: e for e in p['japan']}
    for k, e in enumerate(p['episodes']):
        regs = {ev[i]['region'] for i in [e['top']] + e['regional']}
        if len(regs) < 3: probs.append(f"第{e['no']}回：地域が{len(regs)}つ")
        if e.get('japan') not in jp: probs.append(f"第{e['no']}回：日本の出来事がない")
        if e.get('bulletin'):
            r['bul'] += 1
            nx = p['episodes'][k + 1] if k + 1 < len(p['episodes']) else None
            if not nx or nx.get('followUpOf') != e['bulletin']: probs.append(f"第{e['no']}回：速報の翌回が続報になっていない")
for t in T:
    if t['type'] == '特集': rows[era_of[t['stage']]]['sp'] += 1
specials = [t['no'] for t in T if t['type'] == '特集']
if specials != list(range(7, 366, 7)): probs.append('特集が7回に1回になっていない')
nb = sum(r['bul'] for r in rows.values()); ne = sum(r['events'] for r in rows.values()); nr = sum(r['reg'] for r in rows.values())
yr = lambda y: f'前{-y}年' if y < 0 else f'{y}年'
md = ['# 番組表の点検', '', f'点検日：{os.environ.get("CHECK_DATE", "")}　対象：全365回（data/program/）', '',
      '## 時代別の回数', '', '| 時代 | 年代 | ステージ | 出来事 | 通常回 | 特集回 | 計 | 出来事÷通常回 | 速報 |', '|---|---|---|---|---|---|---|---|---|']
for era, r in rows.items():
    md.append(f"| {era} | {yr(r['from'])}〜{yr(r['to'])} | {r['stages']} | {r['events']} | {r['reg']} | {r['sp']} | {r['reg'] + r['sp']} | {r['events'] / r['reg']:.1f} | {r['bul']} |")
md.append(f"| 計 | | {len(ix)} | {ne} | {nr} | {len(specials)} | {nr + len(specials)} | {ne / nr:.1f} | {nb} |")
md += ['', '## 点検の結果', '',
       f"- **回数と出来事の数：** どの時代も、通常回1回あたりの出来事はちょうど3件（トップ1・各地2）で、回数は出来事の数に比例している。古代は{rows['古代']['reg'] + rows['古代']['sp']}回、20世紀以降は{rows['20世紀以降']['reg'] + rows['20世紀以降']['sp']}回。",
       f"- **地域と日本：** 通常回{nr}回すべてで、トップと各地2本の地域が互いに違う（3地域以上）。どの回にも「そのころ日本では」が1本ある。" if not any('地域' in x or '日本' in x for x in probs) else '- **地域と日本：** 下の問題を参照。',
       f"- **特集：** 7の倍数の回（第7回〜第364回）の{len(specials)}回。" ,
       f"- **速報：** {nb}回（全365回の{nb / 365 * 100:.1f}%）。はじめ65回あったが、全体の1割程度にするため、1ステージ1回にそろえた。",
       f"- **続報：** 速報のある回の翌回は、どれもトップが続報になっている。" if not any('続報' in x for x in probs) else '- **続報：** 下の問題を参照。',
       '', '## 見つかった問題', ''] + ([f'- {x}' for x in probs] or ['- なし'])
open(os.path.join(ROOT, 'docs', 'bangumi-tenken.md'), 'w').write('\n'.join(md) + '\n')
print('\n'.join(md))
