// 描き込みを増やした場面（同じIDの場面を上書きする）。部品は js/scenes-kit.js。
// HD[id] = { name, o, draw }（o は frame のオプション、draw(u) は本体のSVG文字列を返す）
// この組：地球儀・城（日本）・鳥居と社・鉄塔・五重塔・江戸の町並み・古墳。立体は回転つきの透視投影（cam3）で組む。
import * as K from './scenes-kit.js';
export const HD = {};
const { R, P, C, E, L, G, rep, op, q, rnd } = K;

/* ---------- この組の道具 ---------- */
const st = s => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('');
const lgu = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${q(x1)}" y1="${q(y1)}" x2="${q(x2)}" y2="${q(y2)}" gradientUnits="userSpaceOnUse">${st(s)}</linearGradient>`;
const lgb = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(s)}</linearGradient>`;
const rgu = (id, cx, cy, r, s, a = '') => `<radialGradient id="${id}" cx="${q(cx)}" cy="${q(cy)}" r="${q(r)}" gradientUnits="userSpaceOnUse"${a}>${st(s)}</radialGradient>`;
const rgb = (id, cx, cy, r, s, a = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${a}>${st(s)}</radialGradient>`;
const pat = (id, w, h, inner, a = '') => `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${a}>${inner}</pattern>`;
const url = id => `url(#${id})`;
const pp = a => a.map(p => `${q(p[0])} ${q(p[1])}`).join('L');
const pg = (a, f, x = '') => P('M' + pp(a) + 'Z', f, x);
const ln = a => 'M' + pp(a);
const SL = (d, s, w, a = '') => L(d, s, w, ` stroke-linecap="round" stroke-linejoin="round"${a}`);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// 面が目の方を向いているか（a,b,c は面の3点、out はおおよその外向き）
const facing = (cam, a, b, c, out) => { let n = cross(sub(b, a), sub(c, a)); if (dot(n, out) < 0) n = n.map(v => -v); return dot(n, sub(cam, a)) > 0; };
// 透視（回転つき）：x 左右・y 高さ・z 奥行き（m）。建物を a ラジアン回して、-x の面が左（日なた）、-z の面が右（日かげ）に見える
const cam3 = (cx, cy, f, eye, D, a, xo = 0) => {
  const c = Math.cos(a), s = Math.sin(a);
  const fn = (x, y, z) => { const xr = x * c - z * s, zr = x * s + z * c + D; return [cx + f * (xr - xo) / zr, cy - f * (y - eye) / zr]; };
  fn.z = (x, y, z) => x * s + z * c + D;
  fn.k = (x, y, z) => f / (x * s + z * c + D); // その場所での 1m の大きさ（px）
  fn.cam = [xo * c - D * s, eye, -xo * s - D * c]; // 目の位置（世界の座標）
  return fn;
};
// 葉の茂み：丸い線端の点を太さ3段でまとめる
const spots = (list, f, a = '') => {
  if (!list.length) return '';
  const rs = list.map(p => p[2]), lo = Math.min(...rs), hi = Math.max(...rs), k = hi - lo < 0.5 || list.length < 14 ? 1 : 3, b = [[], [], []];
  list.forEach(p => b[Math.min(k - 1, Math.floor((p[2] - lo) / (hi - lo + 1e-6) * k))].push(p));
  return b.map((g, i) => g.length ? `<path d="${g.map(p => `M${q(p[0])} ${q(p[1])}h0`).join('')}" stroke="${f}" stroke-width="${q(2 * (lo + (hi - lo) * (i + 0.6) / k))}" stroke-linecap="round" fill="none"${a}/>` : '').join('');
};
const blobPts = (cx, cy, rx, ry, n, r0, r1, seed) => Array.from({ length: Math.round(n) }, (_, i) => {
  const a = rnd(seed + i * 3.1) * Math.PI * 2, d = Math.sqrt(rnd(seed + i * 7.7));
  return [cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, r0 + (r1 - r0) * rnd(seed + i * 1.9)];
});
const blob = (cx, cy, rx, ry, n, r0, r1, seed, f, a = '') => spots(blobPts(cx, cy, rx, ry, n, r0, r1, seed), f, a);
// 茂み（陰・中間・日なたの3色、光は左上から）
const bush3 = (cx, cy, rx, ry, seed, c = ['#3d5532', '#5f7d4a', '#9db878'], k = 1) => {
  // こんもりした外形（でこぼこの楕円）に、中間と日なたの葉の塊を重ねる
  const n = 14; let d = '';
  for (let i = 0; i <= n; i++) {
    const a0 = Math.PI + Math.PI * i / n, b = 0.82 + 0.25 * rnd(seed + i * 3);
    const x = cx + Math.cos(a0) * rx * b, y = cy + Math.sin(a0) * ry * b * 1.15;
    if (!i) d = `M${q(cx - rx)} ${q(cy + ry * 0.35)}L${q(x)} ${q(y)}`; else { const am = a0 - Math.PI / n / 2, bm = 1.0 + 0.14 * rnd(seed + i * 7); d += `Q${q(cx + Math.cos(am) * rx * bm * 1.04)} ${q(cy + Math.sin(am) * ry * bm * 1.18)} ${q(x)} ${q(y)}`; }
  }
  d += `L${q(cx + rx)} ${q(cy + ry * 0.35)}Q${q(cx)} ${q(cy + ry * 0.6)} ${q(cx - rx)} ${q(cy + ry * 0.35)}Z`;
  const r = Math.min(rx, ry) * 0.3, m = Math.min(40, Math.round(rx / r * 2.2 * k));
  return P(d, c[0]) + blob(cx - rx * 0.12, cy - ry * 0.28, rx * 0.72, ry * 0.5, m, r * 0.7, r * 1.1, seed + 5, c[1]) +
    blob(cx - rx * 0.3, cy - ry * 0.55, rx * 0.4, ry * 0.25, m * 0.5, r * 0.35, r * 0.6, seed + 9, c[2], op(0.85));
};
// 日本の松：ゆるく曲がった幹と枝、横に広がる葉の段（陰・中間・日なた）。pads は [枝先の横位置(h比), 高さ(h比), 幅(h比)]
function jpine2(x, y, h, o = {}) {
  const fl = o.flip ? -1 : 1, t = o.t || '#4a3a2e', sd = o.seed || x;
  const cs = o.c || ['#22352a', '#38523a', '#6a8658'];
  const cx = tt => x + fl * h * (0.1 * Math.sin(Math.PI * tt * 1.1) - 0.03 * tt), w0 = h * 0.042;
  const Lp = [], Rp = [];
  for (let i = 0; i <= 12; i++) { const tt = i / 12 * 0.96, w = w0 * (1 - 0.72 * tt) * (i === 0 ? 1.4 : 1); Lp.push([cx(tt) - w, y - h * tt]); Rp.push([cx(tt) + w, y - h * tt]); }
  const pads = o.pads || [[-0.32, 0.5, 0.3], [0.36, 0.7, 0.3], [0.08, 0.98, 0.26], [-0.12, 0.8, 0.22], [0.22, 0.88, 0.2]];
  const br = pads.map(([dx, k]) => { const k0 = Math.max(0.3, k - 0.12), bx = cx(k0), ex = x + fl * h * dx; return `M${q(bx)} ${q(y - h * k0)}Q${q((bx + ex) / 2)} ${q(y - h * (k + 0.02))} ${q(ex)} ${q(y - h * k + h * 0.015)}`; }).join('');
  return (o.shadow !== false ? E(x + h * 0.25, y + 3, h * 0.32, h * 0.035, '#20242a', op(0.25)) : '') + L(br, t, Math.max(2, h * 0.02), ' stroke-linecap="round"') + pg([...Lp, ...Rp.reverse()], t) + pg([...Lp.slice(0, 10), ...Lp.slice(0, 10).reverse().map(([px, py], i) => [px + w0 * 0.5 * (1 - (9 - i) / 12), py])], '#8a7058', op(0.6)) +
    pads.map(([dx, k, w], i) => { const px = x + fl * h * dx, py = y - h * k, ww = h * w; return blob(px + ww * 0.06, py + ww * 0.04, ww, ww * 0.2, 28, ww * 0.1, ww * 0.16, sd + i * 13, cs[0]) + blob(px - ww * 0.06, py - ww * 0.05, ww * 0.84, ww * 0.14, 22, ww * 0.08, ww * 0.12, sd + i * 17, cs[1]) + blob(px - ww * 0.22, py - ww * 0.11, ww * 0.5, ww * 0.06, 12, ww * 0.04, ww * 0.07, sd + i * 19, cs[2]); }).join('');
}
// 杉（細長い円すいの林）：枝の段でぎざぎざの外形、左半分を明るく
const sugi = (x, y, h, c = ['#2b3d30', '#3f5640'], w = 0.16) => {
  const ww = h * w, n = 9, top = y - h, hb = h * 0.9, L1 = [], R1 = [];
  for (let i = 1; i <= n; i++) {
    const t = i / n, yy = top + hb * t, wi = ww * t ** 0.85, j = 0.75 + 0.3 * rnd(x + i);
    L1.push([x - wi * j, yy], [x - wi * 0.6, yy + hb / n * 0.35]);
    R1.push([x + wi * (1.7 - j), yy], [x + wi * 0.6, yy + hb / n * 0.35]);
  }
  const body = [[x, top], ...R1, [x + ww * 0.5, top + hb + 4], [x - ww * 0.5, top + hb + 4], ...L1.reverse()];
  const lit = [[x, top], [x - ww * 0.15, top + hb * 0.5], [x - ww * 0.3, top + hb], ...L1.slice().reverse().slice(0, 0), ...L1];
  return R(x - ww * 0.06, y - h * 0.12, ww * 0.12, h * 0.12, '#4a3a2e') + pg(body, c[0]) + pg([[x, top], ...L1.slice().reverse(), [x - ww * 0.2, top + hb]], c[1]);
};
/* 小さな人影（顔なし）。h は高さ(px)、k は姿 */
const FIG = [
  'M-4.6 -30Q0 -32.5 4.6 -30L6 -19L7.4 -0.8Q0 0.8 -7.4 -0.8L-6 -19Z', // 長い衣
  'M-4.6 -30Q0 -32.5 4.6 -30L6.2 -14L3.9 -13.6L6.3 0H3.6L0.4 -10.5L-2.8 0H-5.6L-3.9 -13.6L-6.2 -14Z', // 歩く
  'M-4.8 -30.5Q0 -32.8 4.8 -30.5L6 -13H3.2L3.6 0H1.2L0.3 -12L-0.6 0H-3L-3.2 -13H-6Z', // 上着とズボン
  'M-4.2 -30.5Q0 -32.4 4.2 -30.5L4.6 -21L9 -0.6Q0 1 -9 -0.6L-4.6 -21Z', // 長いすそ
];
const fig = (x, y, h, f, k = 0, hat = 0) => {
  const s = h / 40;
  const head = hat === 1 ? E(0, -36.5, 7.5, 2.6, f) + E(0, -38.5, 3.6, 2.6, f) : hat === 2 ? P('M-8 -34L0 -43L8 -34Z', f) : C(0, -35.4, 4.2, f);
  return `<g transform="translate(${q(x)} ${q(y)}) scale(${Math.round(s * 1000) / 1000})">` + E(4 + h * 0.05 / s, 0, 9, 1.6, '#1c1c22', op(0.25)) + P(FIG[k % 4], f) + head + '</g>';
};
// 鳥の群れ
const birds = (list, c = '#3c3a40') => P(list.map(([x, y, s]) => `M${q(x - 9 * s)} ${q(y - 2 * s)}Q${q(x - 4 * s)} ${q(y - 6 * s)} ${q(x)} ${q(y)}Q${q(x + 4 * s)} ${q(y - 6 * s)} ${q(x + 9 * s)} ${q(y - 2 * s)}Q${q(x + 4 * s)} ${q(y - 3 * s)} ${q(x)} ${q(y + 1.4 * s)}Q${q(x - 4 * s)} ${q(y - 3 * s)} ${q(x - 9 * s)} ${q(y - 2 * s)}Z`).join(''), c);
// 水に映る像：揺らぎのフィルター（1つ）と、下ほど薄くなるマスク
const waterDefs = (u, y0, y1, k = 1) => `<filter id="${u}wob" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.004 0.08" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="${14 * k}" xChannelSelector="R" yChannelSelector="G"/></filter>` +
  lgu(`${u}rf`, 0, y0, 0, y1, [[0, '#fff', 0.9], [1, '#fff', 0.1]]) +
  pat(`${u}rr`, 380, 13, R(0, 9, 230, 1.8, '#000') + R(260, 3, 80, 1.4, '#000') + R(100, 5, 50, 1.2, '#000')) +
  `<mask id="${u}rm" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">${R(0, y0, 1600, y1 - y0, url(u + 'rf'))}${R(0, y0, 1600, y1 - y0, url(u + 'rr'))}</mask>`;
const mirror = (u, y, href, o = 0.5) => `<g mask="url(#${u}rm)" opacity="${o}"><g filter="url(#${u}wob)"><use href="#${href}" transform="translate(0 ${q(2 * y)}) scale(1 -1)"/></g></g>`;

