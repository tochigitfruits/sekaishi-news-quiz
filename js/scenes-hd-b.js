// 描き込みを増やした場面（同じIDの場面を上書きする）。部品は js/scenes-kit.js。
// HD[id] = { name, o, draw }（o は frame のオプション、draw(u) は本体のSVG文字列を返す）
// 担当：mosque / cathedral / china-gate / wall-stone / greek-temple / pyramid / western-town
import * as K from './scenes-kit.js';
const { R, P, C, E, L, G, rep, op, q, rnd } = K;
export const HD = {};

/* ---------- この場面群で使う小さな道具 ---------- */
const st = s => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('');
const lgu = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" gradientUnits="userSpaceOnUse">${st(s)}</linearGradient>`;
const lgb = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(s)}</linearGradient>`;
const rgu = (id, cx, cy, r, s, a = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}" gradientUnits="userSpaceOnUse"${a}>${st(s)}</radialGradient>`;
const rgb = (id, cx, cy, r, s, a = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${a}>${st(s)}</radialGradient>`;
const pat = (id, w, h, inner, a = '') => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${a}>${inner}</pattern>`;
const url = id => `url(#${id})`;
const f4 = v => Math.round(v * 10000) / 10000;
const pp = a => a.map(p => `${q(p[0])} ${q(p[1])}`).join('L');
const pg = (a, f, x = '') => P('M' + pp(a) + 'Z', f, x);
const SL = (d, s, w, a = '') => L(d, s, w, ` stroke-linecap="round" stroke-linejoin="round"${a}`);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
// 透視の目（消失点 vx,vy、焦点 F、目の高さ eh）。X 左右、H 高さ、Z 奥行き（m）
const cam = (vx, vy, F, eh) => (X, H, Z) => [vx + X * F / Z, vy + (eh - H) * F / Z];
// 平らな面：局所座標（s 右向き、y 下向き＝上は負）を画面の3点 p0(0,0) p1(W,0) p2(0,-H) に合わせる
const plane = (p0, p1, p2, W, H, inner, a = '') => `<g transform="matrix(${f4((p1[0] - p0[0]) / W)} ${f4((p1[1] - p0[1]) / W)} ${f4((p0[0] - p2[0]) / H)} ${f4((p0[1] - p2[1]) / H)} ${q(p0[0])} ${q(p0[1])})"${a}>${inner}</g>`;
// とがったアーチの形（span 幅、spring 立ち上がりの高さ、rise 頂までの高さ）を局所座標の点列で返す
const archPts = (x0, w, yb, ys, rise, n = 7, c = 0.55) => {
  const out = [[x0, yb], [x0, ys]], k = Math.sqrt(1 + 2 * c);
  for (let i = 1; i <= n; i++) { const s = 1 - i / n; out.push([x0 + w / 2 - s * w / 2, ys - rise * Math.sqrt((1 + c) ** 2 - (s + c) ** 2) / k]); }
  for (let i = n - 1; i >= 0; i--) { const s = 1 - i / n; out.push([x0 + w / 2 + s * w / 2, ys - rise * Math.sqrt((1 + c) ** 2 - (s + c) ** 2) / k]); }
  out.push([x0 + w, yb]);
  return out;
};
const arch = (x0, w, yb, ys, rise, f, a = '', n, c) => pg(archPts(x0, w, yb, ys, rise, n, c), f, a);
const roundArch = (x0, w, yb, ys, f, a = '') => P(`M${q(x0)} ${q(yb)}V${q(ys)}A${q(w / 2)} ${q(w / 2)} 0 0 1 ${q(x0 + w)} ${q(ys)}V${q(yb)}Z`, f, a);
// 円をいくつも1本のパスにまとめる（葉の茂み）。半径を3段にまとめ、丸い線端で描く
const dots = (list) => list.map(([x, y, r]) => `M${q(x - r)} ${q(y)}a${q(r)} ${q(r)} 0 1 0 ${q(2 * r)} 0a${q(r)} ${q(r)} 0 1 0 ${q(-2 * r)} 0`).join('');
const blobPts = (cx, cy, rx, ry, n, r0, r1, seed, dx = 0, dy = 0) => Array.from({ length: Math.round(n) }, (_, i) => {
  const a = rnd(seed + i * 3.1) * Math.PI * 2, d = Math.sqrt(rnd(seed + i * 7.7));
  return [cx + Math.cos(a) * d * rx + dx, cy + Math.sin(a) * d * ry + dy, r0 + (r1 - r0) * rnd(seed + i * 1.9)];
});
const spots = (list, f, a = '') => {
  if (!list.length) return '';
  const rs = list.map(p => p[2]), lo = Math.min(...rs), hi = Math.max(...rs), k = hi - lo < 0.5 || list.length < 14 ? 1 : 3, b = [[], [], []];
  list.forEach(p => b[Math.min(k - 1, Math.floor((p[2] - lo) / (hi - lo + 1e-6) * k))].push(p));
  return b.map((g, i) => g.length ? `<path d="${g.map(p => `M${q(p[0])} ${q(p[1])}h0`).join('')}" stroke="${f}" stroke-width="${q(2 * (lo + (hi - lo) * (i + 0.6) / k))}" stroke-linecap="round" fill="none"${a}/>` : '').join('');
};
const blob = (cx, cy, rx, ry, n, r0, r1, seed, f, a = '') => spots(blobPts(cx, cy, rx, ry, n, r0, r1, seed), f, a);

/* 小さな人影（顔なし）。h は高さ(px)、k は姿 */
const FIG = [
  'M-4.6 -30Q0 -32.5 4.6 -30L6 -19L7.4 -0.8Q0 0.8 -7.4 -0.8L-6 -19Z', // 長い衣
  'M-4.6 -30Q0 -32.5 4.6 -30L6.2 -14L3.9 -13.6L6.3 0H3.6L0.4 -10.5L-2.8 0H-5.6L-3.9 -13.6L-6.2 -14Z', // 歩く
  'M-4 -36.5Q0 -42.6 4 -36.5L5.2 -30L6.6 -19L8.8 -0.8Q0 1 -8.8 -0.8L-6.6 -19L-5.2 -30Z', // 頭を覆う衣
  'M-4.8 -30.5Q0 -32.8 4.8 -30.5L6 -13H3.2L3.6 0H1.2L0.3 -12L-0.6 0H-3L-3.2 -13H-6Z', // 上着とズボン
  'M-4.2 -30.5Q0 -32.4 4.2 -30.5L4.6 -21L9 -0.6Q0 1 -9 -0.6L-4.6 -21Z', // 長いスカート
];
const fig = (x, y, h, f, k = 0, sh = null, lit = null, ls = 1) => {
  const s = h / 40;
  const extra = k === 3 ? R(-3.4, -46, 6.8, 7, f) + R(-5.4, -39.6, 10.8, 1.8, f) : k === 4 ? E(0, -39.8, 7, 1.8, f) + E(0, -41.6, 3.6, 2.6, f) : k === 5 ? E(0, -41.4, 5, 2.2, f) : k === 6 ? R(6.6, -40, 1.4, 40, f) : '';
  const body = FIG[k === 5 || k === 6 ? 0 : k] , head = k === 2 ? '' : C(0, -35.4, 4.2, f);
  const one = (c, dx) => `<g transform="translate(${q(x + dx)} ${q(y)}) scale(${f4(s)})" fill="${c}">` + P(body, c) + head.replace(`fill="${f}"`, `fill="${c}"`) + extra.split(`fill="${f}"`).join(`fill="${c}"`) + '</g>';
  const shadow = sh ? pg([[x - 3 * s, y], [x + sh[0] * h - 2 * s, y + sh[1] * h], [x + sh[0] * h + 2 * s, y + sh[1] * h], [x + 3 * s, y]], '#2a2230', op(0.28)) : '';
  return shadow + (lit ? one(lit, 0) + one(f, -ls * Math.max(0.7, 1.1 * s)) : one(f, 0));
};
// 人の群れ：[x, y, k] の並び。h は基準の高さ、cols は服の色
const crowd = (list, h, cols, sh = null, lit = null, ls = 1) => list.map(([x, y, k = 0, hs = 1], i) => fig(x, y, h * hs * (0.9 + 0.2 * rnd(i * 3 + x)), cols[i % cols.length], k, sh, lit, ls)).join('');
// 鳥（遠くの群れ）
const birds = (list, c = '#3c3a40') => P(list.map(([x, y, s]) => `M${q(x - 9 * s)} ${q(y - 2 * s)}Q${q(x - 4 * s)} ${q(y - 6 * s)} ${q(x)} ${q(y)}Q${q(x + 4 * s)} ${q(y - 6 * s)} ${q(x + 9 * s)} ${q(y - 2 * s)}Q${q(x + 4 * s)} ${q(y - 3 * s)} ${q(x)} ${q(y + 1.4 * s)}Q${q(x - 4 * s)} ${q(y - 3 * s)} ${q(x - 9 * s)} ${q(y - 2 * s)}Z`).join(''), c);

/* ナツメヤシ：根もと x,y、高さ h(px)、lean 傾き、sun 光の来る側（1=右, -1=左） */
const qi = v => Math.round(v);
function palm2(x, y, h, lean = 0.08, o = {}) {
  const sun = o.sun ?? 1, fd = o.fd || '#3c4f33', fl = o.fl || '#77885a', tr = o.tr || '#7a6450', tk = o.tk || '#3e3128';
  const tx = x + lean * h, ty = y - h, cx = x + lean * h * 0.15 + (o.bend || 0) * h, cy = y - h * 0.55;
  const wb = Math.max(2, h * 0.034), wt = Math.max(1.5, h * 0.022);
  const Bz = t => [(1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * tx, (1 - t) ** 2 * y + 2 * (1 - t) * t * cy + t * t * ty];
  const trunk = P(`M${q(x - wb)} ${y}Q${q(cx - (wb + wt) / 2)} ${q(cy)} ${q(tx - wt)} ${q(ty)}L${q(tx + wt)} ${q(ty)}Q${q(cx + (wb + wt) / 2)} ${q(cy)} ${q(x + wb)} ${y}Z`, tr) +
    P(`M${q(x - wb * sun)} ${y}Q${q(cx - (wb + wt) / 2 * sun)} ${q(cy)} ${q(tx - wt * sun)} ${q(ty)}L${q(tx)} ${q(ty)}Q${q(cx)} ${q(cy)} ${q(x)} ${y}Z`, tk, op(0.55));
  let rings = '';
  const nr = Math.min(26, Math.round(h / 14));
  for (let i = 1; i < nr; i++) { const t = i / nr, [bx, by] = Bz(t), w = wb + (wt - wb) * t; rings += `M${q(bx - w)} ${q(by)}q${q(w)} ${q(w * 0.5)} ${q(2 * w)} ${q(-w * 0.15)}`; }
  const big = h > 220, N = big ? 13 : h > 170 ? 8 : h > 110 ? 4 : 3;
  const angs = o.angs || (big ? [-168, -150, -128, -106, -84, -62, -40, -18, 6, 28, 150, 172, 52, 126, -2, 90] : h > 170 ? [-160, -125, -90, -55, -20, 15, 165, 50, 130, -2] : [-160, -115, -65, -20, 20, 160, 90, -90]);
  let dark = '', light = '';
  angs.forEach((a0, i) => {
    const a = (a0 + 8 * (rnd(x + i) - 0.5)) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
    const lf = h * 0.44 * (0.78 + 0.35 * rnd(x * 0.3 + i)) * (sa > 0.5 ? 0.8 : 1);
    const ex = tx + lf * ca * 0.92, ey = ty + lf * sa * 0.8 + lf * 0.62 * Math.sqrt(Math.abs(ca)) + (sa > 0 ? lf * 0.2 : 0);
    const kx = tx + lf * 0.6 * ca, ky = ty + lf * 0.6 * sa - lf * 0.2;
    const up = [], dn = [];
    for (let j = 0; j <= N; j++) {
      const t = 0.08 + 0.92 * j / N, bx = (1 - t) ** 2 * tx + 2 * (1 - t) * t * kx + t * t * ex, by = (1 - t) ** 2 * ty + 2 * (1 - t) * t * ky + t * t * ey;
      let gx = 2 * (1 - t) * (kx - tx) + 2 * t * (ex - kx), gy = 2 * (1 - t) * (ky - ty) + 2 * t * (ey - ky); const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
      const nx = gy, ny = -gx, l = lf * 0.17 * Math.sin(Math.PI * (0.1 + 0.85 * t)) * (0.8 + 0.4 * rnd(i * 7 + j));
      const s1 = ny < 0 ? 1 : -1; // 上側
      up.push([bx + nx * s1 * l * 0.05, by + ny * s1 * l * 0.05], [bx + l * (0.45 * gx + 0.5 * s1 * nx), by + l * (0.45 * gy + 0.5 * s1 * ny) + l * 0.45]);
      dn.push([bx + l * (0.3 * gx - 0.6 * s1 * nx), by + l * (0.3 * gy - 0.6 * s1 * ny) + l * 0.8], [bx - nx * s1 * l * 0.04, by - ny * s1 * l * 0.04]);
    }
    const ptsF = [[tx, ty], ...up, [ex, ey], ...dn.reverse()];
    let d = `M${qi(tx)} ${qi(ty)}l`, px = qi(tx), py = qi(ty); for (const p of ptsF.slice(1)) { const X = qi(p[0]), Y = qi(p[1]); d += `${X - px} ${Y - py} `; px = X; py = Y; } d += 'Z';
    if ((ca * sun > -0.25 && sa < 0.35) || sa < -0.7) light += d; else dark += d;
  });
  const dates = h > 120 ? spots(Array.from({ length: 14 }, (_, i) => [tx + (i % 2 ? 1 : -1) * h * (0.012 + 0.018 * rnd(i + x)), ty + h * (0.03 + 0.05 * rnd(i * 3 + x)), h * 0.006]), '#7a4a24') : '';
  return (o.shadow ? E(x - sun * h * 0.25, y + 3, h * 0.3, h * 0.03, '#2a2230', op(0.18)) : '') + trunk + L(rings, tk, Math.max(0.6, h * 0.004), op(0.55)) +
    P(dark, fd) + dates + P(light, fl) + C(tx, ty, wt * 0.9, tk);
}

/* 広葉樹（オリーブ・カシなど）：根もと x,y、高さ h。葉の塊ごとに陰と日なたを付ける */
function tree2(x, y, h, o = {}) {
  const sun = o.sun ?? 1, d = o.d || '#3f5434', m = o.m || '#5d7448', l = o.l || '#8fa26a', t = o.t || '#4a3b2e';
  const cx = x, cy = y - h * 0.62, rx = h * (o.w || 0.46), ry = h * 0.34, sd = o.seed || x;
  const nc = h < 70 ? 5 : h < 160 ? 10 : 22, R0 = rx * (nc > 10 ? 0.3 : 0.38), per = h < 70 ? 3 : h < 160 ? 5 : 9;
  const D = [], M = [], Lt = [];
  for (let i = 0; i < nc; i++) {
    const a = rnd(sd + i * 3.1) * Math.PI * 2, rr = Math.sqrt(0.25 + 0.75 * rnd(sd + i * 7.7));
    const kx = cx + Math.cos(a) * rr * (rx - R0 * 0.7), ky = cy + Math.sin(a) * rr * (ry - R0 * 0.5), R1 = R0 * (0.75 + 0.5 * rnd(sd + i));
    for (let j = 0; j < per; j++) {
      const b = rnd(sd + i * 11 + j) * Math.PI * 2, e = Math.sqrt(rnd(sd + i * 13 + j * 5));
      D.push([kx + Math.cos(b) * e * R1 * 0.7 - sun * R1 * 0.12, ky + Math.sin(b) * e * R1 * 0.6 + R1 * 0.15, R1 * (0.35 + 0.25 * rnd(i + j * 3 + sd))]);
      if (j < per * 0.75) M.push([kx + Math.cos(b) * e * R1 * 0.5 + sun * R1 * 0.05, ky + Math.sin(b) * e * R1 * 0.4 - R1 * 0.12, R1 * (0.26 + 0.2 * rnd(i * 5 + j + sd))]);
      if (j < per * 0.45) Lt.push([kx + Math.cos(b) * e * R1 * 0.35 + sun * R1 * 0.22, ky + Math.sin(b) * e * R1 * 0.25 - R1 * 0.32, R1 * (0.12 + 0.12 * rnd(i * 7 + j + sd))]);
    }
  }
  const trunk = P(`M${q(x - h * 0.04)} ${y}Q${q(x - h * 0.02)} ${q(y - h * 0.3)} ${q(x - h * 0.12)} ${q(y - h * 0.55)}L${q(x - h * 0.09)} ${q(y - h * 0.57)}Q${q(x)} ${q(y - h * 0.42)} ${q(x + h * 0.02)} ${q(y - h * 0.6)}L${q(x + h * 0.045)} ${q(y - h * 0.58)}Q${q(x + h * 0.03)} ${q(y - h * 0.35)} ${q(x + h * 0.05)} ${y}Z`, t);
  const base = blobPts(cx, cy + ry * 0.05, rx * 0.72, ry * 0.7, nc, R0 * 0.8, R0 * 1.1, sd + 99);
  return (o.shadow !== false ? E(x - sun * h * 0.22, y + 2, rx * 0.9, h * 0.05, '#2a2a30', op(0.2)) : '') + trunk +
    spots(base, d) + spots(D, d) + spots(M, m) + spots(Lt, l, op(0.92));
}
/* イトスギ */
function cyp2(x, y, h, o = {}) {
  const sun = o.sun ?? 1, d = o.d || '#2f4430', l = o.l || '#5f7a4c', w = h * (o.w || 0.12);
  const body = `M${x} ${q(y - h)}C${q(x + w * 0.9)} ${q(y - h * 0.7)} ${q(x + w * 1.1)} ${q(y - h * 0.25)} ${q(x + w * 0.45)} ${y}H${q(x - w * 0.45)}C${q(x - w * 1.1)} ${q(y - h * 0.25)} ${q(x - w * 0.9)} ${q(y - h * 0.7)} ${x} ${q(y - h)}Z`;
  const hl = `M${x} ${q(y - h)}C${q(x + sun * w * 0.9)} ${q(y - h * 0.7)} ${q(x + sun * w * 1.1)} ${q(y - h * 0.25)} ${q(x + sun * w * 0.45)} ${y}H${q(x + sun * w * 0.15)}C${q(x + sun * w * 0.5)} ${q(y - h * 0.3)} ${q(x + sun * w * 0.4)} ${q(y - h * 0.7)} ${x} ${q(y - h)}Z`;
  return (o.shadow !== false ? pg([[x - w * 0.4, y], [x - sun * h * 0.35, y + h * 0.04], [x + w * 0.4, y]], '#2a2a30', op(0.2)) : '') + P(body, d) + P(hl, l, op(0.75)) +
    L(rep(Math.min(24, Math.round(h / 12)), i => { const t = 0.08 + 0.86 * i / Math.min(24, Math.round(h / 12)), yy = y - h * (1 - t), ww = w * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.8; return `M${q(x - ww * 0.6)} ${q(yy + 4)}q${q(ww * 0.6)} ${q(-h * 0.03)} ${q(ww * 1.3)} ${q(-h * 0.01)}`; }), d, Math.max(1, w * 0.06), op(0.5));
}

/* 水に映る像：揺らぎのフィルター（1つ）と、下ほど薄くなるマスク */
const waterDefs = (u, y0, y1, k = 1) => `<filter id="${u}wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.08" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="${14 * k}" xChannelSelector="R" yChannelSelector="G"/></filter>` +
  lgu(`${u}rf`, 0, y0, 0, y1, [[0, '#fff', 0.9], [1, '#fff', 0.15]]) +
  pat(`${u}rr`, 380, 13, R(0, 9, 230, 1.8, '#000') + R(260, 3, 80, 1.4, '#000') + R(100, 5, 50, 1.2, '#000')) +
  `<mask id="${u}rm" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">${R(0, y0, 1600, y1 - y0, url(u + 'rf'))}${R(0, y0, 1600, y1 - y0, url(u + 'rr'))}</mask>`;
const mirror = (u, y, href, o = 0.5, clip = '') => `<g mask="url(#${u}rm)" opacity="${o}"${clip}><g filter="url(#${u}wob)"><use href="#${href}" transform="translate(0 ${q(2 * y)}) scale(1 -1)"/></g></g>`;

/* 面の手ざわり（ざらつき）のフィルター。地面や岩にかぶせる */
const noiseDef = (u, id, bf, a, c = [0.25, 0.2, 0.12]) => `<filter id="${u}${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="3" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 ${c[0]}  0 0 0 0 ${c[1]}  0 0 0 0 ${c[2]}  0 0 0 ${a} ${-a * 0.25}"/></filter>`;

/* ---------- ピラミッド（-2600〜541）昼。化粧石の残る滑らかな面、ナイル河畔 ---------- */
// 四角錐：頂 a、左の角 l、手前の角 f、右の角 r。左面は陰、右面は日なた
function pyr(u, k, a, l, f, r, lit, shd, haze, lines = 50) {
  const faceL = [a, l, f], faceR = [a, f, r];
  const courses = (A, B, Cc) => { let d = ''; for (let i = 1; i < lines; i++) { const t = (i / lines) ** 0.92, p = mix(A, B, t), s = mix(A, Cc, t); d += `M${q(p[0])} ${q(p[1])}L${q(s[0])} ${q(s[1])}`; } return d; };
  return `<clipPath id="${u}pc${k}">${pg([a, l, f, r], '#000')}</clipPath>` +
    pg(faceL, shd) + pg(faceR, lit) +
    `<g clip-path="url(#${u}pc${k})">` +
    L(courses(a, l, f), '#5e4a3e', 1, op(0.13)) + L(courses(a, f, r), '#8a6a44', 1, op(0.1)) +
    // 面のむら（風化）
    rep(7, i => { const p = mix(mix(a, f, 0.3 + 0.6 * rnd(k * 9 + i)), i % 2 ? l : r, 0.15 + 0.5 * rnd(k * 5 + i)); return E(p[0], p[1], 30 + 50 * rnd(i + k), 8 + 10 * rnd(i * 2 + k), i % 3 ? '#7a5e44' : '#fff4dc', op(0.06)); }) +
    // 根もとの砂ぼこり
    pg([mix(l, a, 0.12), l, f, r, mix(r, a, 0.12)], url(u + 'dust')) + '</g>' +
    SL(`M${q(a[0])} ${q(a[1])}L${q(f[0])} ${q(f[1])}`, '#fff6e0', 2, op(0.65)) +
    SL(`M${q(a[0])} ${q(a[1])}L${q(r[0])} ${q(r[1])}`, '#fff6e0', 1.2, op(0.4)) +
    (haze ? pg([a, l, f, r], haze[0], op(haze[1])) : '');
}
// 古代の川船（四角い帆、両端の反った船体）：x,y は船の中央の水面
const felucca = (x, y, s, u) => G(x, y, s,
  L('M0 -8V-250', '#3b2c22', 4) + L('M-8 -8L-2 -250M8 -8L2 -250', '#3b2c22', 1.4, op(0.6)) +
  P('M-92 -238Q0 -252 92 -238Q100 -150 84 -64Q0 -52 -84 -64Q-100 -150 -92 -238Z', url(u + 'sail')) +
  P('M-92 -238Q0 -252 92 -238L88 -200Q0 -212 -90 -200Z', '#8a7a6a', op(0.15)) + L('M-60 -242Q-66 -150 -56 -60M-30 -246Q-34 -150 -28 -56M30 -246Q34 -150 28 -56M60 -242Q66 -150 56 -60', '#8a7660', 1, op(0.25)) +
  SL('M-100 -238Q0 -254 100 -238', '#3b2c22', 4) + SL('M-90 -62Q0 -50 90 -62', '#3b2c22', 3.4) + SL('M92 -238Q100 -150 84 -64', '#fff8ea', 1.6, op(0.6)) + L('M-100 -238L-60 -8M100 -238L70 -8', '#3b2c22', 1, op(0.5)) +
  P('M-150 -46Q-130 -6 -80 0H90Q140 -6 156 -50Q150 -30 120 -22Q0 -16 -120 -22Q-144 -30 -150 -46Z', '#4a3326') + P('M-150 -46Q-144 -30 -120 -22Q0 -16 120 -22Q150 -30 156 -50L150 -38Q130 -18 0 -12Q-130 -18 -146 -36Z', '#c79a68', op(0.5)) +
  R(104, -70, 3, 50, '#3b2c22') + P('M100 -26L124 -40L128 -30Z', '#3b2c22') +
  fig(-60, -18, 30, '#3a2c26', 0) + fig(80, -20, 32, '#4a3a2e', 6) + fig(20, -18, 28, '#e8dcc6', 5));

HD['pyramid'] = {
  name: 'ピラミッド',
  o: {
    ground: 'desert', far: 'dunes', hz: 652, seed: 21,
    defs: u => lgu(`${u}pl`, 900, 165, 1000, 650, [[0, '#f8ecd0'], [0.45, '#efd6a4'], [1, '#d9b077']]) +
      lgu(`${u}ps`, 560, 165, 520, 650, [[0, '#a89283'], [0.55, '#957a68'], [1, '#ae8a68']]) +
      lgb(`${u}pbl`, 0, 0, 0, 1, [[0, '#f0e1c4'], [1, '#dcbf90']]) + lgb(`${u}pbs`, 0, 0, 0, 1, [[0, '#ab9686'], [1, '#a2846e']]) +
      lgb(`${u}dust`, 0, 0, 0, 1, [[0, '#e8cf9e', 0], [0.75, '#e8cf9e', 0.25], [1, '#e2c48e', 0.75]]) +
      lgu(`${u}pla`, 0, 640, 0, 716, [[0, '#e6cb98'], [1, '#d4af78']]) +
      lgu(`${u}grn`, 0, 718, 0, 784, [[0, '#7f8f5a'], [1, '#55693f']]) +
      lgu(`${u}riv`, 0, 782, 0, 900, [[0, '#c3d3cf'], [0.35, '#8fadae'], [1, '#4f7178']]) +
      lgb(`${u}sail`, 0, 0, 1, 0.3, [[0, '#a99c8c'], [0.55, '#e7ddca'], [1, '#fbf3e2']]) +
      waterDefs(u, 784, 900, 0.9),
  },
  draw: u => {
    const sh = [-0.55, 0.22];
    // 遠い小さなピラミッド群（かすむ）
    const farP = pyr(u, 1, [372, 468], [236, 636], [392, 646], [492, 634], url(u + 'pbl'), url(u + 'pbs'), ['#e4d9c8', 0.42], 26) +
      pyr(u, 2, [205, 548], [140, 636], [214, 642], [262, 634], url(u + 'pbl'), url(u + 'pbs'), ['#e4d9c8', 0.5], 14);
    // 2番目のピラミッド（右奥）
    const p2 = pg([[870, 636], [1196, 660], [1080, 700], [620, 668]], '#6a5468', op(0.12)) +
      pyr(u, 3, [1168, 312], [872, 636], [1214, 652], [1442, 630], url(u + 'pbl'), url(u + 'pbs'), ['#e9e0d0', 0.26], 44);
    // 石の墓（マスタバ）の列
    const mast = rep(4, j => rep(7 - j, i => {
      const x = 900 + i * 62 + j * 34 + 10 * rnd(i + j * 7), y = 664 + j * 9, w = 40 + 8 * rnd(i * 3 + j), h = 9 + 3 * rnd(i + j);
      return R(x, y - h, w, h, '#c9ae86') + R(x + w - 7, y - h, 7, h, '#ead4a8') + R(x, y - h - 2, w, 3, '#f2e2c0') + R(x - 2, y, w + 4, 2, '#8a6e5a', op(0.35));
    }));
    // 大ピラミッド
    const A = [726, 164], Lc = [318, 632], Fc = [802, 674], Rc = [1124, 638];
    const p1 = pg([Lc, Fc, [560, 708], [420, 690]], '#5d4a5e', op(0.2)) + pyr(u, 4, A, Lc, Fc, Rc, url(u + 'pl'), url(u + 'ps'), null, 70) +
      // 頂上の少し欠けた跡
      pg([[726, 164], [716, 176], [738, 178]], '#e9d3a8', op(0.7)) +
      // 根もとの砂だまり
      P('M318 632Q420 640 520 648Q640 664 802 674Q700 676 600 668Q460 652 318 640Z', '#e6cc98', op(0.85)) +
      P('M802 674Q960 652 1124 638Q1010 656 880 676Z', '#ecd6a6', op(0.8));
    // 王妃の小ピラミッド（手前）
    const queens = rep(3, i => { const x = 938 + i * 74, b = 690 + i * 2, hh = 58 - i * 6, w = 46 - i * 4; return pyr(u, 5 + i, [x, b - hh], [x - w, b - 6], [x + w * 0.2, b + 4], [x + w * 0.95, b - 5], url(u + 'pbl'), url(u + 'pbs'), null, 12); });
    // 参道と河岸の神殿
    const cause = P('M786 680L800 682L604 716L588 712Z', '#e4caa0') + P('M588 712L604 716L606 720L590 717Z', '#9c8064') +
      R(520, 700, 98, 20, '#cdb08a') + R(596, 700, 22, 20, '#e8d3ac') + R(520, 698, 98, 4, '#f0e0c0') + R(548, 708, 14, 12, '#4c3a30') + R(568, 708, 14, 12, '#4c3a30');
    // 台地の縁（崖）
    const edge = P('M-20 712Q120 704 260 710Q400 716 520 720Q640 722 800 716Q980 708 1140 712Q1300 716 1620 708V736H-20Z', '#b48d5e') +
      P('M-20 712Q120 704 260 710Q400 716 520 720Q640 722 800 716Q980 708 1140 712Q1300 716 1620 708V716Q1300 722 1140 718Q980 714 800 722Q640 728 520 726Q400 722 260 716Q120 710 -20 718Z', '#e8cf9c', op(0.8)) +
      rep(30, i => { const x = i * 55 + 20 * rnd(i); return P(`M${q(x)} ${q(716 + 4 * rnd(i))}l${q(10 + 8 * rnd(i + 2))} 0l-4 ${q(10 + 6 * rnd(i + 3))}l-12 0Z`, '#8a6a4a', op(0.5)); });
    // 砂のうね（台地）
    const ripples = L(rep(28, i => { const x = 40 + rnd(i * 3) * 1500, y = 680 + rnd(i * 5) * 28, w = 30 + 60 * rnd(i); return `M${q(x)} ${q(y)}q${q(w / 2)} -3 ${q(w)} 0`; }), '#b58f60', 1.2, op(0.35));
    // ラクダの隊列（台地の上）
    const caravan = rep(4, i => K.horse(1190 + i * 46, 704 - i, 0.17, '#5a4a40', true) + P(`M${1190 + i * 46 + 2} ${688 - i}l-1 -9l2 0l1 8Z`, '#5a4a40') + R(1190 + i * 46 + 6, 689 - i, 10, 5, '#b89a6a') + pg([[1196 + i * 46, 704 - i], [1170 + i * 46, 710 - i], [1186 + i * 46, 710 - i], [1214 + i * 46, 704 - i]], '#5d4a5e', op(0.2))) + crowd([[1176, 706, 6], [1390, 703, 0], [1404, 704, 5]], 18, ['#3e322a', '#e8dcc6', '#5a4636'], [-0.55, 0.22], '#f6ead4');
    // 緑の帯（畑とヤシの林、日干しれんがの家）
    const wisp = (x, y) => rep(8, i => C(x + 10 * i + 6 * Math.sin(i), y - 16 * i, 4 + 2.6 * i, '#e6e0d4', op(0.32 - 0.035 * i)));
    const green = R(-20, 726, 1640, 58, url(u + 'grn')) +
      blob(800, 724, 860, 14, 70, 10, 22, 7, '#56683f') + blob(800, 718, 860, 10, 50, 6, 14, 17, '#768a55', op(0.8)) +
      rep(9, i => P(`M${-40 + i * 190} 784L${q(40 + i * 180)} 736H${q(140 + i * 180)}L${q(130 + i * 192)} 784Z`, i % 3 ? '#8a9a5e' : '#a3a96c', op(0.4))) +
      L(rep(5, i => `M-20 ${744 + i * 9}H1620`), '#4a5e36', 1, op(0.25)) +
      rep(8, i => { const x = 160 + i * 150 + 40 * rnd(i), y = 752 + 10 * rnd(i + 2), w = 34 + 22 * rnd(i + 4), h = 18 + 10 * rnd(i); return R(x, y - h, w, h, '#b8946a') + R(x + w * 0.65, y - h, w * 0.35, h, '#e2c596') + R(x - 2, y - h - 3, w + 4, 4, '#9c7c58') + R(x + w * 0.25, y - h * 0.6, 5, h * 0.6, '#4a3a2c') + R(x + w * 0.72, y - h * 0.7, 3, 4, '#4a3a2c') + (i % 3 === 1 ? R(x + 4, y - h - 14, 10, 12, '#c9a87c') + R(x + 4, y - h - 16, 10, 3, '#8f7050') : ''); }) +
      wisp(752, 738) +
      `<g id="${u}grove">` + rep(10, i => tree2(40 + i * 160 + 50 * rnd(i + 2), 784, 48 + 24 * rnd(i), { d: '#36482e', m: '#4c6239', l: '#728752', w: 0.6, shadow: false })) +
      rep(15, i => { const x = -10 + i * 110 + 40 * rnd(i), y = 764 + 18 * rnd(i + 3), h = 86 + 70 * rnd(i * 2); return palm2(x, y, h, (rnd(i + 9) - 0.5) * 0.3, { fd: '#384c30', fl: '#66804c', tr: '#6e5a46' }) + (i % 3 ? '' : palm2(x + 26, y + 4, h * 0.75, 0.12, { fd: '#384c30', fl: '#66804c', tr: '#6e5a46' })); }) + '</g>';
    // ナイル川
    const river = R(-20, 782, 1640, 118, url(u + 'riv')) + mirror(u, 782, `${u}grove`, 0.55) +
      L(rep(30, i => { const x = rnd(i * 7) * 1600, y = 790 + (i / 30) ** 1.5 * 105, l = 40 + 120 * (i / 30); return `M${q(x)} ${q(y)}h${q(l)}`; }), '#eaf2ee', 1.6, op(0.35)) +
      R(-20, 782, 1640, 3, '#3e4c30', op(0.5));
    const boat = `<g id="${u}boat">` + felucca(380, 830, 0.72, u) + '</g>';
    const boatR = mirror(u, 828, `${u}boat`, 0.45);
    const skiff = P('M1090 846Q1130 852 1180 846L1176 840H1094Z', '#5a4630') + fig(1120, 842, 26, '#3a2c26', 6) + fig(1150, 842, 24, '#4a3a2e', 0);
    // 手前のパピルスとヤシ（画面の端）
    const papyrus = (x, y, s) => G(x, y, s, L(rep(11, i => { const a = (i - 5) * 9 + 6 * rnd(i + x), h = 120 + 70 * rnd(i * 3 + x); return `M${i * 4 - 20} 0Q${q(i * 4 - 20 + a * 0.4)} ${q(-h / 2)} ${q(i * 4 - 20 + a)} ${q(-h)}`; }), '#4a6236', 2.4) +
      rep(11, i => { const a = (i - 5) * 9 + 6 * rnd(i + x), h = 120 + 70 * rnd(i * 3 + x), tx = i * 4 - 20 + a; return L(rep(7, j => { const b = (j - 3) * 0.42 - 1.57; return `M${q(tx)} ${q(-h)}l${q(Math.cos(b) * 26)} ${q(Math.sin(b) * 16 + 10)}`; }), i % 2 ? '#7d955a' : '#647e48', 1.6) + P(`M${q(tx - 3)} ${q(-h)}h6l-3 5Z`, '#58743c'); }));
    const fore = papyrus(60, 900, 1) + papyrus(150, 905, 0.8) + papyrus(1500, 900, 1.05) + papyrus(1420, 908, 0.7) +
      palm2(1500, 880, 560, -0.1, { fd: '#2f4428', fl: '#5d7845', tr: '#5e4c3c', bend: 0.05 }) + palm2(96, 890, 470, 0.08, { fd: '#2f4428', fl: '#5d7845', tr: '#5e4c3c' });
    const sky = birds([[560, 250, 1.1], [590, 236, 0.9], [612, 258, 0.8], [980, 120, 0.7], [1002, 132, 0.6]], '#4a4448') +
      birds([[300, 800, 1], [330, 792, 0.9], [356, 804, 0.8]], '#f2efe6');
    const people = crowd([[650, 712, 5], [672, 714, 0], [470, 716, 1], [500, 714, 6], [830, 694, 2], [850, 695, 1]], 22, ['#4a3a30', '#e9e1d0', '#5a4636'], sh, '#f6ead4');
    return farP + p2 + mast + p1 + queens + cause + ripples + caravan + people + edge + green + river + boatR + boat + skiff + sky + fore;
  },
};

/* ---------- モスク（632〜2003）夕方。中庭から礼拝堂の門とドーム、ミナレットを望む ---------- */
// 半球のドーム（局所座標 m。底の中心 0,b、半径 r、高さ h）
const domeD = (x, b, r, h, p = 0.4) => `M${q(x - r)} ${q(b)}C${q(x - r)} ${q(b - h * 0.62)} ${q(x - r * 0.55)} ${q(b - h + p * 0.4)} ${q(x)} ${q(b - h - p)}C${q(x + r * 0.55)} ${q(b - h + p * 0.4)} ${q(x + r)} ${q(b - h * 0.62)} ${q(x + r)} ${q(b)}Z`;
const crescent = (x, y, r) => P(`M${q(x - r * 0.2)} ${q(y - r)}A${q(r)} ${q(r)} 0 1 0 ${q(x - r * 0.2)} ${q(y + r)}A${q(r * 0.78)} ${q(r * 0.78)} 0 1 1 ${q(x - r * 0.2)} ${q(y - r)}Z`, '#d9b56e');
function mosqueScene(u) {
  const F = 1000, pc = cam(800, 560, F, 1.6);
  const at = (Z, inner, X = 0) => { const [x, y] = pc(X, 0, Z); return `<g transform="translate(${q(x)} ${q(y)}) scale(${f4(F / Z)})">${inner}</g>`; };
  // 遠い町並み（かすむ）
  const farTown = `<g opacity="0.55">` + P('M-20 470H60V430H110V455H170V400H190L200 386L210 400H230V470H330V500H-20Z', '#a9838c') + R(150, 330, 14, 80, '#a9838c') + P('M146 330L157 300L168 330Z', '#a9838c') + P('M200 400A32 30 0 0 1 264 400Z', '#a9838c') +
    P('M1300 480H1380V440H1430V420H1500V450H1620V520H1300Z', '#a9838c') + R(1452, 300, 14, 130, '#a9838c') + P('M1448 300L1459 266L1470 300Z', '#a9838c') + P('M1380 440A40 36 0 0 1 1460 440Z', '#a9838c') + '</g>' +
    palm2(70, 520, 150, 0.1, { fd: '#7f6a76', fl: '#94808a', tr: '#8a7480', tk: '#7a6470' }) + palm2(1530, 520, 170, -0.1, { fd: '#7f6a76', fl: '#94808a', tr: '#8a7480', tk: '#7a6470' });
  // 大ドームと胴（Z=96）
  const drumWin = rep(9, k => { const th = (-80 + k * 20) * Math.PI / 180, x = 12 * Math.sin(th), w = 1.5 * Math.cos(th); return w < 0.25 ? '' : arch(x - w / 2, w, -21.4, -23.6, 1.4, '#3c3036', '', 4) + R(x - w / 2 - 0.18 * Math.cos(th), -24.9, w + 0.36 * Math.cos(th), 0.3, '#f0d2a4', op(0.25)) + (k % 1 ? '' : R(12 * Math.sin(th + 0.17) - 0.2 * Math.cos(th), -26, 0.4 * Math.cos(th + 0.17) + 0.05, 6, '#000', op(0.12))); });
  const ribs = L(rep(11, k => { const ph = (-75 + k * 15) * Math.PI / 180; return 'M' + rep(7, j => { const la = j * 15 * Math.PI / 180; return `${q(12.6 * Math.sin(ph) * Math.cos(la))} ${q(-26.6 - 13.8 * Math.sin(la))}${j < 6 ? 'L' : ''}`; }); }), '#24393c', 0.09, op(0.45)) +
    L('M-12.2 -28.5Q0 -27 12.2 -28.5M-9 -35.8Q0 -34.6 9 -35.8', '#e9d6a8', 0.16, op(0.5));
  const bigDome = R(-12, -26, 24, 6, url(u + 'cyl')) + drumWin + R(-12.4, -26.7, 24.8, 0.9, '#c9ab8c') + R(-12.4, -26.7, 24.8, 0.25, '#f3d6aa', op(0.6)) +
    P(domeD(0, -26.6, 12.6, 13.6, 0.6), url(u + 'dm')) + ribs + P(domeD(0, -26.6, 12.6, 13.6, 0.6).replace(/Z$/, ''), 'none', ' stroke="#f6dcae" stroke-width="0.22" opacity="0.5"') +
    R(-0.12, -44.6, 0.24, 4.6, '#b28a52') + C(0, -41.4, 0.42, '#c79c5c') + C(0, -42.8, 0.32, '#c79c5c') + crescent(0.15, -45.4, 0.75);
  // ミナレット（Z=92）
  const balcony = (r0, r1, y) => P(`M${-r0} ${y + 1.4}L${-r1} ${y}H${r1}L${r0} ${y + 1.4}Z`, url(u + 'cyl')) + L(rep(7, i => `M${q(-r1 + 0.3 + i * (2 * r1 - 0.6) / 6)} ${y + 0.15}v0.7`), '#3d3238', 0.25, op(0.6)) +
    R(-r1, y - 1.1, 2 * r1, 1.1, '#cfb597') + L(rep(9, i => `M${q(-r1 + 0.2 + i * (2 * r1 - 0.4) / 8)} ${y - 1}v0.9`), '#5a4848', 0.1, op(0.7)) + R(-r1 - 0.1, y - 1.25, 2 * r1 + 0.2, 0.2, '#e9cfa6') + R(-r1, y - 0.06, 2 * r1, 0.1, '#5a4646', op(0.6));
  const minaret = x => `<g transform="translate(${x} 0)">` + R(-1.55, -25, 3.1, 25, url(u + 'cyl')) + R(-1.4, -34, 2.8, 9, url(u + 'cyl')) + R(-1.25, -39.4, 2.5, 5.4, url(u + 'cyl')) +
    L('M-0.7 -24V0M0.5 -24V0M-0.6 -33V-26M0.45 -33V-26', '#fff', 0.08, op(0.18)) + rep(3, i => arch(-0.28, 0.56, -12 - i * 6, -13.2 - i * 6, 0.5, '#3a2e34', '', 3)) +
    balcony(1.55, 2.45, -25) + balcony(1.4, 2.2, -34) + R(-1.3, -39.6, 2.6, 0.4, '#d9bd98') +
    P('M-1.45 -39.6L0 -47L1.45 -39.6Z', url(u + 'cone')) + R(-0.07, -49.6, 0.14, 2.8, '#b28a52') + C(0, -48, 0.26, '#c79c5c') + crescent(0.1, -50.2, 0.5) +
    R(1.1, -39, 0.45, 39, '#ffd9a6', op(0.18)) + '</g>';
  // 小ドーム（Z=88）
  const sDome = x => `<g transform="translate(${x} 0)">` + R(-5, -14.6, 10, 1.2, url(u + 'cyl')) + rep(5, k => { const th = (-60 + k * 30) * Math.PI / 180; return R(5 * Math.sin(th) - 0.3 * Math.cos(th), -14.4, 0.6 * Math.cos(th), 0.8, '#3c3036'); }) +
    P(domeD(0, -14.6, 5.2, 5.6, 0.3), url(u + 'dm')) + L(rep(7, k => { const ph = (-67.5 + k * 22.5) * Math.PI / 180; return 'M' + rep(5, j => { const la = j * 22.5 * Math.PI / 180; return `${q(5.2 * Math.sin(ph) * Math.cos(la))} ${q(-14.6 - 5.6 * Math.sin(la))}${j < 4 ? 'L' : ''}`; }); }), '#24393c', 0.07, op(0.4)) +
    R(-0.07, -21.6, 0.14, 1.6, '#b28a52') + crescent(0.06, -21.8, 0.36) + '</g>';
  // 礼拝堂の正面（Z=80）：アーチの並び、窓、軒、胸壁
  const hallBay = x => arch(x, 3.8, 0, -6, 3, url(u + 'hin')) + L(`M${x + 0.6} -4.4v-1.6M${x + 1.9} -4.6v-1.8M${x + 3.2} -4.4v-1.6`, '#2b2226', 0.04, op(0.7)) +
    C(x + 0.6, -4.3, 0.16, '#ffcf86') + C(x + 1.9, -4.5, 0.18, '#ffcf86') + C(x + 3.2, -4.3, 0.16, '#ffcf86') + P(archPts(x, 3.8, 0, -6, 3).map(p => `${q(p[0])} ${q(p[1])}`).join('L').replace(/^/, 'M'), 'none', ' stroke="#f0d6b0" stroke-width="0.16" opacity="0.35"') +
    arch(x + 1.15, 1.5, -9.3, -10.6, 0.9, '#3a2f35') + L(`M${x + 1.9} -11.4V-9.3M${x + 1.15} -10.3H${x + 2.65}`, '#a28a7a', 0.08, op(0.6)) + R(x + 1.0, -9.3, 1.8, 0.2, '#e6caa4', op(0.5));
  const hall = R(-30, -13, 60, 13, url(u + 'hf')) + R(-30, -13, 60, 13, url(u + 'cs')) +
    rep(4, k => hallBay(-28.6 + k * 5.4)) + rep(4, k => hallBay(8.8 + k * 5.4)) +
    rep(9, k => { const x = k < 4 ? -29.4 + k * 5.4 : k < 8 ? 8 + (k - 4) * 5.4 + 5.4 : 0; return k === 8 ? '' : R(x, -12.4, 0.8, 12.4, '#d9bc98', op(0.25)) + R(x + 0.6, -12.4, 0.2, 12.4, '#f0d0a4', op(0.3)); }) +
    R(-30, -12.6, 60, 0.7, '#cbb08f') + R(-30, -12.0, 60, 0.25, '#5c4a4c', op(0.5)) +
    P(rep(50, i => `M${q(-30 + i * 1.2)} -12.6v-0.8h0.3v-0.4h0.5v0.4h0.3v0.8Z`), '#c2a689') + R(-30, -14, 60, 0.12, '#f3d8ae', op(0.5));
  // 正面の大門（イーワーン、Z=78）
  const muq = rep(5, r => { const y0 = -10.4 - r * 0.95, n = 9 - r * 2 > 1 ? 9 - r * 2 : 1, hw = 5.0 * Math.sqrt(Math.max(0.05, 1 - ((r * 0.95 + 0.9) / 5.6) ** 1.6)); return rep(n, i => { const x = -hw + (2 * hw) * (i + 0.5) / n, w = (2 * hw) / n * 0.86; return arch(x - w / 2, w, y0, y0 - 0.35, 0.45, '#2e2630', '', 3) + R(x - w / 2, y0 - 0.04, w, 0.1, '#d9bf9c', op(0.5)); }); });
  const portal = R(-8, -17.2, 16, 17.2, url(u + 'pf')) + R(-8, -17.2, 16, 17.2, url(u + 'cs')) +
    P('M-7.2 0V-16.4H7.2V0H6.2V-15.4H-6.2V0Z', url(u + 'tile')) + P('M-7.2 0V-16.4H7.2V0H6.2V-15.4H-6.2V0Z', '#2d4c5c', op(0.25)) +
    P(`M-5.9 -15.2H5.9V-9.4${pp(archPts(-5.6, 11.2, -9.4, -9.4, 5.5).slice(1, -1).reverse()).replace(/^/, 'L')}Z`, url(u + 'tile')) +
    arch(-5.6, 11.2, 0, -9.4, 5.5, url(u + 'iw')) + muq +
    arch(-2.2, 4.4, 0, -4.8, 1.8, '#d8c4a8') + arch(-1.8, 3.6, 0, -4.6, 1.5, '#3a2820') + L('M0 -6V0M-1.8 -2.2H1.8', '#1e1512', 0.08) + P(rep(12, i => `M${q(-1.4 + (i % 4) * 0.9)} ${q(-0.8 - Math.floor(i / 4) * 1.2)}h0.01`), 'none', ' stroke="#c69a5a" stroke-width="0.14" stroke-linecap="round"') +
    R(-2.4, -8.6, 4.8, 1.9, url(u + 'tile')) + rep(2, i => arch(i ? 3.3 : -4.5, 1.2, -1.2, -3.6, 0.8, '#2b2228') + arch(i ? 3.3 : -4.5, 1.2, -5.2, -7.0, 0.8, '#2b2228')) +
    P(pp(archPts(-5.6, 11.2, 0, -9.4, 5.5)).replace(/^/, 'M'), 'none', ' stroke="#f2d4a6" stroke-width="0.22" opacity="0.55"') +
    R(-8.4, -17.6, 16.8, 0.6, '#c9ad8c') + P(rep(13, i => `M${q(-8.1 + i * 1.26)} -17.6v-0.9h0.35v-0.45h0.5v0.45h0.35v0.9Z`), '#c2a689') +
    rep(2, i => `<g transform="translate(${i ? 7.4 : -7.4} 0)">` + R(-0.7, -19.6, 1.4, 2.2, url(u + 'cyl')) + P(domeD(0, -19.6, 0.8, 1, 0.1), url(u + 'dm')) + R(-0.04, -21.2, 0.08, 0.7, '#b28a52') + '</g>') +
    R(7.6, -17.2, 0.4, 17.2, '#ffd8a4', op(0.3)) + R(-8, -0.6, 16, 0.6, '#000', op(0.15));
  const main = `<g id="${u}m">` + at(96, bigDome) + at(92, minaret(-34) + minaret(34)) + at(88, sDome(-15) + sDome(15)) + at(80, hall) + at(78, portal) + '</g>';
  // 中庭の両側の回廊（Z=80 から手前へ）。左は夕日を受け、右は陰
  const side = sg => {
    const X0 = 30 * sg, W = (s, h) => pc(X0, h, 80 - s), lit = sg < 0;
    let face = '', open = '', rev = '', dm = '';
    for (let i = 0; i < 12; i++) {
      const s0 = i * 5;
      face += 'M' + pp([W(s0, 0), W(s0, 7.6), W(s0 + 5, 7.6), W(s0 + 5, 0)]) + 'Z';
      const ap = archPts(s0 + 0.6, 3.8, 0, -3.7, 2.6, 6).map(([s, y]) => W(s, -y));
      face += 'M' + pp(ap) + 'Z'; open += 'M' + pp(ap) + 'Z';
      const zf = 80 - s0 - 0.6;
      rev += 'M' + pp([pc(X0, 0, zf), pc(X0 + sg * 1.1, 0, zf), pc(X0 + sg * 1.1, 4.2, zf), pc(X0, 4.6, zf)]) + 'Z';
      const zc = 80 - s0 - 2.5, [cx, cy] = pc(X0 + sg * 3.2, 7.7, zc), r = 2.3 * F / zc, hh = 2.2 * F / zc;
      dm += `<path d="M${q(cx - r)} ${q(cy)}C${q(cx - r)} ${q(cy - hh * 0.7)} ${q(cx - r * 0.5)} ${q(cy - hh)} ${q(cx)} ${q(cy - hh)}C${q(cx + r * 0.5)} ${q(cy - hh)} ${q(cx + r)} ${q(cy - hh * 0.7)} ${q(cx + r)} ${q(cy)}Z" fill="url(#${u}dm2)"/>` + R(cx - r * 0.06, cy - hh * 1.25, r * 0.12, hh * 0.28, '#9a7a52');
    }
    let crs = ''; for (let h = 1; h < 7.6; h += 0.85) crs += 'M' + pp([W(0, h), W(60, h)]);
    const top = 'M' + pp([W(0, 7.6), W(60, 7.6), W(60, 8.3), W(0, 8.3)]) + 'Z';
    const light = lit ? rep(12, i => { const s0 = i * 5; return pg([pc(X0 + sg * 0.05, 0, 80 - s0 - 0.6), pc(X0 + sg * 0.05, 0, 80 - s0 - 4.4), pc(X0 + sg * 3.2, 0, 80 - s0 - 5.4), pc(X0 + sg * 3.2, 0, 80 - s0 - 1.6)], '#f0b880', op(0.28)); }) : '';
    return dm + P(open, url(u + (lit ? 'gl' : 'gs'))) + light + P(rev, lit ? '#a08070' : '#5e4c52') + P(face, url(u + (lit ? 'sl' : 'ss')), ' fill-rule="evenodd"') + L(crs, lit ? '#8c6e5e' : '#4c3e44', 1, op(0.22)) +
      P(top, lit ? '#e3bf96' : '#8a7474') + L('M' + pp([W(0, 7.55), W(60, 7.55)]), lit ? '#6a5050' : '#3e3238', 1.6, op(0.5)) + L('M' + pp([W(0, 8.3), W(60, 8.3)]), lit ? '#ffe0b4' : '#c9a98c', 1.4, op(0.6));
  };
  // 床の敷石と、回廊のアーチから差す夕日
  let grid = ''; for (let X = -30; X <= 30; X += 3) grid += 'M' + pp([pc(X, 0, 80), pc(X, 0, 5)]);
  for (let Z = 80; Z > 5; Z /= 1.12) grid += 'M' + pp([pc(-30, 0, Z), pc(30, 0, Z)]);
  let slabs = '', slabs2 = ''; for (let i = 0; i < 70; i++) { const X = -30 + Math.floor(rnd(i * 3) * 20) * 3, Z0s = 80 / 1.12 ** Math.floor(rnd(i * 7) * 22), Z1s = Z0s / 1.12, d = 'M' + pp([pc(X, 0, Z0s), pc(X + 3, 0, Z0s), pc(X + 3, 0, Z1s), pc(X, 0, Z1s)]) + 'Z'; if (i % 2) slabs += d; else slabs2 += d; }
  const floor = R(-20, 578, 1640, 330, url(u + 'fl')) + P(slabs, '#fff2e0', op(0.07)) + P(slabs2, '#3a2a2a', op(0.07)) + L(grid, '#5a4646', 1, op(0.18)) +
    rep(11, i => { const s0 = i * 5, pts = archPts(s0 + 0.6, 3.8, 0, -3.7, 2.6, 5).map(([s, y]) => { const h = -y, z = 80 - s; return pc(30 - h * 1.5, 0, z - h * 2.6); }); return pg(pts, '#f6c088', op(0.4)); });
  // 池（礼拝堂と空が映る）
  const pool = [pc(-3.6, 0, 42), pc(3.6, 0, 42), pc(3.6, 0, 8.6), pc(-3.6, 0, 8.6)];
  const rim = [pc(-4.3, 0, 43), pc(4.3, 0, 43), pc(4.3, 0, 8.2), pc(-4.3, 0, 8.2)];
  const poolSvg = pg(rim, '#c7ad94') + pg([rim[0], rim[1], pool[1], pool[0]], '#e9caa2') + pg([rim[1], rim[2], pool[2], pool[1]], '#8e7472') +
    `<clipPath id="${u}pk">${pg(pool, '#000')}</clipPath>` + `<g clip-path="url(#${u}pk)">` + R(300, 590, 1000, 170, url(u + 'pw')) + mirror(u, 580, `${u}m`, 0.7) +
    L(rep(22, i => { const y = 600 + i * 5 + i * i * 0.1, w = 30 + i * 14; return `M${q(800 - w + 50 * rnd(i))} ${q(y)}h${q(w * (0.4 + 0.5 * rnd(i + 3)))}`; }), '#fff', 1, op(0.22)) + '</g>' +
    L('M' + pp([pool[0], pool[1]]), '#4a3a3e', 1.5, op(0.5));
  // 中庭のヤシ、人、ハト
  const palms = palm2(...pc(-20, 0, 52), 12 * F / 52, 0.06, { fd: '#3c4a36', fl: '#8a8a5a', tr: '#6e5648', sun: 1 }) + palm2(...pc(21, 0, 56), 11.5 * F / 56, -0.05, { fd: '#33402f', fl: '#6c7450', tr: '#5e4a42', sun: 1 });
  const P2 = (X, Z, k, c) => { const [x, y] = pc(X, 0, Z), h = 1.7 * F / Z; return E(x, y, h * 0.22, h * 0.05, '#2a2026', op(0.3)) + fig(x, y, h, c, k, null, '#f2c08c', -1); };
  const ppl = P2(-1.6, 74, 2, '#3a3036') + P2(-0.8, 73, 0, '#e2d6c4') + P2(1.4, 75, 1, '#4a3c38') + P2(5, 66, 0, '#e8dccb') + P2(5.9, 66.5, 2, '#3d3438') +
    P2(-12, 58, 1, '#5a4438') + P2(-13.1, 57, 0, '#e4d8c6') + P2(14, 47, 2, '#3a3238') + P2(-7, 36, 1, '#e2d4c0') + P2(9.5, 30, 0, '#4a4048') + P2(-18, 44, 5, '#5a4a40') + P2(17.5, 62, 0, '#e4d8c6');
  const pigeons = spots([[1032, 650, 1.8], [1041, 648, 1.7], [1050, 653, 1.8], [560, 640, 1.6], [568, 643, 1.7], [1062, 646, 1.6]], '#5a4c52');
  const flock = birds([[690, 150, 0.9], [712, 166, 0.7], [736, 140, 0.8], [980, 122, 0.7], [1010, 136, 0.6], [560, 230, 0.6]], '#4a3a44');
  // 手前の大きなヤシ（左端）
  const fore = palm2(-30, 900, 700, 0.14, { fd: '#2b3127', fl: '#4c5236', tr: '#40342e', tk: '#2a221e', bend: 0.04 });
  // 夕焼けの細長い雲（下側が夕日で明るい）
  const clouds = `<g filter="url(#${u}cb)">` + rep(8, i => { const x = 80 + rnd(i * 5 + 1) * 1440, y = 70 + i * 30 + 16 * rnd(i), w = 140 + 220 * rnd(i + 3), h = 8 + 9 * rnd(i + 7); return E(x, y, w, h, '#8f7c98', op(0.5)) + E(x + w * 0.12, y + h * 0.55, w * 0.7, h * 0.4, '#f3b98e', op(0.55)); }) + '</g>';
  // ヤシと人の長い影（手前左へ）
  const pshadow = (X, Z, hm) => pg([pc(X - 0.25, 0, Z), pc(X - hm * 0.45, 0, Z - hm * 1.6), pc(X - hm * 0.45 - 0.6, 0, Z - hm * 1.6), pc(X + 0.25, 0, Z)], '#3a2a30', op(0.18)) + E(...pc(X - hm * 0.5, 0, Z - hm * 1.75), 4.2 * F / (Z - hm * 1.75), 1.4 * F / (Z - hm * 1.75), '#3a2a30', op(0.16));
  return clouds + farTown + floor + main + side(-1) + side(1) + poolSvg + pshadow(-20, 52, 12) + pshadow(21, 56, 11.5) + palms + ppl + pigeons + flock + fore;
}

HD['mosque'] = {
  name: 'モスクのドームとミナレット',
  o: {
    time: 'evening', ground: 'dirt', far: 'dunes', hz: 590, seed: 11, clouds: false,
    defs: u => lgb(`${u}cyl`, 0, 0, 1, 0, [[0, '#6e5a62'], [0.35, '#a68c84'], [0.75, '#e8c49a'], [0.92, '#f6d6a8'], [1, '#c9a08a']]) +
      lgb(`${u}cone`, 0, 0, 1, 0, [[0, '#46505c'], [0.5, '#7c7c80'], [0.85, '#e2c49c'], [1, '#b69a86']]) +
      rgb(`${u}dm`, 0.72, 0.3, 0.8, [[0, '#f4dcae'], [0.22, '#b7b08e'], [0.55, '#5f8582'], [1, '#2e4448']]) +
      rgb(`${u}dm2`, 0.75, 0.3, 0.85, [[0, '#d9c4a0'], [0.4, '#8f8c86'], [1, '#4e5258']]) +
      lgb(`${u}hf`, 0, 0, 0, 1, [[0, '#c6a88e'], [0.5, '#ab9080'], [1, '#8e7672']]) +
      lgb(`${u}pf`, 0, 0, 1, 0.3, [[0, '#a48a7e'], [0.7, '#bea28a'], [1, '#d6b490']]) +
      lgb(`${u}hin`, 0, 0, 0, 1, [[0, '#2a2028'], [0.7, '#43343a'], [1, '#5a463e']]) +
      lgb(`${u}iw`, 0, 0, 0, 1, [[0, '#2e2630'], [0.45, '#4a3c40'], [1, '#7a6458']]) +
      pat(`${u}cs`, 2.4, 0.8, R(0, 0.76, 2.4, 0.04, '#5a4646', op(0.3)) + R(1.2, 0.36, 0.04, 0.4, '#5a4646', op(0.25)) + R(0, 0.36, 2.4, 0.04, '#5a4646', op(0.3)) + R(0, 0, 0.04, 0.36, '#5a4646', op(0.25))) +
      pat(`${u}tile`, 0.9, 0.9, R(0, 0, 0.9, 0.9, '#3f6878') + P('M0.45 0.08L0.82 0.45L0.45 0.82L0.08 0.45Z', '#5f8c94') + C(0.45, 0.45, 0.14, '#e2d6bc') + C(0, 0, 0.1, '#e2d6bc') + C(0.9, 0.9, 0.1, '#e2d6bc') + C(0.9, 0, 0.1, '#e2d6bc') + C(0, 0.9, 0.1, '#e2d6bc')) +
      lgu(`${u}sl`, 0, 0, 400, 0, [[0, '#d7ae88'], [1, '#c9a084']]) + lgu(`${u}ss`, 1200, 0, 1600, 0, [[0, '#8a7676'], [1, '#6c5a60']]) +
      lgu(`${u}gl`, 0, 380, 0, 640, [[0, '#30262c'], [1, '#6a5048']]) + lgu(`${u}gs`, 0, 380, 0, 640, [[0, '#251d24'], [1, '#43363a']]) +
      lgu(`${u}fl`, 0, 578, 0, 900, [[0, '#9a8480'], [0.25, '#b39888'], [0.6, '#a08478'], [1, '#6e5652']]) +
      lgu(`${u}pw`, 0, 590, 0, 710, [[0, '#d99a7c'], [0.5, '#9a7a8c'], [1, '#5d6688']]) +
      waterDefs(u, 592, 745, 0.5),
  },
  draw: mosqueScene,
};

/* ---------- ゴシックの大聖堂（800〜1997）昼。広場の向こうに西正面、右奥へ身廊 ---------- */
function cathedralScene(u) {
  const F = 1000, VX = 1480, pc = cam(VX, 630, F, 1.6), Z0 = F / 7.6, X0 = (800 - VX) / 7.6;
  const at = (Z, X, inner) => { const [x, y] = pc(X, 0, Z); return `<g transform="translate(${q(x)} ${q(y)}) scale(${f4(F / Z)})">${inner}</g>`; };
  const stone = url(u + 'st'), sh = '#6f6a6e';
  // ---- 西正面（局所座標 m、中心の足もとが 0,0） ----
  const rings = (cx, w, sp, rise, n, k) => rep(n, i => arch(cx - w / 2 + i * 0.5, w - i, 0, -sp, rise - i * 0.35, i % 2 ? '#bcae96' : '#9c8f7c', '', 7)) + rep(n, i => L(`M${q(cx - w / 2 + i * 0.5 + 0.12)} 0V${-sp}`, '#e9e0cc', 0.12, op(0.5)));
  const portal = (cx, w, sp, rise, n, big) => {
    const iw = w - n * 1.0, ix = cx - iw / 2;
    return R(cx - w / 2 - 0.4, -sp - rise - 0.3, w + 0.8, sp + rise + 0.3, '#8c8070', op(0.25)) + rings(cx, w, sp, rise, n) +
      arch(ix, iw, -sp * 0.55, -sp, rise - n * 0.35, '#b3a68e') + L(`M${q(ix + 0.3)} ${q(-sp * 0.75)}H${q(ix + iw - 0.3)}M${q(ix + 0.6)} ${q(-sp * 0.9)}H${q(ix + iw - 0.6)}`, '#8a7e6e', 0.1, op(0.7)) +
      spots(Array.from({ length: big ? 9 : 5 }, (_, i) => [ix + 0.7 + i * (iw - 1.4) / (big ? 8 : 4), -sp * 0.66, 0.28]), '#8f826f') + C(cx, -sp - rise * 0.32, big ? 0.9 : 0.6, '#9a8c78') +
      R(ix, -sp * 0.55, iw, sp * 0.55, '#3e2e26') + L(`M${cx} ${-sp * 0.55}V0M${q(ix + 0.3)} ${q(-sp * 0.2)}H${q(ix + iw - 0.3)}M${q(ix + 0.3)} ${q(-sp * 0.4)}H${q(ix + iw - 0.3)}`, '#1e1612', 0.1) +
      (big ? R(cx - 0.35, -sp * 0.55, 0.7, sp * 0.55, '#b7aa92') + P(`M${cx - 0.3} ${-sp * 0.55 - 0.1}v-2.2q0.3 -0.6 0.6 0v2.2Z`, '#a3967f') : '') +
      rep(3, i => P(`M${q(cx - w / 2 + 0.25 + i * 0.45)} ${-sp * 0.2}v-${q(sp * 0.42)}q0.18 -0.5 0.36 0v${q(sp * 0.42)}Z`, '#a99c86') + P(`M${q(cx + w / 2 - 0.6 - i * 0.45)} ${-sp * 0.2}v-${q(sp * 0.42)}q0.18 -0.5 0.36 0v${q(sp * 0.42)}Z`, '#8e826f')) +
      // 破風（ウィンペルグ）
      P(`M${q(cx - w / 2 - 0.3)} ${q(-sp - rise + 1)}L${cx} ${q(-sp - rise - w * 0.55)}L${q(cx + w / 2 + 0.3)} ${q(-sp - rise + 1)}Z`, '#c4b8a1') +
      P(`M${q(cx - w / 2 - 0.3)} ${q(-sp - rise + 1)}L${cx} ${q(-sp - rise - w * 0.55)}`, 'none', ' stroke="#9c8f7c" stroke-width="0.3"') +
      C(cx, -sp - rise - w * 0.2, w * 0.12, '#6c6670') + spots(Array.from({ length: 6 }, (_, i) => [cx - w / 2 + (i + 0.5) * w / 12, -sp - rise + 0.6 - (i + 0.5) * w * 0.55 / 6 * 1.05, 0.22]).concat(Array.from({ length: 6 }, (_, i) => [cx + w / 2 - (i + 0.5) * w / 12, -sp - rise + 0.6 - (i + 0.5) * w * 0.55 / 6 * 1.05, 0.22])), '#d8cdb6') +
      R(cx - 0.12, -sp - rise - w * 0.55 - 1.6, 0.24, 1.6, '#c4b8a1');
  };
  const lancet = (x, w, yb, yt, glass = '#3c4054') => arch(x, w, yb, yt + w * 0.9, w * 0.9, glass, '', 5);
  const twin = (cx, w, yb, yt) => arch(cx - w - 0.5, 2 * w + 1, yb + 0.2, yt + (w + 0.5) * 1.1 + 0.3, (w + 0.5) * 1.1, '#a69a85') + lancet(cx - w - 0.15, w, yb, yt + 1.6) + lancet(cx + 0.15, w, yb, yt + 1.6) + C(cx, yt + 0.9, w * 0.42, '#3c4054') + L(`M${q(cx - w / 2 - 0.15)} ${yb}V${q(yt + 1.6 + w)}M${q(cx + w / 2 + 0.15)} ${yb}V${q(yt + 1.6 + w)}`, '#a69a85', 0.14);
  const louvre = (cx, w, yb, yt) => twin(cx, w, yb, yt) + L(rep(Math.floor((yb - yt - 2.5) / 0.7), i => `M${q(cx - w - 0.15)} ${q(yb - 0.4 - i * 0.7)}h${q(w)}M${q(cx + 0.15)} ${q(yb - 0.4 - i * 0.7)}h${q(w)}`), '#8a8278', 0.16, op(0.8));
  const buttress = (x, top, w = 2) => R(x, -top, w, top, '#bdb09a') + R(x + w - 0.5, -top, 0.5, top, '#e4dac5') + R(x - 0.7, -top, 0.7, top, '#000', op(0.1)) +
    rep(3, i => P(`M${x} ${q(-top * (0.3 + i * 0.25))}l${w} -0.6v0.4l-${w} 0.6Z`, '#e8dfcb')) + R(x, -top * 0.3 + 0.2, w, 0.25, '#7a7066', op(0.4));
  const pinnacle = (cx, yb, h, w = 1.4) => P(`M${q(cx - w / 2)} ${yb}V${q(yb - h * 0.35)}L${cx} ${q(yb - h)}L${q(cx + w / 2)} ${q(yb - h * 0.35)}V${yb}Z`, '#c3b7a0') + P(`M${cx} ${q(yb - h)}L${q(cx + w / 2)} ${q(yb - h * 0.35)}V${yb}H${cx}Z`, '#e2d8c3') +
    spots([[cx - w * 0.38, yb - h * 0.5, 0.14], [cx + w * 0.38, yb - h * 0.5, 0.14], [cx - w * 0.24, yb - h * 0.7, 0.12], [cx + w * 0.24, yb - h * 0.7, 0.12]], '#d8cdb6');
  const spire = cx => {
    const b = -48.6, t = -82, hw = 5.2, sw = 2.5;
    let crock = []; for (let i = 1; i < 11; i++) { const k = i / 11; crock.push([cx - hw * (1 - k) - 0.25, b + (t - b) * k, 0.26], [cx + hw * (1 - k) + 0.25, b + (t - b) * k, 0.26]); }
    const slit = (x, y, w, h) => `M${q(x - w / 2)} ${q(y)}v${q(-h)}l${q(w / 2)} ${q(-w * 0.9)}l${q(w / 2)} ${q(w * 0.9)}v${q(h)}Z`;
    let tr = ''; for (let r = 0; r < 6; r++) { const y = b - 1.4 - r * 4.6, wk = sw * (1 - (b - y + 2.5) / (b - t)); tr += wk > 1.2 ? slit(cx - wk * 0.45, y, wk * 0.32, 2.2) + slit(cx + wk * 0.45, y, wk * 0.32, 2.2) + dots([[cx, y - 2.7, wk * 0.18]]) : slit(cx, y, Math.max(0.3, wk * 0.4), 1.6); }
    return P(`M${cx - hw} ${b}L${cx} ${t}L${cx - sw} ${b}Z`, '#a29680') + P(`M${cx - sw} ${b}L${cx} ${t}L${cx + sw} ${b}Z`, '#c6baa3') + P(`M${cx + sw} ${b}L${cx} ${t}L${cx + hw} ${b}Z`, '#e3d9c4') +
      L(rep(6, i => { const y = b - 4.6 * (i + 0.6), k = (b - y) / (b - t); return `M${q(cx - hw * (1 - k))} ${q(y)}H${q(cx + hw * (1 - k))}`; }), '#8e8372', 0.18, op(0.6)) + P(tr, '#4a4a5a', op(0.85)) +
      spots(crock, '#d6cbb4') + P(`M${cx - 1.4} ${b}V${b - 3.4}L${cx} ${b - 5.4}L${cx + 1.4} ${b - 3.4}V${b}Z`, '#c9bda6') + arch(cx - 0.6, 1.2, b, b - 2.2, 0.8, '#3c4054') +
      R(cx - 0.1, t - 2.2, 0.2, 2.4, '#b9ad96') + C(cx, t - 1.4, 0.35, '#c9a65a');
  };
  const roseW = (cx, cy, r) => {
    let sp = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; sp += `M${q(cx + Math.cos(a) * r * 0.28)} ${q(cy + Math.sin(a) * r * 0.28)}L${q(cx + Math.cos(a) * r * 0.93)} ${q(cy + Math.sin(a) * r * 0.93)}`; }
    return C(cx, cy, r + 0.9, '#d3c8b2') + C(cx, cy, r + 0.9, 'none', ' stroke="#9c8f7c" stroke-width="0.25"') + C(cx, cy, r, url(u + 'gl')) + L(sp, '#a69a85', 0.22) +
      C(cx, cy, r * 0.28, '#a69a85') + C(cx, cy, r * 0.18, '#59486a') + C(cx, cy, r * 0.62, 'none', ' stroke="#a69a85" stroke-width="0.2"') +
      spots(Array.from({ length: 16 }, (_, i) => [cx + Math.cos((i + 0.5) * Math.PI / 8) * r * 0.8, cy + Math.sin((i + 0.5) * Math.PI / 8) * r * 0.8, r * 0.07]), '#a69a85');
  };
  const kings = (x0, x1, yb) => { const n = Math.round((x1 - x0) / 2.2), w = (x1 - x0) / n; return R(x0, yb - 3.4, x1 - x0, 3.4, '#b2a58f') + rep(n, i => roundArch(x0 + i * w + 0.25, w - 0.5, yb, yb - 2.6, '#5e5a62') + P(`M${q(x0 + i * w + w / 2 - 0.35)} ${yb}v-2.1q0.35 -0.9 0.7 0v2.1Z`, '#b8ab94')) + R(x0, yb - 3.6, x1 - x0, 0.3, '#e0d6c1') + R(x0, yb, x1 - x0, 0.25, '#6c6460', op(0.5)); };
  const face = [
    R(-24, -48.5, 14, 48.5, url(u + 'fa')), R(10, -48.5, 14, 48.5, url(u + 'fa')), R(-10, -34, 20, 34, url(u + 'fa')),
    P('M-10 -34L0 -44.5L10 -34Z', '#c9bea8'), R(-24, -48.5, 14, 48.5, stone), R(10, -48.5, 14, 48.5, stone), R(-10, -34, 20, 34, stone),
    // 段の帯
    R(-24, -19.3, 48, 0.6, '#ddd3be'), R(-24, -18.7, 48, 0.2, '#6c6460', op(0.4)), R(-24, -34.4, 48, 0.6, '#ddd3be'), R(-24, -33.8, 48, 0.2, '#6c6460', op(0.4)),
    portal(0, 10.4, 8.4, 7.2, 4, true), portal(-17, 6.6, 6.2, 5.2, 3, false), portal(17, 6.6, 6.2, 5.2, 3, false),
    kings(-21.6, 21.6, -20),
    roseW(0, -27.2, 6.3), P('M-7.8 -34H7.8V-20.4H-7.8Z', 'none', ' stroke="#a69a85" stroke-width="0.25"'),
    twin(-17, 1.7, -22, -32.4), twin(17, 1.7, -22, -32.4),
    louvre(-17, 2.1, -35.4, -46.6), louvre(17, 2.1, -35.4, -46.6),
    // 中央上の透かしの回廊と破風
    R(-10, -36.6, 20, 2.4, '#c2b6a0') + rep(12, i => lancet(-9.4 + i * 1.6, 1.0, -34.4, -36.2, '#55525e')) + R(-10, -36.9, 20, 0.35, '#e0d6c1'),
    P('M-9 -36.9L0 -44.5L9 -36.9Z', '#c4b8a1'), C(0, -40, 1.6, '#4a4a5a'), C(0, -40, 1.6, 'none', ' stroke="#a69a85" stroke-width="0.3"'),
    spots(Array.from({ length: 7 }, (_, i) => [-9 + (i + 0.5) * 9 / 7, -36.9 - (i + 0.5) * 7.6 / 7 - 0.3, 0.24]).concat(Array.from({ length: 7 }, (_, i) => [9 - (i + 0.5) * 9 / 7, -36.9 - (i + 0.5) * 7.6 / 7 - 0.3, 0.24])), '#d6cbb4'),
    R(-0.12, -47, 0.24, 2.6, '#c4b8a1'), C(0, -46.4, 0.4, '#c9bda6'),
    // 塔の上の手すりと小尖塔
    R(-24.4, -49.2, 14.8, 1, '#d9cfba') + R(9.6, -49.2, 14.8, 1, '#d9cfba') + L(rep(30, i => `M${q(-24 + i * 0.5 + (i >= 15 ? 33.5 - 7.5 : 0))} -48.3v-0.8`), '#7a7066', 0.12, op(0.6)),
    buttress(-24.4, 48.5, 2.4), buttress(-12, 48.5), buttress(10, 48.5), buttress(22, 48.5, 2.4),
    pinnacle(-23.2, -48.6, 7, 1.8), pinnacle(-11, -48.6, 6, 1.5), pinnacle(11, -48.6, 6, 1.5), pinnacle(23.2, -48.6, 7, 1.8), pinnacle(-10.9, -34.6, 5, 1.2), pinnacle(10.9, -34.6, 5, 1.2),
    spire(-17), spire(17),
    R(-24, -6, 48, 6, url(u + 'grime')), R(-24, -48.5, 14, 48.5, url(u + 'fsh')), R(-10, -34, 20, 34, url(u + 'fsh')), R(10, -48.5, 14, 48.5, url(u + 'fsh')),
  ].join('');
  // ---- 右奥へ続く身廊・袖廊・交差部の尖塔（透視） ----
  const N = (dx, h, dz) => pc(X0 + dx, h, Z0 + dz);
  let nave = '';
  nave += pg([N(7, 33, 14), N(0, 45, 14), N(0, 45, 105), N(7, 33, 105)], url(u + 'rf'));
  nave += L(rep(14, i => 'M' + pp([N(7, 33, 14 + i * 7), N(0, 45, 14 + i * 7)])), '#3a4048', 0.8, op(0.35));
  nave += pg([N(7, 14, 14), N(7, 33, 14), N(7, 33, 105), N(7, 14, 105)], '#cbbea5') + pg([N(7, 32.2, 14), N(7, 33, 14), N(7, 33, 105), N(7, 32.2, 105)], '#8a7f70');
  nave += P(rep(13, i => 'M' + pp([N(7, 18, 16.5 + i * 7), N(7, 29.5, 16.5 + i * 7), N(7, 30.5, 18.5 + i * 7), N(7, 29.5, 20.5 + i * 7), N(7, 18, 20.5 + i * 7)]) + 'Z'), '#4a4c5c');
  nave += pg([N(13, 0, 14), N(13, 14, 14), N(13, 14, 105), N(13, 0, 105)], '#c4b79e') + pg([N(13, 14, 14), N(7, 18, 14), N(7, 18, 105), N(13, 14, 105)], '#5d6470') + P(rep(13, i => 'M' + pp([N(13, 3, 16.6 + i * 7), N(13, 9.5, 16.6 + i * 7), N(13, 10.6, 18.5 + i * 7), N(13, 9.5, 20.4 + i * 7), N(13, 3, 20.4 + i * 7)]) + 'Z'), '#4a4c5c');
  // 飛び梁
  nave += rep(13, i => { const z = 14 + i * 7; const fly = []; for (let k = 0; k <= 8; k++) { const t = k / 8, dx = 16 - 9 * t, h = 24 + 6 * Math.sin(t * Math.PI * 0.5) - 1.2 * t; fly.push(N(dx, h, z)); } const fly2 = fly.map(([x, y], k) => [x, y + 1.1 * F / (Z0 + z) * (1 - k / 16)]); return pg([...fly, ...fly2.reverse()], '#b8ab93') + pg([N(15, 0, z - 0.8), N(17, 0, z - 0.8), N(17, 25, z - 0.8), N(15, 25, z - 0.8)], '#a89a84') + pg([N(17, 0, z - 0.8), N(17, 0, z + 0.8), N(17, 25, z + 0.8), N(17, 25, z - 0.8)], '#e3d8c2') + pg([N(15, 25, z - 0.8), N(16, 30, z), N(17, 25, z - 0.8)], '#d9cfba') + pg([N(17, 25, z - 0.8), N(16, 30, z), N(17, 25, z + 0.8)], '#efe6d2'); });
  // 袖廊の妻（日なた）と、交差部の尖塔
  const T0 = 82, T1 = 98, [a0, a1, a2] = [N(32, 0, T0), N(32, 0, T1), N(32, 33, T0)];
  const trans = pg([N(7, 0, T0), N(32, 0, T0), N(32, 33, T0), N(7, 33, T0)], '#b9ab93') + P('M' + pp([N(17, 8, T0), N(17, 24, T0), N(19.5, 28, T0), N(22, 24, T0), N(22, 8, T0)]) + 'Z', '#4a4c5c') + pg([N(28, 0, T0 - 1.5), N(30, 0, T0 - 1.5), N(30, 30, T0 - 1.5), N(28, 30, T0 - 1.5)], '#a89a84') + pg([N(30, 0, T0 - 1.5), N(30, 0, T0), N(30, 30, T0), N(30, 30, T0 - 1.5)], '#e3d8c2') + pg([N(7, 33, T0), N(32, 33, T0), N(32, 45, (T0 + T1) / 2), N(13, 45, (T0 + T1) / 2)], url(u + 'rf')) +
    pg([N(32, 0, T0), N(32, 33, T0), N(32, 45, (T0 + T1) / 2), N(32, 33, T1), N(32, 0, T1)], '#e6dcc6') +
    plane(a0, a1, a2, 16, 33, C(8, -25, 4.4, '#4a4c5c') + C(8, -25, 4.4, 'none', ' stroke="#b8ac95" stroke-width="0.5"') + L(rep(8, i => { const a = i * Math.PI / 4; return `M${q(8 + Math.cos(a) * 1.2)} ${q(-25 + Math.sin(a) * 1.2)}L${q(8 + Math.cos(a) * 4.2)} ${q(-25 + Math.sin(a) * 4.2)}`; }), '#b8ac95', 0.35) +
      arch(5.5, 5, 0, -6, 4, '#6e6560') + arch(6.3, 3.4, 0, -5.6, 2.8, '#3e2e26') + R(0, -33, 1.6, 33, '#cfc4ad') + R(14.4, -33, 1.6, 33, '#f0e8d6') + R(0, -15, 16, 0.5, '#bdb19b'));
  const [fx, fy] = N(0, 45, 90), fs = F / (Z0 + 90);
  const fleche = `<g transform="translate(${q(fx)} ${q(fy)}) scale(${f4(fs)})">` + R(-2.2, -9, 4.4, 9, '#5d636e') + rep(3, i => lancet(-1.9 + i * 1.3, 0.9, -1, -7.4, '#2c2f3a')) + P('M-2.4 -9L0 -48L2.4 -9Z', '#6a707a') + P('M0 -48L2.4 -9H0.6Z', '#a9a9a4') + R(-0.08, -51, 0.16, 3, '#6a707a') + '</g>';
  // 南の塔の側面（日なた）
  const tw = plane(N(24, 0, 0), N(24, 0, 14), N(24, 48.5, 0), 14, 48.5,
    R(0, -48.5, 14, 48.5, '#e2d7c1') + R(0, -48.5, 14, 48.5, stone) + R(0, -19.3, 14, 0.6, '#f0e8d6') + R(0, -34.4, 14, 0.6, '#f0e8d6') +
    lancet(4.2, 2.0, -22, -32, '#4a4c5c') + lancet(7.8, 2.0, -22, -32, '#4a4c5c') + lancet(4, 2.2, -35.4, -46.6, '#3c3e4c') + lancet(7.8, 2.2, -35.4, -46.6, '#3c3e4c') + R(12, -48.5, 2, 48.5, '#c9bea8') + R(0, -6, 14, 6, url(u + 'grime')));
  const cath = nave + trans + fleche + tw + at(Z0, X0, face);
  // ---- 広場を囲む家（正面は局所座標 m、x0 から右へ） ----
  const WALL = ['#d8c7a4', '#cdb08e', '#e0d3b8', '#c9a58c', '#bfb4a2', '#d6b996'], SHUT = ['#5d6b5a', '#7a4a3c', '#55606e', '#6b5a44'];
  const house = (x0, w, h, k, Z) => {
    const g = w * 0.62, wc = WALL[k % 6], tim = k % 3 === 1, stp = k % 3 === 2, top = -h - g;
    const gable = stp ? `M${x0} 0V${-h}` + rep(4, i => `H${q(x0 + w * (i + 1) / 9)}V${q(-h - g * (i + 1) / 4.4)}`) + `H${q(x0 + w - w * 4 / 9)}` + rep(4, i => `V${q(-h - g * (4 - i) / 4.4 + g / 4.4)}H${q(x0 + w - w * (3 - i) / 9)}`) + `V0Z` : `M${x0} 0V${-h}L${q(x0 + w / 2)} ${q(top)}L${x0 + w} ${-h}V0Z`;
    const floors = Math.floor((h - 3.6) / 3.3), nw = w > 8.5 ? 3 : 2;
    let win = '', fr = '', shut = '', sill = '';
    for (let f = 0; f < floors; f++) for (let i = 0; i < nw; i++) {
      const wx = x0 + w * (i + 0.5) / nw - 0.65, wy = -4.6 - f * 3.3 - 2.1;
      win += `M${q(wx)} ${q(wy)}h1.3v2.1h-1.3Z`; fr += `M${q(wx + 0.65)} ${q(wy)}v2.1M${q(wx)} ${q(wy + 0.9)}h1.3`;
      if (!tim) shut += `M${q(wx - 0.55)} ${q(wy)}h0.5v2.1h-0.5ZM${q(wx + 1.35)} ${q(wy)}h0.5v2.1h-0.5Z`;
      sill += `M${q(wx - 0.15)} ${q(wy + 2.1)}h1.6v0.18h-1.6Z`;
    }
    const gw = stp ? '' : `M${q(x0 + w / 2 - 0.5)} ${q(-h - 2.6)}h1v1.5h-1Z`;
    const beams = tim ? L(rep(floors + 1, f => `M${x0} ${q(-3.6 - f * 3.3)}h${w}`) + rep(nw * 2 + 1, i => `M${q(x0 + i * w / (nw * 2))} -3.6V${-h}`) + rep(floors, f => `M${x0} ${q(-3.6 - f * 3.3)}l1.4 -3.3M${x0 + w} ${q(-3.6 - f * 3.3)}l-1.4 -3.3`) + `M${x0} ${-h}L${q(x0 + w / 2)} ${q(top)}L${x0 + w} ${-h}M${q(x0 + w / 2)} ${q(top)}V${-h}`, '#4a3a30', 0.32) : '';
    const shop = k % 2 ? R(x0 + 0.8, -3.2, w * 0.45, 2.8, '#3a3434') + R(x0 + 0.8, -3.4, w * 0.45, 0.3, '#8a7a66') + R(x0 + w - 2.4, -2.8, 1.4, 2.8, '#4a3428') : roundArch(x0 + 0.8, w * 0.38, 0, -2.2, '#3a3434') + roundArch(x0 + w * 0.55, w * 0.38, 0, -2.2, '#3a3434');
    const roof = P(`M${q(x0 - 0.5)} ${-h + 0.4}L${q(x0 + w / 2)} ${q(top - 0.7)}L${q(x0 + w + 0.5)} ${-h + 0.4}Z`, k % 2 ? '#8a5444' : '#6e5a54');
    const chim = R(x0 + w * 0.72, top + g * 0.25 - 2.4, 0.9, 2.6, '#8a6a58');
    return (stp ? '' : roof) + chim + P(gable, wc) + P(gable, url(u + 'hw')) + beams + P(win, url(u + 'wg')) + L(fr, '#d9d0bf', 0.12) + (shut ? P(shut, SHUT[k % 4]) : '') + P(sill, '#efe6d4') + (gw ? P(gw, '#3e4250') : '') + shop +
      R(x0 + w - 0.35, top + g, 0.35, h - g + g, '#000', op(0.08)) + R(x0, -0.5, w, 0.5, '#000', op(0.12));
  };
  const row = (Z, xs, ws, hs, k0) => { let s = '', x = xs; ws.forEach((w, i) => { s += house(x, w, hs[i], k0 + i, Z); x += w; }); return s; };
  const side = (Z, Xr, h, d = 10, c = '#e6d4b2') => pg([pc(Xr, h, Z), pc(Xr, h, Z + d), pc(Xr - 4, h + 5, Z + d), pc(Xr - 4, h + 5, Z)], '#7a5246') +
    plane(pc(Xr, 0, Z), pc(Xr, 0, Z + d), pc(Xr, h, Z), d, h, R(0, -h, d, h, c) + R(0, -h, d, h, url(u + 'hw')) + P(rep(Math.floor((h - 3.6) / 3.3), f => rep(3, i => `M${q(1.2 + i * 3)} ${q(-4.6 - f * 3.3 - 2.1)}h1.3v2.1h-1.3Z`)), url(u + 'wg')) + R(0.8, -3, 2.2, 3, '#3a3434') + R(5.5, -2.6, 1.3, 2.6, '#4a3428'));
  const XL = (0 - VX) / (F / 78) - 2, XR = (1150 - VX) / (F / 84);
  const leftHouses = side(78, XL + 44, 15, 9) + at(78, XL, row(78, 0, [8.5, 9.5, 7, 10, 9], [16, 13, 17, 14, 15], 0));
  const rightHouses = at(84, XR, row(84, 0, [8, 9.5, 7.5, 10, 9, 8], [12, 15, 13, 16, 13, 15], 3));
  // ---- 広場：石畳、影、人、市場、井戸、荷車 ----
  let cobble = '';
  for (let i = 0; i < 30; i++) { const Z = 140 * 0.885 ** i, y = 630 + 1.6 * F / Z, s = F / Z; cobble += `<path d="M-20 ${q(y)}H1620" stroke="#5e554c" stroke-width="${q(Math.max(0.5, s * 0.025))}" stroke-dasharray="${q(s * 0.3)} ${q(s * 0.05)} ${q(s * 0.22)} ${q(s * 0.05)}" stroke-dashoffset="${q(rnd(i) * 40)}" opacity="${q(0.22 - i * 0.004)}"/>`; }
  const square = R(-20, 640, 1640, 270, url(u + 'sq')) + R(0, 640, 1600, 260, '#000', ` filter="url(#${u}nz)"`) + cobble + L(rep(9, i => 'M' + pp([pc(-60 + i * 12, 0, 140), pc(-60 + i * 12, 0, 4)])), '#5e554c', 1, op(0.12)) +
    pg([[612, 642], [1030, 642], [880, 690], [470, 690]], '#2e2a36', op(0.2)) + pg([[1150, 650], [1620, 650], [1620, 690], [1060, 690]], '#2e2a36', op(0.18)) + pg([[-20, 652], [590, 652], [520, 668], [-20, 668]], '#2e2a36', op(0.1));
  const stall = (x, y, s, c) => G(x, y, s, R(-40, -46, 3, 46, '#4a3a2c') + R(37, -46, 3, 46, '#4a3a2c') + P('M-48 -46L-40 -60H40L48 -46Q0 -40 -48 -46Z', c) + P('M-48 -46L-40 -60H-24L-30 -45Z', '#efe6d4', op(0.85)) + P('M-12 -60H8L6 -43.4Q-3 -43 -14 -43.6Z', '#efe6d4', op(0.85)) + P('M24 -60H40L48 -46Q40 -44.6 30 -44Z', '#efe6d4', op(0.85)) +
    R(-38, -20, 76, 5, '#6a5040') + R(-36, -15, 4, 15, '#4a3a2c') + R(32, -15, 4, 15, '#4a3a2c') + spots(Array.from({ length: 12 }, (_, i) => [-32 + i * 5.6, -22 - 3 * rnd(i + x), 2.6]), ['#b8643a', '#7a8a3a', '#c9a24a'][Math.floor(rnd(x) * 3)]) + R(-10, -10, 14, 10, '#7a5a40') + E(-3, -10, 7, 2, '#5a4030'));
  const well = G(470, 704, 1, E(0, 0, 46, 10, '#5a5254') + R(-46, -26, 92, 26, '#b9ad98') + R(24, -26, 22, 26, '#d9cfbc') + E(0, -26, 46, 10, '#cfc4b0') + E(0, -26, 38, 7, '#3c3a40') + R(-30, -86, 6, 60, '#5a4a3c') + R(24, -86, 6, 60, '#5a4a3c') + R(-36, -90, 72, 6, '#4a3a2c') + R(-2, -84, 4, 30, '#3a2e26') + E(0, -52, 7, 5, '#6a5040') +
    L('M-46 -8H46M-46 -17H46', '#8a7e6e', 1.2, op(0.6)));
  const cart = G(1230, 722, 0.9, K.horse(60, 0, 0.62, '#4a3a2e', false) + R(-90, -50, 120, 30, '#6a5040') + R(-90, -54, 120, 5, '#8a6a50') + L('M30 -36L70 -34', '#3a2e26', 3) + C(-40, -12, 18, 'none', ' stroke="#3a2e26" stroke-width="4"') + L('M-40 -30V6M-58 -12H-22', '#3a2e26', 2) + R(-80, -74, 40, 24, '#b8a07a') + R(-30, -70, 30, 20, '#9a7a56'));
  const ppl = crowd([[150, 690, 0], [176, 692, 2], [300, 686, 5], [332, 688, 1], [560, 672, 0], [585, 674, 2], [620, 680, 6], [700, 662, 1], [722, 664, 0], [860, 668, 2], [884, 670, 0], [1000, 664, 1], [1040, 676, 5], [1080, 666, 2], [1340, 690, 0], [1366, 688, 2], [760, 700, 1], [1150, 700, 0]], 44, ['#4a3a34', '#6a5a4a', '#3e4652', '#7a4a3e', '#5a5a44'], [-0.25, 0.1], '#e8dcc6') + crowd([[90, 790, 1], [122, 796, 6], [1400, 800, 1], [1430, 796, 0]], 86, ['#3e3430', '#5a4a40'], [-0.25, 0.08], '#e8dcc6');
  const pigeons = spots([[820, 760, 2], [832, 758, 2.1], [846, 762, 2], [600, 778, 2.1], [612, 776, 2]], '#5a5658');
  const flock = birds([[660, 120, 0.9], [690, 104, 0.8], [716, 126, 0.7], [1210, 260, 0.7], [1234, 248, 0.6]], '#4a4650');
  const fore = tree2(1560, 900, 420, { d: '#34442e', m: '#4a5e3c', l: '#728a56', w: 0.55, shadow: false });
  return cath + square + rightHouses + leftHouses + stall(160, 676, 1, '#9a4a3c') + stall(300, 672, 0.95, '#4f6a7a') + well + cart + ppl + pigeons + flock + fore;
}

HD['cathedral'] = {
  name: 'ゴシックの大聖堂',
  o: {
    ground: 'city', far: 'hills', hz: 642, seed: 12,
    defs: u => lgb(`${u}fa`, 0, 0, 0.3, 1, [[0, '#d6cbb4'], [0.6, '#c3b7a0'], [1, '#aa9e88']]) +
      pat(`${u}st`, 2.4, 1.2, R(0, 1.16, 2.4, 0.05, '#6e6458', op(0.35)) + R(0, 0.56, 2.4, 0.05, '#6e6458', op(0.35)) + R(1.2, 0, 0.05, 0.56, '#6e6458', op(0.3)) + R(0.3, 0.6, 0.05, 0.56, '#6e6458', op(0.3)) + R(0.4, 0, 0.8, 0.56, '#fff', op(0.05)) + R(1.4, 0.6, 0.7, 0.56, '#000', op(0.04))) +
      lgb(`${u}grime`, 0, 0, 0, 1, [[0, '#5a5048', 0], [1, '#5a5048', 0.3]]) + lgb(`${u}fsh`, 0, 0, 1, 0, [[0, '#2a2a3a', 0.16], [1, '#2a2a3a', 0]]) +
      rgb(`${u}gl`, 0.5, 0.5, 0.5, [[0, '#6a4e6e'], [0.5, '#3e4466'], [1, '#2c3048']]) +
      lgb(`${u}rf`, 0, 0, 1, 1, [[0, '#6a727e'], [1, '#4a525e']]) +
      lgb(`${u}hw`, 0, 0, 0, 1, [[0, '#fff', 0.12], [0.6, '#fff', 0], [1, '#3a3030', 0.18]]) +
      lgb(`${u}wg`, 0, 0, 0, 1, [[0, '#8a9aac'], [0.4, '#4a5264'], [1, '#2e3440']]) +
      lgu(`${u}sq`, 0, 640, 0, 900, [[0, '#a79e90'], [0.3, '#b9ae9c'], [1, '#8a8072']]) + noiseDef(u, 'nz', '0.05 0.16', 0.55, [0.2, 0.18, 0.16]),
  },
  draw: cathedralScene,
};

/* ---------- 中国の宮殿の門（-776〜1905）昼。朱の城台に重層の門楼、堀と石橋、広場 ---------- */
// 正面から見た反りのある屋根（入母屋・寄棟）。yE 軒の線、wE 軒の幅、yT 棟、wT 棟の長さ、curl 軒先の反り
function cnRoof(u, k, cx, yE, wE, yT, wT, curl, top = true) {
  const dx = (wE - wT) / 2, dy = yE - yT, L0 = [cx - wE / 2, yE - curl], R0 = [cx + wE / 2, yE - curl];
  const d = `M${q(cx - wT / 2)} ${q(yT)}H${q(cx + wT / 2)}Q${q(cx + wT / 2 + dx * 0.42)} ${q(yE - dy * 0.12)} ${q(R0[0])} ${q(R0[1])}Q${q(cx + wE / 2 - wE * 0.07)} ${q(yE + 4)} ${q(cx + wE / 2 - wE * 0.2)} ${q(yE + 6)}H${q(cx - wE / 2 + wE * 0.2)}Q${q(cx - wE / 2 + wE * 0.07)} ${q(yE + 4)} ${q(L0[0])} ${q(L0[1])}Q${q(cx - wT / 2 - dx * 0.42)} ${q(yE - dy * 0.12)} ${q(cx - wT / 2)} ${q(yT)}Z`;
  const eaveLine = `M${q(L0[0])} ${q(L0[1])}Q${q(cx - wE / 2 + wE * 0.07)} ${q(yE + 4)} ${q(cx - wE / 2 + wE * 0.2)} ${q(yE + 6)}H${q(cx + wE / 2 - wE * 0.2)}Q${q(cx + wE / 2 - wE * 0.07)} ${q(yE + 4)} ${q(R0[0])} ${q(R0[1])}`;
  // 軒先の瓦（丸）を軒の線にそって並べる
  const ends = []; for (let i = 0; i <= 64; i++) { const t = i / 64, x = cx - wE / 2 + wE * t, e = Math.abs(t - 0.5) * 2, y = yE + 6 - (e > 0.6 ? ((e - 0.6) / 0.4) ** 2 * (curl + 6) : 0); ends.push([x, y + 1, 2.6]); }
  const hips = `M${q(cx - wT / 2)} ${q(yT)}Q${q(cx - wT / 2 - dx * 0.42)} ${q(yE - dy * 0.12)} ${q(L0[0])} ${q(L0[1])}M${q(cx + wT / 2)} ${q(yT)}Q${q(cx + wT / 2 + dx * 0.42)} ${q(yE - dy * 0.12)} ${q(R0[0])} ${q(R0[1])}`;
  const charms = rep(5, i => { const t = 0.55 + i * 0.085; const bx = (1 - t) ** 2 * (cx - wT / 2) + 2 * (1 - t) * t * (cx - wT / 2 - dx * 0.42) + t * t * L0[0], by = (1 - t) ** 2 * yT + 2 * (1 - t) * t * (yE - dy * 0.12) + t * t * L0[1]; return C(bx, by - 6, 2.6, '#3a4644') + C(2 * cx - bx, by - 6, 2.6, '#3a4644'); });
  return `<clipPath id="${u}rc${k}"><path d="${d}"/></clipPath>` + P(d, url(u + 'roof')) + `<g clip-path="url(#${u}rc${k})">` + R(cx - wE / 2, yT, wE, dy + 10, url(u + 'tiles')) + R(cx - wE / 2, yT, wE, dy + 10, url(u + 'rsh')) + '</g>' +
    L(eaveLine, '#2c3836', 4) + spots(ends, '#5f7470') + L(eaveLine, '#a9bab2', 1.2, ' transform="translate(0 -3)" opacity="0.6"') +
    L(hips, '#33403e', 7, ' stroke-linecap="round"') + L(hips, '#8fa29a', 1.5, ' transform="translate(1.5 -2)" opacity="0.5"') + charms +
    (top ? R(cx - wT / 2 - 10, yT - 12, wT + 20, 14, '#33403e') + R(cx - wT / 2 - 10, yT - 12, wT + 20, 3, '#7f948c') +
      rep(2, i => { const s = i ? 1 : -1, x = cx + s * (wT / 2 + 4); return P(`M${q(x - 12 * s)} ${q(yT + 2)}V${q(yT - 26)}Q${q(x - 10 * s)} ${q(yT - 44)} ${q(x + 8 * s)} ${q(yT - 40)}Q${q(x - 2 * s)} ${q(yT - 32)} ${q(x + 6 * s)} ${q(yT - 22)}Q${q(x + 12 * s)} ${q(yT - 10)} ${q(x + 4 * s)} ${q(yT + 2)}Z`, '#3a4846'); }) : '');
}
function chinaGateScene(u) {
  // 城台（朱の壁）と3つの門の通路
  const tunnel = (x, w, sp) => {
    const r = w / 2;
    return roundArch(x, w, 640, sp, '#1f1716') + roundArch(x + w * 0.2, w * 0.6, 640, sp + r * 0.35, url(u + 'tun')) +
      R(x + w * 0.2, 600, w * 0.6, 40, '#5a3e30', op(0.6)) + roundArch(x + w * 0.38, w * 0.24, 628, sp + r * 0.95, '#f4ead0') + R(x + w * 0.3, 628, w * 0.4, 12, '#c9b89a', op(0.7)) + crowd([[x + w * 0.47, 626, 0], [x + w * 0.55, 626, 1]], 7, ['#3a2e2a']) +
      P(`M${q(x + 3)} 640V${q(sp)}L${q(x + w * 0.2)} ${q(sp + r * 0.35)}V634Z`, '#7a2a22') + P(`M${q(x + w - 3)} 640V${q(sp)}L${q(x + w * 0.8)} ${q(sp + r * 0.35)}V634Z`, '#5e1f1a') +
      spots(Array.from({ length: 12 }, (_, i) => [x + 6 + (i % 3) * w * 0.045, sp + 14 + Math.floor(i / 3) * 16, 1.3]), '#c9a24a') +
      P(`M${q(x - 6)} 640V${q(sp)}A${q(r + 6)} ${q(r + 6)} 0 0 1 ${q(x + w + 6)} ${q(sp)}V640H${q(x + w)}V${q(sp)}A${q(r)} ${q(r)} 0 0 0 ${q(x)} ${q(sp)}V640Z`, '#b9a98e');
  };
  const wall = `<g id="${u}wall">` + R(300, 432, 1000, 208, url(u + 'rw')) + R(300, 432, 1000, 208, url(u + 'rlt')) +
    L(rep(14, i => `M300 ${450 + i * 13}H1300`), '#6e261e', 1, op(0.1)) + L(rep(40, i => { const x = 310 + rnd(i * 3) * 980, y = 440 + rnd(i * 7) * 120; return `M${q(x)} ${q(y)}v${q(20 + 60 * rnd(i))}`; }), '#5a1e18', 3, op(0.08)) + blob(800, 540, 500, 90, 26, 20, 50, 77, '#c26a58', op(0.06)) +
    tunnel(742, 116, 568) + tunnel(582, 76, 590) + tunnel(942, 76, 590) +
    R(296, 604, 1008, 36, '#c7bba4') + R(296, 604, 1008, 4, '#efe6d4') + R(296, 620, 1008, 3, '#8a8070', op(0.6)) + L(rep(25, i => `M${300 + i * 42} 608V638`), '#8a8070', 1, op(0.35)) +
    R(292, 416, 1016, 18, '#8c8478') + P(rep(42, i => `M${q(296 + i * 24.2)} 416v-12h14v12Z`), '#8c8478') + R(292, 430, 1016, 4, '#5a524a', op(0.5)) + R(292, 403, 1016, 2, '#c9c0b0', op(0.5)) +
    R(300, 434, 1000, 22, '#3a1c18', op(0.25)) + '</g>';
  // 門楼：基壇の手すり、柱、格子、梁、ますぐみ、二重の屋根
  const cols = (x0, x1, y0, y1, n, w) => rep(n, i => { const x = x0 + (x1 - x0) * i / (n - 1); return R(x - w / 2, y0, w, y1 - y0, url(u + 'col')); });
  const lattice = (x0, x1, y0, y1, n) => { const bw = (x1 - x0) / n; return R(x0, y0, x1 - x0, y1 - y0, '#2c1a18') + rep(n, i => R(x0 + i * bw + 4, y0 + 6, bw - 8, (y1 - y0) * 0.62, url(u + 'lat')) + R(x0 + i * bw + 4, y0 + 8 + (y1 - y0) * 0.62, bw - 8, (y1 - y0) * 0.3 - 10, '#7a2c22')); };
  const beam = (x0, x1, y, h) => R(x0, y, x1 - x0, h, url(u + 'bm')) + R(x0, y, x1 - x0, 2, '#e8dcc0', op(0.5));
  const tower =
    R(410, 398, 780, 18, '#d6cfc0') + L(rep(40, i => `M${414 + i * 19.4} 400V414`), '#9a9284', 2) + R(410, 396, 780, 4, '#f0ebe0') + R(400, 414, 800, 4, '#8a8274', op(0.5)) +
    lattice(450, 1150, 330, 398, 9) + cols(450, 1150, 330, 398, 10, 13) + beam(436, 1164, 316, 16) + R(430, 302, 740, 15, url(u + 'dg')) + R(436, 330, 728, 40, '#1a1010', op(0.35)) +
    cnRoof(u, 1, 800, 296, 960, 244, 600, 22, false) +
    lattice(540, 1060, 206, 252, 7) + cols(540, 1060, 206, 252, 8, 11) + R(530, 244, 540, 10, '#d6cfc0') + L(rep(28, i => `M${534 + i * 19.4} 245V253`), '#9a9284', 1.6) + beam(528, 1072, 194, 13) + R(520, 182, 560, 13, url(u + 'dg')) + R(528, 206, 544, 26, '#1a1010', op(0.35)) +
    cnRoof(u, 2, 800, 176, 860, 102, 480, 26, true);
  // 城壁の続き（灰色のれんが）と、向こうの屋根・木
  const sideWall = (x0, x1) => R(x0, 470, x1 - x0, 170, url(u + 'gw')) + R(x0, 470, x1 - x0, 170, url(u + 'brick')) + P(rep(Math.floor((x1 - x0) / 26), i => `M${q(x0 + 4 + i * 26)} 472v-14h16v14Z`), '#8a8478') + R(x0, 470, x1 - x0, 5, '#5a544c', op(0.4)) + R(x0, 600, x1 - x0, 40, '#7a746a', op(0.25));
  const beyond = `<g opacity="0.8">` + blob(150, 440, 160, 30, 30, 18, 34, 3, '#5d7056') + blob(1460, 436, 170, 30, 30, 18, 34, 9, '#5d7056') + '</g>' +
    `<g opacity="0.55">` + P('M1160 420Q1180 396 1210 392H1450Q1480 396 1500 420Z', '#58605c') + R(1220, 420, 220, 40, '#8a4a3e') + P('M80 430Q100 408 126 404H300Q326 408 346 430Z', '#58605c') + R(130, 430, 170, 30, '#8a4a3e') + '</g>';
  const turret = x => R(x - 40, 420, 80, 50, '#8a4a3e') + cnRoof(u, 3 + x, x, 418, 140, 390, 60, 8, true);
  // 旗（文字なし）
  const banner = (x, y, h, c, s = 1) => R(x - 1.5, y - h, 3, h, '#4a3a30') + P(`M${x} ${y - h + 4}Q${x + 22 * s} ${y - h}${' '}${x + 40 * s} ${y - h + 8}Q${x + 30 * s} ${y - h + 22} ${x + 44 * s} ${y - h + 34}Q${x + 22 * s} ${y - h + 30} ${x} ${y - h + 40}Z`, c) + P(`M${x} ${y - h + 4}Q${x + 22 * s} ${y - h} ${x + 40 * s} ${y - h + 8}L${x + 36 * s} ${y - h + 12}Q${x + 20 * s} ${y - h + 6} ${x} ${y - h + 10}Z`, '#fff', op(0.25));
  const BC = ['#a8382c', '#c9a23a', '#3a5a7a', '#2e2a2a', '#4e7a5a'];
  const banners = banner(318, 404, 70, BC[0]) + banner(368, 404, 70, BC[1]) + banner(1236, 404, 70, BC[2]) + banner(1286, 404, 70, BC[0]) + rep(4, i => banner(40 + i * 70, 458, 44, BC[(i + 2) % 5], 0.8)) + rep(4, i => banner(1330 + i * 70, 458, 44, BC[(i + 3) % 5], 0.8));
  // 堀と石橋
  const moat = R(-20, 650, 1640, 36, url(u + 'mw')) + mirror(u, 646, `${u}wall`, 0.5) + L(rep(10, i => `M${q(rnd(i) * 1600)} ${q(656 + i * 2.8)}h${q(40 + 80 * rnd(i + 2))}`), '#e9f0ee', 1, op(0.35)) + R(-20, 648, 1640, 4, '#6e6a62') + R(-20, 684, 1640, 6, '#c9c0ae') + R(-20, 684, 1640, 2, '#f2ece0');
  const bridge = (cx, wf, wn) => P(`M${cx - wf / 2} 640L${cx - wn / 2} 688H${cx + wn / 2}L${cx + wf / 2} 640Z`, '#d9d2c4') + P(`M${cx - wf / 2} 640L${cx - wn / 2} 688H${cx - wn / 2 + 6}L${cx - wf / 2 + 4} 640Z`, '#eee8dc') + P(`M${cx + wf / 2} 640L${cx + wn / 2} 688H${cx + wn / 2 - 6}L${cx + wf / 2 - 4} 640Z`, '#b9b1a2') +
    rep(2, s => { const x0 = s ? cx + wf / 2 : cx - wf / 2, x1 = s ? cx + wn / 2 : cx - wn / 2; return L(`M${x0} 632L${x1} 676`, '#e4ddd0', 3) + rep(5, i => { const t = i / 4, x = x0 + (x1 - x0) * t, y = 640 + 48 * t; return R(x - 1.5 - t, y - 10 - 8 * t, 3 + 2 * t, 10 + 8 * t, '#ece6da') + R(x - 2 - t, y - 13 - 9 * t, 4 + 2 * t, 3, '#f6f2ea'); }); });
  // 広場の敷石
  const pc = cam(800, 560, 1000, 1.6);
  let grid = ''; for (let X = -40; X <= 40; X += 3) grid += 'M' + pp([pc(X, 0, 12.8), pc(X, 0, 5)]);
  for (let Z = 12.8; Z > 5; Z /= 1.09) grid += 'M' + pp([pc(-60, 0, Z), pc(60, 0, Z)]);
  const plaza = R(-20, 688, 1640, 220, url(u + 'pz')) + P('M760 688L840 688L980 900H620Z', '#d9d0bf', op(0.55)) + L(grid, '#6e6658', 1, op(0.16)) + L('M760 688L620 900M840 688L980 900', '#f4eee2', 2, op(0.6)) +
    pg([[300, 690], [1300, 690], [1180, 720], [180, 720]], '#2c2830', op(0.1));
  // 石の獅子（台座の上、正面向きの影絵）
  const lion = (x, y, s, fl) => G(x, y, s, R(-30, -40, 60, 40, '#a9a294') + R(-34, -46, 68, 8, '#c9c2b4') + R(14, -40, 16, 40, '#cfc8ba') +
    P('M-22 -46V-80Q-24 -104 -8 -112Q6 -120 18 -108Q28 -96 24 -80L22 -60Q26 -52 20 -46Z', '#5e5a52') + C(2, -104, 16, '#5e5a52') + spots([[-8, -112, 5], [8, -116, 5], [16, -106, 5], [-12, -100, 5], [12, -96, 4]], '#4a463f') + P('M0 -98Q8 -94 16 -100L18 -88Q8 -84 0 -88Z', '#7a766c', op(0.6)), fl);
  // 木：左の柳、右の松
  const willow = (x, y, h) => P(`M${x - 9} ${y}Q${x - 4} ${q(y - h * 0.3)} ${x - 14} ${q(y - h * 0.62)}L${x + 2} ${q(y - h * 0.62)}Q${x + 8} ${q(y - h * 0.3)} ${x + 9} ${y}Z`, '#4a3c30') + L(`M${x - 8} ${q(y - h * 0.6)}Q${x - 40} ${q(y - h * 0.82)} ${x - 80} ${q(y - h * 0.9)}M${x} ${q(y - h * 0.6)}Q${x + 20} ${q(y - h * 0.86)} ${x + 70} ${q(y - h)}M${x - 4} ${q(y - h * 0.6)}Q${x - 10} ${q(y - h * 0.9)} ${x} ${q(y - h * 1.02)}`, '#4a3c30', 7) +
    blob(x - 10, y - h * 0.92, 120, 40, 26, 14, 26, 31, '#5a7040') +
    rep(3, k => L(rep(40, i => { const sx = x - 150 + i * 7.5 + 4 * k, sy = y - h * (0.8 + 0.2 * Math.sin(i / 40 * Math.PI)) + 12 * rnd(i + k * 50), l = h * (0.3 + 0.32 * rnd(i + 3 + k * 9)); return `M${q(sx)} ${q(sy)}q${q(-6 + 4 * rnd(i))} ${q(l * 0.5)} ${q(-4 + 8 * rnd(i + 1))} ${q(l)}`; }), ['#4e6838', '#7f9a58', '#aac080'][k], 3.2 - k * 0.6, op(0.85)));
  const cpine = (x, y, h) => P(`M${x - 10} ${y}Q${x - 30} ${q(y - h * 0.4)} ${x + 2} ${q(y - h * 0.7)}Q${x + 22} ${q(y - h * 0.9)} ${x} ${q(y - h)}L${x + 10} ${q(y - h)}Q${x + 34} ${q(y - h * 0.88)} ${x + 14} ${q(y - h * 0.68)}Q${x - 14} ${q(y - h * 0.4)} ${x + 10} ${y}Z`, '#4a3a2e') + L(`M${x - 8} ${q(y - h * 0.45)}Q${x - 50} ${q(y - h * 0.5)} ${x - 90} ${q(y - h * 0.48)}M${x + 14} ${q(y - h * 0.72)}Q${x + 60} ${q(y - h * 0.74)} ${x + 100} ${q(y - h * 0.7)}`, '#4a3a2e', 7) +
    [[-90, 0.5, 62], [100, 0.72, 66], [4, 1.0, 58], [-34, 0.8, 50], [54, 0.9, 44]].map(([dx, k, w], i) => blob(x + dx, y - h * k - 8, w, 14, 18, 7, 13, i * 13 + x, '#2c3f2e') + blob(x + dx + 6, y - h * k - 15, w * 0.8, 8, 14, 5, 9, i * 17 + x, '#466244') + blob(x + dx + 14, y - h * k - 19, w * 0.5, 5, 10, 3, 6, i * 19 + x, '#6f8a5c')).join('');
  // 人：役人、兵、騎馬、輿
  const sedan = (x, y, s) => G(x, y, s, R(-26, -62, 52, 40, '#7a2c22') + P('M-30 -62L0 -76L30 -62Z', '#3a4644') + R(-18, -54, 36, 22, '#c9a24a', op(0.5)) + L('M-70 -36H70', '#4a3a30', 4) + fig(-56, 0, 40, '#3a3236', 1) + fig(-34, 0, 40, '#3a3236', 1) + fig(36, 0, 40, '#3a3236', 1) + fig(58, 0, 40, '#3a3236', 1));
  const ppl = crowd([[700, 712, 0], [722, 716, 2], [880, 708, 0], [905, 712, 0], [520, 700, 6], [548, 702, 6], [1060, 700, 6], [1088, 702, 6], [790, 650, 0], [808, 652, 0], [612, 652, 1], [966, 650, 0]], 30, ['#2f3a52', '#7a2c22', '#3a3a3a', '#5a4a3a', '#2e4a44'], [-0.3, 0.1], '#e8d8bc') +
    crowd([[300, 760, 0], [330, 764, 2], [1250, 770, 0], [1280, 766, 1]], 52, ['#2f3a52', '#7a2c22', '#4a3a30'], [-0.3, 0.1], '#e8d8bc') +
    K.horse(1110, 742, 0.42, '#3a2e28', true, true) + K.horse(1170, 748, 0.42, '#4a3a30', true, true) + sedan(470, 752, 0.9);
  const flock = birds([[620, 80, 0.9], [650, 66, 0.8], [676, 84, 0.7], [1000, 60, 0.7], [1030, 74, 0.8], [1240, 150, 0.6]], '#2e2a2e');
  return beyond + sideWall(-20, 300) + sideWall(1300, 1620) + turret(110) + turret(1490) + wall + tower + banners + moat + bridge(800, 116, 150) + bridge(620, 76, 100) + bridge(980, 76, 100) + plaza +
    lion(690, 716, 0.62, false) + lion(910, 716, 0.62, true) + ppl + willow(110, 860, 420) + cpine(1500, 880, 360) + flock;
}

HD['china-gate'] = {
  name: '中国の宮殿の門',
  o: {
    ground: 'city', far: 'mountains', hz: 600, seed: 7,
    defs: u => lgu(`${u}rw`, 0, 432, 0, 640, [[0, '#a8493a'], [0.5, '#9a4134'], [1, '#86372d']]) + lgu(`${u}rlt`, 300, 0, 1300, 0, [[0, '#2a1010', 0.18], [0.6, '#fff0d8', 0], [1, '#fff0d8', 0.12]]) +
      lgb(`${u}tun`, 0, 0, 0, 1, [[0, '#120c0c'], [1, '#3e2a24']]) +
      lgb(`${u}col`, 0, 0, 1, 0, [[0, '#5e1e18'], [0.5, '#a33a2e'], [0.8, '#c9584a'], [1, '#8a2e24']]) +
      pat(`${u}lat`, 8, 8, R(0, 0, 8, 8, '#3a2220') + R(0, 0, 8, 1.4, '#b0473a') + R(0, 0, 1.4, 8, '#b0473a')) +
      lgb(`${u}bm`, 0, 0, 0, 1, [[0, '#3f6a72'], [0.5, '#2f5a56'], [1, '#24423f']]) +
      pat(`${u}dg`, 26, 15, R(0, 0, 26, 15, '#1f2a2a') + R(3, 8, 20, 6, '#3f6a66') + R(8, 3, 10, 5, '#35586e') + R(11, 0, 4, 3, '#3f6a66') + C(13, 10, 1.4, '#c9a24a') + R(3, 8, 20, 1, '#9cc0b4', op(0.5))) +
      lgb(`${u}roof`, 0, 0, 0, 1, [[0, '#2f3b3a'], [0.55, '#4a5e5a'], [1, '#7a908a']]) +
      pat(`${u}tiles`, 7, 10, R(0, 0, 2.2, 10, '#1c2524', op(0.45)) + R(4.2, 0, 1.2, 10, '#c3d2cb', op(0.22))) +
      lgb(`${u}rsh`, 0, 0, 1, 0, [[0, '#1a2020', 0.25], [0.55, '#fff', 0], [1, '#fff8e8', 0.12]]) +
      lgu(`${u}gw`, 0, 470, 0, 640, [[0, '#9a948a'], [1, '#7e786e']]) +
      pat(`${u}brick`, 24, 10, R(0, 9, 24, 1, '#4a463e', op(0.3)) + R(12, 0, 1, 5, '#4a463e', op(0.25)) + R(0, 4.5, 24, 1, '#4a463e', op(0.3)) + R(0, 5, 1, 4.5, '#4a463e', op(0.25))) +
      lgu(`${u}mw`, 0, 650, 0, 690, [[0, '#6e8a88'], [1, '#3e5a5c']]) +
      lgu(`${u}pz`, 0, 688, 0, 900, [[0, '#bdb4a2'], [0.5, '#c6bca8'], [1, '#9a9080']]) +
      waterDefs(u, 650, 688, 0.4),
  },
  draw: chinaGateScene,
};

/* ---------- 石積みの城壁（325〜1861）昼。左手前から右奥へのびる城壁、門と円塔、堀と街道 ---------- */
function wallStoneScene(u) {
  const F = 1150, pc = cam(820, 560, F, 1.7), Ax = -40, Az = 34, d = [0.66, 0.75], n = [0.75, -0.66];
  const Pw = (s, k = 0) => [Ax + d[0] * s + n[0] * k, Az + d[1] * s + n[1] * k];
  const pr = (s, k, h) => { const [X, Z] = Pw(s, k); return pc(X, h, Z); };
  const HW = 11, TW = [[20, 5.2, 17], [55.5, 3.8, 16.5], [64.5, 3.8, 16.5], [98, 4, 15], [134, 4, 15], [172, 4.6, 16]];
  // 町の屋根（城壁の内側、かすむ）
  const town = (() => {
    const B = [[30, 30, 9, 14], [40, 45, 10, 12], [48, 26, 8, 16], [75, 28, 10, 13], [84, 50, 12, 18], [110, 34, 9, 12], [118, 60, 10, 15], [146, 30, 12, 13], [156, 55, 10, 14], [70, 70, 7, 34], [125, 90, 14, 22]];
    return B.map(([s, k, w, h], i) => {
      const [X, Z] = Pw(s, -k), [x, y] = pc(X, 0, Z), sc = F / Z, ww = w * sc, hh = h * sc, tall = h > 30;
      const c = ['#c9b79a', '#d4c3a6', '#bfae92'][i % 3], rf = ['#a0604c', '#8e5a4a', '#a86a52'][i % 3];
      return tall ? R(x - ww / 4, y - hh, ww / 2, hh, c) + R(x + ww / 8, y - hh, ww / 8, hh, '#e6d8bc') + P(`M${q(x - ww / 4 - 2)} ${q(y - hh)}L${q(x)} ${q(y - hh - ww * 0.9)}L${q(x + ww / 4 + 2)} ${q(y - hh)}Z`, '#6a5048') + R(x - ww * 0.08, y - hh * 0.8, ww * 0.16, hh * 0.1, '#4a4448')
        : h > 20 ? R(x - ww / 2, y - hh, ww, hh, c) + P(`M${q(x - ww / 2)} ${q(y - hh)}A${q(ww / 2)} ${q(ww * 0.45)} 0 0 1 ${q(x + ww / 2)} ${q(y - hh)}Z`, '#8f9a98') + R(x + ww * 0.2, y - hh, ww * 0.3, hh, '#fff', op(0.15))
          : R(x - ww / 2, y - hh, ww, hh, c) + P(`M${q(x - ww / 2 - 3)} ${q(y - hh)}L${q(x)} ${q(y - hh - ww * 0.32)}L${q(x + ww / 2 + 3)} ${q(y - hh)}Z`, rf) + P(`M${q(x)} ${q(y - hh - ww * 0.32)}L${q(x + ww / 2 + 3)} ${q(y - hh)}H${q(x)}Z`, '#fff', op(0.12)) + R(x - ww * 0.3, y - hh * 0.7, ww * 0.12, hh * 0.2, '#5a4c46') + R(x + ww * 0.1, y - hh * 0.7, ww * 0.12, hh * 0.2, '#5a4c46');
    }).join('');
  })();
  // 城壁の面（6m ごとに区切って透視に合わせる）。局所座標は s（壁ぞい m）と -高さ
  const merl = (s0, s1, top) => { let d2 = ''; for (let s = Math.ceil(s0 / 2.1) * 2.1; s < s1 - 0.6; s += 2.1) d2 += `M${q(s)} ${q(-top)}v-1.5h1.25v1.5Z`; return d2; };
  const slits = (s0, s1, top) => { let d2 = ''; for (let s = Math.ceil(s0 / 7.3) * 7.3 + 2; s < s1 - 0.5; s += 7.3) d2 += `M${q(s)} ${q(-top * 0.55)}h0.35v-1.8h-0.35Z`; return d2; };
  const seg = (s0, s1, top) => {
    const L2 = s1 - s0;
    const inner = `<g transform="translate(${q(-s0)} 0)">` + R(s0, -top, L2, top, url(u + 'st')) + R(s0, -top, L2, top, url(u + 'ws')) + P(`M${s0} 0V-1.8H${s1}V0Z`, '#5a5044', op(0.18)) +
      R(s0, -top + 0.2, L2, 0.4, '#e6dcc4') + R(s0, -top + 0.6, L2, 0.15, '#5a5044', op(0.4)) + P(merl(s0, s1, top), '#c9bb9c') + P(merl(s0, s1, top).replace(/h1\.25/g, 'h0.3'), '#f0e6cf', ' transform="translate(0.95 0)"') + P(slits(s0, s1, top), '#2e2a2a') +
      TW.map(([t, r]) => (t - r - 2.8 < s1 && t - r > s0 - 3) ? R(t - r - 2.6, -top - 1.5, 2.6, top + 1.5, '#2a2a3a', op(0.22)) : '').join('') +
      (s0 <= 58 && s1 >= 62 ? arch(58.2, 3.6, 0, -5.4, 2.4, '#d6c8aa') + arch(58.6, 2.8, 0, -5.2, 1.9, url(u + 'gate')) + R(58.6, -6.4, 2.8, 6.4, url(u + 'port'), ' clip-path="url(#' + u + 'gc)"') + R(57.6, -11.5, 4.8, 2.6, '#bfb08f') + P('M58.9 -10.6h2.2v1.2l-1.1 1.2l-1.1 -1.2Z', '#8a2e28') + R(57.8, -9, 4.4, 0.3, '#5a5044', op(0.5)) : '') + '</g>';
    return plane(pr(s0, 0, 0), pr(s1, 0, 0), pr(s0, 0, top), L2, top, inner);
  };
  let walls = '';
  const cuts = [12]; for (let s = 18; s < 176; s += 6) cuts.push(s); cuts.push(176);
  for (let i = cuts.length - 2; i >= 0; i--) { const s0 = cuts[i], s1 = cuts[i + 1]; walls += seg(s0, s1, s0 >= 54 && s1 <= 66 ? 14 : HW); }
  // 円塔
  const tower = ([t, r, ht], i) => {
    const [X, Z] = Pw(t, r * 0.55), [cx, cy] = pc(X, 0, Z), sc = F / Z, rp = r * sc, yt = pc(X, ht, Z)[1], e = (hh) => Math.max(0.5, (hh - 1.7) * sc * r / Z);
    const arcs = rep(Math.floor(ht / 1.1), j => { const h = 1 + j * 1.1, y = pc(X, h, Z)[1]; return `M${q(cx - rp)} ${q(y)}Q${q(cx)} ${q(y - 2 * e(h))} ${q(cx + rp)} ${q(y)}`; });
    const yc = pc(X, ht - 2.2, Z)[1], yb = pc(X, ht - 0.6, Z)[1], rr = rp * 1.12;
    let mer = ''; for (let a = -78; a <= 78; a += 24) { const th = a * Math.PI / 180, x = cx + rr * Math.sin(th), w = rr * 0.22 * Math.cos(th); mer += `M${q(x - w / 2)} ${q(yb - e(ht) * Math.cos(th) + 1)}v${q(-1.5 * sc)}h${q(w)}v${q(1.5 * sc)}Z`; }
    const ytt = yt + 0.6 * sc, et = e(ht - 0.6);
    return P(`M${q(cx - rp * 1.12)} ${q(cy + 2)}L${q(cx - rp)} ${q(cy - 1.8 * sc)}H${q(cx + rp)}L${q(cx + rp * 1.12)} ${q(cy + 2)}Z`, url(u + 'cyl')) +
      P(`M${q(cx - rp)} ${q(cy - 1.8 * sc)}V${q(ytt)}Q${q(cx)} ${q(ytt - 2 * et)} ${q(cx + rp)} ${q(ytt)}V${q(cy - 1.8 * sc)}Z`, url(u + 'cyl')) + L(arcs, '#5a5044', Math.max(0.5, sc * 0.05), op(0.35)) +
      P(`M${q(cx - rr)} ${q(yc + 0.2 * sc)}V${q(yc - 1.6 * sc)}Q${q(cx)} ${q(yc - 1.6 * sc - 2 * e(ht - 1))} ${q(cx + rr)} ${q(yc - 1.6 * sc)}V${q(yc + 0.2 * sc)}Q${q(cx)} ${q(yc + 0.2 * sc - 2 * e(ht - 2.2))} ${q(cx - rr)} ${q(yc + 0.2 * sc)}Z`, url(u + 'cyl')) + L(rep(9, j => { const th = (-80 + j * 20) * Math.PI / 180; return `M${q(cx + rr * Math.sin(th))} ${q(yc - e(ht - 2.2) * Math.cos(th))}v${q(0.9 * sc)}`; }), '#2e2a2a', Math.max(1, sc * 0.35), op(0.7)) +
      P(mer, '#cdbf9f') + P(`M${q(cx - rp * 0.15)} ${q(pc(X, ht * 0.55, Z)[1])}h${q(0.35 * sc)}v${q(-1.8 * sc)}h${q(-0.35 * sc)}ZM${q(cx + rp * 0.45)} ${q(pc(X, ht * 0.32, Z)[1])}h${q(0.3 * sc)}v${q(-1.6 * sc)}h${q(-0.3 * sc)}Z`, '#2e2a2a') +
      E(cx, cy + 2, rp * 1.2, Math.max(2, rp * 0.08), '#2a2a30', op(0.2)) +
      (i === 1 || i === 2 ? R(cx - 1, yt - 4 * sc, 2, 4 * sc, '#4a3a30') + P(`M${q(cx)} ${q(yt - 4 * sc)}q${q(1.4 * sc)} ${q(-0.3 * sc)} ${q(2.6 * sc)} ${q(0.4 * sc)}q${q(-1.2 * sc)} ${q(0.5 * sc)} ${q(-0.2 * sc)} ${q(1.3 * sc)}q${q(-1.3 * sc)} ${q(-0.4 * sc)} ${q(-2.4 * sc)} ${q(0.2 * sc)}Z`, i === 1 ? '#9a3a30' : '#c9a23a') : '');
  };
  const towers = TW.map((t, i) => [t, i]).sort((a, b) => b[0][0] - a[0][0]).map(([t, i]) => tower(t, i)).join('');
  // 城壁の上の見張り
  const guards = [[40, 0.6], [46, 0.7], [82, 0.5], [118, 0.6]].map(([s]) => { const [x, y] = pr(s, -1.2, HW); return fig(x, y, 1.7 * F / Pw(s)[1], '#3a3432', 6); }).join('');
  // 堀と街道、橋
  const moatD = 'M' + pp([...Array.from({ length: 12 }, (_, i) => pr(12 + i * 15, 5, 0)), ...Array.from({ length: 12 }, (_, i) => pr(177 - i * 15, 13, 0))]) + 'Z';
  const moat = P(moatD, url(u + 'mw')) + L('M' + pp(Array.from({ length: 12 }, (_, i) => pr(12 + i * 15, 5, 0))), '#5a5044', 2, op(0.5)) + L('M' + pp(Array.from({ length: 12 }, (_, i) => pr(12 + i * 15, 13, 0))), '#7a8a58', 2, op(0.6)) +
    L(rep(16, i => { const s = 14 + i * 10 + 4 * rnd(i); return 'M' + pp([pr(s, 7 + 4 * rnd(i + 3), 0), pr(s + 4, 7 + 4 * rnd(i + 3), 0)]); }), '#eef4f2', 1.4, op(0.4)) +
    L('M' + pp(Array.from({ length: 12 }, (_, i) => pr(12 + i * 15, 6, 0))), '#3e4a44', 3, op(0.35));
  const g0 = Pw(60, 0), g1 = Pw(60, 14), roadW = [g0, g1, [g1[0] + 6, g1[1] - 12], [10, 44], [8, 28], [1, 17], [-6, 10], [-10, 6], [-12, 3.5]];
  const edge = sg => roadW.map((p, i) => { const a = roadW[Math.max(0, i - 1)], b = roadW[Math.min(roadW.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return pc(p[0] + sg * 3 * dz / l, 0, p[1] - sg * 3 * dx / l); });
  const road = P('M' + pp([...edge(1), ...edge(-1).reverse()]) + 'Z', url(u + 'rd')) + L('M' + pp(roadW.map(p => pc(p[0] - 1, 0, p[1]))) + 'M' + pp(roadW.map(p => pc(p[0] + 1.2, 0, p[1]))), '#8a7656', 2, op(0.25)) +
    P('M' + pp([pr(57.4, 4.6, 0), pr(62.6, 4.6, 0), pr(62.6, 13.4, 0), pr(57.4, 13.4, 0)]) + 'Z', '#b8a888') + L('M' + pp([pr(57.4, 4.6, 0.9), pr(57.4, 13.4, 0.9)]) + 'M' + pp([pr(62.6, 4.6, 0.9), pr(62.6, 13.4, 0.9)]), '#8a7a60', 3);
  // 草地の手ざわり、木、人
  const meadow = R(0, 575, 1600, 325, url(u + 'mdw')) + blob(400, 760, 400, 60, 20, 30, 60, 41, '#b8a870', op(0.18)) + blob(1200, 820, 300, 50, 16, 30, 60, 43, '#7a8a48', op(0.2));
  const tufts = L(rep(120, i => { const x = rnd(i * 3) * 1600, y = 600 + (rnd(i * 5) ** 0.7) * 300, h = 3 + (y - 590) * 0.04; return `M${q(x)} ${q(y)}l-2 ${q(-h)}M${q(x)} ${q(y)}l1 ${q(-h * 1.2)}M${q(x)} ${q(y)}l3 ${q(-h * 0.8)}`; }), '#55703c', 1.2, op(0.5)) +
    spots(Array.from({ length: 60 }, (_, i) => [rnd(i * 13) * 1600, 640 + rnd(i * 17) * 250, 1.6 + 1.2 * rnd(i)]), '#e8e0b0', op(0.7)) + spots(Array.from({ length: 30 }, (_, i) => [rnd(i * 19 + 3) * 1600, 660 + rnd(i * 23) * 230, 1.6]), '#c96a5a', op(0.6));
  const P3 = (s, k, kind, c, hs = 1) => { const [X, Z] = Pw(s, k), [x, y] = pc(X, 0, Z); return fig(x, y, 1.7 * F / Z * hs, c, kind, [-0.35, 0.05], '#f0e4c8'); };
  const PW = (X, Z, kind, c) => { const [x, y] = pc(X, 0, Z); return fig(x, y, 1.7 * F / Z, c, kind, [-0.35, 0.05], '#f0e4c8'); };
  const travellers = PW(4, 62, 1, '#4a3a34') + PW(5.4, 60, 0, '#6a4a3a') + PW(9, 40, 6, '#3e4652') + PW(6, 30, 1, '#5a4a3a') + PW(7.4, 31, 2, '#7a5a48') + PW(0.6, 70, 0, '#4a4040') + PW(-0.8, 73, 1, '#5e4a3e');
  const [ox, oy] = pc(11, 0, 50), osc = F / 50;
  const cart = G(ox, oy, osc / 60, K.horse(-40, 0, 0.7, '#6a5a4a', false) + R(-130, -58, 90, 26, '#6a5040') + C(-100, -18, 18, 'none', ' stroke="#3a2e26" stroke-width="5"') + R(-126, -84, 80, 28, '#c9b48a'));
  const [rx, ry] = pc(10, 0, 40), rsc = F / 40;
  const rider = K.horse(rx - 34, ry, rsc / 90, '#3a2e28', true, true);
  const sheep = rep(12, i => { const x = 1060 + 150 * rnd(i * 3), y = 640 + 16 * rnd(i * 7); return E(x, y, 6, 3.6, '#ece6d6') + C(x + 6, y - 1, 1.8, '#4a4040') + E(x - 1, y + 4, 5, 1, '#2a2a30', op(0.2)); }) + fig(1040, 648, 30, '#4a3a30', 6, [-0.35, 0.05], '#f0e4c8');
  const trees = cyp2(...pr(84, 18, 0), 150, { d: '#33472f', l: '#5f7a4c' }) + cyp2(...pr(90, 19, 0), 120, { d: '#33472f', l: '#5f7a4c' }) + cyp2(...pr(140, 20, 0), 90, { d: '#3a4e36', l: '#68805a' }) +
    tree2(...pr(150, 22, 0), 80, { d: '#4a5a3a', m: '#6a7a4c', l: '#9aa670' }) + tree2(...pc(9, 0, 30), 150, { d: '#4a5a3a', m: '#6a7a4c', l: '#9aa670' });
  const fore = tree2(150, 905, 430, { d: '#3a4a32', m: '#5a6c44', l: '#8f9e68', w: 0.62 }) + blob(1500, 880, 160, 40, 24, 16, 30, 5, '#4a5e38') + blob(1510, 866, 130, 30, 18, 10, 20, 15, '#6c8250') +
    P('M1340 900Q1360 860 1400 856Q1440 852 1460 880L1470 900Z', '#9a9280') + P('M1400 856Q1440 852 1460 880L1440 884Q1420 866 1400 866Z', '#c9c0ae');
  const [hx, hy] = pc(50, 0, 96), hs = F / 96;
  const farm = G(hx, hy, hs, R(-6, -5, 12, 5, '#d8c8a8') + R(2, -5, 4, 5, '#efe2c6') + P('M-6.6 -5L-1 -8.4L6.6 -5Z', '#a0604c') + P('M-1 -8.4L6.6 -5H0Z', '#c07a5e') + R(-3.6, -2.6, 1.2, 2.6, '#5a4a40') + R(3, -3.6, 0.9, 1, '#4a4448') + E(10, 0, 2.6, 0.5, '#2a2a30', op(0.2)) + P('M8 0Q8 -3.6 10 -3.8Q12 -3.6 12 0Z', '#c9a860')) +
    cyp2(hx - 9 * hs, hy, 9 * hs, { d: '#33472f', l: '#5f7a4c' }) + cyp2(hx - 11.5 * hs, hy + 2, 7.5 * hs, { d: '#33472f', l: '#5f7a4c' }) + tree2(hx + 16 * hs, hy, 6 * hs, { d: '#4a5a3a', m: '#6a7a4c', l: '#9aa670' }) +
    L(rep(7, i => `M${q(hx - 40 * hs)} ${q(hy + 4 + i * 4)}h${q(30 * hs + i * 6)}`), '#5a6a38', 2, op(0.4));
  const flock = birds([[700, 170, 0.9], [726, 158, 0.8], [750, 176, 0.7], [1040, 250, 0.7]], '#3e3a3e');
  return meadow + town + walls + towers + guards + moat + farm + road + tufts + trees + sheep + travellers + cart + rider + flock + fore;
}

HD['wall-stone'] = {
  name: '石積みの城壁',
  o: {
    far: 'hills', hz: 575, seed: 14, sunAt: [470, 95],
    defs: u => pat(`${u}st`, 2.4, 1.1, R(0, 0, 2.4, 1.1, '#c4b493') + R(0, 0, 1.1, 0.53, '#cbbc9b') + R(1.2, 0.57, 0.9, 0.53, '#b9a988') + R(0, 1.06, 2.4, 0.05, '#7a6c56', op(0.6)) + R(0, 0.52, 2.4, 0.05, '#7a6c56', op(0.6)) + R(1.15, 0, 0.05, 0.53, '#7a6c56', op(0.5)) + R(0.35, 0.55, 0.05, 0.53, '#7a6c56', op(0.5)) + R(0, 0, 2.4, 0.06, '#f2e8d0', op(0.35))) +
      lgb(`${u}ws`, 0, 0, 0, 1, [[0, '#fff6e0', 0.1], [0.55, '#000', 0], [1, '#3a3020', 0.22]]) +
      lgb(`${u}cyl`, 0, 0, 1, 0, [[0, '#7c705e'], [0.35, '#a6987c'], [0.75, '#d6c8a8'], [0.9, '#e8dcc0'], [1, '#bfb092']]) +
      lgb(`${u}gate`, 0, 0, 0, 1, [[0, '#141012'], [1, '#3a3028']]) +
      pat(`${u}port`, 0.5, 0.5, R(0, 0, 0.08, 0.5, '#4a3e34') + R(0, 0, 0.5, 0.08, '#4a3e34')) + `<clipPath id="${u}gc">${P(pp(archPts(58.6, 2.8, 0, -5.2, 1.9, 7)).replace(/^/, 'M') + 'Z', '#000')}</clipPath>` +
      lgu(`${u}mw`, 0, 580, 0, 720, [[0, '#9ab4b8'], [1, '#5d7c80']]) +
      lgu(`${u}rd`, 0, 580, 0, 900, [[0, '#cbb894'], [1, '#a88e68']]) + lgu(`${u}mdw`, 0, 575, 0, 900, [[0, '#a9ad78', 0.7], [0.4, '#8e9a5c', 0.55], [1, '#5f6e3c', 0.6]]),
  },
  draw: wallStoneScene,
};

/* ---------- ギリシアの神殿（-776〜589）昼。丘の上のドーリス式神殿を斜めから ---------- */
function greekTempleScene(u) {
  const F = 1450, pc = cam(790, 640, F, 1.7), Hb = 11, ca = Math.cos(35 * Math.PI / 180), sa = Math.sin(35 * Math.PI / 180);
  const W = (a, b) => [-2 + ca * a - sa * b, 90 + sa * a + ca * b];
  const pt = (a, b, h) => { const [X, Z] = W(a, b); return pc(X, Hb + h, Z); };
  const sc = (a, b) => F / W(a, b)[1];
  const quad = (p, f, x = '') => pg(p, f, x);
  // 基壇（3段）
  let steps = '';
  for (let k = 2; k >= 0; k--) { const e = 0.7 * (k + 1), h1 = -0.5 * k, h0 = h1 - 0.5; steps += quad([pt(-e, -e, h0), pt(24 + e, -e, h0), pt(24 + e, -e, h1), pt(-e, -e, h1)], k % 2 ? '#e4d9c3' : '#ece3cf') + quad([pt(-e, -e, h0), pt(-e, 56 + e, h0), pt(-e, 56 + e, h1), pt(-e, -e, h1)], k % 2 ? '#a69b88' : '#b3a893') + L('M' + pp([pt(-e, 56 + e, h1), pt(-e, -e, h1), pt(24 + e, -e, h1)]), '#fff8e8', 1, op(0.6)); }
  // 柱の奥（周柱廊の陰、正面の前室と扉）
  const back = quad([pt(0, 0, 0), pt(24, 0, 0), pt(24, 0, 10.4), pt(0, 0, 10.4)], url(u + 'pr')) + quad([pt(0, 0, 0), pt(0, 56, 0), pt(0, 56, 10.4), pt(0, 0, 10.4)], url(u + 'pt')) +
    quad([pt(8.5, 4, 0), pt(15.5, 4, 0), pt(15.5, 4, 7.5), pt(8.5, 4, 7.5)], '#3a3028') + quad([pt(4.5, 4, 0), pt(5.6, 4, 0), pt(5.6, 4, 10.4), pt(4.5, 4, 10.4)], '#c9bca2') + quad([pt(18.4, 4, 0), pt(19.5, 4, 0), pt(19.5, 4, 10.4), pt(18.4, 4, 10.4)], '#c9bca2') +
    quad([pt(0, 0, 9.4), pt(24, 0, 9.4), pt(24, 0, 10.4), pt(0, 0, 10.4)], '#2e2822', op(0.35)) + quad([pt(0, 0, 9.4), pt(0, 56, 9.4), pt(0, 56, 10.4), pt(0, 0, 10.4)], '#2e2822', op(0.35));
  // 柱（ドーリス式：ふくらみ、溝、エキヌス、アバクス）
  const column = (a, b) => {
    const [x0, y0] = pt(a, b, 0), [x1, y1] = pt(a, b, 10.4), s0 = sc(a, b), r0 = 0.85 * s0, r1 = 0.66 * s0, rm = 0.8 * s0;
    const d = `M${q(x0 - r0)} ${q(y0)}Q${q((x0 + x1) / 2 - rm * 1.04)} ${q((y0 + y1) / 2)} ${q(x1 - r1)} ${q(y1)}H${q(x1 + r1)}Q${q((x0 + x1) / 2 + rm * 1.04)} ${q((y0 + y1) / 2)} ${q(x0 + r0)} ${q(y0)}Z`;
    const fl = rep(5, i => { const t = -0.62 + i * 0.31; return `M${q(x0 + t * r0)} ${q(y0)}L${q(x1 + t * r1)} ${q(y1)}`; });
    const ech = `M${q(x1 - r1 * 1.05)} ${q(y1)}Q${q(x1 - r1 * 1.4)} ${q(y1 - 0.35 * s0)} ${q(x1 - r1 * 1.42)} ${q(y1 - 0.5 * s0)}H${q(x1 + r1 * 1.42)}Q${q(x1 + r1 * 1.4)} ${q(y1 - 0.35 * s0)} ${q(x1 + r1 * 1.05)} ${q(y1)}Z`;
    return P(d, url(u + 'col')) + L(fl, '#6e6252', Math.max(0.6, s0 * 0.05), op(0.35)) + P(ech, url(u + 'col')) + R(x1 - r1 * 1.5, y1 - 0.9 * s0, r1 * 3, 0.42 * s0, '#e9dfca') + R(x1 + r1 * 0.6, y1 - 0.9 * s0, r1 * 0.9, 0.42 * s0, '#fbf4e4') + R(x1 - r1 * 1.05, y1 - 0.05 * s0, r1 * 2.1, 0.12 * s0, '#6e6252', op(0.4));
  };
  const cols = [];
  for (let i = 0; i < 6; i++) cols.push([1 + i * 4.4, 1]);
  for (let j = 1; j < 13; j++) cols.push([1, 1 + j * 4.5]);
  cols.sort((p, q2) => W(q2[0], q2[1])[1] - W(p[0], p[1])[1]);
  const colSvg = cols.map(([a, b]) => column(a, b)).join('');
  // エンタブラチュア（アーキトレーブ、フリーズのトリグリフとメトープ、コーニス）
  const band = (h0, h1, fF, fS, ext = 0) => quad([pt(-ext, -ext, h0), pt(24 + ext, -ext, h0), pt(24 + ext, -ext, h1), pt(-ext, -ext, h1)], fF) + quad([pt(-ext, -ext, h0), pt(-ext, 56 + ext, h0), pt(-ext, 56 + ext, h1), pt(-ext, -ext, h1)], fS);
  let tri = '', triS = '', met = '';
  for (let i = 0; i < 11; i++) { const a = 0.4 + i * 2.2; tri += 'M' + pp([pt(a, 0, 11.8), pt(a + 0.9, 0, 11.8), pt(a + 0.9, 0, 13.2), pt(a, 0, 13.2)]) + 'Z'; if (i < 10) met += 'M' + pp([pt(a + 1.15, 0, 12.0), pt(a + 2.0, 0, 12.0), pt(a + 2.0, 0, 13.0), pt(a + 1.15, 0, 13.0)]) + 'Z'; }
  for (let j = 0; j < 26; j++) { const b = 0.4 + j * 2.2; triS += 'M' + pp([pt(0, b, 11.8), pt(0, b + 0.9, 11.8), pt(0, b + 0.9, 13.2), pt(0, b, 13.2)]) + 'Z'; }
  const ent = band(10.4, 11.8, '#efe6d2', '#b9ad97') + quad([pt(0, 0, 11.65), pt(24, 0, 11.65), pt(24, 0, 11.8), pt(0, 0, 11.8)], '#c9bea8') +
    band(11.8, 13.2, '#e6dcc6', '#ab9f8a') + P(met, '#a8705c', op(0.45)) + P(tri, '#5e6878') + P(triS, '#4a5260') +
    band(13.2, 13.5, '#3a342e', '#2e2a26', 0.3) + band(13.5, 14.1, '#f4ecdc', '#c2b6a0', 0.45) +
    L(rep(26, j => 'M' + pp([pt(-0.45, 0.6 + j * 2.2, 14.1), pt(-0.45, 0.6 + j * 2.2, 14.6)])), '#c2b6a0', 2.4, ' stroke-linecap="round"');
  // 破風（三角の切妻、彫刻の影絵、頂の飾り）
  const pd = [pt(-0.45, -0.45, 14.1), pt(24.45, -0.45, 14.1), pt(12, -0.45, 17.6)];
  const ped = quad(pd, '#efe6d2') + quad([pt(0.8, 0, 14.25), pt(23.2, 0, 14.25), pt(12, 0, 16.9)], url(u + 'ty')) +
    rep(9, i => { const a = 3 + i * 2.25, hh = 0.8 + 1.6 * (1 - Math.abs(a - 12) / 9.5), [x, y] = pt(a, 0, 14.3), s0 = sc(a, 0); return P(`M${q(x - 0.35 * s0)} ${q(y)}v${q(-hh * s0 * 0.8)}q${q(0.35 * s0)} ${q(-hh * s0 * 0.25)} ${q(0.7 * s0)} 0v${q(hh * s0 * 0.8)}Z`, '#d9cdb5') + C(x + 0.35 * s0, y - hh * s0 * 1.08, 0.28 * s0, '#d9cdb5'); }) +
    L('M' + pp([pd[0], pd[2], pd[1]]), '#f8f1e2', 4) + L('M' + pp([pt(-0.45, -0.45, 14.4), pt(12, -0.45, 17.9), pt(24.45, -0.45, 14.4)]), '#c9bea8', 2) +
    rep(3, i => { const [x, y] = i === 1 ? pt(12, -0.45, 17.8) : pt(i ? 24.3 : -0.3, -0.45, 14.4), s0 = sc(12, 0); return P(`M${q(x - 0.6 * s0)} ${q(y)}Q${q(x - 0.8 * s0)} ${q(y - 1.2 * s0)} ${q(x)} ${q(y - 1.6 * s0)}Q${q(x + 0.8 * s0)} ${q(y - 1.2 * s0)} ${q(x + 0.6 * s0)} ${q(y)}Z`, '#d6c49a'); });
  const temple = `<g id="${u}tp">` + steps + back + colSvg + ent + ped + '</g>';
  // 丘（石灰岩の崖、草、段の石垣）
  const bL = pt(-3.5, 60, -1.7), bC = pt(-3.5, -3.5, -1.7), bR = pt(28, -3.5, -1.7);
  const brow = `M${q(bL[0] - 40)} ${q(bL[1] + 14)}L${q(bL[0])} ${q(bL[1])}L${q(bC[0])} ${q(bC[1])}L${q(bR[0])} ${q(bR[1])}L${q(bR[0] + 30)} ${q(bR[1] + 10)}`;
  const hillD = `M-20 720L100 692Q220 640 ${q(bL[0] - 90)} ${q(bL[1] + 36)}` + brow.replace(/^M/, 'L') + `Q1190 566 1270 600Q1380 640 1500 680L1620 700V900H-20Z`;
  const wallD = brow + `L${q(bR[0] + 30)} ${q(bR[1] + 52)}L${q(bR[0])} ${q(bR[1] + 44)}L${q(bC[0])} ${q(bC[1] + 46)}L${q(bL[0])} ${q(bL[1] + 36)}L${q(bL[0] - 40)} ${q(bL[1] + 46)}Z`;
  const hill = P(hillD, url(u + 'hl')) + `<clipPath id="${u}hk"><path d="${hillD}"/></clipPath><g clip-path="url(#${u}hk)">` + R(0, 500, 1600, 400, '#000', ` filter="url(#${u}nz)"`) + R(0, 500, 1600, 400, url(u + 'hsh')) + '</g>' +
    P(wallD, '#cbbd9e') + P(wallD, url(u + 'poly'), ' transform="translate(0 8)"') + L(brow, '#efe6d0', 2, op(0.7)) +
    rep(9, i => { const x = 300 + i * 120 + 30 * rnd(i), y = 620 + 30 * rnd(i + 3) + Math.abs(x - 780) * 0.08, w = 60 + 50 * rnd(i * 2), h = 26 + 30 * rnd(i + 5); const hh = h * 0.6; return P(`M${q(x)} ${q(y)}Q${q(x + w * 0.05)} ${q(y - hh * 0.8)} ${q(x + w * 0.3)} ${q(y - hh)}Q${q(x + w * 0.6)} ${q(y - hh * 1.15)} ${q(x + w * 0.8)} ${q(y - hh * 0.7)}Q${q(x + w)} ${q(y - hh * 0.3)} ${q(x + w)} ${q(y + 3)}Z`, '#bfb196') + P(`M${q(x + w * 0.45)} ${q(y - hh * 1.08)}Q${q(x + w * 0.75)} ${q(y - hh * 0.95)} ${q(x + w * 0.9)} ${q(y - hh * 0.45)}Q${q(x + w * 0.7)} ${q(y - hh * 0.5)} ${q(x + w * 0.5)} ${q(y - hh * 0.7)}Z`, '#ece2cc') + P(`M${q(x)} ${q(y)}Q${q(x + w * 0.4)} ${q(y - hh * 0.2)} ${q(x + w)} ${q(y + 3)}Z`, '#8a7e68', op(0.6)); }) +
    blob(400, 650, 240, 46, 90, 2, 5, 61, '#5e6038', op(0.6)) + blob(1180, 640, 220, 40, 80, 2, 5, 67, '#5e6038', op(0.6)) + blob(800, 690, 460, 60, 120, 1.6, 4, 71, '#6e6e40', op(0.5)) + L(rep(40, i => { const x = rnd(i * 5) * 1600, y = 640 + rnd(i * 9) * 250; return `M${q(x)} ${q(y)}q${q(20 + 30 * rnd(i))} -3 ${q(50 + 60 * rnd(i + 1))} 1`; }), '#8a8656', 1.5, op(0.35)) +
    L('M260 760Q420 700 560 690Q700 680 640 640Q600 616 700 606', '#e8dcc2', 7, ' stroke-linecap="round" opacity="0.85"');
  // ふもとの町、海、帆
  const sea = R(1120, 614, 520, 30, url(u + 'sea')) + L(rep(8, i => `M${q(1140 + rnd(i) * 440)} ${q(620 + i * 2.6)}h${q(20 + 30 * rnd(i + 1))}`), '#fff', 1, op(0.5)) +
    rep(3, i => { const x = 1240 + i * 110, y = 628 - i * 3; return P(`M${x} ${y}h14l-2 3h-10Z`, '#5a5048') + P(`M${x + 6} ${y}v-14l7 12Z`, '#f4eee2') + P(`M${x + 6} ${y}v-12l-5 10Z`, '#d6cebe'); });
  const town = rep(14, i => { const x = 150 + i * 95 + 30 * rnd(i), y = 700 + 26 * rnd(i + 4) - (i > 5 && i < 9 ? 0 : 0), w = 34 + 20 * rnd(i * 3), h = 18 + 10 * rnd(i); return (x > 360 && x < 1240 && y < 712) ? '' : R(x, y - h, w, h, '#e9e0cc') + R(x + w * 0.6, y - h, w * 0.4, h, '#fbf6ea') + P(`M${q(x - 3)} ${q(y - h)}L${q(x + w * 0.5)} ${q(y - h - 9)}L${q(x + w + 3)} ${q(y - h)}Z`, '#b46a50') + R(x + w * 0.2, y - h * 0.6, 4, 7, '#5a4a40'); });
  // 人と山羊
  const ppl = crowd([[640, 640, 2], [656, 642, 0], [700, 600, 1], [712, 602, 5], [560, 690, 0], [578, 692, 2], [420, 712, 6], [880, 594, 0], [896, 595, 2]], 18, ['#e8e0cc', '#8a4a3c', '#4e5a70', '#d8cbb0', '#6a5a48'], [-0.3, 0.06], '#fff8e8');
  const goats = rep(7, i => { const x = 980 + 70 * rnd(i * 3), y = 640 + 14 * rnd(i * 7); return E(x, y, 5, 3, i % 2 ? '#e8e2d4' : '#5a4a40') + C(x + 5, y - 3, 1.8, i % 2 ? '#e8e2d4' : '#5a4a40'); });
  const trees = cyp2(318, 620, 120) + cyp2(340, 626, 96) + cyp2(1140, 606, 110) + cyp2(1164, 612, 86) + tree2(240, 680, 70, { d: '#5c6a4c', m: '#7f8c68', l: '#aab496' }) + tree2(1290, 640, 60, { d: '#5c6a4c', m: '#7f8c68', l: '#aab496' }) + tree2(1360, 690, 76, { d: '#5c6a4c', m: '#7f8c68', l: '#aab496' });
  const olives = rep(3, r => rep(11 + r * 2, i => { const t = (i + 0.5 * (r % 2)) / (11 + r * 2), x = 140 + t * 1320 + 14 * rnd(i + r * 30), y = 650 + r * 62 + 40 * Math.pow(Math.abs(t - 0.48) * 2, 2) - 10 * rnd(i * 3 + r), h = 26 + r * 12 + 6 * rnd(i); return (x > 560 && x < 700 && r === 0) ? '' : tree2(x, y, h, { d: '#57654a', m: '#7a8766', l: '#a9b396' }); }));
  const fore = tree2(110, 910, 380, { d: '#4a5844', m: '#6f7c60', l: '#a9b294', w: 0.62, t: '#5a4c40' }) + cyp2(1480, 900, 430, { d: '#26382a', l: '#4e6a44' }) + cyp2(1540, 910, 360, { d: '#2a3c2e', l: '#55704a' }) +
    blob(1300, 890, 120, 30, 20, 14, 26, 81, '#4e5a3c') + blob(1310, 878, 100, 22, 14, 8, 16, 83, '#7a8858');
  const flock = birds([[560, 230, 0.8], [586, 216, 0.7], [610, 236, 0.6], [1060, 200, 0.7]], '#4a4446');
  return sea + town + temple + hill + olives + ppl + goats + trees + flock + fore;
}

HD['greek-temple'] = {
  name: 'ギリシアの神殿の列柱',
  o: {
    far: 'hills', hz: 640, seed: 3, ground: 'steppe',
    defs: u => lgb(`${u}col`, 0, 0, 1, 0, [[0, '#a99c86'], [0.3, '#cfc3ab'], [0.72, '#f6eedc'], [0.88, '#fffaf0'], [1, '#d9cdb6']]) +
      lgu(`${u}pr`, 0, 360, 0, 560, [[0, '#6e6252'], [1, '#9a8c74']]) + lgu(`${u}pt`, 0, 360, 0, 580, [[0, '#4a4238'], [1, '#6e6454']]) +
      lgb(`${u}ty`, 0, 0, 0, 1, [[0, '#8a7c68'], [1, '#b0a38c']]) +
      lgu(`${u}hl`, 0, 560, 0, 900, [[0, '#b8ac84'], [0.35, '#a39a6e'], [1, '#6f7248']]) +
      pat(`${u}poly`, 36, 18, R(0, 0, 36, 18, '#bdae90') + P('M0 0.5H36M0 9.5H36M10 0.5L12 9.5M28 0.5L26 9.5M4 9.5L2 18M20 9.5L22 18', 'none', ' stroke="#8a7c64" stroke-width="1"') + R(12, 1, 14, 8, '#cfc2a6', op(0.5))) +
      lgu(`${u}sea`, 0, 614, 0, 644, [[0, '#a9c4cc'], [1, '#7fa4b0']]) + noiseDef(u, 'nz', '0.018 0.06', 0.7) +
      lgu(`${u}hsh`, 0, 0, 1600, 0, [[0, '#2e2838', 0.32], [0.45, '#3a3040', 0.06], [0.75, '#fff4d8', 0.08], [1, '#fff4d8', 0.16]]),
  },
  draw: greekTempleScene,
};

/* ---------- れんがの洋館街とガス灯（1863〜1949）夕方。石畳の通りを奥へ ---------- */
function westernTownScene(u) {
  const F = 900, VX = 820, VY = 590, pc = cam(VX, VY, F, 1.7);
  const BR = [['#b8664a', '#7a3e32'], ['#a8583e', '#6e3428'], ['#c48a60', '#84563e'], ['#9a5a48', '#64382e'], ['#b97a5a', '#7a4a38']];
  const BRS = [['#6e4848', '#3e2a30'], ['#7a5048', '#44302e'], ['#86665a', '#4c3a36'], ['#6a4a4e', '#3a2a30']];
  let glowS = '';
  const bld = (sg, z0, z1, h, k) => {
    const X = 13 * sg, W = (z, hh, dx = 0) => pc(X - sg * dx, hh, z), lit = sg < 0, col = lit ? BR[k % 5] : BRS[k % 4];
    let s2 = pg([W(z0, 0), W(z1, 0), W(z1, h), W(z0, h)], col[0]);
    s2 += pg([W(z0, 0), W(z1, 0), W(z1, h), W(z0, h)], url(u + (lit ? 'wl' : 'wr')));
    let crs = ''; for (let hh = 5; hh < h - 1; hh += 0.55) crs += 'M' + pp([W(z0, hh), W(z1, hh)]);
    s2 += L(crs, col[1], 0.7, op(0.35));
    // 窓（上の階）
    let glass = '', lw = '', fr = '', sill = '';
    const nf = Math.floor((h - 5.4) / 3.4), nw = Math.max(1, Math.floor((z1 - z0) / 3.2));
    for (let f = 0; f < nf; f++) for (let i = 0; i < nw; i++) {
      const zc = z0 + (z1 - z0) * (i + 0.5) / nw, a = 5.4 + f * 3.4, b = a + 2.2, w0 = 0.65;
      const qd = 'M' + pp([W(zc - w0, a), W(zc + w0, a), W(zc + w0, b), W(zc, b + 0.35), W(zc - w0, b)]) + 'Z';
      if (rnd(k * 31 + f * 7 + i * 3 + z0) < (lit ? 0.22 : 0.42)) lw += qd; else glass += qd;
      fr += 'M' + pp([W(zc, a), W(zc, b + 0.3)]) + 'M' + pp([W(zc - w0, a + 1.2), W(zc + w0, a + 1.2)]);
      sill += 'M' + pp([W(zc - w0 - 0.2, a - 0.25), W(zc + w0 + 0.2, a - 0.25), W(zc + w0 + 0.2, a), W(zc - w0 - 0.2, a)]) + 'Z' + 'M' + pp([W(zc - w0 - 0.15, b + 0.35), W(zc + w0 + 0.15, b + 0.35), W(zc + w0 + 0.15, b + 0.65), W(zc - w0 - 0.15, b + 0.65)]) + 'Z';
    }
    s2 += P(glass, url(u + 'gls')) + P(lw, url(u + 'lwin')) + L(fr, '#e8dcc6', 0.8, op(0.7)) + P(sill, lit ? '#e8d0b0' : '#9a8a84');
    // 1階の店（明かりのともる飾り窓、扉、日よけ）
    const za = z0 + 0.8, zb = z1 - (z1 - z0) * 0.28;
    s2 += pg([W(z0, 0), W(z1, 0), W(z1, 4.6), W(z0, 4.6)], lit ? '#4a3430' : '#2e2228');
    const win = [W(za, 0.7), W(zb, 0.7), W(zb, 3.7), W(za, 3.7)];
    s2 += pg(win, url(u + 'shop')) + L('M' + pp([W((za + zb) / 2, 0.7), W((za + zb) / 2, 3.7)]) + 'M' + pp([W(za, 2.9), W(zb, 2.9)]), '#3a2a26', 1.2) + pg([W(zb + 0.8, 0), W(zb + 2.0, 0), W(zb + 2.0, 3.2), W(zb + 0.8, 3.2)], '#2a1e1c') + pg([W(zb + 0.9, 2.5), W(zb + 1.9, 2.5), W(zb + 1.9, 3.1), W(zb + 0.9, 3.1)], '#ffcf86', op(0.8));
    if (k % 2 === 0) { const c = ['#7a3a32', '#3e5a4e', '#5a4a6a'][k % 3]; s2 += pg([W(za - 0.3, 4.4), W(zb + 0.3, 4.4), W(zb + 0.3, 3.5, 1.8), W(za - 0.3, 3.5, 1.8)], c) + L(rep(6, i => { const z = za + (zb - za) * (i + 0.5) / 6; return 'M' + pp([W(z, 4.4), W(z, 3.5, 1.8)]); }), '#e8dcc6', 1.5, op(0.35)); }
    glowS += pg([W(za, 0), W(zb, 0), W(zb + 1, 0, -2.2), W(za - 1, 0, -2.2)], '#ffc878', op(lit ? 0.18 : 0.28));
    // 軒蛇腹、角の石、屋根
    s2 += pg([W(z0, h - 0.8), W(z1, h - 0.8), W(z1, h - 0.5, 0.7), W(z0, h - 0.5, 0.7)], '#2a1c1c', op(0.7)) + pg([W(z0, h - 0.5, 0.7), W(z1, h - 0.5, 0.7), W(z1, h, 0.7), W(z0, h, 0.7)], lit ? '#e6c49a' : '#8a7270');
    s2 += pg([W(z0, 4.6), W(z1, 4.6), W(z1, 5.0, 0.2), W(z0, 5.0, 0.2)], lit ? '#d8b48c' : '#7a6460');
    s2 += pg([W(z0, 0), W(z0 + 0.6, 0), W(z0 + 0.6, h), W(z0, h)], lit ? '#d9b590' : '#7a6466', op(0.8));
    if (k % 3 === 1) { s2 += pg([W(z0, h, 0.4), W(z1, h, 0.4), W(z1, h + 3.6, -2.4), W(z0, h + 3.6, -2.4)], lit ? '#6a6a7a' : '#3e3e4a'); for (let i = 0; i < nw; i++) { const zc = z0 + (z1 - z0) * (i + 0.5) / nw; s2 += pg([W(zc - 0.5, h + 0.6, -0.3), W(zc + 0.5, h + 0.6, -0.3), W(zc + 0.5, h + 2, -1.2), W(zc, h + 2.6, -1.2), W(zc - 0.5, h + 2, -1.2)], lit ? '#d8c8b0' : '#6a5c5a') + pg([W(zc - 0.3, h + 0.8, -0.35), W(zc + 0.3, h + 0.8, -0.35), W(zc + 0.3, h + 1.8, -1.1), W(zc - 0.3, h + 1.8, -1.1)], rnd(i + k) < 0.4 ? '#ffd08a' : '#3a3a4c'); } }
    s2 += pg([W(z1 - 2, h, -1), W(z1 - 1.2, h, -1), W(z1 - 1.2, h + 2.6, -1), W(z1 - 2, h + 2.6, -1)], lit ? '#9a5040' : '#4a3030');
    return s2;
  };
  const Lsp = [[5, 14, 21, 0], [14, 23, 17, 1], [23, 33, 22, 2], [33, 44, 16, 3], [44, 57, 19, 4], [57, 72, 16, 1], [72, 92, 20, 2], [92, 118, 17, 0], [118, 150, 19, 3]];
  const Rsp = [[5, 13, 19, 1], [13, 24, 22, 0], [24, 35, 17, 2], [35, 47, 20, 3], [47, 62, 16, 1], [62, 80, 21, 0], [80, 100, 17, 2], [100, 126, 19, 1], [126, 150, 16, 3]];
  const left = Lsp.slice().reverse().map(([a, b, h, k]) => bld(-1, a, b, h, k)).join(''), right = Rsp.slice().reverse().map(([a, b, h, k]) => bld(1, a, b, h, k)).join('');
  // 通りの奥：丸屋根の建物（夕日を背に、かすむ）
  const [ex, ey] = pc(0, 0, 175), es = F / 175;
  const endB = G(ex, ey, es, R(-26, -14, 52, 14, '#8a6a74') + P('M-27 -14L-20 -19H20L27 -14Z', '#7a6070') + R(-5, -34, 10, 20, '#86687a') + R(2, -34, 3, 20, '#a07e86') + P('M-6 -34L0 -50L6 -34Z', '#6e5a6e') + R(-2, -30, 4, 5, '#5a4a5e') + R(-34, -10, 8, 10, '#9a7a80') + R(26, -10, 8, 10, '#9a7a80') + L(rep(9, i => `M${-22 + i * 5.4} -10v4`), '#ffd08a', 1.2, op(0.7)));
  const smoke = rep(5, i => { const [x, y] = pc(-13 - 1.6, 22, 30 + i * 22), s0 = F / (30 + i * 22); return rep(5, j => C(x - j * 6 * s0 + 3 * rnd(i + j), y - j * 5 * s0, (1 + j * 0.7) * s0, '#8a7a88', op(0.32 - j * 0.05))); });
  // 歩道と車道（ぬれた石畳）
  const road = pg([pc(-8.4, 0, 3), pc(8.4, 0, 3), pc(8.4, 0, 400), pc(-8.4, 0, 400)], url(u + 'rd')) + pg([pc(-13, 0, 3), pc(-8.4, 0, 3), pc(-8.4, 0, 400), pc(-13, 0, 400)], url(u + 'sw')) + pg([pc(13, 0, 3), pc(8.4, 0, 3), pc(8.4, 0, 400), pc(13, 0, 400)], url(u + 'sw2'));
  let rows = ''; for (let i = 0; i < 26; i++) { const Z = 150 * 0.86 ** i, y = VY + 1.7 * F / Z, s0 = F / Z; rows += `<path d="M${q(pc(-8.4, 0, Z)[0])} ${q(y)}H${q(pc(8.4, 0, Z)[0])}" stroke="#2a2228" stroke-width="${q(Math.max(0.5, s0 * 0.03))}" stroke-dasharray="${q(s0 * 0.25)} ${q(s0 * 0.04)}" opacity="${q(0.35 - i * 0.006)}"/>`; }
  const sheen = pg([pc(-6, 0, 400), pc(6, 0, 400), pc(5, 0, 5), pc(-5, 0, 5)], url(u + 'sheen'));
  const curbs = L('M' + pp([pc(-8.4, 0, 3), pc(-8.4, 0, 400)]) + 'M' + pp([pc(8.4, 0, 3), pc(8.4, 0, 400)]), '#d8c0a0', 2, op(0.6)) + L('M' + pp([pc(-8.6, 0, 3), pc(-8.6, 0, 400)]) + 'M' + pp([pc(8.6, 0, 3), pc(8.6, 0, 400)]), '#2a2026', 2, op(0.5)) +
    L(rep(12, i => { const Z = 4 * 1.35 ** i; return 'M' + pp([pc(-13, 0, Z), pc(-8.6, 0, Z)]) + 'M' + pp([pc(13, 0, Z), pc(8.6, 0, Z)]); }), '#3a2e30', 1, op(0.3));
  // ガス灯（柱、ガラスの箱、光のにじみ、ぬれた路面の映り込み）
  let lamps = '', glow = '';
  [-8.9, 8.9].forEach(X => { for (let Z = 11; Z < 140; Z *= 1.55) {
    const [x0, y0] = pc(X, 0, Z), [, y1] = pc(X, 4.2, Z), s0 = F / Z;
    lamps += R(x0 - 0.09 * s0, y1, 0.18 * s0, y0 - y1, '#1e1a1c') + R(x0 - 0.18 * s0, y0 - 0.6 * s0, 0.36 * s0, 0.6 * s0, '#1e1a1c') + L(`M${q(x0 - 0.35 * s0)} ${q(y1 + 0.5 * s0)}h${q(0.7 * s0)}`, '#1e1a1c', Math.max(1, 0.06 * s0)) +
      P(`M${q(x0 - 0.2 * s0)} ${q(y1)}l${q(-0.06 * s0)} ${q(-0.62 * s0)}h${q(0.52 * s0)}l${q(-0.06 * s0)} ${q(0.62 * s0)}Z`, '#ffe6b0') + L(`M${q(x0)} ${q(y1)}v${q(-0.62 * s0)}`, '#2a2224', Math.max(0.6, 0.03 * s0)) + P(`M${q(x0 - 0.32 * s0)} ${q(y1 - 0.62 * s0)}l${q(0.32 * s0)} ${q(-0.28 * s0)}l${q(0.32 * s0)} ${q(0.28 * s0)}Z`, '#1e1a1c') + R(x0 - 0.04 * s0, y1 - 1.05 * s0, 0.08 * s0, 0.18 * s0, '#1e1a1c');
    glow += C(x0, y1 - 0.32 * s0, 2.2 * s0, url(u + 'lg')) + C(x0, y1 - 0.32 * s0, 0.16 * s0, '#fff6de', op(0.9)) +
      P(`M${q(x0 - 0.12 * s0)} ${q(y0 + 0.4 * s0)}q${q(0.1 * s0)} ${q(2 * s0)} ${q(-0.04 * s0)} ${q(4.5 * s0)}h${q(0.32 * s0)}q${q(-0.12 * s0)} ${q(-2.5 * s0)} ${q(0.04 * s0)} ${q(-4.5 * s0)}Z`, url(u + 'ref'));
  } });
  // 馬車と人
  const carriage = (X, Z, flip) => { const [x, y] = pc(X, 0, Z), s0 = F / Z / 40; return G(x, y, s0, K.horse(flip ? -150 : 30, 0, 1, '#241c1c', flip) + R(-60, -110, 90, 70, '#2a2024') + R(-54, -100, 30, 26, '#ffcf86', op(0.75)) + R(-64, -116, 98, 8, '#1a1416') + C(-40, -22, 22, 'none', ' stroke="#1a1416" stroke-width="5"') + C(14, -18, 18, 'none', ' stroke="#1a1416" stroke-width="5"') + L('M-40 -44V0M-62 -22H-18M14 -36V0M-4 -18H32', '#1a1416', 2) + C(34, -92, 5, '#ffd690') + L('M30 -60L80 -56', '#1a1416', 3) + E(-20, 0, 90, 6, '#000', op(0.25)), flip); };
  const PW = (X, Z, k, c) => { const [x, y] = pc(X, 0, Z); return fig(x, y, 1.75 * F / Z, c, k, null, '#e8a874', -1); };
  const ppl = PW(-11.2, 12, 3, '#2a2226') + PW(-10.2, 12.6, 4, '#3a2a32') + PW(-11.5, 20, 3, '#2e2a2e') + PW(-10.5, 30, 4, '#3e2e34') + PW(-11, 31, 3, '#2a2226') + PW(-11.8, 52, 3, '#2a2226') + PW(-10.6, 75, 4, '#3a2a32') +
    PW(11.4, 15, 4, '#2a2228') + PW(10.4, 24, 3, '#2a2226') + PW(11.6, 26, 3, '#3a3036') + PW(10.8, 44, 4, '#2e2630') + PW(11.4, 66, 3, '#2a2226') + PW(-1.5, 90, 3, '#2a2226');
  const flock = birds([[760, 330, 0.8], [784, 318, 0.7], [804, 336, 0.6]], '#3a2e38');
  // 夕焼けの雲（通りの奥の空）
  const clouds = `<g filter="url(#${u}cb)">` + rep(6, i => { const x = 600 + rnd(i * 5) * 440, y = 140 + i * 50 + 20 * rnd(i), w = 120 + 160 * rnd(i + 3), h = 8 + 8 * rnd(i + 7); return E(x, y, w, h, '#8a7898', op(0.5)) + E(x + w * 0.1, y + h * 0.5, w * 0.7, h * 0.4, '#f6b98a', op(0.6)); }) + '</g>';
  return [clouds + endB + smoke + road + sheen + rows + curbs + right + left + carriage(-3.5, 26, false) + carriage(4, 60, true) + ppl + lamps + flock, glowS + glow];
}

HD['western-town'] = {
  name: 'れんがの洋館街とガス灯',
  o: {
    time: 'evening', ground: 'city', hz: 590, seed: 47, clouds: false,
    defs: u => lgu(`${u}wl`, 0, 0, 0, 900, [[0, '#ffb070', 0.22], [0.45, '#ff9a60', 0.08], [0.75, '#20141c', 0.15], [1, '#20141c', 0.4]]) + lgu(`${u}wr`, 0, 0, 0, 900, [[0, '#8a7aa8', 0.12], [0.6, '#20141c', 0.1], [1, '#20141c', 0.4]]) +
      lgb(`${u}gls`, 0, 0, 0, 1, [[0, '#9a8cac'], [0.5, '#4a4258'], [1, '#2a2432']]) + lgb(`${u}lwin`, 0, 0, 0, 1, [[0, '#ffe0a0'], [1, '#e8a050']]) +
      lgb(`${u}shop`, 0, 0, 0, 1, [[0, '#ffe2a6'], [0.6, '#f0b060'], [1, '#c07a3a']]) +
      lgu(`${u}rd`, 0, 590, 0, 900, [[0, '#a78a98'], [0.15, '#6e5a66'], [0.6, '#4a3c46'], [1, '#2e262e']]) +
      lgu(`${u}sw`, 0, 590, 0, 900, [[0, '#9a8080'], [1, '#5a4646']]) + lgu(`${u}sw2`, 0, 590, 0, 900, [[0, '#7a6a72'], [1, '#3e3238']]) +
      rgb(`${u}lg`, 0.5, 0.5, 0.5, [[0, '#ffd38a', 0.55], [0.35, '#ffc070', 0.18], [1, '#ffb060', 0]]) +
      lgb(`${u}ref`, 0, 0, 0, 1, [[0, '#ffd08a', 0.45], [1, '#ffd08a', 0]]) + lgu(`${u}sheen`, 0, 590, 0, 900, [[0, '#f0b090', 0.45], [0.3, '#c08a90', 0.18], [1, '#8a6a80', 0]]),
  },
  draw: westernTownScene,
};
