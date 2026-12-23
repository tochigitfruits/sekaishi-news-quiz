// 描き込みを増やした場面（同じIDの場面を上書きする）。部品は js/scenes-kit.js。
// HD[id] = { name, o, draw }（o は frame のオプション、draw(u) は本体のSVG文字列を返す）
// 担当：colosseum / galley / hindu-temple / stupa / maya-pyramid / stone-circle / reed-boat
import * as K from './scenes-kit.js';
const { R, P, C, E, L, G, rep, op, q, rnd } = K;
export const HD = {};

/* ---------- この場面群で使う小さな道具（scenes-hd-b.js と同じもの） ---------- */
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

const useAt = (p0, p1, p2, W, H, href, a = '') => `<use href="#${href}" transform="matrix(${f4((p1[0] - p0[0]) / W)} ${f4((p1[1] - p0[1]) / W)} ${f4((p0[0] - p2[0]) / H)} ${f4((p0[1] - p2[1]) / H)} ${q(p0[0])} ${q(p0[1])})"${a}/>`;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// カサマツ（傘の形の松）：根もと x,y、高さ h
function umbPine(x, y, h, o = {}) {
  const d = o.d || '#34472f', m = o.m || '#4f6640', l = o.l || '#7d9160', t = o.t || '#5a4436', lean = o.lean || 0.06, sd = o.seed || x;
  const tx = x + lean * h, ty = y - h * 0.78, w = h * (o.w || 0.62);
  const trunk = P(`M${q(x - h * 0.03)} ${y}Q${q(x + lean * h * 0.3)} ${q(y - h * 0.4)} ${q(tx - h * 0.015)} ${q(ty)}L${q(tx + h * 0.015)} ${q(ty)}Q${q(x + lean * h * 0.4 + h * 0.03)} ${q(y - h * 0.4)} ${q(x + h * 0.035)} ${y}Z`, t) +
    L(`M${q(tx)} ${q(ty + h * 0.05)}l${q(-w * 0.25)} ${q(-h * 0.06)}M${q(tx)} ${q(ty + h * 0.03)}l${q(w * 0.22)} ${q(-h * 0.07)}`, t, Math.max(1, h * 0.012));
  const cy = ty - h * 0.06, k = h < 150 ? 0.3 : 1;
  return (o.shadow === false ? '' : E(x + h * 0.25, y + 2, w * 0.45, h * 0.035, '#2a2a30', op(0.22))) + trunk +
    blob(tx, cy + h * 0.03, w * 0.48, h * 0.07, 50 * k, h * 0.035, h * 0.065, sd, d) +
    blob(tx - w * 0.04, cy - h * 0.02, w * 0.42, h * 0.07, 44 * k, h * 0.026, h * 0.05, sd + 5, m) +
    blob(tx - w * 0.14, cy - h * 0.06, w * 0.3, h * 0.045, 30 * k, h * 0.016, h * 0.032, sd + 9, l, op(0.9));
}

/* ---------- 円形闘技場（70〜541）昼。完成していたころの外壁を広場から見る ---------- */
// 楕円 長径189m・短径156m・高さ48m。外周80の柱間、3層のアーチ（トスカナ・イオニア・コリント式の付け柱）と、窓と持送りのある最上層
function colosseumScene(u) {
  const hz = 600, F = 1750, eh = 8, D = 300, A = 94.5, B = 78, pc = cam(800, hz, F, eh);
  const at = t => [A * Math.cos(t), D - B * Math.sin(t)];
  // 弧長で80等分
  const M = 1600, cum = [0];
  for (let i = 1; i <= M; i++) { const a = at((i - 1) / M * 2 * Math.PI), b = at(i / M * 2 * Math.PI); cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const per = cum[M], tOf = s => { s = ((s % per) + per) % per; let lo = 0, hi = M; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; } return (lo + (s - cum[lo]) / (cum[hi] - cum[lo])) / M * 2 * Math.PI; };
  const s0 = cum[M / 4] - per / 160; // 正面の中央に柱間の中心
  const h0 = 0.9, Hs = [0, 10.5, 22.35, 33.95, 48].map(v => v + h0);
  const Lx = -0.87, Lz = -0.5; // 光の来る向き（左・手前）
  const W = 68;
  let bays = '', shade = '', top = [], base = [];
  const vis = [];
  for (let k = 0; k < 80; k++) {
    const ta = tOf(s0 + k * per / 80), tb = tOf(s0 + (k + 1) * per / 80), tm = tOf(s0 + (k + 0.5) * per / 80);
    if (Math.sin(tm) * D / B - 1 < 0.02 || Math.sin(tm) < 0) continue;
    vis.push([k, ta, tb, tm]);
  }
  for (const [k, ta, tb, tm] of vis) {
    const [xa, za] = at(ta), [xb, zb] = at(tb);
    const nx = Math.cos(tm) / A, nz = -Math.sin(tm) / B, nl = Math.hypot(nx, nz), b = clamp(((nx * Lx + nz * Lz) / nl + 0.35) / 1.15);
    for (let s = 0; s < 4; s++) {
      const p0 = pc(xb, Hs[s], zb), p1 = pc(xa, Hs[s], za), p2 = pc(xb, Hs[s + 1], zb), H = (Hs[s + 1] - Hs[s]) * 10;
      bays += useAt(p0, p1, p2, W, H, `${u}cs${s}${s === 3 ? k % 2 : ''}`);
    }
    const q4 = [pc(xb, h0, zb), pc(xa, h0, za), pc(xa, 48 + h0, za), pc(xb, 48 + h0, zb)];
    shade += pg(q4, '#3d3036', op(f4(0.74 * (1 - b) ** 1.15))) + (b > 0.6 ? pg(q4, '#fff3d8', op(f4(0.22 * (b - 0.6) / 0.4))) : '');
  }
  for (let i = 0; i <= 60; i++) { const t = 0.27 + (Math.PI - 0.54) * i / 60, [x, z] = at(t); top.push(pc(x, 48 + h0, z)); base.push(pc(x, h0, z)); }
  const [tl, tr] = [vis[vis.length - 1][2], vis[0][1]];
  // 柱間の部品（局所座標：1m＝10、幅68）
  const tv = '#d6c8a9', tvL = '#efe5cd', tvS = '#a9977a', dk = url(u + 'cop'), half = (c1, c2, y0, y1) => R(0, y1, 4.6, y0 - y1, c2) + R(63.4, y1, 4.6, y0 - y1, c1);
  const opening = (yb, ys, r, ins) => {
    const x0 = 34 - r, x1 = 34 + r;
    return P(`M${x0} ${yb}V${ys}A${r} ${r} 0 0 1 ${x1} ${ys}V${yb}Z`, dk) +
      P(`M${x0 + 6} ${yb}V${ys + 6}A${r - 6} ${r - 6} 0 0 1 ${x1 - 6} ${ys + 6}V${yb}Z`, ins) +
      R(x0, yb - 3, 2 * r, 3, '#7a6a56', op(0.6)) +
      P(`M${x1} ${yb}V${ys}A${r} ${r} 0 0 0 34 ${ys - r}A${r - 4} ${r} 0 0 1 ${x1 - 4} ${ys}V${yb}Z`, '#b7a586', op(0.9)) +
      P(`M${x0 - 4} ${ys}A${r + 4} ${r + 4} 0 0 1 ${x1 + 4} ${ys}H${x1}A${r} ${r} 0 0 0 ${x0} ${ys}Z`, '#e6dbc1') +
      R(31.5, ys - r - 5, 5, 6, tvL) + R(x0 - 5, ys - 1, 5, 2.4, tvL) + R(x1, ys - 1, 5, 2.4, '#c9b999');
  };
  const ent = (y0, y1) => R(0, y1, W, y0 - y1, '#d2c4a5') + R(0, y0 - 2, W, 2, '#b3a283') + R(0, y0 - 6, W, 1.2, '#bfae8f') + R(0, y1 + 3, W, 2.6, '#8c7b60') + R(0, y1, W, 3, tvL);
  const ped = (h) => R(0, -h, W, h, '#d1c3a4') + R(0, -h, W, 2, tvL) + R(0, -h + 2, W, 1.6, '#9a8a6e', op(0.7)) + R(0, -2, W, 2, '#b8a789');
  const cap = (y, kind) => kind === 0 ? R(-0.5, y, 5.6, 2.6, '#c4b394') + R(62.4, y, 5.6, 2.6, '#f3ead3') :
    kind === 1 ? R(0, y, 5.2, 2.2, '#c4b394') + R(62.8, y, 5.2, 2.2, '#f3ead3') + C(4.2, y + 3, 1.5, '#b09f80') + C(63.8, y + 3, 1.5, '#e9dec6') :
      P(`M0 ${y}H5.8L4.4 ${y + 5}H0Z`, '#c4b394') + P(`M62.2 ${y}H68V${y + 5}H63.6Z`, '#f3ead3') + R(62.6, y + 2, 4, 1, '#cdbd9d');
  const cs = [
    R(0, -105, W, 105, url(u + 'tw')) + opening(-3, -50, 21, url(u + 'ci1')) + half('#efe5cd', '#b6a585', 0, -92) + R(4.6, -92, 3.4, 89, '#8a7a62', op(0.3)) + cap(-92, 0) + ent(-92, -105) + R(0, -3, W, 3, '#bfae8f'),
    R(0, -118.5, W, 118.5, url(u + 'tw')) + opening(-15, -58.5, 21, url(u + 'ci2')) + ped(15) + half('#efe5cd', '#b6a585', -15, -105) + R(4.6, -105, 3.4, 90, '#8a7a62', op(0.3)) + cap(-105, 1) + ent(-105, -118.5),
    R(0, -116, W, 116, url(u + 'tw')) + opening(-14, -57, 21, url(u + 'ci2')) + ped(14) + half('#efe5cd', '#b6a585', -14, -102) + R(4.6, -102, 3.4, 88, '#8a7a62', op(0.3)) + cap(-102, 2) + ent(-102, -116),
  ];
  const attic = w => R(0, -140.5, W, 140.5, url(u + 'tw')) + ped(12) + half('#ece2c9', '#b9a888', -12, -124) + (w ? R(26, -56, 16, 15, '#3e342c') + R(26, -56, 16, 3, '#2a231e') + R(40, -56, 2, 15, '#c9b999') + R(25, -41, 18, 2, tvL) : '') +
    rep(3, i => { const x = 12 + i * 22; return P(`M${x - 2} -112h4l-0.8 5h-2.4Z`, '#c6b596') + R(x - 2, -107, 4, 1.6, '#7a6a56', op(0.6)) + R(x - 0.7, -168, 1.4, 42, '#6b5a4a', op(0.8)); }) +
    R(0, -140.5, W, 16, '#d6c8aa') + R(0, -140.5, W, 3, tvL) + R(0, -126, W, 2.4, '#8c7b60') + R(0, -132, W, 1.2, '#b3a283');
  const defs = '<defs>' + cs.map((c, i) => `<g id="${u}cs${i}">${c}</g>`).join('') + `<g id="${u}cs30">${attic(false)}</g><g id="${u}cs31">${attic(true)}</g>` +
    lgb(u + 'tw', 0, 0, 0, 1, [[0, '#dccfb2'], [0.7, tv], [1, '#c9b898']]) +
    lgb(u + 'cop', 0, 0, 0, 1, [[0, '#2a2420'], [0.6, '#3c322a'], [1, '#54473a']]) +
    lgb(u + 'ci1', 0, 0, 0, 1, [[0, '#4a3e34'], [0.7, '#6a5948'], [1, '#8a7458']]) +
    lgb(u + 'ci2', 0, 0, 0, 1, [[0, '#3a3029'], [1, '#5a4b3c']]) +
    lgu(u + 'pv', 0, hz, 0, 900, [[0, '#c3baa6'], [0.4, '#b4aa95'], [1, '#9a907e']]) +
    lgu(u + 'cs', 0, 560, 0, 700, [[0, '#3a3040', 0.0], [1, '#3a3040', 0.3]]) + '</defs>';
  // 背景：パラティーノの丘と遠い建物（かすむ）
  const bgB = (x, y, w, h, c, r) => R(x, y - h, w, h, c) + R(x + w * 0.62, y - h, w * 0.38, h, '#8f9aa4', op(0.25)) + (r ? P(`M${x - 4} ${y - h}L${x + w / 2} ${y - h - r}L${x + w + 4} ${y - h}Z`, '#b39a8c') : R(x - 3, y - h - 4, w + 6, 4, '#c2c6c4')) +
    L(rep(Math.floor(w / 16), i => `M${x + 8 + i * 16} ${q(y - h * 0.65)}v${q(h * 0.25)}`), '#8e98a0', 4, op(0.45));
  const bg = `<g opacity="0.85">` + P('M-20 610Q120 520 260 528Q380 534 470 560L520 610Z', '#b3c1bd') + P('M1080 610Q1180 540 1320 548Q1460 556 1620 520V610Z', '#b6c3be') +
    bgB(60, 560, 120, 60, '#cfd2cc', 0) + bgB(190, 548, 160, 44, '#d4d5cd', 22) + bgB(360, 572, 90, 40, '#cbcfca', 16) + bgB(1150, 566, 150, 50, '#d2d4cd', 24) + bgB(1320, 556, 110, 70, '#cdd1cb', 0) + bgB(1450, 560, 120, 46, '#d3d4cd', 18) +
    rep(7, i => umbPine(40 + i * 70 + 30 * rnd(i), 600 - 10 * rnd(i + 3), 70 + 30 * rnd(i * 2), { d: '#8a9c92', m: '#9aab9e', l: '#b2c0b2', t: '#8f948c', shadow: false, seed: i * 7 })) +
    rep(6, i => umbPine(1110 + i * 82 + 30 * rnd(i + 9), 604 - 12 * rnd(i + 5), 64 + 30 * rnd(i * 3), { d: '#8a9c92', m: '#9aab9e', l: '#b2c0b2', t: '#8f948c', shadow: false, seed: i * 9 + 3 })) +
    rep(5, i => cyp2(470 + i * 26 + (i > 2 ? 560 : 0), 606, 50 + 20 * rnd(i), { d: '#7f938a', l: '#9fb0a4', shadow: false })) + '</g>' + R(0, 520, 1600, 100, url(u + 'hz'), op(0.55));
  // 広場の敷石
  const zs = [40, 48, 58, 70, 86, 106, 132, 165, 210, 270];
  const pave = R(0, hz, 1600, 300, url(u + 'pv')) + L(zs.map(z => `M0 ${q(hz + eh * F / z)}H1600`).join(''), '#8a8070', 1.4, op(0.35)) +
    L(rep(31, i => { const X = (i - 15) * 9; return `M${q(800 + X * F / 300)} ${q(hz + eh * F / 300)}L${q(800 + X * F / 36)} ${q(hz + eh * F / 36)}`; }), '#8a8070', 1.2, op(0.28)) +
    rep(26, i => { const z = 45 + 200 * rnd(i * 3), X = (rnd(i * 7) - 0.5) * z * 1.6, y = hz + eh * F / z, w = 9 * F / z * (0.5 + rnd(i)); return R(800 + X * F / z, y - 0.5, w, 3 * F / z * 0.2 + 1, i % 2 ? '#d2c9b6' : '#8f8573', op(0.35)); });
  // 建物の影（右奥の地面）と接地の影
  const bl = base[0], br = base[60];
  const cast = pg([[br[0] - 40, br[1] + 2], [1600, br[1] + 18], [1600, br[1] - 26], [br[0] + 30, br[1] - 18]], '#3a3040', op(0.3)) +
    SL('M' + pp(base), '#3a3036', 4, op(0.45)) + P('M' + pp(base) + `L${q(bl[0])} ${q(bl[1] + 10)}Z`, url(u + 'cs'));
  // 基壇（2段）と、まわりを囲む境界の石柱（キッピ）
  const ring = (a2, b2, H, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const t = 0.22 + (Math.PI - 0.44) * i / n; return pc((A + a2) * Math.cos(t), H, D - (B + b2) * Math.sin(t)); });
  const r0 = ring(2.4, 2.4, 0), r1 = ring(2.4, 2.4, h0 * 0.5), r2 = ring(1.2, 1.2, h0 * 0.5), r3 = ring(1.2, 1.2, h0), r4 = ring(0, 0, h0);
  const podium = pg([...r1, ...r0.slice().reverse()], '#bfae8f') + pg([...r2, ...r1.slice().reverse()], '#e6dcc4') + pg([...r3, ...r2.slice().reverse()], '#c4b496') + pg([...r4, ...r3.slice().reverse()], '#ebe1ca') +
    pg([r0[60], r1[60], r1[40], r0[40]], '#3a3038', op(0.25));
  let c1 = '', c2 = '', c3 = '';
  for (let i = 0; i < 46; i++) {
    const t = 0.3 + (Math.PI - 0.6) * (i + 0.5) / 46, X = (A + 17.5) * Math.cos(t), Z = D - (B + 17.5) * Math.sin(t), [x, y] = pc(X, 0, Z), s1 = F / Z, w = 0.62 * s1, h = 1.75 * s1;
    c1 += `M${q(x - w / 2)} ${q(y)}l${q(w + h * 0.5)} ${q(h * 0.08)}l${q(h * 0.05)} ${q(-h * 0.05)}L${q(x + w / 2)} ${q(y - 1)}Z`;
    c2 += `M${q(x - w / 2)} ${q(y)}V${q(y - h + w * 0.3)}q${q(w / 2)} ${q(-w * 0.5)} ${q(w)} 0V${q(y)}Z`;
    c3 += `M${q(x + w * 0.05)} ${q(y - h + w * 0.2)}h${q(w * 0.45)}V${q(y)}h${q(-w * 0.45)}Z`;
  }
  const cast2 = podium + P(c1, '#3a3040', op(0.25)) + P(c2, '#d9ccb0') + P(c3, '#ad9c7f');
  // 上の縁（空に対する輪郭を少し明るく）、層の境の長い陰
  const rim = SL('M' + pp(top), '#fbf4e2', 1.4, op(0.7));
  // 人
  const sh = [0.5, 0.1];
  const ppl = crowd([[560, 684, 1], [575, 686, 0], [612, 700, 5], [700, 676, 2], [716, 677, 0], [905, 690, 1], [925, 692, 2], [1010, 676, 0], [1180, 702, 5], [1196, 700, 1], [470, 712, 0], [380, 690, 2]], 24, ['#e8dfcc', '#8a4a3c', '#5a5c70', '#d6c7a6', '#6a5440'], sh, '#fff6e2', -1);
  const fore = umbPine(70, 905, 430, { d: '#2f4129', m: '#47603b', l: '#768c58', t: '#5a4436', w: 0.8, lean: 0.16 }) + cyp2(1500, 905, 440, { d: '#26382a', l: '#4e6a44', sun: -1 }) + cyp2(1560, 915, 360, { d: '#2a3c2e', l: '#55704a', sun: -1 }) +
    tree2(1390, 905, 110, { d: '#3f5434', m: '#5d7448', l: '#8fa26a', w: 0.7, sun: -1 });
  const flock = birds([[620, 210, 0.9], [646, 198, 0.7], [668, 216, 0.6], [1080, 170, 0.7]], '#4a4446');
  return defs + bg + pave + cast + cast2 + bays + shade + rim + ppl + flock + fore;
}
HD['colosseum'] = { name: '円形闘技場', o: { ground: 'city', hz: 600, seed: 5, far: 'hills' }, draw: colosseumScene };

