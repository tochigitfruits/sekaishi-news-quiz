"""アプリ内の絵（SVG）の一覧を作る。data/e-ichiran.json と docs/e-no-ichiran.md を書き出す。
使い方: python3 tools/e_ichiran.py <場面ごとの使われ方.json> <場面の名前.json>
  場面ごとの使われ方: {場面ID: {"permanent": 絵が来る予定のない区切りの数, "until_picture": 絵が来るまでの区切りの数}}
描き直しの状態（done・kept）と方法は、この下の DONE と METHOD で決める。"""
import json, sys, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
inv = json.load(open(sys.argv[1])); names = json.load(open(sys.argv[2]))
# 描き直しを終えた絵（版ごと）。kept は「前より良くならなかったので元のまま」
DONE = {
  '0.10.0': ['hall-meeting', 'parliament', 'skyscraper', 'factory', 'port-modern', 'bridge', 'mosque', 'cathedral', 'china-gate', 'wall-stone',
            'greek-temple', 'pyramid', 'western-town', 'harbor', 'rice-village', 'oasis', 'market', 'steamship', 'sailing-ship', 'medal', 'street-voice'],
  '0.10.1': ['globe', 'japan-castle', 'torii', 'iron-tower', 'pagoda', 'edo-town', 'kofun', 'colosseum', 'galley', 'hindu-temple',
             'stupa', 'maya-pyramid', 'stone-circle', 'reed-boat', 'airplane', 'cannon', 'compass', 'steam-train', 'tent-camp', 'jomon-village'],
  '0.10.2': ['studio'],
}
KEPT = {}
SVG = 'SVG（面の色・グラデーション・模様の繰り返し・ぼかしを重ねる）'
SVG3D = 'SVG（立体を透視で組み、左上から光を当てる）'
METHOD = {k: SVG3D for k in ['japan-castle', 'pagoda', 'iron-tower', 'colosseum', 'hindu-temple', 'stupa', 'maya-pyramid', 'stone-circle', 'kofun', 'airplane', 'steam-train', 'globe', 'hall-meeting', 'parliament', 'skyscraper', 'factory', 'port-modern', 'bridge', 'market', 'western-town', 'cathedral', 'china-gate', 'greek-temple', 'pyramid']}
ver = {i: v for v, ids in DONE.items() for i in ids}
rows = []
# 場面の絵以外
rows.append(dict(id='medal', name='記念品のメダル（金・銀・銅・空き）', where='各回の終わりの記念品・記念品の棚', size='40×52px（棚 32×42px、合計 22×29px）',
                 freq='毎回', order=1, gemini=False, method='SVG（布の折り目・縁の段・浮き彫りの月桂樹と字）'))
rows.append(dict(id='street-voice', name='街の声の人影（1人目・2人目）', where='ニュースの街の声（架空のインタビュー）', size='テレビ画面の高さの約52〜58%',
                 freq='728行・317回', order=2, gemini=False, method='SVG（人影。顔は描かない。左上からの縁の光）'))
rows.append(dict(id='studio', name='スタジオ（机・モニター・壁）', where='写真風のキャスターが出ないとき（キャスターの絵が無いとき）', size='テレビ画面いっぱい（16:9）',
                 freq='キャスター8人と男性1人の絵がそろったので、いまはほぼ出ない', order=90, gemini=False, method='SVG（壁の板・縁が光るモニター・机のつや。人影は街の声と同じ形）'))
for k, v in inv.items():
    rows.append(dict(id=k, name=names.get(k, k), where='ニュースの区切りの絵（写真・生成の絵が無いとき）', size='テレビ画面の中 16:9（横 約360〜960px）',
                     freq=f"予定なし {v['permanent']}か所／絵が来るまで {v['until_picture']}か所", permanent=v['permanent'], until=v['until_picture'],
                     order=10 + (0 if v['permanent'] else 40), gemini=v['permanent'] == 0, method=METHOD.get(k, SVG)))
for k, n in names.items():
    if k in inv: continue
    rows.append(dict(id=k, name=n, where='写真や生成の絵が読み込めなかったときの代わり', size='テレビ画面の中 16:9', freq='いまは出ない（予備）',
                     permanent=0, until=0, order=95, gemini=False, method=METHOD.get(k, SVG)))
rows.sort(key=lambda r: (r['order'], -(r.get('permanent', 0) * 3 + r.get('until', 0))))
for r in rows:
    r['state'] = '描き直し済み' if r['id'] in ver else ('元のまま（良くならなかった）' if r['id'] in KEPT else '未着手')
    r['version'] = ver.get(r['id'], '')
    r['target'] = '対象外（Geminiの絵に置き換わる予定）' if r['gemini'] else '対象'
json.dump({'note': 'アプリ内の絵の一覧。tools/e_ichiran.py が作る。比べるページ kakinaoshi.html が読む。', 'items': rows}, open(f'{R}/data/e-ichiran.json', 'w'), ensure_ascii=False, indent=1)
L = ['# アプリ内の絵の一覧', '', '（tools/e_ichiran.py が作る。描き直しの順番は、目に触れる回数の多い順。絵柄の決まりは docs/egara-no-kimari.md）', '',
     '## 絵ではないので対象外', '',
     '- 地図（毎回）：地理のデータから描く図。絵柄の決まりの色だけ合わせる。',
     '- 操作ボタン・凡例の線・地名のピン：記号。',
     '- アプリのアイコン：以前に決めた形のまま。',
     '- トップ画面：絵は使っていない（文字とボタンだけ）。', '',
     '## 絵', '', '| 順 | 絵 | 出る画面 | 大きさ | 出る回数 | 対象 | 方法 | 状態 |', '|---|---|---|---|---|---|---|---|']
for i, r in enumerate(rows, 1):
    L.append(f"| {i} | {r['name']}（{r['id']}） | {r['where']} | {r['size']} | {r['freq']} | {r['target']} | {r['method']} | {r['state']}{(' ' + r['version']) if r['version'] else ''} |")
L += ['', '「絵が来るまで」の場面の絵は、Geminiの絵が届くと出なくなる。描き直しの指示より前に描き直した10枚（モスク・大聖堂など）は、絵が届くまでのあいだ出るので、そのまま使う。']
open(f'{R}/docs/e-no-ichiran.md', 'w').write('\n'.join(L) + '\n')
print(len(rows), sum(r['target'] == '対象' for r in rows), sum(r['state'] == '描き直し済み' for r in rows))
