#!/usr/bin/env python3
"""台本データの道具。アプリのフォルダ（index.html がある所）で実行する。

  python3 tools/episodes.py number <時代のファイル>   文番号 n を振り直す
  python3 tools/episodes.py check  [時代のファイル…]   点検する（省略時は全部）
  python3 tools/episodes.py index                      data/episodes/index.json を作り直す
  python3 tools/episodes.py yomi                       読み上げ用の文を CSV に書き出す（exports/yomi.csv）
  python3 tools/episodes.py prompts                    絵のプロンプトを20枚ずつの txt に書き出す（prompts/）
  python3 tools/episodes.py all                        number → check → index → yomi → prompts
  python3 tools/episodes.py brief  <始め> <終わり>        その範囲の回の番組表と出来事の材料を表示する（書く前に読む）
  python3 tools/episodes.py merge  <下書き…>            data/episodes/drafts/ の下書きを時代のファイルへ移す
  python3 tools/episodes.py images                     ニュースの区切りに絵を割り当て、data/images.json と prompts/ を作る
"""
import json, sys, os, re, csv, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data')
ERAS = [('kodai', '古代'), ('c01-06', '1〜6世紀'), ('c07-12', '7〜12世紀'), ('c13-15', '13〜15世紀'),
        ('c16-18', '16〜18世紀'), ('c19', '19世紀'), ('c20', '20世紀以降')]
ERA_KEY = {name: key for key, name in ERAS}
REGULAR = ['opening', 'recap', 'top', 'local', 'local', 'cm', 'link', 'japan', 'quiz', 'preview']
REGULAR2 = ['opening', 'recap', 'top', 'local', 'local', 'cm', 'link', 'japan', 'quiz', 'fortune', 'preview']
PD_OK = re.compile(r'^(public domain|cc0|pd\b.*)', re.I)
NEWS = {'top', 'local', 'bulletin', 'japan', 'special'}
YOMI_OK = re.compile(r'^[\u3041-\u309f\u30a0-\u30ffー\s、。，．・「」『』！？!?（）()〜]+$')

def load(p): return json.load(open(p, encoding='utf-8'))
def save(o, p):
    with open(p, 'w', encoding='utf-8') as f: json.dump(o, f, ensure_ascii=False, indent=1); f.write('\n')

def table():
    return {r['no']: r for r in load(os.path.join(D, 'program', 'table.json'))}
def plan():
    """番組表の各回の出来事ID（トップ・各地・日本）"""
    out = {}
    for p in glob.glob(os.path.join(D, 'program', '*.json')):
        if os.path.basename(p) in ('skeleton.json', 'table.json'): continue
        g = load(p)
        for e in g['episodes']:
            out[e['no']] = {'top': e['top'], 'regional': e['regional'], 'japan': e['japan'], 'bulletin': e.get('bulletin'), 'followUpOf': e.get('followUpOf'), 'stage': g['stage']}
    return out
def era_file(key): return os.path.join(D, 'episodes', f'{key}.json')
def era_of(row):
    ix = {s['id']: s for s in load(os.path.join(D, 'stages', 'index.json'))['stages']}
    return ERA_KEY[ix[row['stage']]['era']]

def ensure_files():
    for key, name in ERAS:
        p = era_file(key)
        if not os.path.exists(p): save({'era': name, 'key': key, 'shapes': {}, 'sources': {}, 'episodes': {}}, p)

def number(path):
    g = load(path)
    for no, ep in g['episodes'].items():
        n = 0
        for s in ep['segments']:
            for ln in s['lines']:
                n += 1; ln['n'] = n
    save(g, path)

def episode_status(ep):
    st = [s.get('status') for s in ep['segments'] if s.get('status')]
    if '確認中' in st: return '確認中'
    if '諸説あり' in st: return '諸説あり'
    return '確認済み'

def _too_new(s, ep, path):
    """新しすぎる汎用の絵（images_generic.MINYEAR）をわざと外した回なら True"""
    try:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        from images_generic import MINYEAR
    except ImportError:
        return False
    key = os.path.basename(path).replace('.json', '')
    rg = 'japan' if s['kind'] == 'japan' else s.get('region')
    return ep.get('year', 9999) < MINYEAR.get((rg, key), -99999)

