// 描き込みを増やした場面（同じIDの場面を上書きする）。部品は js/scenes-kit.js。
// HD[id] = { name, o, draw }（o は frame のオプション、draw(u) は本体のSVG文字列を返す）
// この組：飛行機・大砲・羅針盤・蒸気機関車・テント村・縄文の集落。機械や物は簡単な3D投影で形を組む。光は左上から。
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
const pts = a => a.map(p => q(p[0]) + ' ' + q(p[1])).join('L');
const poly = (a, f, x = '') => P('M' + pts(a) + 'Z', f, x);
const line = a => 'M' + pts(a);
const SL = (d, s, w, a = '') => L(d, s, w, ` stroke-linecap="round" stroke-linejoin="round"${a}`);
const url = id => `url(#${id})`;
const arr = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const blur = (id, d) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${d}"/></filter>`;
// 透視：カメラは原点、+Z を見る。eye は目の高さ、(vx, vy) は消失点
const cam = (f, vx, vy, eye) => (x, y, z) => [vx + f * x / z, vy + f * (eye - y) / z];
// 見下ろすカメラ（pitch は下向きの角度）
const camD = (f, vx, vy, eye, pitch) => { const cp = Math.cos(pitch), sp = Math.sin(pitch); return (x, y, z) => { const zc = z * cp + (eye - y) * sp, yc = (eye - y) * cp - z * sp; return [vx + f * x / zc, vy + f * yc / zc]; }; };
// 物の座標（a：前、y：上、c：横）を世界座標へ。yaw は前向きの向き（ラジアン、0 で +X、正で奥へ）
const xf = (ox, oy, oz, yaw) => { const ca = Math.cos(yaw), sa = Math.sin(yaw); return (a, y, c) => [ox + a * ca - c * sa, oy + y, oz + a * sa + c * ca]; };
// 凸包（円筒の輪郭に使う）
const hull = ps => {
  const a = ps.slice().sort((p, r) => p[0] - r[0] || p[1] - r[1]), cr = (o, p, r) => (p[0] - o[0]) * (r[1] - o[1]) - (p[1] - o[1]) * (r[0] - o[0]);
  const lo = [], up = [];
  for (const p of a) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (const p of a.slice().reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
};
// 小さな人影（顔は描かない）
const fig = (x, y, s, f, k = 0) => {
  const h = 36 * s, w = 7 * s;
  const head = C(x + (k === 2 ? 3 * s : 0), y - h + 2 * s, 4.6 * s, f);
  const body = k === 1
    ? P(`M${q(x - w)} ${y}L${q(x - w * 0.6)} ${q(y - h * 0.45)}Q${q(x + w * 0.4)} ${q(y - h * 0.82)} ${q(x + w * 1.6)} ${q(y - h * 0.62)}L${q(x + w * 0.9)} ${q(y - h * 0.4)}L${q(x + w)} ${y}Z`, f)
    : P(`M${q(x - w)} ${y}L${q(x - w * 0.8)} ${q(y - h * 0.5)}Q${q(x - w * 0.9)} ${q(y - h * 0.84)} ${x} ${q(y - h * 0.86)}Q${q(x + w * 0.9)} ${q(y - h * 0.84)} ${q(x + w * 0.8)} ${q(y - h * 0.5)}L${q(x + w)} ${y}Z`, f);
  return k === 1 ? C(x + w * 1.5, y - h * 0.66, 4.4 * s, f) + body : head + body;
};
// 立った人影（つば広の帽子・上着。h は身長 px。arms は [[肩からの手の位置 dx, dy], ...]、顔は描かない）
const man = (x, y, h, f, arms = [[-6, 40], [6, 40]], hat = true) => {
  const k = h / 100, X = v => q(x + v * k), Y = v => q(y + v * k);
  const body = `M${X(-3)} ${Y(-84)}Q${X(-12)} ${Y(-82)} ${X(-14)} ${Y(-75)}L${X(-12)} ${Y(-50)}L${X(-14)} ${Y(-24)}L${X(-8)} ${Y(-23)}L${X(-8)} ${Y(-1)}L${X(-11)} ${Y(0)}H${X(-2)}L${X(-1)} ${Y(-26)}L${X(1)} ${Y(-26)}L${X(3)} ${Y(0)}H${X(11)}L${X(8)} ${Y(-2)}L${X(8)} ${Y(-23)}L${X(14)} ${Y(-24)}L${X(12)} ${Y(-50)}L${X(14)} ${Y(-75)}Q${X(12)} ${Y(-82)} ${X(3)} ${Y(-84)}Z`;
  const arm = ([dx, dy], sd) => SL(`M${X(sd * 11)} ${Y(-76)}L${X(sd * 11 + dx * 0.5)} ${Y(-76 + dy * 0.5)}L${X(sd * 11 + dx)} ${Y(-76 + dy)}`, f, 7 * k);
  return P(body, f) + arm(arms[0], -1) + arm(arms[1], 1) + C(x, y - 91 * k, 7 * k, f) + (hat ? E(x, y - 96 * k, 12 * k, 2.6 * k, f) + P(`M${X(-7)} ${Y(-96)}Q${X(-7)} ${Y(-106)} ${X(0)} ${Y(-106)}Q${X(7)} ${Y(-106)} ${X(7)} ${Y(-96)}Z`, f) : '');
};
// 葉の茂った木（明るい左上・暗い右下・接地の影）
const leafy = (x, y, s, k = 0, c = ['#5f7d4a', '#3d5532', '#9db878']) => {
  const b = (dx, dy, r, f, o = 1) => C(x + dx * s, y + dy * s, r * s, f, o < 1 ? op(o) : '');
  return E(x + 30 * s, y + 2 * s, 46 * s, 8 * s, '#2e3a22', op(0.3)) + R(x - 3 * s, y - 40 * s, 6 * s, 40 * s, '#5a4232') +
    b(6, -64, 34, c[1]) + b(-22, -58, 26, c[1]) + b(26, -54, 24, c[1]) + b(-2, -72, 32, c[0]) + b(-20, -66, 22, c[0]) + b(18, -82, 20, c[0]) +
    b(-12, -84, 18, c[2], 0.55) + b(-24, -70, 12, c[2], 0.45) + b(16, -56, 16, c[1], 0.6);
};

/* ---------- 飛行機（1928年ごろの複葉機。布張りの翼・支柱と張り線・木のプロペラ） ---------- */
// 寸法の目安：全長 7.3m、上翼の幅 9.1m、翼弦 1.4m、上下の翼の間 1.6m、上翼が少し前（スタッガー）、車輪の直径 0.7m
HD['airplane'] = {
  name: '飛行機',
  o: { ground: 'field', far: 'hills', hz: 640, seed: 38, sunAt: [250, 130] },
  draw: u => {
    const id = s => url(u + 'f' + s);
    const p3 = cam(1700, 800, 640, 8);
    // 地面（畑のつぎはぎ）
    const gp = (x, z) => p3(x, 0, z);
    const Zs = [52, 66, 86, 116, 160, 230, 340, 520, 820, 1400, 2600];
    let fields = '', rows = '', hedge = '', trees = '';
    const cols = ['#a9b86e', '#c8b878', '#93a35c', '#b39a6a', '#bcc27e', '#9c8a5e', '#d0c08a'];
    for (let j = 0; j < Zs.length - 1; j++) {
      const z0 = Zs[j], z1 = Zs[j + 1];
      let x = -0.5 * z1 - 40 * rnd(j) - 10;
      for (let i = 0; x < 0.5 * z1 + 10; i++) {
        const w = (z0 < 120 ? 70 : 45 + z0 * 0.16) * (0.7 + 0.8 * rnd(i * 7 + j * 3)), x1 = x + w, k = Math.floor(rnd(i * 13 + j * 5) * cols.length);
        fields += poly([gp(x, z0), gp(x1, z0), gp(x1 + w * 0.08, z1), gp(x + w * 0.08 * (i ? 1 : 0), z1)], cols[k]);
        if (z0 < 240 && (k === 1 || k === 3 || k === 5)) { // 畝（うね）
          let d = '';
          for (let t = 1; t < 9; t++) { const xx = x + (w * t) / 9; d += line([gp(xx, z0), gp(xx + w * 0.08, z1)]); }
          rows += L(d, k === 1 ? '#a89a5c' : '#7d6a48', 1, op(0.5));
        }
        x = x1;
      }
      // 生け垣（畑の手前の縁に、ところどころ）
      if (j > 0 && j < 9) {
        const s = Math.min(1.4, 70 / z0);
        let xx = -0.5 * z0 - 20;
        for (let i = 0; xx < 0.5 * z0 + 20; i++) {
          const w = (30 + z0 * 0.12) * (0.6 + 0.9 * rnd(i * 5 + j * 17));
          if (rnd(i * 3 + j * 31) > 0.45) {
            const [x0, yh] = gp(xx, z0), [x1] = gp(xx + w, z0), h = 7 * s;
            hedge += R(x0, yh - h, x1 - x0, h, (i + j) % 2 ? '#4e6a3c' : '#56703f') + R(x0, yh - h, x1 - x0, h * 0.35, '#7d9a5c', op(0.6)) + R(x0, yh, x1 - x0, h * 0.4, '#33452a', op(0.3));
            if (j > 2 && j < 7 && rnd(i * 7 + j) > 0.7) trees += leafy(x0 + (x1 - x0) * rnd(i + 2), yh + 1, s * 0.55, i);
          }
          xx += w;
        }
      }
    }
    // 農家（中景、切妻の母屋と納屋）
    const farm = (x, y, s) => {
      const wall = (x0, w, h, c1, c2) => R(x0, y - h, w, h, c1) + R(x0 + w * 0.72, y - h, w * 0.28, h, c2);
      return E(x + 30 * s, y + 2, 70 * s, 6 * s, '#3a3a22', op(0.3)) +
        wall(x - 40 * s, 52 * s, 22 * s, '#e3d8bf', '#b9ab8e') + poly([[x - 44 * s, y - 22 * s], [x - 14 * s, y - 40 * s], [x + 16 * s, y - 22 * s]], '#8a4f3a') + poly([[x - 14 * s, y - 40 * s], [x + 16 * s, y - 22 * s], [x + 2 * s, y - 22 * s]], '#6a3a2a') +
        R(x - 30 * s, y - 14 * s, 5 * s, 6 * s, '#5a4a3c') + R(x - 2 * s, y - 14 * s, 5 * s, 6 * s, '#5a4a3c') +
        wall(x + 20 * s, 50 * s, 28 * s, '#8a6a4e', '#5a4232') + poly([[x + 16 * s, y - 28 * s], [x + 45 * s, y - 46 * s], [x + 74 * s, y - 28 * s]], '#6e6a62') + poly([[x + 45 * s, y - 46 * s], [x + 74 * s, y - 28 * s], [x + 58 * s, y - 28 * s]], '#4e4a46') +
        R(x + 36 * s, y - 16 * s, 14 * s, 16 * s, '#3e3026');
    };
    const ground = fields + rows + R(0, 640, 1600, 30, '#dfe6e0', op(0.35)) + hedge + trees + leafy(1060, 706, 0.9, 3) + leafy(1110, 712, 1.1, 4) + leafy(1300, 712, 0.8, 5) + farm(1180, 712, 1.25) + leafy(275, 676, 0.5, 6) + leafy(410, 676, 0.6, 7) + farm(330, 676, 0.7) +
      // 手前の道（左下から奥へ）
      poly([gp(-60, 52), gp(-46, 52), gp(-12, 900), gp(-16, 900)], '#c9b48e', op(0.85)) + leafy(1500, 890, 2.2, 2);

    // ---- 飛行機 ----
    const T = xf(-0.6, 11.9, 40, Math.PI + 0.62); // 機首を左・手前へ
    const p4 = cam(2900, 800, 545, 8), pp = (a, y, c) => p4(...T(a, y, c));
    const pl = (a, f, x = '') => poly(a.map(v => pp(...v)), f, x);
    // 胴体の断面（a, 半幅, 下, 上）
    const sec = [[2.3, 0.3, -0.3, 0.26], [2.0, 0.38, -0.42, 0.38], [1.0, 0.42, -0.48, 0.45], [0, 0.42, -0.46, 0.48], [-1.5, 0.35, -0.36, 0.41], [-3.0, 0.24, -0.2, 0.33], [-4.3, 0.1, 0.0, 0.27], [-4.9, 0.04, 0.09, 0.24]];
    const side = c => sec.map(([a, w, b, t]) => [a, t, c * w]).concat(sec.slice().reverse().map(([a, w, b]) => [a, b, c * w]));
    const near = 1; // 手前の側（+c）
    // 翼の平面形（片側）。sg は左右、LE は前縁、y は高さ、r0 は付け根、sp は半幅
    const wingPts = (sg, LE, y, r0, sp, ch = 1.4) => {
      const d = c => y + Math.abs(c) * 0.05; // 上反角
      const ps = [[LE, r0], [LE, sp - 0.35], [LE - 0.12, sp - 0.08], [LE - 0.4, sp], [LE - ch + 0.3, sp], [LE - ch + 0.05, sp - 0.12], [LE - ch, sp - 0.4], [LE - ch, r0]];
      return ps.map(([a, c]) => [a, d(c), sg * c]);
    };
    const wingRibs = (sg, LE, y, r0, sp, ch = 1.4) => { let d = ''; for (let c = r0 + 0.3; c < sp - 0.2; c += 0.3) d += line([pp(LE - 0.05, y + c * 0.05, sg * c), pp(LE - ch + 0.05, y + c * 0.05, sg * c)]); return d; };
    const wing = (sg, LE, y, r0, sp, fill, rib) => {
      const ps = wingPts(sg, LE, y, r0, sp);
      // 前縁の厚み（上に少しずらした面）と下面
      const top = ps.map(([a, yy, c]) => [a, yy + 0.12, c]);
      return pl(top.slice(0, 5).concat(ps.slice(0, 5).reverse()), '#efe9d8') + pl(ps, fill) + L(rib, '#8f8672', 1.2, op(0.45)) +
        // 補助翼の切れ目
        L(line([pp(LE - 1.05, y + (sp - 2.3) * 0.05, sg * (sp - 2.3)), pp(LE - 1.05, y + (sp - 0.4) * 0.05, sg * (sp - 0.4))]) + line([pp(LE - 1.05, y + (sp - 2.3) * 0.05, sg * (sp - 2.3)), pp(LE - 1.4, y + (sp - 2.3) * 0.05, sg * (sp - 2.3))]), '#7d7462', 1.3, op(0.6));
    };
    const UL = 1.55, UY = 1.62, LL = 1.15, LY = -0.47;
    const strut = (c, da) => { const a = pp(LL - da, LY + c * 0.05, c), b = pp(UL - da, UY + c * 0.05, c); return SL(line([a, b]), '#4a3a2c', 7) + SL(line([a, b]), '#8a6a4e', 2.5, op(0.7)); };
    const wires = c => L(line([pp(LL - 0.3, LY + 0.02, c * 0.45), pp(UL - 0.3, UY + c * 0.15, c * 3.0)]) + line([pp(LL - 0.3, LY + c * 0.15, c * 3.0), pp(UL - 0.3, UY + 0.02, c * 0.5)]) +
      line([pp(LL - 1.1, LY + 0.02, c * 0.45), pp(UL - 1.1, UY + c * 0.15, c * 3.0)]), '#3a3430', 1.3, op(0.7));
    const wheel = c => {
      const ax = [0.95, -1.55, c * 0.85], ring = r => arr(24, i => { const t = i / 24 * Math.PI * 2; return pp(ax[0] + r * Math.cos(t), ax[1] + r * Math.sin(t), ax[2]); });
      const leg = (a0, c0) => SL(line([pp(a0, -0.45, c * c0), pp(...ax)]), '#3a332e', 5);
      return leg(1.55, 0.3) + leg(0.45, 0.3) + SL(line([pp(...ax), pp(ax[0], -1.55, 0)]), '#3a332e', 4) + poly(ring(0.36), '#2a2624') + poly(ring(0.28), '#6a6460') + poly(ring(0.25), '#8d8780') + C(...pp(...ax), 4, '#3a332e');
    };
    // 尾翼
    const tail = sg => pl([[-4.1, 0.2, 0], [-4.25, 0.2, sg * 1.3], [-4.6, 0.2, sg * 1.45], [-5.05, 0.2, sg * 1.3], [-5.1, 0.2, 0]], sg === near ? '#cfc6b0' : '#a99f88');
    const fin = pl([[-4.2, 0.27, 0], [-4.55, 0.95, 0], [-4.85, 1.15, 0], [-5.15, 1.05, 0], [-5.2, 0.3, 0], [-4.9, 0.09, 0]], '#8f3d2e') + L(line([pp(-4.9, 0.12, 0.02), pp(-4.82, 1.12, 0.02)]), '#5a2a22', 1.5, op(0.7));
    // 胴体
    const fus = pl(side(-1).slice(0, sec.length).concat(side(near).slice(0, sec.length).reverse()), '#5e2a22') + // 上面（わずかに見える）
      pl(sec.map(([a, w, b]) => [a, b, -w]).concat(sec.slice().reverse().map(([a, w, b]) => [a, b, w])), '#4a2019') + // 下面
      pl(side(near), id('fs'));
    // 機首（金属の覆い）と排気管
    const cowl = pl([[2.32, 0.27, 0.3], [1.35, 0.44, 0.42], [1.35, -0.47, 0.42], [2.32, -0.3, 0.3]], id('cw')) + pl([[2.32, 0.27, 0.3], [2.4, 0.1, 0.15], [2.4, -0.15, 0.15], [2.32, -0.3, 0.3]], '#8d9298') +
      rep(5, i => L(line([pp(2.1 - i * 0.12, 0.25, 0.4), pp(2.1 - i * 0.12, 0.05, 0.41)]), '#4a4f54', 2, op(0.7))) +
      SL(line([pp(2.0, -0.12, 0.44), pp(0.2, -0.32, 0.45), pp(-0.6, -0.36, 0.43)]), '#4a4038', 5) + SL(line([pp(2.0, -0.1, 0.45), pp(0.2, -0.3, 0.46)]), '#8a7a68', 1.5, op(0.6));
    // 操縦席（2つ）、風防、人影の頭
    const pit = (a) => pl([[a + 0.35, 0.48, 0.42], [a - 0.35, 0.48, 0.42], [a - 0.35, 0.49, -0.42], [a + 0.35, 0.49, -0.42]], '#2a1814');
    const crew = (a) => { const [x, y] = pp(a, 0.75, 0.05); return C(x, y, 11, '#2c2420') + P(`M${q(x - 13)} ${q(y + 16)}Q${q(x)} ${q(y + 4)} ${q(x + 13)} ${q(y + 16)}Z`, '#2c2420'); };
    const screen = (a) => pl([[a + 0.42, 0.5, 0.25], [a + 0.36, 0.72, 0.2], [a + 0.36, 0.72, -0.2], [a + 0.42, 0.5, -0.25]], '#dfe8ea', op(0.55));
    // 胴体の側面：布の縫い目（縦の線）と影
    const stitch = L(rep(7, i => { const a = 0.9 - i * 0.7, s = sec.find(v => v[0] <= a) || sec[sec.length - 1]; return line([pp(a, s[3] - 0.05, near * s[1]), pp(a, s[2] + 0.05, near * s[1])]); }), '#6a2c22', 1.2, op(0.45));
    // 上翼を支える支柱（キャバン）
    const cab = SL(line([pp(1.45, 0.45, 0.32), pp(1.35, UY, 0.55)]) + line([pp(0.55, 0.45, 0.34), pp(0.5, UY, 0.55)]) + line([pp(1.45, 0.45, 0.32), pp(0.5, UY, 0.55)]), '#3a332e', 4);
    const cabF = SL(line([pp(1.45, 0.45, -0.32), pp(1.35, UY, -0.55)]) + line([pp(0.55, 0.45, -0.34), pp(0.5, UY, -0.55)]), '#3a332e', 3.5);
    // プロペラ（回っている：うすい円盤と、ぶれた羽根）
    const hub = pp(2.48, -0.02, 0.15), disc = arr(30, i => { const t = i / 30 * Math.PI * 2; return pp(2.5, -0.02 + 1.0 * Math.sin(t), 0.15 + 1.0 * Math.cos(t)); });
    const prop = poly(disc, id('pd')) + P('M' + pts([pp(2.5, 0.95, 0.12), pp(2.5, 0.6, 0.26), hub, pp(2.5, -0.6, 0.04), pp(2.5, -0.99, 0.18), pp(2.5, -0.5, 0.0), hub, pp(2.5, 0.5, 0.3)]) + 'Z', '#5a4232', op(0.35)) +
      C(...hub, 9, '#6e6a66') + C(hub[0] - 2, hub[1] - 2, 4, '#c9cdd0');
    // 張り線（尾翼）
    const tw = L(line([pp(-4.6, 0.2, 1.2), pp(-4.85, 0.9, 0)]) + line([pp(-4.6, 0.2, 1.2), pp(-4.8, -0.05, 0.05)]), '#3a3430', 1, op(0.6));
    const sg = -1;
    const plane = wing(sg, LL, LY, 0.42, 4.3, id('wl'), wingRibs(sg, LL, LY, 0.42, 4.3)) + strut(-2.9, 0.25) + strut(-2.9, 1.15) + wires(-1) + wheel(-1) + tail(-1) + cabF +
      fus + stitch + cowl + pit(0.4) + pit(-0.9) + crew(0.4) + crew(-0.9) + screen(0.75) + fin + tail(near) + tw +
      wing(sg, UL, UY, 0, 4.55, id('wu'), wingRibs(sg, UL, UY, 0, 4.55)) + wing(near, UL, UY, 0, 4.55, id('wu'), wingRibs(near, UL, UY, 0, 4.55)) +
      wing(near, LL, LY, 0.42, 4.3, id('wl'), wingRibs(near, LL, LY, 0.42, 4.3)) + cab + strut(2.9, 0.25) + strut(2.9, 1.15) + wires(1) + wheel(near) + prop;
    const defs = '<defs>' + lgu(u + 'ffs', 0, 230, 0, 330, [[0, '#c46a52'], [0.35, '#9a4434'], [1, '#5e2820']]) + lgu(u + 'fcw', 0, 260, 0, 330, [[0, '#d7dade'], [0.5, '#9aa2aa'], [1, '#5f666e']]) +
      lgu(u + 'fwu', 0, 170, 0, 260, [[0, '#cfc7b2'], [1, '#a8a08a']]) + lgu(u + 'fwl', 0, 280, 0, 380, [[0, '#c4bca6'], [1, '#9c947e']]) +
      `<radialGradient id="${u}fpd"><stop offset="0" stop-color="#5a4a3c" stop-opacity=".25"/><stop offset=".85" stop-color="#6a5a4a" stop-opacity=".12"/><stop offset="1" stop-color="#3a3028" stop-opacity=".3"/></radialGradient></defs>`;
    const birds = K.gull(1310, 250, 1) + K.gull(1350, 268, 0.7);
    return defs + ground + plane + birds;
  },
};

/* ---------- 大砲（煙）。前装式の青銅砲を、二輪の砲架にのせて海辺の砦から撃つ（1500〜1860年代） ---------- */
// 寸法の目安：砲身 2.4m（口径の約20倍、弾の直径 12cm）、砲耳は砲身の中ほどより少し後ろ、車輪の直径 1.45m・輻（や）14本、砲架の脚（ブラケット）長さ約3m
HD['cannon'] = {
  name: '大砲（煙）',
  o: { ground: 'water', hz: 500, seed: 40, sunAt: [230, 140] },
  draw: u => {
    const id = s => url(u + 'f' + s);
    const p = cam(1350, 800, 500, 1.3);
    const pl = (a, f, x = '') => poly(a.map(v => p(...v)), f, x);
    // 遠くの岬と帆船（3本マストの横帆船）
    const ship = (x, y, s, o = 0.7) => G(x, y, s, P('M-60 0H60L48 12H-50Z', '#5d6468') + R(-1.5, -96, 3, 96, '#5d6468') + R(-36, -70, 3, 70, '#5d6468') + R(32, -76, 3, 76, '#5d6468') +
      P('M-30 -64H26L24 -40H-28ZM-28 -36H28L26 -10H-26Z', '#e9e6dc') + P('M-58 -58H-6L-8 -36H-56ZM-56 -30H-4L-6 -8H-54Z', '#dcd8cc') + P('M10 -66H58L56 -44H12ZM12 -40H60L58 -12H14Z', '#e4e0d4') + P('M-60 -2L-90 -40L-62 -40Z', '#d4d0c4')).replace('<g ', `<g opacity="${o}" `);
    const sea = P('M-20 502Q120 470 260 480Q340 462 430 488L540 502Z', '#9eaaa0') + P('M-20 502Q100 488 220 493Q330 482 430 497L520 502Z', '#8a9a8e') + R(0, 497, 1600, 8, '#e8eee8', op(0.4)) +
      ship(600, 512, 0.34) + ship(390, 508, 0.2, 0.55) + ship(1180, 510, 0.24, 0.6);
    // 胸壁（石積み。上面は外へ下がる斜面）
    const Zp = 15.5, Ph = 0.62;
    let wall = pl([[-40, 0, Zp], [40, 0, Zp], [40, Ph, Zp], [-40, Ph, Zp]], id('pw')) + pl([[-40, Ph, Zp], [40, Ph, Zp], [40, Ph - 0.1, Zp + 1.8], [-40, Ph - 0.1, Zp + 1.8]], id('pt'));
    let joints = '';
    for (let r = 0; r < 2; r++) { const y0 = r * 0.31; joints += line([p(-40, y0 + 0.31, Zp), p(40, y0 + 0.31, Zp)]); for (let x = -14 + (r % 2) * 0.5; x < 14; x += 1.0) joints += line([p(x, y0, Zp), p(x, y0 + 0.31, Zp)]); }
    wall += L(joints, '#7f7262', 1.6, op(0.7)) + pl([[-40, Ph - 0.03, Zp], [40, Ph - 0.03, Zp], [40, Ph, Zp], [-40, Ph, Zp]], '#f3ead6', op(0.7)) + R(0, p(0, 0, Zp)[1], 1600, 6, '#5a4e40', op(0.3));
    // 床の敷石（手前ほど大きい）
    let pave = pl([[-30, 0, 3.6], [30, 0, 3.6], [30, 0, Zp], [-30, 0, Zp]], id('fl')), pj = '';
    const zs = [3.6, 4.4, 5.3, 6.3, 7.4, 8.6, 10.0, 11.6, 13.5, Zp];
    zs.forEach((z, i) => { pj += line([p(-30, 0, z), p(30, 0, z)]); if (i < zs.length - 1) for (let x = -14 + 0.6 * rnd(i); x < 14; x += 1.1 + 0.4 * rnd(i * 7 + x)) pj += line([p(x, 0, z), p(x, 0, zs[i + 1])]); });
    zs.slice(0, -1).forEach((z, i) => { for (let k = 0; k < 9; k++) { const x = -8 + k * 1.9 + rnd(i * 10 + k), w = 0.9 + 0.4 * rnd(k + i); if (rnd(i * 3 + k * 5) > 0.5) pave += pl([[x, 0, z], [x + w, 0, z], [x + w, 0, zs[i + 1]], [x, 0, zs[i + 1]]], rnd(k + i * 2) > 0.5 ? '#c9bea8' : '#a39780', op(0.45)); } });
    pave += L(pj, '#7a6e5c', 1.4, op(0.55));

    // ---- 大砲（砲口を右奥へ。+c が手前の側） ----
    const T0 = xf(0.2, 0, 8, 0.25), W = (a, y, c) => T0(a, y, -c);
    const pp = (a, y, c) => p(...W(a, y, c));
    const pq = (a, f, x = '') => poly(a.map(v => pp(...v)), f, x);
    const el = 0.08, ce = Math.cos(el), se = Math.sin(el), TA = [0.12, 1.06]; // 仰角と砲耳の位置
    const bx = (s, r, t) => [TA[0] + s * ce - r * Math.sin(t) * se, TA[1] + s * se + r * Math.sin(t) * ce, r * Math.cos(t)];
    const ring = (s, r) => arr(18, i => pp(...bx(s, r, i / 18 * Math.PI * 2)));
    // 砲身の形（軸に沿った位置、半径）：つまみ・底の輪・第1補強部・第2補強部・前身・砲口のふくらみ
    const prof = [[-1.13, 0.03], [-1.12, 0.07], [-1.04, 0.09], [-0.98, 0.05], [-0.95, 0.05], [-0.95, 0.205], [-0.93, 0.235], [-0.84, 0.235], [-0.82, 0.215], [-0.2, 0.205], [-0.2, 0.222], [-0.14, 0.222], [-0.12, 0.198], [0.34, 0.19], [0.34, 0.2], [0.38, 0.2], [0.4, 0.172], [1.18, 0.152], [1.24, 0.146], [1.3, 0.168], [1.42, 0.182], [1.45, 0.17]];
    let barrel = '';
    for (let i = prof.length - 2; i >= 0; i--) { const [s0, r0] = prof[i], [s1, r1] = prof[i + 1]; if (s1 - s0 > 0.001) barrel += poly(hull(ring(s0, r0).concat(ring(s1, r1))), id('br')); }
    barrel += SL(line([pp(...bx(-0.9, 0.2, 1.95)), pp(...bx(1.42, 0.17, 1.95))]), '#f4dc8a', 3.5, op(0.55)) +
      [-0.93, -0.84, -0.2, -0.14, 0.34, 0.38, 1.3].map(s => SL(line(arr(7, i => pp(...bx(s, 0.226, 0.9 + i * 0.4)))), '#e9cf86', 1.8, op(0.5))).join('') +
      C(...pp(...bx(-0.78, 0.21, 1.57)), 3.5, '#2a2016');
    // 砲架（二枚の脚板・車軸・車輪）
    const top = [[0.6, 0.92], [0.35, 1.0], [0.25, 1.02], [0.0, 1.02], [-0.3, 0.95], [-0.42, 0.85], [-1.2, 0.66], [-1.32, 0.56], [-2.85, 0.24], [-3.0, 0.14]];
    const bot = [[-2.98, 0.0], [-2.6, 0.0], [-0.5, 0.48], [0.3, 0.56], [0.6, 0.62]];
    const cheek = (c, f) => pq(top.map(([a, y]) => [a, y, c]).concat(bot.map(([a, y]) => [a, y, c])), f);
    const cheekTop = (c0, c1, f) => pq(top.map(([a, y]) => [a, y, c0]).concat(top.slice().reverse().map(([a, y]) => [a, y, c1])), f);
    const bolts = c => [[0.3, 0.8], [-0.25, 0.75], [-0.9, 0.6], [-1.8, 0.35], [-2.6, 0.16]].map(([a, y]) => C(...pp(a, y, c), 3.6, '#2e2a26')).join('') +
      SL(line([pp(-0.5, 0.5, c), pp(-0.38, 0.84, c)]) + line([pp(-2.4, 0.04, c), pp(-2.47, 0.27, c)]) + line([pp(0.55, 0.64, c), pp(0.55, 0.9, c)]), '#3a3530', 4, op(0.85));
    const wheel = c => {
      const A = [0, 0.725], rr = (r, cc, n = 30) => arr(n, i => { const t = i / n * Math.PI * 2; return pp(A[0] + r * Math.cos(t), A[1] + r * Math.sin(t), cc); });
      const ring2 = (r0, r1, cc, f) => P('M' + pts(rr(r0, cc)) + 'ZM' + pts(rr(r1, cc).reverse()) + 'Z', f);
      const sp = rep(14, i => { const t = i / 14 * Math.PI * 2 + 0.1; return line([pp(A[0] + 0.14 * Math.cos(t), A[1] + 0.14 * Math.sin(t), c * 1.12), pp(A[0] + 0.62 * Math.cos(t), A[1] + 0.62 * Math.sin(t), c)]); });
      const hb = (r, cc) => arr(14, i => { const t = i / 14 * Math.PI * 2; return pp(A[0] + r * Math.cos(t), A[1] + r * Math.sin(t), cc); });
      return ring2(0.725, 0.64, c * 0.93, '#2b2724') + ring2(0.725, 0.64, c * 0.98, '#2b2724') + ring2(0.725, 0.69, c * 1.03, '#3a3530') + ring2(0.69, 0.6, c * 1.03, id('wd')) + SL(sp, '#4e3a2a', 11) + SL(sp, '#a8835c', 5, op(0.8)) +
        poly(hull(hb(0.16, c * 0.95).concat(hb(0.12, c * 1.3))), '#5a4232') + poly(hb(0.12, c * 1.3), '#8a6a4e') + C(...pp(A[0], A[1], c * 1.32), 5, '#2e2a26') +
        L(line(rr(0.71, c * 1.03).slice(9, 18)), '#9aa2aa', 2.5, op(0.6)) + L(line(rr(0.645, c * 1.03).slice(10, 17)), '#c9a47a', 2, op(0.5));
    };
    const quoin = pq([[-0.95, 0.68, 0.22], [-0.45, 0.68, 0.22], [-0.95, 0.85, 0.22]], '#6e5238') + pq([[-1.0, 0.63, 0.25], [-0.4, 0.63, 0.25], [-0.4, 0.69, 0.25], [-1.0, 0.69, 0.25]], '#4e3a2a');
    const trun = c => { const rp = cc => arr(12, i => { const t = i / 12 * Math.PI * 2; return pp(TA[0] + 0.065 * Math.cos(t), TA[1] + 0.065 * Math.sin(t), cc); }); return poly(hull(rp(c * 0.2).concat(rp(c * 0.42))), '#8a6a24') + poly(rp(c * 0.42), '#c9a24a') + pq([[-0.02, 1.0, c * 0.43], [0.26, 1.0, c * 0.43], [0.24, 1.16, c * 0.43], [0.0, 1.16, c * 0.43]], '#33383e', op(0.9)); };
    // 地面に落ちる影（右奥へ）
    const sh = (pts3, o = 0.32) => poly(pts3.map(([a, y, c]) => { const w = W(a, 0, c); return p(w[0] + y * 0.9, 0, w[2] + y * 0.7); }), '#3a3226', op(o));
    const shadow = sh([[0.6, 0.9, 0.3], [1.6, 1.15, 0], [0.6, 0.9, -0.3], [-2.9, 0.1, -0.3], [-3.0, 0, 0], [-2.9, 0.1, 0.3]]) + sh(arr(12, i => { const t = i / 12 * Math.PI * 2; return [0.725 * Math.cos(t), 0.725 + 0.725 * Math.sin(t), 0.85]; }), 0.22) +
      sh(arr(12, i => { const t = i / 12 * Math.PI * 2; return [0.725 * Math.cos(t), 0.725 + 0.725 * Math.sin(t), -0.85]; }), 0.22) + pq([[0.25, 0, 0.95], [-0.25, 0, 0.95], [-0.25, 0, 0.75], [0.25, 0, 0.75]], '#2a241c', op(0.5)) + pq([[-3.1, 0, 0.35], [-2.5, 0, 0.35], [-2.5, 0, -0.3], [-3.1, 0, -0.3]], '#2a241c', op(0.4));
    const gun = shadow + wheel(-0.85) + cheek(-0.24, '#4f3a2a') + cheekTop(-0.36, -0.24, '#9c7a56') +
      pq([[0.12, 0.65, -0.85], [0.12, 0.65, 0.85], [0.12, 0.8, 0.85], [0.12, 0.8, -0.85]], '#5a4232') + quoin + barrel +
      cheek(0.36, id('ck')) + cheekTop(0.24, 0.36, '#b8946e') + bolts(0.36) + trun(1) + wheel(0.85);

    // 煙と炎（砲口から前へ、風で右へ流れて上る）
    const mz = pp(...bx(1.47, 0, 0)), m2 = pp(...bx(2.5, 0, 0)), dx = m2[0] - mz[0], dy = m2[1] - mz[1];
    // 煙のかたまり：砲口の前に濃い玉、そこから右上へ広がって薄くなる（左上が明るく、右下が影）
    let sm = '', sl = '';
    const lumps = [];
    for (let i = 0; i < 34; i++) {
      const t = i / 33, x = mz[0] + dx * (0.9 + 1.7 * t) + 40 * t * t + 150 * (rnd(i + 3) - 0.5) * (0.3 + t), y = mz[1] + dy * 1.7 * t - 150 * t * t + 120 * (rnd(i + 11) - 0.5) * (0.3 + t), r = (34 + 84 * t) * (0.7 + 0.6 * rnd(i * 3 + 1));
      lumps.push([x, y, r, t]);
    }
    lumps.sort((a, b) => b[2] - a[2]).forEach(([x, y, r, t]) => { sm += C(x + r * 0.1, y + r * 0.12, r, '#8a857e', op(0.9 - 0.4 * t)); sl += C(x - r * 0.1, y - r * 0.12, r * 0.86, id('sp'), op(0.95 - 0.45 * t)); });
    const vent = pp(...bx(-0.78, 0.21, 1.57));
    sl += rep(6, i => C(vent[0] + i * 12 + 6 * rnd(i), vent[1] - 14 - i * 24, 8 + i * 5, '#e4e0d8', op(0.55 - i * 0.07)));
    const ang = Math.atan2(dy, dx) * 180 / Math.PI;
    const flash = `<g transform="translate(${q(mz[0])} ${q(mz[1])}) rotate(${q(ang)})">` + E(70, 0, 150, 90, id('fx')) +
      P('M0 -16Q60 -30 150 -6Q110 0 150 8Q60 30 0 16Z', '#ffc860', op(0.9)) + P('M0 -9Q50 -14 100 -3Q80 0 100 4Q50 14 0 9Z', '#fff2cc') + '</g>';
    const smoke = `<g filter="url(#${u}fsb)">${sm}</g><g filter="url(#${u}fsb)">${sl}</g>` + flash;
    // 弾の山（四角すいに積む）・火薬樽・人影（込め棒を立てる人、火縄桿を持つ人）
    const pileD = [];
    [[4, 0], [3, 1], [2, 2], [1, 3]].forEach(([n, l]) => { for (let j = n - 1; j >= 0; j--) for (let i = 0; i < n; i++) pileD.push([-2.6 + (i + l * 0.5) * 0.125, 0.06 + l * 0.1, 10.2 + (j + l * 0.5) * 0.125]); });
    const pile = poly(arr(10, i => { const t = i / 10 * Math.PI * 2; return p(-2.2 + 0.45 * Math.cos(t), 0, 10.5 + 0.25 * Math.sin(t)); }), '#3a3226', op(0.3)) +
      pileD.map(([x, y, z]) => { const [sx, sy] = p(x, y, z); return C(sx, sy, 1350 * 0.062 / z, id('bb')); }).join('');
    const keg = (x, z) => { const [a, b] = p(x - 0.28, 0, z), [c2, d] = p(x + 0.28, 0.75, z), w = c2 - a, h = b - d; return E(a + w * 0.9, b, w * 0.75, h * 0.08, '#3a3226', op(0.3)) + P(`M${q(a)} ${q(b)}Q${q(a - w * 0.08)} ${q(b - h / 2)} ${q(a)} ${q(d)}H${q(c2)}Q${q(c2 + w * 0.08)} ${q(b - h / 2)} ${q(c2)} ${q(b)}Z`, id('kg')) + E(a + w / 2, d, w / 2, h * 0.09, '#a07a54') + R(a - 2, b - h * 0.22, w + 4, 6, '#3a3530') + R(a - 3, d + h * 0.2, w + 6, 6, '#3a3530'); };
    const who = (x, z, arms) => { const [sx, sy] = p(x, 0, z), h = 1350 * 1.72 / z; return E(sx + h * 0.16, sy, h * 0.15, h * 0.025, '#3a3226', op(0.3)) + man(sx, sy, h, '#3a3330', arms); };
    const crew = SL(line([p(-5.25, 0.02, 13.2), p(-5.25, 2.6, 13.2)]), '#5a4232', 4) + E(...p(-5.25, 2.65, 13.2), 5, 10, '#6a5a4a') + who(-5.5, 13.2, [[-4, 44], [14, 20]]) +
      who(-3.7, 12.2, [[-6, 42], [26, 14]]) + SL(line([p(-3.32, 1.18, 12.2), p(-2.6, 1.5, 11.9)]), '#4a3a2c', 4) + C(...p(-2.58, 1.51, 11.9), 3.5, '#e08a3a');
    const defs = '<defs>' +
      lgu(u + 'fpw', 0, 550, 0, 640, [[0, '#cfc2a6'], [1, '#a8987c']]) + lgu(u + 'fpt', 0, 540, 0, 560, [[0, '#e6dbc2'], [1, '#d4c7aa']]) +
      lgu(u + 'ffl', 0, 560, 0, 900, [[0, '#b5a88f'], [1, '#cdc1a6']]) +
      lgb(u + 'fbr', 0, 0, 0.12, 1, [[0, '#e2c27e'], [0.3, '#b08a48'], [0.75, '#6e5226'], [1, '#4e3a1a']]) +
      lgu(u + 'fck', 0, 520, 0, 800, [[0, '#9a7656'], [1, '#6a4e38']]) + lgb(u + 'fwd', 0, 0, 1, 1, [[0, '#a07a54'], [1, '#5a4232']]) + lgb(u + 'fkg', 0, 0, 1, 0, [[0, '#b8946e'], [0.6, '#8a6a4e'], [1, '#5a4232']]) +
      rgb(u + 'fbb', 0.35, 0.3, 0.75, [[0, '#9aa2aa'], [0.5, '#5a6068'], [1, '#2a2e34']]) +
      rgb(u + 'ffx', 0.5, 0.5, 0.5, [[0, '#ffe2a0', 0.8], [0.35, '#ffb060', 0.3], [1, '#ff9040', 0]]) + blur(u + 'fsb', 3) + rgb(u + 'fsp', 0.36, 0.32, 0.7, [[0, '#fbf8f2'], [0.55, '#e4e0d8'], [1, '#b4afa6']]) + '</defs>';
    return defs + sea + wall + pave + crew + pile + keg(-4.4, 11.0) + gun + smoke;
  },
};

/* ---------- 羅針盤（机の上の静物：木箱の乾式コンパス、海図、ディバイダー、砂時計。1400〜1800年） ---------- */
// 寸法の目安：箱 24cm 角・高さ 9cm、ふたは後ろの蝶番で立つ、方位盤は直径 17cm・32方位（北は百合の飾り、東は十字）、海図は 60×80cm、ディバイダー 18cm
HD['compass'] = {
  name: '羅針盤',
  o: { sky: false },
  draw: u => {
    const id = s => url(u + 'f' + s);
    const p = camD(1680, 800, 304, 0.6, 0.45);
    const pl = (a, f, x = '') => poly(a.map(v => p(...v)), f, x);
    const ZW = 1.35;
    // 奥の壁と窓からの光
    const [, wy] = p(0, 0, ZW);
    let s = R(0, 0, 1600, wy + 2, id('wl')) + poly([[0, 0], [520, 0], [900, wy], [0, wy]], '#fff0d0', op(0.12)) +
      R(0, wy - 40, 1600, 40, '#3a2818', op(0.5)) + R(0, wy - 44, 1600, 4, '#8a6a4e', op(0.6));
    for (let x = 140; x < 1600; x += 380) s += R(x, 0, 16, wy - 44, '#3a2818', op(0.35)) + R(x, 0, 4, wy - 44, '#a8875e', op(0.25));
    // 机の天板（板目は奥へ向かう）
    s += pl([[-2, 0, 0.5], [2, 0, 0.5], [2, 0, ZW], [-2, 0, ZW]], id('tb'));
    let gr = '';
    for (let x = -1.6; x < 1.6; x += 0.18) gr += line([p(x, 0, 0.5), p(x, 0, ZW)]);
    let gk = '';
    for (let i = 0; i < 40; i++) { const x = -1.4 + rnd(i) * 2.8, z = 0.55 + rnd(i + 7) * 0.75; gk += line([p(x, 0, z), p(x + 0.004, 0, z + 0.08 + 0.1 * rnd(i + 3))]); }
    s += L(gr, '#2a1a10', 1.8, op(0.45)) + L(gk, '#c49a6a', 1.2, op(0.3)) + pl([[-2, 0, 0.5], [0.2, 0, 0.5], [-0.6, 0, ZW], [-2, 0, ZW]], '#fff0d0', op(0.08));

    // 海図（少し回して置く。紙の座標 (s, t) は 0..1）
    const ca = Math.cos(-0.1), sa = Math.sin(-0.1), CW = 0.98, CH = 0.56, c0 = [-0.56, 0.7];
    const ch = (s1, t1, y = 0.001) => { const X = s1 * CW, Z = t1 * CH; return [c0[0] + X * ca - Z * sa, y, c0[1] + X * sa + Z * ca]; };
    const cpj = (s1, t1) => p(...ch(s1, t1));
    const chartEdge = [[0, 0.06], [0.02, 0.02], [0.08, 0], [1, 0], [1, 1], [0, 1]];
    s += poly(chartEdge.map(([a, b]) => { const w = ch(a, b); return p(w[0] + 0.03, 0, w[2] + 0.015); }), '#1e140c', op(0.35)) + poly(chartEdge.map(v => cpj(...v)), id('cp')) +
      // めくれた手前左の角
      poly([cpj(0, 0.06), cpj(0.02, 0.02), cpj(0.08, 0), p(...ch(0.05, 0.05, 0.02))], '#e9dcb8') + poly([cpj(0, 0.06), p(...ch(0.05, 0.05, 0.02)), cpj(0.08, 0)], '#b9a27a', op(0.6));
    // 陸地と海岸線、方位線（等角航路の線）
    const land = [[0.52, 1], [0.55, 0.86], [0.62, 0.8], [0.6, 0.7], [0.68, 0.62], [0.74, 0.66], [0.8, 0.55], [0.88, 0.5], [0.86, 0.4], [0.94, 0.33], [1, 0.3], [1, 1]];
    const isle = [[0.2, 0.3], [0.26, 0.26], [0.31, 0.29], [0.29, 0.35], [0.23, 0.36]];
    const wig = (a, closed) => { const o = []; const n = a.length - (closed ? 0 : 1); for (let i = 0; i < n; i++) { const [x0, y0] = a[i], [x1, y1] = a[(i + 1) % a.length]; for (let k = 0; k < 4; k++) { const t = k / 4, j = (rnd(i * 7 + k * 3) - 0.5) * 0.022; o.push([x0 + (x1 - x0) * t + j, y0 + (y1 - y0) * t + j * 1.6]); } } if (!closed) o.push(a[a.length - 1]); return o; };
    const landW = wig(land.slice(0, -1)).concat([[1, 1]]), isleW = wig(isle, true);
    land.length = 0; land.push(...landW); isle.length = 0; isle.push(...isleW);
    s += poly(land.map(v => cpj(...v)), '#c9b07a', op(0.85)) + L(line(land.slice(0, -1).map(v => cpj(v[0] + 0.012, v[1] + 0.012))), '#a88a5a', 5, op(0.35)) + L(line(land.slice(0, -1).map(v => cpj(...v))), '#6a4a2a', 1.8, op(0.8)) +
      poly(isle.map(v => cpj(...v)), '#c9b07a', op(0.85)) + L(line(isle.concat([isle[0]]).map(v => cpj(...v))), '#6a4a2a', 1.6, op(0.7));
    let rh = '';
    [[0.38, 0.55], [0.86, 0.18]].forEach(([a, b], k) => { for (let i = 0; i < 16; i++) { const t = i / 16 * Math.PI * 2, e = [a + 1.4 * Math.cos(t), b + 1.4 * Math.sin(t) * CW / CH]; const k2 = Math.min(...[e[0] < 0 ? (0 - a) / (e[0] - a) : 1, e[0] > 1 ? (1 - a) / (e[0] - a) : 1, e[1] < 0 ? (0 - b) / (e[1] - b) : 1, e[1] > 1 ? (1 - b) / (e[1] - b) : 1]); rh += line([cpj(a, b), cpj(a + (e[0] - a) * k2, b + (e[1] - b) * k2)]); } });
    s += L(rh, '#8a5a3a', 1.1, op(0.32));
    // 海図の上の小さな方位図（星形、文字なし）
    const star = (a, b, r, n) => arr(n * 2, i => { const t = i / (n * 2) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.3 : r; return cpj(a + rr * Math.cos(t) * CH / CW, b + rr * Math.sin(t)); });
    s += poly(star(0.86, 0.18, 0.12, 8), '#8a5a3a', op(0.5)) + poly(star(0.86, 0.18, 0.07, 4), '#a8452f', op(0.5)) + L(line(arr(21, i => { const t = i / 20 * Math.PI * 2; return cpj(0.86 + 0.13 * Math.cos(t) * CH / CW, 0.18 + 0.13 * Math.sin(t)); })), '#6a4a2a', 1.2, op(0.6));
    // 海の小さな波の印
    s += L(rep(7, i => { const a = 0.08 + 0.06 * i + 0.05 * rnd(i), b = 0.72 + 0.16 * rnd(i + 4); return line([cpj(a, b), cpj(a + 0.015, b - 0.012), cpj(a + 0.03, b)]); }), '#6a4a2a', 1.1, op(0.5));
    // 端の汚れ（古び）
    s += poly(chartEdge.map(v => cpj(...v)), id('ce'));

    // 巻いた海図（奥左）と砂時計（奥右）
    const roll = (x0, x1, z, r) => { const a = p(x0, r, z), b = p(x1, r, z), rp = (x, ang) => p(x, r + r * Math.sin(ang), z - r * Math.cos(ang)); return poly([p(x0 + 0.06, 0, z + 0.03), p(x1 + 0.08, 0, z + 0.03), p(x1 + 0.1, 0, z + 0.09), p(x0 + 0.08, 0, z + 0.09)], '#1e140c', op(0.3)) + poly(arr(13, i => rp(x0, -Math.PI / 2 + i * Math.PI / 12)).concat(arr(13, i => rp(x1, Math.PI / 2 - i * Math.PI / 12))), id('rl')) + E(...rp(x0 - 0.002, 0), 7, Math.abs(rp(x0, Math.PI / 2)[1] - rp(x0, -Math.PI / 2)[1]) / 2, '#d9c8a2') + E(...rp(x0 - 0.003, 0), 3, 4, '#a8946e') + R(...p(x0 + 0.25, 2 * r + 0.002, z), 10, 6, '#8a3a2e'); };
    s += roll(-0.78, -0.3, 1.18, 0.035);
    const glass = (x, z) => {
      const [bx0, by0] = p(x, 0, z), [, ty] = p(x, 0.2, z), k = (by0 - ty) / 0.2, w = 0.055 * k, h = by0 - ty;
      return E(bx0 + w * 1.6, by0 + 4, w * 2.2, w * 0.4, '#1e140c', op(0.35)) +
        E(bx0, by0 - 3, w * 1.25, w * 0.35, '#5a4232') + R(bx0 - w * 1.25, by0 - 12, w * 2.5, 10, '#6e5238') + E(bx0, by0 - 12, w * 1.25, w * 0.35, '#8a6a4e') +
        rep(3, i => { const xx = bx0 + [-1, 0.2, 1][i] * w * 1.05; return R(xx - 3, ty + 10, 6, h - 22, i === 2 ? '#4e3a2a' : '#7a5a3e'); }) +
        P(`M${q(bx0 - w * 0.8)} ${q(by0 - 12)}Q${q(bx0 - w * 0.9)} ${q(by0 - h * 0.38)} ${q(bx0 - 3)} ${q(by0 - h / 2)}Q${q(bx0 - w * 0.9)} ${q(ty + h * 0.38)} ${q(bx0 - w * 0.8)} ${q(ty + 12)}H${q(bx0 + w * 0.8)}Q${q(bx0 + w * 0.9)} ${q(ty + h * 0.38)} ${q(bx0 + 3)} ${q(by0 - h / 2)}Q${q(bx0 + w * 0.9)} ${q(by0 - h * 0.38)} ${q(bx0 + w * 0.8)} ${q(by0 - 12)}Z`, '#dfe8ea', op(0.4)) +
        P(`M${q(bx0 - w * 0.75)} ${q(by0 - 12)}Q${q(bx0 - w * 0.7)} ${q(by0 - h * 0.28)} ${q(bx0)} ${q(by0 - h * 0.3)}Q${q(bx0 + w * 0.7)} ${q(by0 - h * 0.28)} ${q(bx0 + w * 0.75)} ${q(by0 - 12)}Z`, '#d4b48a') + P(`M${q(bx0 - w * 0.4)} ${q(ty + h * 0.3)}Q${q(bx0)} ${q(ty + h * 0.45)} ${q(bx0 - 2)} ${q(by0 - h / 2)}H${q(bx0 + 2)}Q${q(bx0)} ${q(ty + h * 0.45)} ${q(bx0 + w * 0.4)} ${q(ty + h * 0.3)}Z`, '#d4b48a') + R(bx0 - 1, by0 - h / 2, 2, h * 0.2, '#d4b48a') +
        L(`M${q(bx0 - w * 0.55)} ${q(ty + 16)}Q${q(bx0 - w * 0.75)} ${q(ty + h * 0.3)} ${q(bx0 - w * 0.3)} ${q(ty + h * 0.42)}`, '#fff', 2, op(0.6)) +
        R(bx0 - w * 1.25, ty, w * 2.5, 12, '#6e5238') + E(bx0, ty, w * 1.25, w * 0.35, '#a8875e');
    };
    s += glass(0.4, 1.17);
    // インク壺と羽根ペン（左）
    const [ix, iy] = p(-0.38, 0, 1.0), [, it] = p(-0.38, 0.05, 1.0), iw = (iy - it) * 0.75;
    s += E(ix + iw * 1.2, iy + 2, iw * 1.4, iw * 0.3, '#1e140c', op(0.35)) + P(`M${q(ix - iw)} ${q(iy)}Q${q(ix - iw * 1.1)} ${q(it + 6)} ${q(ix - iw * 0.5)} ${q(it)}H${q(ix + iw * 0.5)}Q${q(ix + iw * 1.1)} ${q(it + 6)} ${q(ix + iw)} ${q(iy)}Z`, id('ik')) + E(ix, it, iw * 0.5, iw * 0.15, '#14100c') +
      L(`M${q(ix - iw * 0.7)} ${q(iy - 6)}Q${q(ix - iw * 0.8)} ${q(it + 10)} ${q(ix - iw * 0.35)} ${q(it + 4)}`, '#fff', 2, op(0.35)) +
      P(`M${q(ix + 2)} ${q(it)}L${q(ix - 48)} ${q(it - 100)}Q${q(ix - 82)} ${q(it - 140)} ${q(ix - 66)} ${q(it - 160)}Q${q(ix - 40)} ${q(it - 128)} ${q(ix + 6)} ${q(it - 2)}Z`, '#ece6da') + P(`M${q(ix + 2)} ${q(it)}L${q(ix - 48)} ${q(it - 100)}Q${q(ix - 82)} ${q(it - 140)} ${q(ix - 66)} ${q(it - 160)}Q${q(ix - 62)} ${q(it - 122)} ${q(ix - 2)} ${q(it)}Z`, '#bcb4a6') + SL(`M${q(ix + 1)} ${q(it)}L${q(ix - 66)} ${q(it - 160)}`, '#8a8070', 1.5);
    // ---- 羅針盤（木箱・開いたふた・ジンバルの輪・方位盤） ----
    const B = [0.02, 0.98], hb = 0.12, Hb = 0.09;
    const bp = (x, y, z) => p(B[0] + x, y, B[1] + z);
    const bq = (a, f, x = '') => poly(a.map(v => bp(...v)), f, x);
    s += bq([[-hb + 0.03, 0, hb + 0.02], [hb + 0.07, 0, hb + 0.02], [hb + 0.07, 0, -hb + 0.05], [hb, 0, -hb]], '#1e140c', op(0.4)) + bq([[-hb, 0, -hb], [hb, 0, -hb], [hb + 0.16, 0, hb + 0.18], [-hb + 0.12, 0, hb + 0.2]], '#1e140c', op(0.18));
    // ふた（後ろの蝶番で開いて、少し後ろへ倒れる）
    const lid = (x, t) => [x, Hb + 0.235 * Math.cos(0.62) * t, hb + 0.235 * Math.sin(0.62) * t];
    s += bq([lid(-hb, 0), lid(hb, 0), lid(hb, 1), lid(-hb, 1)], id('ld')) + bq([lid(-hb + 0.02, 0.08), lid(hb - 0.02, 0.08), lid(hb - 0.02, 0.92), lid(-hb + 0.02, 0.92)], '#6e5036', op(0.35)) + bq([lid(-hb + 0.03, 0.12), lid(hb - 0.03, 0.12), lid(hb - 0.03, 0.88), lid(-hb + 0.03, 0.88)], '#b08c64', op(0.6)) +
      bq([lid(hb, 0), lid(hb + 0.012, 0), lid(hb + 0.012, 1), lid(hb, 1)], '#4a3424');
    // 箱：前面（明るい）・右面（暗い）・上の縁
    s += bq([[-hb, 0, -hb], [hb, 0, -hb], [hb, Hb, -hb], [-hb, Hb, -hb]], id('bf')) + bq([[hb, 0, -hb], [hb, 0, hb], [hb, Hb, hb], [hb, Hb, -hb]], '#4e3626') +
      bq([[-hb, Hb, -hb], [hb, Hb, -hb], [hb, Hb, hb], [-hb, Hb, hb]], '#c9a37a') + bq([[-hb + 0.012, Hb, -hb + 0.012], [hb - 0.012, Hb, -hb + 0.012], [hb - 0.012, Hb, hb - 0.012], [-hb + 0.012, Hb, hb - 0.012]], '#3a2818') +
      L(line([bp(-hb, Hb * 0.5, -hb), bp(hb, Hb * 0.5, -hb)]), '#3a2818', 1.2, op(0.4)) + bq([[-0.015, Hb * 0.35, -hb], [0.015, Hb * 0.35, -hb], [0.015, Hb * 0.85, -hb], [-0.015, Hb * 0.85, -hb]], '#c9a24a');
    // 円（箱の座標の水平面）
    const circ = (r, y, n = 40) => arr(n, i => { const t = i / n * Math.PI * 2; return bp(r * Math.cos(t), y, r * Math.sin(t)); });
    const ring2 = (r0, r1, y, f) => P('M' + pts(circ(r0, y)) + 'ZM' + pts(circ(r1, y).reverse()) + 'Z', f);
    const yc = Hb - 0.012;
    s += P('M' + pts(circ(0.105, yc - 0.004)) + 'Z', '#2a1c12') + ring2(0.104, 0.094, yc, id('gm')) + // ジンバルの外輪
      SL(line([bp(-0.104, yc, 0), bp(-0.094, yc, 0)]) + line([bp(0.094, yc, 0), bp(0.104, yc, 0)]), '#6a4a1a', 4) +
      ring2(0.092, 0.086, yc + 0.003, '#8a6a24') + P('M' + pts(circ(0.088, yc + 0.003)) + 'Z', id('bw')) + ring2(0.09, 0.084, yc + 0.006, id('gm'));
    // 方位盤（32方位。長い8本は黒と赤、その間に短い先）
    const yk = yc + 0.004, rk = 0.08;
    const rose = (n, R0, r0, f, rot = 0) => { let d = ''; for (let i = 0; i < n; i++) { const t = rot + i / n * Math.PI * 2, tw = Math.PI / n; d += 'M' + pts([bp(0, yk, 0), bp(r0 * Math.cos(t - tw), yk, r0 * Math.sin(t - tw)), bp(R0 * Math.cos(t), yk, R0 * Math.sin(t)), bp(r0 * Math.cos(t + tw), yk, r0 * Math.sin(t + tw))]) + 'Z'; } return P(d, f); };
    const NA = -Math.PI / 2 + 0.35; // 北の向き
    s += ring2(rk, rk - 0.008, yk, '#3a2a1e') + L(rep(32, i => { const t = NA + i / 32 * Math.PI * 2; return line([bp((rk - 0.008) * Math.cos(t), yk, (rk - 0.008) * Math.sin(t)), bp((rk - 0.014) * Math.cos(t), yk, (rk - 0.014) * Math.sin(t))]); }), '#3a2a1e', 1.1, op(0.7)) +
      rose(16, 0.058, 0.012, '#8a7a5a', NA + Math.PI / 16) + rose(8, 0.064, 0.014, '#a8452f', NA + Math.PI / 8) + rose(4, 0.068, 0.016, '#2f2a28', NA) +
      rose(4, 0.068, 0.016, '#6e6a60', NA).replace(/d="/, 'opacity="0.35" d="');
    // 北の百合の飾り・東の十字・中心の軸
    const fl = (r, dw) => bp(r * Math.cos(NA) + dw * Math.cos(NA + Math.PI / 2), yk, r * Math.sin(NA) + dw * Math.sin(NA + Math.PI / 2));
    s += poly([fl(0.07, 0), fl(0.062, 0.006), fl(0.057, 0.003), fl(0.06, 0), fl(0.057, -0.003), fl(0.062, -0.006)], '#2f2a28') + poly([fl(0.066, 0.004), fl(0.072, 0.01), fl(0.074, 0.006)], '#2f2a28') + poly([fl(0.066, -0.004), fl(0.072, -0.01), fl(0.074, -0.006)], '#2f2a28');
    const EA = NA + Math.PI / 2, ep = (r, dw) => bp(r * Math.cos(EA) + dw * Math.cos(EA + Math.PI / 2), yk, r * Math.sin(EA) + dw * Math.sin(EA + Math.PI / 2));
    s += SL(line([ep(0.064, -0.006), ep(0.064, 0.006)]) + line([ep(0.058, 0), ep(0.07, 0)]), '#a8452f', 2.5) + C(...bp(0, yk + 0.002, 0), 5, '#c9a24a') + C(...bp(0, yk + 0.002, 0), 2, '#5a4020');
    // ガラスの映り込み（左上の光）
    s += poly(arr(12, i => { const t = Math.PI * 0.75 + i / 11 * Math.PI * 0.5; return bp(0.082 * Math.cos(t), yk + 0.006, 0.082 * Math.sin(t)); }).concat([bp(-0.02, yk + 0.006, -0.03)]), '#fff', op(0.16)) + P('M' + pts(circ(0.086, yk + 0.006)) + 'Z', id('gs'));

    // ディバイダー（2本の脚、上の蝶番。海図の上に寝かせる）
    const dv = (a, b, y = 0.004) => p(...ch(a, b, y));
    const hinge = dv(0.66, 0.12, 0.012), l1 = dv(0.5, 0.06), l2 = dv(0.56, 0.02);
    s += L(line([dv(0.665, 0.11), dv(0.51, 0.045)]) + line([dv(0.665, 0.11), dv(0.575, 0.005)]), '#1e140c', 5, op(0.3)) +
      SL(line([hinge, l1]), '#8a6a24', 5) + SL(line([hinge, l2]), '#8a6a24', 5) + SL(line([hinge, l1]), '#e2c27e', 1.8) + SL(line([hinge, l2]), '#e2c27e', 1.8) + C(...hinge, 7, '#a8873e') + C(hinge[0] - 2, hinge[1] - 2, 3, '#f4dc8a');
    const defs = '<defs>' +
      lgu(u + 'fwl', 0, 0, 1600, 0, [[0, '#7a5c44'], [0.45, '#5e4634'], [1, '#3e2c20']]) +
      lgu(u + 'ftb', 0, wy, 1600, 900, [[0, '#7a5638'], [0.5, '#5e3e28'], [1, '#3e2818']]) +
      lgu(u + 'fcp', 200, 300, 1500, 800, [[0, '#f3e6c4'], [0.6, '#e6d4aa'], [1, '#cdb688']]) +
      `<radialGradient id="${u}fce" cx=".5" cy=".5" r=".72"><stop offset=".6" stop-color="#8a5a2a" stop-opacity="0"/><stop offset="1" stop-color="#8a5a2a" stop-opacity=".45"/></radialGradient>` +
      lgb(u + 'fik', 0, 0, 1, 0, [[0, '#4a4e52'], [0.4, '#2a2e32'], [1, '#14161a']]) + lgb(u + 'frl', 0, 0, 0, 1, [[0, '#f0e2c0'], [0.5, '#d9c49c'], [1, '#9a845e']]) +
      lgb(u + 'fld', 0, 0, 1, 0, [[0, '#b8946e'], [1, '#8a6a4e']]) + lgb(u + 'fbf', 0, 0, 1, 0, [[0, '#a8835c'], [1, '#7a5a3e']]) +
      lgb(u + 'fgm', 0, 0, 1, 1, [[0, '#f4dc8a'], [0.4, '#c9a24a'], [1, '#6a4a1a']]) +
      rgb(u + 'fbw', 0.4, 0.4, 0.6, [[0, '#f3ead6'], [0.8, '#e6dcc2'], [1, '#b9a882']]) +
      rgb(u + 'fgs', 0.35, 0.3, 0.7, [[0, '#fff', 0.18], [0.6, '#fff', 0.04], [1, '#c9d8d6', 0.12]]) + '</defs>';
    // 窓の光（左上から差す光の帯）
    const beam = P('M0 0H620L1250 900H0Z', '#fff2d6', op(0.07));
    return defs + s + beam;
  },
};

/* ---------- 蒸気機関車（19世紀中ごろの形：2-4-0 のテンダー機と、4輪の区分室客車。1826〜1912年） ---------- */
// 寸法の目安：軌間 1.435m、動輪の直径 1.7m（2軸を連結棒でつなぐ）、先輪 1.1m、ボイラーの中心の高さ 2.1m・直径 1.25m、煙突の上まで 4.1m、
// 客車は長さ 7m・幅 2.5m・屋根まで 3.1m、1両に区分室 3つ（それぞれ横に扉）、車輪 1.0m
HD['steam-train'] = {
  name: '蒸気機関車',
  o: { far: 'hills', hz: 500, seed: 31, sunAt: [240, 150] },
  draw: u => {
    const id = s => url(u + 'f' + s);
    const p = cam(1250, 800, 500, 2.4);
    const th = 0.62, O = [-1.22, 0, 14];
    const T = xf(O[0], 0, O[2], Math.PI + th); // 前（a）は左手前、横（c）は + が手前
    const pt = (a, y, c) => p(...T(a, y, c)), pqt = (a, f, x = '') => poly(a.map(v => pt(...v)), f, x), lnt = a => line(a.map(v => pt(...v)));
    const pp = (a, y, c) => p(...T(a, y + 0.53, c)); // 車両はレールの上（0.53m）に載せる
    const pq = (a, f, x = '') => poly(a.map(v => pp(...v)), f, x);
    const ln = a => line(a.map(v => pp(...v)));
    // ---- 線路（盛り土・バラスト・枕木・レール） ----
    let trk = pqt([[12, 0, 3.4], [-90, 0, 3.4], [-90, 0.05, 2.2], [12, 0.05, 2.2]], '#7d8a52') + pqt([[12, 0.05, 2.2], [-90, 0.05, 2.2], [-90, 0.35, 1.5], [12, 0.35, 1.5]], '#9c8f78') +
      pqt([[12, 0.35, 1.5], [-90, 0.35, 1.5], [-90, 0.35, -1.5], [12, 0.35, -1.5]], id('bal'));
    let sl = '';
    for (let a = 11.6; a > -40; a -= 0.85) sl += 'M' + pts([pt(a, 0.4, 1.3), pt(a - 0.25, 0.4, 1.3), pt(a - 0.25, 0.4, -1.3), pt(a, 0.4, -1.3)]) + 'Z';
    trk += P(sl, '#5a4434') + L(sl.replace(/Z/g, ''), '#3a2c22', 0.8, op(0.4));
    for (const c of [0.72, -0.72]) trk += SL(lnt([[12, 0.5, c], [-90, 0.5, c]]), '#4a4e52', 5) + SL(lnt([[12, 0.53, c], [-90, 0.53, c]]), '#c9cdd0', 1.6, op(0.8));
    // ---- 汽車の部品 ----
    const ring = (a, y, r, c0 = 0, n = 20) => arr(n, i => { const t = i / n * Math.PI * 2; return pp(a, y + r * Math.sin(t), c0 + r * Math.cos(t)); });
    const cyl = (a0, a1, y, r, f, c0 = 0) => poly(hull(ring(a0, y, r, c0).concat(ring(a1, y, r, c0))), f);
    const wheelD = (a, r, c, k, spokes = 14, cw = false) => {
      const y = r, rr = (rad, n = 32) => arr(n, i => { const t = i / n * Math.PI * 2; return pp(a + rad * Math.cos(t), y + rad * Math.sin(t), c); });
      const ring2 = (r0, r1, f) => P('M' + pts(rr(r0)) + 'ZM' + pts(rr(r1).reverse()) + 'Z', f);
      const spk = rep(spokes, i => { const t = i / spokes * Math.PI * 2 + k; return line([pp(a + r * 0.18 * Math.cos(t), y + r * 0.18 * Math.sin(t), c), pp(a + r * 0.86 * Math.cos(t), y + r * 0.86 * Math.sin(t), c)]); });
      const cwp = cw ? (() => { const t0 = k + Math.PI; return poly(arr(9, i => { const t = t0 - 0.8 + i * 0.2; return pp(a + r * 0.84 * Math.cos(t), y + r * 0.84 * Math.sin(t), c); }).concat(arr(9, i => { const t = t0 + 0.8 - i * 0.2; return pp(a + r * 0.45 * Math.cos(t), y + r * 0.45 * Math.sin(t), c); })), '#2a2c2e'); })() : '';
      return ring2(r, r * 0.9, '#2a2c2e') + ring2(r * 0.97, r * 0.93, '#8a9096') + ring2(r * 0.9, r * 0.84, '#3a3e42') + SL(spk, '#33383e', r * 7) + SL(spk, '#6a7078', r * 2.4, op(0.7)) + cwp +
        poly(rr(r * 0.2, 14), '#3a3e42') + C(...pp(a, y, c * 1.04), r * 5, '#5a6068');
    };
    // 客車（a0 は中心、L は長さ）
    const coach = (a0, k) => {
      const hl = 3.5, w = 1.25, y0 = 1.05, y1 = 2.7, yr = 3.05;
      const sec = (a) => [[a, y0, -w], [a, y1, -w]].concat(arr(9, i => { const t = Math.PI - i * Math.PI / 8; return [a, y1 + (yr - y1) * Math.sin(t), w * Math.cos(t)]; })).concat([[a, y0, w]]);
      let s = pq([[a0 + 3.2, 0.62, 1.0], [a0 - 3.2, 0.62, 1.0], [a0 - 3.2, 1.05, 1.0], [a0 + 3.2, 1.05, 1.0]], '#2a2622') + // 台枠
        rep(2, i => { const aw = a0 + (i ? -2.2 : 2.2); return pq([[aw + 0.9, 0.85, 1.02], [aw - 0.9, 0.85, 1.02], [aw - 0.6, 0.95, 1.02], [aw + 0.6, 0.95, 1.02]], '#3a3530') + wheelD(aw, 0.5, 0.75, k + i, 10) + pq([[aw + 0.18, 0.4, 1.0], [aw - 0.18, 0.4, 1.0], [aw - 0.18, 1.0, 1.0], [aw + 0.18, 1.0, 1.0]], '#2e2a26'); });
      // 屋根（上から少し見える）・前の妻面・手前の側面
      s += poly(hull(sec(a0 + hl).slice(1, 11).concat(sec(a0 - hl).slice(1, 11)).map(v => pp(...v))), id('rf')) + pq(sec(a0 + hl), '#5e3e2c') + pq([[a0 + hl, y0, w], [a0 - hl, y0, w], [a0 - hl, y1, w], [a0 + hl, y1, w]], id('cs'));
      // 区分室：扉（窓付き）と両わきの窓、腰の板
      for (let i = 0; i < 3; i++) {
        const ac = a0 + 2.3 - i * 2.3;
        s += pq([[ac + 0.38, y0 + 0.08, w], [ac - 0.38, y0 + 0.08, w], [ac - 0.38, y1 - 0.12, w], [ac + 0.38, y1 - 0.12, w]], '#6e4a34') +
          pq([[ac + 0.28, 1.95, w], [ac - 0.28, 1.95, w], [ac - 0.28, 2.5, w], [ac + 0.28, 2.5, w]], id('gw')) +
          pq([[ac + 1.05, 1.95, w], [ac + 0.55, 1.95, w], [ac + 0.55, 2.45, w], [ac + 1.05, 2.45, w]], id('gw')) + pq([[ac - 0.55, 1.95, w], [ac - 1.05, 1.95, w], [ac - 1.05, 2.45, w], [ac - 0.55, 2.45, w]], id('gw')) +
          C(...pp(ac - 0.3, 1.6, w), 2, '#c9a24a');
      }
      s += L(ln([[a0 + hl, 1.8, w], [a0 - hl, 1.8, w]]) + ln([[a0 + hl, y1 - 0.05, w], [a0 - hl, y1 - 0.05, w]]), '#d9b88a', 1.6, op(0.5)) +
        L(ln([[a0 + hl, y0 + 0.02, w], [a0 - hl, y0 + 0.02, w]]), '#2a1a12', 3, op(0.6)) +
        rep(2, i => { const ab = a0 + (i ? -hl : hl), d = i ? -0.35 : 0.35; return rep(2, j => { const cb = j ? 0.8 : -0.8; return SL(ln([[ab, 0.95, cb], [ab + d, 0.95, cb]]), '#2a2622', 5) + poly(ring(ab + d, 0.95, 0.15, cb, 10), '#3a3e42'); }); });
      return s;
    };
    // 炭水車（テンダー）
    const tender = () => {
      const a0 = -3.9, a1 = -7.6, w = 1.2;
      return rep(3, i => wheelD(a0 - 0.6 - i * 1.25, 0.55, 0.75, i, 10)) +
        pq([[a0, 1.15, -w], [a0, 2.35, -w], [a0, 2.35, w], [a0, 1.15, w]], '#3a4636') + pq([[a0, 2.35, -w], [a1, 2.35, -w], [a1, 2.35, w], [a0, 2.35, w]], '#2a3326') +
        pq([[a0 - 0.2, 2.35, -w + 0.1], [a0 - 0.6, 2.75, -0.5], [a0 - 1.6, 2.85, 0.1], [a0 - 2.6, 2.6, 0.5], [a1 + 0.2, 2.35, w - 0.1], [a0 - 0.2, 2.35, w - 0.1]], '#1c1c1e') +
        pq([[a0, 1.15, w], [a1, 1.15, w], [a1, 2.35, w], [a0, 2.35, w]], id('tn')) + L(ln([[a0 - 0.08, 1.3, w], [a1 + 0.08, 1.3, w], [a1 + 0.08, 2.2, w], [a0 - 0.08, 2.2, w], [a0 - 0.08, 1.3, w]]), '#c9a24a', 2, op(0.75)) +
        pq([[a0, 0.95, w], [a1, 0.95, w], [a1, 1.15, w], [a0, 1.15, w]], '#2a2622');
    };
    // 機関車
    const loco = () => {
      let s = '';
      const BY = 2.1, BR = 0.62;
      // 奥の車輪と台枠
      s += wheelD(2.5, 0.55, -0.75, 0.3, 10) + wheelD(0.4, 0.85, -0.75, 0.9, 16, true) + wheelD(-1.8, 0.85, -0.75, 0.9, 16, true);
      s += pq([[3.05, 0.75, 0.62], [-3.3, 0.75, 0.62], [-3.3, 1.25, 0.62], [3.05, 1.25, 0.62]], '#2a2c2e');
      // 火室・ボイラー・煙室（円筒）
      s += cyl(-2.6, 2.25, BY, BR, id('bo')) + pq([[-2.6, 1.25, 0.66], [-1.9, 1.25, 0.66], [-1.9, 2.2, 0.66], [-2.6, 2.2, 0.66]], '#2c4030') + cyl(2.2, 2.95, BY, BR + 0.06, id('sb'));
      // ボイラーの帯（真ちゅう）
      s += [-1.9, -0.6, 0.9, 2.2].map(a => SL(line(arr(11, i => { const t = -0.2 + i * 0.16; return pp(a, BY + (BR + 0.01) * Math.sin(t + 0.25), (BR + 0.01) * Math.cos(t + 0.25)); })), '#c9a24a', 2.5)).join('');
      // 煙突（銅の縁）・蒸気ドーム（真ちゅう）・安全弁
      s += poly(hull(arr(16, i => { const t = i / 16 * Math.PI * 2; return pp(2.6 + 0.26 * Math.cos(t), BY + BR - 0.05, 0.26 * Math.sin(t)); }).concat(arr(16, i => { const t = i / 16 * Math.PI * 2; return pp(2.6 + 0.2 * Math.cos(t), 3.85, 0.2 * Math.sin(t)); }))), id('ch')) +
        poly(hull(arr(16, i => { const t = i / 16 * Math.PI * 2; return pp(2.6 + 0.22 * Math.cos(t), 3.8, 0.22 * Math.sin(t)); }).concat(arr(16, i => { const t = i / 16 * Math.PI * 2; return pp(2.6 + 0.32 * Math.cos(t), 4.12, 0.32 * Math.sin(t)); }))), id('cu')) +
        poly(arr(16, i => { const t = i / 16 * Math.PI * 2; return pp(2.6 + 0.3 * Math.cos(t), 4.12, 0.3 * Math.sin(t)); }), '#1a1a1a');
      const dome = (a, h, r) => poly(hull(arr(14, i => { const t = i / 14 * Math.PI * 2; return pp(a + r * Math.cos(t), BY + BR - 0.1, r * Math.sin(t)); }).concat(arr(9, i => { const t = i / 8 * Math.PI; return pp(a + r * Math.cos(t), BY + BR + h - r * 0.6 + r * 0.6 * Math.sin(t), 0); })).concat(arr(9, i => { const t = i / 8 * Math.PI; return pp(a, BY + BR + h - r * 0.6 + r * 0.6 * Math.sin(t), r * Math.cos(t)); }))), id('dm'));
      s += dome(0.15, 0.58, 0.34) + dome(-2.25, 0.4, 0.2);
      // 運転室（前の風よけ板と屋根、丸窓）
      s += pq([[-2.6, 1.25, 0.95], [-2.6, 2.95, 0.95], [-2.6, 3.15, 0.6], [-2.6, 3.2, 0], [-2.6, 3.15, -0.6], [-2.6, 2.95, -0.95], [-2.6, 1.25, -0.95]], '#33503c') +
        poly(ring(-2.6, 2.6, 0.17, 0.55, 12), '#c9d8d6') + SL(ln([[-2.58, 1.3, 0.95], [-2.58, 2.95, 0.95], [-2.58, 3.15, 0.6]]), '#6a8a6e', 2.5) + pq([[-2.62, 1.32, 0.95], [-3.1, 1.32, 0.95], [-3.1, 2.3, 0.95], [-2.62, 2.6, 0.95]], '#3a5a42') + pq([[-2.4, 3.18, 1.05], [-3.6, 3.18, 1.05], [-3.6, 3.22, -1.05], [-2.4, 3.22, -1.05]], '#4a4e52') + pq([[-2.4, 3.1, 1.05], [-3.6, 3.1, 1.05], [-3.6, 3.18, 1.05], [-2.4, 3.18, 1.05]], '#2a2c2e') +
        pq([[-2.65, 1.25, 0.95], [-3.6, 1.25, 0.95], [-3.6, 2.0, 0.95], [-2.65, 2.0, 0.95]], '#2c4030') + SL(ln([[-3.55, 2.0, 0.95], [-3.55, 3.1, 0.95]]), '#2a2c2e', 4);
      // 歩み板（ランボード）と、動輪の上のおおい（スプラッシャー）
      const t0 = Math.asin((1.32 - 0.85) / 0.93), sarc = a => arr(11, i => { const t = t0 + i / 10 * (Math.PI - 2 * t0); return [a + 0.93 * Math.cos(t), 0.85 + 0.93 * Math.sin(t), 1.0]; });
      const spl = a => pq(sarc(a), id('sp')) + pq(sarc(a).map(([x, y]) => [x, y, 0.62]).concat(sarc(a).reverse()), '#2c4030') + L(ln(sarc(a)), '#c9a24a', 3);
      // 手前の車輪・シリンダー・棒
      const k = 0.9, crank = a => [a + 0.3 * Math.cos(k), 0.85 + 0.3 * Math.sin(k), 0.98];
      s += wheelD(2.5, 0.55, 0.75, 0.3, 10) + wheelD(0.4, 0.85, 0.75, k, 16, true) + wheelD(-1.8, 0.85, 0.75, k, 16, true) +
        pq([[3.05, 1.32, 1.2], [-3.6, 1.32, 1.2], [-3.6, 1.32, 0.6], [3.05, 1.32, 0.6]], '#6a7078') + pq([[3.05, 1.25, 1.2], [-3.6, 1.25, 1.2], [-3.6, 1.32, 1.2], [3.05, 1.32, 1.2]], '#2a2c2e') + spl(0.4) + spl(-1.8) +
        SL(ln([crank(0.4), crank(-1.8)]), '#5a6068', 9) + SL(ln([crank(0.4), crank(-1.8)]), '#c9cdd0', 2.5) +
        cyl(1.6, 2.35, 0.95, 0.26, id('cy'), 1.02) + poly(ring(2.35, 0.95, 0.26, 1.02, 16), '#3a3e42') +
        SL(ln([[1.6, 0.95, 1.02], [1.25, 0.95, 1.02]]), '#9aa2aa', 5) + pq([[1.3, 0.85, 1.03], [0.95, 0.85, 1.03], [0.95, 1.05, 1.03], [1.3, 1.05, 1.03]], '#5a6068') +
        SL(ln([[1.1, 0.95, 1.04], crank(0.4)]), '#6a7078', 8) + SL(ln([[1.1, 0.97, 1.04], crank(0.4)]), '#d4d8dc', 2) + C(...pp(...crank(0.4)), 5, '#2a2c2e') + C(...pp(...crank(-1.8)), 5, '#2a2c2e');
      // 前の緩衝はり（赤）と緩衝器、煙室の扉、ランプ
      s += pq([[3.05, 0.85, 1.25], [3.05, 0.85, -1.25], [3.05, 1.3, -1.25], [3.05, 1.3, 1.25]], '#8a2f26') + pq([[3.05, 1.3, 1.25], [3.05, 1.3, -1.25], [2.95, 1.3, -1.25], [2.95, 1.3, 1.25]], '#c06a52');
      for (const c of [0.85, -0.85]) s += cyl(3.05, 3.45, 1.05, 0.09, '#3a3e42', c) + poly(ring(3.45, 1.05, 0.17, c, 14), '#5a6068') + poly(ring(3.47, 1.05, 0.12, c, 14), '#9aa2aa');
      s += poly(ring(2.96, BY, BR + 0.04, 0, 26), '#2c3032') + poly(ring(2.97, BY, BR - 0.12, 0, 26), '#3a3e42') + C(...pp(2.98, BY, 0.25), 4, '#9aa2aa') + C(...pp(2.98, BY, -0.25), 4, '#9aa2aa') +
        SL(ln([[2.98, BY, 0.22], [2.98, BY, -0.22]]), '#9aa2aa', 3);
      // ボイラーの上の手すり
      s += SL(ln([[2.2, BY + 0.35, 0.66], [-1.9, BY + 0.35, 0.66]]), '#c9cdd0', 2);
      return s;
    };
    // 地面に落ちる影（右奥へ）
    const shd = pqt([[3.4, 0.36, 1.3], [-30, 0.36, 1.3], [-30, 0.36, -3.4], [3.4, 0.36, -3.4]], '#2a2a1e', op(0.22));
    // 煙（煙突から後ろ＝右へ流れる）と、シリンダーの湯気
    const top = pp(2.6, 4.15, 0);
    let sm = '', sh2 = '';
    for (let i = 0; i < 40; i++) {
      const t = i / 39, sp = 20 + 110 * t, x = top[0] + 10 + t * 860 + 50 * (rnd(i) - 0.5) * t, y = top[1] - 30 - 210 * Math.sqrt(t) + 120 * t * t + sp * (rnd(i + 5) - 0.5) * 1.2, r = (16 + 70 * t) * (0.6 + 0.8 * rnd(i * 3 + 2));
      sh2 += C(x + r * 0.14, y + r * 0.2, r, '#8a857c', op(0.7 - 0.55 * t)); sm += C(x - r * 0.12, y - r * 0.14, r * 0.8, '#efebe3', op(0.8 - 0.62 * t));
    }
    const cy = pp(2.4, 0.9, 1.1);
    const steam = rep(7, i => C(cy[0] - 20 - i * 26, cy[1] + 10 - i * 4, 14 + i * 6, '#f4f2ee', op(0.6 - i * 0.07)));
    // 遠くの木と生け垣
    const hedges = rep(5, i => { const x0 = 40 + i * 330 + 80 * rnd(i), w = 160 + 120 * rnd(i + 3), y = 520 + 14 * rnd(i + 7); return R(x0, y - 9, w, 9, i % 2 ? '#56703f' : '#4e6a3c') + R(x0, y - 9, w, 3, '#7d9a5c', op(0.6)); });
    const trees = hedges + leafy(120, 560, 0.9, 1) + leafy(200, 548, 0.6, 2) + leafy(560, 520, 0.4, 3) + leafy(640, 516, 0.35, 4) + leafy(1490, 540, 0.7, 5);
    const defs = '<defs>' +
      lgb(u + 'fbal', 0, 0, 0, 1, [[0, '#a89c86'], [1, '#8a7e6a']]) + lgu(u + 'fbo', 0, 420, 0, 560, [[0, '#6a8a6e'], [0.35, '#3a5a42'], [1, '#1e3024']]) + lgu(u + 'fsb', 0, 420, 0, 560, [[0, '#5a5e62'], [0.4, '#2e3134'], [1, '#141618']]) +
      lgb(u + 'fch', 0, 0, 1, 0, [[0, '#4a4e52'], [0.35, '#2a2c2e'], [1, '#141516']]) + lgb(u + 'fcu', 0, 0, 1, 0, [[0, '#e09a6a'], [0.4, '#b06a40'], [1, '#6a3a20']]) +
      lgb(u + 'fdm', 0, 0, 1, 0.4, [[0, '#f4dc8a'], [0.4, '#c9a24a'], [1, '#6a4a1a']]) + lgb(u + 'fsp', 0, 0, 0, 1, [[0, '#4a6a52'], [1, '#2c4030']]) +
      lgb(u + 'fcy', 0, 0, 0, 1, [[0, '#6a7078'], [1, '#2a2c2e']]) + lgb(u + 'ftn', 0, 0, 0, 1, [[0, '#4a6a52'], [1, '#2c4030']]) +
      lgb(u + 'fcs', 0, 0, 0, 1, [[0, '#8f5e40'], [0.5, '#7a4e34'], [1, '#5e3a26']]) + lgb(u + 'frf', 0, 0, 0, 1, [[0, '#b9b4aa'], [1, '#7a766e']]) +
      lgb(u + 'fgw', 0, 0, 1, 1, [[0, '#c9d8d6'], [0.5, '#5a6a72'], [1, '#2a343a']]) + blur(u + 'fsm', 5) + '</defs>';
    return defs + trees + trk + shd + coach(-18.8, 1) + coach(-11.1, 0) + tender() + loco() + `<g filter="url(#${u}fsm)">${sh2}${sm}${steam}</g>`;
  },
};

/* ---------- 立体の面を明るさで塗る道具（テント・住居で使う） ---------- */
// faces：物の座標の点の列。O は物の中心（外向きの判定に使う）。Ls は光の来る向き（単位ベクトル）。cols は [影, 主, 光]
const hexc = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, t) => '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
const shadeOf = (cols, k) => { const [d, m, l] = cols.map(hexc); return k < 0.5 ? mixc(d, m, k * 2) : mixc(m, l, (k - 0.5) * 2); };
function solid(faces, Tw, p, Ls, cols, eye, amb = 0.18, extra = () => '') {
  const W = faces.map(f => f.map(v => Tw(...v)));
  const ctr = W.flat().reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]).map(v => v / W.flat().length);
  const out = [];
  W.forEach((f, i) => {
    const [a, b, c] = f, u1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u1[1] * u2[2] - u1[2] * u2[1], u1[2] * u2[0] - u1[0] * u2[2], u1[0] * u2[1] - u1[1] * u2[0]];
    const ln = Math.hypot(...n) || 1; n = n.map(v => v / ln);
    const fc = f.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]).map(v => v / f.length);
    if ((fc[0] - ctr[0]) * n[0] + (fc[1] - ctr[1]) * n[1] + (fc[2] - ctr[2]) * n[2] < 0) n = n.map(v => -v);
    const toCam = [-fc[0], eye - fc[1], -fc[2]];
    if (n[0] * toCam[0] + n[1] * toCam[1] + n[2] * toCam[2] <= 0) return;
    const k = Math.max(0, Math.min(1, amb + (1 - amb) * Math.max(0, n[0] * Ls[0] + n[1] * Ls[1] + n[2] * Ls[2])));
    out.push([Math.hypot(...fc.map((v, j) => v - [0, eye, 0][j])), poly(f.map(v => p(...v)), shadeOf(cols, k)) + extra(i, f, k)]);
  });
  return out.sort((x, y) => y[0] - x[0]).map(v => v[1]).join('');
}
// 地面に落ちる影（光の向きと反対へ投げる）
const castSh = (ptsW, Ls, p, f = '#2a2018', o = 0.3) => poly(hull(ptsW.map(([x, y, z]) => p(x - Ls[0] * y / Ls[1], 0, z - Ls[2] * y / Ls[1]))), f, op(o));