/* ---------- ガレー船（三段櫂船、前490年ごろ）昼。帆を張り、三段の櫂で進む ---------- */
// 全長約37m・幅約5m。上段の櫂は張り出し枠（パレクセイレシア）から、中・下段は船腹の櫂穴から。船首の水線に青銅の衝角、船尾は扇形に反り上がる（アプラストン）
function trireme(u, k, x0, y0, s, far = false) {
  const X = v => q(x0 + v * s), Y = v => q(y0 + v * s); // 局所：船首 0 → 船尾 1040、水線 0、上は負
  const pth = (d) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (m, a, b) => `${X(+a)} ${Y(+b)}`);
  const hull = pth('M60 0L60 -30Q56 -56 44 -70L62 -76Q330 -60 640 -62Q880 -66 960 -86Q1012 -110 1020 -150L1036 -140Q1038 -70 994 -24Q960 0 900 2Z');
  const wale = pth('M62 -76Q330 -60 640 -62Q880 -66 960 -86L962 -76Q880 -56 640 -52Q330 -50 64 -64Z');
  let o = '';
  o += P(hull, far ? '#5e5e62' : url(u + 'gh'));
  if (far) return o + P(wale, '#8c8a84') + P(pth('M140 -66L900 -66L900 -46L140 -46Z'), '#7a7470') + L(rep(26, i => `M${X(150 + i * 29)} ${Y(-46)}l${q(-6 * s)} ${q(60 * s)}`), '#5a5654', Math.max(1, 3 * s)) + R(x0 + 520 * s, y0 - 330 * s, 3, 270 * s, '#6a6460') + P(pth('M380 -300Q520 -312 680 -300L672 -120Q520 -110 388 -120Z'), '#e2ddd2');
  // 船腹のつや（上が明るい）と板の継ぎ目
  o += `<g clip-path="url(#${u}gk${k})">` + L(rep(5, i => pth(`M40 ${-14 - i * 11}Q500 ${-8 - i * 11} 1000 ${-30 - i * 13}`)), '#1a1614', 1.2, op(0.45)) +
    L(rep(5, i => pth(`M40 ${-12 - i * 11}Q500 ${-6 - i * 11} 1000 ${-28 - i * 13}`)), '#8a7a6a', 0.8, op(0.3)) + '</g>';
  o += P(wale, '#a88356') + L(pth('M64 -70Q330 -56 640 -57Q880 -60 960 -80'), '#e0c48e', 1.6, op(0.6));
  // 下段・中段の櫂穴（水線近く）
  o += P(rep(27, i => { const x = 150 + i * 28.6; return `M${X(x)} ${Y(-14)}a${q(2.6 * s)} ${q(2 * s)} 0 1 0 ${q(5.2 * s)} 0a${q(2.6 * s)} ${q(2 * s)} 0 1 0 ${q(-5.2 * s)} 0`; }) + rep(27, i => { const x = 164 + i * 28.6; return `M${X(x)} ${Y(-34)}a${q(2.4 * s)} ${q(2 * s)} 0 1 0 ${q(4.8 * s)} 0a${q(2.4 * s)} ${q(2 * s)} 0 1 0 ${q(-4.8 * s)} 0`; }), '#120e0c');
  // 張り出し枠（上段の櫂受け）と甲板の手すり
  o += P(pth('M130 -84L930 -84L940 -62L124 -62Z'), url(u + 'go')) + R(x0 + 124 * s, y0 - 64 * s, 816 * s, 3 * s, '#2a2220', op(0.6)) + R(x0 + 130 * s, y0 - 86 * s, 800 * s, 2.5 * s, '#e9d3a0', op(0.8)) +
    L(rep(29, i => `M${X(140 + i * 28.5)} ${Y(-84)}V${Y(-64)}`), '#4a3626', 1.4 * s, op(0.7)) +
    L(pth('M120 -96L950 -96'), '#5a4632', 2 * s) + L(rep(42, i => `M${X(124 + i * 20)} ${Y(-96)}V${Y(-84)}`), '#5a4632', 1 * s, op(0.8));
  // 船首：衝角（青銅、3枚のひれ）、目の飾り、上の小さな突起
  o += P(pth('M62 -8L8 -2L-14 4L8 10L62 14Z'), url(u + 'ram')) + L(pth('M60 -2L0 2M60 6L0 6M60 11L4 9'), '#5e4a1e', 1.4 * s, op(0.8)) + P(pth('M8 -2L-14 4L8 4Z'), '#f4dc8a', op(0.6)) +
    P(pth('M44 -70L30 -78L26 -74L42 -64Z'), '#3a3230') + P(pth('M56 -60L38 -64L38 -58L56 -54Z'), '#7a6040') +
    E(x0 + 92 * s, y0 - 40 * s, 15 * s, 7 * s, '#e9e1cf') + C(x0 + 90 * s, y0 - 40 * s, 5 * s, '#2a2220') + P(pth('M76 -40Q92 -52 108 -40Q92 -46 76 -40Z'), '#7a2a1e', op(0.8));
  // 船尾：扇形の反り（細い板が広がる）と、舵の櫂
  o += P(pth('M992 -110Q1040 -180 1006 -254L1000 -250Q1020 -200 970 -150Q960 -180 976 -112Z'), '#3a302c') +
    SL(rep(6, i => pth(`M${996 - i * 4} ${-114 + i * 5}Q${1036 - i * 5} ${-190 + i * 4} ${1002 - i * 7} ${-250 + i * 15}`)), '#8a7458', 1 * s, op(0.6)) +
    SL(pth('M1020 -150Q1050 -210 1004 -254'), '#3a302c', 5 * s) + C(x0 + 1003 * s, y0 - 254 * s, 4 * s, '#c9a24a') +
    SL(pth('M930 -92L1000 66'), '#4a3626', 5 * s) + P(pth('M990 42L1012 40L1022 90L1002 96Z'), '#5a4632');
  return o;
}
function galleyScene(u) {
  const y0 = 640, x0 = 270, s = 1.02;
  const X = v => x0 + v * s, Y = v => y0 + v * s;
  // 櫂：上段は張り出し枠から、中・下段は櫂穴から。中ほどまで漕いだ形で水へ
  const oar = (n, x1, dx, yA, yB, len, c, w) => L(rep(n, i => { const x = x1 + i * dx; return `M${q(X(x))} ${q(Y(yA))}L${q(X(x - len))} ${q(Y(yB))}`; }), c, w, ' stroke-linecap="round"');
  const blades = (n, x1, dx, len, yB, f) => P(rep(n, i => { const x = X(x1 + i * dx - len), y = Y(yB); return `M${q(x - 2)} ${q(y - 8)}l5 0l2 10l-9 0Z`; }), f, op(0.85));
  const splash = (n, x1, dx, len, yB) => P(rep(n, i => { const x = X(x1 + i * dx - len), y = Y(yB) + 4; const w = 7 + 8 * rnd(i * 3 + x1); return `M${q(x - w)} ${q(y)}q${q(w / 2)} -4 ${q(w)} -1q${q(w / 2)} -3 ${q(w)} 1q${q(-w)} 3 ${q(-2 * w)} 0Z`; }), '#f4f8f6', op(0.5));
  const oars = oar(27, 152, 28.6, -14, 58, 46, '#4a3828', 2.2) + oar(27, 166, 28.6, -34, 76, 56, '#55402c', 2.4) + oar(29, 142, 28.5, -64, 96, 70, '#5e4730', 2.6) +
    blades(27, 152, 28.6, 46, 58, '#3a2a1e') + blades(27, 166, 28.6, 56, 76, '#3a2a1e') + blades(29, 142, 28.5, 70, 96, '#3a2a1e') +
    splash(27, 152, 28.6, 46, 58) + splash(27, 166, 28.6, 56, 76) + splash(29, 142, 28.5, 70, 96);
  // 帆柱と帆（亜麻の四角い帆、縦の絞り綱）
  const mx = X(520), sail = `M${q(X(372))} ${q(Y(-308))}Q${q(mx)} ${q(Y(-318))} ${q(X(668))} ${q(Y(-308))}Q${q(X(682))} ${q(Y(-200))} ${q(X(660))} ${q(Y(-118))}Q${q(mx)} ${q(Y(-100))} ${q(X(380))} ${q(Y(-118))}Q${q(X(360))} ${q(Y(-200))} ${q(X(372))} ${q(Y(-308))}Z`;
  const rig = SL(`M${q(mx)} ${q(Y(-336))}L${q(X(60))} ${q(Y(-80))}M${q(mx)} ${q(Y(-336))}L${q(X(990))} ${q(Y(-96))}M${q(X(372))} ${q(Y(-308))}L${q(X(300))} ${q(Y(-96))}M${q(X(668))} ${q(Y(-308))}L${q(X(760))} ${q(Y(-96))}`, '#3a2e26', 1.3, op(0.75)) +
    R(mx - 4, Y(-340), 8, 260, url(u + 'gm')) +
    P(sail, url(u + 'gs')) + P(`M${q(X(372))} ${q(Y(-308))}Q${q(mx)} ${q(Y(-318))} ${q(X(668))} ${q(Y(-308))}L${q(X(666))} ${q(Y(-286))}Q${q(mx)} ${q(Y(-296))} ${q(X(374))} ${q(Y(-286))}Z`, '#8a7a66', op(0.18)) +
    SL(rep(7, i => { const x = X(400 + i * 40); return `M${q(x)} ${q(Y(-312))}Q${q(x + (i - 3) * 2)} ${q(Y(-210))} ${q(x)} ${q(Y(-112))}`; }), '#9a8a72', 1.2, op(0.45)) +
    SL(rep(4, i => `M${q(X(376))} ${q(Y(-262 + i * 40))}Q${q(mx)} ${q(Y(-268 + i * 40))} ${q(X(670))} ${q(Y(-262 + i * 40))}`), '#b0a088', 1, op(0.35)) +
    SL(`M${q(X(360))} ${q(Y(-310))}Q${q(mx)} ${q(Y(-322))} ${q(X(680))} ${q(Y(-310))}`, '#4a3626', 4.5) +
    SL(`M${q(X(380))} ${q(Y(-118))}Q${q(mx)} ${q(Y(-100))} ${q(X(660))} ${q(Y(-118))}`, '#8a7a62', 2, op(0.7));
  // 甲板の兵（盾と槍、後ろ姿の小さな人影）、船尾の舵取り
  const ppl = crowd([[X(250), Y(-96), 1], [X(300), Y(-96), 0], [X(430), Y(-96), 2], [X(610), Y(-96), 1], [X(700), Y(-96), 0], [X(790), Y(-96), 6], [X(940), Y(-98), 0]], 40, ['#3a2e28', '#5a3a2c', '#2e2a28'], null, '#9a8064', -1);
  const shields = rep(5, i => { const x = X([262, 312, 442, 622, 712][i]), y = Y(-114); return C(x, y, 10, '#8a6a2a') + C(x - 2, y - 2, 7, '#c9a24a') + C(x - 3, y - 3, 3, '#f4dc8a', op(0.7)); }) + L(rep(4, i => `M${q(X([256, 306, 436, 706][i]) + 6)} ${q(Y(-96))}l-3 -62`), '#3a2e26', 1.6);
  const ship = `<g id="${u}tri">` + rig + trireme(u, 1, x0, y0, s) + ppl + shields + '</g>';
  // 背景：島と、遠くの僚船
  const isl = P('M1060 604Q1150 560 1260 566Q1380 572 1460 596L1500 604Z', '#9fb0a6') + P('M-20 604Q60 570 160 574Q240 578 300 604Z', '#a8b8ae') + R(0, 596, 1600, 10, '#dfe8e8', op(0.35));
  const fleet = `<g opacity="0.6">` + trireme(u, 2, 1370, 618, 0.18, true) + trireme(u, 3, 60, 612, 0.16, true) + '</g>' + R(0, 560, 1600, 70, '#dfe8e8', op(0.18));
  const wake = P(`M${X(-14)} ${Y(4)}Q${X(-40)} ${Y(14)} ${X(-30)} ${Y(30)}Q${X(40)} ${Y(30)} ${X(120)} ${Y(22)}Q${X(40)} ${Y(14)} ${X(-14)} ${Y(4)}Z`, '#f2f6f4', op(0.8)) +
    rep(9, i => SL(`M${q(X(1000 + i * 40))} ${q(Y(16 + i * 6))}q${q(30 + i * 8)} 5 ${q(60 + i * 14)} 0`, '#eef4f2', 3, op(0.6 - i * 0.05))) + SL(`M${X(70)} ${Y(8)}H${X(990)}`, '#eef4f2', 3, op(0.55));
  const waves = rep(46, i => { const t = i / 46, y = 650 + t * t * 240, x = rnd(i * 7 + 3) * 1700 - 50, l = 30 + 120 * t, h = 2 + 5 * t; return SL(`M${q(x)} ${q(y)}Q${q(x + l / 2)} ${q(y - h)} ${q(x + l)} ${q(y)}`, '#f1f6f5', 1 + 2 * t, op(0.2 + 0.12 * rnd(i + 1))) + SL(`M${q(x + l * 0.2)} ${q(y + 3 + h)}H${q(x + l)}`, '#1d3c4c', 1.5 + 2 * t, op(0.18)); });
  const defs = `<defs><clipPath id="${u}gk1"><path d="${'M' + [[60, 0], [60, -30], [44, -70], [62, -76], [640, -62], [960, -86], [1020, -150], [1036, -140], [994, -24], [900, 2]].map(([a, b]) => `${q(X(a))} ${q(Y(b))}`).join('L')}Z"/></clipPath>` +
    lgu(u + 'gh', 0, Y(-90), 0, Y(4), [[0, '#5a4a40'], [0.25, '#3e3430'], [1, '#1c1816']]) +
    lgb(u + 'go', 0, 0, 0, 1, [[0, '#9a7650'], [1, '#6a4e34']]) +
    lgb(u + 'ram', 0, 0, 0, 1, [[0, '#e0bc68'], [0.5, '#a8843a'], [1, '#6a5020']]) +
    lgb(u + 'gm', 0, 0, 1, 0, [[0, '#a8845a'], [1, '#4a3626']]) +
    lgb(u + 'gs', 0, 0, 1, 0.25, [[0, '#fbf4e4'], [0.55, '#eadfca'], [1, '#bfb19a']]) +
    lgu(u + 'wt', 0, 600, 0, 900, [[0, '#d6e4e4', 0.3], [0.3, '#5f8a96', 0.1], [1, '#1d3c4c', 0.5]]) +
    waterDefs(u, 640, 900, 0.9) + '</defs>';
  return defs + isl + fleet + R(0, 600, 1600, 300, url(u + 'wt')) + waves + mirror(u, 640, `${u}tri`, 0.5) + oars + ship + wake + birds([[300, 220, 1], [326, 206, 0.8], [1120, 180, 0.7]], '#4a4448');
}
HD['galley'] = { name: 'ガレー船', o: { ground: 'water', hz: 600, far: 'hills', seed: 15 }, draw: galleyScene };