CUR_PATH = ''
def check(path, T=None, P=None, quiz_ids=None):
    global CUR_PATH; CUR_PATH = path
    T = T or table(); P = P or plan()
    E, W = [], []
    g = load(path); key = g.get('key')
    base = load(era_file(key)) if key and os.path.exists(era_file(key)) else {}
    srcs = {**load(os.path.join(D, 'sources.json'))['items'], **base.get('sources', {}), **g.get('sources', {})}
    common = load(os.path.join(D, 'episodes', 'shapes-common.json'))['shapes']
    shapes = {**common, **base.get('shapes', {}), **g.get('shapes', {})}
    for sid in g.get('sources', {}):
        if not sid.startswith(key + '-'): E.append(f'資料ID {sid} は「{key}-」で始める')
        s = g['sources'][sid]
        if not s.get('url', '').startswith('http') or not s.get('title') or not s.get('site'): E.append(f'資料 {sid} に title/site/url がない')
    for sid in g.get('shapes', {}):
        if not sid.startswith(key + '-'): E.append(f'形ID {sid} は「{key}-」で始める')
        if len(g['shapes'][sid].get('poly', [])) < 3: E.append(f'形 {sid} の poly が3点未満')
    if quiz_ids is None:
        quiz_ids = {}
        for p in glob.glob(os.path.join(D, 'stages', '*.json')):
            if p.endswith('index.json'): continue
            st = load(p)
            for q in st['main']['questions'] + [b['question'] for b in st['bulletins']] + st['connections']: quiz_ids[q['id']] = q
    for no_s, ep in g['episodes'].items():
        no = int(no_s); tag = f'第{no}回'
        row = T.get(no)
        if not row: E.append(f'{tag} 番組表にない'); continue
        if era_of(row) != key: E.append(f'{tag} は {era_of(row)}.json に書く')
        want = 'special' if row['type'] == '特集' else 'regular'
        if ep.get('type') != want: E.append(f'{tag} type は {want}')
        if ep.get('no') != no: E.append(f'{tag} no が違う')
        if not re.match(r'^(紀元前|西暦)[0-9〜]+年ごろの世界$', ep.get('dateLabel', '')): E.append(f'{tag} dateLabel の形')
        if len(ep.get('headlines', [])) != 3: E.append(f'{tag} headlines は3本')
        kinds = [s['kind'] for s in ep['segments']]
        if want == 'regular':
            k2 = ['local' if k == 'bulletin' else k for k in kinds]
            k2 = [k for i, k in enumerate(k2) if not (k == 'cm' and i > 0 and k2[i - 1] == 'cm')]
            if ep.get('format') == 3:
                k3 = [k for k in k2 if k not in ('traffic', 'market', 'sponsor')]
                if k3 != REGULAR2: E.append(f'{tag} 構成が違う：{kinds}')
                if kinds.count('sponsor') != 1 or kinds.index('sponsor') + 1 >= len(kinds) or kinds[kinds.index('sponsor') + 1] != 'cm': E.append(f'{tag} 提供（sponsor）はCMの直前に1つ')
                mc = [i for i, k in enumerate(kinds) if k in ('traffic', 'market')]
                if len(mc) > 1: E.append(f'{tag} 交通情報・相場は1回に1つまで')
                if mc and not (kinds.index('top') < mc[0] < kinds.index('sponsor')): E.append(f'{tag} 交通情報・相場は各地のニュースのあと、提供の前')
            elif k2 != (REGULAR2 if ep.get('format') == 2 else REGULAR): E.append(f'{tag} 構成が違う：{kinds}')
            pl = P.get(no, {})
            ev = [s.get('event') for s in ep['segments'] if s['kind'] in ('top', 'local', 'bulletin')]
            if pl and ev[:1] != [pl['top']]: E.append(f'{tag} トップの出来事が番組表（{pl["top"]}）と違う')
            if pl and sorted(ev[1:]) != sorted(pl['regional']): E.append(f'{tag} 各地の出来事が番組表（{pl["regional"]}）と違う')
            jp = [s.get('event') for s in ep['segments'] if s['kind'] == 'japan']
            if pl and jp != [pl['japan']]: E.append(f'{tag} 日本の話題が番組表（{pl["japan"]}）と違う')
            if pl and pl.get('bulletin'):
                b = [s for s in ep['segments'] if s['kind'] == 'bulletin']
                if not b or b[0].get('event') != pl['bulletin']: E.append(f'{tag} 速報（{pl["bulletin"]}）がない')
                pv = ' '.join(l['text'] for s in ep['segments'] if s['kind'] == 'preview' for l in s['lines'])
                if '続報' not in pv: E.append(f'{tag} 予告に「続報」がない')
            elif 'bulletin' in kinds: E.append(f'{tag} 番組表にない速報がある')
            if pl and pl.get('followUpOf'):
                top = [s for s in ep['segments'] if s['kind'] == 'top'][0]
                if '続報' not in top.get('telop', '') + ''.join(l['text'] for l in top['lines'][:2]): W.append(f'{tag} トップが続報だと分かる言葉（続報）がない')
        else:
            if kinds[0] != 'opening' or kinds[-1] != 'preview' or 'review' not in kinds or 'quiztime' not in kinds or kinds.count('special') < 2:
                E.append(f'{tag} 特集の構成が違う：{kinds}')
            if ep.get('format') in (2, 3) and (kinds[-2:] != ['fortune', 'preview'] or kinds[-3] != 'quiztime'): E.append(f'{tag} 特集は クイズ大会→きょうの運勢→予告 の順')
            if ep.get('title') != row['special']: W.append(f'{tag} title が番組表の特集の題（{row["special"]}）と違う')
        if ep.get('format') in (2, 3): check2(ep, tag, E, W, srcs)
        if ep.get('format') == 3: check3(ep, tag, E, W, srcs)
        n = 0; total = 0
        for s in ep['segments']:
            if not s.get('lines'): E.append(f'{tag} {s["kind"]} に lines がない')
            for ln in s.get('lines', []):
                n += 1
                if ln.get('n') != n: E.append(f'{tag} 文番号が {n} のはずが {ln.get("n")}（number を実行）'); break
                if not ln.get('text') or not ln.get('yomi'): E.append(f'{tag} 文{n} text/yomi がない')
                elif not YOMI_OK.match(ln['yomi']): E.append(f'{tag} 文{n} 読み上げ用にひらがな・カタカナ以外：{ln["yomi"]}')
                total += len(ln.get('yomi', ''))
            if s['kind'] in NEWS or s['kind'] in ('cm', 'link', 'review', 'recap') and s.get('sources'):
                st = s.get('status')
                if st not in ('確認済み', '確認中', '諸説あり'): E.append(f'{tag} {s["kind"]} の status')
                ss = s.get('sources', [])
                for x in ss:
                    if x not in srcs: E.append(f'{tag} {s["kind"]} 資料 {x} がない')
                cnt = sum(len(srcs.get(x, {}).get('works', [])) or 1 for x in ss)
                if st in ('確認済み', '諸説あり') and cnt < 2: E.append(f'{tag} {s["kind"]} は資料2つ以上で確認済み・諸説あり')
            if s['kind'] in ('top', 'local', 'bulletin', 'japan'):
                if not 2 <= len(s['lines']) <= 6: W.append(f'{tag} {s["kind"]} の文が {len(s["lines"])} 本（目安3〜5）')
                if not s.get('place') or not s.get('yearLabel'): E.append(f'{tag} {s["kind"]} に place / yearLabel がない')
            if s['kind'] == 'cm' and s.get('voice') != 'cm': E.append(f'{tag} CM は voice:"cm"')
            m = s.get('map') or {}
            for k in ('red', 'yellow', 'realms'):
                for x in m.get(k, []):
                    if isinstance(x, str) and x not in shapes: E.append(f'{tag} {s["kind"]} 形 {x} がない')
            if s['kind'] == 'quiz':
                qs = s.get('questions', [])
                if len(qs) != 3: E.append(f'{tag} プレゼントクイズは3問')
                for q in qs:
                    if len(q.get('choices', [])) != 4 or not 0 <= q.get('answer', -1) < 4: E.append(f'{tag} クイズの choices/answer')
                    if not 1 <= q.get('line', 0) <= len(s['lines']): E.append(f'{tag} クイズの line')
                    elif '今日の' not in s['lines'][q['line'] - 1]['text']: W.append(f'{tag} クイズの文に「今日の番組で」の形がない')
            if s['kind'] == 'quiztime':
                for qid in s.get('quizIds', []):
                    if qid not in quiz_ids: E.append(f'{tag} クイズ大会の問題 {qid} がない')
                    elif quiz_ids[qid]['type'] != 'choice': E.append(f'{tag} クイズ大会は4択の問題だけ：{qid}')
        secs = total / 7.5
        if not 150 <= secs <= 420: W.append(f'{tag} 読み上げの長さ 約{secs/60:.1f}分（端末の読み上げで目安3〜6分）')
    return E, W

