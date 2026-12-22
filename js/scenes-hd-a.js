// 描き込みを増やした場面（同じIDの場面を上書きする）。部品は js/scenes-kit.js。
// HD[id] = { name, o, draw }（o は frame のオプション、draw(u) は本体のSVG文字列を返す）
// この組：会議の広間・議事堂・摩天楼・工場・近代の港・橋。透視図は簡単な3D投影（pj）で描く。
import * as K from './scenes-kit.js';
export const HD = {};
const { R, P, C, E, L, G, rep, op, q, rnd } = K;

/* ---------- この組の部品 ---------- */
// 透視投影：f は焦点距離（px）、(cx, cy) は消失点、eye は目の高さ（m）、xo は目の横位置
const pj = (f, cx, cy, eye, xo = 0) => (x, y, z) => [cx + f * (x - xo) / z, cy + f * (eye - y) / z];
const pts = a => a.map(p => q(p[0]) + ' ' + q(p[1])).join('L');
const poly = (a, f, x = '') => P('M' + pts(a) + 'Z', f, x);
const line = a => 'M' + pts(a);
// グラデーション（座標は 0..1、stops は [offset, color, opacity?]）
const st = s => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
const gl = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st(s)}</linearGradient>`;
const gu = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${q(x1)}" y1="${q(y1)}" x2="${q(x2)}" y2="${q(y2)}">${st(s)}</linearGradient>`;
const gr = (id, s, a = '') => `<radialGradient id="${id}"${a}>${st(s)}</radialGradient>`;
const blur = (id, d) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
// 小さな人影（h は身長の px、k で姿勢を変える。顔は描かない）
function fig(x, y, h, f, k = 0) {
  const s = h / 36, w = rnd(k * 3.1 + 1), lean = (rnd(k + 7) - 0.5) * 1.6 * s;
  const sh = y - 27 * s, hip = y - 14 * s;
  let d = `M${q(x - 4.6 * s + lean)} ${q(sh + 1.5 * s)}Q${q(x + lean)} ${q(sh - 1.6 * s)} ${q(x + 4.6 * s + lean)} ${q(sh + 1.5 * s)}L${q(x + 4.4 * s)} ${q(hip)}L${q(x - 4.4 * s)} ${q(hip)}Z`;
  if (w > 0.55) d += `M${q(x - 3.4 * s)} ${q(hip - 1)}L${q(x - 6.5 * s)} ${q(y)}H${q(x - 4.3 * s)}L${q(x)} ${q(hip + 5 * s)}L${q(x + 4.3 * s)} ${q(y)}H${q(x + 6.4 * s)}L${q(x + 3.4 * s)} ${q(hip - 1)}Z`;
  else d += `M${q(x - 3.8 * s)} ${q(hip - 1)}L${q(x - 3.2 * s)} ${q(y)}H${q(x - 0.6 * s)}L${q(x)} ${q(hip + 4 * s)}L${q(x + 0.6 * s)} ${q(y)}H${q(x + 3.2 * s)}L${q(x + 3.8 * s)} ${q(hip - 1)}Z`;
  if (rnd(k + 11) > 0.7) d += `M${q(x - 5.2 * s)} ${q(sh + 3 * s)}L${q(x - 6.4 * s)} ${q(y - 3 * s)}L${q(x - 3.6 * s)} ${q(y - 3 * s)}L${q(x - 2.4 * s)} ${q(hip)}Z`; // 長い上着
  return P(d, f) + C(x + lean, sh - 4.4 * s, 3.3 * s, f);
}
// 人の群れ（影付き）：list は [x, y, h]、sd は影の向き（+で右へ）
const crowd = (list, f, sd = -1, sc = 'rgba(30,26,22,.28)') => list.map(([x, y, h], i) =>
  E(x + sd * h * 0.32, y, h * 0.34, h * 0.06, sc) + fig(x, y, h, f, x * 0.37 + i)).join('');
// 鳥（遠くのカモメ・ハト）
const birds = (list, c = '#4a4a4a') => P(list.map(([x, y, s]) => `M${q(x - 12 * s)} ${q(y)}Q${q(x - 6 * s)} ${q(y - 7 * s)} ${q(x)} ${q(y)}Q${q(x + 6 * s)} ${q(y - 7 * s)} ${q(x + 12 * s)} ${q(y)}Q${q(x + 6 * s)} ${q(y - 4 * s)} ${q(x)} ${q(y + 1.5 * s)}Q${q(x - 6 * s)} ${q(y - 4 * s)} ${q(x - 12 * s)} ${q(y)}Z`).join(''), c);
// 煙：斜めに流れる重なった丸（明るい側と影の側）
const plume = (x, y, n, dx, dy, c1, c2, r0 = 14, seed = 1) => rep(n, i => {
  const t = i / n, xx = x + dx * i + 10 * (rnd(seed + i) - 0.5) * i, yy = y + dy * i * (1 - t * 0.35), r = r0 + i * r0 * 0.55;
  return C(xx, yy + r * 0.18, r, c2, op((0.55 - t * 0.45).toFixed(2))) + C(xx - r * 0.12, yy - r * 0.08, r * 0.86, c1, op((0.6 - t * 0.5).toFixed(2)));
});