/* ---------- 石の円柱遺跡（ストーンヘンジ型、前2500〜前1200ごろの完成した姿）朝 ---------- */
// サルセン石の外環：直径約33m、立石30本（高さ約4.1m・幅2.1m・厚さ1.1m）に横石を連ねる。内側に5組のトリリトン（6.0〜7.3m）の馬てい形、ブルーストーンの環。外に土手と堀
function stoneCircleScene(u) {
  const hz = 385, F = 1640, eh = 8, D = 56, pc = cam(800, hz, F, eh);
  const Lv = [-0.86, -0.5]; // 光の来る向き（XZ）
  const sv = [1.25, -0.32]; // 影の伸びる向き（右・やや手前）
  const items = [];
  const col = (b) => { const k = clamp(b); const m = (a, c) => Math.round(a + (c - a) * k); return `rgb(${m(92, 232)},${m(94, 220)},${m(98, 196)})`; };
  // 箱：中心 cx,cz、向き（接線）ax,az、幅 w、厚さ d、高さ h0〜h1、上面のゆがみ j
  const box = (cx, cz, ax, az, w, d, h0, h1, seed, lint = false) => {
    const nx = -az, nz = ax; // 外向きの法線（円の外側）
    const c = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([a, b]) => [cx + ax * a + nx * b, cz + az * a + nz * b]);
    const jt = i => lint ? 0 : (rnd(seed * 4 + i) - 0.5) * 0.35 - (i % 2 ? 0.1 : 0);
    const tp = lint ? 1 : 0.9, top = c.map((p, i) => pc(cx + (p[0] - cx) * tp, h1 + jt(i), cz + (p[1] - cz) * tp)), bot = c.map(p => pc(p[0], h0, p[1]));
    let s = '';
    const faces = [];
    for (let i = 0; i < 4; i++) {
      const a = c[i], b = c[(i + 1) % 4], fx = (a[0] + b[0]) / 2, fz = (a[1] + b[1]) / 2;
      let ex = b[1] - a[1], ez = -(b[0] - a[0]); const el = Math.hypot(ex, ez); ex /= el; ez /= el;
      if ((fx - cx) * ex + (fz - cz) * ez < 0) { ex = -ex; ez = -ez; }
      if (ex * (0 - fx) + ez * (0 - fz) <= 0) continue;
      const br = 0.22 + 0.68 * Math.max(0, ex * Lv[0] + ez * Lv[1]) ** 0.8, fp = [bot[i], bot[(i + 1) % 4], top[(i + 1) % 4], top[i]];
      faces.push(pg(fp, col(br)) + (lint || h1 < 3 ? '' : pg(fp, url(u + 'sfd')) + SL(`M${q(fp[3][0] * 0.7 + fp[2][0] * 0.3)} ${q(fp[3][1] + 3)}L${q(fp[0][0] * 0.65 + fp[1][0] * 0.35)} ${q(fp[0][1] - 6)}`, '#4e4c48', 1, op(0.25))));
    }
    s += faces.join('') + pg(top, col(0.95));
    // 地衣と風化のしみ（手前の面に）
    if (!lint && h1 - h0 > 3) {
      const [x, y] = pc(cx, (h0 + h1) / 2, cz), sc = F / cz;
      s += blob(x, y - (h1 - h0) * sc * 0.15, w * sc * 0.3, (h1 - h0) * sc * 0.35, 6, sc * 0.05, sc * 0.14, seed * 7, '#d6d29e', op(0.22)) +
        blob(x, y + (h1 - h0) * sc * 0.1, w * sc * 0.3, (h1 - h0) * sc * 0.3, 4, sc * 0.04, sc * 0.1, seed * 9, '#eceadf', op(0.2));
    }
    return s;
  };
  const shadowOf = (cx, cz, ax, az, w, h) => {
    const b1 = [cx - ax * w / 2, cz - az * w / 2], b2 = [cx + ax * w / 2, cz + az * w / 2], v = [sv[0] * h, sv[1] * h];
    return 'M' + pp([pc(b1[0], 0, b1[1]), pc(b2[0], 0, b2[1]), pc(b2[0] + v[0], 0, b2[1] + v[1]), pc(b1[0] + v[0], 0, b1[1] + v[1])]) + 'Z';
  };
  let shadows = '';
  const rot = 0.35; // 馬てい形の開く向き
  // 外環（サルセン）
  const Rs = 16.5;
  for (let i = 0; i < 30; i++) {
    const a = rot + i / 30 * Math.PI * 2, cx = Rs * Math.cos(a), cz = D + Rs * Math.sin(a), ax = -Math.sin(a), az = Math.cos(a);
    const h = 4.1 + (rnd(i * 3) - 0.5) * 0.2;
    items.push([cz, box(cx, cz, ax, az, 2.1, 1.1, 0, h, i + 1)]);
    shadows += shadowOf(cx, cz, ax, az, 2.1, h);
    const a2 = a + Math.PI / 30, mx = Rs * Math.cos(a2), mz = D + Rs * Math.sin(a2);
    items.push([mz - 0.3, box(mx, mz, -Math.sin(a2), Math.cos(a2), 2 * Math.PI * Rs / 30 + 0.05, 1.0, 4.1, 4.9, 50 + i, true)]);
  }
  // ブルーストーンの環
  for (let i = 0; i < 44; i++) {
    const a = rot + (i + 0.5) / 44 * Math.PI * 2, r = 11.6, cx = r * Math.cos(a), cz = D + r * Math.sin(a), h = 1.6 + 0.6 * rnd(i * 7);
    items.push([cz, box(cx, cz, -Math.sin(a), Math.cos(a), 0.9, 0.6, 0, h, 100 + i)]);
    shadows += shadowOf(cx, cz, -Math.sin(a), Math.cos(a), 0.9, h);
  }
  // トリリトン（馬てい形、開く側は右手前）
  const tri = [[-0.95, 6.0], [-0.45, 6.5], [0, 7.3], [0.45, 6.5], [0.95, 6.0]];
  tri.forEach(([k, h], i) => {
    const a = rot + Math.PI + k * 1.35, r = 7.4 - Math.abs(k) * 1.2, cx = r * Math.cos(a), cz = D + r * Math.sin(a), ax = -Math.sin(a), az = Math.cos(a);
    for (const sg of [-1, 1]) { const ox = cx + ax * sg * 1.3, oz = cz + az * sg * 1.3; items.push([oz, box(ox, oz, ax, az, 2.2, 1.3, 0, h, 200 + i * 2 + sg)]); shadows += shadowOf(ox, oz, ax, az, 2.2, h); }
    items.push([cz - 0.5, box(cx, cz, ax, az, 5.0, 1.1, h, h + 1.0, 220 + i, true)]);
  });
  items.sort((a, b) => b[0] - a[0]);
  // 土手と堀（奥側だけ見える）、ヒールストーン、地平の古墳
  const bank = Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (0.05 + 0.9 * i / 40); return [50 * Math.cos(a), D + 50 * Math.sin(a)]; });
  const bankS = pg([...bank.map(([x, z]) => pc(x, 1.2, z)), ...bank.slice().reverse().map(([x, z]) => pc(x * 1.06, 0, D + (z - D) * 1.06))], '#93a46a') + SL('M' + pp(bank.map(([x, z]) => pc(x, 1.2, z))), '#c9d29a', 2, op(0.8)) +
    SL('M' + pp(bank.map(([x, z]) => pc(x * 0.95, 0, D + (z - D) * 0.95))), '#5e7044', 3, op(0.45));
  const heel = box(26, D + 72, 1, 0, 2.4, 2.0, 0, 4.7, 300);
  const barrows = rep(6, i => { const x = 120 + i * 260 + 60 * rnd(i), w = 40 + 30 * rnd(i + 2), y = 387 + 6 * rnd(i + 5); return P(`M${q(x - w)} ${q(y)}Q${q(x)} ${q(y - w * 0.35)} ${q(x + w)} ${q(y)}Z`, '#8fa08c') + P(`M${q(x)} ${q(y - w * 0.18)}Q${q(x + w * 0.6)} ${q(y - w * 0.12)} ${q(x + w)} ${q(y)}H${q(x)}Z`, '#7f9080', op(0.6)); });
  // 草地：ゆるい起伏、刈り跡のような明暗、手前の草
  const ground = P('M-20 401Q300 389 640 397Q1000 407 1300 393Q1450 389 1620 395V900H-20Z', url(u + 'scg')) + `<g opacity="0.55">${R(0, 385, 1600, 515, '#000', ` filter="url(#${u}tx)"`)}</g>` +
    P('M-20 520Q400 490 800 520Q1200 550 1620 510V570Q1200 600 800 580Q400 560 -20 580Z', '#b9c58a', op(0.25)) +
    L(rep(60, i => { const x = rnd(i * 5) * 1600, y = 405 + (rnd(i * 9) ** 0.7) * 470, l = 10 + 30 * (y - 385) / 515; return `M${q(x)} ${q(y)}q${q(l * 0.5)} -2 ${q(l)} 0`; }), '#6f8450', 1.4, op(0.4));
  const fore = P('M-20 900V840Q300 826 620 860Q700 872 760 900Z', '#6a8250', op(0.7)) + P('M1000 900Q1200 846 1420 840Q1540 838 1620 846V900Z', '#6a8250', op(0.7)) +
    L(rep(40, i => { const x = i < 20 ? 10 + i * 26 : 1180 + (i - 20) * 22, y = i < 20 ? 840 - 10 * Math.sin(i / 3) : 840 + 4 * Math.sin(i); const h = 22 + 26 * rnd(i); return `M${q(x)} ${q(y + 30)}q${q(4 - 8 * rnd(i + 1))} ${q(-h * 0.6)} ${q(10 - 20 * rnd(i + 2))} ${q(-h)}`; }), '#4a6236', 2, op(0.8)) +
    L(rep(30, i => { const x = i < 15 ? 20 + i * 34 : 1200 + (i - 15) * 28, y = 836 + 10 * rnd(i); return `M${q(x)} ${q(y + 20)}q3 -18 ${q(8 * rnd(i) - 4)} -30`; }), '#a2b47a', 1.4, op(0.7));
  const ppl = [[-21, 44, 0], [-20.4, 44.6, 2], [19, 41, 0], [19.6, 41.5, 2], [27, 62, 0], [-27, 60, 1], [3, 33, 0]].map(([X, Z, k], i) => { const [x, y] = pc(X, 0, Z); return fig(x, y, 1.7 * F / Z, ['#5a4a3c', '#7a6a52', '#3e3630'][i % 3], k, [1.1, 0.08], '#e8c89a', -1); }).join('');
  const defs = '<defs>' + lgb(u + 'sfd', 0, 0, 0, 1, [[0, '#fff6e0', 0.12], [0.5, '#000', 0], [1, '#20242a', 0.3]]) + lgu(u + 'scg', 0, 385, 0, 900, [[0, '#a7b882'], [0.4, '#8ea466'], [1, '#6c8448']]) + '</defs>';
  return defs + barrows + R(0, 355, 1600, 60, url(u + 'hz'), op(0.5)) + ground + bankS + heel + P(shadows, '#2e3a30', op(0.28)) + items.map(x => x[1]).join('') + ppl + fore +
    birds([[980, 250, 1], [1006, 238, 0.8], [1030, 256, 0.7], [520, 300, 0.6]], '#4a4448');
}
HD['stone-circle'] = { name: '石の円柱遺跡', o: { time: 'morning', far: 'hills', hz: 385, seed: 21, sunAt: [290, 290] }, draw: stoneCircleScene };