IMG_REG = None
def check3(ep, tag, E, W, srcs):
    # 読み手：キャスターの文には who（f＝女性・m＝男性）。tools/casters.py で付ける
    for s_ in ep['segments']:
        for l_ in s_['lines']:
            if s_['kind'] == 'cm' or l_.get('speaker') or l_.get('reporter'): continue
            if l_.get('who') not in ('f', 'm'): E.append(f'{tag} {s_["kind"]} の文に読み手（who）がない（tools/casters.py）'); break
    """第2段（format 3）の点検：中継・提供・交通情報と相場・年代の幅"""
    segs = ep['segments']
    for s in segs:
        rp = [i for i, l in enumerate(s['lines']) if l.get('reporter')]
        if rp:
            if s['kind'] not in ('top', 'local', 'bulletin', 'japan', 'special'): E.append(f'{tag} {s["kind"]} に中継は入れない')
            if rp[-1] - rp[0] + 1 != len(rp) or len(rp) > 3: E.append(f'{tag} {s["kind"]} の中継は1か所・3文まで')
            if rp[0] == 0: E.append(f'{tag} {s["kind"]} の中継の前に、キャスターの振りの文を置く')
            for i in rp:
                if not s['lines'][i]['reporter'].get('place'): E.append(f'{tag} 中継の place がない')
        if s['kind'] == 'sponsor':
            sp = s.get('sponsors') or []
            if not 2 <= len(sp) <= 3: E.append(f'{tag} 提供の名前は2〜3')
            if len(s['lines']) != 1 or '提供' not in s['lines'][0]['text']: E.append(f'{tag} 提供の文は「…の提供でお送りします」の1文')
        if s['kind'] in ('traffic', 'market'):
            if not s.get('sources'): E.append(f'{tag} {s["kind"]} の資料（sources）がない')
            for x in s.get('sources', []):
                if x not in srcs: E.append(f'{tag} {s["kind"]} の資料 {x} がない')
            if not s.get('status'): E.append(f'{tag} {s["kind"]} の status がない')
            if not 2 <= len(s['lines']) <= 3: E.append(f'{tag} {s["kind"]} は2〜3文')
    if ep.get('span'):
        op = segs[0]
        if not any(ep['span'] in l['text'] for l in op['lines'][:3]): E.append(f'{tag} オープニングで年代の幅（span）を言っていない')