/* ---------- 城（日本）（1574〜1943）昼。堀に面した石垣（扇の勾配・算木積み）の上に五重の天守。左の面が日なた ---------- */
function castleScene(u) {
  const p = cam3(800, 612, 2150, 3, 150, 0.9), id = s => url(u + s);
  const BX = 12.5, BZ = 11, BH = 12, BF = 4.2; // 天守台：上の半幅、高さ、すその広がり
  const OV = 1.9, PIT = 0.55, UP = 0.75;
  const TT = [[11, 9.5, 4.6], [9.6, 8.1, 4.2], [8.2, 6.7, 4.0], [6.8, 5.3, 3.8], [5.4, 3.9, 3.9]];
  const tiers = []; let y0 = BH;
  TT.forEach(([hx, hz, h], i) => { const ye = y0 + h - 0.9; tiers.push({ hx, hz, y0, ye }); y0 = ye + (OV + 1.4) * PIT; });
  let s = '';
  /* 石垣（扇の勾配：下ほど外へ反り出す） */
  const bc = (sx, sz, t, b = BF, hx = BX, hz = BZ, hh = BH) => [sx * (hx + b * (1 - t) ** 2), hh * t, sz * (hz + b * (1 - t) ** 2)];
  const stoneFace = (A, B, lit, seed) => {
    const N = 12, pts = [], tex = [], lt = [], dk = [];
    for (let i = 0; i <= N; i++) pts.push(p(...A(i / N)));
    for (let i = N; i >= 0; i--) pts.push(p(...B(i / N)));
    const S = (t, v) => p(...mix(A(t), B(t), v)), rows = 11, nj = 13;
    for (let k = 0; k < rows; k++) {
      const t0 = k / rows, t1 = (k + 1) / rows;
      tex.push(ln([S(t1, 0), S(t1, 1)]));
      for (let j = 0; j <= nj; j++) {
        const v0 = Math.min(1, Math.max(0, (j + (k % 2) * 0.5 + 0.35 * (rnd(seed + k * 31 + j) - 0.5)) / nj));
        tex.push(ln([S(t0, v0), S(t1, v0)]));
        const v1 = Math.min(1, v0 + 1 / nj), r = rnd(seed + k * 17 + j * 5);
        if (r > 0.78) lt.push('M' + pp([S(t0, v0), S(t0, v1), S(t1, v1), S(t1, v0)]) + 'Z'); else if (r < 0.14) dk.push('M' + pp([S(t0, v0), S(t0, v1), S(t1, v1), S(t1, v0)]) + 'Z');
      }
    }
    // 角の石（算木積み）：長い石と短い石を交互に
    const cor = rep(9, k => { const t0 = k / 9, t1 = (k + 1) / 9, w = (k + seed) % 2 ? 0.13 : 0.065; return 'M' + pp([S(t0, 0), S(t0, w), S(t1, w), S(t1, 0)]) + 'Z'; });
    return pg(pts, id(lit ? 'sl' : 'sd')) + P(lt.join(''), lit ? '#e6dcc6' : '#a59b8a', op(0.45)) + P(dk.join(''), lit ? '#9c917e' : '#5e574c', op(0.35)) +
      P(cor, lit ? '#eee5d2' : '#a9a090', op(0.75)) + L(tex.join(''), lit ? '#6f6656' : '#4a443b', 1.3, op(0.55)) + pg(pts, id('wet'));
  };
  /* 天守の壁：窓（格子）と軒下の影 */
  const wallFace = (t, face, top) => {
    const { hx, hz, y0, ye } = t, lit = face === 'x';
    const Q = (a, y) => lit ? p(-hx, y, a) : p(a, y, -hz), span = lit ? hz : hx;
    let r = pg([Q(-span, y0), Q(span, y0), Q(span, top), Q(-span, top)], id(lit ? 'wl' : 'wd'));
    const n = Math.max(2, Math.round(2 * span / 2.7)), wy0 = y0 + (ye - y0) * 0.3, wy1 = wy0 + 1.15;
    let win = '', bar = '';
    for (let j = 0; j < n; j++) {
      const c = -span + (j + 0.5) * 2 * span / n;
      win += 'M' + pp([Q(c - 0.5, wy0), Q(c + 0.5, wy0), Q(c + 0.5, wy1), Q(c - 0.5, wy1)]) + 'Z';
      for (let b = 1; b < 4; b++) bar += ln([Q(c - 0.5 + b * 0.25, wy0), Q(c - 0.5 + b * 0.25, wy1)]);
    }
    r += P(win, '#38332e') + L(bar, lit ? '#d9d2c4' : '#9b958a', 1.6) + L(win.replace(/Z/g, ''), lit ? '#cfc6b4' : '#8c8578', 1);
    r += pg([Q(-span, ye - 1.1), Q(span, ye - 1.1), Q(span, top), Q(-span, top)], id('ush'));
    return r;
  };
  /* 腰屋根（4面）。軒先は角で反り上がる */
  const skirt = (t, n, back = false) => {
    const ex = t.hx + OV, ez = t.hz + OV, yr = t.ye + (OV + 1.4) * PIT, ix = n.hx, iz = n.hz;
    const eav = (sx0, sz0, sx1, sz1) => Array.from({ length: 11 }, (_, i) => { const k = i / 10, e = Math.abs(2 * k - 1); return [ex * (sx0 + (sx1 - sx0) * k), t.ye + UP * e ** 3, ez * (sz0 + (sz1 - sz0) * k)]; });
    const faces = [
      ['px', eav(1, -1, 1, 1), [[ix, yr, iz], [ix, yr, -iz]], '#2b3335'],
      ['pz', eav(-1, 1, 1, 1), [[ix, yr, iz], [-ix, yr, iz]], '#2b3335'],
      ['mz', eav(-1, -1, 1, -1), [[ix, yr, -iz], [-ix, yr, -iz]], id('rd')],
      ['mx', eav(-1, -1, -1, 1), [[-ix, yr, iz], [-ix, yr, -iz]], id('rl')],
    ];
    let r = '';
    faces.forEach(([k, e, inn, f]) => {
      if ((k[0] === 'p') !== back) return;
      r += pg([...e.map(v => p(...v)), ...inn.map(v => p(...v))], f);
      if (k[0] === 'm') { // 瓦の列（軒から上へ）
        const lit = k === 'mx', span = lit ? ez : ex, inS = lit ? iz : ix, st2 = 0.55;
        let d = '';
        for (let a = -span + 0.3; a < span; a += st2) {
          const e3 = Math.abs(a) / span, P0 = lit ? [-ex, t.ye + UP * e3 ** 3, a] : [a, t.ye + UP * e3 ** 3, -ez];
          let P1;
          if (Math.abs(a) <= inS) P1 = lit ? [-ix, yr, a] : [a, yr, -iz];
          else { const sg = Math.sign(a), s2 = (Math.abs(a) - inS) / (span - inS), I = [-ix, yr, -iz].map((v, j) => j === (lit ? 2 : 0) ? sg * (lit ? iz : ix) : v), Ec = lit ? [-ex, t.ye + UP, sg * ez] : [sg * ex, t.ye + UP, -ez]; P1 = mix(I, Ec, s2); }
          d += ln([p(...P0), p(...P1)]);
        }
        r += L(d, lit ? '#3e4a4c' : '#232a2c', 1.5, op(0.5));
        // 軒先：鼻隠しの帯と、軒瓦の丸
        const lo = e.map(v => p(v[0], v[1] - 0.42, v[2])).reverse();
        r += pg([...e.map(v => p(...v)), ...lo], lit ? '#3a4446' : '#262d2f') + spots(e.flatMap((v, i) => i < e.length - 1 ? [0, 0.34, 0.67].map(w => { const m = mix(e[i], e[i + 1], w); const sp = p(m[0], m[1] - 0.08, m[2]); return [sp[0], sp[1], 1.7]; }) : []), lit ? '#9aa6a4' : '#5c6767', op(0.8));
      }
    });
    if (back) return r;
    // 隅棟
    const hips = [[-1, -1], [-1, 1], [1, -1]].map(([a, b]) => ln([p(a * ex, t.ye + UP, b * ez), p(a * ix, yr, b * iz)])).join('');
    r += SL(hips, '#273032', 5) + SL(hips, '#9aa8a6', 1.4, op(0.6) + ' transform="translate(-1 -1.5)"');
    return r;
  };
  /* 千鳥破風（三角の破風）：面の上の位置 a0、半幅 g */
  const chidori = (t, face, a0, g) => {
    const lit = face === 'x', ex = t.hx + OV, ez = t.hz + OV, vb = t.ye + 0.45, va = vb + g * 0.78;
    const M = (a, y, d = 0) => lit ? p(-ex + 0.7 + d, y, a) : p(a, y, -ez + 0.7 + d);
    const dd = Math.min(2.6, (va - t.ye) / PIT);
    return pg([M(a0 - g - 0.5, vb - 0.15), M(a0, va + 0.4), M(a0, va + 0.4, dd)], lit ? '#3e4a4c' : '#6f7d7e') +
      pg([M(a0 + g + 0.5, vb - 0.15), M(a0, va + 0.4), M(a0, va + 0.4, dd)], lit ? '#5a6668' : '#3e4a4c') + SL(ln([M(a0, va + 0.45), M(a0, va + 0.45, dd)]), '#262d2f', 3) +
      pg([M(a0 - g, vb), M(a0 + g, vb), M(a0, va)], lit ? '#efe8da' : '#b0a99b') +
      pg([M(a0 - g, vb - 0.05), M(a0, va), M(a0 + g, vb - 0.05), M(a0 + g - 0.6, vb - 0.05), M(a0, va - 0.75), M(a0 - g + 0.6, vb - 0.05)], '#000', op(0.1)) +
      pg([M(a0 - g - 0.55, vb - 0.25), M(a0, va + 0.42), M(a0 + g + 0.55, vb - 0.25), M(a0 + g + 0.05, vb + 0.02), M(a0, va - 0.12), M(a0 - g - 0.05, vb + 0.02)], lit ? '#e2dacb' : '#a19a8d') +
      SL(ln([M(a0 - g - 0.6, vb - 0.28), M(a0, va + 0.45), M(a0 + g + 0.6, vb - 0.28)]), '#2e3638', 2.4) +
      pg([M(a0 - 0.32, va - 0.2), M(a0 + 0.32, va - 0.2), M(a0, va - 1.05)], '#8a7340') + pg([M(a0 - g, vb), M(a0 + g, vb), M(a0 + g, vb + 0.22), M(a0 - g, vb + 0.22)], '#5a5248', op(0.6));
  };
  /* 唐破風（曲線の破風） */
  const kara = (t, a0, g) => {
    const ez = t.hz + OV, vb = t.ye + 0.3, hk = 1.5;
    const M = (a, y) => p(a, y, -ez + 0.5);
    const cv = (k, off) => Array.from({ length: 17 }, (_, i) => { const a = -g + 2 * g * i / 16, w = Math.abs(a) / g; return M(a0 + a * (1 + off * 0.04), vb + hk * ((1 + Math.cos(Math.PI * w)) / 2) ** 0.75 + 0.35 * w ** 6 + k); });
    const top = cv(0.42, 1), mid = cv(0, 0), inn = cv(-0.38, -1);
    return pg([...top, ...cv(0.85, 1).reverse()], '#2e3638') + pg([...top, ...inn.reverse()], '#aaa395') + pg([...inn.reverse(), M(a0 + g * 0.9, vb - 0.2), M(a0 - g * 0.9, vb - 0.2)], '#9a9385') +
      SL(ln(mid), '#c8c0b0', 1, op(0.6)) + pg([M(a0 - 0.3, vb + hk - 0.5), M(a0 + 0.3, vb + hk - 0.5), M(a0, vb + hk - 1.1)], '#8a7340');
  };
  /* 最上重の入母屋屋根と鯱 */
  const topRoof = (t, back = false) => {
    const ex = t.hx + OV, ez = t.hz + OV, ye = t.ye, yt = ye + 4.6, xg = t.hx - 0.7, yg = ye + 0.45 * (yt - ye), zg = ez * 0.55;
    const eav = (sx0, sz0, sx1, sz1) => Array.from({ length: 11 }, (_, i) => { const k = i / 10, e = Math.abs(2 * k - 1); return p(ex * (sx0 + (sx1 - sx0) * k), ye + UP * e ** 3, ez * (sz0 + (sz1 - sz0) * k)); });
    if (back) return pg([...eav(-1, 1, 1, 1), p(xg + 0.4, yt, 0), p(-xg - 0.4, yt, 0)], '#2b3335') + pg([...eav(1, -1, 1, 1), p(xg, yg, zg), p(xg, yg, -zg)], '#2b3335');
    let r = pg([...eav(-1, -1, 1, -1), p(xg, yg, -zg), p(xg + 0.4, yt, 0), p(-xg - 0.4, yt, 0), p(-xg, yg, -zg)], id('rd'));
    let d = '';
    for (let a = -ex + 0.3; a < ex; a += 0.55) { const e3 = Math.abs(a) / ex, P0 = [a, ye + UP * e3 ** 3, -ez]; const lim = xg + 0.4; const P1 = Math.abs(a) <= lim ? [a, yt, 0] : mix([Math.sign(a) * xg, yg, -zg], [Math.sign(a) * ex, ye + UP, -ez], (Math.abs(a) - xg) / (ex - xg)); d += ln([p(...P0), p(...(Math.abs(a) <= xg ? mix([a, yt, 0], [a, yg, -zg], 0) : P1))]); }
    r += L(d, '#232a2c', 1.4, op(0.55));
    r += pg([...eav(-1, -1, -1, 1), p(-xg, yg, zg), p(-xg, yg, -zg)], id('rl'));
    let d2 = ''; for (let a = -ez + 0.3; a < ez; a += 0.55) { const e3 = Math.abs(a) / ez, P0 = [-ex, ye + UP * e3 ** 3, a], P1 = Math.abs(a) <= zg ? [-xg, yg, a] : mix([-xg, yg, Math.sign(a) * zg], [-ex, ye + UP, Math.sign(a) * ez], (Math.abs(a) - zg) / (ez - zg)); d2 += ln([p(...P0), p(...P1)]); }
    r += L(d2, '#3e4a4c', 1.4, op(0.55));
    // 妻の三角（白壁）と破風板・懸魚
    r += pg([p(-xg, yg, -zg), p(-xg, yg, zg), p(-xg, yt, 0)], '#ece5d6') + pg([p(-xg, yg, -zg), p(-xg, yg + 0.5, -zg + 0.6), p(-xg, yt - 0.6, 0), p(-xg, yg + 0.5, zg - 0.6), p(-xg, yg, zg)], '#000', op(0.06)) +
      pg([p(-xg - 0.3, yg - 0.3, -zg - 0.7), p(-xg - 0.3, yt + 0.35, 0), p(-xg - 0.3, yg - 0.3, zg + 0.7), p(-xg - 0.3, yg + 0.1, zg + 0.2), p(-xg - 0.3, yt - 0.25, 0), p(-xg - 0.3, yg + 0.1, -zg - 0.2)], '#ddd5c4') +
      SL(ln([p(-xg - 0.35, yg - 0.35, -zg - 0.8), p(-xg - 0.35, yt + 0.4, 0), p(-xg - 0.35, yg - 0.35, zg + 0.8)]), '#2e3638', 2.6) +
      pg([p(-xg - 0.3, yt - 0.35, -0.35), p(-xg - 0.3, yt - 0.35, 0.35), p(-xg - 0.3, yt - 1.2, 0)], '#a88a40') + pg([p(-xg, yg, -zg), p(-xg, yg, zg), p(-xg, yg + 0.25, zg), p(-xg, yg + 0.25, -zg)], '#6a6258', op(0.5));
    // 鼻隠しと軒瓦
    [eav(-1, -1, 1, -1), eav(-1, -1, -1, 1)].forEach((e, j) => { r += pg([...e, ...e.map(v => [v[0], v[1] + 0.42 * p.k(0, ye, 0)]).reverse()], j ? '#3a4446' : '#262d2f'); });
    // 隅棟・大棟
    const hips = [[-1, -1], [-1, 1], [1, -1]].map(([a, b]) => ln([p(a * ex, ye + UP, b * ez), p(a * xg, yg, b * zg)])).join('');
    r += SL(hips, '#273032', 5) + SL(hips, '#9aa8a6', 1.3, op(0.55) + ' transform="translate(-1 -1.5)"');
    const r0 = p(-xg - 0.6, yt + 0.15, 0), r1 = p(xg + 0.6, yt + 0.15, 0), k = p.k(0, yt, 0);
    r += SL(ln([r0, r1]), '#262d2f', q(k * 0.55)) + SL(ln([r0, r1]), '#8d9a98', 1.3, ` transform="translate(0 ${q(-k * 0.22)})" opacity="0.7"`);
    // 鯱（金）：頭を棟に、尾を上に反らせる
    const shachi = (pt, s, fl) => `<g transform="translate(${q(pt[0])} ${q(pt[1])}) scale(${q(s * fl * 100) / 100} ${q(s * 100) / 100})">` +
      P('M0.6 0C0.75 -0.5 0.5 -1.0 0.1 -1.4C-0.2 -1.7 -0.25 -2.0 -0.1 -2.3L0.25 -2.65L-0.15 -2.5L-0.35 -2.8L-0.45 -2.4L-0.85 -2.45L-0.5 -2.15C-0.6 -1.8 -0.55 -1.4 -0.35 -1.1C-0.2 -0.7 -0.35 -0.3 -0.5 0Z', '#a8843a') +
      P('M0.6 0C0.75 -0.5 0.5 -1.0 0.1 -1.4C-0.1 -1.6 -0.18 -1.85 -0.12 -2.1C0.0 -1.7 0.3 -1.4 0.35 -0.9C0.4 -0.5 0.3 -0.2 0.2 0Z', '#f0d68a', op(0.85)) + '</g>';
    r += shachi(p(-xg - 0.45, yt + 0.3, 0), k * 0.85, 1) + shachi(p(xg + 0.45, yt + 0.3, 0), k * 0.85, -1);
    return r;
  };
  /* 低い石垣と土塀（左右へ続く） */
  const lowWall = (axis, a0, a1, c0, lit) => {
    const H = 5, B = 1.6, Wd = 2.1;
    const A = t => axis === 'z' ? [c0 - B * (1 - t) ** 2, H * t, a0] : [a0, H * t, c0 - B * (1 - t) ** 2];
    const Bq = t => axis === 'z' ? [c0 - B * (1 - t) ** 2, H * t, a1] : [a1, H * t, c0 - B * (1 - t) ** 2];
    const S = (t, v) => p(...mix(A(t), Bq(t), v));
    let r = pg([...Array.from({ length: 7 }, (_, i) => p(...A(i / 6))), ...Array.from({ length: 7 }, (_, i) => p(...Bq(1 - i / 6)))], lit ? '#c4baa6' : '#8d8577');
    let d = ''; for (let k = 1; k < 6; k++) d += ln([S(k / 6, 0), S(k / 6, 1)]);
    for (let k = 0; k < 6; k++) for (let j = 0; j < 34; j++) { const v = (j + (k % 2) * 0.5) / 34; if (v < 1) d += ln([S(k / 6, v), S((k + 1) / 6, v)]); }
    r += L(d, lit ? '#7a705f' : '#575045', 1, op(0.5));
    const T = (v, y) => p(...(axis === 'z' ? [c0 + 0.8, y, a0 + (a1 - a0) * v] : [a0 + (a1 - a0) * v, y, c0 + 0.8]));
    r += pg([T(0, H), T(1, H), T(1, H + Wd), T(0, H + Wd)], lit ? '#ece4d4' : '#aea697') + pg([T(0, H + Wd - 0.35), T(1, H + Wd - 0.35), T(1, H + Wd), T(0, H + Wd)], '#000', op(0.18));
    r += pg([T(0, H + Wd - 0.05), T(1, H + Wd - 0.05), T(1, H + Wd + 0.55), T(0, H + Wd + 0.55)], lit ? '#59666a' : '#3a4446') + SL(ln([T(0, H + Wd + 0.55), T(1, H + Wd + 0.55)]), '#2a3133', 2);
    let sm = ''; for (let v = 0.02; v < 1; v += 0.025) { const a = T(v, H + 0.9), b = T(v + 0.006, H + 1.3); sm += `M${q(a[0])} ${q(a[1])}H${q(b[0])}V${q(b[1])}H${q(a[0])}Z`; }
    return r + P(sm, '#4a4640', op(0.7)) + pg([T(0, H), T(1, H), T(1, H + 0.25), T(0, H + 0.25)], '#000', op(0.2));
  };
  // 奥の木々（本丸の松）
  let bt = 'M-20 600'; for (let i = 0; i <= 40; i++) { const x = -20 + i * 41; bt += `Q${q(x + 10)} ${q(536 - 26 * rnd(i * 3))} ${q(x + 20)} ${q(560 - 10 * rnd(i))}T${q(x + 41)} ${q(566 - 14 * rnd(i + 9))}`; }
  const back = P(bt + 'V620H-20Z', '#5d725c') + rep(10, i => blob(60 + i * 160 + 60 * rnd(i), 556 + 6 * rnd(i + 2), 90, 12, 18, 6, 11, i * 7 + 3, '#87998a', op(0.7)));
  // 城の本体
  const AL = t => bc(-1, -1, t), BL = t => bc(-1, 1, t), BR = t => bc(1, -1, t);
  let castle = lowWall('z', BZ - 3, 260, -BX + 5, true) + lowWall('x', BX - 3, 260, -BZ + 5, false) +
    stoneFace(AL, BL, true, 11) + stoneFace(AL, BR, false, 23) +
    pg([p(...bc(-1, -1, 1)), p(...bc(-1, 1, 1)), p(...bc(1, 1, 1)), p(...bc(1, -1, 1))], '#8d8577') + SL(ln([p(...bc(-1, 1, 1)), p(...bc(-1, -1, 1)), p(...bc(1, -1, 1))]), '#e9e0cc', 1.6, op(0.7));
  tiers.forEach((t, i) => {
    const n = tiers[i + 1];
    const topW = n ? t.ye + 1 : t.ye + 1;
    castle += (n ? skirt(t, n, true) : topRoof(t, true)) + wallFace(t, 'z', topW) + wallFace(t, 'x', topW);
    if (i === 1) castle += chidori(tiers[0], 'x', 0, 4.6) + kara(tiers[0], 0, 3.6);
    if (i === 2) castle += chidori(tiers[1], 'z', -2.4, 2.8) + chidori(tiers[1], 'z', 2.4, 2.8);
    if (i === 3) castle += chidori(tiers[2], 'x', 0, 3.0);
    castle += n ? skirt(t, n) : topRoof(t);
  });
  // 鉢巻の影：天守台の上端に天守の影
  castle += pg([p(...bc(-1, -1, 1)), p(...bc(-1, 1, 1)), p(...bc(-1, 1, 0.93)), p(...bc(-1, -1, 0.93))], '#000', op(0.12));
  s += back + `<g id="${u}cst">${castle}</g>`;
  const wl = 654;
  s += mirror(u, wl, `${u}cst`, 0.55) + R(0, wl - 2, 1600, 6, '#2c3a3e', op(0.25)) +
    L(rep(12, i => { const y = wl + 14 + i * 16 + i * i * 0.5, x = rnd(i * 5) * 1500; return `M${q(x)} ${q(y)}h${q(40 + 160 * rnd(i + 2))}`; }), '#eef4f2', 1.6, op(0.35));
  // 手前の岸（草と石の護岸）と松
  s += P('M-20 900V842Q300 822 640 836T1260 828Q1450 822 1620 836V900Z', id('bk')) + P('M-20 846Q300 826 640 840T1260 832Q1450 826 1620 840V852Q1450 838 1260 844T640 852Q300 838 -20 858Z', '#6e6a5c', op(0.7)) +
    L(rep(70, i => { const x = i * 23 + 8 * rnd(i), y = 846 + 6 * rnd(i + 1); return `M${q(x)} ${q(y)}l${q(-3 + 6 * rnd(i + 2))} ${q(-10 - 12 * rnd(i + 3))}`; }), '#5f7d4a', 2, op(0.8)) +
    jpine2(1440, 884, 420, { flip: true, seed: 5, pads: [[-0.42, 0.56, 0.3], [-0.78, 0.7, 0.28], [0.16, 0.8, 0.22], [-0.25, 0.9, 0.26], [-0.6, 0.98, 0.18], [0.05, 1.0, 0.16]] }) +
    bush3(150, 838, 110, 34, 41) + bush3(300, 846, 70, 22, 47) + fig(1180, 862, 34, '#3a3836', 0, 1) + fig(1210, 866, 32, '#4a3f38', 3, 0);
  s += birds([[420, 210, 0.9], [452, 196, 0.8], [480, 214, 0.7], [1080, 120, 0.7], [1106, 132, 0.6]], '#3a3a40');
  return s;
}
HD['japan-castle'] = {
  name: '城（日本）',
  o: {
    ground: 'water', far: 'hills', hz: 612, seed: 29, sunAt: [250, 150],
    defs: u => lgb(`${u}sl`, 0, 0, 0.3, 1, [[0, '#d8cfbd'], [0.7, '#c4b9a4'], [1, '#a89d88']]) + lgb(`${u}sd`, 0, 0, 0, 1, [[0, '#8a8173'], [1, '#6a6256']]) +
      lgb(`${u}wet`, 0, 0, 0, 1, [[0, '#000', 0], [0.8, '#000', 0], [1, '#1e2a26', 0.4]]) +
      lgb(`${u}wl`, 0, 0, 0, 1, [[0, '#f2ece0'], [1, '#e2d9c6']]) + lgb(`${u}wd`, 0, 0, 0, 1, [[0, '#b7b0a2'], [1, '#a59e90']]) +
      lgb(`${u}ush`, 0, 0, 0, 1, [[0, '#2a2a30', 0], [1, '#2a2a30', 0.38]]) +
      lgb(`${u}rl`, 0, 0, 0, 1, [[0, '#6a7779'], [1, '#97a39f']]) + lgb(`${u}rd`, 0, 0, 0, 1, [[0, '#353f41'], [1, '#465153']]) +
      lgu(`${u}bk`, 0, 830, 0, 900, [[0, '#7d9460'], [1, '#56693f']]) + waterDefs(u, 654, 900, 0.6),
  },
  draw: castleScene,
};