/* ---------- 会議の広間（1636〜2020。電灯・マイク・カメラは描かない） ---------- */
HD['hall-meeting'] = { name: '会議の広間', o: { sky: false }, draw: u => {
  const p = pj(900, 800, 380, 3), Z = 30, W = 8, H = 12, id = s => `url(#${u}${s})`;
  const wins = [[10.4, 12.6], [14.9, 17.1], [19.4, 21.6], [23.9, 26.1]];
  const ray = [0.75, 0.28]; // 窓から入る光の傾き（下がり方・手前への寄り方）
  let d = '<defs>' +
    gl(u + 'bw', 0, 0, 0, 1, [[0, '#b9a684'], [0.25, '#d6c8a9'], [1, '#c9b998']]) +
    gl(u + 'lw', 0, 0, 1, 0, [[0, '#cdbd9b'], [1, '#b6a47f']]) +
    gl(u + 'rw', 0, 0, 1, 0, [[0, '#8f7f63'], [1, '#a59475']]) +
    gl(u + 'ce', 0, 0, 0, 1, [[0, '#a8946e'], [1, '#cbbb98']]) +
    gl(u + 'fl', 0, 0, 0, 1, [[0, '#5a3a28'], [0.5, '#6e4630'], [1, '#4a2e20']]) +
    gl(u + 'cp', 0, 0, 0, 1, [[0, '#5c1f1c'], [1, '#7c2b26']]) +
    gl(u + 'gl', 0, 0, 0, 1, [[0, '#f8f6ee'], [0.55, '#e6eef0'], [1, '#c9d8d6']]) +
    gl(u + 'dr', 0, 0, 1, 0, [[0, '#4f1a1b'], [0.3, '#7d2a2a'], [0.55, '#5a1e1f'], [0.8, '#86302d'], [1, '#4a1718']]) +
    gl(u + 'tb', 0, 0, 1, 0, [[0, '#34503e'], [0.6, '#46664f'], [1, '#55785c']]) +
    gl(u + 'pt', 0, 0, 0, 1, [[0, '#9aa49a'], [0.45, '#c9bb93'], [0.5, '#6b6a4c'], [1, '#2f2a1f']]) +
    gl(u + 'bm', 0, 0, 0, 1, [[0, '#fff4d6', 0.5], [1, '#fff4d6', 0]]) +
    gr(u + 'cg', [[0, '#fff0c0', 0.9], [0.2, '#ffd98a', 0.4], [0.55, '#ffd98a', 0.1], [1, '#ffd98a', 0]]) +
    gr(u + 'wg', [[0, '#fffaf0', 0.55], [1, '#fffaf0', 0]]) +
    blur(u + 'b6', 7) + '</defs>';
  let s = '';
  // 奥の壁
  const bx = x => 800 + 30 * x, by = y => 470 - 30 * y;
  s += R(bx(-W), by(H), 480, 360, id('bw'));
  // 天井（格天井）
  s += poly([p(-W, H, Z), p(W, H, Z), p(W, H, 5), p(-W, H, 5)], id('ce'));
  for (let zi = 0; zi < 6; zi++) for (let xi = 0; xi < 5; xi++) {
    const z0 = 15 + zi * 2.5, x0 = -W + xi * 3.2;
    s += poly([p(x0 + 0.4, H, z0 + 0.35), p(x0 + 2.8, H, z0 + 0.35), p(x0 + 2.8, H, z0 + 2.15), p(x0 + 0.4, H, z0 + 2.15)], '#8f7b58') +
      poly([p(x0 + 0.65, H, z0 + 0.6), p(x0 + 2.55, H, z0 + 0.6), p(x0 + 2.55, H, z0 + 1.9), p(x0 + 0.65, H, z0 + 1.9)], '#a38e68') +
      C(...p(x0 + 1.6, H, z0 + 1.25), 1.6 + 30 / z0, '#c9a55e');
  }
  // 左右の壁
  s += poly([p(-W, 0, Z), p(-W, H, Z), p(-W, H, 4), p(-W, 0, 4)], id('lw')) + poly([p(W, 0, Z), p(W, H, Z), p(W, H, 4), p(W, 0, 4)], id('rw'));
  // 腰板と軒の飾り（左右・奥）
  const band = (x, y0, y1, c) => poly([p(x, y0, Z), p(x, y1, Z), p(x, y1, 4), p(x, y0, 4)], c);
  for (const x of [-W, W]) {
    const dk = x > 0;
    s += band(x, 0, 1.15, dk ? '#3e2a1e' : '#5a3d2a') + band(x, 1.08, 1.2, '#a8884c') +
      band(x, 10.85, 11.2, dk ? '#6e5e44' : '#8c7a58') + band(x, 11.2, 11.45, '#b8954f') + band(x, 11.45, 11.78, dk ? '#a99878' : '#e2d6bc') + band(x, 11.78, 12, '#7a6648');
  }
  s += R(bx(-W), by(1.15), 480, 34.5, '#4e3424') + R(bx(-W), by(1.2), 480, 3.6, '#a8884c') +
    R(bx(-W), by(11.2), 480, 10.5, '#8c7a58') + R(bx(-W), by(11.45), 480, 7.5, '#b8954f') + R(bx(-W), by(11.78), 480, 10, '#e2d6bc') + R(bx(-W), by(12), 480, 6.6, '#7a6648');
  // 柱型（左右の壁）
  const pil = (x, z, lit) => {
    const sx = x < 0 ? 0.28 : -0.28, xf = x + sx;
    return poly([p(x, 0, z), p(x, 10.85, z), p(xf, 10.85, z), p(xf, 0, z)], lit ? '#bfae8c' : '#7d6d52') +
      poly([p(xf, 0, z), p(xf, 10.85, z), p(xf, 10.85, z + 0.8), p(xf, 0, z + 0.8)], lit ? '#e4d8bf' : '#a29174') +
      poly([p(xf, 10.2, z), p(xf, 10.85, z), p(xf, 10.85, z + 0.8), p(xf, 10.2, z + 0.8)], '#b8954f') +
      poly([p(xf, 0, z), p(xf, 0.7, z), p(xf, 0.7, z + 0.8), p(xf, 0, z + 0.8)], lit ? '#a58f6c' : '#6f5f47') +
      L(line([p(xf, 0.9, z + 0.27), p(xf, 9.9, z + 0.27)]) + line([p(xf, 0.9, z + 0.53), p(xf, 9.9, z + 0.53)]), lit ? '#c8b896' : '#8f7f63', 1.2);
  };
  // 左の壁の絵（風景画、金の額）
  wins.forEach(([z1, z2]) => {
    s += poly([p(-W, 3.1, z1), p(-W, 7.9, z1), p(-W, 7.9, z2), p(-W, 3.1, z2)], '#a5833f') +
      poly([p(-W, 3.4, z1 + 0.22), p(-W, 7.6, z1 + 0.22), p(-W, 7.6, z2 - 0.22), p(-W, 3.4, z2 - 0.22)], id('pt')) +
      poly([p(-W, 3.1, z1), p(-W, 3.4, z1 + 0.22), p(-W, 3.4, z2 - 0.22), p(-W, 3.1, z2)], '#6e5527');
  });
  // 右の壁の窓（アーチ・桟・カーテン）
  const arch = (x, z1, z2, y0, yc) => { const r = (z2 - z1) / 2, a = [p(x, y0, z1)]; for (let i = 0; i <= 8; i++) { const t = Math.PI - i * Math.PI / 8; a.push(p(x, yc + r * Math.sin(t), (z1 + z2) / 2 + r * Math.cos(t))); } a.push(p(x, y0, z2)); return a; };
  let glow = '', beams = '', patch = '';
  wins.forEach(([z1, z2]) => {
    s += poly(arch(W + 0.05, z1 - 0.25, z2 + 0.25, 1.35, 7.25), '#8c6c36') + poly(arch(W, z1, z2, 1.6, 7.25), id('gl')) +
      poly([p(W, 1.6, z2), p(W + 0.7, 1.6, z2), p(W + 0.7, 7.25, z2), p(W, 7.25, z2)], '#e9dcbc') +
      L(line([p(W, 1.6, (z1 + z2) / 2), p(W, 8.35, (z1 + z2) / 2)]) + [3.1, 4.6, 6.1, 7.25].map(y => line([p(W, y, z1), p(W, y, z2)])).join(''), '#6d6250', 2.2) +
      poly([p(W - 0.1, 0.15, z1 - 0.75), p(W - 0.1, 9.3, z1 - 0.75), p(W - 0.1, 9.3, z1 + 0.25), p(W - 0.15, 3.4, z1 + 0.05), p(W - 0.1, 0.15, z1 + 0.1)], id('dr')) +
      poly([p(W - 0.1, 0.15, z2 - 0.1), p(W - 0.15, 3.4, z2 - 0.05), p(W - 0.1, 9.3, z2 - 0.25), p(W - 0.1, 9.3, z2 + 0.75), p(W - 0.1, 0.15, z2 + 0.75)], id('dr')) +
      poly([p(W - 0.12, 8.8, z1 - 0.85), p(W - 0.12, 9.6, z1 - 0.85), p(W - 0.12, 9.6, z2 + 0.85), p(W - 0.12, 8.8, z2 + 0.85)], '#6a2223') +
      L(line([p(W - 0.13, 8.85, z1 - 0.85), p(W - 0.13, 8.85, z2 + 0.85)]), '#b8954f', 2);
    const [gx, gy] = p(W, 4.6, (z1 + z2) / 2);
    glow += E(gx, gy, 2600 / z1, 4800 / z1, id('wg'));
    // 床と卓の上の日だまり、光の筋
    const hit = (y, z, y0) => [W - (y - y0) / ray[0], y0, z - ray[1] * (y - y0) / ray[0]];
    const f1 = hit(1.6, z1, 0), f2 = hit(1.6, z2, 0), f3 = hit(7.25, z2, 0), f4 = hit(7.25, z1, 0);
    patch += poly([f1, f2, f3, f4].map(a => p(...a)), '#ffe6b0', op(0.22)) +
      L(line([p(...hit(4.6, z1, 0)), p(...hit(4.6, z2, 0))]) + line([p(...hit(1.6, (z1 + z2) / 2, 0)), p(...hit(7.25, (z1 + z2) / 2, 0))]), '#3a2618', 3, op(0.25));
    beams += poly([p(W, 7.25, z1), p(W, 7.25, z2), p(...f3), p(...f2), p(W, 1.6, z2)], id('bm'), op(0.35));
  });
  for (const z of [9.2, 13.6, 18.1, 22.6, 27.1]) s += pil(-W, z, true) + pil(W, z, false);
  // 奥の壁：柱型・窓・扉・ペディメント・大きな絵
  const bwin = x => { const r = 1.1; let a = `M${bx(x - r)} ${by(1.6)}V${by(7.3)}A${r * 30} ${r * 30} 0 0 1 ${bx(x + r)} ${by(7.3)}V${by(1.6)}Z`; return P(`M${bx(x - r - 0.25)} ${by(1.35)}V${by(7.3)}A${(r + 0.25) * 30} ${(r + 0.25) * 30} 0 0 1 ${bx(x + r + 0.25)} ${by(7.3)}V${by(1.35)}Z`, '#8c6c36') + P(a, id('gl')) +
    L(`M${bx(x)} ${by(1.6)}V${by(8.4)}` + [3.1, 4.6, 6.1, 7.3].map(y => `M${bx(x - r)} ${by(y)}H${bx(x + r)}`).join(''), '#6d6250', 2) +
    R(bx(x - r - 0.8), by(9.3), 33, 274, id('dr')) + R(bx(x + r - 0.25), by(9.3), 33, 274, id('dr')) + R(bx(x - r - 0.9), by(9.6), 3.8 * 30, 24, '#6a2223') + R(bx(x - r - 0.9), by(8.85), 3.8 * 30, 2, '#b8954f'); };
  s += bwin(-5) + bwin(5) + glow.replace(/^/, '') ;
  for (const x of [-7.4, -2.75, 2.05, 6.7]) s += R(bx(x), by(10.85), 21, 9.65 * 30, '#dccfb4') + R(bx(x) + 15, by(10.85), 6, 9.65 * 30, '#bba985') + R(bx(x) - 2, by(10.85), 25, 20, '#b8954f') + R(bx(x) - 2, by(0.7), 25, 21, '#a58f6c');
  s += R(bx(-1.9), by(5.9), 114, 177, '#8c6c36') + R(bx(-1.6), by(5.5), 96, 165, '#3a2418') +
    rep(2, i => rep(3, j => R(bx(-1.45 + i * 1.5), by(5.2 - j * 1.7), 37, 42, '#4c2f20') + R(bx(-1.45 + i * 1.5), by(5.2 - j * 1.7), 37, 3, '#2a180f') + R(bx(-1.45 + i * 1.5) + 35, by(5.2 - j * 1.7), 2, 42, '#6a4a33'))) +
    R(bx(-0.05), by(5.5), 3, 165, '#24150d') +
    P(`M${bx(-2.3)} ${by(6.05)}L${bx(0)} ${by(7.3)}L${bx(2.3)} ${by(6.05)}Z`, '#c9b998') + P(`M${bx(-2.3)} ${by(6.05)}L${bx(0)} ${by(7.3)}L${bx(2.3)} ${by(6.05)}H${bx(2.05)}L${bx(0)} ${by(7.0)}L${bx(-2.05)} ${by(6.05)}Z`, '#e4d8bf') + R(bx(-2.35), by(6.05), 141, 6, '#8f7b58') +
    R(bx(-1.7), by(10.3), 102, 75, '#a5833f') + R(bx(-1.5), by(10.1), 90, 63, id('pt'));
  // 床（板目）とじゅうたん
  s += poly([p(-W, 0, Z), p(W, 0, Z), p(W, 0, 4.4), p(-W, 0, 4.4)], id('fl'));
  let bd = '';
  for (let x = -W; x <= W; x += 0.5) bd += line([p(x, 0, Z), p(x, 0, 4.4)]);
  let bj = '';
  for (let x = -W; x < W; x += 0.5) for (let z = 4.6 + 2.2 * rnd(x * 5 + 3); z < 20; z += 3.4) if (Math.abs(x) > 3.2) bj += line([p(x, 0, z), p(x + 0.5, 0, z)]);
  s += L(bd, '#2f1d13', 0.9, op(0.42)) + L(bj, '#2f1d13', 0.8, op(0.3)) + patch +
    poly([p(-3.2, 0, 29), p(3.2, 0, 29), p(3.2, 0, 4.4), p(-3.2, 0, 4.4)], id('cp')) +
    L(line([p(-2.85, 0, 29), p(-2.85, 0, 4.4)]) + line([p(2.85, 0, 29), p(2.85, 0, 4.4)]), '#b08a4a', 2.4) +
    L(line([p(-2.65, 0, 29), p(-2.65, 0, 4.4)]) + line([p(2.65, 0, 29), p(2.65, 0, 4.4)]), '#3c1412', 1.4);
  s += `<g filter="url(#${u}b6)">${beams}${R(bx(-5.9), by(0), 54, 70, '#f3ead4', op(0.18))}${R(bx(4.1), by(0), 54, 70, '#f3ead4', op(0.18))}</g>`;
  // シャンデリア（ろうそく型）
  const chand = (z, y, k) => {
    const [cx, cy] = p(0, y, z), m = 900 / z;
    let c = L(`M${q(cx)} ${q(cy - 3 * m)}V${q(cy - 0.2 * m)}`, '#5a4a30', 0.05 * m) + C(cx, cy - 0.3 * m, 2.8 * m, id('cg'));
    for (const [ry, rx, n, yy] of [[0.24, 1.05, 12, 0], [0.16, 0.66, 8, 0.55], [0.1, 0.36, 6, 1.0]]) {
      const ring = Array.from({ length: n }, (_, i) => { const a = (i + 0.5) / n * Math.PI * 2, x = cx + Math.cos(a) * rx * m, yv = cy - yy * m + Math.sin(a) * ry * m; return { x, yv, b: Math.sin(a) }; });
      c += E(cx, cy - yy * m, rx * m, ry * m, 'none', ` stroke="#8a6a32" stroke-width="${q(0.05 * m)}"`);
      ring.forEach(o => { c += R(o.x - 0.025 * m, o.yv - 0.2 * m, 0.05 * m, 0.2 * m, '#efe6d0') + C(o.x, o.yv - 0.25 * m, 0.11 * m, '#ffe9a8', op(0.55)) + C(o.x, o.yv - 0.24 * m, 0.035 * m, '#fffbe8') + C(o.x, o.yv + 0.1 * m, 0.025 * m, '#e8eef0', op(0.8)); });
    }
    c += E(cx, cy + 0.15 * m, 0.22 * m, 0.32 * m, '#9a7a3e') + E(cx - 0.06 * m, cy + 0.08 * m, 0.07 * m, 0.16 * m, '#e0c27e') +
      P(`M${q(cx - 0.1 * m)} ${q(cy + 0.45 * m)}Q${q(cx)} ${q(cy + 0.9 * m)} ${q(cx + 0.1 * m)} ${q(cy + 0.45 * m)}Z`, '#8a6a32');
    return c;
  };
  s += chand(27.5, 8.2, 1) + chand(20.5, 8.0, 2);
  // 長い机（緑の布）と床に落ちる影
  const T = 0.78, tz0 = 7.6, tz1 = 25.6, tw = 1.45, so = T / ray[0];
  s += poly([p(-tw - so, 0, tz1 - 0.3), p(tw - so, 0, tz1 - 0.3), p(tw - so, 0, tz0 - 0.3), p(-tw - so, 0, tz0 - 0.3)], '#1a0b08', op(0.32)) + poly([p(-tw, T, tz1), p(tw, T, tz1), p(tw, T, tz0), p(-tw, T, tz0)], id('tb')) +
    poly([p(-tw, T, tz0), p(tw, T, tz0), p(tw, 0.3, tz0), p(-tw, 0.3, tz0)], '#2b4334') +
    poly([p(-tw, 0.3, tz0), p(tw, 0.3, tz0), p(tw, 0.24, tz0), p(-tw, 0.24, tz0)], '#a8884c') +
    poly([p(-tw + 0.2, 0.24, tz0), p(-tw + 0.32, 0.24, tz0), p(-tw + 0.32, 0, tz0), p(-tw + 0.2, 0, tz0)], '#2a180f') + poly([p(tw - 0.32, 0.24, tz0), p(tw - 0.2, 0.24, tz0), p(tw - 0.2, 0, tz0), p(tw - 0.32, 0, tz0)], '#2a180f') +
    L(line([p(-tw, T, tz0), p(tw, T, tz0)]), '#7a9a7e', 1.5) + L(line([p(tw, T, tz0), p(tw, T, tz1)]), '#86a88a', 1.2);
  // 卓の上の日だまり（右寄り）
  wins.forEach(([z1, z2]) => {
    const yA = T + (W - tw) * ray[0], yB = T + (W + 0.4) * ray[0], h = (y, z) => p(W - (y - T) / ray[0], T, z - ray[1] * (y - T) / ray[0]);
    s += poly([h(yA, z1), h(yA, z2), h(Math.min(yB, 7.25), z2), h(Math.min(yB, 7.25), z1)], '#fff0c4', op(0.16));
  });
  // 席（奥から手前へ）：いす・人影・書類
  const seats = [];
  for (let z = 24.4; z > 8.5; z -= 1.75) seats.push(z);
  seats.forEach((z, i) => {
    for (const sd of [-1, 1]) {
      const m = 900 / z, x0 = sd * 1.88, k = i * 2 + (sd > 0 ? 1 : 0), emp = (k === 9 || k === 2 || k === 14);
      // いすの背（内側を向いた赤い布張り）
      const bxp = sd * 2.2;
      s += poly([p(bxp, 0.42, z - 0.26), p(bxp, 1.62, z - 0.26), p(bxp, 1.62, z + 0.26), p(bxp, 0.42, z + 0.26)], '#2e1b12') +
        poly([p(bxp - sd * 0.02, 0.62, z - 0.2), p(bxp - sd * 0.02, 1.5, z - 0.2), p(bxp - sd * 0.02, 1.5, z + 0.2), p(bxp - sd * 0.02, 0.62, z + 0.2)], sd < 0 ? '#8a2e2a' : '#5e1e1c') +
        poly([p(bxp, 0.42, z - 0.26), p(sd * 1.62, 0.46, z - 0.26), p(sd * 1.62, 0.46, z + 0.26), p(bxp, 0.42, z + 0.26)], '#6e2422');
      // 書類と筆記具
      const px = sd * 0.95;
      s += poly([p(px - 0.22, T + 0.01, z - 0.16), p(px + 0.22, T + 0.01, z - 0.2), p(px + 0.24, T + 0.01, z + 0.12), p(px - 0.2, T + 0.01, z + 0.16)], '#ece4d2') +
        (k % 3 === 0 ? C(...p(sd * 0.55, T + 0.05, z), 0.04 * m, '#8a6a32') + C(...p(sd * 0.55, T + 0.07, z), 0.015 * m, '#e8d6a0') : '') + (k % 4 === 1 ? poly([p(px - 0.18, T + 0.02, z - 0.1), p(px + 0.14, T + 0.02, z - 0.12), p(px + 0.15, T + 0.02, z + 0.08), p(px - 0.17, T + 0.02, z + 0.1)], '#5a3a26') : '');
      if (emp) continue;
      // 人影（横向き、顔は描かない）。窓（右）側の縁に淡い光
      const [sx, sy] = p(x0, 0.5, z), dir = -sd, a = 0.03 * rnd(k + 5) + 0.01, hv = 0.62 + 0.06 * rnd(k + 9);
      const tp = (uu, vv) => q(sx + dir * (uu + a * vv) * m) + ' ' + q(sy - vv * m);
      const body = `M${tp(-0.14, 0)}L${tp(-0.16, 0.48)}Q${tp(-0.15, hv)} ${tp(-0.04, hv)}L${tp(0.08, hv - 0.02)}Q${tp(0.15, hv - 0.06)} ${tp(0.14, 0.42)}L${tp(0.27, 0.24)}L${tp(0.56, 0.29)}L${tp(0.58, 0.25)}L${tp(0.24, 0.17)}L${tp(0.36, 0.04)}L${tp(0.36, -0.02)}Z`;
      const head = `M${tp(-0.045, hv - 0.03)}L${tp(-0.04, hv + 0.07)}L${tp(0.06, hv + 0.07)}L${tp(0.065, hv - 0.03)}Z`, [hx, hy] = tp(0.012, hv + 0.15).split(' ').map(Number);
      const sk = k % 5 === 3 ? '#3b3742' : k % 5 === 1 ? '#2f2a26' : '#231d1a';
      s += `<g transform="translate(${q(0.022 * m)} ${q(-0.008 * m)})" fill="#e2c999" opacity="0.75">${P(body, 'inherit')}${P(head, 'inherit')}${C(hx, hy, 0.098 * m, 'inherit')}</g>` + P(body, sk) + P(head, '#1c1714') + C(hx, hy, 0.098 * m, '#1c1714') +
        P(`M${tp(0.03, hv - 0.03)}L${tp(0.1, hv - 0.05)}L${tp(0.09, hv - 0.16)}Z`, '#e8e0cf', op(0.85));
    }
  });
  // 卓の奥の端：議長席と立つ人
  const [ex, ey] = p(0, 0, 27);
  s += poly([p(-0.5, 0.4, 27.2), p(-0.5, 2.1, 27.2), p(0.5, 2.1, 27.2), p(0.5, 0.4, 27.2)], '#3a2418') + poly([p(-0.4, 0.6, 27.15), p(-0.4, 1.95, 27.15), p(0.4, 1.95, 27.15), p(0.4, 0.6, 27.15)], '#7a2826') +
    crowd([[ex - 140, by(0), 52], [ex - 118, by(0), 50], [ex + 128, by(0), 53], [ex + 152, by(0), 49], [ex + 172, by(0), 51]], '#2a2320', 1, 'rgba(20,12,8,.3)');
  // 手前のシャンデリア（画面の上を横切る）と手すり
  s += chand(11.5, 7.9, 3);
  const rail = 836;
  s += R(0, rail + 10, 1600, 90, '#2a1a12', op(0.35)) + rep(41, i => { const x = i * 40 + 6; return P(`M${x} ${rail + 14}h18c-6 10-6 14 0 22c-8 6-8 26 1 38v26h-20v-26c9-12 9-32 1-38c6-8 6-12 0-22z`, '#2c1b12') + R(x + 12, rail + 20, 3, 60, '#5a3a26', op(0.6)); }) +
    R(0, rail, 1600, 16, '#3a2418') + R(0, rail, 1600, 4, '#7a563a');
  return d + s;
} };

