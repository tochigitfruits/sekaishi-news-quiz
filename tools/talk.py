"""キャスターの口の動きを、4枚の絵（基本・半開き・開き・まばたき）から中間のコマを計算して、なめらかに話す繰り返しの動画にする。
使い方：python3 tools/talk.py 基本 半開き 開き まばたき 出力の頭 顔の中心の横 顔の中心の縦 [切り出し ...]
  切り出し：close（寄り：顔を中心に横560×縦315）・wide（引き：絵の全体）・x,y,幅,高さ（数字で指定）。省略すると close と wide の2種類。
  切り出しごとに「出力の頭-切り出し名」.webp（動く）・.gif（動く）・-base.webp（口を閉じた基本の絵、同じ範囲）・-check.jpg を出す。
  wide は横1280に縮めて出す（4枚の絵が横1344のため）。
必要な道具：opencv-python-headless、pillow、numpy（2026-12-22 はるさんの元の版をもとに、切り出しを変えられるようにした）"""
import sys, cv2, numpy as np, random
from PIL import Image
base_p, half_p, open_p, blink_p, out_prefix, cx, cy = sys.argv[1:8]
CROPS = sys.argv[8:] or ['close', 'wide']
cx, cy = int(cx), int(cy)
F = [cv2.imread(p).astype(np.float32) for p in (base_p, half_p, open_p, blink_p)]
base, half, opn, blink = F
H, W = base.shape[:2]
def feather(mask, k=9, blur=15):
    m = cv2.dilate(mask.astype(np.uint8), np.ones((k, k), np.uint8))
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), blur / 3)[..., None]
def diffmask(a, b, box, th=14):
    d = np.abs(a - b).max(axis=2)
    m = np.zeros((H, W), bool)
    x0, y0, x1, y1 = box
    m[y0:y1, x0:x1] = d[y0:y1, x0:x1] > th
    return m