/* ---------- 五重塔（622〜2001）夕方。石の基壇に五重の木造塔（深い軒・組物・高欄）と相輪。左の面が日なた ---------- */
function pagodaScene(u) {
  const p = cam3(800, 700, 1313, 1.6, 62, 0.75), id = s => url(u + s), cm = p.cam;
  const UP = 0.6, FT = 0.55;
  const W = [3.9, 3.5, 3.1, 2.7, 2.3], HW = [2.7, 1.75, 1.65, 1.55, 1.5], OH = [4.0, 3.8, 3.6, 3.4, 3.2];
  const T = []; let y0 = 1.25;
  for (let i = 0; i < 5; i++) {
    const w = W[i], yw = y0 + HW[i], yb = yw + 1.0, e = w + OH[i], ye = yb - 0.25 * OH[i];
    const t = { i, w, y0, yw, yb, e, ye };
    if (i < 4) { t.bw = W[i + 1] + 0.9; t.yr = ye + FT + 0.42 * (e - t.bw); y0 = t.yr + 0.15; }
    else { t.bw = 0.5; t.yr = ye + FT + 0.47 * (e - 0.5); }
    T.push(t);
  }
  const at = (n, d, a, y) => n[0] ? [n[0] * d, y, a * n[0] * -1] : [a * n[2], y, n[2] * d];
  // 側面：外向き n。a は面にそって左から右（画面）へ
  const SD = { mx: [-1, 0, 0], mz: [0, 0, -1], px: [1, 0, 0], pz: [0, 0, 1] };
  const eaveP = (t, n, a, dy = 0) => at(n, t.e, a, t.ye + dy + UP * (Math.abs(a) / t.e) ** 3);
  const eav = (t, n, dy = 0) => Array.from({ length: 13 }, (_, i) => eaveP(t, n, -t.e + 2 * t.e * i / 12, dy));
  const P2 = v => p(...v);
  const COL = { mx: ['#b04a36', '#ddd2bf', '#7d8986', '#5e3226'], mz: ['#6e2a20', '#968c7f', '#4a5456', '#42221a'] };
  const tierParts = t => {
    const out = { farS: '', wall: '', nearS: '', br: '', fas: '', top: '', rail: '' };
    for (const [k, n] of Object.entries(SD)) {
      const near = k[0] === 'm', c = COL[near ? k : 'mz'];
      const ev = eav(t, n), wl0 = at(n, t.w, -t.w, t.yb), wl1 = at(n, t.w, t.w, t.yb);
      // 軒裏（下から見えるときだけ）
      if (facing(cm, ev[0], ev[12], wl0, [n[0], -1, n[2]])) {
        let sf = pg([...ev.map(P2), P2(wl1), P2(wl0)], near ? (k === 'mx' ? '#6e3d2e' : '#4a2a22') : '#3a2420');
        if (near) {
          let d = '';
          for (let a = -t.e + 0.2; a < t.e; a += 0.34) {
            const P0 = eaveP(t, n, a), s2 = (Math.abs(a) - t.w) / (t.e - t.w), sg = Math.sign(a);
            const P1 = Math.abs(a) <= t.w ? at(n, t.w, a, t.yb) : mix(at(n, t.w, sg * t.w, t.yb), at(n, t.e, sg * t.e, t.ye + UP), s2);
            d += ln([P2(P0), P2(P1)]);
          }
          sf += L(d, k === 'mx' ? '#c07a60' : '#86503e', 1.2, op(0.8)) + SL(ln(Array.from({ length: 9 }, (_, i) => { const a = -t.e * 0.9 + 1.8 * t.e * i / 8; return P2(mix(eaveP(t, n, a), Math.abs(a) <= t.w ? at(n, t.w, a, t.yb) : at(n, t.w, Math.sign(a) * t.w, t.yb), 0.42)); })), '#3a2018', 2.2, op(0.6));
        }
        if (near) out.nearS += sf; else out.farS += sf;
      }
      if (!near) continue;
      // 壁：柱・頭貫・白壁・扉・連子窓
      const Wq = (a0, a1, ya, yb2) => [at(n, t.w, a0, ya), at(n, t.w, a1, ya), at(n, t.w, a1, yb2), at(n, t.w, a0, yb2)].map(P2);
      let wa = pg(Wq(-t.w, t.w, t.y0, t.yb), c[1]);
      const bay = 2 * t.w / 3;
      for (let b = 0; b < 3; b++) {
        const a0 = -t.w + b * bay + 0.2, a1 = a0 + bay - 0.4, ya = t.y0 + 0.25, yb2 = t.yw - 0.4;
        if (b === 1) wa += pg(Wq(a0 + 0.1, a1 - 0.1, ya, yb2), c[3]) + L(ln(Wq((a0 + a1) / 2, (a0 + a1) / 2, ya, yb2).slice(1, 3)), '#2a1410', 1.2) +
          spots([0.25, 0.5, 0.75].flatMap(vy => [0.2, 0.4, 0.6, 0.8].map(vx => { const q2 = P2(at(n, t.w, a0 + 0.1 + (a1 - a0 - 0.2) * vx, ya + (yb2 - ya) * vy)); return [q2[0], q2[1], 1.1]; })), '#c9a24a', op(0.8));
        else if (t.i === 0) { const ym = ya + (yb2 - ya) * 0.35; wa += pg(Wq(a0 + 0.15, a1 - 0.15, ym, yb2 - 0.1), '#3d4e44') + L(rep(9, j => ln(Wq(a0 + 0.15 + (a1 - a0 - 0.3) * (j + 0.5) / 9, a0 + 0.15 + (a1 - a0 - 0.3) * (j + 0.5) / 9, ym, yb2 - 0.1).slice(0, 2).reverse().concat([]))), k === 'mx' ? '#9ab09a' : '#5d6e62', 1.4); }
      }
      wa += pg(Wq(-t.w, t.w, t.y0, t.y0 + 0.22), c[0]) + pg(Wq(-t.w, t.w, t.yw - 0.38, t.yw), c[0]) + rep(4, j => { const a = -t.w + j * bay; return pg(Wq(a - 0.18, a + 0.18, t.y0, t.yw), c[0]); }) +
        pg(Wq(-t.w, t.w, t.yw, t.yb), k === 'mx' ? '#7a5a4a' : '#4a3430') + pg(Wq(-t.w, t.w, t.y0, t.yb), id('ush'));
      out.wall += wa;
      // 組物（柱の上に三段に張り出す）
      let br = '';
      for (let j = 0; j < 4; j++) {
        const a = -t.w + j * bay;
        for (let l = 0; l < 3; l++) {
          const d = t.w + 0.3 * (l + 1), ya = t.yw + l * 0.33, hw = 0.22 + l * 0.12;
          br += 'M' + pp([at(n, d, a - hw, ya), at(n, d, a + hw, ya), at(n, d, a + hw, ya + 0.26), at(n, d, a - hw, ya + 0.26)].map(P2)) + 'Z';
        }
      }
      let bm = '';
      for (let l = 0; l < 3; l++) { const d = t.w + 0.3 * (l + 1) + 0.01, ya = t.yw + l * 0.33 + 0.26; bm += 'M' + pp([at(n, d, -t.w - 0.2 - 0.3 * l, ya - 0.1), at(n, d, t.w + 0.2 + 0.3 * l, ya - 0.1), at(n, d, t.w + 0.2 + 0.3 * l, ya + 0.07), at(n, d, -t.w - 0.2 - 0.3 * l, ya + 0.07)].map(P2)) + 'Z'; }
      out.br += P(br, k === 'mx' ? '#8e3a2a' : '#5a241c') + P(bm, k === 'mx' ? '#a4472f' : '#62281e') + P(bm, '#f0c8a0', op(0.18) + ' transform="translate(0 -1)"');
      // 鼻隠し（軒先の厚み）と軒先の瓦
      out.fas += pg([...ev.map(P2), ...eav(t, n, FT).map(P2).reverse()], k === 'mx' ? '#4e4644' : '#2e2a2a') + SL(ln(eav(t, n, FT).map(P2)), k === 'mx' ? '#b4bcba' : '#6c7476', 1, op(0.6));
      // 高欄（下の屋根の上）
      if (t.i > 0) {
        const bd = t.w + 0.8, ya = t.y0, yt = t.y0 + 0.75;
        let rl = ln([P2(at(n, bd, -bd, yt)), P2(at(n, bd, bd, yt))]) + ln([P2(at(n, bd, -bd, ya + 0.3)), P2(at(n, bd, bd, ya + 0.3))]);
        for (let a = -bd; a <= bd + 0.01; a += bd / 4) rl += ln([P2(at(n, bd, a, ya)), P2(at(n, bd, a, yt))]);
        out.rail += SL(rl, c[0], 1.6) + pg([at(n, bd, -bd, ya), at(n, bd, bd, ya), at(n, bd, bd, ya + 0.15), at(n, bd, -bd, ya + 0.15)].map(P2), c[3]);
      }
    }
    // 屋根の上の面（奥から手前へ、見える面だけ）
    const order = ['pz', 'px', 'mz', 'mx'];
    for (const k of order) {
      const n = SD[k], near = k[0] === 'm', ev = eav(t, n, FT);
      const in0 = at(n, t.bw, t.bw, t.yr), in1 = at(n, t.bw, -t.bw, t.yr);
      if (!facing(cm, ev[0], ev[12], in0, [n[0], 1, n[2]])) continue;
      out.top += pg([...ev.map(P2), P2(in0), P2(in1)], near ? id(k === 'mx' ? 'rl' : 'rd') : '#2b3335');
      if (near) {
        let d = '';
        for (let a = -t.e + 0.25; a < t.e; a += 0.5) {
          const P0 = eaveP(t, n, a, FT), sg = Math.sign(a), s2 = (Math.abs(a) - t.bw) / (t.e - t.bw);
          const P1 = Math.abs(a) <= t.bw ? at(n, t.bw, a, t.yr) : mix(at(n, t.bw, sg * t.bw, t.yr), at(n, t.e, sg * t.e, t.ye + FT + UP), s2);
          d += ln([P2(P0), P2(P1)]);
        }
        out.top += L(d, k === 'mx' ? '#3e4a4c' : '#232a2c', 1.3, op(0.5));
      }
    }
    const hips = [[-1, -1], [-1, 1], [1, -1]].map(([a, b]) => ln([P2([a * t.e, t.ye + FT + UP, b * t.e]), P2([a * t.bw, t.yr, b * t.bw])])).join('');
    out.top += SL(hips, '#262d2f', 4) + SL(hips, '#a7b0ae', 1.1, op(0.5) + ' transform="translate(-1 -1.2)"');
    return out;
  };
  let tower = '';
  // 基壇（石）と階段
  const BW = 7.6, BH = 1.25;
  const box = (x0, x1, y0b, y1b, z0, z1, cl, cd, ct) => pg([[x0, y1b, z0], [x0, y1b, z1], [x1, y1b, z1], [x1, y1b, z0]].map(P2), ct) + pg([[x0, y0b, z0], [x0, y0b, z1], [x0, y1b, z1], [x0, y1b, z0]].map(P2), cl) + pg([[x0, y0b, z0], [x1, y0b, z0], [x1, y1b, z0], [x0, y1b, z0]].map(P2), cd);
  tower += box(-BW, BW, 0, BH, -BW, BW, '#cfc4ad', '#8f8574', '#d9cdb4');
  let jt = '';
  for (let a = -BW + 0.9; a < BW; a += 1.1) jt += ln([P2([-BW, 0.1, a]), P2([-BW, BH - 0.15, a])]) + ln([P2([a, 0.1, -BW]), P2([a, BH - 0.15, -BW])]);
  tower += L(jt + ln([P2([-BW, BH - 0.2, BW]), P2([-BW, BH - 0.2, -BW]), P2([BW, BH - 0.2, -BW])]), '#6a604e', 1.1, op(0.5));
  for (let st2 = 0; st2 < 4; st2++) {
    const h0 = BH * st2 / 4, h1 = BH * (st2 + 1) / 4, dx = 1.6 - st2 * 0.4;
    tower += box(-BW - dx, -BW, h0, h1, -1.7, 1.7, '#d6cbb4', '#968c7a', '#e2d7c0') + box(-1.7, 1.7, h0, h1, -BW - dx, -BW, '#d6cbb4', '#968c7a', '#c9bea8');
  }
  T.forEach(t => {
    const o = tierParts(t);
    tower += o.farS + o.wall + o.rail + o.nearS + o.br + o.fas + o.top;
  });
  // 相輪：露盤・伏鉢・請花・九輪・水煙・竜車・宝珠
  const tp = T[4], yA = tp.yr, k = p.k(0, yA, 0), c0 = P2([0, yA, 0]);
  const X = c0[0], Y = c0[1], m = v => q(v * k);
  let sr = `<g transform="translate(${q(X)} ${q(Y)})">`;
  sr += R(-m(0.7), -m(0.55), m(1.4), m(0.55), '#4a4a40') + R(-m(0.7), -m(0.55), m(0.5), m(0.55), '#7a7660') + R(-m(0.78), -m(0.62), m(1.56), m(0.12), '#5a5848');
  sr += P(`M${-m(0.55)} ${-m(0.6)}A${m(0.55)} ${m(0.5)} 0 0 1 ${m(0.55)} ${-m(0.6)}Z`, '#4a4a40') + P(`M${-m(0.55)} ${-m(0.6)}A${m(0.55)} ${m(0.5)} 0 0 1 ${m(0.05)} ${-m(1.1)}L${-m(0.05)} ${-m(0.6)}Z`, '#8a8468');
  sr += P(`M${-m(0.6)} ${-m(1.25)}Q${-m(0.3)} ${-m(1.0)} 0 ${-m(1.02)}Q${m(0.3)} ${-m(1.0)} ${m(0.6)} ${-m(1.25)}Q${m(0.3)} ${-m(1.15)} 0 ${-m(1.16)}Q${-m(0.3)} ${-m(1.15)} ${-m(0.6)} ${-m(1.25)}Z`, '#6e6a52');
  sr += R(-m(0.12), -m(7.6), m(0.24), m(6.5), '#55533f') + R(-m(0.12), -m(7.6), m(0.08), m(6.5), '#9a9270');
  for (let r = 0; r < 9; r++) { const yy = -m(1.6 + r * 0.46), rr = 0.62 - r * 0.012; sr += E(0, yy + m(0.05), m(rr), m(0.11), '#3e3c30') + E(0, yy, m(rr), m(0.1), '#7a7458') + P(`M${-m(rr)} ${yy}A${m(rr)} ${m(0.1)} 0 0 1 ${-m(rr * 0.1)} ${q(yy - m(0.1))}V${yy}Z`, '#b8a978', op(0.8)); }
  const sy = -m(5.9);
  sr += P(`M0 ${sy}C${-m(0.5)} ${q(sy - m(0.2))} ${-m(0.75)} ${q(sy - m(0.7))} ${-m(0.45)} ${q(sy - m(1.2))}C${-m(0.3)} ${q(sy - m(1.45))} ${-m(0.55)} ${q(sy - m(1.6))} ${-m(0.35)} ${q(sy - m(1.75))}C${-m(0.15)} ${q(sy - m(1.45))} ${-m(0.05)} ${q(sy - m(1.3))} 0 ${q(sy - m(1.5))}C${m(0.05)} ${q(sy - m(1.3))} ${m(0.15)} ${q(sy - m(1.45))} ${m(0.35)} ${q(sy - m(1.75))}C${m(0.55)} ${q(sy - m(1.6))} ${m(0.3)} ${q(sy - m(1.45))} ${m(0.45)} ${q(sy - m(1.2))}C${m(0.75)} ${q(sy - m(0.7))} ${m(0.5)} ${q(sy - m(0.2))} 0 ${sy}Z`, '#5e5a46') +
    P(`M0 ${q(sy - m(0.2))}C${-m(0.35)} ${q(sy - m(0.35))} ${-m(0.5)} ${q(sy - m(0.75))} ${-m(0.3)} ${q(sy - m(1.1))}C${-m(0.15)} ${q(sy - m(0.8))} ${-m(0.1)} ${q(sy - m(0.5))} 0 ${q(sy - m(0.2))}Z`, '#a99c70', op(0.8));
  sr += E(0, -m(7.65), m(0.22), m(0.07), '#7a7458') + P(`M0 ${-m(8.35)}C${m(0.08)} ${-m(8.15)} ${m(0.26)} ${-m(8.0)} ${m(0.2)} ${-m(7.8)}Q0 ${-m(7.65)} ${-m(0.2)} ${-m(7.8)}C${-m(0.26)} ${-m(8.0)} ${-m(0.08)} ${-m(8.15)} 0 ${-m(8.35)}Z`, '#8a8260') + C(-m(0.07), -m(7.92), m(0.07), '#d8c890', op(0.8));
  tower += sr + '</g>';
  // 背景：寺の森と築地塀、金堂の屋根
  const pb = cam3(800, 700, 1313, 1.6, 62, 0);
  let s = '';
  let tb = 'M-20 640'; for (let i = 0; i <= 34; i++) { const x = -20 + i * 50; tb += `Q${q(x + 12)} ${q(560 - 40 * rnd(i * 3 + 1) - (i > 20 && i < 30 ? 30 : 0))} ${q(x + 25)} ${q(580 - 20 * rnd(i))}T${q(x + 50)} ${q(590 - 20 * rnd(i + 7))}`; }
  s += P(tb + 'V660H-20Z', '#5a5250', op(0.85)) + rep(12, i => blob(40 + i * 140, 585 + 10 * rnd(i), 70, 16, 16, 7, 12, i * 5 + 1, '#7e6e68', op(0.6)));
  // 金堂（右奥）：入母屋の大屋根を正面から
  s += `<g opacity="0.92">` + R(1170, 600, 330, 52, '#6e4a3c') + rep(7, i => R(1182 + i * 51, 604, 10, 48, '#8a3e2e')) + P('M1110 606Q1150 590 1180 562L1220 532H1450L1490 562Q1520 590 1560 606Q1500 600 1335 600Q1170 600 1110 606Z', '#3e4446') + P('M1240 532L1300 500H1370L1430 532Z', '#464e50') + P('M1310 500L1335 486L1360 500Z', '#b9a98e') + L('M1110 606Q1170 600 1335 600Q1500 600 1560 606', '#2a2e30', 3) + '</g>';
  // 築地塀
  s += R(-20, 650, 1640, 34, '#d6c7a8') + R(-20, 650, 1640, 34, id('tz')) + R(-20, 642, 1640, 10, '#4a4e50') + R(-20, 640, 1640, 3, '#7c8486') + R(-20, 652, 1640, 6, '#000', op(0.18)) + R(-20, 682, 1640, 4, '#6e6252', op(0.5));
  // 境内の砂利
  s += R(-20, 684, 1640, 230, id('gv')) + L(rep(16, i => `M-20 ${q(700 + i * 12 + i * i * 0.8)}H1620`), '#a89c88', 1, op(0.35));
  // 塔の影（右下へ）
  s += pg([P2([-BW, 0, BW]), P2([-BW, 0, -BW]), P2([BW, 0, -BW]), [1180, 742], [1330, 752], [1240, 770]], '#2a2028', op(0.16));
  s += `<g id="${u}tw">` + tower + '</g>';
  // 手前：松、石灯籠、人影
  s += jpine2(220, 870, 470, { seed: 9, pads: [[0.42, 0.5, 0.3], [0.7, 0.66, 0.26], [0.2, 0.78, 0.28], [0.52, 0.86, 0.2], [0.05, 0.95, 0.2]] }) +
    fig(640, 772, 40, '#3a3236', 0) + fig(662, 776, 38, '#4a3a34', 3) + fig(985, 770, 36, '#2e3238', 1) + bush3(1480, 830, 140, 50, 61, ['#2e3e30', '#4a6044', '#7e9466']) + bush3(1290, 838, 90, 30, 66, ['#2e3e30', '#4a6044', '#7e9466']);
  s += birds([[560, 190, 0.8], [588, 176, 0.7], [610, 196, 0.6]], '#3a2e38');
  return s;
}
HD['pagoda'] = {
  name: '五重塔',
  o: {
    time: 'evening', ground: 'dirt', far: 'hills', hz: 640, seed: 8, sunAt: [300, 430],
    defs: u => lgb(`${u}rl`, 0, 0, 0, 1, [[0, '#5e686a'], [1, '#8d9494']]) + lgb(`${u}rd`, 0, 0, 0, 1, [[0, '#333b3d'], [1, '#454e50']]) +
      lgb(`${u}ush`, 0, 0, 0, 1, [[0, '#1e1414', 0], [0.55, '#1e1414', 0.08], [1, '#1e1414', 0.4]]) +
      lgu(`${u}tz`, 0, 650, 1600, 650, [[0, '#fff2d8', 0.2], [1, '#3a2a2a', 0.2]]) +
      lgu(`${u}gv`, 0, 684, 0, 900, [[0, '#c7b9a0'], [0.5, '#bcae95'], [1, '#a29580']]),
  },
  draw: pagodaScene,
};