// 光の当たる木（右上から光。影は左下）
const ltree = (x, y, s, c = ['#3f5636', '#5b7548', '#7f9663'], trunk = '#4a3a2c') => G(x, y, s,
  E(-30, 0, 60, 8, 'rgba(25,30,20,.3)') + P('M-5 0L-3 -60L-16 -86L-12 -88L0 -68L8 -95L12 -93L4 -60L5 0Z', trunk) +
  C(-26, -92, 40, c[0]) + C(18, -104, 46, c[0]) + C(-6, -132, 40, c[0]) + C(30, -78, 30, c[0]) +
  C(-18, -100, 32, c[1]) + C(22, -112, 36, c[1]) + C(2, -138, 30, c[1]) + C(30, -122, 22, c[2]) + C(12, -146, 18, c[2]) + C(38, -96, 16, c[2]));

// 葉の固まりでできた木（右上が明るい）。pal = [影, 中間, 光]
const ctree = (x, y, h, seed, pal, trunk = '#4a3a2c', n = 11) => {
  const s = h / 100;
  let t = E(x - 28 * s, y, 34 * s, 4 * s, 'rgba(25,30,20,.3)') + P(`M${q(x - 3 * s)} ${y}L${q(x - 2 * s)} ${q(y - 45 * s)}L${q(x - 12 * s)} ${q(y - 62 * s)}L${q(x - 9 * s)} ${q(y - 64 * s)}L${q(x)} ${q(y - 52 * s)}L${q(x + 6 * s)} ${q(y - 68 * s)}L${q(x + 9 * s)} ${q(y - 66 * s)}L${q(x + 3 * s)} ${q(y - 45 * s)}L${q(x + 4 * s)} ${y}Z`, trunk);
  const cl = Array.from({ length: n }, (_, i) => { const a = rnd(seed + i * 3.7) * Math.PI * 2, r = Math.sqrt(rnd(seed + i * 5.1)); return [x + Math.cos(a) * r * 34 * s, y - 64 * s + Math.sin(a) * r * 28 * s, (12 + 9 * rnd(seed + i)) * s]; }).sort((a, b) => a[1] - b[1]);
  t += cl.map(([cx, cy, r]) => C(cx, cy + r * 0.15, r * 1.1, pal[0])).join('');
  t += cl.map(([cx, cy, r]) => C(cx + r * 0.22, cy - r * 0.18, r * 0.78, pal[1]) + (cx > x - 6 * s && cy < y - 66 * s ? C(cx + r * 0.38, cy - r * 0.36, r * 0.42, pal[2]) : '')).join('');
  return t;
};

