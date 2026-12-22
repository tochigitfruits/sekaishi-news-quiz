#!/usr/bin/env python3
"""CM・トップニュース・特集の写真を、ウィキメディア・コモンズの API で探して取り込む。

GitHub Actions（.github/workflows/photos.yml）で動かす。手元でも `python3 tools/fetch_photos.py` で動く。
- 台本データの各区切りの photoQuery（q：検索語、hints：手がかりの語、avoid：外す語、files：候補のファイル名）を使う。
- ライセンスが Public domain（PD-…）か CC0 のものだけを選ぶ。CC BY・CC BY-SA などは使わない。
- 縮小した画像を photos/<回>-<区切りの位置>.jpg に保存し、data/photos.json に作者・ライセンス・ページを記録する。
- data/photos-reject.json に書かれたファイル（確認用ページで外したもの）は選ばない。
- 見つからない区切りは data/photos-report.json に理由を書き、アプリは文字のカードのままにする。
"""
import argparse, datetime, glob, html, io, json, os, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data')
API = 'https://commons.wikimedia.org/w/api.php'
UA = 'sekaishi-news-quiz-photo-fetch/1.0 (https://github.com/tochigitfruits/sekaishi-news-quiz)'
KINDS = ('cm', 'top', 'special')
LIC_OK = re.compile(r'^\s*(public domain|pd\b|pd-|cc0|cc-zero|no restrictions)', re.I)
ERAS = ['kodai', 'c01-06', 'c07-12', 'c13-15', 'c16-18', 'c19', 'c20']
MAXW = 800

def load(p, default):
    try:
        with open(p, encoding='utf-8') as f: return json.load(f)
    except FileNotFoundError: return default

def save(obj, p):
    with open(p, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1); f.write('\n')

def get(params, tries=4):
    params = dict(params, format='json', formatversion='2', maxlag='5')
    url = API + '?' + urllib.parse.urlencode(params)
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:  # 一時的な失敗は待ってやり直す
            if k == tries - 1: raise
            time.sleep(3 * (k + 1))

def strip(s):
    s = re.sub(r'<span[^>]*display:\s*none[^>]*>.*?</span>', '', s or '', flags=re.S)
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()

II = {'prop': 'imageinfo', 'iiprop': 'url|extmetadata|mime|size', 'iiurlwidth': str(MAXW),
      'iiextmetadatafilter': 'LicenseShortName|Artist|ImageDescription|ObjectName|DateTimeOriginal'}

def info_pages(data):
    out = []
    for pg in (data.get('query') or {}).get('pages') or []:
        ii = (pg.get('imageinfo') or [None])[0]
        if not ii: continue
        md = ii.get('extmetadata') or {}
        v = lambda k: (md.get(k) or {}).get('value', '')
        out.append({'title': pg['title'][5:] if pg['title'].startswith('File:') else pg['title'],
                    'thumb': (ii.get('thumburl') or '').split('?')[0], 'page': ii.get('descriptionurl', ''),
                    'mime': ii.get('mime', ''), 'width': ii.get('width', 0), 'height': ii.get('height', 0),
                    'license': strip(v('LicenseShortName')), 'author': strip(v('Artist')) or '作者不明',
                    'desc': strip(v('ImageDescription'))[:400] + ' ' + strip(v('ObjectName'))})
    return out

def candidates(pq):
    seen = {}
    files = [f for f in (pq.get('files') or []) if f]
    if files:
        d = get(dict(II, action='query', titles='|'.join('File:' + f for f in files[:20])))
        for c in info_pages(d): c['seed'] = True; seen.setdefault(c['title'], c)
    for q in (pq.get('q') or [])[:3]:
        d = get(dict(II, action='query', generator='search', gsrnamespace='6', gsrlimit='20',
                     gsrsearch=f'{q} filetype:bitmap'))
        for c in info_pages(d): seen.setdefault(c['title'], c)
        time.sleep(0.4)
    return list(seen.values())

def score(c, pq):
    text = (c['title'] + ' ' + c['desc']).lower().replace('_', ' ')
    hints = [h.lower() for h in pq.get('hints') or []]
    s = 0.0; hit = 0
    for i, h in enumerate(hints):
        if h and h in text: s += max(1.0, 3.0 - 0.5 * i); hit += 1
    for a in pq.get('avoid') or []:
        if a and a.lower() in text: s -= 3
    if c.get('seed'): s += 4
    if hint_need(hints) > hit and not c.get('seed'): return -1
    return s

def hint_need(hints):
    return 1 if len(hints) <= 2 else 2

def usable(c, rejected):
    if c['title'] in rejected: return False
    if not LIC_OK.match(c['license']): return False
    if c['mime'] not in ('image/jpeg', 'image/png', 'image/webp', 'image/tiff'): return False
    if min(c['width'], c['height']) < 300 or not c['thumb']: return False
    return True