/* ---------- 鳥居と社（610〜1943）朝。白木の神明鳥居、杉木立の奥に神明造の社（茅葺き・千木・鰹木・棟持柱） ---------- */
function toriiScene(u) {
  const F = 1500, pm = cam3(660, 635, F, 1.6, 16, 0, -1.5), id = s => url(u + s);
  const P2 = v => pm(...v);
  // 社は少し回して置く（左の妻が日なた、正面は右前を向く）
  const SX = 1.0, SZ = 28, th = 0.52, cth = Math.cos(th), sth = Math.sin(th);
  const W3 = (x, y, z) => [SX + x * cth - z * sth, y, SZ + x * sth + z * cth];
  const ps = (x, y, z) => pm(...W3(x, y, z));
  const sq = (a, f, x = '') => pg(a.map(v => ps(...v)), f, x);
  let s = '';
  /* 奥の杉林（社のうしろ） */
  let fb = 'M-20 640'; for (let i = 0; i <= 40; i++) { const x = -20 + i * 41; fb += `L${q(x + 20)} ${q(300 + 70 * rnd(i * 5))}L${q(x + 41)} ${q(380 + 70 * rnd(i * 7 + 3))}`; }
  s += P(fb + 'V700H-20Z', '#7d8c84', op(0.8));
  s += rep(30, i => { const x = -10 + i * 56 + 30 * rnd(i), h = 260 + 120 * rnd(i + 4); return sugi(x, 600, h, ['#55675c', '#6d7f72'], 0.11); });
  s += L(rep(30, i => { const x = 10 + i * 56 + 25 * rnd(i + 2); return `M${q(x)} 660V${q(460 + 60 * rnd(i))}`; }), '#6e665a', 5, op(0.5));
  s += rep(20, i => { const x = 30 + i * 82 + 40 * rnd(i + 11), h = 330 + 150 * rnd(i + 14); return sugi(x, 560, h, ['#2c3d32', '#43594a'], 0.12); });
  s += L(rep(20, i => { const x = 30 + i * 82 + 40 * rnd(i + 11); return `M${q(x)} 680V${q(500 - 40 * rnd(i))}`; }), '#4a3e34', 9, op(0.85)) + L(rep(20, i => { const x = 27 + i * 82 + 40 * rnd(i + 11); return `M${q(x)} 680V${q(505 - 40 * rnd(i))}`; }), '#a8987c', 2.5, op(0.45));
  // 朝の光の筋
  s += P('M120 0L360 0L980 700L760 700Z', id('ray'), op(0.5)) + P('M420 0L520 0L1150 700L1050 700Z', id('ray'), op(0.35));
  // 地面：苔と土
  s += R(-20, 630, 1640, 290, id('gd')) + P('M-20 700Q300 680 560 720T1000 760L1100 900H-20Z', '#e8d9a0', op(0.12)) + P('M900 650Q1200 640 1620 670V720Q1300 700 1000 690Z', '#e8d9a0', op(0.1)) +
    L(rep(90, i => { const x = rnd(i * 3) * 1600, y = 650 + rnd(i * 5 + 1) * 240; return `M${q(x)} ${q(y)}l${q(-2 + 4 * rnd(i))} ${q(-5 - 8 * (y - 640) / 260)}`; }), '#3e4a30', 1.6, op(0.5));
  /* 参道（砂利）：手前から鳥居をくぐり、社の正面へ少し右に曲がる */
  const pth = [[0, -14], [0, 9], [0.8, 16], [2.4, 22], [4.0, 25.2]];
  const lef = pth.map(([x, z]) => P2([x - 1.9, 0, z])), rig = pth.map(([x, z]) => P2([x + 1.9, 0, z])).reverse();
  s += pg([...lef, ...rig], id('pv')) + SL(ln(lef) + ln(rig.slice().reverse()), '#8f8674', 3, op(0.6)) +
    L(rep(9, i => { const z = -2 + i * i * 0.45, a = P2([-1.9, 0, z]), b = P2([1.9, 0, z]); return `M${q(a[0])} ${q(a[1])}L${q(b[0])} ${q(b[1])}`; }), '#a89e8a', 1, op(0.3)) +
    spots(Array.from({ length: 70 }, (_, i) => { const z = -6 + 26 * rnd(i * 7) ** 1.6, x = -1.7 + 3.4 * rnd(i * 11 + 2), a = P2([x + (z > 9 ? (z - 9) * 0.2 : 0), 0, z]); return [a[0], a[1], 0.8 + 8 / (z + 16)]; }), '#7e7666', op(0.5));
  /* 社 */
  const BX = 4.2, BZ = 2.6, FL = 1.8, WT = 4.5, PI2 = 0.9, OVZ = 1.35, OVX = 1.0, TH = 0.7;
  const yR = WT + BZ * PI2; // 屋根裏の棟
  const ye = WT - OVZ * PI2; // 軒先（下面）
  // 棟持柱（妻の外）
  let sh = '';
  [-1, 1].forEach(sg => { const x = sg * (BX + 1.25); sh += sq([[x - 0.2, 0, -0.2], [x + 0.2, 0, -0.2], [x + 0.2, yR + 0.2, -0.2], [x - 0.2, yR + 0.2, -0.2]], sg < 0 ? '#b49c78' : '#6e5a44'); });
  // 千木（破風板が棟を越えて交差）：左右の妻に
  const chigi = (x, lit) => {
    const L1 = [[x, ye + 0.2, -BZ - OVZ - 0.2], [x, yR + TH + 2.0, 1.9]], L2 = [[x, ye + 0.2, BZ + OVZ + 0.2], [x, yR + TH + 2.0, -1.9]];
    const band = ([a, b], w) => { const nrm = [0, (b[2] - a[2]), -(b[1] - a[1])], ll = Math.hypot(nrm[1], nrm[2]); const o = nrm.map(v => v / ll * w); return [a, b, b.map((v, i) => v + o[i]), a.map((v, i) => v + o[i])]; };
    return sq(band(L2, 0.32), lit ? '#9a8262' : '#5a4838') + sq(band(L1, -0.32), lit ? '#d2bd94' : '#7a6448') + sq(band(L1, -0.32).slice(1, 3).concat([[x, yR + TH + 1.3, 1.25], [x, yR + TH + 1.3, 1.0]]), '#000', op(0));
  };
  sh += chigi(BX + OVX - 0.1, false);
  // 縁の下（暗がり）と束
  sh += sq([[-BX - 0.8, 0, -BZ - 0.8], [BX + 0.8, 0, -BZ - 0.8], [BX + 0.8, FL, -BZ - 0.8], [-BX - 0.8, FL, -BZ - 0.8]], '#2e2a24') + sq([[-BX - 0.8, 0, -BZ - 0.8], [-BX - 0.8, 0, BZ + 0.8], [-BX - 0.8, FL, BZ + 0.8], [-BX - 0.8, FL, -BZ - 0.8]], '#3a342c');
  [-BX, -BX / 3, BX / 3, BX].forEach(x => { sh += sq([[x - 0.2, 0, -BZ - 0.8], [x + 0.2, 0, -BZ - 0.8], [x + 0.2, FL, -BZ - 0.8], [x - 0.2, FL, -BZ - 0.8]], '#8a7458'); });
  [-BZ, 0, BZ].forEach(z => { sh += sq([[-BX - 0.8, 0, z - 0.2], [-BX - 0.8, 0, z + 0.2], [-BX - 0.8, FL, z + 0.2], [-BX - 0.8, FL, z - 0.2]], '#b49c78'); });
  // 妻側の壁（左、日なた）と正面の壁
  sh += sq([[-BX, FL, BZ], [-BX, FL, -BZ], [-BX, WT, -BZ], [-BX, yR, 0], [-BX, WT, BZ]], id('wl')) +
    sq([[-BX, FL, -BZ], [BX, FL, -BZ], [BX, WT, -BZ], [-BX, WT, -BZ]], id('wd'));
  let seam = ''; for (let y = FL + 0.36; y < WT; y += 0.36) seam += ln([ps(-BX, y, -BZ), ps(BX, y, -BZ)]) + ln([ps(-BX, y, BZ), ps(-BX, y, -BZ)]);
  for (let y = WT + 0.36; y < yR; y += 0.36) { const zz = BZ * (1 - (y - WT) / (yR - WT)); seam += ln([ps(-BX, y, zz), ps(-BX, y, -zz)]); }
  sh += L(seam, '#4a3c2e', 1, op(0.35));
  // 柱と扉
  [-BX, -BX / 3, BX / 3, BX].forEach(x => { sh += sq([[x - 0.22, FL, -BZ - 0.05], [x + 0.22, FL, -BZ - 0.05], [x + 0.22, WT, -BZ - 0.05], [x - 0.22, WT, -BZ - 0.05]], '#9a8262') + sq([[x - 0.22, FL, -BZ - 0.05], [x - 0.06, FL, -BZ - 0.05], [x - 0.06, WT, -BZ - 0.05], [x - 0.22, WT, -BZ - 0.05]], '#c4ad88', op(0.6)); });
  [0, BZ].forEach(z => { sh += sq([[-BX - 0.05, FL, z - 0.22], [-BX - 0.05, FL, z + 0.22], [-BX - 0.05, yR - (z ? 2.4 : 0), z + 0.22], [-BX - 0.05, yR - (z ? 2.4 : 0), z - 0.22]], '#d6c39c'); });
  sh += sq([[-1.0, FL + 0.25, -BZ - 0.06], [1.0, FL + 0.25, -BZ - 0.06], [1.0, WT - 0.35, -BZ - 0.06], [-1.0, WT - 0.35, -BZ - 0.06]], '#7a6448') + SL(ln([ps(0, FL + 0.25, -BZ - 0.07), ps(0, WT - 0.35, -BZ - 0.07)]), '#4a3a2a', 1.4) +
    spots([0.3, 0.7].flatMap(v => [-0.55, 0.55].map(x => { const a = ps(x, FL + 0.25 + (WT - FL - 0.6) * v, -BZ - 0.07); return [a[0], a[1], 1.4]; })), '#c9a24a');
  // 軒下の影
  sh += sq([[-BX, WT - 1.1, -BZ - 0.05], [BX, WT - 1.1, -BZ - 0.05], [BX, WT, -BZ - 0.05], [-BX, WT, -BZ - 0.05]], id('ush'));
  // 縁（床）と高欄
  const VX = BX + 0.85, VZ = BZ + 0.85;
  sh += sq([[-VX, FL - 0.2, -VZ], [VX, FL - 0.2, -VZ], [VX, FL, -VZ], [-VX, FL, -VZ]], '#a89070') + sq([[-VX, FL - 0.2, -VZ], [-VX, FL - 0.2, VZ], [-VX, FL, VZ], [-VX, FL, -VZ]], '#cdb892');
  let rl = '';
  const rail = (a, b) => { rl += ln([ps(...a.map((v, i) => i === 1 ? FL + 0.78 : v)), ps(...b.map((v, i) => i === 1 ? FL + 0.78 : v))]) + ln([ps(...a.map((v, i) => i === 1 ? FL + 0.4 : v)), ps(...b.map((v, i) => i === 1 ? FL + 0.4 : v))]); for (let k = 0; k <= 4; k++) { const m2 = mix(a, b, k / 4); rl += ln([ps(m2[0], FL, m2[2]), ps(m2[0], FL + 0.85, m2[2])]); } };
  rail([-VX, 0, VZ], [-VX, 0, -VZ]); rail([-VX, 0, -VZ], [-0.95, 0, -VZ]); rail([0.95, 0, -VZ], [VX, 0, -VZ]);
  sh += SL(rl, '#5a4838', 2.2) + SL(rl, '#d6c39c', 0.9, op(0.6) + ' transform="translate(-0.8 -0.8)"');
  // 階段
  for (let k = 0; k < 7; k++) { const y1 = FL - k * FL / 7, z1 = -VZ - k * 0.3; sh += sq([[-0.9, y1 - FL / 7, z1 - 0.3], [0.9, y1 - FL / 7, z1 - 0.3], [0.9, y1, z1 - 0.3], [-0.9, y1, z1 - 0.3]], k % 2 ? '#8a7458' : '#94805f') + sq([[-0.9, y1, z1], [0.9, y1, z1], [0.9, y1, z1 - 0.3], [-0.9, y1, z1 - 0.3]], '#c4ad88'); }
  sh += sq([[-0.95, 0, -VZ - 2.1], [-0.95, 0, -VZ], [-0.95, FL, -VZ], [-0.95, 0.2, -VZ - 2.1]], '#b49c78');
  // 屋根（茅葺き）：正面の面・妻の切り口・棟
  const roofTop = (x, z) => [x, WT + TH + (BZ - Math.abs(z)) * PI2, z];
  const eF = [[-BX - OVX, ye, -BZ - OVZ], [BX + OVX, ye, -BZ - OVZ]];
  sh += sq([[-BX - OVX, ye + TH, -BZ - OVZ], [BX + OVX, ye + TH, -BZ - OVZ], [BX + OVX, yR + TH, 0], [-BX - OVX, yR + TH, 0]], id('th'));
  let tt = ''; for (let k = 0; k < 60; k++) { const x = -BX - OVX + (2 * (BX + OVX)) * (k + 0.5 * rnd(k)) / 60; tt += ln([ps(x, ye + TH + 0.1, -BZ - OVZ + 0.1), ps(x + 0.1, yR + TH - 0.2, -0.2)]); }
  sh += L(tt, '#5e5038', 1, op(0.3)) + L(tt, '#d6c49a', 0.8, op(0.25) + ' transform="translate(1.6 0)"');
  // 軒の切り口（厚い茅の断面）
  sh += sq([eF[0], eF[1], [eF[1][0], ye + TH, eF[1][2]], [eF[0][0], ye + TH, eF[0][2]]], '#b9a578') + L(rep(30, k => { const x = -BX - OVX + 2 * (BX + OVX) * k / 30; return ln([ps(x, ye + 0.05, -BZ - OVZ), ps(x, ye + TH - 0.05, -BZ - OVZ)]); }), '#8a7650', 1, op(0.5));
  // 左の妻：茅の切り口（傾き）と破風板
  const gl = z => [-BX - OVX, WT + (BZ - Math.abs(z)) * PI2, z];
  sh += sq([[-BX - OVX, ye, -BZ - OVZ], [-BX - OVX, yR, 0], [-BX - OVX, ye, BZ + OVZ], [-BX - OVX, ye + TH, BZ + OVZ], [-BX - OVX, yR + TH, 0], [-BX - OVX, ye + TH, -BZ - OVZ]], '#c7b386');
  sh += sq([[-BX - OVX, ye, -BZ - OVZ], [-BX - OVX, yR, 0], [-BX - OVX, ye, BZ + OVZ], [-BX - OVX, ye - 0.05, BZ + OVZ], [-BX - OVX, yR - 0.35, 0], [-BX - OVX, ye - 0.35, -BZ - OVZ]], '#000', op(0.25));
  // 棟（甍覆）と鰹木
  sh += sq([[-BX - 0.6, yR + TH - 0.1, -0.45], [BX + 0.6, yR + TH - 0.1, -0.45], [BX + 0.6, yR + TH + 0.5, -0.45], [-BX - 0.6, yR + TH + 0.5, -0.45]], '#6e5a44') + sq([[-BX - 0.6, yR + TH + 0.5, -0.45], [BX + 0.6, yR + TH + 0.5, -0.45], [BX + 0.6, yR + TH + 0.5, 0.45], [-BX - 0.6, yR + TH + 0.5, 0.45]], '#9a8262') +
    sq([[-BX - 0.6, yR + TH - 0.1, -0.45], [-BX - 0.6, yR + TH - 0.1, 0.45], [-BX - 0.6, yR + TH + 0.5, 0.45], [-BX - 0.6, yR + TH + 0.5, -0.45]], '#c4ad88');
  for (let k = 0; k < 6; k++) {
    const x = -BX + 0.4 + k * (2 * BX - 0.8) / 5, yk = yR + TH + 0.72, a = ps(x, yk, -1.0), b = ps(x, yk, 1.0), r = 0.24 * pm.k(...W3(x, yk, -1));
    sh += SL(`M${q(a[0])} ${q(a[1])}L${q(b[0])} ${q(b[1])}`, '#8a7458', q(2 * r)) + SL(`M${q(a[0])} ${q(a[1] - r * 0.5)}L${q(b[0])} ${q(b[1] - r * 0.5)}`, '#c9b28c', q(r * 0.7)) + C(a[0], a[1], r, '#c9a24a') + C(a[0] - r * 0.25, a[1] - r * 0.25, r * 0.45, '#f0d68a', op(0.8));
  }
  sh += chigi(-BX - OVX + 0.1, true);
  // 地面の影
  sh = sq([[-VX, 0.02, -VZ], [VX + 4, 0.02, -VZ + 1], [VX + 6, 0.02, VZ + 2], [-VX, 0.02, VZ]], '#1e2420', op(0.3)) + sh;
  s += sh;
  /* 玉垣（低い木の柵）：社の前と左 */
  let fe = '', fp = '';
  const fence = (a, b, n) => { fe += ln([ps(a[0], 0.9, a[1]), ps(b[0], 0.9, b[1])]) + ln([ps(a[0], 0.45, a[1]), ps(b[0], 0.45, b[1])]); for (let k = 0; k <= n; k++) { const m2 = mix(a, b, k / n); fp += ln([ps(m2[0], 0, m2[1]), ps(m2[0], 1.15, m2[1])]); } };
  fence([-7.5, 5], [-7.5, -6.5], 10); fence([-7.5, -6.5], [-1.6, -6.5], 5); fence([1.6, -6.5], [7.5, -6.5], 5);
  s += SL(fp, '#6e5a44', 5) + SL(fp, '#c9b28c', 1.6, op(0.6) + ' transform="translate(-1.2 0)"') + SL(fe, '#7a6448', 3);
  /* 鳥居（白木の神明鳥居：丸柱・丸い笠木・貫は柱の外へ出ない） */
  const TX = 3.0, PR = 0.28, KY = 6.6, KR = 0.36, KX = 4.2, NY = 4.95;
  let to = '';
  // 影（左上からの光で右手前へ）
  const sh2 = (x, y, z) => P2([x + 0.8 * y, 0, z - 0.72 * y]);
  [-TX, TX].forEach(x => { to += pg([sh2(x - PR, 0, 0.1), sh2(x + PR, 0, -0.1), sh2(x + PR, KY, -0.1), sh2(x - PR, KY, 0.1)], '#14201a', op(0.32)); });
  to += pg([sh2(-KX, KY + 0.3, 0.3), sh2(KX, KY + 0.3, 0.3), sh2(KX, KY + 0.3, -0.35), sh2(-KX, KY + 0.3, -0.35)], '#14201a', op(0.3)) + pg([sh2(-TX, NY, 0.15), sh2(TX, NY, 0.15), sh2(TX, NY + 0.5, -0.15), sh2(-TX, NY + 0.5, -0.15)], '#14201a', op(0.28));
  [-TX, TX].forEach(x => { const a = P2([x, 0, 0]); to += E(a[0] + 6, a[1] + 2, 30, 5, '#14201a', op(0.4)); });
  [-TX, TX].forEach(x => {
    const a = P2([x - PR, 0, 0]), b = P2([x + PR, 0, 0]), c = P2([x + PR, KY, 0]), d = P2([x - PR, KY, 0]);
    to += pg([a, b, c, d], id('pil')) + pg([a, b, [b[0], b[1] + 6], [a[0], a[1] + 4]], '#2a2a26', op(0.4));
    let gr = ''; for (let k = 0; k < 7; k++) { const yy = 0.5 + k * 0.9; gr += ln([P2([x - PR * 0.3, yy, 0]), P2([x - PR * 0.3, yy + 0.5, 0])]); }
    to += L(gr, '#8a7458', 1, op(0.35));
  });
  // 貫（柱のあいだだけ）
  to += pg([P2([-TX + PR, NY, 0]), P2([TX - PR, NY, 0]), P2([TX - PR, NY + 0.5, 0]), P2([-TX + PR, NY + 0.5, 0])], id('nk')) + [-1, 1].map(sg => pg([P2([sg * (TX - PR) - sg * 0.35, NY + 0.08, 0]), P2([sg * (TX - PR) - sg * 0.12, NY + 0.08, 0]), P2([sg * (TX - PR) - sg * 0.12, NY + 0.42, 0]), P2([sg * (TX - PR) - sg * 0.35, NY + 0.42, 0])], '#8a7458')).join('') + pg([P2([-TX + PR, NY, 0]), P2([TX - PR, NY, 0]), P2([TX - PR, NY + 0.08, 0]), P2([-TX + PR, NY + 0.08, 0])], '#5a4838', op(0.6));
  // 笠木（丸太、両端は切り落とし）
  const k0 = P2([-KX, KY, 0]), k1 = P2([KX, KY + 2 * KR, 0]);
  to += R(k0[0], k1[1], k1[0] - k0[0], k0[1] - k1[1], id('ks')) + E(k0[0], (k0[1] + k1[1]) / 2, 3, (k0[1] - k1[1]) / 2, '#9a8262') + E(k1[0], (k0[1] + k1[1]) / 2, 3, (k0[1] - k1[1]) / 2, '#6e5a44');
  to += R(k0[0] + 20, k0[1], k1[0] - k0[0] - 40, 8, '#1e1a14', op(0.25));
  s += to;
  // 手前の大杉（左右の端）と下草
  const trunk = (x, w, c1, c2) => P(`M${x - w / 2} 920L${x - w * 0.42} -20H${x + w * 0.42}L${x + w / 2} 920Z`, c1) + P(`M${x - w / 2} 920L${x - w * 0.42} -20H${x - w * 0.1}L${x - w * 0.12} 920Z`, c2, op(0.5)) +
    L(rep(8, i => `M${q(x - w * 0.4 + i * w * 0.11)} -20L${q(x - w * 0.45 + i * w * 0.125)} 920`), '#2e241c', 1.5, op(0.35));
  s += trunk(60, 120, '#5a4636', '#8a705a') + trunk(1560, 140, '#4a3a2e', '#7a6250') + E(1420, 860, 170, 16, '#1e2420', op(0.3));
  s += bush3(200, 760, 150, 46, 71, ['#2c3e2e', '#45603f', '#7e9a62']) + bush3(1400, 740, 150, 46, 77, ['#2c3e2e', '#45603f', '#7e9a62']) + bush3(1180, 660, 110, 30, 83, ['#34463a', '#4e6648', '#86a06c']) + bush3(330, 660, 120, 30, 89, ['#34463a', '#4e6648', '#86a06c']);
  s += fig(785, 705, 44, '#3a3632', 0) + fig(812, 708, 40, '#5a4c40', 3);
  return s;
}
HD['torii'] = {
  name: '鳥居と社',
  o: {
    time: 'morning', ground: 'grass', far: 'forest', hz: 640, seed: 30, sunAt: [250, 360], clouds: false,
    defs: u => lgb(`${u}pil`, 0, 0, 1, 0, [[0, '#a48a66'], [0.25, '#d6c29c'], [0.5, '#bfa680'], [1, '#6e5a44']]) +
      lgb(`${u}ks`, 0, 0, 0, 1, [[0, '#a48a66'], [0.3, '#d9c6a0'], [0.65, '#b39a76'], [1, '#5e4c3a']]) + lgb(`${u}nk`, 0, 0, 0, 1, [[0, '#c9b28c'], [1, '#8f7a5c']]) +
      lgb(`${u}wl`, 0, 0, 0, 1, [[0, '#c7b08a'], [1, '#b19a76']]) + lgb(`${u}wd`, 0, 0, 0, 1, [[0, '#6e5a46'], [1, '#86715a']]) +
      lgb(`${u}ush`, 0, 0, 0, 1, [[0, '#1e1a14', 0], [1, '#1e1a14', 0.45]]) +
      lgb(`${u}th`, 0, 0, 0, 1, [[0, '#7a6a4c'], [0.5, '#988560'], [1, '#a8946c']]) +
      lgu(`${u}ray`, 0, 0, 900, 700, [[0, '#fff2d6', 0.4], [1, '#fff2d6', 0]]) +
      lgu(`${u}gd`, 0, 630, 0, 900, [[0, '#6a7450'], [0.35, '#76804e'], [1, '#4a5636']]) +
      lgu(`${u}pv`, 0, 640, 0, 900, [[0, '#a79f8c'], [1, '#bdb29b']]),
  },
  draw: toriiScene,
};