/* ---------- 議事堂のドーム（1651〜2008。車・電線・街灯は描かない） ---------- */
HD['parliament'] = { name: '議事堂のドーム', o: { ground: 'city', hz: 610, seed: 34, far: 'forest' }, draw: u => {
  const id = s => `url(#${u}${s})`;
  let s = '<defs>' +
    `<pattern id="${u}rs" width="46" height="13" patternUnits="userSpaceOnUse"><rect width="46" height="13" fill="#d9d1bf"/><rect y="11" width="46" height="2" fill="#a99f8a"/><rect x="22" width="2" height="11" fill="#b3a993"/><rect y="0" width="46" height="1.2" fill="#efe9dc"/></pattern>` +
    `<pattern id="${u}ax" width="23" height="14" patternUnits="userSpaceOnUse"><rect width="23" height="14" fill="#e7e0d0"/><rect y="13" width="23" height="1" fill="#cdc4b0"/><rect x="11" y="0" width="1" height="7" fill="#d4cbb8"/><rect x="0" y="7" width="1" height="6" fill="#d4cbb8"/></pattern>` +
    `<pattern id="${u}bl" width="9" height="16" patternUnits="userSpaceOnUse"><rect width="9" height="16" fill="#cfc7b4" fill-opacity="0"/><path d="M2 16v-2q-2-3 0-5q-1-3 1-5h3q2 2 1 5q2 2 0 5v2z" fill="#e6dfcf"/><path d="M5.5 4q2 2 1 5q2 2 0 5v2h-1.6z" fill="#b8af9b"/></pattern>` +
    gl(u + 'co', 0, 0, 1, 0, [[0, '#a69d89'], [0.35, '#d2cab7'], [0.7, '#f3eee3'], [0.88, '#e4ddcc'], [1, '#bdb4a0']]) +
    gl(u + 'dm', 0, 0, 1, 0, [[0, '#a49b88'], [0.3, '#cbc3b0'], [0.68, '#f2ede3'], [0.82, '#e9e3d5'], [1, '#c3baa6']]) +
    gl(u + 'dv', 0, 0, 0, 1, [[0, '#ffffff', 0.25], [0.5, '#ffffff', 0], [1, '#5d5548', 0.25]]) +
    gl(u + 'dr', 0, 0, 1, 0, [[0, '#7c7464'], [0.6, '#a59c88'], [1, '#8a8270']]) +
    gl(u + 'pl', 0, 0, 0, 1, [[0, '#c2b9a6'], [1, '#a39a88']]) +
    gl(u + 'sh', 0, 0, 0, 1, [[0, '#6f6858'], [1, '#8b8371']]) +
    '</defs>';
  // 奥の木立（もやの中）
  s += rep(16, i => { const x = 120 + i * 92 + 30 * rnd(i), y = 640 + 14 * rnd(i + 3), r = 34 + 22 * rnd(i + 5); return C(x, y, r, '#8fa294', op(0.8)) + C(x + r * 0.25, y - r * 0.2, r * 0.7, '#a6b6a6', op(0.7)); });
  // 両翼
  const wing = (x0, x1) => {
    let w = R(x0, 615, x1 - x0, 75, id('rs')) + R(x0 - 3, 610, x1 - x0 + 6, 6, '#ece6d9') + R(x0 - 3, 615, x1 - x0 + 6, 3, '#a89e8a') +
      R(x0, 505, x1 - x0, 106, id('ax')) + R(x0, 462, x1 - x0, 30, '#e3dccb') + R(x0, 462, x1 - x0, 3, '#c9c0ad') +
      R(x0 - 6, 488, x1 - x0 + 12, 8, '#efe9dd') + R(x0 - 6, 496, x1 - x0 + 12, 5, '#cfc6b2') + R(x0 - 4, 501, x1 - x0 + 8, 8, '#a39a87') + R(x0, 509, x1 - x0, 6, '#c6bdaa', op(0.7)) +
      R(x0 - 4, 444, x1 - x0 + 8, 4, '#ece6d9') + R(x0, 448, x1 - x0, 14, id('bl')) + R(x0, 448, x1 - x0, 14, '#000', op(0.04));
    const n = Math.round((x1 - x0) / 60);
    for (let i = 0; i < n; i++) {
      const cx = x0 + (i + 0.5) * (x1 - x0) / n;
      w += R(cx - 13, 528, 26, 58, '#5f6a70') + R(cx - 11, 530, 22, 54, '#7d8a90') + L(`M${q(cx)} 530V584M${q(cx - 11)} 548H${q(cx + 11)}M${q(cx - 11)} 566H${q(cx + 11)}`, '#d8d1c0', 1.6) +
        R(cx - 16, 584, 32, 5, '#efe9dd') + R(cx - 16, 589, 32, 3, '#a89e8a') + R(cx - 16, 525, 32, 3, '#d0c7b4') +
        (i % 2 ? P(`M${q(cx - 19)} 523Q${q(cx)} 507 ${q(cx + 19)} 523Z`, '#ece6d9') : P(`M${q(cx - 19)} 523L${q(cx)} 509L${q(cx + 19)} 523Z`, '#ece6d9')) + R(cx - 19, 523, 38, 4, '#a99f8a') +
        R(cx - 9, 470, 18, 14, '#6c767b') + R(cx - 9, 470, 18, 3, '#4f585d') +
        P(`M${q(cx - 11)} 690V650A11 11 0 0 1 ${q(cx + 11)} 650V690Z`, '#5b6469') + P(`M${q(cx - 11)} 650A11 11 0 0 1 ${q(cx + 11)} 650H${q(cx + 7)}A7 7 0 0 0 ${q(cx - 7)} 650Z`, '#e9e3d6') + R(cx - 11, 650, 3, 40, '#3e464a', op(0.5));
    }
    return w;
  };
  s += wing(250, 630) + wing(970, 1350);
  // 端の張り出し（右の光で内側の側面が明るい/暗い）
  const pav = (x0, x1, side) => R(x0, 615, x1 - x0, 75, id('rs')) + R(x0, 500, x1 - x0, 115, '#ebe5d8') + R(x0, 455, x1 - x0, 38, '#e3dccb') +
    R(x0 - 6, 482, x1 - x0 + 12, 8, '#f1ece1') + R(x0 - 4, 490, x1 - x0 + 8, 7, '#a39a87') + P(`M${x0 - 6} 455L${(x0 + x1) / 2} 422L${x1 + 6} 455Z`, '#efe9dd') + P(`M${x0 + 10} 452L${(x0 + x1) / 2} 430L${x1 - 10} 452Z`, '#cfc6b3') + R(x0 - 6, 452, x1 - x0 + 12, 5, '#b3aa96') +
    rep(2, i => R(x0 + 12 + i * (x1 - x0 - 36), 512, 12, 100, id('co'))) + R((x0 + x1) / 2 - 15, 525, 30, 64, '#5f6a70') + R((x0 + x1) / 2 - 13, 527, 26, 60, '#7d8a90') +
    (side > 0 ? R(x1, 455, 10, 235, '#f4f0e7') : R(x0 - 10, 455, 10, 235, '#a49b88')) +
    L(`M${(x0 + x1) / 2} 422V350`, '#4b4a48', 2.5) + P(`M${(x0 + x1) / 2 + 1} 352q14 -4 26 2t26 0v20q-14 4 -26 -1t-26 1z`, '#8a3b33') + P(`M${(x0 + x1) / 2 + 27} 354q14 4 26 0v20q-14 4 -26 -1z`, '#6d2c27');
  s += pav(200, 290, 1) + pav(1310, 1400, -1);
  s += P('M580 432L620 420V690H580Z', '#3b372f', op(0.22)) + P('M1262 470L1300 455V690H1262Z', '#3b372f', op(0.2));
  // 中央：ドーム
  const dcx = 800;
  s += R(660, 398, 280, 30, '#ddd6c5') + R(654, 394, 292, 6, '#efe9dd') +
    R(672, 300, 256, 98, id('dr'));
  for (let i = 0; i < 15; i++) {
    const t = -Math.PI / 2 + (i + 0.5) * Math.PI / 15, sx = Math.sin(t), cw = 12 * Math.cos(t) + 3, x = dcx + 128 * sx, lum = 0.5 + 0.5 * sx;
    if (i % 2 === 0) s += R(x - 4, 326, 8, 40, '#3e4246', op(0.75)) + P(`M${q(x - 4)} 326a4 4 0 0 1 8 0z`, '#3e4246', op(0.75));
    s += R(x - cw / 2, 304, cw, 94, id('co'), op(0.6 + 0.4 * lum)) + R(x - cw / 2 - 1.5, 302, cw + 3, 5, '#e9e3d6') + R(x - cw / 2 - 1, 393, cw + 2, 5, '#cfc6b2');
  }
  s += R(664, 284, 272, 18, '#e8e2d4') + R(664, 298, 272, 4, '#b2a994') + R(668, 270, 264, 14, '#ddd6c5') + R(672, 270, 256, 14, id('bl'));
  s += P(`M682 270C682 190 730 138 800 122C870 138 918 190 918 270Z`, id('dm')) + P(`M682 270C682 190 730 138 800 122C870 138 918 190 918 270Z`, id('dv'));
  let rib = '';
  for (let i = 1; i < 12; i++) { const t = -Math.PI / 2 + i * Math.PI / 12, sx = Math.sin(t); rib += `M${q(dcx + 117 * sx)} 270C${q(dcx + 117 * sx)} ${q(200 - 8 * Math.abs(sx))} ${q(dcx + 70 * sx)} ${q(146 + 6 * Math.abs(sx))} ${q(dcx + 6 * sx)} 124`; }
  s += L(rib, '#9a917e', 1.6, op(0.7)) + L(rib, '#fffaf0', 0.8, ' transform="translate(1.6 0)" opacity="0.5"') +
    rep(3, k => rep(9, i => { const t = -Math.PI / 2 + (i + 0.5) * Math.PI / 9, y = 238 - k * 38, rr = 112 - k * 26 - k * k * 6; return E(dcx + rr * Math.sin(t), y, 2.6, 4.2, '#6b6a64', op(0.55 * Math.cos(t) + 0.1)); })) +
    P('M703 262Q800 250 897 262V270H703Z', '#000', op(0.06));
  // 頂塔
  s += R(781, 86, 38, 36, '#e2dbca') + rep(5, i => R(783 + i * 8, 90, 3, 30, i < 2 ? '#a39a87' : '#f2ede3')) + R(777, 84, 46, 5, '#efe9dd') + R(777, 120, 46, 4, '#b8af9b') +
    P('M781 84Q800 58 819 84Z', id('dm')) + R(798, 46, 4, 22, '#bdb4a0') + C(800, 44, 4, '#d8cfb9');
  // 中央の張り出しと柱廊
  s += R(620, 420, 360, 52, '#e1dac9') + R(616, 416, 368, 6, '#efe9dd') +
    R(620, 505, 360, 155, id('sh')) + R(620, 660, 360, 30, '#cfc6b3') + R(620, 660, 360, 3, '#efe9dd') +
    P('M772 660V590A28 28 0 0 1 828 590V660Z', '#2f3336') + P('M772 590A28 28 0 0 1 828 590H820A20 20 0 0 0 780 590Z', '#8b8371') +
    rep(4, i => { const x = i < 2 ? 655 + i * 52 : 875 + (i - 2) * 52; return R(x, 548, 22, 52, '#3f474c') + R(x - 3, 545, 28, 3, '#9a917e'); });
  const cols = [];
  for (let i = 0; i < 8; i++) cols.push(650 + i * 300 / 7);
  cols.forEach(x => { s += P(`M${q(x - 2)} 660L${q(x - 46)} 615V530L${q(x - 2)} 520Z`, '#3b372f', op(0.28)); });
  cols.forEach(x => {
    s += R(x - 15, 652, 30, 8, '#e9e3d6') + R(x - 15, 658, 30, 2, '#a89e8a') + P(`M${q(x - 12)} 652L${q(x - 10.5)} 521H${q(x + 10.5)}L${q(x + 12)} 652Z`, id('co')) +
      L(`M${q(x - 5)} 650V524M${q(x)} 650V524M${q(x + 5)} 650V524`, '#8e8574', 0.8, op(0.35)) +
      P(`M${q(x - 11)} 521Q${q(x - 17)} 512 ${q(x - 15)} 505H${q(x + 15)}Q${q(x + 17)} 512 ${q(x + 11)} 521Z`, '#ddd5c2') + P(`M${q(x - 6)} 519q-4 -6 -1 -11M${q(x + 6)} 519q4 -6 1 -11M${q(x)} 519v-11`, 'none', ' stroke="#a99f8a" stroke-width="1.4"');
  });
  // 梁・ペディメント
  s += R(612, 495, 376, 10, '#e3dccb') + R(612, 482, 376, 13, '#ebe5d8') + R(606, 474, 388, 8, '#f3eee4') + R(606, 482, 388, 3, '#a39a87') +
    rep(48, i => R(608 + i * 8, 476, 4, 5, '#b8af9b')) +
    P('M598 474L800 396L1002 474Z', '#f1ece1') + P('M622 468L800 406L978 468Z', '#cfc6b3') + P('M622 468L800 406L978 468Z', '#000', op(0.05)) +
    P('M700 466q20 -24 40 -8q14 -14 30 -4q10 -16 30 -16q20 0 30 16q16 -10 30 4q20 -16 40 8z', '#bdb4a0') + P('M760 466q10 -20 22 -12q8 -8 18 -10q10 2 18 10q12 -8 22 12z', '#e5dfd1') +
    L('M598 474L800 396L1002 474', '#a39a87', 2, ' transform="translate(0 4)"');
  // 階段（踏み面は明るく、蹴上げは暗く）
  for (let i = 0; i < 9; i++) {
    const y = 660 + i * 6, ww = 190 + i * 7;
    s += R(800 - ww, y, ww * 2, 2.4, '#f0ebe0') + R(800 - ww, y + 2.4, ww * 2, 3.6, '#bcb3a0');
  }
  s += P('M602 660H610V714L562 714Z', '#d9d1bf') + P('M990 660H998L1038 714H990Z', '#b5ac98') + R(560, 714, 480, 5, '#9a917e', op(0.5));
  // 広場（石畳）
  s += R(0, 690, 1600, 210, id('pl')) + R(560, 714, 480, 4, '#8f8775', op(0.5));
  let pv = '';
  for (let i = -16; i <= 16; i++) pv += `M${q(800 + i * 35)} 692L${q(800 + i * 140)} 900`;
  for (let j = 0; j < 9; j++) { const y = 692 + 208 * Math.pow(j / 9, 1.6); pv += `M0 ${q(y)}H1600`; }
  s += L(pv, '#8a816e', 1, op(0.45)) + R(0, 690, 1600, 4, '#6f6858', op(0.35));
  // 台座の像（両脇）
  const statue = (x, fl) => R(x - 24, 640, 48, 62, '#d6cebb') + R(x - 24, 640, 14, 62, '#b6ad99') + R(x - 28, 636, 56, 6, '#ece6d9') + R(x - 28, 698, 56, 6, '#bdb4a0') +
    G(x - 32, 636, 0.62, P('M8 0L12 -50Q4 -72 18 -82Q56 -92 96 -84L112 -110Q118 -118 128 -114L134 -100L124 -96L114 -76Q110 -60 102 -52L100 0H93L90 -48H40L32 0H25L25 -46L17 0ZM62 -90L66 -126Q74 -134 84 -126L88 -92Z', '#5d6b66') + C(76, -140, 9, '#5d6b66') + P('M60 -88L84 -88L80 -60L64 -60Z', '#4a5753'), fl) +
    E(x - 40, 702, 40, 5, 'rgba(40,36,30,.3)');
  s += statue(500, false) + statue(1100, true);
  // 並木（透視図：遠いほど小さく、かすむ）
  const pal = [['#2f4029', '#4b6340', '#76905d'], ['#3d5136', '#5a7149', '#82996a'], ['#52654b', '#6f8460', '#94a77e'], ['#66786a', '#80927a', '#a2b195']];
  [142, 118, 96, 78].forEach((z, i) => { for (const sd of [-1, 1]) s += ctree(800 + sd * 900 * 62 / z, 610 + 900 * 13.3 / z, 900 * 17 / z, z + sd, pal[3 - i], '#3e3226', 15); });
  // 人の群れと鳩
  s += crowd([[700, 735, 26], [716, 738, 25], [880, 731, 25], [905, 740, 27], [925, 737, 24], [560, 760, 29], [574, 763, 28], [1060, 772, 30], [1076, 768, 28], [1092, 775, 29], [390, 800, 34], [410, 806, 33], [1230, 812, 34], [640, 840, 38], [1180, 860, 40], [745, 770, 30], [760, 773, 29], [985, 705, 22], [1000, 708, 22], [600, 712, 22], [300, 745, 27], [1320, 738, 27], [952, 668, 18], [968, 664, 17], [650, 670, 17], [820, 690, 19]], '#353a3d', -1) +
    rep(14, i => E(830 + 80 * rnd(i) + i * 6, 790 + 20 * rnd(i + 3), 3, 2, '#4d4d4f') + C(833 + 80 * rnd(i) + i * 6, 788 + 20 * rnd(i + 3), 1.6, '#4d4d4f')) +
    birds([[420, 200, 0.7], [452, 188, 0.6], [475, 210, 0.65], [1150, 300, 0.5], [1175, 288, 0.55]], '#55575a');
  return s;
} };

// 木の影絵（夜・逆光用）。h は高さ px
const stree = (x, y, h, seed, f) => {
  const s = h / 100;
  return P(`M${q(x - 3 * s)} ${y}L${q(x - 2 * s)} ${q(y - 40 * s)}L${q(x - 14 * s)} ${q(y - 58 * s)}L${q(x - 11 * s)} ${q(y - 60 * s)}L${q(x)} ${q(y - 48 * s)}L${q(x + 9 * s)} ${q(y - 63 * s)}L${q(x + 12 * s)} ${q(y - 61 * s)}L${q(x + 3 * s)} ${q(y - 40 * s)}L${q(x + 4 * s)} ${y}Z`, f) +
    rep(20, i => { const a = rnd(seed + i * 2.3) * Math.PI * 2, r = Math.sqrt(rnd(seed + i * 4.1)); return C(x + Math.cos(a) * r * 40 * s, y - 72 * s + Math.sin(a) * r * 26 * s, (9 + 9 * rnd(seed + i)) * s, f); });
};

