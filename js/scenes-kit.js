// 場面の絵の部品（空・地面・遠景・小物・frame）。js/scenes.js と js/scenes-hd-*.js が使う。手で書いたSVGだけ。
// sceneSvg(id, {time, ground}) は viewBox 0 0 1600 900 の全面の絵を文字列で返す。知らないIDなら null。
// time: day / morning / evening / night、ground: grass / desert / snow / steppe / field / city / dirt / water
// 人物は小さなシルエットだけ。文字・旗の文字・ロゴは描かない。

let UID = 0;
export const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
export const q = v => Math.round(v * 10) / 10;
export const R = (x, y, w, h, f, a = '') => `<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(h)}" fill="${f}"${a}/>`;
export const P = (d, f, a = '') => `<path d="${d}" fill="${f}"${a}/>`;
export const C = (x, y, r, f, a = '') => `<circle cx="${q(x)}" cy="${q(y)}" r="${q(r)}" fill="${f}"${a}/>`;
export const E = (x, y, rx, ry, f, a = '') => `<ellipse cx="${q(x)}" cy="${q(y)}" rx="${q(rx)}" ry="${q(ry)}" fill="${f}"${a}/>`;
export const L = (d, s, w, a = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"${a}/>`;
export const G = (x, y, s, inner, flip = false) => `<g transform="translate(${q(x)} ${q(y)}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
export const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
export const lg = (id, stops, h = false) => `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
export const op = v => ` opacity="${v}"`;

/* ---------- 空・地面・遠景 ---------- */
export const SKY = {
  day: { top: '#8db6cc', bot: '#e4ece6', sun: ['#fff8e2', 320, 140, 44] },
  morning: { top: '#a7c2d2', bot: '#f3d0aa', sun: ['#fff1d2', 300, 470, 58] },
  evening: { top: '#5d6e98', bot: '#eea56c', sun: ['#ffdca4', 330, 480, 66] },
  night: { top: '#111a33', bot: '#38466e', moon: [300, 150, 38] },
};
export const GR = {
  grass: ['#9fb47a', '#5f7746'], desert: ['#e2c48e', '#b58d57'], snow: ['#f3f6f8', '#c3ced8'],
  steppe: ['#c4bd82', '#8e8a52'], field: ['#abbe74', '#6f8a4c'], city: ['#b9b2a4', '#857e71'],
  dirt: ['#c9ad86', '#8f7456'], water: ['#8ab1c1', '#3f6c82'],
};
export const FARC = {
  day: ['#b4c7c4', '#98ad9f'], morning: ['#d0bdb4', '#b2a198'], evening: ['#a48d9b', '#7a6b82'], night: ['#3a4766', '#2c3855'],
};
export const DUNEC = {
  day: ['#e8d1a3', '#d8b981'], morning: ['#ecd0ae', '#d9b58e'], evening: ['#c99a86', '#a87b74'], night: ['#4a4a62', '#3a3a55'],
};

// なだらかな稜線（地面より奥）
export function ridge(y, amp, f, seed, step = 160) {
  const pts = [];
  for (let x = -step; x <= 1600 + step; x += step) {
    const h = 0.5 + 0.3 * Math.sin(seed * 1.7 + x * 0.0042) + 0.2 * Math.sin(seed * 3.1 + x * 0.011);
    pts.push([x, y - amp * h]);
  }
  let d = `M-200 900V${q(pts[0][1])}L${pts[0][0]} ${q(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    d += `Q${pts[i][0]} ${q(pts[i][1])} ${q(mx)} ${q(my)}`;
  }
  return P(d + 'L1800 900Z', f);
}
// とがった山なみ（雪を付けられる）
export function peaks(base, hmax, f, seed, snow = null, n = 7) {
  let d = `M-100 ${base}`, caps = '';
  const w = 1800 / n;
  for (let i = 0; i < n; i++) {
    const x0 = -100 + i * w, px = x0 + w * (0.35 + 0.3 * rnd(seed + i)), py = base - hmax * (0.55 + 0.45 * rnd(seed * 7 + i));
    const vx = x0 + w, vy = base - hmax * 0.25 * rnd(seed * 3 + i);
    d += `L${q(px)} ${q(py)}L${q(vx)} ${q(vy)}`;
    if (snow) {
      const k = 0.22, lx = px - (px - x0) * k, rx = px + (vx - px) * k, ly = py + (base - py) * k * 0.9, ry = py + (vy - py) * k;
      caps += P(`M${q(px)} ${q(py)}L${q(lx)} ${q(ly)}L${q((lx + px) / 2)} ${q(ly - 12)}L${q(px)} ${q(ly + 6)}L${q((rx + px) / 2)} ${q(ry - 10)}L${q(rx)} ${q(ry)}Z`, snow);
    }
  }
  return P(d + `L1700 ${base}L1700 900L-100 900Z`, f) + caps;
}
export const cloud = (x, y, s, f = '#ffffff', o = 0.75) => G(x, y, s, E(0, 0, 90, 26, f) + E(-40, -14, 46, 30, f) + E(30, -24, 54, 38, f) + E(78, -6, 40, 24, f), false).replace('<g ', `<g opacity="${o}" `);

export function far(kind, t, hz, seed = 1) {
  const [c0, c1] = FARC[t];
  switch (kind) {
    case 'hills': return ridge(hz - 70, 120, c0, seed) + ridge(hz - 10, 80, c1, seed + 2);
    case 'mountains': return peaks(hz - 30, 300, c0, seed) + ridge(hz - 10, 70, c1, seed + 1);
    case 'snowpeaks': return peaks(hz - 20, 380, c0, seed, '#f4f6f8', 6) + ridge(hz, 60, c1, seed + 1);
    case 'dunes': return ridge(hz - 20, 90, DUNEC[t][0], seed, 260) + ridge(hz + 10, 60, DUNEC[t][1], seed + 3, 300);
    case 'karst': return rep(9, i => { const x = i * 190 + 40 * rnd(i + seed), h = 160 + 160 * rnd(i * 3 + seed), w = 70 + 40 * rnd(i * 5); return P(`M${q(x - w)} ${hz}C${q(x - w)} ${q(hz - h * 0.7)} ${q(x - w * 0.6)} ${q(hz - h)} ${q(x)} ${q(hz - h)}C${q(x + w * 0.6)} ${q(hz - h)} ${q(x + w)} ${q(hz - h * 0.7)} ${q(x + w)} ${hz}Z`, i % 2 ? c0 : c1); });
    case 'forest': return ridge(hz - 40, 110, c1, seed) + rep(26, i => C(i * 64 + 20 * rnd(i), hz - 20 - 40 * rnd(i + 9), 46 + 20 * rnd(i + 3), i % 2 ? '#6f8a5c' : '#5f7a50', op(0.9)));
    case 'city': return rep(18, i => { const w = 60 + 50 * rnd(i), h = 60 + 140 * rnd(i + 30); return R(i * 92 - 20, hz - h, w, h + 5, i % 2 ? c0 : c1); });
    default: return '';
  }
}

// 空の色の中間（地平線の少し上の明るい帯）
const SKYMID = { day: '#c3d6dc', morning: '#d8c9c0', evening: '#c58a86', night: '#243056' };
// 光の色（画面全体にかける淡い色）と、光の来る位置
const LIGHT = { day: ['#fff6e0', 0.10], morning: ['#ffd9b0', 0.14], evening: ['#ff9a6a', 0.16], night: ['#6f86c8', 0.10] };

// やわらかい雲（明るい上側と、少し影のある下側）
export const softCloud = (u, x, y, s, o = 0.85, dark = '#c9d2da') => `<g opacity="${o}" filter="url(#${u}cb)">` +
  G(x, y + 10 * s, s, E(0, 0, 120, 26, dark) + E(-60, -4, 60, 22, dark) + E(70, -2, 64, 22, dark)) +
  G(x, y, s, E(0, 0, 110, 28, '#fff') + E(-52, -16, 54, 34, '#fff') + E(26, -30, 66, 44, '#fff') + E(88, -8, 46, 28, '#fff') + E(-100, 2, 40, 18, '#fff')) + '</g>';

export function frame(o, body, glow = '') {
  const u = 'sc' + (++UID);
  const t = o.time || 'day', g = o.ground || 'grass', hz = o.hz ?? 640;
  let sk = SKY[t]; const [lc, lo] = LIGHT[t];
  // o.sunAt=[x,y] で太陽（月）の位置を絵ごとにずらせる（光は左上からのまま、建物と重ならない所へ）
  if (o.sunAt) { if (sk.sun) sk = { ...sk, sun: [sk.sun[0], o.sunAt[0], o.sunAt[1], sk.sun[3]] }; if (sk.moon) sk = { ...sk, moon: [o.sunAt[0], o.sunAt[1], sk.moon[2]] }; }
  const sun = sk.sun || [null, sk.moon ? sk.moon[0] : 1200, sk.moon ? sk.moon[1] : 150, 40];
  const defs = `${lg(u + 's', [[0, sk.top], [Math.max(0.3, hz / 900 - 0.18), SKYMID[t]], [hz / 900, sk.bot], [1, sk.bot]]).replace('y2="1"', 'y2="900" gradientUnits="userSpaceOnUse"')}` +
    `${lg(u + 'g', [[0, GR[g][0]], [1, GR[g][1]]])}` +
    // 地平線のかすみ（遠くほど白っぽく）
    `<linearGradient id="${u}hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sk.bot}" stop-opacity="0"/><stop offset="0.75" stop-color="${sk.bot}" stop-opacity="0.55"/><stop offset="1" stop-color="${sk.bot}" stop-opacity="0"/></linearGradient>` +
    // 太陽や月のまわりの光
    `<radialGradient id="${u}sg" cx="${sun[1]}" cy="${sun[2]}" r="${t === 'night' ? 300 : 520}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${sk.sun ? sk.sun[0] : '#dfe6f5'}" stop-opacity="${t === 'night' ? 0.35 : 0.85}"/><stop offset="0.12" stop-color="${sk.sun ? sk.sun[0] : '#dfe6f5'}" stop-opacity="${t === 'night' ? 0.15 : 0.35}"/><stop offset="1" stop-color="${sk.sun ? sk.sun[0] : '#dfe6f5'}" stop-opacity="0"/></radialGradient>` +
    // 光の向き（光源の側が明るく、反対側が少し暗い）
    `<linearGradient id="${u}lt" x1="${sun[1] > 800 ? 1 : 0}" y1="0" x2="${sun[1] > 800 ? 0 : 1}" y2="0.6"><stop offset="0" stop-color="${lc}" stop-opacity="${lo}"/><stop offset="1" stop-color="#1c2030" stop-opacity="${t === 'night' ? 0.18 : 0.1}"/></linearGradient>` +
    // 周辺を少し暗く
    `<radialGradient id="${u}vg" cx="800" cy="470" r="980" gradientUnits="userSpaceOnUse"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${t === 'night' ? 0.45 : 0.28}"/></radialGradient>` +
    // 地面の手ざわりと、画面全体の細かい粒子
    `<filter id="${u}tx" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.05" numOctaves="3" seed="${(o.seed || 3) * 7}"/><feColorMatrix type="matrix" values="0 0 0 0 0.25  0 0 0 0 0.2  0 0 0 0 0.12  0 0 0 0.55 -0.12"/></filter>` +
    `<filter id="${u}gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="1" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.09 0"/></filter>` +
    `<filter id="${u}cb" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>` +
    `<filter id="${u}bl" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2"/></filter>` +
    `${(o.defs || (() => ''))(u)}`;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>`;
  if (o.sky !== false) {
    s += R(0, 0, 1600, 900, `url(#${u}s)`);
    if (sk.sun) { const [c, x, y, r] = sk.sun; s += R(0, 0, 1600, 900, `url(#${u}sg)`) + C(x, y, r, c); }
    if (sk.moon) { const [x, y, r] = sk.moon; s += rep(90, i => C(rnd(i) * 1600, rnd(i + 99) * 520, 0.8 + 1.6 * rnd(i + 7), '#fff', op(0.3 + 0.6 * rnd(i + 3)))) + R(0, 0, 1600, 900, `url(#${u}sg)`) + C(x, y, r, '#eef1f6') + C(x - 10, y - 6, r * 0.22, '#d6dbe6') + C(x + 12, y + 10, r * 0.16, '#d6dbe6'); }
    if (o.clouds !== false && t !== 'night') s += softCloud(u, 1120, 150, 1.1, 0.82) + softCloud(u, 700, 235, 0.75, 0.6) + softCloud(u, 1440, 95, 0.5, 0.45);
    if (o.far) s += `<g filter="url(#${u}bl)">${far(o.far, t, hz, o.seed || 1)}</g>` + R(0, hz - 220, 1600, 260, `url(#${u}hz)`);
    if (g === 'water') {
      s += R(0, hz, 1600, 900 - hz, `url(#${u}g)`) + R(0, hz, 1600, 70, sk.bot, op(0.35)) +
        rep(26, i => R(40 + rnd(i) * 1500, hz + 16 + i * 10 + 6 * rnd(i + 2), 40 + 160 * rnd(i + 4) * (0.5 + i / 26), 2 + i / 10, '#eef5f7', op(0.18 + 0.2 * rnd(i + 8))));
      if (sk.sun) { const [c, x] = sk.sun; s += rep(12, i => R(x - 60 - 40 * rnd(i) + i * 2, hz + 10 + i * 18, 120 + 80 * rnd(i + 5) - i * 4, 3, c, op(0.35 - i * 0.02))); }
    } else if (g !== 'none') {
      s += R(0, hz, 1600, 900 - hz, `url(#${u}g)`) + R(0, hz, 1600, 900 - hz, '#000', ` filter="url(#${u}tx)"`) + R(0, hz, 1600, 40, sk.bot, op(0.25));
    }
  }
  let b = typeof body === 'function' ? body(u) : body;
  if (Array.isArray(b)) [b, glow] = b;
  s += b;
  if (t === 'evening') s += R(0, 0, 1600, 900, '#7a3f3a', op(0.08));
  if (t === 'night') s += R(0, 0, 1600, 900, '#0b1230', op(0.25));
  // 光・周辺の暗さ・粒子（写真のような質感）
  s += R(0, 0, 1600, 900, `url(#${u}lt)`) + R(0, 0, 1600, 900, `url(#${u}vg)`) + R(0, 0, 1600, 900, '#000', ` filter="url(#${u}gr)"`);
  return s + glow + '</svg>';
}

/* ---------- 小物 ---------- */
export const person = (x, y, s = 1, f = '#3d3a3a') => C(x, y - 34 * s, 6 * s, f) + P(`M${q(x - 7 * s)} ${y}L${q(x - 5 * s)} ${q(y - 26 * s)}Q${x} ${q(y - 31 * s)} ${q(x + 5 * s)} ${q(y - 26 * s)}L${q(x + 7 * s)} ${y}Z`, f);
export const people = (pts, s = 1, f) => pts.map(([x, y], i) => person(x, y, s * (0.9 + 0.2 * rnd(i + x)), f)).join('');
export const palm = (x, y, s = 1, f = '#4f6b3c', t = '#7a6248') => G(x, y, s, P('M-6 0Q-2 -110 14 -210L22 -208Q8 -110 6 0Z', t) +
  P('M18 -212Q-40 -240 -90 -190Q-40 -225 18 -206ZM18 -212Q80 -250 130 -195Q75 -228 18 -206ZM18 -212Q-20 -280 -60 -280Q-15 -262 16 -210ZM18 -212Q60 -285 100 -270Q55 -258 20 -210ZM18 -212Q-50 -200 -70 -140Q-40 -190 16 -206ZM18 -212Q90 -205 100 -140Q75 -190 20 -206Z', f));
export const tree = (x, y, s = 1, f = '#5f7d4a') => G(x, y, s, R(-6, -60, 12, 60, '#6b5240') + C(0, -92, 50, f) + C(-38, -70, 36, f) + C(38, -72, 38, f) + C(-12, -110, 30, '#fff', op(0.08)));
export const pine = (x, y, s = 1, f = '#3f5c44') => G(x, y, s, R(-6, -40, 12, 40, '#5a4535') + P('M0 -230L-44 -150H44ZM0 -190L-60 -100H60ZM0 -140L-76 -40H76Z', f));
export const jpine = (x, y, s = 1, f = '#3d5a3e') => G(x, y, s, P('M-8 0Q-14 -80 10 -140Q30 -170 20 -200L28 -200Q42 -165 20 -135Q0 -80 8 0Z', '#5b4636') + E(-30, -150, 62, 18, f) + E(44, -190, 56, 16, f) + E(10, -112, 52, 15, f) + E(-6, -210, 40, 13, f));
export const cypress = (x, y, s = 1, f = '#4e6340') => G(x, y, s, P('M0 -230Q30 -120 20 0H-20Q-30 -120 0 -230Z', f));
export const bush = (x, y, s = 1, f = '#4c6b3e') => G(x, y, s, C(-40, -30, 40, f) + C(10, -48, 52, f) + C(56, -26, 36, f) + R(-80, -30, 172, 30, f));
export const reeds = (x, y, s = 1, f = '#6a7d43') => G(x, y, s, rep(9, i => { const a = (i - 4) * 12, h = 110 + 60 * rnd(i + x), tx = i * 6 - 24 + a; return L(`M${i * 6 - 24} 0Q${q(i * 6 - 24 + a * 0.3)} ${q(-h / 2)} ${tx} ${q(-h)}`, f, 3) + P(`M${tx} ${q(-h)}l-16 -14q16 -8 32 0Z`, '#7f8f4a'); }));
export const camel = (x, y, s = 1, f = '#5a4636', flip = false) => G(x, y, s, P('M8 0L12 -62Q2 -72 8 -84Q24 -118 52 -110Q62 -136 82 -112Q96 -102 102 -96L120 -128Q126 -140 136 -138L144 -132L140 -125L130 -123L116 -86Q110 -70 102 -64L100 0H93L90 -58H34L28 0H21L20 -56L14 0Z', f), flip);
export const horse = (x, y, s = 1, f = '#4a3a30', flip = false, rider = false) => G(x, y, s, P('M12 0L16 -50Q8 -72 22 -82Q60 -92 100 -84L120 -112Q126 -120 136 -116L142 -102L132 -98L122 -78Q118 -62 110 -54L108 0H101L98 -50H42L34 0H27L27 -48L19 0ZM16 -78Q0 -70 2 -40L8 -42Q8 -64 20 -72Z', f) +
  (rider ? C(66, -140, 9, f) + P('M54 -84L58 -124Q66 -132 76 -124L82 -84Z', f) : ''), flip);
export const gull = (x, y, s = 1) => L(`M${x - 14 * s} ${y}Q${x - 7 * s} ${y - 8 * s} ${x} ${y}Q${x + 7 * s} ${y - 8 * s} ${x + 14 * s} ${y}`, '#4a4a4a', 2.5);
export const smoke = (x, y, n = 8, dx = -40, dy = -30, c = '#d9d6d0') => rep(n, i => C(x + dx * i + 8 * rnd(i), y + dy * i * (1 - i * 0.04), 16 + i * 7, c, op(0.75 - i * 0.07)));
// 反りのある屋根（東アジア）
export const eave = (cx, y, w, h, f) => P(`M${q(cx - w / 2)} ${y}Q${q(cx - w / 2 + w * 0.08)} ${q(y - h * 0.15)} ${q(cx - w / 2 + w * 0.2)} ${q(y - h)}H${q(cx + w / 2 - w * 0.2)}Q${q(cx + w / 2 - w * 0.08)} ${q(y - h * 0.15)} ${q(cx + w / 2)} ${y}Q${q(cx + w / 2 - w * 0.06)} ${q(y + 10)} ${q(cx + w / 2 - w * 0.12)} ${q(y + 8)}H${q(cx - w / 2 + w * 0.12)}Q${q(cx - w / 2 + w * 0.06)} ${q(y + 10)} ${q(cx - w / 2)} ${y}Z`, f);
// アーチの穴の付いた面（evenodd）
export const arcade = (x0, x1, top, bot, aw, gap, ab, f, a = '') => {
  let d = `M${x0} ${top}H${x1}V${bot}H${x0}Z`;
  for (let x = x0 + gap; x + aw <= x1; x += aw + gap) d += `M${x} ${bot}V${ab}A${aw / 2} ${aw / 2} 0 0 1 ${x + aw} ${ab}V${bot}Z`;
  return P(d, f, ' fill-rule="evenodd"' + a);
};
export const house = (x, y, w, h, wall, roof, rh = 40) => R(x, y - h, w, h, wall) + P(`M${x - 8} ${y - h}L${x + w / 2} ${y - h - rh}L${x + w + 8} ${y - h}Z`, roof) + R(x + w * 0.4, y - h * 0.5, w * 0.2, h * 0.5, '#5a4a3c');
export const flatHouse = (x, y, w, h, wall) => R(x, y - h, w, h, wall) + R(x - 4, y - h - 6, w + 8, 8, wall) + R(x + w * 0.3, y - h * 0.45, w * 0.18, h * 0.45, '#6b5544') + R(x + w * 0.65, y - h * 0.8, w * 0.14, h * 0.16, '#6b5544');
export const pole = (x, y0, y1, c = '#5d4a3a', w = 8) => R(x - w / 2, y0, w, y1 - y0, c);