/* ---------- 鉄塔（1935〜2003）昼。四本脚の鉄骨の塔（すそが反って広がる）、展望の床と頂部の空中線柱。特定の塔ではない ---------- */
function ironTowerScene(u) {
  const p = cam3(800, 691, 1200, 1.6, 225, 0.62), id = s => url(u + s), P2 = v => p(...v);
  const HS = 100, B0 = 16, B1 = 1.3;
  const hw = y => B1 + (B0 - B1) * (1 - y / HS) ** 1.7;
  const LV = [0, 8, 16, 23.5, 30.5, 37, 43, 48.5, 54, 59, 64, 68.5, 73, 77, 81, 85, 89, 92.5, 96, 100];
  const corner = (sx, sz, y) => [sx * hw(y), y, sz * hw(y)];
  let s = '';
  // 遠景の林と畑
  s += rep(16, i => bush3(40 + i * 100 + 30 * rnd(i), 690 + 6 * rnd(i + 2), 60 + 30 * rnd(i + 4), 18, i * 9 + 2, ['#6f8670', '#859a7e', '#a9b894'], 0.6));
  s += R(-20, 694, 1640, 220, id('fd')) + L(rep(14, i => `M-20 ${q(706 + i * 13 + i * i * 0.9)}Q800 ${q(700 + i * 13 + i * i * 0.9)} 1620 ${q(710 + i * 13 + i * i * 0.9)}`), '#7e9460', 1.4, op(0.35));
  // 塔の影（右下へ）
  s += pg([P2([-B0, 0, B0]), P2([B0, 0, -B0]), P2([B0 + 70, 0, -B0 - 70]), P2([B0 + 64, 0, -B0 - 58])], '#26301e', op(0.18));
  // 面ごとの部材（斜材・水平材）
  const face = (A, B) => {
    let d = '';
    for (let i = 0; i < LV.length - 1; i++) {
      const y0 = LV[i], y1 = LV[i + 1];
      const a0 = P2(A(y0)), b0 = P2(B(y0)), a1 = P2(A(y1)), b1 = P2(B(y1));
      d += ln([a0, b1]) + ln([b0, a1]) + ln([a1, b1]);
      if (y1 - y0 > 6) { const am = P2(A((y0 + y1) / 2)), bm = P2(B((y0 + y1) / 2)), mm = mix(mix(a0, b1, 0.5), mix(b0, a1, 0.5), 0.5); d += ln([am, mm]) + ln([bm, mm]); }
    }
    return d;
  };
  const fMX = face(y => corner(-1, 1, y), y => corner(-1, -1, y)), fMZ = face(y => corner(-1, -1, y), y => corner(1, -1, y));
  const fPX = face(y => corner(1, -1, y), y => corner(1, 1, y)), fPZ = face(y => corner(1, 1, y), y => corner(-1, 1, y));
  // 脚（下が太い）
  const leg = (sx, sz, c, cl) => {
    const pts = LV.map(y => P2(corner(sx, sz, y))), w = y => (1.0 - 0.6 * y / HS) * p.k(0, y, 0) * 0.55;
    const Lp = pts.map((pt, i) => [pt[0] - w(LV[i]), pt[1]]), Rp = pts.map((pt, i) => [pt[0] + w(LV[i]), pt[1]]).reverse();
    return pg([...Lp, ...Rp], c) + pg([...Lp, ...pts.map(pt => [pt[0] - 0.3, pt[1]]).reverse()], cl, op(0.9));
  };
  // 床（展望台）と手すり
  const deck = (y, ex, th, lit) => {
    const w = hw(y) + ex, c4 = [[-w, -w], [-w, w], [w, w], [w, -w]];
    const top = c4.map(([x, z]) => P2([x, y, z])), bot = c4.map(([x, z]) => P2([x, y - th, z]));
    let r = pg([bot[0], bot[1], top[1], top[0]], '#8e979e') + pg([bot[0], bot[3], top[3], top[0]], '#4a5058') + pg(bot, '#3a3f45', op(0.5));
    let rl = ln([P2([-w, y + 1.1, w]), P2([-w, y + 1.1, -w]), P2([w, y + 1.1, -w])]) + ln([P2([-w, y + 0.55, w]), P2([-w, y + 0.55, -w]), P2([w, y + 0.55, -w])]);
    for (let k = 0; k <= 8; k++) { const t = -w + 2 * w * k / 8; rl += ln([P2([-w, y, t]), P2([-w, y + 1.1, t])]) + ln([P2([t, y, -w]), P2([t, y + 1.1, -w])]); }
    r += L(rl, '#3a3f45', 1.2);
    return r;
  };
  const back = L(fPX + fPZ, '#5f666e', 1.3, op(0.7));
  let tw = back + leg(1, 1, '#555b63', '#6f767e') + leg(1, -1, '#4a5058', '#5f666e') + leg(-1, 1, '#6c737b', '#a3abb2');
  // 中の水平の補強（床面の対角）
  let hz2 = ''; [16, 37, 59, 81].forEach(y => { hz2 += ln([P2(corner(-1, -1, y)), P2(corner(1, 1, y))]) + ln([P2(corner(-1, 1, y)), P2(corner(1, -1, y))]); });
  tw += L(hz2, '#5f666e', 1.1, op(0.6));
  tw += deck(54, 1.8, 1.3) + L(fMZ, '#3f454c', 2.2) + L(fMX, '#7d858d', 2.4) + L(fMX, '#c3cad0', 0.9, op(0.7) + ' transform="translate(-1 -0.5)"');
  tw += leg(-1, -1, '#5a6068', '#b4bcc3') + deck(85, 1.2, 1.0);
  // 頂部：空中線の柱と横木、航空灯
  const t0 = P2([0, HS, 0]), t1 = P2([0, HS + 22, 0]), kk = p.k(0, HS, 0);
  tw += pg([[t0[0] - kk * 0.9, t0[1]], [t0[0] + kk * 0.9, t0[1]], [t1[0] + kk * 0.25, t1[1]], [t1[0] - kk * 0.25, t1[1]]], '#4a5058') + pg([[t0[0] - kk * 0.9, t0[1]], [t0[0] - kk * 0.2, t0[1]], [t1[0], t1[1]], [t1[0] - kk * 0.25, t1[1]]], '#a3abb2', op(0.8)) +
    L([0.3, 0.55, 0.78].map(f => { const pt = mix(t0, t1, f); return `M${q(pt[0] - kk * 2.2 * (1 - f))} ${q(pt[1])}H${q(pt[0] + kk * 2.2 * (1 - f))}`; }).join(''), '#4a5058', 2.2) + C(t1[0], t1[1] - 2, 3.2, '#b84a3a') + C(t1[0] - 1, t1[1] - 3, 1.2, '#f0a090');
  // 基礎（コンクリート）
  [[-1, -1], [-1, 1], [1, -1]].forEach(([a, b]) => { const c = corner(a, b, 0), x = c[0], z = c[2]; tw = pg([P2([x - 1.6, 0, z - 1.6]), P2([x - 1.6, 0, z + 1.6]), P2([x - 1.6, 1.2, z + 1.6]), P2([x - 1.6, 1.2, z - 1.6])], '#c9c4b8') + pg([P2([x - 1.6, 0, z - 1.6]), P2([x + 1.6, 0, z - 1.6]), P2([x + 1.6, 1.2, z - 1.6]), P2([x - 1.6, 1.2, z - 1.6])], '#8f8a80') + tw; });
  s += `<g>${tw}</g>`;
  // 足もと：小さなれんがの局舎と柵
  const hb = (x0, x1, z0, z1, h) => pg([P2([x0, 0, z0]), P2([x0, 0, z1]), P2([x0, h, z1]), P2([x0, h, z0])], id('bkl')) + pg([P2([x0, 0, z0]), P2([x1, 0, z0]), P2([x1, h, z0]), P2([x0, h, z0])], id('bkd')) +
    pg([P2([x0 - 0.3, h, z0 - 0.3]), P2([x0 - 0.3, h, z1 + 0.3]), P2([x1 + 0.3, h, z1 + 0.3]), P2([x1 + 0.3, h, z0 - 0.3])], '#d6d0c4') + pg([P2([x0 - 0.3, h - 0.5, z0 - 0.3]), P2([x0 - 0.3, h - 0.5, z1 + 0.3]), P2([x0 - 0.3, h, z1 + 0.3]), P2([x0 - 0.3, h, z0 - 0.3])], '#ece6da') + pg([P2([x0 - 0.3, h - 0.5, z0 - 0.3]), P2([x1 + 0.3, h - 0.5, z0 - 0.3]), P2([x1 + 0.3, h, z0 - 0.3]), P2([x0 - 0.3, h, z0 - 0.3])], '#b4ae a2'.replace(' ', '')) +
    pg([P2([x0, 0, -1.2 + (z0 + z1) / 2]), P2([x0, 0, 1.2 + (z0 + z1) / 2]), P2([x0, 2.4, 1.2 + (z0 + z1) / 2]), P2([x0, 2.4, -1.2 + (z0 + z1) / 2])], '#4a3a30') +
    [0.25, 0.75].map(f => { const x = x0 + (x1 - x0) * f; return pg([P2([x - 0.8, 1.3, z0]), P2([x + 0.8, 1.3, z0]), P2([x + 0.8, 2.8, z0]), P2([x - 0.8, 2.8, z0])], '#3e4a52'); }).join('');
  s += hb(-38, -24, -6, 6, 4.2);
  let fe = '';
  const fz = 23; for (let k = 0; k <= 24; k++) { const t = -fz + 2 * fz * k / 24; fe += ln([P2([-fz, 0, t]), P2([-fz, 2, t])]) + ln([P2([t, 0, -fz]), P2([t, 2, -fz])]); }
  fe += ln([P2([-fz, 2, fz]), P2([-fz, 2, -fz]), P2([fz, 2, -fz])]) + ln([P2([-fz, 1, fz]), P2([-fz, 1, -fz]), P2([fz, 1, -fz])]);
  s += L(fe, '#5a5650', 1.3, op(0.8));
  // 手前の木と道
  s += P('M640 900Q760 780 786 720L800 716Q800 780 900 900Z', '#c4b48e', op(0.7)) + tree3(260, 820, 300, 11) + tree3(1380, 840, 260, 17) + tree3(1500, 800, 200, 23) + bush3(520, 800, 90, 26, 31, ['#4a6038', '#6a8450', '#a3bb7e']);
  s += fig(845, 790, 34, '#3a3836', 2) + fig(868, 794, 30, '#5a4a40', 3);
  s += birds([[500, 180, 0.8], [526, 168, 0.7], [1150, 260, 0.7]], '#3a3a40');
  return s;
}
// 広葉樹：幹と、陰・中間・日なたの葉の塊（光は左上から）
function tree3(x, y, h, sd) {
  const cx = x, cy = y - h * 0.62, rx = h * 0.42, ry = h * 0.34;
  const tr = `M${q(x - h * 0.04)} ${y}Q${q(x - h * 0.02)} ${q(y - h * 0.3)} ${q(x - h * 0.12)} ${q(y - h * 0.55)}L${q(x - h * 0.09)} ${q(y - h * 0.57)}Q${q(x)} ${q(y - h * 0.42)} ${q(x + h * 0.02)} ${q(y - h * 0.6)}L${q(x + h * 0.045)} ${q(y - h * 0.58)}Q${q(x + h * 0.03)} ${q(y - h * 0.35)} ${q(x + h * 0.05)} ${y}Z`;
  return E(x + h * 0.22, y + 2, h * 0.36, h * 0.04, '#26301e', op(0.25)) + P(tr, '#4a3b2e') +
    bush3(cx, cy + ry * 0.4, rx, ry, sd, ['#3d5532', '#5f7d4a', '#9db878'], 1.2) + bush3(cx - rx * 0.3, cy - ry * 0.2, rx * 0.55, ry * 0.55, sd + 3, ['#4a6438', '#6a8a52', '#a9c284'], 0.8);
}
HD['iron-tower'] = {
  name: '鉄塔',
  o: {
    far: 'hills', hz: 691, seed: 35, sunAt: [260, 150],
    defs: u => lgu(`${u}fd`, 0, 694, 0, 900, [[0, '#9db07a'], [1, '#6f8a4c']]) + lgb(`${u}bkl`, 0, 0, 0, 1, [[0, '#b0604a'], [1, '#9a5440']]) + lgb(`${u}bkd`, 0, 0, 0, 1, [[0, '#7a3e2e'], [1, '#6a3426']]),
  },
  draw: ironTowerScene,
};