/* ---------- 摩天楼（1900〜2020。石造りの高層ビルの夜景。ガラスの塔・ネオン・航空機は描かない） ---------- */
HD['skyscraper'] = { name: '摩天楼', o: { time: 'night', ground: 'city', hz: 760, seed: 37 }, draw: u => {
  const id = s => `url(#${u}${s})`;
  // 窓の模様（タイルの中で点いている窓をばらつかせる）
  const wpat = (nm, tw, th, cw, chh, gx, gy, lit, dark, seed) => {
    let t = '';
    for (let j = 0; j * gy < th; j++) for (let i = 0; i * gx < tw; i++) {
      const r = rnd(seed + i * 7.3 + j * 13.1), x = i * gx + (gx - cw) / 2, y = j * gy + (gy - chh) / 2;
      if (r < lit) { const c = ['#f7d68e', '#f2c477', '#fbe6b4', '#e9b866', '#d9e0ea'][Math.floor(rnd(seed + i + j * 3) * 5)]; t += R(x, y, cw, chh, c, op((0.7 + 0.3 * rnd(seed + i * 3 + j)).toFixed(2))); }
      else if (dark) t += R(x, y, cw, chh, dark);
    }
    return `<pattern id="${u}${nm}" width="${tw}" height="${th}" patternUnits="userSpaceOnUse">${t}</pattern>`;
  };
  let s = '<defs>' + wpat('wa', 64, 60, 2.6, 3.6, 8, 7.5, 0.34, null, 3) + wpat('wb', 96, 90, 4, 6, 12, 15, 0.42, '#252c40', 9) + wpat('wc', 150, 132, 7, 11, 21.4, 26.4, 0.5, '#20263a', 21) +
    gl(u + 'cg', 0, 0, 0, 1, [[0, '#d99a5a', 0], [0.5, '#c98a58', 0.35], [1, '#f4b276', 0.8]]) +
    gl(u + 'fl', 0, 0, 0, 1, [[0, '#ffd9a0', 0.75], [0.35, '#f0b878', 0.45], [1, '#e8a868', 0]]) +
    gl(u + 'st', 0, 0, 0, 1, [[0, '#ffcf8a', 0], [1, '#ffcf8a', 0.5]]) +
    gl(u + 'tf', 0, 0, 1, 0, [[0, '#1c2233'], [1, '#262e44']]) +
    gl(u + 'tl', 0, 0, 1, 0, [[0, '#33405c'], [1, '#3c4a68']]) +
    gl(u + 'td', 0, 0, 1, 0, [[0, '#141927'], [1, '#1a2030']]) +
    gr(u + 'lg', [[0, '#fff2c8', 0.95], [0.12, '#ffd890', 0.55], [0.4, '#ffc870', 0.16], [1, '#ffc870', 0]]) +
    gl(u + 'mi', 0, 0, 0, 1, [[0, '#8a7a86', 0], [0.7, '#9a8478', 0.22], [1, '#9a8478', 0.05]]) +
    blur(u + 'b4', 4) + '</defs>';
  // 地平線の街あかり（たそがれの名残）
  s += R(0, 260, 1600, 520, id('cg'));
  // 遠くの塔（かすんで低いコントラスト）
  const farB = [[20, 520, 90], [120, 470, 70], [200, 545, 100], [330, 430, 60], [420, 505, 80], [640, 455, 70], [760, 520, 90], [990, 470, 60], [1080, 520, 110], [1210, 440, 70], [1300, 500, 90], [1420, 455, 80], [1510, 520, 90]];
  s += farB.map(([x, y, w], i) => R(x, y, w, 300, '#303954') + R(x, y, w, 300, id('wa'), op(0.85)) + (i % 3 === 0 ? P(`M${x + w * 0.3} ${y}L${x + w / 2} ${y - 40}L${x + w * 0.7} ${y}Z`, '#2c3450') : '')).join('') + R(0, 420, 1600, 380, '#c98a58', op(0.12));
  // 主役の塔（後退する段・照らされた頂部・尖塔）
  const tower = (tiers, spire, side, flood) => {
    let t = '';
    tiers.forEach(([x0, x1, y], k) => {
      const bot = k === 0 ? 820 : tiers[k - 1][2], w = x1 - x0, sw = Math.max(5, w * 0.14);
      t += R(x0, y, w, bot - y + 2, id('tf')) + R(x0, y, w, bot - y + 2, id(w > 110 ? 'wc' : 'wb'), op(0.95)) +
        (side > 0 ? R(x1, y + sw * 0.25, sw, bot - y, id('tl')) + R(x1, y + sw * 0.25, sw, bot - y, id('wb'), op(0.5)) : R(x0 - sw, y + sw * 0.25, sw, bot - y, id('td')) + R(x0 - sw, y + sw * 0.25, sw, bot - y, id('wb'), op(0.4))) +
        R(x0 - 2, y - 3, w + 4, 5, '#3a4560') + R(x0 - 2, y + 2, w + 4, 2, '#0f1320');
      t += rep(3, i => { const yy = y + (bot - y) * rnd(x0 + i * 3 + k), hh = 14 + 30 * rnd(x0 * 2 + i); return R(x0, yy, w, Math.min(hh, bot - yy), '#1b2131', op(0.75)); });
      // 縦の柱型（石の縦線）
      t += L(rep(Math.floor(w / 14), i => `M${q(x0 + 7 + i * 14)} ${y + 4}V${bot}`), '#151a28', 1.6, op(0.55));
    });
    const [sx0, sx1, sy] = tiers[tiers.length - 1];
    if (flood) t += R(sx0 - 4, sy - 2, sx1 - sx0 + 8, flood, id('fl'));
    if (spire) {
      const cx = (sx0 + sx1) / 2, hw = (sx1 - sx0) / 2;
      t += P(`M${q(cx - hw * 0.8)} ${sy}L${q(cx - hw * 0.55)} ${sy - spire * 0.35}L${q(cx - hw * 0.3)} ${sy - spire * 0.62}L${cx} ${sy - spire}L${q(cx + hw * 0.3)} ${sy - spire * 0.62}L${q(cx + hw * 0.55)} ${sy - spire * 0.35}L${q(cx + hw * 0.8)} ${sy}Z`, '#2a3148') +
        P(`M${cx} ${sy - spire}L${q(cx + hw * 0.3)} ${sy - spire * 0.62}L${q(cx + hw * 0.55)} ${sy - spire * 0.35}L${q(cx + hw * 0.8)} ${sy}H${cx}Z`, '#e7b877', op(0.55)) +
        rep(4, i => R(cx - hw * (0.5 - i * 0.1) - 2, sy - spire * (0.12 + i * 0.16), 4, 8, '#ffe2a6', op(0.8)));
    }
    return t;
  };
  s += tower([[300, 420, 360], [318, 402, 322], [336, 384, 292]], 50, 1, 40) +
    tower([[1180, 1320, 320], [1200, 1300, 270], [1222, 1278, 232]], 0, -1, 60) + P('M1222 232L1250 186L1278 232Z', '#2a3148') + P('M1250 186L1278 232H1250Z', '#d9a86a', op(0.5)) +
    tower([[960, 1100, 250], [978, 1082, 200], [996, 1064, 165], [1012, 1048, 138]], 70, -1, 55) +
    tower([[560, 720, 190], [582, 698, 150], [604, 676, 118], [622, 658, 92]], 120, 1, 70) +
    tower([[740, 900, 300], [760, 880, 262]], 0, 1, 30) + R(782, 236, 76, 26, '#232a3d') + P('M782 236Q820 200 858 236Z', '#2a3148') + P('M820 218Q850 222 858 236H820Z', '#d9a86a', op(0.45)) +
    tower([[430, 560, 430]], 0, 1, 0) + tower([[1100, 1190, 400]], 0, -1, 0) + tower([[150, 290, 470]], 0, 1, 0) + tower([[1330, 1480, 450]], 0, -1, 0);
  s += R(0, 420, 1600, 260, id('mi'));
  // 通りから立ちのぼる光
  s += `<g filter="url(#${u}b4)">` + [[424, 30], [552, 24], [728, 26], [906, 22], [1104, 26], [1324, 30]].map(([x, w]) => R(x - w / 2, 520, w, 260, id('st'))).join('') + '</g>';
  // 手前の街区（10〜16階、屋上の給水塔・湯気）
  const blk = (x0, x1, y, kind) => {
    let b = R(x0, y, x1 - x0, 800 - y, kind ? '#1a1f2e' : '#20263a') + R(x0, y, x1 - x0, 800 - y, id('wc')) + R(x0 - 3, y - 6, x1 - x0 + 6, 8, '#2b3349') + R(x0 - 3, y + 2, x1 - x0 + 6, 3, '#0e121c') +
      L(rep(Math.floor((800 - y) / 26.4), i => `M${x0} ${q(y + 26.4 * (i + 1) - 3)}H${x1}`), '#151a28', 1.4, op(0.6)) +
      rep(3, i => { const yy = y + 10 + (790 - y) * rnd(x0 + i * 5), hh = 20 + 40 * rnd(x0 + i); return R(x0, yy, x1 - x0, Math.min(hh, 800 - yy), '#171c29', op(0.7)); }) + R(x0, 700, x1 - x0, 100, id('st'), op(0.5));
    return b;
  };
  const wt = (x, y, sc) => G(x, y, sc, L('M-12 0L-10 -24M12 0L10 -24M-11 -10H11M-12 0L12 -24M12 0L-12 -24', '#2a2f3c', 1.6) + R(-13, -52, 26, 28, '#3a3532') + L('M-13 -46H13M-13 -38H13M-13 -30H13', '#26221f', 1.2) + P('M-15 -52L0 -66L15 -52Z', '#2d2a28') + R(4, -52, 9, 28, '#4a4440', op(0.6)));
  s += blk(100, 300, 600) + blk(300, 520, 640, 1) + blk(520, 700, 590) + blk(700, 860, 655, 1) + blk(860, 1060, 610) + blk(1060, 1260, 660, 1) + blk(1260, 1500, 585) + blk(-20, 100, 650, 1) + blk(1500, 1620, 640, 1) +
    wt(160, 594, 1.1) + wt(560, 584, 1) + wt(640, 584, 0.9) + wt(1320, 579, 1.1) + wt(940, 604, 1) + wt(390, 634, 0.9);
  s += `<g filter="url(#${u}b4)">` + plume(1400, 570, 6, -14, -26, '#c8b8a8', '#7a6e72', 10, 3) + plume(760, 645, 5, -12, -22, '#c0b2a4', '#6e6670', 9, 8) + '</g>';
  // 手前：石の欄干・街灯・後ろ姿の二人・公園の木
  s += R(0, 790, 1600, 110, '#121622') +
    rep(40, i => { const x = i * 41 + 4; return P(`M${x} 808h20c-7 9-7 13 0 20c-9 6-9 24 1 34v22h-22v-22c10-10 10-28 1-34c7-7 7-11 0-20z`, '#1a1e2b') + R(x + 15, 812, 3, 50, '#2c3348', op(0.6)); }) +
    R(0, 784, 1600, 24, '#22283a') + R(0, 784, 1600, 4, '#4a536c') + R(0, 806, 1600, 4, '#0c0f18');
  const lamp = x => R(x - 5, 640, 10, 146, '#151821') + R(x - 9, 760, 18, 26, '#151821') + R(x - 2, 640, 3, 146, '#3a4256') + P(`M${x - 14} 636L${x - 10} 612H${x + 10}L${x + 14} 636Z`, '#ffe6b0') + P(`M${x - 16} 612L${x} 598L${x + 16} 612Z`, '#151821') + R(x - 16, 636, 32, 5, '#151821');
  const glow = C(1210, 622, 150, id('lg')) + P('M1196 636L1199 614H1221L1224 636Z', '#fff4d0') + C(1210, 625, 26, '#fff0c0', op(0.35));
  s += lamp(1210) +
    fig(1015, 786, 52, '#0e1119', 4) + fig(1040, 786, 50, '#0e1119', 8) +
    stree(110, 800, 230, 5, '#0e130f') + stree(1530, 805, 200, 9, '#101511');
  return [s, glow];
} };