/* ---------- テント村（夕方の草原の丘に、布張りの棟形テントと壁付きテント。たき火と人影） ---------- */
// 寸法の目安：棟形（Ａ形）テントは長さ 2.6m・幅 2.4m・高さ 2.0m、壁付きテントは長さ 4m・幅 3m・壁 1.2m・棟 2.7m。張り綱と杭。
HD['tent-camp'] = {
  name: 'テント村',
  o: { time: 'evening', ground: 'steppe', hz: 600, seed: 41, sunAt: [250, 470] },
  draw: u => {
    const id = s => url(u + 'f' + s);
    const EYE = 1.75, p = cam(1050, 800, 600, EYE);
    const Ls = (() => { const v = [-0.86, 0.36, 0.16], l = Math.hypot(...v); return v.map(x => x / l); })();
    const canvas = ['#857a80', '#d2bd9c', '#fbdcae'], canvas2 = ['#7d7278', '#c4ae8a', '#f4cf98'];
    // 地面のうねり（中景の低い丘）と草むら
    // 遠くの山なみ（夕方のかすみで青紫に）
    const mt = (y0, amp, seed, f) => { let d = `M-20 ${y0}`; for (let x = -20; x <= 1640; x += 40) { const h = amp * (0.55 + 0.25 * Math.sin(seed + x * 0.006) + 0.15 * Math.sin(seed * 2 + x * 0.017) + 0.05 * Math.sin(x * 0.05 + seed)); d += `L${x} ${q(y0 - h)}`; } return P(d + `L1640 ${y0}Z`, f); };
    let s = mt(600, 190, 1.3, '#a88f9c') + mt(600, 120, 4.1, '#8e7a8c') + R(0, 470, 1600, 140, id('th')) + mt(604, 50, 7.7, '#8f8a6a');
    s += P('M-20 640Q300 600 620 618Q900 632 1180 604Q1400 586 1620 606V720H-20Z', '#a9a36a', op(0.55)) + P('M-20 700Q400 664 820 690Q1200 712 1620 676V900H-20Z', '#b9b177', op(0.5));
    s += L(rep(90, i => { const x = rnd(i) * 1600, y = 640 + rnd(i + 50) * 250, h = 4 + 10 * (y - 600) / 300; return `M${q(x)} ${q(y)}l-2 ${q(-h)}M${q(x + 3)} ${q(y)}l2 ${q(-h * 0.9)}`; }), '#7f7a46', 1.5, op(0.5));
    // テントの形
    const wedge = (x, z, yaw, k, sc = 1) => {
      const T = xf(x, 0, z, yaw), Tw = (a, y, c) => T(a * sc, y * sc, c * sc), L2 = 1.3, W2 = 1.2, H = 2.0;
      const faces = [[[L2, 0, -W2], [L2, H, 0], [-L2, H, 0], [-L2, 0, -W2]], [[L2, 0, W2], [L2, H, 0], [-L2, H, 0], [-L2, 0, W2]], [[L2, 0, -W2], [L2, H, 0], [L2, 0, W2]], [[-L2, 0, -W2], [-L2, H, 0], [-L2, 0, W2]]];
      const door = (i, f, kk) => i === 2 ? poly([[L2 + 0.01, 0, -0.35], [L2 + 0.01, 1.35, 0], [L2 + 0.01, 0, 0.35]].map(v => p(...Tw(...v))), '#2a221c', op(0.85)) + poly([[L2 + 0.02, 0, -0.35], [L2 + 0.02, 1.35, 0], [L2 + 0.02, 0, -0.75]].map(v => p(...Tw(...v))), shadeOf(canvas, kk * 0.8)) : '';
      const sh = castSh([[L2, 0, -W2], [L2, H, 0], [-L2, H, 0], [-L2, 0, -W2], [L2, 0, W2], [-L2, 0, W2]].map(v => Tw(...v)), Ls, p);
      const ropes = L([[L2, H, 0, L2 + 1.3, 0, 0], [-L2, H, 0, -L2 - 1.3, 0, 0], [L2 * 0.6, H * 0.5, W2 * 0.5, L2 * 0.6, 0, W2 + 0.9], [-L2 * 0.6, H * 0.5, W2 * 0.5, -L2 * 0.6, 0, W2 + 0.9], [L2 * 0.6, H * 0.5, -W2 * 0.5, L2 * 0.6, 0, -W2 - 0.9], [-L2 * 0.6, H * 0.5, -W2 * 0.5, -L2 * 0.6, 0, -W2 - 0.9]].map(([a, b, c, d, e, f]) => line([p(...Tw(a, b, c)), p(...Tw(d, e, f))])).join(''), '#4a3e34', 1.2, op(0.7));
      const pole = SL(line([p(...Tw(L2 + 0.02, 0, 0)), p(...Tw(L2 + 0.02, H + 0.25, 0))]), '#5a4232', 3);
      return sh + ropes + solid(faces, Tw, p, Ls, k ? canvas2 : canvas, EYE, 0.2, door) + pole +
        L(line([p(...Tw(0.43, 0.02, W2 * 0.99)), p(...Tw(0.43, H * 0.99, 0))]) + line([p(...Tw(-0.43, 0.02, W2 * 0.99)), p(...Tw(-0.43, H * 0.99, 0))]) + line([p(...Tw(0.43, 0.02, -W2 * 0.99)), p(...Tw(0.43, H * 0.99, 0))]) + line([p(...Tw(-0.43, 0.02, -W2 * 0.99)), p(...Tw(-0.43, H * 0.99, 0))]), '#6a5e54', 1, op(0.35));
    };
    const wall = (x, z, yaw, sc = 1) => {
      const T = xf(x, 0, z, yaw), Tw = (a, y, c) => T(a * sc, y * sc, c * sc), L2 = 2.0, W2 = 1.5, Hw = 1.2, H = 2.7, ov = 0.12;
      const faces = [[[L2, 0, -W2], [L2, Hw, -W2], [-L2, Hw, -W2], [-L2, 0, -W2]], [[L2, 0, W2], [L2, Hw, W2], [-L2, Hw, W2], [-L2, 0, W2]],
        [[L2, 0, -W2], [L2, Hw, -W2], [L2, H, 0], [L2, Hw, W2], [L2, 0, W2]], [[-L2, 0, -W2], [-L2, Hw, -W2], [-L2, H, 0], [-L2, Hw, W2], [-L2, 0, W2]],
        [[L2 + ov, Hw - 0.08, -W2 - ov], [L2 + ov, H, 0], [-L2 - ov, H, 0], [-L2 - ov, Hw - 0.08, -W2 - ov]], [[L2 + ov, Hw - 0.08, W2 + ov], [L2 + ov, H, 0], [-L2 - ov, H, 0], [-L2 - ov, Hw - 0.08, W2 + ov]]];
      const door = (i, f, kk) => i === 2 ? poly([[L2 + 0.01, 0, -0.4], [L2 + 0.01, 1.8, -0.05], [L2 + 0.01, 1.8, 0.05], [L2 + 0.01, 0, 0.4]].map(v => p(...Tw(...v))), '#2a221c', op(0.85)) : '';
      const sh = castSh([[L2, 0, -W2], [L2, Hw, -W2], [L2, H, 0], [-L2, H, 0], [-L2, Hw, W2], [-L2, 0, W2], [L2, 0, W2], [-L2, 0, -W2], [L2, Hw, W2], [-L2, Hw, -W2]].map(v => Tw(...v)), Ls, p);
      const ropes = L(rep(3, i => { const a = -L2 + 0.4 + i * (L2 * 2 - 0.8) / 2; return line([p(...Tw(a, Hw - 0.05, W2 + ov)), p(...Tw(a, 0, W2 + 1.2))]) + line([p(...Tw(a, Hw - 0.05, -W2 - ov)), p(...Tw(a, 0, -W2 - 1.2))]); }), '#4a3e34', 1.2, op(0.7));
      return sh + ropes + solid(faces, Tw, p, Ls, canvas, EYE, 0.2, door) + SL(line([p(...Tw(L2 + ov + 0.02, 0, 0)), p(...Tw(L2 + ov + 0.02, H + 0.3, 0))]), '#5a4232', 3.5);
    };
    // 遠くのテント（小さな三角）
    let farT = '';
    for (let i = 0; i < 12; i++) { const x = -26 + i * 4.6 + 2 * rnd(i), z = 38 + 18 * rnd(i + 4), [sx, sy] = p(x, 0, z), h = 1050 * 2 / z; farT += poly([[sx - h * 0.7, sy], [sx, sy - h], [sx + h * 0.7, sy]], i % 3 ? '#cdb898' : '#c0aa88', op(0.9)) + poly([[sx, sy - h], [sx + h * 0.7, sy], [sx + h * 0.15, sy]], '#8a7f82', op(0.6)) + R(sx - h * 0.7, sy - 1, h * 2.2, 3, '#5a5040', op(0.35)); }
    // たき火・三脚の鍋・人影
    const F = [0.9, 0, 9.2], [fx, fy] = p(...F);
    const glow = E(fx, fy - 10, 260, 90, id('tg'));
    const stones = rep(9, i => { const t = i / 9 * Math.PI * 2, [x, y] = p(F[0] + 0.45 * Math.cos(t), 0, F[2] + 0.35 * Math.sin(t)); return E(x, y, 11, 7, i % 2 ? '#6a625a' : '#7e766c'); });
    const flame = P(`M${q(fx - 26)} ${q(fy - 4)}Q${q(fx - 30)} ${q(fy - 50)} ${q(fx - 8)} ${q(fy - 86)}Q${q(fx - 4)} ${q(fy - 50)} ${q(fx + 6)} ${q(fy - 60)}Q${q(fx + 10)} ${q(fy - 96)} ${q(fx + 22)} ${q(fy - 112)}Q${q(fx + 40)} ${q(fy - 50)} ${q(fx + 28)} ${q(fy - 4)}Z`, '#f08a3a') +
      P(`M${q(fx - 14)} ${q(fy - 4)}Q${q(fx - 16)} ${q(fy - 36)} ${q(fx - 2)} ${q(fy - 56)}Q${q(fx + 4)} ${q(fy - 34)} ${q(fx + 12)} ${q(fy - 48)}Q${q(fx + 22)} ${q(fy - 30)} ${q(fx + 16)} ${q(fy - 4)}Z`, '#ffd27a') + R(fx - 34, fy - 8, 68, 8, '#3a2a20', ' rx="4"');
    const tri = SL(`M${q(fx - 58)} ${q(fy + 4)}L${q(fx + 2)} ${q(fy - 150)}L${q(fx + 62)} ${q(fy + 2)}M${q(fx + 2)} ${q(fy - 150)}L${q(fx + 8)} ${q(fy - 6)}`, '#4a3a2c', 3.5) + SL(`M${q(fx + 2)} ${q(fy - 150)}V${q(fy - 104)}`, '#2a2a2a', 1.5) +
      P(`M${q(fx - 18)} ${q(fy - 104)}H${q(fx + 22)}L${q(fx + 18)} ${q(fy - 80)}Q${q(fx + 2)} ${q(fy - 72)} ${q(fx - 14)} ${q(fy - 80)}Z`, '#2c2a28') + P(`M${q(fx - 18)} ${q(fy - 104)}H${q(fx - 4)}L${q(fx - 6)} ${q(fy - 78)}Q${q(fx - 12)} ${q(fy - 78)} ${q(fx - 14)} ${q(fy - 80)}Z`, '#8a6a4e', op(0.5));
    const smoke = `<g filter="url(#${u}ftb)">` + rep(10, i => C(fx + 10 + i * 26 + i * i * 2 + 14 * rnd(i), fy - 140 - i * 26, 12 + i * 6, '#d8cfc8', op(0.45 - i * 0.042))) + '</g>';
    // 座った人影（横向き。ひざを立てて、火の方へ手をのばす）
    const sit = (x, z, f, d) => { const [sx, sy] = p(x, 0, z), k = 1050 * 0.0105 / z, X = v => q(sx + v * k * d), Y = v => q(sy - v * k);
      return E(sx + 30 * k, sy + 2, 40 * k, 5 * k, '#2a2018', op(0.35)) +
        P(`M${X(-22)} ${Y(0)}Q${X(-26)} ${Y(30)} ${X(-16)} ${Y(52)}Q${X(-12)} ${Y(64)} ${X(-2)} ${Y(64)}Q${X(8)} ${Y(60)} ${X(10)} ${Y(50)}L${X(24)} ${Y(36)}L${X(30)} ${Y(38)}L${X(28)} ${Y(30)}L${X(14)} ${Y(38)}L${X(8)} ${Y(30)}L${X(22)} ${Y(32)}Q${X(30)} ${Y(30)} ${X(32)} ${Y(20)}L${X(34)} ${Y(0)}Z`, f) + C(sx + 0 * d, sy - 74 * k, 9.5 * k, f); };
    const who = (x, z, arms) => { const [sx, sy] = p(x, 0, z), h = 1050 * 1.72 / z; return castSh([[...p(x, 0, z)]].length ? [[x - 0.2, 0, z], [x + 0.2, 0, z], [x, 1.7, z]] : [], Ls, p, '#2a2018', 0.3) + man(sx, sy, h, '#3a3034', arms); };
    const people = sit(-0.4, 9.0, '#2e282c', 1) + sit(2.0, 9.9, '#33292a', -1) + who(-1.4, 10.6, [[-4, 42], [12, 34]]) + who(5.6, 15.5, [[-6, 40], [6, 40]]);
    const fire = glow + stones + flame + tri;
    // 杭と、荷物の箱・たる
    const crate = (x, z) => solid([[[0.35, 0, -0.3], [0.35, 0.5, -0.3], [-0.35, 0.5, -0.3], [-0.35, 0, -0.3]], [[0.35, 0, 0.3], [0.35, 0.5, 0.3], [-0.35, 0.5, 0.3], [-0.35, 0, 0.3]], [[0.35, 0, -0.3], [0.35, 0.5, -0.3], [0.35, 0.5, 0.3], [0.35, 0, 0.3]], [[-0.35, 0, -0.3], [-0.35, 0.5, -0.3], [-0.35, 0.5, 0.3], [-0.35, 0, 0.3]], [[0.35, 0.5, -0.3], [-0.35, 0.5, -0.3], [-0.35, 0.5, 0.3], [0.35, 0.5, 0.3]]], xf(x, 0, z, 0.3), p, Ls, ['#4a3a34', '#8a6a4e', '#c9a06e'], EYE);
    // 奥から手前へ
    const items = [
      [44, () => farT],
      [24, () => wedge(-9.5, 25, -0.7, 1, 0.95) + wedge(8.6, 23, Math.PI + 0.6, 0, 0.95) + wedge(-3.8, 28, -1.1, 1)],
      [17, () => wall(-0.9, 17.5, -1.15)],
      [14, () => wedge(-6.0, 14, -0.85, 0) + wedge(6.2, 13.5, Math.PI + 0.95, 1)],
      [12, () => crate(3.4, 11.8) + crate(3.9, 12.4)],
      [10, () => fire + people + smoke],
    ];
    const defs = '<defs>' + lgu(u + 'fth', 0, 470, 0, 610, [[0, '#e8a07a', 0], [0.8, '#eaa77a', 0.55], [1, '#eaa77a', 0.2]]) + `<radialGradient id="${u}ftg"><stop offset="0" stop-color="#ffb060" stop-opacity=".55"/><stop offset=".5" stop-color="#ff9a4a" stop-opacity=".15"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>` + blur(u + 'ftb', 4) + '</defs>';
    return defs + s + items.map(v => v[1]()).join('');
  },
};