/* ---------- 地球儀（1545〜1954）書斎。左奥の窓から光。床置きの地球儀（地平環・子午環・ろくろ脚）、本棚 ---------- */
// 大陸の輪郭（経度, 緯度）。旧世界が正面に来る向きで描く（どの年代でも知られていた側）
const MAP = {
  eu: '-9 37 -9 43 -8 43.7 -2 43.4 -1.5 46 -2.3 47.2 -4.5 48 -1.5 48.7 1.5 50 2.5 51 4 51.8 5 53.4 8 53.6 8.5 55.5 8.2 57 10.5 57.7 10.5 56 12.5 55.6 11 54.2 14 54 18 54.8 21 55 21 57 24 57 24 59.4 29 60 23 60 21.5 61 21.5 63 25 65 22 65.8 17.5 62.5 17.5 60.5 18.5 59.3 16.5 57 14.5 56 12.5 56.3 11 58.5 10 59 8 58 5.5 58.5 5 61 5.5 62.5 10 64 13 66.5 15 68.5 18 69.8 23 70.6 28 71 31 70 40 67.5 44 68.5 53 68.5 60 69 69 73 80 73.5 100 77 113 74 130 71 150 71 170 70 180 66 160 60 140 54 135 43 127 39 121 30 117 24 108 21 106 17 109 12 105 9 100 13 100 8 103.5 1.5 101 3 98 8 98 15 94 17 92 21 89 22 85 20 80 16 80 13 77.5 8 76 10 73 17 72.5 21 70 22.5 67 24.8 62 25 57 25.7 56.3 27 54 26.7 51.5 27.8 50 30 48 29.5 48.5 28 50.5 26 51.5 25 51.6 24 54 24.2 56.4 24.8 56.4 26.3 57.5 23.5 59.8 22.5 57.8 19 55 17 52 15.5 48 14 45 12.7 43.3 12.7 42.5 15.5 41 19 39 21.5 37 25 35.2 28 34.9 29.5 34.2 27.8 32.6 29.9 32.3 31.3 34.5 31.5 35 33 36 35.6 36 36.7 34 36.3 32 36.1 30 36.2 28 36.7 27 37.8 26.3 39.3 26.6 40.2 29 41 26.5 40.6 24 40.8 22.8 40.5 23.9 38.2 22.9 36.4 21.7 36.8 21.2 38.3 20 39.6 19.4 41.4 19.5 42.5 18.5 42.5 16 43.5 14 45.2 13.6 45.7 12.4 45.4 12.3 44.6 13.6 43.5 16 41.9 18.5 40.2 17 39 16.6 38.4 15.7 38 16 39.5 15.6 40.1 14.3 40.6 12.4 41.7 11.1 42.4 10.5 43.2 8.8 44.4 7.5 43.8 6.2 43.1 4.8 43.4 3.2 43.1 3.2 41.9 2.2 41.3 0.8 41 0 39.6 -0.3 38.5 -0.7 37.6 -2.1 36.7 -4.4 36.7 -5.6 36 -6.3 36.8 -7.5 37.2',
  af: '-5.9 35.8 -2 35.1 1 36.5 3 36.8 7.5 37 10 37.3 11 36.9 10.2 34.3 11.5 33.1 15.2 32.3 18 30.8 20 31.1 20 32.2 22 32.9 25 31.8 29 30.9 32.3 31.3 32.6 29.9 33.5 27.5 35.5 23.9 37.3 21 38.5 18 39.7 15.1 41.2 13.9 43.2 12.3 43.3 11.9 44.5 10.4 47 11.1 51.2 11.9 51 10.4 49.4 6.8 47.8 4.4 45 1.6 41.5 -1.8 40 -3.5 39.2 -6 39.5 -8.5 40.5 -10.5 40.5 -15 37 -17.8 35 -20.5 35.5 -23.8 32.8 -26 32.4 -28.6 30.6 -31.2 27.5 -33.3 25.6 -34 22 -34.4 20 -34.8 18.4 -34.1 18.2 -32.2 17 -29 15.2 -27 14.4 -22.5 11.8 -17.2 12.5 -13.5 13.7 -11 13 -8 12.2 -6 11.8 -3.8 9.4 -0.5 9.6 2.5 9.5 4 8.5 4.5 6 4.3 4 6.3 1.2 6.1 -2 4.8 -4.5 5.2 -7.5 4.4 -9.3 5.5 -11.5 6.9 -13.2 8.5 -15 11 -16.7 12.5 -17.2 14.7 -16.5 16.5 -16.2 19.5 -17 21 -16 23.5 -14.5 26 -13.1 27.7 -10.2 29.3 -9.7 30.7 -9.8 32.5 -8.5 33.3 -6.8 34',
  sa: '-35 -5.5 -37 -10 -39 -13.5 -39 -17.5 -41 -22 -44.5 -23.2 -48.5 -26 -48.6 -28.5 -50.7 -31 -53 -33.7 -55 -34.9 -58.4 -34.5 -57.5 -38 -62 -39 -65 -41 -64 -42.5 -67.5 -46.5 -68.5 -50.2 -69 -52 -68.4 -54.8 -72 -53.5 -75 -51 -73.5 -46 -73.6 -40 -71.5 -32.5 -70.4 -23.5 -70.3 -18.4 -75 -15.5 -77.3 -12 -80.5 -6 -81 -4.2 -80 -2.2 -80.5 0 -78.8 1.6 -77.4 4 -77.4 7.3 -75.5 10.5 -72 12 -70 12.2 -68 10.6 -64 10.5 -61.8 10.6 -60.3 8.5 -57.2 6 -54 5.7 -51.5 4.2 -50 1.7 -50.5 0 -48.3 -1 -44.5 -2.5 -41 -2.9 -38.5 -3.7',
  na: '-55 52 -60 55 -64 60 -70 62 -78 62 -95 60 -100 40 -80 25 -80.5 27 -81 30 -76 35 -74 40.5 -70 41.5 -70 43.8 -66 44.5 -64 46 -61 45.2 -60 46.5 -64 48.5 -59.5 47.5 -55.5 49.5',
  gl: '-44 60 -50 64 -53 68 -55 71 -60 76 -66 78 -60 82 -40 83.5 -20 82 -18 77 -21 72 -24 70 -32 68 -40 65',
  gb: '-5.7 50.1 -3.5 50.4 1.3 51 1.7 52.6 0.1 53.5 -1.5 55 -2 55.9 -1.8 57.6 -3.4 58.6 -5 58.6 -6.2 57.5 -5.6 56.3 -4.9 55 -3 54.5 -3.2 53.4 -4.6 53.2 -4.2 52.3 -5.2 51.7 -3.4 51.4',
  ie: '-6 52.1 -6.2 53.8 -5.9 55.2 -7.3 55.4 -8.5 54.6 -10 53.6 -10.2 51.7 -8.2 51.6',
  is: '-22 64 -24 65.5 -22 66.4 -16 66.5 -13.6 65.2 -15 64.2 -18.7 63.4',
  mg: '49.3 -12 50.5 -15.5 49.7 -17 47.1 -24.9 45.2 -25.5 43.6 -23 44.3 -20 44 -17 46.2 -15.7 48 -13.5',
  lk: '79.8 8 80.2 9.8 81.8 7.5 81.3 6.2 80 6',
  su: '95.3 5.6 97.5 5.2 100.3 2.2 104.5 -1.8 106 -3.2 105.8 -5.8 104.5 -5.8 102 -4 100.3 -1 98.6 1.8',
  bs: '28 41.2 28.6 43.5 29.7 45.3 31 46.6 33.5 46 33 45 35.5 45.2 36.5 45.3 38 47 39.2 47.2 38 46 37.8 44.6 39.8 43.5 41.6 41.6 38 40.9 35 42 31.2 41.1',
  cs: '47 44.5 49 46.5 51.5 47 53 45.5 51 44.5 52.8 41.5 54 40.5 53.8 37.4 51 36.8 49 37.6 49.5 40.5 48 42.5',
};
const mapPts = k => { const a = MAP[k].split(' ').map(Number), o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
function globeScene(u) {
  const p = cam3(800, 135, 1500, 1.4, 0, 0), id = s => url(u + s), P2 = v => p(...v);
  const BZ = 6.5;
  let s = '';
  /* 奥の壁・腰板・窓・カーテン */
  const wq = (x0, x1, y0, y1, z = BZ) => [P2([x0, y0, z]), P2([x1, y0, z]), P2([x1, y1, z]), P2([x0, y1, z])];
  s += pg(wq(-4, 4, 0, 4), id('wall'));
  s += pg(wq(-4, 4, 0, 0.92), '#5e4430') + pg(wq(-4, 4, 0.86, 0.95), '#7a5a3e') + pg(wq(-4, 4, 0.92, 0.95), '#a07a54');
  for (let x = -3.9; x < 3.9; x += 0.9) s += pg(wq(x + 0.1, x + 0.8, 0.12, 0.76), '#4e3826') + pg(wq(x + 0.1, x + 0.8, 0.12, 0.15), '#7a5a3e') + pg(wq(x + 0.1, x + 0.13, 0.12, 0.76), '#7a5a3e');
  s += pg(wq(-4, 4, 0, 0.1), '#3e2c1e');
  // 窓（壁の厚みと窓台、小さなガラスの格子）
  const WX0 = -3.2, WX1 = -1.3, WY0 = 1.0, WY1 = 3.6;
  s += pg([P2([WX0, WY0, BZ]), P2([WX0, WY0, BZ + 0.35]), P2([WX0, WY1, BZ + 0.35]), P2([WX0, WY1, BZ])], '#e6d8bc') + pg(wq(WX0, WX1, WY0, WY1, BZ + 0.35), id('sky2'));
  { const a = P2([WX0, 1.55, BZ + 0.35]), b = P2([WX1, 1.0, BZ + 0.35]); let d = `M${q(a[0])} ${q(b[1])}V${q(a[1])}`; for (let i = 1; i <= 12; i++) { const x = a[0] + (b[0] - a[0]) * i / 12; d += `Q${q(x - (b[0] - a[0]) / 24)} ${q(a[1] - 14 - 16 * rnd(i))} ${q(x)} ${q(a[1] - 4 * rnd(i + 3))}`; } s += P(d + `V${q(b[1])}Z`, '#a9b8a2') + P(`M${q(a[0])} ${q(b[1])}V${q(a[1] + 18)}Q${q((a[0] + b[0]) / 2)} ${q(a[1] + 4)} ${q(b[0])} ${q(a[1] + 22)}V${q(b[1])}Z`, '#8fa08a'); }
  let mu = ''; for (let i = 1; i < 4; i++) { const x = WX0 + (WX1 - WX0) * i / 4; mu += ln([P2([x, WY0, BZ + 0.35]), P2([x, WY1, BZ + 0.35])]); }
  for (let j = 1; j < 7; j++) { const y = WY0 + (WY1 - WY0) * j / 7; mu += ln([P2([WX0, y, BZ + 0.35]), P2([WX1, y, BZ + 0.35])]); }
  s += L(mu, '#5a4a3a', 2.2) + L(ln([P2([(WX0 + WX1) / 2, WY0, BZ + 0.34]), P2([(WX0 + WX1) / 2, WY1, BZ + 0.34])]), '#4a3a2c', 6);
  s += pg([P2([WX0 - 0.1, WY0, BZ - 0.02]), P2([WX1 + 0.1, WY0, BZ - 0.02]), P2([WX1 + 0.1, WY0, BZ + 0.36]), P2([WX0 - 0.1, WY0, BZ + 0.36])], '#efe2c6') + pg(wq(WX0 - 0.12, WX1 + 0.12, WY0 - 0.08, WY0, BZ - 0.02), '#8a7254');
  // カーテン（窓の右）
  const cur = (x0, x1) => { const a = P2([x0, 0.05, BZ - 0.1]), b = P2([x1, 4, BZ - 0.1]); return R(a[0], b[1], b[0] - a[0], a[1] - b[1], id('cur')); };
  s += cur(WX1 - 0.15, WX1 + 0.55) + cur(WX0 - 0.55, WX0 + 0.12);
  // 本棚（右）
  const BX0 = 0.75, BX1 = 3.6, BF = BZ - 0.4;
  s += pg([P2([BX0, 0, BF]), P2([BX0, 0, BZ]), P2([BX0, 3.2, BZ]), P2([BX0, 3.2, BF])], '#7a5a3e') + pg(wq(BX0, BX1, 0, 3.2, BZ - 0.02), '#2e2018');
  const SH = [0.12, 0.58, 1.04, 1.5, 1.96, 2.42];
  const BC = ['#6a2a24', '#3e4a36', '#5a3a26', '#2e3648', '#7a5a2a', '#4a2a30', '#8a6a40', '#55402e'];
  const bookP = BC.map(() => []), gold = [];
  SH.forEach((y, si) => {
    let x = BX0 + 0.08; let k = si * 37;
    while (x < BX1 - 0.12) {
      const w = 0.035 + 0.05 * rnd(k), h = 0.26 + 0.14 * rnd(k + 3), c = Math.floor(rnd(k + 7) * BC.length), lean = rnd(k + 11) > 0.93 && x < BX1 - 0.4;
      if (rnd(k + 13) > 0.94) { x += 0.12; k++; continue; }
      const z = BZ - 0.12 - 0.08 * rnd(k + 5);
      const pts = lean ? [P2([x, y, z]), P2([x + w, y, z]), P2([x + w + h * 0.4, y + h * 0.9, z]), P2([x + h * 0.4, y + h * 0.92, z])] : [P2([x, y, z]), P2([x + w, y, z]), P2([x + w, y + h, z]), P2([x, y + h, z])];
      bookP[c].push('M' + pp(pts) + 'Z');
      if (!lean) { gold.push(ln([P2([x + 0.005, y + h * 0.82, z]), P2([x + w - 0.005, y + h * 0.82, z])]), ln([P2([x + 0.005, y + h * 0.2, z]), P2([x + w - 0.005, y + h * 0.2, z])])); }
      x += lean ? w + h * 0.42 : w + 0.004; k++;
    }
  });
  s += bookP.map((d, i) => d.length ? P(d.join(''), BC[i]) : '').join('') + L(gold.join(''), '#c9a24a', 1, op(0.7));
  s += pg(wq(BX0, BX1, 0, 3.2, BZ - 0.02), id('bsh'));
  SH.forEach(y => { s += pg([P2([BX0, y - 0.05, BF]), P2([BX1, y - 0.05, BF]), P2([BX1, y, BF]), P2([BX0, y, BF])], '#8a6646') + pg([P2([BX0, y, BF]), P2([BX1, y, BF]), P2([BX1, y, BZ]), P2([BX0, y, BZ])], '#5e4430'); });
  s += pg([P2([BX0, 0, BF]), P2([BX0 + 0.06, 0, BF]), P2([BX0 + 0.06, 3.2, BF]), P2([BX0, 3.2, BF])], '#a07a54') + pg([P2([BX1 - 0.06, 0, BF]), P2([BX1, 0, BF]), P2([BX1, 3.2, BF]), P2([BX1 - 0.06, 3.2, BF])], '#6e5038');
  /* 床（板張り）と敷物 */
  const fl = [P2([-4, 0, BZ]), P2([4, 0, BZ]), P2([4, 0, 1.2]), P2([-4, 0, 1.2])];
  s += pg(fl, id('flr'));
  let pl = ''; for (let x = -4; x <= 4; x += 0.16) pl += ln([P2([x, 0, BZ]), P2([x, 0, 1.2])]);
  for (let z = 1.3; z < BZ; z += 0.9) for (let x = -4 + ((z * 10) % 3) * 0.16; x < 4; x += 0.96) pl += ln([P2([x, 0, z]), P2([x + 0.16, 0, z])]);
  s += L(pl, '#3e2a1c', 1.2, op(0.45));
  // 窓からの光（床と壁へ）
  const LD = [0.62, -1, -0.78];
  const fall = (x, y, z) => P2([x + LD[0] * y / -LD[1], 0, z + LD[2] * y / -LD[1]]);
  s += pg([fall(WX0, WY0, BZ), fall(WX1, WY0, BZ), fall(WX1, 2.6, BZ), fall(WX0, 2.6, BZ)], '#ffe6b0', op(0.22));
  s += P(`M${pp([P2([WX0, WY1, BZ]), P2([WX1, WY1, BZ]), P2([WX1, WY0, BZ]), fall(WX1, WY0, BZ), fall(WX0, 2.6, BZ)])}Z`, id('beam'));
  // 敷物
  const rug = (x0, x1, z0, z1) => [P2([x0, 0.005, z1]), P2([x1, 0.005, z1]), P2([x1, 0.005, z0]), P2([x0, 0.005, z0])];
  s += pg(rug(-1.7, 1.3, 1.6, 4.6), '#5a2a24') + pg(rug(-1.55, 1.15, 1.75, 4.45), '#7a3a30') + pg(rug(-1.3, 0.9, 2.0, 4.2), '#6a3228') + pg(rug(-1.2, 0.8, 2.1, 4.1), '#8a4a36');
  let rp = ''; for (let i = 0; i < 9; i++) { const z = 2.15 + i * 0.22; rp += ln([P2([-1.15, 0.006, z]), P2([0.75, 0.006, z])]); }
  s += L(rp, '#b07a50', 1.5, op(0.4)) + L(ln([P2([-1.7, 0.006, 1.6]), P2([1.3, 0.006, 1.6])]), '#c9a77a', 2, op(0.5));
  s += pg([fall(WX0, WY0, BZ), fall(WX1, WY0, BZ), fall(WX1, 2.6, BZ), fall(WX0, 2.6, BZ)].map(v => v), '#ffe6b0', op(0.08));
  /* 地球儀 */
  const GX = -0.3, GZ = 3.3, GY = 0.86, GR = 0.3;
  const gc = P2([GX, GY, GZ]), k = p.k(GX, GY, GZ), r = GR * k;
  // 影（右手前へ）
  s += E(P2([GX + 0.05, 0, GZ])[0], P2([GX, 0, GZ])[1], 0.6 * k, 0.1 * k, id('shd')) + E(P2([GX + 0.42, 0, GZ - 0.45])[0], P2([GX + 0.42, 0, GZ - 0.45])[1], 0.42 * k, 0.08 * k, id('shd'), op(0.8));
  // 脚（ろくろ挽き）
  const leg = th => {
    const cx0 = GX + 0.42 * Math.cos(th), cz0 = GZ + 0.42 * Math.sin(th), cx1 = GX + 0.37 * Math.cos(th), cz1 = GZ + 0.37 * Math.sin(th);
    const prof = t => 0.032 + 0.02 * Math.exp(-(((t - 0.1) / 0.05) ** 2)) + 0.03 * Math.exp(-(((t - 0.5) / 0.12) ** 2)) + 0.016 * Math.exp(-(((t - 0.85) / 0.04) ** 2));
    const Lp = [], Rp = [];
    for (let i = 0; i <= 20; i++) { const t = i / 20, c = P2([cx0 + (cx1 - cx0) * t, (GY - 0.03) * t, cz0 + (cz1 - cz0) * t]), w = prof(t) * p.k(cx0, 0, cz0); Lp.push([c[0] - w, c[1]]); Rp.push([c[0] + w, c[1]]); }
    return pg([...Lp, ...Rp.reverse()], id('leg')) + E(Lp[0][0] / 2 + Rp[Rp.length - 1][0] / 2, Lp[0][1], 0.035 * k, 0.012 * k, '#2e1e14');
  };
  const legs = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
  // 横木と中心の柱
  let st2 = ''; legs.forEach(th => { st2 += ln([P2([GX + 0.39 * Math.cos(th), 0.14, GZ + 0.39 * Math.sin(th)]), P2([GX, 0.14, GZ])]); });
  const post = (y0, y1, w) => { const a = P2([GX, y0, GZ]), b = P2([GX, y1, GZ]); return pg([[a[0] - w * k, a[1]], [a[0] + w * k, a[1]], [b[0] + w * k * 0.6, b[1]], [b[0] - w * k * 0.6, b[1]]], id('leg')); };
  s += leg(legs[0]) + leg(legs[1]);
  s += SL(st2, '#4a3222', 0.06 * k) + SL(st2, '#9a7452', 0.014 * k, ' transform="translate(0 -2)"') + post(0.1, GY - 0.36, 0.04) + E(P2([GX, 0.15, GZ])[0], P2([GX, 0.15, GZ])[1], 0.07 * k, 0.025 * k, '#6e4e34') + E(P2([GX, GY - 0.33, GZ])[0], P2([GX, GY - 0.33, GZ])[1], 0.06 * k, 0.018 * k, '#8a6646');
  // 地平環（後ろ半分）
  const ringPts = (R0, a0, a1, y = GY) => Array.from({ length: 25 }, (_, i) => { const a = a0 + (a1 - a0) * i / 24; return P2([GX + R0 * Math.cos(a), y, GZ + R0 * Math.sin(a)]); });
  const RI = 0.33, RO = 0.44;
  s += pg([...ringPts(RO, 0, Math.PI), ...ringPts(RI, Math.PI, 0)], id('hr')) + pg([...ringPts(0.4, 0, Math.PI), ...ringPts(0.37, Math.PI, 0)], '#b89a62', op(0.35)) + L(ln(ringPts(0.36, 0, Math.PI)) + ln(ringPts(0.4, 0, Math.PI)), '#8a7450', 1, op(0.6));
  // 地球（正射投影）：子午環の面に軸を 32° 傾け、少し上から見る
  const lon0 = 18 * Math.PI / 180, tl = 32 * Math.PI / 180, el = Math.atan((1.4 - GY) / GZ);
  const proj = (lo, la) => {
    const L1 = lo * Math.PI / 180 - lon0, B = la * Math.PI / 180;
    let x = Math.cos(B) * Math.sin(L1), y = Math.sin(B), z = Math.cos(B) * Math.cos(L1);
    [x, y] = [x * Math.cos(tl) + y * Math.sin(tl), -x * Math.sin(tl) + y * Math.cos(tl)];
    [y, z] = [y * Math.cos(el) - z * Math.sin(el), y * Math.sin(el) + z * Math.cos(el)];
    return [x, y, z];
  };
  const toS = ([x, y, z]) => { if (z < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; } return [gc[0] + r * x, gc[1] - r * y]; };
  const dens = a => { const o = []; a.forEach((pt, i) => { const nx = a[(i + 1) % a.length], n = Math.max(1, Math.ceil(Math.max(Math.abs(nx[0] - pt[0]), Math.abs(nx[1] - pt[1])) / 2.5)); for (let j = 0; j < n; j++) o.push([pt[0] + (nx[0] - pt[0]) * j / n, pt[1] + (nx[1] - pt[1]) * j / n]); }); return o; };
  const land = kk => { const v = dens(mapPts(kk)).map(([lo, la]) => proj(lo, la)); if (v.every(w => w[2] < 0)) return ''; return 'M' + pp(v.map(toS)) + 'Z'; };
  let gl = `<clipPath id="${u}gcl"><circle cx="${q(gc[0])}" cy="${q(gc[1])}" r="${q(r)}"/></clipPath><g clip-path="url(#${u}gcl)">` + C(gc[0], gc[1], r, '#cdc79e');
  const coast = ['eu', 'af', 'sa', 'na', 'gl', 'gb', 'ie', 'is', 'mg', 'lk', 'su'].map(land).join('');
  gl += P(coast, 'none', ' stroke="#a3b09a" stroke-width="5" opacity="0.45"') + P(land('eu') + land('na') + land('gl') + land('gb') + land('ie') + land('is') + land('su') + land('lk'), '#cfa86c') + P(land('af') + land('mg'), '#d8b878') + P(land('sa'), '#bfae72') +
    P(land('bs') + land('cs'), '#cdc79e') + P(coast + land('bs') + land('cs'), 'none', ' stroke="#6e5232" stroke-width="1.3"');
  // 経線・緯線（見える側だけ）
  let gr = '';
  const curve = pts => { let d = '', on = false; pts.forEach(pt => { const v = proj(...pt); if (v[2] > 0.02) { const sp = toS(v); d += (on ? 'L' : 'M') + q(sp[0]) + ' ' + q(sp[1]); on = true; } else on = false; }); return d; };
  for (let lo = -180; lo < 180; lo += 30) gr += curve(Array.from({ length: 37 }, (_, i) => [lo, -90 + i * 5]));
  for (const la of [-60, -30, 30, 60]) gr += curve(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, la]));
  gl += L(gr, '#7a6040', 1, op(0.55)) + L(curve(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 0])), '#7a4a30', 1.8, op(0.75)) + L(curve(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 23.4])) + curve(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, -23.4])), '#7a4a30', 1.2, ' stroke-dasharray="5 4" opacity="0.6"');
  // 球の陰影とニスのつや
  gl += C(gc[0], gc[1], r, id('sph')) + C(gc[0], gc[1], r, id('rim')) + E(gc[0] - r * 0.42, gc[1] - r * 0.45, r * 0.22, r * 0.14, id('spec')) + '</g>';
  s += gl;
  // 子午環（真鍮）と軸の留め金
  const mr = r * 1.075, mw = r * 0.07;
  s += P(`M${q(gc[0] - mr - mw)} ${q(gc[1])}A${q(mr + mw)} ${q(mr + mw)} 0 1 1 ${q(gc[0] + mr + mw)} ${q(gc[1])}A${q(mr + mw)} ${q(mr + mw)} 0 1 1 ${q(gc[0] - mr - mw)} ${q(gc[1])}ZM${q(gc[0] - mr)} ${q(gc[1])}A${q(mr)} ${q(mr)} 0 1 0 ${q(gc[0] + mr)} ${q(gc[1])}A${q(mr)} ${q(mr)} 0 1 0 ${q(gc[0] - mr)} ${q(gc[1])}Z`, id('brass'), ' fill-rule="evenodd"');
  let tk = ''; for (let i = 0; i < 72; i++) { const a = i * Math.PI / 36, l = i % 6 ? 0.35 : 0.7; tk += `M${q(gc[0] + Math.cos(a) * (mr + mw * (1 - l)))} ${q(gc[1] + Math.sin(a) * (mr + mw * (1 - l)))}L${q(gc[0] + Math.cos(a) * (mr + mw))} ${q(gc[1] + Math.sin(a) * (mr + mw))}`; }
  s += L(tk, '#6e5420', 0.9, op(0.7)) + P(`M${q(gc[0] - mr - mw * 0.7)} ${q(gc[1])}A${q(mr + mw * 0.7)} ${q(mr + mw * 0.7)} 0 0 1 ${q(gc[0] + (mr + mw * 0.7) * 0.5)} ${q(gc[1] - (mr + mw * 0.7) * 0.866)}`, 'none', ' stroke="#fbeab0" stroke-width="1.6" opacity="0.7"');
  const npx = gc[0] + Math.sin(tl) * (mr + mw * 0.5), npy = gc[1] - Math.cos(tl) * (mr + mw * 0.5);
  s += C(npx, npy, mw * 1.3, '#a8843a') + C(npx - 1.5, npy - 1.5, mw * 0.6, '#f0d68a') + C(2 * gc[0] - npx, 2 * gc[1] - npy, mw * 1.1, '#8a6a24');
  s += E(npx + mw * 2.2 * Math.sin(tl) * 0, npy, 0, 0, 'none');
  // 前の脚と、地平環（前半分）
  s += leg(legs[2]) + leg(legs[3]);
  const rf = [...ringPts(RO, Math.PI, Math.PI * 2), ...ringPts(RI, Math.PI * 2, Math.PI)];
  s += pg([...ringPts(RO, Math.PI, Math.PI * 2), ...ringPts(RO, Math.PI * 2, Math.PI, GY - 0.035)], id('hre')) + pg(rf, id('hr')) + pg([...ringPts(0.4, Math.PI, Math.PI * 2), ...ringPts(0.37, Math.PI * 2, Math.PI)], '#b89a62', op(0.35)) +
    L(ln(ringPts(0.36, Math.PI, Math.PI * 2)) + ln(ringPts(0.4, Math.PI, Math.PI * 2)) + rep(48, i => { const a = Math.PI + i * Math.PI / 48; return ln([P2([GX + 0.4 * Math.cos(a), GY, GZ + 0.4 * Math.sin(a)]), P2([GX + 0.43 * Math.cos(a), GY, GZ + 0.43 * Math.sin(a)])]); }), '#8a7450', 1, op(0.6)) +
    L(ln(ringPts(RO, Math.PI, Math.PI * 2)), '#f6ecd0', 1.2, op(0.6));
  return s;
}
HD['globe'] = {
  name: '地球儀',
  o: {
    sky: false, sunAt: [200, 100],
    defs: u => lgb(`${u}wall`, 0, 0, 1, 0.3, [[0, '#d2bf9e'], [0.45, '#bca78a'], [1, '#9a866c']]) + lgb(`${u}sky2`, 0, 0, 0, 1, [[0, '#cfe0e6'], [0.7, '#eef2e8'], [1, '#e6ead8']]) +
      lgb(`${u}cur`, 0, 0, 1, 0, [[0, '#4e2420'], [0.2, '#7a3a32'], [0.4, '#5a2a24'], [0.65, '#84423a'], [0.85, '#5a2a24'], [1, '#3e1c18']]) +
      lgb(`${u}bsh`, 0, 0, 1, 0, [[0, '#000', 0.05], [1, '#000', 0.35]]) +
      lgb(`${u}flr`, 0, 0, 0, 1, [[0, '#5a3e2a'], [0.5, '#6e4c32'], [1, '#4e3424']]) +
      lgu(`${u}beam`, 300, 0, 800, 900, [[0, '#fff4d6', 0.35], [1, '#fff4d6', 0]]) +
      lgb(`${u}leg`, 0, 0, 1, 0, [[0, '#8a6444'], [0.3, '#b48a62'], [0.6, '#6e4a30'], [1, '#3e2818']]) +
      lgb(`${u}hr`, 0, 0, 1, 0, [[0, '#f2e6c8'], [1, '#c9b78e']]) + lgb(`${u}hre`, 0, 0, 1, 0, [[0, '#7a5a3a'], [1, '#4a3222']]) +
      lgb(`${u}brass`, 0, 0, 1, 1, [[0, '#f0d68a'], [0.35, '#c9a24a'], [0.7, '#8a6a24'], [1, '#6e5418']]) +
      rgb(`${u}sph`, 0.32, 0.3, 0.85, [[0, '#fff8e0', 0.25], [0.45, '#fff8e0', 0], [0.75, '#2a1a10', 0.15], [1, '#2a1a10', 0.55]]) +
      rgb(`${u}shd`, 0.5, 0.5, 0.5, [[0, '#1e140e', 0.45], [0.6, '#1e140e', 0.25], [1, '#1e140e', 0]]) + rgb(`${u}rim`, 0.5, 0.5, 0.5, [[0.8, '#3a2614', 0], [1, '#3a2614', 0.35]]) + rgb(`${u}spec`, 0.5, 0.5, 0.5, [[0, '#fff', 0.55], [1, '#fff', 0]]),
  },
  draw: globeScene,
};