def check2(ep, tag, E, W, srcs):
    """新しい形（format 2）の点検"""
    global IMG_REG
    if IMG_REG is None:
        ip = os.path.join(D, 'images.json'); IMG_REG = load(ip).get('items', {}) if os.path.exists(ip) else {}
    segs = ep['segments']; op = segs[0]
    news = [s for s in segs if s['kind'] in ('top', 'local', 'japan', 'special')]
    if op['kind'] == 'opening':
        want = [s.get('telop') for s in news]
        if op.get('lineup') != want: E.append(f'{tag} opening.lineup は速報を除くニュースの telop の並び：{want}')
        tx = [l['text'] for l in op['lines']]
        if not any('ラインナップ' in t for t in tx): E.append(f'{tag} オープニングに「きょうのラインナップです」がない')
        if not tx or 'まずはこのニュースから' not in tx[-1]: E.append(f'{tag} オープニングの最後は「まずはこのニュースから。」')
    for s in segs:
        sp = [i for i, l in enumerate(s['lines']) if l.get('speaker')]
        if sp:
            if s['kind'] not in NEWS: E.append(f'{tag} {s["kind"]} にインタビューは入れない')
            nsp = len({l['speaker'].get('title') for l in s['lines'] if l.get('speaker')})
            if ep.get('format') == 3:
                if nsp > 2 or len(sp) > 4: E.append(f'{tag} {s["kind"]} の街の声は2人・4文まで')
            elif sp[-1] - sp[0] + 1 != len(sp) or len(sp) > 2: E.append(f'{tag} {s["kind"]} のインタビューは1か所・2文まで')
            if sp[0] == 0: E.append(f'{tag} {s["kind"]} のインタビューの前に、誰に聞いたかを言う文を置く')
            for i in sp:
                if not s['lines'][i]['speaker'].get('title'): E.append(f'{tag} 話し手の title がない')
        if s['kind'] in NEWS and s['kind'] != 'special' and not s.get('image') and not _too_new(s, ep, CUR_PATH): W.append(f'{tag} {s["kind"]} に image がない（tools の images で割り当て）')
        if s.get('image') and s['image'] not in IMG_REG: W.append(f'{tag} 絵 {s["image"]} が data/images.json にない')
        if s.get('photo'):
            ph = s['photo']
            for k in ('file', 'title', 'license', 'src', 'page'):
                if not ph.get(k): E.append(f'{tag} 写真の photo.{k} がない')
            if ph.get('license') and not PD_OK.match(ph['license']): E.append(f'{tag} 写真は著作権の切れたもの（Public domain / CC0）だけ：{ph["license"]}')
            if not ph.get('checked'): W.append(f'{tag} 写真が表示できることを確かめた日（checked）がない')
            if s['kind'] not in ('cm', 'top', 'local', 'japan', 'special', 'bulletin'): E.append(f'{tag} 写真を付けられるのは CM とニュースの区切りだけ')
        if s['kind'] == 'fortune':
            f = s.get('fortune') or {}
            if ep.get('format') == 3:
                rk = f.get('ranking') or []
                if not 3 <= len(rk) <= 4 or [r.get('rank') for r in rk] != list(range(1, len(rk) + 1)): E.append(f'{tag} 運勢ランキングは1位から3〜4位まで')
                for r in rk:
                    if not r.get('who') or not r.get('why'): E.append(f'{tag} 運勢ランキングの who・why がない')
                for k in ('item', 'itemWhy', 'place', 'placeWhy'):
                    if not f.get(k): E.append(f'{tag} 運勢の fortune.{k} がない')
                if sum(1 for l in s['lines'] if l.get('rank')) != len(rk): E.append(f'{tag} 運勢の各順位の文（rank）がそろっていない')
            elif f.get('types'):
                if [t.get('type') for t in f['types']] != ['A', 'B', 'O', 'AB']: E.append(f'{tag} 運勢の types は A・B・O・AB の順の4つ')
                for t in f['types']:
                    for k in ('luck', 'item', 'place', 'why'):
                        if not t.get(k): E.append(f'{tag} 運勢 {t.get("type")}型の {k} がない')
                for b in ('A', 'B', 'O', 'AB'):
                    if not any(l.get('bt') == b for l in s['lines']): E.append(f'{tag} 運勢に {b}型の文（bt）がない')
            else:
                if ep.get('blood'): E.append(f'{tag} 運勢が血液型別（fortune.types）になっていない')
                for k in ('item', 'itemWhy', 'place', 'placeWhy'):
                    if not f.get(k): E.append(f'{tag} 運勢の fortune.{k} がない')
            if not s.get('sources'): E.append(f'{tag} 運勢のアイテム・場所が実在した根拠（sources）がない')
            for x in s.get('sources', []):
                if x not in srcs: E.append(f'{tag} 運勢の資料 {x} がない')
            if not any('遊びのコーナー' in l['text'] for l in s['lines']): E.append(f'{tag} 運勢に「遊びのコーナー」の一言がない')