/* ---------- 縄文の集落（竪穴住居。茅ぶきの円すい形の屋根、周りに土手、煙出しと入口のひさし。−3000〜−141） ---------- */
// 寸法の目安（三内丸山・尖石などの復元）：床の直径 5m（地面を 50cm ほど掘る）、屋根の高さ 3.5〜4m、屋根は地面近くまで、入口は高さ 1m 前後の小さな張り出し
HD['jomon-village'] = {
  name: '縄文の集落（竪穴住居）',
  o: { hz: 610, seed: 45, sunAt: [260, 130] },
  draw: u => {
    const id = s => url(u + 'f' + s);
    const EYE = 1.6, p = cam(1050, 800, 610, EYE);
    const Ls = (() => { const v = [-0.55, 0.72, 0.42], l = Math.hypot(...v); return v.map(x => x / l); })();
    const thatch = ['#5e4a32', '#a88a5a', '#dcc08a'];
    // 遠くの森（かすんだ木の並び）と中景の森
    const treeline = (y0, n, r0, cols, seed, o = 1) => rep(n, i => { const x = (i + rnd(i + seed) * 0.6) * (1680 / n) - 40, r = r0 * (0.7 + 0.6 * rnd(i * 3 + seed)), y = y0 - r * 0.5 - 14 * rnd(i + seed * 2); return C(x, y, r, cols[i % 2]) + C(x - r * 0.3, y - r * 0.3, r * 0.6, cols[2], op(0.5)); });
    let s = P('M-20 610Q300 520 620 560Q900 500 1200 540Q1420 520 1620 560V612H-20Z', '#9db0a6') + treeline(612, 30, 40, ['#8fa392', '#86998a', '#a9bcae'], 3) + R(0, 540, 1600, 80, id('jh')) +
      treeline(626, 22, 52, ['#5f7a54', '#57704c', '#86a070'], 11);
    // 中景の草地の明るさのむら・小道
    s += P('M-20 650Q500 620 1000 646Q1300 660 1620 640V900H-20Z', '#a8b57c', op(0.35)) + P('M620 900Q700 800 760 740Q800 700 860 676L900 676Q840 712 812 750Q760 820 760 900Z', '#c4ad82', op(0.75));
    s += L(rep(80, i => { const x = rnd(i * 2) * 1600, y = 650 + rnd(i + 70) * 250, h = 4 + 12 * (y - 620) / 280; return `M${q(x)} ${q(y)}l-3 ${q(-h)}M${q(x + 3)} ${q(y)}l1 ${q(-h)}M${q(x + 6)} ${q(y)}l4 ${q(-h * 0.8)}`; }), '#5f7746', 1.6, op(0.45));
    // 竪穴住居
    const hut = (x, z, r, h, yaw, k) => {
      const T = xf(x, 0, z, yaw), N = 22, yb = 0.32, NB = 4;
      // 屋根の形：下はふくらみ、上はすぼまる（半径 = r·(1−t)^0.7）
      const rad = t => r * Math.pow(1 - t, 0.7), hy = t => yb + (h - yb) * t;
      const pt = (t, i) => { const a = i / N * Math.PI * 2; return [rad(t) * Math.cos(a), hy(t), rad(t) * Math.sin(a)]; };
      const base = i => pt(0, i), apex = [0, h, 0];
      const faces = [];
      for (let b2 = 0; b2 < NB; b2++) { const t0 = b2 / NB, t1 = (b2 + 1) / NB; for (let i = 0; i < N; i++) faces.push(b2 === NB - 1 ? [apex, pt(t0, i), pt(t0, i + 1)] : [pt(t1, i), pt(t0, i), pt(t0, i + 1), pt(t1, i + 1)]); }
      // 周りの土手（手前が見える）
      const berm = poly(arr(30, i => { const t = i / 30 * Math.PI * 2; return p(...T((r + 0.8) * Math.cos(t), 0, (r + 0.8) * Math.sin(t))); }), '#7d7a4e') +
        poly(arr(30, i => { const t = i / 30 * Math.PI * 2; return p(...T((r + 0.35) * Math.cos(t), 0.3, (r + 0.35) * Math.sin(t))); }), '#8a8456');
      const sh = castSh([...arr(N, i => T(...base(i))), T(...apex)], Ls, p, '#2e3a22', 0.3);
      // 茅の筋（見えている側だけ）
      let st = '';
      const cw = T(0, 0, 0);
      for (let i = 0; i < 70; i++) {
        const t = i / 70 * Math.PI * 2 + 0.03 * rnd(i + k), bw = T(r * Math.cos(t), yb, r * Math.sin(t));
        if ((bw[0] - cw[0]) * (-bw[0]) + (bw[2] - cw[2]) * (-bw[2]) <= 0) continue;
        const f0 = 0.72 + 0.2 * rnd(i * 3 + k);
        st += line(arr(5, j => { const tt = f0 * (1 - j / 4); return p(...T(rad(tt) * Math.cos(t), hy(tt), rad(tt) * Math.sin(t))); }));
      }
      // 茅の段（ふいた層の境）
      const band = fr => { const pts2 = [], tt = 1 - fr; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2, w = T(rad(tt) * Math.cos(t), hy(tt), rad(tt) * Math.sin(t)); if ((w[0] - cw[0]) * (-w[0]) + (w[2] - cw[2]) * (-w[2]) > -0.2) pts2.push(p(...w)); else if (pts2.length) pts2.push(null); } return pts2.reduce((d, v, j, a2) => v ? d + (j && a2[j - 1] ? 'L' : 'M') + q(v[0]) + ' ' + q(v[1]) : d, ''); };
      // 入口の張り出し（小さな切妻）。カメラの方へ向ける
      const ea = Math.atan2(-(cw[2] - 0), -(cw[0] - 0)) - yaw * 0 + k * 0.35;
      const ent = xf(cw[0] + Math.cos(ea) * (r - 0.35), 0, cw[2] + Math.sin(ea) * (r - 0.35), ea);
      const L2 = 0.55, W2 = 0.55, H2 = 1.0;
      const eF = [[[L2, 0, -W2], [L2, H2, 0], [-L2, H2 + 0.45, 0], [-L2, 0.4, -W2]], [[L2, 0, W2], [L2, H2, 0], [-L2, H2 + 0.45, 0], [-L2, 0.4, W2]], [[L2, 0, -W2], [L2, H2, 0], [L2, 0, W2]]];
      const door = (i, f, kk) => i === 2 ? poly([[L2 + 0.01, 0, -0.3], [L2 + 0.01, 0.75, 0], [L2 + 0.01, 0, 0.3]].map(v => p(...ent(...v))), '#1e1812') : '';
      // 煙出し（てっぺんの小さな屋根）
      const top = xf(...T(0, 0, 0).map((v, j) => j === 1 ? 0 : v), yaw + 0.4), H3 = h - 0.32;
      const vF = [[[0.42, H3, -0.32], [0.42, H3 + 0.42, 0], [-0.42, H3 + 0.42, 0], [-0.42, H3, -0.32]], [[0.42, H3, 0.32], [0.42, H3 + 0.42, 0], [-0.42, H3 + 0.42, 0], [-0.42, H3, 0.32]], [[0.42, H3, -0.32], [0.42, H3 + 0.42, 0], [0.42, H3, 0.32]], [[-0.42, H3, -0.32], [-0.42, H3 + 0.42, 0], [-0.42, H3, 0.32]]];
      const vent = (i, f) => i >= 2 ? poly([[i === 2 ? 0.43 : -0.43, H3 + 0.04, -0.15], [i === 2 ? 0.43 : -0.43, H3 + 0.3, 0], [i === 2 ? 0.43 : -0.43, H3 + 0.04, 0.15]].map(v => p(...top(...v))), '#2a2016') : '';
      return sh + berm + solid(faces, T, p, Ls, thatch, EYE, 0.22) + L(st, '#4e3c26', 1.2, op(0.35)) + L(st.replace(/M(\S+) (\S+)L/g, (m0, a, b) => `M${q(+a + 2)} ${q(+b + 3)}L`), '#e8d29c', 1, op(0.18)) +
        L(band(0.35) + band(0.62), '#5e4a32', 2.2, op(0.45)) + L(band(0.9), '#4e3c26', 3, op(0.4)) +
        solid(eF, ent, p, Ls, ['#4e3c26', '#94784e', '#c9ac78'], EYE, 0.2, door) + solid(vF, top, p, Ls, ['#4e3c26', '#8a6e46', '#c9a870'], EYE, 0.25, vent) +
        SL(line([p(...top(0.5, H3 + 0.44, 0)), p(...top(-0.5, H3 + 0.44, 0))]), '#4e3c26', 2.5);
    };
    // 栗の木（大きく枝を広げる）
    const kuri = (x, y, sc, k) => leafy(x, y, sc, k, ['#5a7a46', '#3a5430', '#9cb874']) + leafy(x + 40 * sc, y - 10 * sc, sc * 0.8, k + 1, ['#557442', '#3a5430', '#9cb874']).replace(/<ellipse[^>]*>/, '');
    // 人影（子どもも少し）・土器・たき火・干し棚
    const [fx, fy] = p(0.9, 0, 10.4);
    const pot = (x, z, sc = 1) => { const [px, py] = p(x, 0, z), k = 1050 * 0.5 * sc / z, X = v => q(px + v * k), Y = v => q(py - v * k);
      return E(px + k * 0.5, py, k * 0.5, k * 0.1, '#2e3a22', op(0.35)) + P(`M${X(-0.14)} ${Y(0)}Q${X(-0.36)} ${Y(0.3)} ${X(-0.3)} ${Y(0.62)}Q${X(-0.24)} ${Y(0.8)} ${X(-0.4)} ${Y(1)}H${X(0.4)}Q${X(0.24)} ${Y(0.8)} ${X(0.3)} ${Y(0.62)}Q${X(0.36)} ${Y(0.3)} ${X(0.14)} ${Y(0)}Z`, id('jp')) +
        E(px, py - k, k * 0.4, k * 0.08, '#3a2a1e') + L(rep(7, i => `M${X(-0.3 + i * 0.09)} ${Y(0.72)}l${q(k * 0.08)} ${q(k * 0.3)}`), '#5a3a26', 1.2, op(0.45)) + L(`M${X(-0.28)} ${Y(0.75)}Q${X(0)} ${Y(0.71)} ${X(0.28)} ${Y(0.75)}`, '#5a3a26', 1.5, op(0.6)); };
    const fire = E(fx, fy, 60, 14, '#4a3a2c') + rep(7, i => { const t = i / 7 * Math.PI * 2; return E(fx + 52 * Math.cos(t), fy + 12 * Math.sin(t), 9, 6, '#7e766c'); }) +
      P(`M${q(fx - 22)} ${q(fy - 2)}Q${q(fx - 24)} ${q(fy - 40)} ${q(fx - 4)} ${q(fy - 70)}Q${q(fx)} ${q(fy - 42)} ${q(fx + 8)} ${q(fy - 52)}Q${q(fx + 26)} ${q(fy - 30)} ${q(fx + 22)} ${q(fy - 2)}Z`, '#f08a3a') + P(`M${q(fx - 10)} ${q(fy - 2)}Q${q(fx - 10)} ${q(fy - 26)} ${q(fx)} ${q(fy - 40)}Q${q(fx + 14)} ${q(fy - 22)} ${q(fx + 10)} ${q(fy - 2)}Z`, '#ffd27a') +
      `<g filter="url(#${u}fjb)">` + rep(9, i => C(fx + 6 + i * 22 + 10 * rnd(i), fy - 90 - i * 34, 12 + i * 6, '#e8e4dc', op(0.5 - i * 0.05))) + '</g>';
    const who = (x, z, arms, h = 1.6) => { const [sx, sy] = p(x, 0, z), H = 1050 * h / z; return castSh([[x - 0.2, 0, z], [x + 0.2, 0, z], [x, h, z]], Ls, p, '#2e3a22', 0.3) + man(sx, sy, H, '#3a3230', arms, false); };
    const rack = (x, z) => { const P0 = (a, y) => p(x + a, y, z); return SL(line([P0(-1.2, 0), P0(-1.25, 1.9)]) + line([P0(1.2, 0), P0(1.25, 1.9)]) + line([P0(-1.4, 1.75), P0(1.45, 1.75)]) + line([P0(-1.3, 1.3), P0(1.35, 1.3)]), '#5a4232', 4) +
      rep(6, i => { const a = -0.9 + i * 0.36; return P(`M${q(P0(a, 1.75)[0] - 4)} ${q(P0(a, 1.75)[1])}h8l-2 ${q(1050 * 0.4 / z)}h-4Z`, i % 2 ? '#8a7a5e' : '#a8946e'); }); };
    const items = [
      kuri(140, 650, 1.6, 2), kuri(1480, 640, 1.7, 5),
      hut(-11, 30, 2.8, 3.3, 0.3, 3), hut(9.5, 33, 2.8, 3.2, 1.1, 4), hut(-1.2, 24, 2.9, 3.4, 0.7, 2),
      rack(10.6, 19.5),
      hut(5.4, 15.8, 2.9, 3.4, 1.7, 1), who(2.6, 13.2, [[-10, 38], [12, 34]]), who(3.2, 13.6, [[-6, 40], [6, 40]], 1.1),
      hut(-4.0, 13.0, 3.0, 3.6, 0.2, 0),
      fire, pot(1.9, 10.2), pot(2.3, 10.6, 0.8), who(-0.6, 10.0, [[-14, 24], [10, 38]]), who(1.4, 11.6, [[-4, 42], [16, 22]]),
    ];
    const defs = '<defs>' + lgu(u + 'fjh', 0, 540, 0, 620, [[0, '#dfe8e0', 0], [0.7, '#e4ece6', 0.6], [1, '#e4ece6', 0]]) +
      lgb(u + 'fjp', 0, 0, 1, 0, [[0, '#b0784e'], [0.5, '#8a5a3a'], [1, '#5a3a26']]) + blur(u + 'fjb', 4) + '</defs>';
    return defs + s + items.join('');
  },
};
