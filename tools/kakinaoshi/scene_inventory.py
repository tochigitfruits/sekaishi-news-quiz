# 場面の絵（SVG）がどの回で、絵が来る予定があるか無いかを数える
import json, glob, os, collections, sys
R = '/home/user/snq'
PH = json.load(open(f'{R}/data/photos.json'))['items']
IMG = json.load(open(f'{R}/data/images.json'))['items']
try: IMG.update(json.load(open(f'{R}/data/images-special.json')).get('items', {}))
except Exception: pass
SCN = json.load(open(f'{R}/data/scenes.json'))['items']
eps = {}
for f in glob.glob(f'{R}/data/episodes/*.json'):
    d = json.load(open(f)); es = d.get('episodes', d) if isinstance(d, dict) else d
    for e in (es.values() if isinstance(es, dict) else es):
        if isinstance(e, dict) and 'no' in e and e.get('segments'): eps[e['no']] = e
shown = collections.Counter(); later = collections.Counter(); eplist = collections.defaultdict(set)
for k, sid in SCN.items():
    no, si = map(int, k.split('-'))
    if k in PH and PH[k].get('file') and os.path.exists(f"{R}/{PH[k]['file']}"): continue
    e = eps.get(no); s = e['segments'][si] if e and si < len(e.get('segments', [])) else {}
    img = s.get('image'); reg = IMG.get(img) if img else None
    if reg and reg.get('file') and os.path.exists(f"{R}/{reg['file']}"): continue
    if reg and reg.get('file'): later[sid] += 1
    else: shown[sid] += 1
    eplist[sid].add(no)
out = {sid: {'now_permanent': shown[sid], 'until_picture': later[sid], 'episodes': len(eplist[sid])} for sid in set(shown) | set(later)}
json.dump(out, sys.stdout, ensure_ascii=False)