/* ---------- 江戸の町並み（1651〜1861）昼。少し高い所から見た表通り。両側に二階建ての町家（瓦屋根と板屋根）、のれん・格子、遠くに富士 ---------- */
function edoScene(u) {
  const p = cam3(800, 360, 1000, 6.2, 0, 0, 0), id = s => url(u + s), P2 = v => p(...v);
  const SW = 4.6, DEP = 10;
  let s = '';
  // 富士と遠い山（かすみ）
  const fx = 830, fb = 362, fp = 196;
  const fuji = `M${fx - 470} ${fb}C${fx - 300} ${fb - 24} ${fx - 130} ${fp + 80} ${fx - 46} ${fp + 6}L${fx - 26} ${fp}L${fx - 8} ${fp + 4}L${fx + 6} ${fp - 1}L${fx + 26} ${fp + 3}L${fx + 48} ${fp + 7}C${fx + 130} ${fp + 80} ${fx + 300} ${fb - 24} ${fx + 470} ${fb}Z`;
  const snow = `M${fx - 86} ${fp + 50}C${fx - 64} ${fp + 30} ${fx - 54} ${fp + 16} ${fx - 46} ${fp + 6}L${fx - 26} ${fp}L${fx - 8} ${fp + 4}L${fx + 6} ${fp - 1}L${fx + 26} ${fp + 3}L${fx + 48} ${fp + 7}C${fx + 58} ${fp + 18} ${fx + 70} ${fp + 34} ${fx + 90} ${fp + 54}L${fx + 76} ${fp + 52}L${fx + 70} ${fp + 66}L${fx + 58} ${fp + 50}L${fx + 44} ${fp + 72}L${fx + 34} ${fp + 46}L${fx + 18} ${fp + 76}L${fx + 6} ${fp + 44}L${fx - 10} ${fp + 70}L${fx - 22} ${fp + 42}L${fx - 40} ${fp + 72}L${fx - 52} ${fp + 46}L${fx - 70} ${fp + 62}Z`;
  s += P(fuji, '#a3b3c2') + P(`M${fx - 46} ${fp + 6}C${fx - 130} ${fp + 80} ${fx - 300} ${fb - 24} ${fx - 470} ${fb}H${fx - 30}Z`, '#bac7d0', op(0.7)) + P(snow, '#f2f5f7') + P(`M${fx + 6} ${fp - 1}L${fx + 26} ${fp + 3}L${fx + 48} ${fp + 7}C${fx + 58} ${fp + 18} ${fx + 70} ${fp + 34} ${fx + 90} ${fp + 54}L${fx + 76} ${fp + 52}L${fx + 70} ${fp + 66}L${fx + 58} ${fp + 50}L${fx + 44} ${fp + 72}L${fx + 34} ${fp + 46}L${fx + 18} ${fp + 76}L${fx + 6} ${fp + 44}Z`, '#cfd9e0');
  s += K.ridge(366, 34, '#a7b5ae', 4, 120) + R(0, 280, 1600, 100, id('hzz'));
  // 遠くの町の屋根（かすみの中）
  s += rep(30, i => { const x = 380 + i * 30 + 10 * rnd(i), w = 26 + 20 * rnd(i + 3), y = 356 + 6 * rnd(i + 5); return pg([[x - w / 2, y + 6], [x - w * 0.35, y], [x + w * 0.35, y], [x + w / 2, y + 6]], '#7e8a90', op(0.6)); });
  // 通り（土）と溝
  s += pg([P2([-SW, 0, 4]), P2([SW, 0, 4]), P2([SW, 0, 400]), P2([-SW, 0, 400])], id('st'));
  let rut = ''; for (let i = 0; i < 26; i++) { const x = -3.5 + 7 * rnd(i * 3), z0 = 8 + 120 * rnd(i * 7) ** 2, z1 = z0 + 4 + 10 * rnd(i); rut += ln([P2([x, 0, z0]), P2([x + 0.2, 0, z1])]); }
  s += L(rut, '#9a7f5e', 1.2, op(0.4));
  [-1, 1].forEach(sg => { s += SL(ln([P2([sg * (SW - 0.35), 0, 5]), P2([sg * (SW - 0.35), 0, 300])]), '#6e5a44', 2.5, op(0.7)) + SL(ln([P2([sg * (SW - 0.1), 0, 5]), P2([sg * (SW - 0.1), 0, 300])]), '#c9b490', 1.5, op(0.6)); });
  // 町家
  const NC = ['#2f3a52', '#5a3a2a', '#3e4a3a', '#6a2e26', '#2e2e34'];
  const house = (sg, z0, z1, k) => {
    const h2 = rnd(k * 3.3) > 0.45 ? 5.2 : 4.6, tile = rnd(k * 5.1) > 0.38, lit = sg > 0;
    const xf = sg * SW, xe = sg * (SW - 0.75), xr = sg * (SW + DEP / 2), xb = sg * (SW + DEP), ye = h2 + 0.2, yr = ye + 0.52 * (DEP / 2 + 0.75);
    const Q = a => pg(a.map(P2), arguments[1]);
    const F = (a, f, x = '') => pg(a.map(P2), f, x);
    const kk = p.k(xf, 0, z0), det = kk > 17;
    let r = '';
    // 妻側の壁（手前向き）
    r += F([[xf, 0, z0], [xb, 0, z0], [xb, h2, z0], [xr, yr - 0.3, z0], [xf, h2, z0]], lit ? '#a89878' : '#8a7a60');
    if (det) r += F([[xf + sg * 0.2, h2 - 0.6, z0], [xb, h2 - 0.6, z0], [xb, h2, z0], [xr, yr - 0.3, z0], [xf + sg * 0.2, h2, z0]], '#d9cdb4', op(0.9));
    // 表の面
    r += F([[xf, 0, z0], [xf, 0, z1], [xf, h2, z1], [xf, h2, z0]], lit ? '#8a6a4e' : '#4e3a2c');
    r += F([[xf, 3.0, z0], [xf, 3.0, z1], [xf, h2, z1], [xf, h2, z0]], lit ? (k % 3 ? '#d9cdb4' : '#7a5a40') : (k % 3 ? '#8a7c66' : '#4a3626'));
    if (det) {
      // 一階：柱・のれん・格子
      const nb = Math.max(2, Math.round((z1 - z0) / 1.8)), bw = (z1 - z0) / nb;
      let posts = '', lat = '';
      for (let b = 0; b < nb; b++) {
        const za = z0 + b * bw, zb = za + bw, kind = (k + b) % 4;
        r += F([[xf, 0.2, za], [xf, 0.2, zb], [xf, 2.6, zb], [xf, 2.6, za]], '#231c18');
        if (kind === 3) { r += F([[xf, 0.3, za + 0.1], [xf, 0.3, zb - 0.1], [xf, 2.55, zb - 0.1], [xf, 2.55, za + 0.1]], lit ? '#a8865e' : '#5e4a36'); for (let j = 1; j < 7; j++) { const zz = za + 0.1 + (bw - 0.2) * j / 7; lat += ln([P2([xf, 0.3, zz]), P2([xf, 2.55, zz])]); } }
        else { const nc = NC[(k * 7 + b) % NC.length]; r += F([[xf, 1.55, za + 0.1], [xf, 1.55, zb - 0.1], [xf, 2.6, zb - 0.1], [xf, 2.6, za + 0.1]], nc); lat += ln([P2([xf, 1.55, (za + zb) / 2]), P2([xf, 2.45, (za + zb) / 2])]); }
        posts += ln([P2([xf, 0, za]), P2([xf, 2.95, za])]);
      }
      r += L(lat, lit ? '#3e2c1e' : '#2a1e16', 1, op(0.6)) + L(posts, lit ? '#4a3626' : '#2a1e16', Math.max(1.5, kk * 0.16));
      // 二階：格子窓
      const nw = Math.max(1, Math.round((z1 - z0) / 3)), ww = (z1 - z0) / nw;
      let wl = '';
      for (let j = 0; j < nw; j++) { const za = z0 + j * ww + ww * 0.2, zb = za + ww * 0.6, y0 = 3.5, y1 = h2 - 0.5; r += F([[xf, y0, za], [xf, y0, zb], [xf, y1, zb], [xf, y1, za]], '#2e241e'); for (let m = 1; m < 6; m++) { const zz = za + (zb - za) * m / 6; wl += ln([P2([xf, y0, zz]), P2([xf, y1, zz])]); } }
      r += L(wl, lit ? '#c9a87a' : '#7a6248', Math.max(1, kk * 0.06)) + F([[xf, h2 - 0.9, z0], [xf, h2 - 0.9, z1], [xf, h2, z1], [xf, h2, z0]], id('ue')) + F([[xf, 1.9, z0], [xf, 1.9, z1], [xf, 2.9, z1], [xf, 2.9, z0]], id('ue'));
    }
    // 庇（一階の上の小屋根）
    r += F([[xf, 3.05, z0], [xf, 3.05, z1], [sg * (SW - 1.0), 2.78, z1], [sg * (SW - 1.0), 2.78, z0]], tile ? (lit ? '#6e7a7c' : '#4a5456') : (lit ? '#8a7a62' : '#5e5242')) + F([[sg * (SW - 1.0), 2.78, z0], [sg * (SW - 1.0), 2.78, z1], [sg * (SW - 1.0), 2.62, z1], [sg * (SW - 1.0), 2.62, z0]], '#2e2a26');
    // 屋根（通りに向いた面）
    const roof = [[xe, ye, z0 - 0.3], [xe, ye, z1 + 0.3], [xr, yr, z1 + 0.3], [xr, yr, z0 - 0.3]];
    r += F(roof, tile ? id(lit ? 'tl' : 'td') : id(lit ? 'bkl' : 'bkd'));
    if (kk > 7) {
      let tl = '';
      if (tile) { for (let zz = z0 - 0.2; zz < z1 + 0.3; zz += Math.max(0.34, 6.5 / kk)) tl += ln([P2([xe, ye, zz]), P2([xr, yr, zz])]); r += L(tl, lit ? '#3e4a4c' : '#262e30', 1, op(0.55)); }
      else { for (let t = 0.2; t < 1; t += 0.2) tl += ln([P2([xe + (xr - xe) * t, ye + (yr - ye) * t, z0 - 0.3]), P2([xe + (xr - xe) * t, ye + (yr - ye) * t, z1 + 0.3])]); r += L(tl, '#4a3e30', 1, op(0.5)) + spots(Array.from({ length: Math.round((z1 - z0) * (kk > 20 ? 1 : 0.4)) }, (_, i) => { const t = 0.15 + 0.7 * rnd(k * 9 + i), zz = z0 + (z1 - z0) * rnd(k * 13 + i * 3), a = P2([xe + (xr - xe) * t, ye + (yr - ye) * t, zz]); return [a[0], a[1], Math.max(1, kk * 0.12)]; }), '#9a9488'); }
    }
    // 軒先・けらば・棟
    r += F([[xe, ye, z0 - 0.3], [xe, ye, z1 + 0.3], [xe, ye - 0.25, z1 + 0.3], [xe, ye - 0.25, z0 - 0.3]], '#2a2624') +
      F([[xe, ye, z0 - 0.3], [xr, yr, z0 - 0.3], [xr, yr - 0.3, z0 - 0.3], [xe, ye - 0.3, z0 - 0.3]], tile ? '#3a4446' : '#5a4a3a') +
      SL(ln([P2([xr, yr + 0.1, z0 - 0.3]), P2([xr, yr + 0.1, z1 + 0.3])]), tile ? '#2e3638' : '#4a3e30', Math.max(2, kk * 0.3));
    // 通りへの影（右下へ）
    return r;
  };
  const row = sg => {
    const hs = []; let z = 5, k = sg > 0 ? 1 : 50;
    while (z < 125) { const w = [3.6, 5.4, 5.4, 7.2][Math.floor(rnd(k * 1.7) * 4)]; hs.push([z, z + w, k]); z += w; k++; }
    return hs.reverse().map(([a, b, kk]) => house(sg, a, b, kk)).join('');
  };
  s += row(-1) + row(1);
  // 通りの影（右側の家並みの軒の影は通りにかからない。左側の家並みの影が通りへ落ちる）
  s += pg([P2([-SW, 0, 5]), P2([-SW + 2.4, 0, 5]), P2([-SW + 2.4, 0, 190]), P2([-SW, 0, 190])], '#2a2030', op(0.16));
  // 人々（後ろ姿・小さな影絵）
  const ppl = [];
  for (let i = 0; i < 30; i++) { const z = 15 + 80 * rnd(i * 3.7) ** 1.5, x = -3.6 + 7.2 * rnd(i * 5.3); ppl.push([x, z, i + 1]); }
  ppl.sort((a, b) => b[1] - a[1]);
  const PC = ['#2f3a52', '#4a3a30', '#3a3a3a', '#5a4a3a', '#6a5a48', '#2e3a36'];
  s += ppl.map(([x, z, i]) => { const a = P2([x, 0, z]), h = 1.6 * p.k(x, 0, z); const carry = i % 9 === 4; return fig(a[0], a[1], h, PC[i % PC.length], i % 4 === 1 ? 1 : i % 4 === 3 ? 3 : 0, i % 5 === 0 ? 1 : 0) + (carry ? SL(`M${q(a[0] - h * 0.45)} ${q(a[1] - h * 0.72)}L${q(a[0] + h * 0.45)} ${q(a[1] - h * 0.76)}`, '#5a4636', Math.max(1, h * 0.04)) + R(a[0] - h * 0.5, a[1] - h * 0.62, h * 0.16, h * 0.2, '#6e5a40') + R(a[0] + h * 0.34, a[1] - h * 0.64, h * 0.16, h * 0.2, '#6e5a40') : ''); }).join('');
  s += birds([[600, 200, 0.9], [626, 186, 0.8], [650, 204, 0.7], [1000, 160, 0.7]], '#3a3a40');
  return s;
}
HD['edo-town'] = {
  name: '江戸の町並み',
  o: {
    ground: 'dirt', hz: 362, seed: 46, sunAt: [230, 110],
    defs: u => lgu(`${u}hzz`, 0, 280, 0, 380, [[0, '#e6ecea', 0], [1, '#e6ecea', 0.65]]) + lgu(`${u}st`, 0, 362, 0, 900, [[0, '#c9b694'], [0.5, '#bba57e'], [1, '#a68e68']]) +
      lgb(`${u}ue`, 0, 0, 0, 1, [[0, '#1e1a1a', 0], [1, '#1e1a1a', 0.35]]) + lgb(`${u}tl`, 0, 0, 1, 0, [[0, '#6f7c7e'], [1, '#8d9998']]) + lgb(`${u}td`, 0, 0, 1, 0, [[0, '#5a6668'], [1, '#46525a']]) +
      lgb(`${u}bkl`, 0, 0, 1, 0, [[0, '#7e705a'], [1, '#9a8c72']]) + lgb(`${u}bkd`, 0, 0, 1, 0, [[0, '#6e624e'], [1, '#5a5040']]),
  },
  draw: edoScene,
};