def download(url, dest):
    from PIL import Image
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r: raw = r.read()
    im = Image.open(io.BytesIO(raw)); im.load()
    im = im.convert('RGB')
    if im.width > MAXW: im = im.resize((MAXW, round(im.height * MAXW / im.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    im.save(dest, 'JPEG', quality=80, optimize=True, progressive=True)
    return im.width, im.height

def segments():
    for key in ERAS:
        g = load(os.path.join(D, 'episodes', key + '.json'), {'episodes': {}})
        for no, ep in sorted(g['episodes'].items(), key=lambda kv: int(kv[0])):
            for si, s in enumerate(ep['segments']):
                if s['kind'] in KINDS and 'photoQuery' in s:
                    what = (s.get('card') or {}).get('title') if s['kind'] == 'cm' else s.get('telop')
                    yield f'{int(no)}-{si}', int(no), s, what or s.get('title') or ''

def rekey(photos, report, rej):
    """区切りの位置が台本の書き直しで動いたとき、題（what）と種類で区切りを探し直してキーを付け直す"""
    where = {}
    for k, no, s, what in segments():
        where.setdefault((no, s['kind'], what), []).append(k)
    moved = 0
    for store in (photos['items'], report['items']):
        new = {}
        for k, v in store.items():
            no = int(k.split('-')[0]); kind = v.get('kind'); what = v.get('title', v.get('what'))
            cands = where.get((no, kind, what)) if kind else None
            if not cands:  # 写真なしの記録は kind がないので、題だけで探す
                cands = [kk for (n2, k2, w2), ks in where.items() if n2 == no and w2 == what for kk in ks]
            nk = cands[0] if cands and k not in cands else k
            if nk != k: moved += 1
            new[nk] = v
        store.clear(); store.update(new)
    for k in list(rej):
        pass
    return moved

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--from', dest='a', type=int, default=1); ap.add_argument('--to', dest='b', type=int, default=365)
    ap.add_argument('--refresh', action='store_true', help='取り込み済みの区切りも探し直す')
    ap.add_argument('--retry-none', action='store_true', help='見つからなかった区切りも探し直す')
    ap.add_argument('--rekey-only', action='store_true', help='キーの付け直しだけをする')
    ap.add_argument('--minutes', type=float, default=300, help='この時間を過ぎたら区切りのよい所で止める')
    o = ap.parse_args()
    t0 = time.time()
    pp, rp, jp = os.path.join(D, 'photos.json'), os.path.join(D, 'photos-report.json'), os.path.join(D, 'photos-reject.json')
    photos = load(pp, {'note': '', 'items': {}}); report = load(rp, {'items': {}})
    rej = load(jp, {'items': {}}).get('items', {})
    photos['note'] = 'tools/fetch_photos.py が作る。写真はウィキメディア・コモンズの Public domain / CC0 のものだけ。外す写真は data/photos-reject.json に書く。'
    today = datetime.date.today().isoformat()
    mv = rekey(photos, report, rej)
    if mv: print('区切りの位置が動いたので、キーを付け直した：', mv)
    if o.rekey_only:
        save(photos, pp); save(report, rp); return
    # 外された写真を消す
    for k, files in rej.items():
        if k in photos['items'] and photos['items'][k]['commonsFile'] in files:
            f = os.path.join(ROOT, photos['items'][k]['file'])
            if os.path.exists(f): os.remove(f)
            del photos['items'][k]; report['items'].pop(k, None)
    n = got = 0
    for k, no, s, what in segments():
        if not o.a <= no <= o.b: continue
        pq = s.get('photoQuery')
        if pq is None: report['items'][k] = {'what': what, 'none': '写す物がない区切り'}; photos['items'].pop(k, None); continue
        if k in photos['items'] and not o.refresh: continue
        if k in report['items'] and not (o.retry_none or o.refresh) and 'none' in report['items'][k]: continue
        if (time.time() - t0) / 60 > o.minutes: print('時間切れで止めます'); break
        n += 1
        try: cs = candidates(pq)
        except Exception as e:
            print(k, 'API の失敗', e); continue
        rejected = set(rej.get(k, []))
        ok = [c for c in cs if usable(c, rejected)]
        ranked = sorted(((score(c, pq), c) for c in ok), key=lambda x: -x[0])
        ranked = [(sc, c) for sc, c in ranked if sc > 0]
        if not ranked:
            why = 'Public domain / CC0 の候補がない' if not ok else '手がかりの語に合う候補がない'
            report['items'][k] = {'what': what, 'none': why, 'seen': len(cs), 'pdcc0': len(ok), 'date': today}
            photos['items'].pop(k, None); print(k, what, '→ なし', why); continue
        sc, c = ranked[0]
        import hashlib
        dest = f'photos/{k}-{hashlib.sha1(c["title"].encode()).hexdigest()[:8]}.jpg'
        try: w, h = download(c['thumb'], os.path.join(ROOT, dest))
        except Exception as e:
            report['items'][k] = {'what': what, 'none': f'画像の取り込みに失敗：{e}', 'date': today}; continue
        photos['items'][k] = {'file': dest, 'w': w, 'h': h, 'title': what, 'author': c['author'][:120], 'license': c['license'],
                              'page': c['page'], 'commonsFile': c['title'], 'kind': s['kind'], 'score': round(sc, 1), 'checked': today}
        report['items'].pop(k, None); got += 1
        print(k, what, '→', c['title'], c['license'])
        time.sleep(0.3)
        if n % 20 == 0: save(photos, pp); save(report, rp)
    photos['items'] = dict(sorted(photos['items'].items(), key=lambda kv: [int(x) for x in kv[0].split('-')]))
    report['items'] = dict(sorted(report['items'].items(), key=lambda kv: [int(x) for x in kv[0].split('-')]))
    save(photos, pp); save(report, rp)
    print(f'探した区切り {n}、取り込んだ写真 {got}、写真の合計 {len(photos["items"])}、なし {sum(1 for v in report["items"].values() if "none" in v)}')

if __name__ == '__main__':
    main()