/* ---------- 工場の煙突（1851〜1994。朝日、れんがの紡績工場と引き込み線。馬車・自動車・電線は描かない） ---------- */
HD['factory'] = { name: '工場の煙突', o: { time: 'morning', ground: 'dirt', far: 'hills', hz: 700, seed: 32 }, draw: u => {
  const id = s => `url(#${u}${s})`;
  const bk = (nm, base, mort, lite, tf = '') => `<pattern id="${u}${nm}" width="26" height="11" patternUnits="userSpaceOnUse"${tf}><rect width="26" height="11" fill="${base}"/><path d="M0 0.5H26M0 6H26M7 0.5V6M20 6V11" stroke="${mort}" stroke-width="1"/><rect x="9" y="1.5" width="8" height="3.6" fill="${lite}" opacity=".35"/><rect x="0" y="7" width="6" height="3.6" fill="${lite}" opacity=".25"/></pattern>`;
  let s = '<defs>' + bk('bf', '#8a4c3a', '#6b3a2c', '#a8604a') + bk('bg', '#b8694c', '#8e4c38', '#d68a66', ' patternTransform="skewY(-14)"') + bk('bs', '#6c3a2e', '#552c23', '#80473a') +
    `<pattern id="${u}wp" width="8" height="9" patternUnits="userSpaceOnUse"><rect width="8" height="9" fill="#d9c9a8"/><rect x="1" y="1" width="6" height="7" fill="#3d4448"/></pattern>` +
    gl(u + 'ch', 0, 0, 1, 0, [[0, '#d9876a'], [0.35, '#a85c45'], [1, '#5a3026']]) +
    gl(u + 'hz', 0, 0, 0, 1, [[0, '#a99a8a', 0], [0.6, '#d9b896', 0.28], [1, '#e6c29a', 0.5]]) +
    gl(u + 'rf', 0, 0, 0, 1, [[0, '#5a5a5e'], [1, '#3e3e44']]) +
    gl(u + 'tk', 0, 0, 1, 0, [[0, '#8f8a84'], [0.3, '#6e6a66'], [1, '#3e3c3c']]) +
    gl(u + 'fs', 0, 0, 1, 1, [[0, '#ffd2a8', 0.18], [0.5, '#000', 0], [1, '#1a0c08', 0.3]]) +
    blur(u + 'b5', 5) + '</defs>';
  // 遠くの工場群（かすむ）
  s += rep(9, i => { const x = 20 + i * 180 + 40 * rnd(i), w = 90 + 60 * rnd(i + 2), h = 50 + 50 * rnd(i + 4); return (i > 1 && i < 6 ? '' : R(x, 700 - h, w, h, '#9a8f8a') + rep(3, k => P(`M${x + k * w / 3} ${700 - h}l${w / 6} -14l${w / 6} 14z`, '#9a8f8a'))); }) +
    [[120, 440, 9], [250, 500, 7], [1420, 420, 10], [1530, 470, 8]].map(([x, y, w]) => P(`M${x - w} 700L${x - w * 0.7} ${y}H${x + w * 0.7}L${x + w} 700Z`, '#8f8580')).join('');
  // 煙（ぼかし）：遠い煙突と主役の煙突
  let sm = plume(120, 430, 9, 34, -16, '#e8d8c4', '#a09490', 10, 2) + plume(1420, 410, 8, 36, -14, '#e6d6c2', '#9c908c', 10, 5) + plume(250, 492, 6, 30, -10, '#e8d8c4', '#a09490', 8, 7);
  sm += plume(1146, 92, 13, 40, -6, '#f3e2c8', '#8c7f7c', 15, 11) + plume(560, 138, 11, 38, -5, '#efdcc2', '#8f8480', 12, 13);
  // 水槽のやぐら（左、朝日を背に）
  s += L('M292 700L304 560M348 700L336 560M296 660H344M300 610H340M292 700L340 610M348 700L300 610M300 610L336 560M340 610L304 560', '#4a4644', 4) +
    R(282, 510, 76, 52, id('tk')) + rep(4, i => L(`M282 ${520 + i * 12}H358`, '#2e2c2c', 1.2, op(0.6))) + P('M278 512L320 494L362 512Z', '#3e3c3c') + R(282, 510, 12, 52, '#e2b48a', op(0.35));
  // 工場の本体：妻面（朝日で明るい）と正面
  s += P('M400 708V352L436 300L470 318V708Z', id('bg')) + P('M400 352L436 300L470 318', 'none', ' stroke="#f0b48a" stroke-width="3"') +
    R(470, 330, 600, 378, id('bf')) + P('M462 330L470 296H1070L1078 330Z', id('rf')) + L(rep(14, i => `M${490 + i * 42} 300V328`), '#2e2e34', 1.2, op(0.5)) +
    rep(4, i => R(492 + i * 150, 284, 22, 16, '#5a5a5e') + R(489 + i * 150, 280, 28, 5, '#45454a')) +
    R(466, 322, 608, 10, '#a86a52') + R(466, 330, 608, 4, '#4a271f');
  // 窓（5階×11列、セグメントアーチ、小割りの桟）
  for (let r = 0; r < 5; r++) for (let c = 0; c < 11; c++) {
    const x = 490 + c * 52, y = 352 + r * 64, h = r === 0 ? 42 : 46, lit = rnd(r * 11 + c) > 0.82;
    if (r === 4 && (c === 3 || c === 7)) continue;
    s += P(`M${x - 3} ${y + 6}Q${x + 15} ${y - 4} ${x + 33} ${y + 6}V${y + 10}H${x - 3}Z`, '#6a3a2c') + R(x, y + 6, 30, h, id('wp')) + (lit ? R(x, y + 6, 30, h, '#ffd58a', op(0.35)) : '') + R(x, y + 6, 30, 6, '#1e2224', op(0.35)) + R(x - 3, y + 6 + h, 36, 4, '#c9a88a') + R(x - 3, y + 10 + h, 36, 2, '#4a271f', op(0.6));
  }
  s += rep(12, c => R(484 + c * 52, 340, 4, 360, '#7a4232', op(0.5)));
  // 一階の搬入口
  s += [646, 854].map(x => P(`M${x} 708V650Q${x + 26} 626 ${x + 52} 650V708Z`, '#2c2421') + L(`M${x + 26} 640V708M${x + 4} 660H${x + 48}M${x + 4} 684H${x + 48}`, '#4e3e34', 2) + P(`M${x - 4} 650Q${x + 26} 620 ${x + 56} 650`, 'none', ' stroke="#c9a88a" stroke-width="4"')).join('');
  // 妻面の窓（斜めに並ぶ）
  for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) { const x = 410 + c * 28, y = 360 + r * 64 + (c ? -6 : 0); s += P(`M${x} ${y}L${x + 18} ${y - 4}V${y + 38}L${x} ${y + 42}Z`, '#3d4448') + L(`M${x + 9} ${y - 2}V${y + 40}M${x} ${y + 20}L${x + 18} ${y + 16}`, '#e9c9a0', 1.4) + P(`M${x - 2} ${y + 42}L${x + 20} ${y + 38}V${y + 41}L${x - 2} ${y + 45}Z`, '#e8c3a0'); }
  // 階段塔（屋根より高く）
  s += R(728, 252, 74, 80, id('bf')) + R(718, 252, 10, 80, '#c27454') + P('M714 254L765 210L806 254Z', '#4a4a50') + P('M714 254L765 210L760 254Z', '#6e6a6c') + R(748, 270, 30, 40, '#3d4448') + L('M763 270V310M748 290H778', '#d9c9a8', 1.6) + R(712, 252, 96, 5, '#5a2f24');
  // のこぎり屋根の織布工場（右）
  s += R(1070, 560, 420, 148, id('bs')) + rep(7, i => { const x = 1070 + i * 60; return P(`M${x} 560V522L${x + 60} 560Z`, '#55555a') + P(`M${x} 522L${x + 8} 528V560H${x}Z`, '#b9c0c0', op(0.6)) + L(`M${x + 2} 530V558`, '#5a5f60', 1); }) +
    rep(7, i => R(1084 + i * 60, 600, 30, 60, id('wp'), op(0.85))) + R(1066, 556, 428, 6, '#4a271f');
  // 主役の煙突（左側が朝日で明るい、上の帯飾り）
  s += P('M1112 708L1130 104H1166L1184 708Z', id('ch')) + P('M1112 708L1130 104H1166L1184 708Z', id('bf'), op(0.25)) +
    rep(6, i => { const y = 160 + i * 92, w = 18 + (36 - 18) * (y - 104) / 604; return R(1148 - w - 2, y, 2 * w + 4, 4, '#5a2f24', op(0.6)); }) +
    P('M1122 118L1126 96H1170L1174 118Z', '#6a3529') + R(1120, 92, 56, 8, '#4a271f') + R(1124, 86, 48, 6, '#3a1f18') + R(1124, 100, 12, 18, '#f0a880', op(0.35));
  // 奥のもう一本（屋根の向こう）
  s += P('M546 300L552 142H572L578 300Z', id('ch')) + R(548, 136, 28, 8, '#4a271f');
  s += R(470, 330, 600, 378, id('fs')) + R(400, 690, 1090, 18, '#2a1a14', op(0.35));
  s += `<g filter="url(#${u}b5)">${sm}</g>` + R(0, 0, 1600, 720, id('hz'));
  // 引き込み線と貨車
  let tr = '';
  for (let i = 0; i < 34; i++) { const x = -40 + i * 52; tr += `M${x} 772L${x + 18} 750`; }
  s += P('M0 742Q800 736 1600 748V780Q800 770 0 784Z', '#6e6258', op(0.55)) + L(tr, '#3e3028', 6, op(0.8)) + L('M0 752Q800 744 1600 756M0 770Q800 762 1600 774', '#2e2a28', 3) + L('M0 751Q800 743 1600 755M0 769Q800 761 1600 773', '#b8a89a', 1, op(0.6));
  const wagon = (x, coal) => {
    let w = R(x, 704, 170, 40, '#5a4234') + L(rep(6, i => `M${x} ${710 + i * 6}H${x + 170}`) + rep(5, i => `M${x + 6 + i * 40} 704V744`), '#3a2a22', 1.4) + R(x, 704, 170, 4, '#7a5a46') + R(x, 704, 6, 40, '#c48a64', op(0.5)) +
      R(x - 6, 742, 182, 6, '#2a2220') + C(x + 30, 754, 12, '#1e1a18') + C(x + 140, 754, 12, '#1e1a18') + C(x + 30, 754, 4, '#6a6058') + C(x + 140, 754, 4, '#6a6058') + R(x - 12, 732, 8, 6, '#2a2220') + R(x + 174, 732, 8, 6, '#2a2220');
    if (coal) w += P(`M${x + 4} 704Q${x + 40} 684 ${x + 85} 690Q${x + 130} 682 ${x + 166} 704Z`, '#26221f') + P(`M${x + 30} 696Q${x + 50} 688 ${x + 70} 692`, 'none', ' stroke="#8a8078" stroke-width="2"');
    return w;
  };
  s += wagon(480, 1) + wagon(668, 0) + wagon(856, 1) + E(760, 760, 420, 7, 'rgba(20,14,10,.25)');
  // 人（工場の門へ向かう列、荷車）
  s += crowd([[1210, 736, 30], [1232, 740, 29], [1254, 734, 28], [1300, 742, 31], [1322, 738, 29], [1356, 745, 30], [1390, 740, 28], [1080, 752, 32], [420, 750, 32], [444, 754, 31], [1036, 752, 30]], '#2a2624', 1, 'rgba(30,20,14,.3)') +
    R(1110, 730, 40, 14, '#4a3a2e') + C(1118, 748, 6, '#2a2220') + C(1142, 748, 6, '#2a2220') + L('M1110 734L1094 724', '#2a2220', 2.5);
  // 手前：たる・木箱・水たまり（空を映す）
  s += P('M1040 828Q1120 818 1230 822Q1300 826 1260 834Q1150 842 1060 836Z', '#e9cfae', op(0.4)) + L('M1080 830H1220', '#f6e2c8', 1.5, op(0.5)) +
    R(170, 780, 60, 50, '#5a4030') + L('M170 792H230M170 806H230M170 818H230M200 780V830', '#3e2c22', 1.6) + R(170, 780, 8, 50, '#c88e66', op(0.45)) +
    rep(3, i => { const x = 252 + i * 34, y = 830; return E(x, y - 28, 15, 6, '#4a3226') + R(x - 15, y - 28, 30, 28, '#5e3e2c') + L(`M${x - 15} ${y - 22}H${x + 15}M${x - 15} ${y - 7}H${x + 15}`, '#2a1c14', 2) + R(x - 15, y - 28, 6, 28, '#c88e66', op(0.4)); }) +
    E(240, 832, 110, 8, 'rgba(20,14,10,.3)');
  return s;
} };