face = (cx - 110, cy - 130, cx + 110, cy + 120)
lower = (cx - 80, cy + 15, cx + 80, cy + 110)   # 口のあたり
upper = (cx - 100, cy - 60, cx + 100, cy + 10)  # 目のあたり
mm = diffmask(base, half, lower) | diffmask(base, opn, lower)
em = diffmask(base, blink, upper)
am, ae = np.clip(feather(mm, 13, 18) * 1.6, 0, 1), np.clip(feather(em, 9, 12) * 1.6, 0, 1)
ys, xs = np.where(mm); print('口の範囲', xs.min(), xs.max(), ys.min(), ys.max(), ' 目の範囲', *[v for v in (np.where(em)[1].min(), np.where(em)[1].max(), np.where(em)[0].min(), np.where(em)[0].max())])
def flow(a, b):
    ga, gb = [cv2.cvtColor(x.astype(np.uint8), cv2.COLOR_BGR2GRAY) for x in (a, b)]
    return cv2.calcOpticalFlowFarneback(ga, gb, None, 0.5, 3, 21, 5, 7, 1.5, 0)
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
def morph(a, b, fab, fba, t):
    t = np.float32(t)
    wa = cv2.remap(a, (gx - fab[..., 0] * t).astype(np.float32), (gy - fab[..., 1] * t).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    wb = cv2.remap(b, (gx - fba[..., 0] * (1 - t)).astype(np.float32), (gy - fba[..., 1] * (1 - t)).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return wa * (1 - t) + wb * t
f01, f10, f12, f21 = flow(base, half), flow(half, base), flow(half, opn), flow(opn, half)
fbe, feb = flow(base, blink), flow(blink, base)
def mouth(o):
    o = float(np.clip(o, 0, 1))
    return morph(base, half, f01, f10, o * 2) if o <= .5 else morph(half, opn, f12, f21, (o - .5) * 2)
# 話し方のリズム（20コマ/秒、6秒で一巡）
FPS, N = 20, 120
random.seed(7); env = np.zeros(N); t = 4
while t < N - 8:
    for _ in range(random.randint(4, 9)):            # ひと息の中の音の数
        L = random.randint(3, 5); amp = random.uniform(.45, 1.0)
        for k in range(L):
            if t + k < N - 6: env[t + k] = max(env[t + k], amp * np.sin(np.pi * (k + .5) / L))
        t += L - random.randint(0, 1)
    t += random.randint(5, 9)                         # 息つぎ
env = cv2.GaussianBlur(env.reshape(1, -1).astype(np.float32), (0, 0), 0.7).ravel()
bl = np.zeros(N)
for s in (26, 88):
    bl[s:s + 5] = [.5, 1, 1, .6, .2]
# 全体のコマを先に作り、切り出しごとに書き出す
full = []
for i in range(N):
    fr = base * (1 - am) + mouth(env[i]) * am
    if bl[i] > 0:
        e = morph(base, blink, fbe, feb, bl[i]); fr = fr * (1 - ae) + e * ae
    full.append(np.clip(fr, 0, 255).astype(np.uint8))

def crop_box(spec):
    if spec == 'close':
        cw, ch = 560, 315
        x0 = int(np.clip(cx - cw // 2, 0, W - cw)); y0 = int(np.clip(cy - int(ch * .42), 0, H - ch))
        return 'close', x0, y0, cw, ch, None
    if spec == 'wide':
        return 'wide', 0, 0, W, H, (1280, 720)
    x0, y0, cw, ch = [int(v) for v in spec.split(',')]
    return f'{x0}-{y0}-{cw}-{ch}', x0, y0, cw, ch, None

def write(name, x0, y0, cw, ch, size):
    pre = f'{out_prefix}-{name}'
    frames = [f[y0:y0 + ch, x0:x0 + cw] for f in full]
    if size: frames = [cv2.resize(f, size, interpolation=cv2.INTER_AREA) for f in frames]
    h_, w_ = frames[0].shape[:2]
    # 確認用の並べた絵（口のあたり）
    mx0, mx1 = int(w_ * .5 - min(w_, 560) * .2), int(w_ * .5 + min(w_, 560) * .2)
    if name == 'wide':
        sx = w_ / W; mcx = int(cx * sx); mcy = int(cy * sx); mx0, mx1 = mcx - 90, mcx + 90; my0, my1 = mcy - 60, mcy + 110
    else:
        my0, my1 = int(h_ * .25), int(h_ * .75)
    strip = np.hstack([frames[i][my0:my1, mx0:mx1] for i in np.argsort(env)[::N // 6][:6]])
    cv2.imwrite(pre + '-check.jpg', strip)
    pil = [Image.fromarray(cv2.cvtColor(f, cv2.COLOR_BGR2RGB)) for f in frames]
    # 口を閉じた基本の絵（同じ範囲）
    b0 = base[y0:y0 + ch, x0:x0 + cw].astype(np.uint8)
    if size: b0 = cv2.resize(b0, size, interpolation=cv2.INTER_AREA)
    Image.fromarray(cv2.cvtColor(b0, cv2.COLOR_BGR2RGB)).save(pre + '-base.webp', quality=82)
    pil[0].save(pre + '.webp', save_all=True, append_images=pil[1:], duration=1000 // FPS, loop=0, quality=82, method=4)
    # GIF：全コマ共通の色の表を使い、動かない部分がちらつかないようにする
    big = Image.new('RGB', (w_ * 2, h_)); big.paste(pil[0], (0, 0))
    for k, i in enumerate((int(np.argmax(env)), int(np.argmax(bl)))):
        big.paste(pil[i].crop((w_ // 4, 0, w_ * 3 // 4, h_)), (w_ + k * w_ // 2, 0))
    pal = big.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q0 = pil[0].quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG)
    a0 = np.array(q0); bb = np.array(pil[0]).astype(np.int16); out = [q0]
    for p in pil[1:]:
        diff = np.abs(np.array(p).astype(np.int16) - bb).max(axis=2) > 3
        a = a0.copy()
        if diff.any():
            yy, xx = np.where(diff); r0, r1, c0, c1 = max(yy.min() - 2, 0), yy.max() + 3, max(xx.min() - 2, 0), xx.max() + 3
            a[r0:r1, c0:c1] = np.array(p.crop((c0, r0, c1, r1)).quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG))
        im = Image.fromarray(a, 'P'); im.putpalette(pal.getpalette()); out.append(im)
    out[0].save(pre + '.gif', save_all=True, append_images=out[1:], duration=1000 // FPS, loop=0, optimize=False, disposal=1)
    print('できたコマ', N, name, '切り出し', x0, y0, cw, ch, '出力', w_, h_)

for spec in CROPS:
    name, x0, y0, cw, ch, size = crop_box(spec)
    write(name, x0, y0, cw, ch, size)