/* ---------- 寺院の仏塔（ストゥーパ、サーンチー型）昼。南東から、2つの門（トーラナ）ごしに ---------- */
// 覆鉢（直径約32m・高さ約12m）を高さ約4.3mの円い基壇（周りに上の繞道と階段）に載せ、頂に平頭（四角い欄楯）と三重の傘蓋。地上の欄楯（高さ約3.1m、柱と3本のレンズ形の貫と笠石）と、4方の門（高さ約10m、柱2本に渦巻き端の梁3段）
function stupaScene(u) {
  const hz = 600, F = 1200, eh = 3, D = 70, Xc = -9, pc = cam(960, hz, F, eh);
  const Lv = [-0.8, -0.6];
  const P3 = (r, a, h) => pc(Xc + r * Math.cos(a), h, D + r * Math.sin(a));
  const arc = (r, h, a0, a1, n = 40) => Array.from({ length: n + 1 }, (_, i) => P3(r, a0 + (a1 - a0) * i / n, h));
  const band = (r, h0, h1, a0, a1, f, x = '') => pg([...arc(r, h0, a0, a1), ...arc(r, h1, a1, a0)], f, x);
  const deg = Math.PI / 180, A0 = -180 * deg, A1 = 0;
  // 基壇（メーディ）と上の繞道の欄楯
  const drum = band(18.3, 0, 4.3, A0, A1, url(u + 'stl')) + band(18.3, 0, 0.5, A0, A1, '#9a8468', op(0.5)) + band(18.4, 4.1, 4.4, A0, A1, '#f1e7d2') +
    band(18.0, 4.4, 5.5, A0, A1, url(u + 'stl')) + L(rep(70, i => { const a = A0 + Math.PI * (i + 0.5) / 70, [x, y] = P3(18.0, a, 4.4), [, y2] = P3(18.0, a, 5.5); return `M${q(x)} ${q(y)}V${q(y2)}`; }), '#8a7458', 1.4, op(0.6)) +
    band(18.0, 5.3, 5.6, A0, A1, '#efe4cc');
  // 覆鉢（ドーム）：左上から光
  const dc = pc(Xc, 5.5, D), dr = 16.15 * F / D, dt = pc(Xc, 17.4, D);
  const domeD = `M${q(dc[0] - dr)} ${q(dc[1])}C${q(dc[0] - dr)} ${q(dc[1] - (dc[1] - dt[1]) * 0.72)} ${q(dc[0] - dr * 0.58)} ${q(dt[1])} ${q(dc[0])} ${q(dt[1])}C${q(dc[0] + dr * 0.58)} ${q(dt[1])} ${q(dc[0] + dr)} ${q(dc[1] - (dc[1] - dt[1]) * 0.72)} ${q(dc[0] + dr)} ${q(dc[1])}Z`;
  const dome = P(domeD, url(u + 'sdm')) + `<clipPath id="${u}sdk"><path d="${domeD}"/></clipPath><g clip-path="url(#${u}sdk)">` +
    L(rep(9, i => { const y = dt[1] + (dc[1] - dt[1]) * (0.18 + i * 0.1); return `M${q(dc[0] - dr)} ${q(y)}Q${q(dc[0])} ${q(y + 6 + i)} ${q(dc[0] + dr)} ${q(y)}`; }), '#9a8a70', 1, op(0.1)) +
    L(rep(7, i => { const x = dc[0] - dr * 0.8 + i * dr * 0.12 + 10 * rnd(i); return `M${q(x)} ${q(dt[1] + 30 + 30 * rnd(i + 3))}q${q(2 * rnd(i))} ${q(40 + 40 * rnd(i + 5))} 0 ${q(80 + 60 * rnd(i + 7))}`; }), '#8a7a62', 2, op(0.12)) + '</g>';
  // 平頭と傘蓋
  const hb = [[-1.8, -1.8], [1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]].map(([a, b]) => { const r = 0.6, c = Math.cos(r), s = Math.sin(r); return [Xc + a * c - b * s, D + a * s + b * c]; });
  const hp = (h) => hb.map(([x, z]) => pc(x, h, z));
  const b0 = hp(17.0), b1 = hp(18.9);
  const harmika = pg([b0[0], b0[1], b1[1], b1[0]], '#d8c6a4') + pg([b0[3], b0[0], b1[0], b1[3]], '#f0e4cc') + pg(b1, '#f6eddb') +
    L(rep(6, i => { const t = (i + 0.5) / 6, x0 = b0[0][0] + (b0[1][0] - b0[0][0]) * t, y0 = b0[0][1] + (b0[1][1] - b0[0][1]) * t; return `M${q(x0)} ${q(y0)}v${q(b1[0][1] - b0[0][1])}`; }), '#9a8468', 1.6) +
    L(rep(5, i => { const t = (i + 0.5) / 5, x0 = b0[3][0] + (b0[0][0] - b0[3][0]) * t, y0 = b0[3][1] + (b0[0][1] - b0[3][1]) * t; return `M${q(x0)} ${q(y0)}v${q(b1[0][1] - b0[0][1])}`; }), '#b8a280', 1.4) +
    L(`M${pp([b0[3], b0[0], b0[1]].map(p => [p[0], p[1] - 9]))}M${pp([b0[3], b0[0], b0[1]].map(p => [p[0], p[1] - 17]))}`, '#a8926e', 1.6);
  const pole = pc(Xc, 18.9, D), ptop = pc(Xc, 23.2, D);
  const um = (h, r) => { const [x, y] = pc(Xc, h, D), w = r * F / D; return E(x, y + 2, w, w * 0.16, '#9a8468') + P(`M${q(x - w)} ${q(y + 1)}Q${q(x)} ${q(y - w * 0.45)} ${q(x + w)} ${q(y + 1)}Q${q(x)} ${q(y + w * 0.2)} ${q(x - w)} ${q(y + 1)}Z`, url(u + 'sum')) + R(x - 2, y + 2, 4, 6, '#8a7458'); };
  const chattra = R(pole[0] - 2, ptop[1], 4, pole[1] - ptop[1], '#8a7458') + um(20.0, 2.4) + um(21.4, 1.9) + um(22.7, 1.4);
  // 南の階段（基壇へ上る）
  const sa = -128 * deg, st = [-Math.sin(sa), Math.cos(sa)], so = [Math.cos(sa), Math.sin(sa)];
  const sp = (t, o, h) => { const r = 18.3 + o; return pc(Xc + r * so[0] + st[0] * t, h, D + r * so[1] + st[1] * t); };
  const stairs = pg([sp(-7, 0, 0), sp(-7, 2.6, 0), sp(0, 2.6, 4.4), sp(0, 0, 4.4)], '#cdb894') + pg([sp(-7, 2.6, 0), sp(0, 2.6, 4.4), sp(0, 2.6, 4.9), sp(-7, 2.6, 0.5)], '#a68e6c') +
    L(rep(12, i => { const t = -7 + i * 7 / 12, h = 4.4 * (i / 12); return 'M' + pp([sp(t, 0, h), sp(t, 2.6, h)]); }), '#8a7458', 1.2, op(0.7)) +
    pg([sp(0, 0, 4.4), sp(0, 2.6, 4.4), sp(6, 2.6, 4.4), sp(6, 0, 4.4)], '#e6d8bc');
  // 地上の欄楯：柱、3本の貫、笠石（門の所は開く）
  const gates = [-90 * deg, -180 * deg, 0], gap = 7 * deg, Rr = 21.5;
  const open = a => gates.some(g => Math.abs(a - g) < gap);
  let posts = '';
  const segs = [];
  let cur = null;
  for (let a = A0 - 5 * deg; a <= A1 + 5 * deg; a += 0.5 * deg) { if (open(a)) { if (cur) { segs.push([cur, a]); cur = null; } } else if (!cur) cur = a; }
  if (cur) segs.push([cur, A1 + 5 * deg]);
  const nPost = 100;
  for (let i = 0; i < nPost; i++) {
    const a = A0 - 5 * deg + (190 * deg) * (i + 0.5) / nPost;
    if (open(a)) continue;
    const ta = 0.3 / Rr, nx = Math.cos(a), nz = Math.sin(a), br = clamp(0.25 + 0.75 * Math.max(0, nx * Lv[0] + nz * Lv[1]));
    const f = [P3(Rr + 0.25, a - ta, 0), P3(Rr + 0.25, a + ta, 0), P3(Rr + 0.25, a + ta, 2.65), P3(Rr + 0.25, a - ta, 2.65)];
    const sd = [P3(Rr + 0.25, a + ta, 0), P3(Rr - 0.25, a + ta, 0), P3(Rr - 0.25, a + ta, 2.65), P3(Rr + 0.25, a + ta, 2.65)];
    const l = Math.round(140 + 90 * br);
    posts += (a > -60 * deg ? pg(sd, '#8e7658') : '') + pg(f, `rgb(${l + 22},${l},${Math.round(l * 0.82)})`);
  }
  const rail = segs.map(([a0, a1]) => band(Rr - 0.2, 0, 2.65, a0, a1, '#6e5a46') + band(Rr + 0.1, 0.5, 0.95, a0, a1, url(u + 'srb')) + band(Rr + 0.1, 1.15, 1.6, a0, a1, url(u + 'srb')) + band(Rr + 0.1, 1.8, 2.25, a0, a1, url(u + 'srb'))).join('') + posts +
    segs.map(([a0, a1]) => band(Rr + 0.3, 2.6, 3.15, a0, a1, url(u + 'srb')) + SL('M' + pp(arc(Rr + 0.3, 3.15, a0, a1, 30)), '#f4e8d0', 2, op(0.8)) + SL('M' + pp(arc(Rr + 0.3, 2.6, a0, a1, 30)), '#6e5a44', 1.6, op(0.5))).join('') +
    segs.map(([a0, a1]) => SL('M' + pp(arc(Rr + 0.6, 0, a0, a1, 30)), '#4a3a30', 4, op(0.35))).join('');
  // 門（トーラナ）：門の面を局所座標で描く（1m＝10、幅 −36〜36、下が0）
  const torana = (k) => {
    const pst = (x) => R(x - 4.5, -86, 9, 86, url(u + 'stp')) + R(x - 4.5, -86, 9, 4, '#f2e4c8') + R(x + 2, -86, 2.5, 86, '#7a6248', op(0.5)) + L(`M${x - 4.5} -20H${x + 4.5}M${x - 4.5} -40H${x + 4.5}M${x - 4.5} -60H${x + 4.5}`, '#8e7658', 0.8, op(0.6));
    const beam = (y, w, h) => P(`M${-w} ${y}H${w}V${y - h}H${-w}Z`, url(u + 'stb')) + R(-w, y - h, 2 * w, 1.6, '#f6ead0') + R(-w, y - 1.6, 2 * w, 1.6, '#6e5a44', op(0.6)) +
      [-1, 1].map(sg => C(sg * w, y - h / 2, h * 0.62, '#cdb48e') + C(sg * w - sg * 0.6, y - h / 2 - 0.6, h * 0.42, '#e8d6b2') + C(sg * w, y - h / 2, h * 0.2, '#8e7658')).join('') +
      L(rep(5, i => `M${-w + 10 + i * (2 * w - 20) / 4} ${y - h + 2}v${h - 4}`), '#9a8264', 0.8, op(0.5));
    const die = (x, y) => R(x - 3.2, y - 7, 6.4, 7, '#d2bb96') + R(x + 1.2, y - 7, 2, 7, '#8e7658', op(0.6));
    const tri = (x, y, s) => P(`M${x - 3 * s} ${y}Q${x - 4 * s} ${y - 6 * s} ${x - 1.5 * s} ${y - 9 * s}Q${x} ${y - 6 * s} ${x} ${y - 11 * s}Q${x} ${y - 6 * s} ${x + 1.5 * s} ${y - 9 * s}Q${x + 4 * s} ${y - 6 * s} ${x + 3 * s} ${y}Z`, '#d6c09c') + C(x, y - 4 * s, 2.2 * s, '#a08868');
    const wheel = (x, y) => C(x, y - 7, 6.4, '#d8c29e') + C(x, y - 7, 4.6, '#b29a76') + L(rep(4, i => { const a = i * Math.PI / 4; return `M${q(x + Math.cos(a) * 4.4)} ${q(y - 7 + Math.sin(a) * 4.4)}L${q(x - Math.cos(a) * 4.4)} ${q(y - 7 - Math.sin(a) * 4.4)}`; }), '#e9d8b8', 1) + R(x - 1.2, y - 1, 2.4, 1, '#a08868');
    const brk = (sg) => P(`M${sg * 12.5} -62L${sg * 22} -70L${sg * 22} -66L${sg * 13} -58Z`, '#b39a76');
    return pst(-16) + pst(16) + brk(-1) + brk(1) +
      beam(-54, 29, 8.5) + die(-16, -62.5) + die(16, -62.5) + R(-8, -62.5, 16, 7, '#c8b08a', op(0.85)) + beam(-69.5, 31, 8.5) + die(-16, -78) + die(16, -78) + R(-3, -78, 6, 7, '#c8b08a') + beam(-85, 32, 8.5) +
      tri(-24, -93.5, 1) + tri(24, -93.5, 1) + wheel(0, -93.5) + C(-11, -95.5, 2.4, '#c8b08a') + C(11, -95.5, 2.4, '#c8b08a');
  };
  const gate = (a, k) => {
    const r = 25, c = [Xc + r * Math.cos(a), D + r * Math.sin(a)], t = [-Math.sin(a), Math.cos(a)];
    const pL = [c[0] - t[0] * 3.6, c[1] - t[1] * 3.6], pR = [c[0] + t[0] * 3.6, c[1] + t[1] * 3.6];
    let A = pL, B = pR; if (pc(A[0], 0, A[1])[0] > pc(B[0], 0, B[1])[0]) [A, B] = [B, A];
    const p0 = pc(A[0], 0, A[1]), p1 = pc(B[0], 0, B[1]), p2 = pc(A[0], 10, A[1]);
    const g = plane([(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], p1, [(p0[0] + p1[0]) / 2 + (p2[0] - p0[0]), (p0[1] + p1[1]) / 2 + (p2[1] - p0[1])], 36, 100, torana(k));
    // 影（右下へ）
    const sv = [5, -1.5], g0 = pc(c[0], 0, c[1]);
    const shd = pg([pc(A[0], 0, A[1]), pc(B[0], 0, B[1]), pc(B[0] + sv[0], 0, B[1] + sv[1]), pc(A[0] + sv[0], 0, A[1] + sv[1])], '#3a2e2a', op(0.12)) +
      E(g0[0] - (g0[0] - p0[0]) * 0.9, g0[1] + 2, 9, 3, '#3a2e2a', op(0.35)) + E(g0[0] + (p1[0] - g0[0]) * 0.9, (p1[1] + g0[1]) / 2 + 2, 9, 3, '#3a2e2a', op(0.35));
    return shd + g;
  };
  // 背景の林、地面、道、人
  const bgTrees = rep(13, i => { const x = 40 + i * 125 + 40 * rnd(i), y = 604 - 6 * rnd(i + 2), h = 50 + 40 * rnd(i * 3); return R(x - 2, y - h * 0.45, 4, h * 0.45, '#8f9488') + blob(x, y - h * 0.62, h * 0.38, h * 0.26, 9, h * 0.12, h * 0.2, i * 13, '#8c9c8a') + blob(x - h * 0.08, y - h * 0.7, h * 0.26, h * 0.16, 6, h * 0.08, h * 0.13, i * 17, '#a9b8a4'); });
  const ground = P(`M-20 900V700Q400 660 800 664Q1200 668 1620 700V900Z`, '#c6a77e', op(0.35)) + P(`M${q(P3(25, gates[0], 0)[0] - 36)} ${q(P3(25, gates[0], 0)[1])}H${q(P3(25, gates[0], 0)[0] + 36)}L${q(P3(25, gates[0], 0)[0] + 170)} 900H${q(P3(25, gates[0], 0)[0] - 150)}Z`, '#e2cda6', op(0.6)) +
    L(rep(30, i => { const x = rnd(i * 3) * 1600, y = 640 + rnd(i * 7) * 250, l = 10 + 30 * rnd(i); return `M${q(x)} ${q(y)}h${q(l)}`; }), '#9a7a58', 1.4, op(0.3));
  const ppl = crowd([[560, 760, 0], [580, 764, 5], [430, 700, 0], [930, 712, 5], [1080, 694, 2], [1250, 720, 0], [1110, 700, 5]], 46, ['#b8642e', '#e8dcc6', '#a8562a', '#6a5440'], [0.6, 0.08], '#f6dcb0', -1);
  const fore = tree2(1510, 905, 280, { d: '#3e5232', m: '#5a7044', l: '#8aa066', w: 0.6, seed: 77, sun: -1 }) + tree2(70, 910, 240, { d: '#3e5232', m: '#5a7044', l: '#8aa066', w: 0.55, seed: 41, sun: -1 });
  const defs = '<defs>' + rgu(u + 'sdm', dc[0] - dr * 0.4, dt[1] + 40, dr * 1.5, [[0, '#fbf4e4'], [0.35, '#ece0c6'], [0.75, '#c9b592'], [1, '#a8926e']]) +
    lgu(u + 'stl', 480, 0, 1120, 0, [[0, '#ecdfc4'], [0.5, '#d2bf9c'], [1, '#9e8868']]) +
    lgu(u + 'srb', 380, 0, 1250, 0, [[0, '#e0c8a2'], [0.5, '#c9ad86'], [1, '#9a7e5e']]) +
    lgb(u + 'stp', 0, 0, 1, 0, [[0, '#ead6b2'], [0.6, '#cdb28a'], [1, '#a68c6a']]) + lgb(u + 'stb', 0, 0, 0, 1, [[0, '#e2cca6'], [1, '#bea27c']]) +
    lgb(u + 'sum', 0, 0, 1, 0, [[0, '#ecdcc0'], [1, '#a8926e']]) + '</defs>';
  return defs + bgTrees + ground + drum + stairs + dome + harmika + chattra + gate(gates[1], 1) + gate(gates[2], 2) + rail + gate(gates[0], 0) + ppl + fore +
    birds([[600, 250, 1], [626, 238, 0.8], [1100, 200, 0.7]], '#4a4448');
}
HD['stupa'] = { name: '寺院の仏塔（ストゥーパ）', o: { far: 'hills', hz: 600, seed: 9, ground: 'dirt' }, draw: stupaScene };

/* ---------- マヤのピラミッド（古典期の神殿ピラミッド、ティカル型）昼。広場から見上げる ---------- */
// 高さ約47m：9段のテラス（各約3.3m、下が垂直・上がせり出す前掛けの形）を急な勾配で積み、正面に幅約10mの急な階段。頂に1つの戸口の神殿と、高い屋根飾り（ルーフコーム）
function mayaScene(u) {
  const hz = 650, F = 1050, eh = 1.7, pc = cam(800, hz, F, eh), th = 24 * Math.PI / 180;
  const ea = [Math.cos(th), -Math.sin(th)], eb = [Math.sin(th), Math.cos(th)], O = [6, 96];
  const W = (a, b, h) => pc(O[0] + a * ea[0] + b * eb[0], h, O[1] + a * ea[1] + b * eb[1]);
  const quadF = (a0, a1, b, h0, h1, f, x = '') => pg([W(a0, b, h0), W(a1, b, h0), W(a1, b, h1), W(a0, b, h1)], f, x); // 正面（b 一定）
  const quadR = (a, b0, b1, h0, h1, f, x = '') => pg([W(a, b0, h0), W(a, b1, h0), W(a, b1, h1), W(a, b0, h1)], f, x); // 右の側面（a 一定）
  let pyr = '';
  const N = 9, H0 = 30, tw = 3.333;
  for (let k = 0; k < N; k++) {
    const h0 = k * tw, h1 = h0 + tw, hm = h0 + tw * 0.42, w = 17 - k * 1.17, d = 15 - k * 1.06, w2 = w - 0.75, d2 = d - 0.7;
    // 下の垂直部（正面・右）
    pyr += pg([W(-w, -d, h0), W(w, -d, h0), W(w, -d, hm), W(-w, -d, hm)], '#cfc2a2') + pg([W(w, -d, h0), W(w, d, h0), W(w, d, hm), W(w, -d, hm)], '#7a6e5e');
    // 上のせり出し（前掛け）：上ほど内へ
    pyr += pg([W(-w, -d, hm), W(w, -d, hm), W(w2, -d2, h1), W(-w2, -d2, h1)], url(u + 'mpf')) + pg([W(w, -d, hm), W(w, d, hm), W(w2, d2, h1), W(w2, -d2, h1)], url(u + 'mps'));
    // 前掛けの下の陰の線、角の入隅
    pyr += SL('M' + pp([W(-w, -d, hm), W(w, -d, hm), W(w, d, hm)]), '#5e5446', 2.2, op(0.55)) + SL('M' + pp([W(-w2, -d2, h1), W(w2, -d2, h1)]), '#f2ead8', 1.4, op(0.8)) +
      SL('M' + pp([W(w - 1.2, -d, h0), W(w - 1.2, -d, hm)]), '#6e6454', 1.6, op(0.5));
    // 次の段との間の棚（上面）
    const wn = w - 1.17, dn = d - 1.06;
    pyr += pg([W(-w2, -d2, h1), W(w2, -d2, h1), W(wn, -dn, h1), W(-wn, -dn, h1)], '#e9e0cb');
  }
  // 正面の階段（中央、少し前へ出る）
  const sw = 5.2, sb0 = -17.5, sb1 = -6.2;
  const stair = pg([W(-sw, sb0, 0), W(sw, sb0, 0), W(sw, sb1, H0), W(-sw, sb1, H0)], url(u + 'mst')) +
    pg([W(sw, sb0, 0), W(sw + 0.01, sb0 + 0.6, 0), W(sw, sb1 + 0.4, H0), W(sw, sb1, H0)], '#7a6e5e') +
    L(rep(44, i => { const t = (i + 1) / 45, b = sb0 + (sb1 - sb0) * t, h = H0 * t; return 'M' + pp([W(-sw, b, h), W(sw, b, h)]); }), '#8a7e6a', 1.3, op(0.55)) +
    L(rep(44, i => { const t = (i + 1.4) / 45, b = sb0 + (sb1 - sb0) * t, h = H0 * t; return 'M' + pp([W(-sw, b, h), W(sw, b, h)]); }), '#f4ecda', 0.8, op(0.5)) +
    pg([W(-sw - 0.6, sb0, 0), W(-sw, sb0, 0), W(-sw, sb1, H0), W(-sw - 0.6, sb1, H0)], '#efe6d2');
  // 頂の神殿：基壇、本体（戸口1つ）、中ほどの刳形、上の壁、屋根飾り
  const box = (a0, a1, b0, b1, h0, h1, fF, fR, fT) => quadF(a0, a1, b0, h0, h1, fF) + quadR(a1, b0, b1, h0, h1, fR) + pg([W(a0, b0, h1), W(a1, b0, h1), W(a1, b1, h1), W(a0, b1, h1)], fT);
  const temple = box(-7, 7, -5.6, 5.2, H0, H0 + 1.6, '#d8ccb0', '#8e8270', '#ece3cf') +
    box(-5.6, 5.6, -4.2, 3.8, H0 + 1.6, H0 + 7.4, url(u + 'mtf'), '#7a5a4a', '#d0b8a0') +
    quadF(-1.1, 1.1, -4.2, H0 + 1.6, H0 + 4.8, '#2a2220') + quadF(-1.1, 1.1, -4.2, H0 + 4.4, H0 + 4.8, '#6a4a3a') + quadF(-1.1, -0.7, -4.2, H0 + 1.6, H0 + 4.4, '#c9a890', op(0.6)) +
    box(-5.9, 5.9, -4.5, 4.1, H0 + 7.4, H0 + 8.2, '#e2cdb4', '#7a5a4a', '#f0e2cc') + SL('M' + pp([W(-5.9, -4.5, H0 + 7.4), W(5.9, -4.5, H0 + 7.4), W(5.9, 4.1, H0 + 7.4)]), '#4a3a30', 2, op(0.6)) +
    pg([W(-5.6, -4.2, H0 + 8.2), W(5.6, -4.2, H0 + 8.2), W(4.4, -1.2, H0 + 10.6), W(-4.4, -1.2, H0 + 10.6)], url(u + 'mtf')) + pg([W(5.6, -4.2, H0 + 8.2), W(5.6, 3.8, H0 + 8.2), W(4.4, 1.2, H0 + 10.6), W(4.4, -1.2, H0 + 10.6)], '#6e5044');
  // 屋根飾り（後ろ寄り、上ほど細い。格子の透かし）
  const cb = 0.2, comb = pg([W(-4.6, cb, H0 + 10.6), W(4.6, cb, H0 + 10.6), W(3.2, cb, H0 + 17.6), W(-3.2, cb, H0 + 17.6)], url(u + 'mtf')) +
    pg([W(4.6, cb, H0 + 10.6), W(4.6, cb + 2, H0 + 10.6), W(3.2, cb + 2, H0 + 17.6), W(3.2, cb, H0 + 17.6)], '#6a4c40') +
    pg([W(-3.2, cb, H0 + 17.6), W(3.2, cb, H0 + 17.6), W(3.2, cb + 2, H0 + 17.6), W(-3.2, cb + 2, H0 + 17.6)], '#e2c8b0') +
    rep(3, r => rep(4 - (r > 1 ? 1 : 0), i => { const hh = H0 + 11.6 + r * 2, a = -2.7 + i * 1.6 + (r > 1 ? 0.8 : 0); return quadF(a, a + 0.7, cb, hh, hh + 1.1, '#3a2a24', op(0.8)); })) +
    SL('M' + pp([W(-4.6, cb, H0 + 13.6), W(4.6, cb, H0 + 13.6)]), '#f0dcc4', 1.4, op(0.7)) + SL('M' + pp([W(-3.2, cb, H0 + 17.6), W(3.2, cb, H0 + 17.6)]), '#f6ead8', 1.6, op(0.8));
  // 森（樹冠の重なり）と遠くの神殿の頂
  const canopy = (y, n, rmin, rmax, seed, cols, amp = 20) => rep(n, i => { const x = (i + 0.5) * 1700 / n - 50 + 30 * (rnd(seed + i) - 0.5), yy = y - amp * rnd(seed + i * 3), r = rmin + (rmax - rmin) * rnd(seed + i * 5);
    return blob(x, yy, r, r * 0.55, 8, r * 0.28, r * 0.45, seed + i * 7, cols[0]) + blob(x - r * 0.15, yy - r * 0.2, r * 0.7, r * 0.35, 6, r * 0.18, r * 0.3, seed + i * 9, cols[1]) + blob(x - r * 0.3, yy - r * 0.32, r * 0.4, r * 0.2, 4, r * 0.1, r * 0.18, seed + i * 11, cols[2], op(0.9)); });
  const farT = (x, y, s) => `<g opacity="0.6">` + P(`M${x - 40 * s} ${y}L${x - 24 * s} ${y - 110 * s}H${x + 24 * s}L${x + 40 * s} ${y}Z`, '#a9b4ac') + P(`M${x + 10 * s} ${y}L${x + 24 * s} ${y - 110 * s}H${x + 30 * s}L${x + 40 * s} ${y}Z`, '#94a19a') + R(x - 16 * s, y - 140 * s, 32 * s, 30 * s, '#b4bdb4') + P(`M${x - 12 * s} ${y - 140 * s}L${x - 8 * s} ${y - 186 * s}H${x + 8 * s}L${x + 12 * s} ${y - 140 * s}Z`, '#a4afa6') + R(x - 3 * s, y - 132 * s, 6 * s, 14 * s, '#7f8c86') + '</g>';
  const far = farT(250, 600, 1) + farT(1360, 610, 0.85) + farT(1500, 590, 0.6) + canopy(600, 20, 40, 70, 3, ['#8fa392', '#a3b5a3', '#b9c8b6'], 30) + R(0, 540, 1600, 90, url(u + 'hz'), op(0.6));
  const mid = canopy(650, 16, 60, 100, 31, ['#4c6a48', '#62804e', '#86a068']);
  // 広場（しっくいの床）、石碑と円い祭壇、人
  const plaza = P('M-20 900V672Q400 660 800 664Q1200 668 1620 676V900Z', url(u + 'mpl')) + P('M-20 900V800Q300 770 520 800Q700 830 760 900Z', '#7e9460', op(0.35)) + P('M1000 900Q1150 820 1400 806Q1520 800 1620 812V900Z', '#7e9460', op(0.35)) + L(rep(8, i => `M-20 ${676 + i * i * 4}H1620`), '#a89c80', 1, op(0.25));
  const stela = (x, y, s) => R(x - 7 * s, y - 34 * s, 14 * s, 34 * s, '#b8ac94') + R(x - 7 * s, y - 34 * s, 5 * s, 34 * s, '#ddd2bc') + P(`M${x - 7 * s} ${y - 34 * s}Q${x} ${y - 40 * s} ${x + 7 * s} ${y - 34 * s}Z`, '#ddd2bc') + E(x, y + 4 * s, 11 * s, 4 * s, '#c9bda4') + E(x - 3 * s, y + 2 * s, 7 * s, 2.4 * s, '#e6dccb') + P(`M${x + 7 * s} ${y}l${16 * s} ${2 * s}l0 ${3 * s}l${-16 * s} 0Z`, '#3a3428', op(0.25));
  const stelae = rep(5, i => stela(470 + i * 34, 690 + i * 1.5, 0.9)) + rep(4, i => stela(1080 + i * 36, 694 - i * 1.5, 0.9));
  const ppl = crowd([[640, 704, 0], [655, 706, 5], [960, 700, 1], [978, 703, 0], [1210, 712, 5], [380, 716, 0]], 34, ['#e8e0cc', '#b0603a', '#5a4a3a', '#d8c8a0'], [0.55, 0.08], '#fff6e0', -1);
  // 接地の影と、ピラミッドの右奥へ落ちる影
  const shd = pg([W(17, -15, 0), W(17, 15, 0), W(40, 26, 0), W(40, -6, 0)], '#2a3428', op(0.3)) + SL('M' + pp([W(-17, -15, 0), W(17, -15, 0), W(17, 15, 0)]), '#3a3228', 3, op(0.4));
  const fore = palm2(120, 905, 420, 0.1, { fd: '#2f4428', fl: '#5d7845', tr: '#5e4c3c', sun: -1 }) + blob(1380, 900, 180, 40, 14, 30, 60, 71, '#2f4a2c') + blob(1360, 880, 140, 30, 10, 20, 40, 73, '#46663c') +
    tree2(1480, 905, 360, { d: '#30482c', m: '#4a6a3e', l: '#7a9a5c', w: 0.5, seed: 9, sun: -1 });
  const defs = '<defs>' + lgb(u + 'mpf', 0, 0, 0, 1, [[0, '#f0e8d6'], [1, '#d8ccb0']]) + lgb(u + 'mps', 0, 0, 0, 1, [[0, '#9a8e7a'], [1, '#7e7262']]) +
    lgb(u + 'mst', 0, 0, 1, 0, [[0, '#f2eadb'], [0.7, '#ddd2bc'], [1, '#c9bda4']]) + lgb(u + 'mtf', 0, 0, 1, 0, [[0, '#c48e74'], [1, '#a8705a']]) +
    lgu(u + 'mpl', 0, 660, 0, 900, [[0, '#d6ccb4'], [1, '#b4a88e']]) + '</defs>';
  return defs + far + mid + plaza + shd + `<g>${pyr}</g>` + stair + temple + comb + stelae + ppl + fore + birds([[1050, 220, 1], [1076, 206, 0.8], [1100, 226, 0.7]], '#4a4448');
}
HD['maya-pyramid'] = { name: 'マヤのピラミッド', o: { far: 'forest', hz: 650, seed: 22 }, draw: mayaScene };

/* ---------- 大河と葦舟（前3000〜前1300ごろのナイル・メソポタミアの川）朝 ---------- */
// パピルスの束を縛って作った小舟：長さ約6〜8m、幅約1.2m、両端が反り上がって束の先が開く。人は竿で押し、櫂で漕ぐ。遠くの舟は二脚の帆柱に四角い帆
// 舟（局所：中央が水線の 0,0、長さ方向 −1〜1 を L で、上は負）
function reedBoat(u, x, y, Lh, s, o = {}) {
  const k = Lh, hh = 0.13 * k, rs = (o.rise || 0.34) * k, n = 28;
  const cl = t => { const a = Math.abs(t), up = Math.max(0, a - 0.5) / 0.5, r = (t > 0 ? rs : rs * 0.75) * up * up;
    const curl = t > 0 ? -Math.max(0, a - 0.85) * k * 0.5 : Math.max(0, a - 0.88) * k * 0.3;
    return [x + k * t * 0.95 + curl, y - hh * 0.45 - r, hh * (1 - 0.8 * Math.max(0, a - 0.45) / 0.55)]; };
  const pts = Array.from({ length: n + 1 }, (_, i) => cl(-1 + 2 * i / n));
  const off = f => pts.map(([px, py, th]) => [px, py + th * f]);
  const outline = 'M' + pp([...off(-0.5), ...off(0.5).reverse()]) + 'Z';
  const ribs = rep(3, i => 'M' + pp(off(-0.2 + i * 0.25)));
  const ties = rep(Math.max(5, Math.round(13 * s)), i => { const t = -0.86 + i * 1.72 / (Math.max(5, Math.round(13 * s)) - 1), [px, py, th] = cl(t), [qx, qy] = cl(t + 0.02), dx = qx - px, dy = qy - py, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    return rep(2, j => `M${q(px + j * 3 * s - nx * th * 0.5)} ${q(py - ny * th * 0.5)}l${q(nx * th)} ${q(ny * th)}`); });
  const tip = (t, dir) => { const [px, py] = cl(t); return L(rep(7, i => { const a = -Math.PI / 2 + dir * (0.1 + i * 0.2); return `M${q(px)} ${q(py)}l${q(Math.cos(a) * hh * 1.1)} ${q(Math.sin(a) * hh * 1.1)}`; }), '#b08e54', Math.max(1, 1.8 * s)); };
  return P(outline, url(u + 'rbd')) + L(ribs, '#7a5a2e', Math.max(0.8, 1.6 * s), op(0.4)) + SL('M' + pp(off(-0.42)), '#f4e0a8', Math.max(1, 2.2 * s), op(0.65)) +
    L(ties, '#5a4022', Math.max(1, 2 * s), op(0.75)) + tip(1, -1) + tip(-1, 1);
}
function reedScene(u) {
  const hz = 600;
  // 遠くの崖（砂漠の台地の縁）と岸の緑・ヤシ・家
  const cliffs = `<g opacity="0.8">` + P('M-20 560L60 520Q140 506 220 512L300 508Q420 500 520 516L600 530H1000L1060 508Q1180 494 1300 500L1400 496Q1500 494 1620 510V560Z', '#d9c2a2') +
    P('M220 512L300 508Q420 500 520 516L600 530H560Q480 520 380 522Q300 520 230 530Z', '#bfa184') + P('M1060 508Q1180 494 1300 500L1400 496Q1500 494 1620 510V530Q1500 516 1400 520Q1300 516 1180 522Q1100 524 1060 530Z', '#c4a888') + '</g>';
  const bank = P('M-20 600V566Q300 556 640 562Q1000 568 1300 558Q1460 554 1620 562V600Z', '#7f9060') + P('M-20 600V588Q400 580 800 586Q1200 592 1620 584V600Z', '#c9b48a') +
    rep(7, i => { const x = 380 + i * 120 + 40 * rnd(i), w = 24 + 14 * rnd(i + 3), h = 14 + 8 * rnd(i); return (i === 3 ? '' : R(x, 580 - h, w, h, '#c4a47a') + R(x + w * 0.62, 580 - h, w * 0.38, h, '#9c7e5c') + R(x - 1, 580 - h - 2, w + 2, 3, '#d8bc90') + R(x + w * 0.3, 574 - h * 0.4, 3, 5, '#4a3a2c')); }) +
    `<g id="${u}grv">` + rep(17, i => { const x = -10 + i * 98 + 50 * rnd(i * 3), h = 40 + 80 * rnd(i * 5) ** 1.5; return (i % 4 === 2 ? blob(x + 20, 574, 40, 14, 10, 8, 14, i * 3, '#4e6a40') + blob(x + 14, 568, 26, 8, 6, 6, 10, i * 5, '#7a9460') : '') + palm2(x, 586 + 6 * rnd(i), h, (rnd(i + 9) - 0.5) * 0.3, { fd: '#3e5236', fl: '#6c8454', tr: '#6e5a46', sun: -1 }); }) +
    blob(800, 578, 820, 8, 60, 6, 14, 5, '#55683f') + '</g>' + R(0, 540, 1600, 60, url(u + 'hz'), op(0.5));
  // 水面
  const water = R(0, hz, 1600, 300, url(u + 'rw')) + mirror(u, 586, `${u}grv`, 0.45) +
    L(rep(36, i => { const t = i / 36, y = 606 + t * t * 290, x = rnd(i * 7 + 1) * 1700 - 50, l = 30 + 140 * t; return `M${q(x)} ${q(y)}h${q(l)}`; }), '#eef4f0', 1.5, op(0.35)) +
    L(rep(20, i => { const t = i / 20, y = 612 + t * t * 280, x = rnd(i * 11 + 4) * 1700 - 50, l = 20 + 90 * t; return `M${q(x)} ${q(y)}h${q(l)}`; }), '#3f6c82', 2, op(0.25));
  // 遠くの帆の舟（二脚の帆柱と四角い帆）、小さな舟
  const sailB = (x, y, s) => reedBoat(u, x, y, 90 * s, s * 0.5, { rise: 0.3 }) + L(`M${q(x - 14 * s)} ${q(y - 8 * s)}L${q(x)} ${q(y - 96 * s)}L${q(x + 14 * s)} ${q(y - 8 * s)}`, '#4a3a2c', Math.max(1, 2.4 * s)) +
    P(`M${q(x - 30 * s)} ${q(y - 90 * s)}H${q(x + 30 * s)}L${q(x + 28 * s)} ${q(y - 30 * s)}H${q(x - 28 * s)}Z`, url(u + 'rsl')) + L(`M${q(x - 32 * s)} ${q(y - 90 * s)}H${q(x + 32 * s)}M${q(x - 30 * s)} ${q(y - 30 * s)}H${q(x + 30 * s)}`, '#4a3a2c', Math.max(1, 2 * s)) +
    fig(x + 46 * s, y - 10 * s, 34 * s, '#3a2c22', 0) + fig(x - 50 * s, y - 10 * s, 30 * s, '#3a2c22', 6);
  const farBoats = `<g id="${u}fbt">` + sailB(330, 640, 1.15) + reedBoat(u, 1230, 626, 60, 0.4) + fig(1222, 618, 22, '#3a2c22', 6) + '</g>';
  // 手前の舟：竿で押す人と、櫂で漕ぐ人、壺と束
  const bx = 800, by = 700, Lb = 240;
  const pots = rep(3, i => { const x = bx - 70 + i * 26, y = by - 34; return P(`M${x - 8} ${y}Q${x - 12} ${y - 14} ${x - 5} ${y - 22}H${x + 5}Q${x + 12} ${y - 14} ${x + 8} ${y}Z`, i % 2 ? '#a8553e' : '#b86a4a') + P(`M${x + 2} ${y}Q${x + 10} ${y - 14} ${x + 5} ${y - 22}H${x + 2}Z`, '#6e3426', op(0.5)) + R(x - 5, y - 25, 10, 3, '#8a4430'); }) +
    P(`M${bx + 10} ${by - 36}q30 -14 70 -4l-4 12q-34 -6 -64 2Z`, '#b89a5a') + P(`M${bx + 14} ${by - 28}q30 -8 62 -2l-2 6q-30 -4 -60 2Z`, '#8a6e3a');
  const poler = fig(bx + 150, by - 30, 100, '#3e2e24', 1, null, '#a8876a', -1.5) + SL(`M${bx + 118} ${by - 150}L${bx + 236} ${by + 110}`, '#5a4430', 3.6) + SL(`M${bx + 119} ${by - 150}L${bx + 190} ${by + 6}`, '#c8a47e', 1.1, op(0.6)) + SL(`M${bx + 146} ${by - 92}L${bx + 128} ${by - 120}M${bx + 154} ${by - 90}L${bx + 140} ${by - 106}`, '#3e2e24', 5);
  const paddler = P(`M${bx - 150} ${by - 34}q-6 -26 2 -44q9 -7 18 0q7 18 2 44Z`, '#4a3626') + P(`M${bx - 150} ${by - 34}q-6 -26 2 -44q4 -3 7 -3q-6 20 -1 47Z`, '#9a7a5e', op(0.6)) + C(bx - 140, by - 88, 8.5, '#4a3626') + SL(`M${bx - 146} ${by - 70}L${bx - 160} ${by - 56}`, '#4a3626', 5) + SL(`M${bx - 156} ${by - 80}L${bx - 196} ${by + 34}`, '#5a4430', 3.2) + P(`M${bx - 200} ${by + 18}l9 0l-2 30l-11 -2Z`, '#5a4430');
  const zt = `translate(${bx} ${by}) scale(1.25) translate(${-bx} ${-by})`, boat = `<g id="${u}rbt" transform="${zt}">` + reedBoat(u, bx, by, Lb, 1.2, { rise: 0.36 }) + pots + poler + paddler + '</g>';
  const wake = SL(`M${bx - Lb * 0.9} ${by + 6}Q${bx} ${by + 22} ${bx + Lb * 0.9} ${by + 6}`, '#eef4f0', 3, op(0.55)) + rep(6, i => SL(`M${bx + Lb * 0.95 + i * 30} ${by + 10 + i * 5}q${20 + i * 6} 4 ${40 + i * 10} 0`, '#eef4f0', 2.5, op(0.5 - i * 0.07))) +
    E(bx + 236, by + 110, 14, 4, '#eef4f0', op(0.5)) + E(bx - 198, by + 50, 12, 3.5, '#eef4f0', op(0.5));
  // 手前のパピルスの茂み（左右の端）とアシ、サギ
  const papyrus = (x, y, s, seed) => G(x, y, s, L(rep(11, i => { const a = (i - 5) * 9 + 6 * rnd(i + seed), h = 140 + 90 * rnd(i * 3 + seed); return `M${i * 5 - 25} 0Q${q(i * 5 - 25 + a * 0.4)} ${q(-h / 2)} ${q(i * 5 - 25 + a)} ${q(-h)}`; }), '#4a6236', 2.6) +
    rep(11, i => { const a = (i - 5) * 9 + 6 * rnd(i + seed), h = 140 + 90 * rnd(i * 3 + seed), tx = i * 5 - 25 + a; return L(rep(9, j => { const b = (j - 4) * 0.34 - 1.57; return `M${q(tx)} ${q(-h)}l${q(Math.cos(b) * 30)} ${q(Math.sin(b) * 18 + 12)}`; }), i % 2 ? '#86a05e' : '#62804a', 1.6) + P(`M${q(tx - 3)} ${q(-h)}h6l-3 6Z`, '#58743c'); }));
  const heron = (x, y, s) => G(x, y, s, P('M0 0L-2 -40L2 -40L4 0Z', '#3a3a3e') + P('M-20 -40Q-10 -64 14 -62Q26 -58 22 -44Q6 -36 -20 -40Z', '#7e8a92') + P('M14 -62Q20 -80 14 -92Q22 -98 28 -92L46 -90L28 -86Q26 -76 22 -60Z', '#9aa6ae') + P('M-20 -40Q-6 -52 10 -50Q-4 -44 -20 -40Z', '#5a646c'));
  const fore = `<g>` + papyrus(70, 900, 1.25, 3) + papyrus(170, 910, 1, 7) + papyrus(1500, 900, 1.3, 11) + papyrus(1400, 912, 0.95, 17) + '</g>' +
    heron(1290, 770, 0.9) + E(1296, 772, 26, 4, '#2a4a5a', op(0.25)) + reeds2(240, 905, 1.0) + reeds2(1330, 905, 0.9);
  function reeds2(x, y, s) { return G(x, y, s, L(rep(14, i => { const h = 60 + 50 * rnd(i + x), a = (i - 7) * 5; return `M${i * 4 - 28} 0q${q(a * 0.3)} ${q(-h * 0.5)} ${q(a)} ${q(-h)}`; }), '#7a8a4a', 2)); }
  const sky = birds([[560, 230, 1], [586, 218, 0.9], [610, 236, 0.8], [634, 224, 0.7], [1000, 170, 0.7]], '#4a4448');
  const defs = '<defs>' + lgb(u + 'rbd', 0, 0, 0, 1, [[0, '#e6c886'], [0.45, '#c9a45e'], [1, '#8a6a3a']]) + lgb(u + 'rsl', 0, 0, 1, 0, [[0, '#f4ead4'], [1, '#bfb298']]) +
    lgu(u + 'rw', 0, 600, 0, 900, [[0, '#c4d6d4', 0.35], [0.4, '#6f9fb4', 0.15], [1, '#2a4e60', 0.45]]) + waterDefs(u, 586, 900, 0.8) + '</defs>';
  return defs + cliffs + bank + water + mirror(u, 640, `${u}fbt`, 0.4) + farBoats + mirror(u, by + 4, `${u}rbt`, 0.45) + boat + `<g transform="${zt}">${wake}</g>` + fore + sky;
}
HD['reed-boat'] = { name: '大河と葦舟', o: { time: 'morning', ground: 'water', hz: 600, seed: 44, sunAt: [300, 400] }, draw: reedScene };

/* ---------- ヒンドゥーの寺院（北インドのナーガラ様式、砂岩）朝。基壇の上に拝殿と、曲線の高塔 ---------- */
// 聖室（約9m角）の壁（約5.5m）の上に、下はほぼ垂直で上ほど内へ曲がる塔（シカラ、高さ約15m、角に層を区切る小さなアーマラカ、中央の帯に馬蹄形の窓飾り）。頂に大きな円盤（アーマラカ）と壺（カラシャ）。前に柱の並ぶ拝殿（マンダパ、階段状のピラミッド屋根）と玄関、高い基壇（ジャガティ）と正面の階段
function hinduScene(u) {
  const hz = 650, F = 1850, eh = 1.7, pc = cam(800, hz, F, eh), th = 34 * Math.PI / 180;
  const ea = [Math.cos(th), -Math.sin(th)], eb = [Math.sin(th), Math.cos(th)], O = [3, 94];
  const W = (a, b, h) => pc(O[0] + a * ea[0] + b * eb[0], h, O[1] + a * ea[1] + b * eb[1]);
  const box = (a0, a1, b0, b1, h0, h1, fF, fR, fT) => pg([W(a0, b0, h0), W(a1, b0, h0), W(a1, b0, h1), W(a0, b0, h1)], fF) + pg([W(a1, b0, h0), W(a1, b1, h0), W(a1, b1, h1), W(a1, b0, h1)], fR) + (fT ? pg([W(a0, b0, h1), W(a1, b0, h1), W(a1, b1, h1), W(a0, b1, h1)], fT) : '');
  const J = 2.6; // 基壇の高さ
  // 三つの出（角・くぼみ・中央の帯）。 [s0, s1, 外への出]
  const RA = [[-1, -0.64, 0], [-0.64, -0.44, -0.08], [-0.44, 0.44, 0.05], [0.44, 0.64, -0.08], [0.64, 1, 0]];
  const cF = ['#dcbf93', '#b49668', '#e8d0a6'], cR = ['#846648', '#664c34', '#8e7050'];
  // 面の点：front は b=-r 側、right は a=+r 側
  const fp = (cb, r, s, off, h, face) => face ? W(r * (1 + off), cb + s * r, h) : W(s * r, cb - r * (1 + off), h);
  const rathaFace = (cb, rf, h0, h1, face, n = 12) => pg([...Array.from({ length: n + 1 }, (_, k) => { const h = h0 + (h1 - h0) * k / n; return fp(cb, rf(h), -1, 0, h, face); }), ...Array.from({ length: n + 1 }, (_, k) => { const h = h1 - (h1 - h0) * k / n; return fp(cb, rf(h), 1, 0, h, face); })], face ? '#5a4430' : '#a88a60') + RA.map(([s0, s1, off], i) => {
    const hs = Array.from({ length: n + 1 }, (_, k) => h0 + (h1 - h0) * k / n);
    return pg([...hs.map(h => fp(cb, rf(h), s0, off, h, face)), ...hs.slice().reverse().map(h => fp(cb, rf(h), s1, off, h, face))], (face ? cR : cF)[i === 2 ? 2 : i % 2]);
  }).join('');
  const courses = (cb, rf, h0, h1, step, face, c, w, o) => L(rep(Math.floor((h1 - h0) / step), k => { const h = h0 + (k + 1) * step; return 'M' + pp(RA.flatMap(([s0, s1, off]) => [fp(cb, rf(h), s0, off, h, face), fp(cb, rf(h), s1, off, h, face)])); }), c, w, op(o));
  // 聖室の壁と塔
  const GB = 0, r0 = 4.6, Hw0 = J, Hw1 = J + 5.6, Hs = 15.2;
  const rs = h => 4.3 * (1 - 0.47 * ((h - Hw1) / Hs) ** 1.8);
  const wall = rathaFace(GB, () => r0, Hw0, Hw1, 0, 1) + rathaFace(GB, () => r0, Hw0, Hw1, 1, 1) +
    courses(GB, () => r0, Hw0, Hw0 + 1.5, 0.3, 0, '#7a5e40', 1.2, 0.5) + courses(GB, () => r0, Hw0, Hw0 + 1.5, 0.3, 1, '#4e3a28', 1.2, 0.5) +
    // 壁の中ほどの帯（彫刻の帯）と上の軒
    courses(GB, () => r0, Hw0 + 3.2, Hw0 + 3.6, 0.2, 0, '#8a6c48', 1, 0.4) + courses(GB, () => r0, Hw0 + 3.2, Hw0 + 3.6, 0.2, 1, '#5a4430', 1, 0.4) +
    box(-r0 - 0.3, r0 + 0.3, -r0 - 0.3, r0 + 0.3, Hw1 - 0.6, Hw1, '#ecd8b2', '#8e7050', '#f2e2c4') +
    pg([W(-r0, -r0 - 0.31, Hw1 - 0.6), W(r0, -r0 - 0.31, Hw1 - 0.6), W(r0, -r0 - 0.31, Hw1 - 0.9), W(-r0, -r0 - 0.31, Hw1 - 0.9)], '#4a3424', op(0.35)) +
    // 中央の帯の壁龕（神像の場所、暗く）
    pg([W(-0.8, -r0 * 1.05 - 0.01, Hw0 + 1.7), W(0.8, -r0 * 1.05 - 0.01, Hw0 + 1.7), W(0.8, -r0 * 1.05 - 0.01, Hw0 + 4.2), W(-0.8, -r0 * 1.05 - 0.01, Hw0 + 4.2)], '#4a3424') +
    pg([W(r0 * 1.05 + 0.01, -0.8, Hw0 + 1.7), W(r0 * 1.05 + 0.01, 0.8, Hw0 + 1.7), W(r0 * 1.05 + 0.01, 0.8, Hw0 + 4.2), W(r0 * 1.05 + 0.01, -0.8, Hw0 + 4.2)], '#3a2a1e') +
    pg([W(-0.5, -r0 * 1.05 - 0.02, Hw0 + 1.7), W(0.5, -r0 * 1.05 - 0.02, Hw0 + 1.7), W(0.4, -r0 * 1.05 - 0.02, Hw0 + 3.6), W(-0.4, -r0 * 1.05 - 0.02, Hw0 + 3.6)], '#a8875e', op(0.7));
  const tower = rathaFace(GB, rs, Hw1, Hw1 + Hs, 0) + rathaFace(GB, rs, Hw1, Hw1 + Hs, 1) +
    courses(GB, rs, Hw1, Hw1 + Hs, 0.5, 0, '#6e5236', 1, 0.3) + courses(GB, rs, Hw1, Hw1 + Hs, 0.5, 1, '#3e2c1e', 1, 0.35) +
    // 角の層の区切り（小さなアーマラカ）
    rep(5, i => { const h = Hw1 + Hs * (i + 1) / 5.4, r = rs(h); const band = (face, s0, s1) => pg([fp(GB, r * 1.03, s0, 0, h, face), fp(GB, r * 1.03, s1, 0, h, face), fp(GB, rs(h + 0.5) * 1.03, s1, 0, h + 0.5, face), fp(GB, rs(h + 0.5) * 1.03, s0, 0, h + 0.5, face)], face ? '#b09068' : '#f2dcb2');
      return band(0, -1, -0.64) + band(0, 0.64, 1) + band(1, -1, -0.64) + band(1, 0.64, 1) + SL('M' + pp([fp(GB, r * 1.03, -1, 0, h, 0), fp(GB, r * 1.03, -0.64, 0, h, 0)]) + 'M' + pp([fp(GB, r * 1.03, 0.64, 0, h, 0), fp(GB, r * 1.03, 1, 0, h, 0), fp(GB, r * 1.03, -0.64, 0, h, 1)]) + 'M' + pp([fp(GB, r * 1.03, 0.64, 0, h, 1), fp(GB, r * 1.03, 1, 0, h, 1)]), '#4a3424', 1.6, op(0.5)); }) +
    // 中央の帯の窓飾り（馬蹄形のアーチの連なり）
    rep(2, face => rep(8, j => { const h = Hw1 + 0.8 + j * 1.75, r = rs(h), w = 0.25, hh = 1.0;
      const pt = (s, dh) => fp(GB, rs(h + dh), s * w / 0.44 * 0.44, 0.06, h + dh, face);
      const arch = [pt(-0.44, 0), pt(0.44, 0), pt(0.44, hh * 0.55), pt(0.36, hh * 0.85), pt(0, hh), pt(-0.36, hh * 0.85), pt(-0.44, hh * 0.55)];
      return pg(arch, face ? '#4a3424' : '#6e4e32', op(0.75)) + SL('M' + pp(arch.slice(2)), face ? '#b09068' : '#f6e4c0', 1.2, op(0.7)); })) +
    pg([...Array.from({ length: 13 }, (_, k) => { const h = Hw1 + Hs * k / 12; return fp(GB, rs(h), -1, 0, h, 0); }), ...Array.from({ length: 13 }, (_, k) => { const h = Hw1 + Hs * (12 - k) / 12; return fp(GB, rs(h), 1, 0, h, 0); })], url(u + 'hsk'));
  // 頂：首、アーマラカ（溝のある円盤）、壺
  const ht = Hw1 + Hs, rt = rs(ht), cA = W(0, GB, ht), sc = F / (O[1] + GB * eb[1]);
  const am = (h, rr, hh) => { const [x, y] = W(0, GB, h); const w = rr * sc, t = hh * sc;
    return E(x, y - t * 0.5, w, t * 0.62, url(u + 'ham')) + L(rep(14, i => { const a = -1 + (i + 0.5) / 7; const xx = x + w * a * Math.abs(a) ** -0.2 * Math.sign(a) * Math.abs(a) ** 0.2; return `M${q(xx)} ${q(y - t * 0.95 + Math.abs(a) * t * 0.2)}V${q(y - t * 0.05 - Math.abs(a) * t * 0.2)}`; }), '#6e5236', 1.2, op(0.45)) + E(x, y - t, w * 0.92, t * 0.16, '#f4e2bc') + E(x, y, w * 0.9, t * 0.14, '#7a5a3a', op(0.5)); };
  const crown = box(-rt * 0.62, rt * 0.62, -rt * 0.62, rt * 0.62, ht, ht + 0.7, '#cdb088', '#8a6c4c', '#e6cfa6') + am(ht + 0.7, rt * 1.08, 1.5) +
    box(-0.9, 0.9, -0.9, 0.9, ht + 2.2, ht + 2.6, '#d8bc92', '#8a6c4c', '#ecd6ae') + (() => { const [x, y] = W(0, GB, ht + 2.6), s = sc; return P(`M${q(x - 0.7 * s)} ${q(y)}Q${q(x - 1.0 * s)} ${q(y - 0.8 * s)} ${q(x - 0.35 * s)} ${q(y - 1.2 * s)}H${q(x + 0.35 * s)}Q${q(x + 1.0 * s)} ${q(y - 0.8 * s)} ${q(x + 0.7 * s)} ${q(y)}Z`, url(u + 'hka')) + R(x - 0.12 * s, y - 2.4 * s, 0.24 * s, 1.3 * s, '#c9a24a') + C(x, y - 2.5 * s, 0.22 * s, '#f4dc8a'); })();
  // 拝殿（マンダパ）：腰壁、柱と開口、張り出した軒、階段状の屋根
  const MB0 = -15, MB1 = -6.4, ma = 4.3, Mh0 = J, Mh1 = J + 4.6;
  const pillarsF = rep(4, i => { const a = -ma + 0.6 + i * (2 * ma - 1.2) / 3; return pg([W(a - 0.32, MB0, Mh0 + 1.3), W(a + 0.32, MB0, Mh0 + 1.3), W(a + 0.32, MB0, Mh1 - 0.3), W(a - 0.32, MB0, Mh1 - 0.3)], '#e2c79c') + pg([W(a + 0.1, MB0, Mh0 + 1.3), W(a + 0.32, MB0, Mh0 + 1.3), W(a + 0.32, MB0, Mh1 - 0.3), W(a + 0.1, MB0, Mh1 - 0.3)], '#b09068'); });
  const pillarsR = rep(4, i => { const b = MB0 + 0.6 + i * (MB1 - MB0 - 1.2) / 3; return pg([W(ma, b - 0.32, Mh0 + 1.3), W(ma, b + 0.32, Mh0 + 1.3), W(ma, b + 0.32, Mh1 - 0.3), W(ma, b - 0.32, Mh1 - 0.3)], '#a08058'); });
  const mand = box(-ma, ma, MB0, MB1, Mh0, Mh1, '#2e2018', '#241810', null) + pg([W(-ma, MB0, Mh0 + 1.3), W(ma, MB0, Mh0 + 1.3), W(ma, MB0 + 3, Mh0 + 1.3), W(-ma, MB0 + 3, Mh0 + 1.3)], '#5a4030', op(0.6)) +
    box(-ma, ma, MB0, MB1, Mh0, Mh0 + 1.3, '#d8ba8c', '#94744e', '#ead3a8') + courses(MB0 + ma, () => ma, Mh0, Mh0 + 1.2, 0.3, 0, '#7a5e40', 1, 0.4) + pillarsF + pillarsR +
    box(-ma - 0.7, ma + 0.7, MB0 - 0.7, MB1 + 0.7, Mh1 - 0.3, Mh1 + 0.1, '#e8d2a8', '#8e7050', '#f0dcb6') +
    pg([W(-ma - 0.7, MB0 - 0.7, Mh1 - 0.3), W(ma + 0.7, MB0 - 0.7, Mh1 - 0.3), W(ma, MB0, Mh1 - 0.9), W(-ma, MB0, Mh1 - 0.9)], '#3a281c', op(0.55)) +
    pg([W(ma + 0.7, MB0 - 0.7, Mh1 - 0.3), W(ma + 0.7, MB1 + 0.7, Mh1 - 0.3), W(ma, MB1, Mh1 - 0.9), W(ma, MB0, Mh1 - 0.9)], '#2a1c14', op(0.55));
  let roof = '';
  const mc = (MB0 + MB1) / 2;
  for (let k = 0; k < 7; k++) { const w = ma + 0.5 - k * 0.62, d = (MB1 - MB0) / 2 + 0.5 - k * 0.62, h0 = Mh1 + 0.1 + k * 0.78; roof += box(-w, w, mc - d, mc + d, h0, h0 + 0.5, '#dcc196', '#8a6c4c', '#efdab2') + box(-w + 0.25, w - 0.25, mc - d + 0.25, mc + d - 0.25, h0 + 0.5, h0 + 0.78, '#6e5238', '#4a3424', null); }
  const rtop = Mh1 + 0.1 + 7 * 0.78;
  const mcrown = (() => { const [x, y] = W(0, mc, rtop), s = F / (O[1] + mc * eb[1]); return E(x, y - 0.45 * s, 1.5 * s, 0.5 * s, url(u + 'ham')) + E(x, y - 0.9 * s, 1.3 * s, 0.18 * s, '#f4e2bc') + P(`M${q(x - 0.5 * s)} ${q(y - 0.9 * s)}Q${q(x - 0.7 * s)} ${q(y - 1.5 * s)} ${q(x - 0.2 * s)} ${q(y - 1.8 * s)}H${q(x + 0.2 * s)}Q${q(x + 0.7 * s)} ${q(y - 1.5 * s)} ${q(x + 0.5 * s)} ${q(y - 0.9 * s)}Z`, url(u + 'hka')); })();
  // 玄関と、基壇・階段
  const PB0 = -18.4, porch = box(-2.3, 2.3, PB0, MB0, J, J + 4.0, '#2e2018', '#241810', null) +
    rep(2, i => { const a = i ? 1.9 : -1.9; return pg([W(a - 0.3, PB0, J), W(a + 0.3, PB0, J), W(a + 0.3, PB0, J + 3.6), W(a - 0.3, PB0, J + 3.6)], '#e2c79c') + pg([W(a + 0.1, PB0, J), W(a + 0.3, PB0, J), W(a + 0.3, PB0, J + 3.6), W(a + 0.1, PB0, J + 3.6)], '#b09068'); }) +
    box(-2.8, 2.8, PB0 - 0.5, MB0, J + 3.6, J + 4.0, '#e8d2a8', '#8e7050', '#f0dcb6') + pg([W(-2.8, PB0 - 0.5, J + 3.6), W(2.8, PB0 - 0.5, J + 3.6), W(2.3, PB0, J + 3.2), W(-2.3, PB0, J + 3.2)], '#3a281c', op(0.5)) +
    rep(3, k => box(-2.4 + k * 0.5, 2.4 - k * 0.5, PB0 - 0.3 + k * 0.5, MB0 - 0.4 - k * 0.3, J + 4.0 + k * 0.5, J + 4.4 + k * 0.5, '#dcc196', '#8a6c4c', '#efdab2'));
  const jag = box(-9.5, 9.5, -21, 8.5, 0, J, url(u + 'hjf'), '#8a6c4c', '#d6bc94') + courses(-21 + 9.5, () => 9.5, 0, J, 0.45, 0, '#6e5236', 1.2, 0.45) +
    L(rep(Math.floor(J / 0.45), k => 'M' + pp([W(9.5, -21, (k + 1) * 0.45), W(9.5, 8.5, (k + 1) * 0.45)])), '#3e2c1e', 1.2, op(0.45)) +
    rep(10, k => { const h = J * k / 10, b = -21 - 3.6 + 3.6 * k / 10; return pg([W(-2.4, b, h), W(2.4, b, h), W(2.4, b, h + J / 10), W(-2.4, b, h + J / 10)], k % 2 ? '#c4a67c' : '#ad8e66') + pg([W(-2.4, b, h + J / 10), W(2.4, b, h + J / 10), W(2.4, b + 0.36, h + J / 10), W(-2.4, b + 0.36, h + J / 10)], '#e8d2aa'); });
  // 影：右奥へ落ちる基壇と塔の影、接地
  const shd = pg([W(9.5, -21, 0), W(9.5, 8.5, 0), W(26, 14, 0), W(26, -10, 0)], '#2e2a2a', op(0.28)) + SL('M' + pp([W(-9.5, -21, 0), W(9.5, -21, 0), W(9.5, 8.5, 0)]), '#3a2e26', 3, op(0.45));
  // 背景：遠い小祠、ヤシ、菩提樹、人
  const shrine = (x, y, s) => `<g opacity="0.7">` + R(x - 14 * s, y - 30 * s, 28 * s, 30 * s, '#c9b496') + R(x + 4 * s, y - 30 * s, 10 * s, 30 * s, '#a8977e') + P(`M${x - 13 * s} ${y - 30 * s}Q${x - 12 * s} ${y - 62 * s} ${x} ${y - 70 * s}Q${x + 12 * s} ${y - 62 * s} ${x + 13 * s} ${y - 30 * s}Z`, '#cdb89a') + P(`M${x + 2 * s} ${y - 30 * s}Q${x + 8 * s} ${y - 60 * s} ${x} ${y - 70 * s}Q${x + 12 * s} ${y - 62 * s} ${x + 13 * s} ${y - 30 * s}Z`, '#ab987e') + E(x, y - 71 * s, 6 * s, 2.4 * s, '#b8a688') + '</g>';
  const bg = shrine(240, 640, 1.2) + shrine(1340, 636, 1) + shrine(1440, 646, 0.8) + `<g opacity="0.8">` + rep(8, i => palm2(80 + i * 200 + 60 * rnd(i), 646, 90 + 60 * rnd(i * 3), (rnd(i) - 0.5) * 0.2, { fd: '#6a7a62', fl: '#8a9a7e', tr: '#8a7a6a', sun: -1 })) + '</g>' + R(0, 590, 1600, 70, url(u + 'hz'), op(0.5));
  const ground = P('M-20 900V690Q400 676 800 680Q1200 684 1620 694V900Z', '#b8946c', op(0.3)) + L(rep(30, i => { const x = rnd(i * 3) * 1600, y = 680 + rnd(i * 7) ** 1.3 * 220, l = 10 + 30 * rnd(i); return `M${q(x)} ${q(y)}h${q(l)}`; }), '#8a6a4a', 1.4, op(0.3));
  const ppl = crowd([[400, 716, 2], [416, 718, 4], [470, 704, 0], [600, 730, 2], [1180, 716, 1], [1200, 718, 4], [330, 744, 0]], 34, ['#e8dcc6', '#b8642e', '#9a3a3a', '#d8b070'], [0.9, 0.1], '#ffe8c0', -1);
  const fore = tree2(1470, 900, 380, { d: '#3a4e30', m: '#55703f', l: '#86a062', w: 0.7, seed: 23, sun: -1 }) + palm2(80, 905, 400, -0.06, { fd: '#2f4428', fl: '#5d7845', tr: '#5e4c3c', sun: -1 });
  const defs = '<defs>' + lgb(u + 'hsk', 0, 0, 0, 1, [[0, '#fff2d6', 0.35], [0.5, '#fff2d6', 0.05], [1, '#fff2d6', 0]]) + rgb(u + 'ham', 0.35, 0.3, 0.8, [[0, '#f2dcb2'], [0.7, '#c4a47a'], [1, '#8a6c4c']]) +
    lgb(u + 'hka', 0, 0, 1, 0, [[0, '#f4dc8a'], [0.5, '#c9a24a'], [1, '#8a6a24']]) + lgb(u + 'hjf', 0, 0, 0, 1, [[0, '#e0c49a'], [1, '#c09e74']]) + '</defs>';
  return defs + bg + ground + shd + jag + wall + tower + crown + mand + roof + mcrown + porch + ppl + fore + birds([[1060, 200, 1], [1086, 188, 0.8], [1110, 206, 0.7]], '#4a4448');
}
HD['hindu-temple'] = { name: 'ヒンドゥーの寺院', o: { time: 'morning', ground: 'dirt', far: 'hills', hz: 650, seed: 10, sunAt: [400, 400] }, draw: hinduScene };