/* ---------- 近代の港とクレーン（1954〜2013。岸壁に沿った透視図。コンテナに文字・ロゴは描かない） ---------- */
HD['port-modern'] = { name: '近代の港とクレーン', o: { ground: 'water', hz: 470, far: 'hills', seed: 48 }, draw: u => {
  const id = s => `url(#${u}${s})`, F = 900, p = pj(F, 860, 470, 25, 10);
  const CC = ['#8e5248', '#4f6e80', '#6d7a56', '#a68c52', '#7d8288', '#9c6a50', '#3f5a6e', '#7e4a46', '#bdb8aa', '#5e6e62', '#a39a88'];
  const cc = i => CC[Math.floor(rnd(i) * CC.length)];
  let s = '<defs>' +
    gl(u + 'qy', 0, 0, 0, 1, [[0, '#b9b4aa'], [1, '#8f8a80']]) +
    gl(u + 'hl', 0, 0, 0, 1, [[0, '#506478'], [0.85, '#34465a'], [0.86, '#8a3a2e'], [1, '#6a2a22']]) +
    gl(u + 'rf', 0, 0, 0, 1, [[0, '#1e2a36', 0.55], [1, '#1e2a36', 0]]) +
    gl(u + 'hz', 0, 0, 0, 1, [[0, '#dfe6e6', 0], [1, '#dfe6e6', 0.55]]) +
    '</defs>';
  // 遠くの港（かすんだクレーン）
  const craneT = (c, lw = 1) => {
    const leg = `M2 -3V-42M30 -3V-42M2 -20H30M2 -3L30 -20M30 -3L2 -20M2 -42L12 -62L30 -42`;
    let truss = `M-52 -40H48M-52 -44H48`;
    for (let x = -52; x < 48; x += 6) truss += `M${x} -40L${x + 3} -44L${x + 6} -40`;
    return L(leg, c, 1.6 * lw) + L(truss, c, 0.7 * lw) + L('M12 -62L-22 -44M12 -62L-48 -44M12 -62L44 -44', c, 0.5 * lw) + R(34, -50, 14, 6, c) + R(-26, -40, 7, 4, c) + L('M-24 -36V-28M-21 -36V-28', c, 0.25) + R(-28, -29, 12, 1.2, c);
  };
  s += [900, 1050, 1250, 1500].map((z, i) => { const [x0, y0] = p(-160 + i * 30, 0, z), m = F / z; return `<g transform="translate(${q(x0)} ${q(y0)}) scale(${q(m)})" opacity="0.45">${craneT('#8f9aa0')}</g>`; }).join('') + R(0, 380, 1600, 92, id('hz'));
  // 岸壁（コンクリート）とレール
  s += poly([p(0, 3, 900), p(160, 3, 900), p(160, 3, 22), p(0, 3, 22)], id('qy')) + poly([p(0, 3, 900), p(0, 0, 900), p(0, 0, 22), p(0, 3, 22)], '#6f6a62') +
    L(line([p(2, 3, 900), p(2, 3, 30)]) + line([p(30, 3, 900), p(30, 3, 22)]) + line([p(0.4, 3, 900), p(0.4, 3, 22)]), '#5e5a54', 1.4) +
    L(rep(14, i => { const z = 30 + i * i * 4.5; return line([p(0, 3, z), p(36, 3, z)]); }), '#a39e94', 1, op(0.5)) +
    rep(10, i => { const z = 40 + i * 34; return C(...p(0.8, 3.6, z), 0.6 * F / z, '#3a3836'); });
  // 船体（手前が船首、右舷側が光を受ける）
  const z0 = 90, z1 = 390;
  s += poly([p(-6, 0, z1), p(-36, 0, z1), p(-36, 13, z1), p(-6, 13, z1)], '#2e3a48') +
    poly([p(-6, 0, z0), p(-6, 0, z1), p(-6, 13, z1), p(-6, 13, z0)], id('hl')) +
    poly([p(-6, 0, z0), p(-21, 0, 72), p(-21, 13.5, 68), p(-6, 13, z0)], '#27323f') + poly([p(-6, 1.8, z0), p(-21, 1.8, 71), p(-21, 0, 72), p(-6, 0, z0)], '#6a2a22') +
    L(rep(4, i => line([p(-6, 3 + i * 2.5, z0), p(-6, 3 + i * 2.5, z1)])) + rep(20, i => line([p(-6, 1.8, z0 + 8 + i * 15), p(-6, 13, z0 + 8 + i * 15)])), '#25313d', 0.8, op(0.45)) +
    L(line([p(-6, 13, z0), p(-6, 13, z1)]) + line([p(-6, 13, z0), p(-21, 13.5, 68)]), '#cfd6da', 1.4) + C(...p(-11, 11, 82), 0.5 * F / 82, '#1e2228');
  s += poly([p(-21, 13.5, 68), p(-6, 13, z0), p(-6, 13, z1), p(-36, 13, z1), p(-36, 13, z0)], '#5b5550') + L(line([p(-21, 13.5, 68), p(-36, 13, z0)]), '#3a3632', 1.2) + R(0, 0, 0, 0, 'none') +
    poly([p(-14, 13.2, 76), p(-10, 13.2, 84), p(-30, 13.2, 84)], '#46413c');
  // 船の上のコンテナ（奥から手前へ）。1ベイ＝13m、2.6mずつ積む
  const bays = [];
  for (let z = 362; z >= 98; z -= 13.4) bays.push(z);
  let sup = '';
  bays.forEach((z, k) => {
    const tiers = 3 + Math.floor(rnd(k * 1.7 + 3) * 4), zb = z + 12.6;
    if (k === 2) { // 船橋（居住区）と煙突
      const zz = z - 2;
      sup = poly([p(-30, 13, zz + 14), p(-30, 48, zz + 14), p(-12, 48, zz + 14), p(-12, 13, zz + 14)], '#c9cdd0') +
        poly([p(-12, 13, zz), p(-12, 48, zz), p(-12, 48, zz + 14), p(-12, 13, zz + 14)], '#eef0ee') +
        poly([p(-30, 13, zz), p(-30, 48, zz), p(-12, 48, zz), p(-12, 13, zz)], '#b9bec2') +
        L(rep(11, i => line([p(-12, 16 + i * 3, zz + 1), p(-12, 16 + i * 3, zz + 13)])) + rep(11, i => line([p(-29, 16 + i * 3, zz), p(-13, 16 + i * 3, zz)])), '#4a5560', 1.2, op(0.75)) +
        poly([p(-36, 46, zz - 0.2), p(-36, 49, zz - 0.2), p(-6, 49, zz - 0.2), p(-6, 46, zz - 0.2)], '#d9dcdc') + poly([p(-30, 49, zz + 20), p(-30, 58, zz + 20), p(-20, 58, zz + 20), p(-20, 49, zz + 20)], '#c06a3e') +
        poly([p(-20, 49, zz + 20), p(-20, 58, zz + 20), p(-20, 58, zz + 26), p(-20, 49, zz + 26)], '#d9844e') + poly([p(-31, 57, zz + 20), p(-31, 59, zz + 20), p(-19, 59, zz + 20), p(-19, 57, zz + 20)], '#2a2a2e') +
        L(line([p(-21, 48, zz + 4), p(-21, 66, zz + 4)]), '#6a6e72', 1.2);
    }
    let b = '';
    for (let t = 0; t < tiers; t++) {
      const y0 = 13 + t * 2.6, y1 = y0 + 2.5;
      b += poly([p(-7, y0, z), p(-7, y1, z), p(-7, y1, zb), p(-7, y0, zb)], cc(k * 13 + t));
      b += poly([p(-35, y0, z), p(-35, y1, z), p(-7, y1, z), p(-7, y0, z)], k === bays.length - 1 ? '#000' : cc(k * 7 + t + 50), k === bays.length - 1 ? op(0) : ' opacity="0.82"');
    }
    const top = 13 + tiers * 2.6 - 0.1;
    b += L(rep(5, i => line([p(-7, 13, z + 2 + i * 2.2), p(-7, top, z + 2 + i * 2.2)])) + rep(tiers, t => line([p(-7, 13 + t * 2.6, z), p(-7, 13 + t * 2.6, zb)])), '#1e242a', 0.7, op(0.35)) +
      L(line([p(-7, 13, zb), p(-7, top, zb)]), '#1a1e22', 1.3, op(0.6)) + L(line([p(-7, top, z), p(-7, top, zb)]), '#eef0ea', 0.9, op(0.5));
    if (k === bays.length - 1) { // 手前のベイの妻面は一つずつ塗る
      for (let t = 0; t < tiers; t++) for (let c = 0; c < 11; c++) { const x0 = -35 + c * 2.5; b += poly([p(x0, 13 + t * 2.6, z), p(x0, 15.5 + t * 2.6, z), p(x0 + 2.42, 15.5 + t * 2.6, z), p(x0 + 2.42, 13 + t * 2.6, z)], cc(c * 5 + t * 17 + 3)); }
      b += poly([p(-35, 13, z), p(-35, top, z), p(-7, top, z), p(-7, 13, z)], '#1a2430', op(0.28)) + L(rep(11, c => line([p(-35 + c * 2.5 + 1.2, 13, z - 0.05), p(-35 + c * 2.5 + 1.2, top, z - 0.05)])) + rep(tiers, t => line([p(-35, 13 + t * 2.6, z), p(-7, 13 + t * 2.6, z)])), '#000', 0.7, op(0.3));
    }
    s += (k === 2 ? sup : '') + b;
  });
  // ガントリークレーン（側面図を奥行きで縮める。奥の脚→手前の脚）
  [300, 230, 170, 122].forEach((z, i) => {
    for (const [dz, c, o] of [[16, '#7e3e2e', 1], [0, '#b65a3c', 1]]) {
      const zz = z + dz, [x0, y0] = p(0, 0, zz), m = F / zz;
      s += `<g transform="translate(${q(x0)} ${q(y0)}) scale(${q(m)})" opacity="${o}">${craneT(c, 1.6)}${dz ? '' : R(30, -42, 1.2, 39, '#e08a62', op(0.5)) + R(2, -42, 1.2, 39, '#e08a62', op(0.5)) + R(-25.4, -27.8, 2.44, 2.6, '#4f6e80') + R(-25.4, -27.8, 0.5, 2.6, '#8fb0c0', op(0.5))}</g>`;
    }
    const [ax, ay] = p(2, 3, z), [bx2, by2] = p(2, 3, z + 16);
    s += L(`M${q(ax)} ${q(ay)}L${q(bx2)} ${q(by2)}`, '#7e3e2e', 2.4 * 105 / z) + E(...p(16, 3, z + 8), 14 * F / z, 0.8 * F / z, 'rgba(30,30,30,.25)');
  });
  // 走行レーンの白線とストラドルキャリア（正面図を奥行きで縮める）
  s += L(line([p(36, 3, 900), p(36, 3, 40)]) + line([p(41, 3, 900), p(41, 3, 40)]), '#e8e6e0', 1.2, op(0.55));
  const straddle = (x, z, c) => { const [x0, y0] = p(x, 3, z), m = F / z; return G(x0, y0, m, E(4, 0.2, 7, 0.5, 'rgba(0,0,0,.25)') + L('M0 0V-13M8 0V-13M0 -13H8M0 -6H8', '#3a3a3c', 0.6) + R(-0.5, -14, 9, 1.4, '#d9b13e') + R(5.5, -16.2, 2.6, 2.2, '#e6e2d6') + R(5.8, -15.8, 1.6, 1, '#3a4652') + R(1.6, -9.6, 4.8, 2.6, c) + R(1.6, -9.6, 4.8, 0.4, '#fff', op(0.25)) + C(0, -0.4, 0.5, '#1e1e1e') + C(8, -0.4, 0.5, '#1e1e1e')); };
  s += straddle(16, 210, '#8e5248') + straddle(22, 150, '#4f6e80');
  // 岸壁の人と係船柱・もやい綱
  const [bx, by] = p(0.6, 3, 58);
  s += P(`M${q(bx - 12)} ${q(by)}V${q(by - 14)}Q${q(bx)} ${q(by - 22)} ${q(bx + 12)} ${q(by - 14)}V${q(by)}Z`, '#2e2c2a') + E(bx, by - 15, 15, 5, '#46423e') +
    L(`M${q(bx)} ${q(by - 15)}Q${q((bx + p(-8, 13, 100)[0]) / 2)} ${q(by - 40)} ${q(p(-8, 12, 100)[0])} ${q(p(-8, 12, 100)[1])}`, '#3a3632', 2.2) +
    crowd([[...p(8, 3, 84), 19], [...p(9.5, 3, 86), 18.5], [...p(20, 3, 140), 11.5], [...p(22, 3, 138), 11.5], [...p(5, 3, 190), 8.5], [...p(14, 3, 70), 23]].map(([x, y, h]) => [x, y, h]), '#2e3236', -1, 'rgba(20,20,20,.25)');
  // ヤードのコンテナの山（右手。正面・左側面・上面）
  const box = (x0, x1, za, zb2, tiers, k) => {
    let o = '';
    for (let t = 0; t < tiers; t++) {
      const y0 = 3 + t * 2.6, y1 = y0 + 2.5;
      o += poly([p(x0, y0, za), p(x0, y1, za), p(x0, y1, zb2), p(x0, y0, zb2)], cc(k + t * 3), op(0.9)) + poly([p(x0, y0, za), p(x0, y1, za), p(x1, y1, za), p(x1, y0, za)], cc(k + t * 3 + 1));
    }
    const top = 3 + tiers * 2.6 - 0.1;
    return o + poly([p(x0, top, za), p(x0, top, zb2), p(x1, top, zb2), p(x1, top, za)], cc(k + tiers * 3 - 3)) + poly([p(x0, top, za), p(x0, top, zb2), p(x1, top, zb2), p(x1, top, za)], '#f4f1ea', op(0.3)) +
      L(rep(Math.floor((x1 - x0) / 2.5), c => line([p(x0 + 2.5 * (c + 1), top, za), p(x0 + 2.5 * (c + 1), top, zb2)])), '#2a2e32', 0.7, op(0.35)) +
      L(rep(Math.floor((x1 - x0) / 2.5), c => line([p(x0 + 2.5 * (c + 1), 3, za - 0.02), p(x0 + 2.5 * (c + 1), top, za - 0.02)])) + rep(tiers, t => line([p(x0, 3 + t * 2.6, za), p(x1, 3 + t * 2.6, za)])), '#1a1e22', 0.8, op(0.4)) +
      E(...p(x0 - 2, 3, (za + zb2) / 2), (zb2 - za) * 0.3, 2, 'rgba(0,0,0,0)');
  };
  s += box(44, 70, 300, 330, 4, 1) + box(44, 70, 250, 290, 3, 9) + box(44, 70, 200, 240, 4, 17) + box(44, 66, 150, 190, 3, 25) + box(44, 66, 104, 140, 4, 33) + box(48, 70, 66, 94, 3, 41);
  // 水面：船体の映り込みと波、タグボート、カモメ
  s += poly([p(-6, 0, z0), p(-6, 0, z1), p(-6, -7, z1), p(-6, -11, z0)], id('rf')) + poly([p(-6, 0, z0), p(-21, 0, 72), p(-21, -11, 70), p(-6, -11, z0)], id('rf')) +
    L(rep(16, i => { const z = 94 + i * 18; return line([p(-6, -1 - 6 * rnd(i), z), p(-6, -1 - 6 * rnd(i), z + 9)]); }), '#d9e2e4', 1.2, op(0.35));
  const [tx, ty] = p(-92, 0, 190), tm = F / 190;
  s += G(tx, ty, tm, P('M-9 0L-10 -2.6H9L12 -1.4L9 0.8H-7Z', '#2e3640') + R(-9, -3.2, 19, 0.8, '#202428') + R(-6, -6.5, 7, 3.4, '#e6e6e0') + R(1, -6.5, 1, 3.4, '#b8bcbe') + R(-5, -5.6, 5, 1, '#3a4652') + R(-3, -9, 1.6, 2.6, '#2a2a2e') + R(-3, -8.6, 1.6, 0.8, '#b85a3a') +
    E(12, 0.6, 6, 0.8, '#f2f6f6', op(0.5)) + E(-4, 0.9, 10, 0.6, '#1e2a36', op(0.3))) +
    birds([[520, 320, 0.8], [548, 306, 0.7], [580, 330, 0.75], [1260, 260, 0.6], [1290, 272, 0.55]], '#e9ecec') + birds([[521, 321, 0.8], [549, 307, 0.7], [581, 331, 0.75]], '#6a7074');
  return s;
} };