def build_index():
    T = table(); eps = []
    got = {}
    for key, name in ERAS:
        g = load(era_file(key))
        for no, ep in g['episodes'].items(): got[int(no)] = (key, ep)
    for no, row in sorted(T.items()):
        key = era_of(row); ep = got.get(no, (None, None))[1]
        eps.append({'no': no, 'type': 'special' if row['type'] == '特集' else 'regular', 'era': key, 'stage': row['stage'],
                    'dateLabel': ep['dateLabel'] if ep else row['date'], 'title': (ep.get('title') if ep and ep.get('title') else (ep['headlines'][0] if ep else (row['special'] or row['top'].split('：', 1)[-1].split('（')[0]))),
                    'ready': bool(ep), 'status': episode_status(ep) if ep else None, 'lines': sum(len(s['lines']) for s in ep['segments']) if ep else 0})
    save({'eras': [{'key': k, 'name': n, 'file': f'data/episodes/{k}.json'} for k, n in ERAS], 'episodes': eps}, os.path.join(D, 'episodes', 'index.json'))
    print('index:', sum(e['ready'] for e in eps), '回が完成 / 365')

def export_yomi():
    os.makedirs(os.path.join(ROOT, 'exports'), exist_ok=True)
    out = os.path.join(ROOT, 'exports', 'yomi.csv'); rows = 0
    with open(out, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.writer(f); w.writerow(['回', '文', 'ファイル名', '声', '読み上げ用の文', '表示用の文'])
        for key, name in ERAS:
            g = load(era_file(key))
            for no in sorted(g['episodes'], key=int):
                for s in g['episodes'][no]['segments']:
                    for ln in s['lines']:
                        w.writerow([no, ln['n'], f'audio/{int(no):03d}-{ln["n"]:03d}.mp3', 'cm' if s.get('voice') == 'cm' else 'anchor', ln['yomi'], ln['text']]); rows += 1
    print('yomi:', rows, '文 →', out)

def assign_images():
    """絵の割り当て：通常のニュースは「地域×時代」の汎用の絵、速報は b-回、特集は s-回。data/images.json を作る"""
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from images_generic import G, STYLE, MODERN
    try:
        from images_generic import MINYEAR
    except ImportError:
        MINYEAR = {}
    spp = os.path.join(D, 'images-special.json')
    SP = load(spp)['items'] if os.path.exists(spp) else {}
    T = table(); used = {}
    keys = [k for k, _ in ERAS]
    def generic(region, key):
        if (region, key) in G: return f'g-{region}-{key}'
        i = keys.index(key)
        for d in range(1, 7):
            for j in (i - d, i + d):
                if 0 <= j < len(keys) and (region, keys[j]) in G: return f'g-{region}-{keys[j]}'
        return None
    for key, name in ERAS:
        g = load(era_file(key)); ch = False
        for no, ep in g['episodes'].items():
            for s in ep['segments']:
                k = s['kind']; img = None
                if k == 'bulletin': img = f'b-{int(no):03d}'
                elif k == 'special': img = f's-{int(no):03d}'
                elif k == 'japan': img = generic('japan', key)
                elif k in ('top', 'local') and s.get('region'): img = generic(s['region'], key)
                if img and img.startswith('g-'):
                    rg, ek = img[2:].rsplit('-', 1) if not img.endswith(('c01-06', 'c07-12', 'c13-15', 'c16-18')) else (img[2:-7], img[-6:])
                    if ep.get('year', 9999) < MINYEAR.get((rg, ek), -99999):
                        img = None
                        if 'image' in s: del s['image']; ch = True
                if img:
                    if s.get('image') != img: s['image'] = img; ch = True
                    used.setdefault(img, []).append(int(no))
        if ch: save(g, era_file(key))
    items = {}
    for (region, key), (feat, label, desc) in G.items():
        iid = f'g-{region}-{key}'
        items[iid] = {'kind': 'generic', 'label': label, 'feature': feat, 'file': f'images/{iid}-{feat}.webp',
                      'prompt': f'{desc} {STYLE}' + (f' {MODERN}' if key in ('c19', 'c20') else ''), 'episodes': sorted(set(used.get(iid, [])))}
    for no, row in sorted(T.items()):
        for pre, kind in (('s', 'special'), ('b', 'bulletin')):
            iid = f'{pre}-{no:03d}'
            if iid not in used: continue
            sp = SP.get(iid, {})
            feat = sp.get('feature') or f'{kind}-{no:03d}'
            lab = sp.get('label') or (f'特集「{row["special"]}」' if kind == 'special' else f'第{no}回の速報')
            items[iid] = {'kind': kind, 'label': lab, 'feature': feat, 'file': f'images/{iid}-{feat}.webp',
                          'prompt': (sp['prompt'] + ' ' + STYLE + (' ' + MODERN if no >= 234 else '')) if sp.get('prompt') else '', 'episodes': [no]}
    save({'note': '絵が届いたら images/ に file の名前で置く。ない絵は地図だけで放送する。', 'items': items}, os.path.join(D, 'images.json'))
    print('images:', sum(1 for i in items.values() if i['kind'] == 'generic'), '汎用 /', sum(1 for i in items.values() if i['kind'] == 'special'), '特集 /', sum(1 for i in items.values() if i['kind'] == 'bulletin'), '速報')

def export_prompts(reset=False):
    """まだ絵のない絵のプロンプトを、16枚で1セットにして書き出す。
    prompts/set-N.txt：Geminiにそのまま貼る、絵の説明文だけ（ファイル名・保存先・番号は書かない）。残っている分だけを書く。
    data/prompt-sets.json：セットの中の順番と、どの絵（どの回）かの対応。届いた絵はこの順番で当てはめ、絵の中身でも確かめる。
    一度決めたセットと順番は変えない（作りかけのセットがずれないように）。置いた絵は done にし、新しいプロンプトは後ろのセットに足す。
    並べ直すときだけ prompts --reset を使う。prompts.html がこの対応表を読んで、1枚ずつコピーできる画面を出す。"""
    ip = os.path.join(D, 'images.json')
    if not os.path.exists(ip): return
    items = load(ip)['items']
    order = {'generic': 0, 'special': 1, 'bulletin': 2}
    has = lambda v: os.path.exists(os.path.join(ROOT, v['file']))
    sp = os.path.join(D, 'prompt-sets.json')
    old = [] if reset or not os.path.exists(sp) else load(sp).get('sets', [])
    row = lambda o, iid, it: {'order': o, 'id': iid, 'label': it['label'], 'feature': it['feature'], 'file': it['file'], 'episodes': it['episodes'], 'prompt': it['prompt'], 'done': has(it)}
    sets, seen = [], set()
    for st in old:
        rows = [row(r['order'], r['id'], items[r['id']]) for r in st['items'] if r['id'] in items and items[r['id']].get('prompt')]
        seen |= {r['id'] for r in rows}
        if rows: sets.append({'set': st['set'], 'items': rows})
    # セットに入っていない、まだ絵のないもの
    lst = sorted(((k, v) for k, v in items.items() if k not in seen and v.get('prompt') and not has(v)), key=lambda kv: (order[kv[1]['kind']], kv[0]))
    N = 16; nxt = max([st['set'] for st in sets], default=0) + 1
    for i in range(0, len(lst), N):
        sets.append({'set': nxt, 'items': [row(j, iid, it) for j, (iid, it) in enumerate(lst[i:i + N], 1)]}); nxt += 1
    d = os.path.join(ROOT, 'prompts'); os.makedirs(d, exist_ok=True)
    for f in glob.glob(os.path.join(d, 'prompts-*.txt')) + glob.glob(os.path.join(d, 'set-*.txt')): os.remove(f)
    for st in sets:
        st['count'] = len(st['items']); st['left'] = sum(not r['done'] for r in st['items'])
        if st['left']:
            with open(os.path.join(d, f'set-{st["set"]}.txt'), 'w', encoding='utf-8') as f:
                f.write('\n\n'.join(r['prompt'] for r in st['items'] if not r['done']) + '\n')
    left = sum(st['left'] for st in sets)
    save({'note': '絵のプロンプトのセット（16枚で1セット）。届いた絵は、セットの中の順番（order）で、残っている絵に当てはめ、絵の中身でも確かめる。done は置き済み。tools/episodes.py prompts が作る。',
          'total': left, 'sets': sets}, sp)
    with open(os.path.join(d, 'README.md'), 'w', encoding='utf-8') as f:
        f.write('# 絵のプロンプトのセット\n\nset-N.txt は、Geminiにそのまま貼る絵の説明文だけを並べたもの（16枚で1セット、まだ絵のない分だけ）。\n'
                '1枚ずつコピーするときは prompts.html（公開先の prompts.html）を使う。\n'
                '届いた絵は、セットの中の順番で残っている絵に当てはめ、絵の中身でも確かめてから置く。セットと順番は、絵を置いても変えない。\n\n')
        for st in sets:
            f.write(f'## セット{st["set"]}（{st["count"]}枚、残り{st["left"]}枚）\n\n| 順番 | 絵 | 使う回 | 置き済み |\n|---|---|---|---|\n')
            for r in st['items']:
                e = r['episodes']; use = f'第{e[0]}〜{e[-1]}回のうち{len(e)}回' if len(e) > 1 else (f'第{e[0]}回' if e else '-')
                f.write(f'| {r["order"]} | {r["label"]}（{r["id"]}） | {use} | {"済" if r["done"] else ""} |\n')
            f.write('\n')
    print('prompts: 残り', left, '枚 /', len(sets), 'セット →', d)

def _old_export_prompts():
    items = load(os.path.join(D, 'episodes', 'prompts-base.json'))['prompts']
    for key, name in ERAS:
        g = load(era_file(key))
        for no in sorted(g['episodes'], key=int):
            for s in g['episodes'][no]['segments']:
                if s.get('imagePrompt'): items.append({'id': f'{int(no):03d}-{s["kind"]}', 'use': f'第{no}回 {s.get("title", "")}', 'prompt': s['imagePrompt']})
    d = os.path.join(ROOT, 'prompts'); os.makedirs(d, exist_ok=True)
    for f in glob.glob(os.path.join(d, 'prompts-*.txt')): os.remove(f)
    for i in range(0, len(items), 20):
        with open(os.path.join(d, f'prompts-{i // 20 + 1:03d}.txt'), 'w', encoding='utf-8') as f:
            for it in items[i:i + 20]:
                f.write(f'# {it["id"]}（{it["use"]}）\n{it["prompt"]}\n\n')
    print('prompts:', len(items), '枚 →', d)

def brief(a, b):
    T = table(); prog = {}
    for p in glob.glob(os.path.join(D, 'program', '*.json')):
        if os.path.basename(p) in ('skeleton.json', 'table.json'): continue
        g = load(p); prog[g['stage']] = g
    EV = load(os.path.join(D, 'events.json'))['items']; SR = load(os.path.join(D, 'sources.json'))['items']
    LK = load(os.path.join(D, 'links.json'))['items']
    def ev(g, i):
        x = next((e for e in g['events'] + g['japan'] if e['id'] == i), None) or {}
        old = EV.get(i)
        out = dict(x)
        if old:
            out['text'] = old.get('text'); out['oldNote'] = old.get('note')
            out['sources'] = {k: SR[k] for k in old.get('sources', []) if k in SR}
        return out
    for no in range(a, b + 1):
        row = T[no]; g = prog[row['stage']]
        print(f'===== 第{no}回 {row["type"]} {row["date"]}（ステージ {row["stage"]}、ファイル data/episodes/{era_of(row)}.json）')
        if row['type'] == '特集':
            print('特集の題:', row['special']); prev = [T[n] for n in range(no - 6, no)]
            for r in prev: print('  直前の回', r['no'], r['top'], '/', r.get('regional'), '/', r.get('japan'))
            print('  クイズ大会に使える4択の問題IDは data/stages/<ステージ>.json の main.questions・bulletins・connections（type=choice）')
            continue
        e = next(x for x in g['episodes'] if x['no'] == no)
        print(json.dumps({k: e[k] for k in ('headlines', 'preview', 'bulletin', 'followUpOf')}, ensure_ascii=False))
        for role, i in [('トップ', e['top'])] + [('各地', x) for x in e['regional']] + [('日本', e['japan'])]:
            print(f'--- {role} {i}' + ('（速報）' if i == e.get('bulletin') else '') + ('（続報）' if role == 'トップ' and e.get('followUpOf') else ''))
            print(json.dumps(ev(g, i), ensure_ascii=False))
        for c in e['cm']: print('--- CM', json.dumps(next(x for x in g['cm'] if x['id'] == c), ensure_ascii=False))
        rel = [k for k, l in LK.items() if {l['from'], l['to']} & set([e['top']] + e['regional'])]
        for k in rel: print('--- 既存のつながり', k, json.dumps(LK[k], ensure_ascii=False))

def merge(paths):
    for p in paths:
        d = load(p); key = d['key']; g = load(era_file(key))
        for k in ('shapes', 'sources'): g.setdefault(k, {}).update(d.get(k, {}))
        for no, ep in d['episodes'].items(): g['episodes'][no] = ep
        g['episodes'] = dict(sorted(g['episodes'].items(), key=lambda x: int(x[0])))
        save(g, era_file(key)); print('merge:', os.path.basename(p), '→', key, sorted(map(int, d['episodes'])))

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'help'
    if cmd == 'help': print(__doc__); sys.exit()
    ensure_files()
    if cmd == 'brief': brief(int(sys.argv[2]), int(sys.argv[3])); sys.exit()
    if cmd == 'merge': merge(sys.argv[2:]); sys.exit()
    files = sys.argv[2:] or [era_file(k) for k, _ in ERAS]
    if cmd in ('number', 'all'):
        for p in files: number(p)
    if cmd in ('images', 'all'): assign_images()
    if cmd in ('casters', 'all'):
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import casters; casters.main()
    if cmd in ('check', 'all'):
        T, P = table(), plan(); bad = 0
        for p in files:
            e, w = check(p, T, P)
            print('==', os.path.relpath(p, ROOT)); [print('ERROR', x) for x in e]; [print('WARN', x) for x in w]; bad += len(e)
        if bad: print('ERROR', bad, '件'); sys.exit(1) if cmd == 'check' else None
    if cmd in ('index', 'all'): build_index()
    if cmd in ('yomi', 'all'): export_yomi()
    if cmd in ('prompts', 'all', 'images'): export_prompts(reset='--reset' in sys.argv)
    if cmd in ('clipchamp', 'all'):
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import clipchamp; clipchamp.main()