/* ---------- 古墳（263〜568）昼。斜め上から見た造ったばかりの前方後円墳：三段の段築、葺石、埴輪の列、盾形の周濠と堤 ---------- */
function kofunScene(u) {
  const id = s => url(u + s);
  // 斜め上からの透視（注視点 T、俯角 PT、焦点 F）
  const F = 1150, PT = 21 * Math.PI / 180, DIS = 275, T = [10, 7, 0], cp = Math.cos(PT), sp = Math.sin(PT);
  const CAM = [T[0], T[1] + DIS * sp, T[2] - DIS * cp];
  const pr = (x, y, z) => { const v = [x - CAM[0], y - CAM[1], z - CAM[2]], zc = v[2] * cp - v[1] * sp, yc = v[1] * cp + v[2] * sp; return [800 + F * v[0] / zc, 545 - F * yc / zc]; };
  const dep = (x, y, z) => (z - CAM[2]) * cp - (y - CAM[1]) * sp;
  // 墳丘の向き：前方部を左手前へ
  const AX = [-0.87, -0.49], BX = [0.49, -0.87], AC = 50;
  const W = (a, b, y = 0) => [(a - AC) * AX[0] + b * BX[0], y, (a - AC) * AX[1] + b * BX[1]];
  const P3 = (a, b, y) => pr(...W(a, b, y));
  const RC = 55, LF = 145, B0 = 36, B1 = 60, A0 = 30;
  // 輪郭（内へ o m 入れたもの）。点の数はどの段でも同じ
  const outline = o => {
    const rc = RC - o, lf = LF - o, b0 = B0 - o, b1 = B1 - o;
    const side = a => b0 + (b1 - b0) * (a - A0) / (lf - A0);
    let lo = A0 - 40, hi = lf; // 側線と円の交点（二分法）
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; (m * m + side(m) ** 2 > rc * rc) ? hi = m : lo = m; }
    const ai = lo, bi = side(ai), th0 = Math.atan2(bi, ai);
    const pts = [];
    for (let i = 0; i <= 5; i++) pts.push([lf, -b1 + 2 * b1 * i / 5]);
    for (let i = 1; i <= 8; i++) { const a = lf + (ai - lf) * i / 8; pts.push([a, side(a)]); }
    for (let i = 1; i < 40; i++) { const t = th0 + (2 * Math.PI - 2 * th0) * i / 40; pts.push([rc * Math.cos(t), rc * Math.sin(t)]); }
    for (let i = 0; i < 8; i++) { const a = ai + (lf - ai) * i / 8; pts.push([a, -side(a)]); }
    return pts;
  };
  const shield = o => { const pts = []; const hw = B1 + o, r = RC + o; for (let i = 0; i <= 4; i++) pts.push([LF + o, -hw + 2 * hw * i / 4]); for (let i = 1; i <= 6; i++) pts.push([LF + o - (LF + o) * i / 6, hw + (r - hw) * i / 6]); for (let i = 1; i < 24; i++) { const t = Math.PI / 2 + Math.PI * i / 24; pts.push([r * Math.cos(t), r * Math.sin(t)]); } for (let i = 0; i < 6; i++) pts.push([(LF + o) * i / 6, -(r + (hw - r) * i / 6)]); return pts; };
  const poly2 = (pts, y, f, x = '') => pg(pts.map(([a, b]) => P3(a, b, y)), f, x);
  let s = '';
  // 遠景：山なみ・林・田
  const hzY = pr(0, 0, 4000)[1];
  s += K.ridge(hzY + 2, 95, '#a9b7c4', 3, 160) + K.ridge(hzY + 6, 55, '#9aaab0', 7, 130) + K.ridge(hzY + 12, 28, '#93a596', 11, 110) + R(0, hzY - 10, 1600, 900, id('gnd')) + R(0, hzY - 30, 1600, 70, id('hz2'));
  // 畑と田（色の違う区画）
  s += rep(60, i => { const x = -700 + (i % 12) * 120 + 30 * rnd(i), z = 120 + Math.floor(i / 12) * 260 + 60 * rnd(i + 5), w = 70 + 40 * rnd(i + 2), d = 90 + 80 * rnd(i + 3); return pg([pr(x, 0, z), pr(x + w, 0, z + 8), pr(x + w - 6, 0, z + d), pr(x - 6, 0, z + d - 8)], ['#b4bd82', '#94a866', '#c2b984', '#a9b878'][i % 4], op(0.55)); });
  s += rep(30, i => { const x = -900 + 60 * i + 30 * rnd(i), z = 300 + 1200 * rnd(i * 3) ** 2, a = pr(x, 0, z), k = F / dep(x, 0, z); return E(a[0] + 6 * k, a[1] + 2 * k, 22 * k, 4 * k, '#3e4a30', op(0.3)) + E(a[0], a[1] - 4 * k, 20 * k, 7 * k, '#5e7656') + E(a[0] - 5 * k, a[1] - 7 * k, 11 * k, 4 * k, '#8aa070', op(0.8)); });
  let pad = ''; for (let i = -12; i <= 12; i++) pad += ln([pr(i * 40, 0, -60), pr(i * 40 + 30, 0, 900)]); for (let j = 0; j < 26; j++) { const z = -40 + j * j * 1.6; pad += ln([pr(-900, 0, z), pr(900, 0, z + 20)]); }
  s += L(pad, '#7e9460', 1, op(0.25));
  // 遠くのむら（竪穴住居と高床倉庫）
  const hut = (x, z, sc) => { const a = pr(x, 0, z), k = F / dep(x, 0, z) * sc; return P(`M${q(a[0] - 5 * k)} ${q(a[1])}L${q(a[0])} ${q(a[1] - 5.5 * k)}L${q(a[0] + 5 * k)} ${q(a[1])}Z`, '#9a8460') + P(`M${q(a[0])} ${q(a[1] - 5.5 * k)}L${q(a[0] + 5 * k)} ${q(a[1])}H${q(a[0] + 1 * k)}Z`, '#6e5e44'); };
  // むらの道と林
  s += SL(ln([pr(-150, 0, 120), pr(-200, 0, 200), pr(-240, 0, 260), pr(-300, 0, 420)]), '#c9b88e', 3, op(0.8)) + SL(ln([pr(150, 0, 110), pr(240, 0, 260), pr(330, 0, 520)]), '#c9b88e', 2.5, op(0.8));
  const grove = (x, z, n, sd) => rep(n, i => { const xx = x + 40 * (rnd(sd + i) - 0.5), zz = z + 30 * (rnd(sd + i * 3) - 0.5), a = pr(xx, 0, zz), k = F / dep(xx, 0, zz); return E(a[0] + 5 * k, a[1] + 1.5 * k, 9 * k, 2.5 * k, '#3e4a30', op(0.3)) + E(a[0], a[1] - 5 * k, 8 * k, 6 * k, '#4e6644') + E(a[0] - 2.5 * k, a[1] - 7.5 * k, 4.5 * k, 3 * k, '#7e9866', op(0.85)); });
  s += grove(-330, 380, 9, 3) + grove(300, 430, 8, 9) + grove(-120, 560, 6, 15) + grove(420, 300, 6, 21) + grove(-420, 260, 6, 27);
  const store = (x, z) => { const a = pr(x, 0, z), k = F / dep(x, 0, z); return L(`M${q(a[0] - 2.5 * k)} ${q(a[1])}v${q(-3 * k)}M${q(a[0] + 2.5 * k)} ${q(a[1])}v${q(-3 * k)}`, '#5a4a36', Math.max(1, 0.5 * k)) + R(a[0] - 3 * k, a[1] - 6 * k, 6 * k, 3 * k, '#9a8460') + P(`M${q(a[0] - 4 * k)} ${q(a[1] - 6 * k)}L${q(a[0])} ${q(a[1] - 9.5 * k)}L${q(a[0] + 4 * k)} ${q(a[1] - 6 * k)}Z`, '#6e5e44'); };
  s += [[-300, 330], [-275, 345], [-250, 320], [-330, 310], [-290, 300], [-350, 345], [-310, 360], [280, 380], [310, 360], [330, 395], [260, 400]].map(([x, z], i) => hut(x, z, 1.4 + 0.3 * rnd(i))).join('') + store(-268, 300) + store(-322, 332) + store(300, 410);
  s += [[-270, 340], [-300, 315], [295, 372]].map(([x, z], i) => { const a = pr(x, 0, z); return fig(a[0], a[1], 7, '#3a3632', i % 2); }).join('');
  // 堤と周濠
  s += poly2(shield(40), 0, '#7f9458', op(0.6)) + poly2(shield(36), 0, '#86985c') + poly2(shield(31), 1.5, '#9aae6e') + poly2(shield(27), 1.5, '#a59a6e') + poly2(shield(25), 0, id('mw'));
  s += L(rep(14, i => { const a = -40 + rnd(i * 3) * 200, b = (rnd(i * 7) > 0.5 ? 1 : -1) * (B1 + 8 + 8 * rnd(i)); const p1 = P3(a, b, 0), p2 = P3(a + 8, b, 0); return ln([p1, p2]); }), '#e8f0ee', 1.2, op(0.45));
  // 埴輪の列（堤の上）
  const hani = (pts, y, f = '#b06a3e') => { let d = ''; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], L1 = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(1, Math.round(L1 / 2.4)); for (let j = 0; j < n; j++) { const a = A[0] + (B[0] - A[0]) * j / n, b = A[1] + (B[1] - A[1]) * j / n, p0 = P3(a, b, y), p1 = P3(a, b, y + 1.0); d += `M${q(p0[0])} ${q(p0[1])}L${q(p1[0])} ${q(p1[1])}`; } } return SL(d, f, 2.6) + SL(d, '#e0a070', 1, op(0.6) + ' transform="translate(-0.7 0)"'); };
  // 墳丘：段ごとに斜面（葺石）→ 平坦面 → 埴輪
  const LD = (() => { const v = [-0.75, 0.6, 0.3], l = Math.hypot(...v); return v.map(x => x / l); })();
  const TI = [[0, 10, 0, 7], [13, 23, 7, 14], [26, 36, 14, 21]];
  const lit = '#e2dccb', dk = '#7e786a';
  const shade = t => { const c1 = [0x7e, 0x78, 0x6a], c2 = [0xe2, 0xdc, 0xcb]; return '#' + c1.map((v, i) => Math.round(v + (c2[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  let mound = '', stones = '';
  TI.forEach(([ob, ot, yb, yt], ti) => {
    const bo = outline(ob), to = outline(ot), n = bo.length;
    const quads = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, A = W(...bo[i], yb), B = W(...bo[j], yb), Cc = W(...to[j], yt), D = W(...to[i], yt);
      const e = [B[0] - A[0], B[2] - A[2]], out = [e[1], 0, -e[0]];
      let nn = cross(sub(B, A), sub(D, A)); if (dot(nn, out) < 0) nn = nn.map(v => -v);
      if (dot(nn, sub(CAM, A)) <= 0) continue;
      const l = Math.hypot(...nn), sh = Math.max(0, dot(nn.map(v => v / l), LD));
      quads.push([dep(...A) + dep(...Cc), [A, B, Cc, D].map(v => pr(...v)), shade(0.12 + 0.88 * sh)]);
    }
    quads.sort((a, b) => b[0] - a[0]);
    const all = quads.map(qd => 'M' + pp(qd[1]) + 'Z').join('');
    mound += quads.map(qd => pg(qd[1], qd[2], ` stroke="${qd[2]}" stroke-width="0.8"`)).join('') + P(all, id('fk'));
    mound += poly2(to, yt, ti === 2 ? id('tp') : '#b8a878') + poly2(to, yt, '#000', op(0.0));
    mound += hani(to.filter((_, i) => i % 1 === 0), yt);
  });
  s += mound;
  // 堤の上の人（小さな影）
  s += [[-30, 1], [-22, 1], [60, -1]].map(([a, sd], i) => { const b = sd * (B1 + 31), pt = P3(a, b, 1.5); return fig(pt[0], pt[1], 12, '#3a3632', i % 2); }).join('');
  s += birds([[540, 260, 0.8], [566, 248, 0.7], [590, 266, 0.6]], '#3a3a40');
  return s;
}
HD['kofun'] = {
  name: '古墳',
  o: {
    hz: 110, seed: 28, clouds: false, sunAt: [200, 50],
    defs: u => lgu(`${u}hz2`, 0, 60, 0, 120, [[0, '#dfe8e8', 0.6], [1, '#dfe8e8', 0]]) + lgu(`${u}gnd`, 0, 60, 0, 900, [[0, '#a9b68a'], [0.3, '#9fb27a'], [1, '#86a062']]) +
      lgu(`${u}mw`, 0, 200, 0, 900, [[0, '#8fb0bc'], [0.5, '#6f98a8'], [1, '#4f7a8c']]) +
      lgu(`${u}tp`, 0, 300, 0, 600, [[0, '#c4b484'], [1, '#b0a070']]) +
      pat(`${u}fk`, 23, 17, E(3, 3, 2.6, 1.7, '#4e483e', op(0.3)) + E(11, 2.5, 2, 1.4, '#4e483e', op(0.22)) + E(18.5, 4.5, 2.8, 1.8, '#4e483e', op(0.3)) + E(6.5, 9.5, 2.4, 1.5, '#4e483e', op(0.26)) + E(15, 11, 3, 1.9, '#4e483e', op(0.3)) + E(3, 15, 2.2, 1.4, '#4e483e', op(0.22)) + E(20.5, 14.5, 2, 1.3, '#4e483e', op(0.25)) + E(10.5, 14.5, 1.6, 1, '#fff', op(0.3)) + E(2.4, 2.2, 1.2, 0.7, '#fff', op(0.3)) + E(14.3, 10.2, 1.4, 0.8, '#fff', op(0.3)) + E(18, 3.6, 1.3, 0.8, '#fff', op(0.25))),
  },
  draw: kofunScene,
};