/* ---------- 橋（1871〜2013。夕日を背にした吊り橋。自動車・電線は描かない） ---------- */
HD['bridge'] = { name: '橋', o: { time: 'evening', ground: 'water', hz: 640, seed: 36 }, draw: u => {
  const id = s => `url(#${u}${s})`, F = 900, p = pj(F, 800, 640, 8);
  const A = [-240, 80], B = [520, 1200], D = [B[0] - A[0], B[1] - A[1]], len = Math.hypot(...D), dn = [D[0] / len, D[1] / len], nn = [dn[1], -dn[0]];
  // s：橋の上の位置（0..1）、o：横のずれ（m、+は手前側）、a：軸方向のずれ（m）
  const W = (s, o, y, a = 0) => p(A[0] + D[0] * s + nn[0] * o + dn[0] * a, y, A[1] + D[1] * s + nn[1] * o + dn[1] * a);
  const s1 = 0.25, s2 = 0.68, TH = 136, DK = 44;
  const cab = s => s < s1 ? DK + (TH - DK) * Math.pow((s + 0.03) / (s1 + 0.03), 1.6) : s > s2 ? DK + (TH - DK) * Math.pow((1.02 - s) / (1.02 - s2), 1.6) : (t => TH - (TH - DK - 6) * 4 * t * (1 - t))((s - s1) / (s2 - s1));
  let s = '<defs>' +
    gl(u + 'tw', 0, 0, 1, 0, [[0, '#3e3442'], [0.75, '#4c4050'], [1, '#6a5258']]) +
    gl(u + 'ts', 0, 0, 1, 0, [[0, '#4a3c48'], [1, '#2e2834']]) +
    gl(u + 'gw', 0, 0, 0, 1, [[0, '#ffd9a0', 0], [0.3, '#ffcf90', 0.5], [1, '#ffb070', 0]]) +
    gl(u + 'rf', 0, 0, 0, 1, [[0, '#2a2232', 0.5], [1, '#2a2232', 0]]) +
    gl(u + 'ct', 0, 0, 0, 1, [[0, '#8a7088'], [1, '#6e5a72']]) +
    gl(u + 'wt', 0, 0, 0, 1, [[0, '#d9a08a', 0.55], [0.4, '#8a6a7a', 0.5], [1, '#3a3048', 0.65]]) +
    blur(u + 'b3', 3) + '</defs>';
  // 対岸の街（かすむ。塔・ドーム・倉庫）
  let city = '';
  const cityB = [[0, 600, 70], [60, 585, 50], [110, 596, 90], [190, 572, 40], [228, 590, 80], [300, 560, 26], [330, 588, 70], [400, 578, 60], [458, 596, 90], [540, 570, 50], [585, 590, 70], [650, 580, 40], [1180, 586, 60], [1240, 596, 80], [1316, 575, 50], [1360, 590, 90], [1440, 568, 40], [1476, 586, 70], [1540, 594, 70]];
  cityB.forEach(([x, y, w], i) => { city += R(x, y, w, 50, i % 2 ? '#8a7088' : '#7e6680') + (rnd(i) > 0.4 ? rep(3, k => R(x + 6 + rnd(i * 5 + k) * (w - 12), y + 8 + 12 * k, 3, 4, '#ffd9a0', op(0.7))) : ''); });
  city += P('M300 560V530L313 500L326 530V560Z', '#7e6680') + P('M313 500V488', 'none', ' stroke="#7e6680" stroke-width="2"') + P('M1316 575V560Q1341 530 1366 560V575Z', '#8a7088') + R(1338, 520, 6, 14, '#8a7088') +
    P('M190 572V520L196 506L202 520V572Z', '#7e6680') + P('M1440 568V538L1448 518L1456 538V568Z', '#7e6680') + R(660, 580, 520, 30, '#8a7088') + rep(10, i => R(680 + i * 50 + 20 * rnd(i), 560 + 20 * rnd(i + 4), 30 + 20 * rnd(i + 2), 30, '#86708a'));
  s += `<g filter="url(#${u}b3)">${city}</g>` + R(0, 560, 1600, 82, '#e9a878', op(0.18)) + R(0, 632, 1600, 10, '#3e3442', op(0.7)) +
    rep(26, i => { const x = 20 + i * 61 + 30 * rnd(i + 8); return x > 650 && x < 1180 ? '' : R(x, 643, 2, 8 + 14 * rnd(i), '#ffcf90', op(0.5)); });
  // 水面のきらめき（夕日の下）と影
  s += R(0, 640, 1600, 260, id('wt')) + `<g filter="url(#${u}b3)">${P('M1225 642L1275 642L1430 900H1040Z', id('gw'), op(0.35))}</g>` + rep(30, i => { const y = 646 + i * i * 0.27, w = 20 + i * 4 * rnd(i + 3); return R(1250 - w / 2 + (rnd(i) - 0.5) * (60 + i * 5), y, w, 1.6 + i * 0.08, '#ffe2b0', op((0.75 - i * 0.02).toFixed(2))); });
  // 映り込み（塔と桁を上下反転、さざ波で切る）
  let refl = '';
  for (const ss of [s1, s2]) for (const o of [-12.5, 12.5]) refl += poly([W(ss, o - 4.2, 0, -5), W(ss, o + 4.2, 0, -5), W(ss, o + 3, -TH, -4), W(ss, o - 3, -TH, -4)], '#2a2232', op(0.35));
  refl += poly([W(0.12, 12, -DK + 6), W(1, 12, -DK + 6), W(1, 12, -DK), W(0.12, 12, -DK)], '#2a2232', op(0.12));
  s += refl + L(rep(26, i => { const y = 652 + i * 9 + 0.15 * i * i; return `M${q(300 + 400 * rnd(i))} ${q(y)}h${q(80 + 200 * rnd(i + 1))}M${q(900 + 300 * rnd(i + 2))} ${q(y + 3)}h${q(60 + 140 * rnd(i + 5))}`; }), '#d9a888', 1.6, op(0.45));
  // ケーブル（奥側）とハンガー
  const cable = o => { const a = []; for (let i = 0; i <= 60; i++) { const ss = -0.03 + i * 1.05 / 60; a.push(W(ss, o, cab(ss))); } return line(a); };
  const hang = o => { let d = ''; for (let ss = 0.02; ss < 1; ss += 0.012) { if (Math.abs(ss - s1) < 0.008 || Math.abs(ss - s2) < 0.008) continue; d += line([W(ss, o, cab(ss)), W(ss, o, DK)]); } return d; };
  s += L(hang(-11), '#5a4a5e', 0.8, op(0.8)) + L(cable(-11), '#3a3040', 3);
  // 塔（2本の脚・3段の梁・頂部の飾り。逆光で縁が光る）
  const tower = ss => {
    let t = '';
    for (const o of [-12.5, 12.5]) {
      const leg = (a1, a2, l1, l2) => [W(ss, o + l1, 0, a1), W(ss, o + l2, 0, a2), W(ss, o + l2 * 0.75, TH + 6, a2 * 0.8), W(ss, o + l1 * 0.75, TH + 6, a1 * 0.8)];
      t += poly(leg(-3.5, 3.5, 3, 3).map((v, i) => v), '#2e2834') + poly([W(ss, o - 4.2, 0, -5), W(ss, o + 4.2, 0, -5), W(ss, o + 3, TH + 6, -4), W(ss, o - 3, TH + 6, -4)], id('tw')) +
        poly([W(ss, o + 4.2, 0, -5), W(ss, o + 4.2, 0, 5), W(ss, o + 3, TH + 6, 4), W(ss, o + 3, TH + 6, -4)], id('ts')) +
        L(line([W(ss, o - 4.2, 0, -5), W(ss, o - 3, TH + 6, -4)]), '#f2b27a', 2, op(0.85)) + L(line([W(ss, o + 4.2, 0, 5), W(ss, o + 3, TH + 6, 4)]), '#f2b27a', 1.4, op(0.6)) +
        L(rep(9, i => line([W(ss, o - 4.1 + i * 0.12, 6 + i * 14, -4.95), W(ss, o + 4.1 - i * 0.12, 6 + i * 14, -4.95)])), '#2a2230', 1, op(0.5)) +
        poly([W(ss, o - 3.6, TH + 6, -4.5), W(ss, o + 3.6, TH + 6, -4.5), W(ss, o + 2.2, TH + 13, -3), W(ss, o - 2.2, TH + 13, -3)], '#3a3040');
    }
    // 梁（下側がアーチ）
    for (const [y0, y1] of [[DK - 10, DK - 3], [88, 98], [TH - 5, TH + 5]]) {
      const a = [W(ss, -8.4, y1, -4.5)];
      for (let i = 0; i <= 8; i++) { const lo = -8.4 + i * 16.8 / 8; a.push(W(ss, lo, y0 + (y1 - y0) * 0.9 * (1 - Math.pow(lo / 8.4, 2)), -4.5)); }
      a.push(W(ss, 8.4, y1, -4.5));
      t += poly(a, '#3a3040') + L(line([W(ss, -8.4, y1, -4.5), W(ss, 8.4, y1, -4.5)]), '#e8a878', 1, op(0.6));
    }
    return t;
  };
  // 桁（下面・側面のトラス・欄干）
  const deck = (a0, a1) => {
    let d = poly([W(a0, -12, DK - 6), W(a1, -12, DK - 6), W(a1, 12, DK - 6), W(a0, 12, DK - 6)], '#3a3040') +
      poly([W(a0, 12, DK - 6), W(a1, 12, DK - 6), W(a1, 12, DK + 1), W(a0, 12, DK + 1)], id('ct'));
    let tr = '';
    for (let ss = a0; ss < a1 - 0.004; ss += 0.007) tr += line([W(ss, 12.05, DK - 5.6), W(ss + 0.0035, 12.05, DK + 0.6), W(ss + 0.007, 12.05, DK - 5.6)]);
    d += L(tr, '#4a3c52', 1, op(0.9)) + L(line([W(a0, 12.05, DK - 5.6), W(a1, 12.05, DK - 5.6)]) + line([W(a0, 12.05, DK + 0.7), W(a1, 12.05, DK + 0.7)]), '#3a3040', 1.6) +
      L(line([W(a0, 12, DK + 2.4), W(a1, 12, DK + 2.4)]), '#4a3c52', 1.2) + L(line([W(a0, 12, DK + 1.2), W(a1, 12, DK + 1.2)]), '#f0b27a', 0.8, op(0.6));
    return d;
  };
  s += tower(s2) + deck(s2, 1.02) + deck(s1 + 0.004, s2) + tower(s1) + deck(-0.03, s1 - 0.004);
  // 欄干の灯り（手前側）
  s += rep(22, i => { const ss = 0.04 + i * 0.045; if (Math.abs(ss - s1) < 0.012 || Math.abs(ss - s2) < 0.012) return ''; const [x0, y0] = W(ss, 12.3, DK + 1), [x1, y1] = W(ss, 12.3, DK + 6), r = Math.max(1, 900 * 0.5 / (80 + 1080 * ss)); return L(`M${q(x0)} ${q(y0)}L${q(x1)} ${q(y1)}`, '#2a2230', Math.max(0.8, r * 0.5)) + C(x1, y1, r * 2.4, '#ffd9a0', op(0.35)) + C(x1, y1, r, '#fff0c8'); });
  // 橋台（対岸）と手前のケーブル
  s += poly([W(0.985, -16, 0), W(1.04, -16, 0), W(1.04, 16, 0), W(0.985, 16, 0), W(0.985, 16, 50), W(0.985, -16, 50)], '#3e3442');
  s += L(hang(11), '#5a4a5e', 0.9, op(0.85)) + L(cable(11), '#2a2230', 3.6) + L(cable(11), '#f0b27a', 1, ` transform="translate(1 -1)" opacity="0.5"`);
  // 川の舟（帆のはしけ・ボート）と映り込み
  s += G(470, 700, 1, P('M-60 0L-52 10H54L64 -2Z', '#2a2230') + P('M-4 -2V-96L-2 -96V-2Z', '#2a2230') + P('M-2 -92Q30 -60 40 -6H-2Z', '#6a5260') + P('M-2 -92Q30 -60 40 -6H24Q18 -50 -2 -86Z', '#e8a878', op(0.4)) + P('M-6 -80Q-30 -50 -44 -6H-6Z', '#5a4656') +
    R(-56, 12, 112, 18, '#2a2232', op(0.3)) + L('M-50 30H50M-40 38H34', '#e0b090', 1.2, op(0.4))) +
    G(1010, 760, 1, P('M-30 0L-24 7H26L32 -1Z', '#2a2230') + fig(-4, -1, 20, '#2a2230', 3) + L('M-18 -6L-34 10M12 -6L30 10', '#2a2230', 1.4) + R(-28, 9, 58, 8, '#2a2232', op(0.25))) +
    birds([[900, 330, 0.8], [930, 318, 0.7], [960, 340, 0.75], [1010, 300, 0.6]], '#3a3040');
  // 手前：石の護岸・鉄の手すり・街灯・夕日を見る人
  s += P('M0 842L560 836L640 900H0Z', '#2a2230') + P('M0 842L560 836L566 842L0 849Z', '#7a5c60') + P('M560 836L640 900H626L556 842Z', '#3a3040') +
    L(rep(14, i => `M0 ${q(856 + i * 3.2)}L${q(566 + i * 5)} ${q(849 + i * 3.6)}`), '#241e2a', 0.8, op(0.5)) +
    L('M0 828L556 822M0 834L556 828', '#241e2a', 2.4) + L(rep(29, i => `M${i * 20} ${q(842 - i * 0.2)}V${q(828 - i * 0.2)}`), '#241e2a', 1.8) + L('M0 827L556 821', '#e8a878', 0.8, op(0.5)) +
    fig(300, 839, 48, '#1e1824', 2) + fig(326, 839, 44, '#1e1824', 6) + E(300, 842, 34, 2.5, 'rgba(0,0,0,.25)') +
    R(468, 760, 7, 78, '#1e1824') + R(464, 830, 15, 8, '#1e1824') + P('M461 762L465 744H479L483 762Z', '#f2c890', op(0.85)) + P('M459 744L472 734L485 744Z', '#1e1824') + R(460, 762, 24, 3, '#1e1824');
  return s;
} };
