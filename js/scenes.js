// 場面の絵（ニュースの背景）。手で書いたSVGだけ。外部の画像・生成AIの画像は使わない。
// sceneSvg(id, {time, ground}) は viewBox 0 0 1600 900 の全面の絵を文字列で返す。知らないIDなら null。
// time: day / morning / evening / night、ground: grass / desert / snow / steppe / field / city / dirt / water
// 人物は小さなシルエットだけ。文字・旗の文字・ロゴは描かない。

let UID = 0;
const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const q = v => Math.round(v * 10) / 10;
const R = (x, y, w, h, f, a = '') => `<rect x="${q(x)}" y="${q(y)}" width="${q(w)}" height="${q(h)}" fill="${f}"${a}/>`;
const P = (d, f, a = '') => `<path d="${d}" fill="${f}"${a}/>`;
const C = (x, y, r, f, a = '') => `<circle cx="${q(x)}" cy="${q(y)}" r="${q(r)}" fill="${f}"${a}/>`;
const E = (x, y, rx, ry, f, a = '') => `<ellipse cx="${q(x)}" cy="${q(y)}" rx="${q(rx)}" ry="${q(ry)}" fill="${f}"${a}/>`;
const L = (d, s, w, a = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}"${a}/>`;
const G = (x, y, s, inner, flip = false) => `<g transform="translate(${q(x)} ${q(y)}) scale(${flip ? -s : s} ${s})">${inner}</g>`;
const rep = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const lg = (id, stops, h = false) => `<linearGradient id="${id}" x1="0" y1="0" x2="${h ? 1 : 0}" y2="${h ? 0 : 1}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const op = v => ` opacity="${v}"`;

/* ---------- 空・地面・遠景 ---------- */
const SKY = {
  day: { top: '#8db6cc', bot: '#e4ece6', sun: ['#fff8e2', 1270, 150, 44] },
  morning: { top: '#a7c2d2', bot: '#f3d0aa', sun: ['#fff1d2', 300, 470, 58] },
  evening: { top: '#5d6e98', bot: '#eea56c', sun: ['#ffdca4', 1250, 500, 66] },
  night: { top: '#111a33', bot: '#38466e', moon: [1300, 150, 38] },
};
const GR = {
  grass: ['#9fb47a', '#5f7746'], desert: ['#e2c48e', '#b58d57'], snow: ['#f3f6f8', '#c3ced8'],
  steppe: ['#c4bd82', '#8e8a52'], field: ['#abbe74', '#6f8a4c'], city: ['#b9b2a4', '#857e71'],
  dirt: ['#c9ad86', '#8f7456'], water: ['#8ab1c1', '#3f6c82'],
};
const FARC = {
  day: ['#b4c7c4', '#98ad9f'], morning: ['#d0bdb4', '#b2a198'], evening: ['#a48d9b', '#7a6b82'], night: ['#3a4766', '#2c3855'],
};
const DUNEC = {
  day: ['#e8d1a3', '#d8b981'], morning: ['#ecd0ae', '#d9b58e'], evening: ['#c99a86', '#a87b74'], night: ['#4a4a62', '#3a3a55'],
};

// なだらかな稜線（地面より奥）
function ridge(y, amp, f, seed, step = 160) {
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
function peaks(base, hmax, f, seed, snow = null, n = 7) {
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
const cloud = (x, y, s, f = '#ffffff', o = 0.75) => G(x, y, s, E(0, 0, 90, 26, f) + E(-40, -14, 46, 30, f) + E(30, -24, 54, 38, f) + E(78, -6, 40, 24, f), false).replace('<g ', `<g opacity="${o}" `);

function far(kind, t, hz, seed = 1) {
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

function frame(o, body, glow = '') {
  const u = 'sc' + (++UID);
  const t = o.time || 'day', g = o.ground || 'grass', hz = o.hz ?? 640;
  const sk = SKY[t];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${lg(u + 's', [[0, sk.top], [1, sk.bot]]).replace('y2="1"', 'y2="900" gradientUnits="userSpaceOnUse"')}${lg(u + 'g', [[0, GR[g][0]], [1, GR[g][1]]])}${(o.defs || (() => ''))(u)}</defs>`;
  if (o.sky !== false) {
    s += R(0, 0, 1600, 900, `url(#${u}s)`);
    if (sk.sun) { const [c, x, y, r] = sk.sun; s += C(x, y, r * 2.4, c, op(0.22)) + C(x, y, r, c); }
    if (sk.moon) { const [x, y, r] = sk.moon; s += rep(70, i => C(rnd(i) * 1600, rnd(i + 99) * 520, 1 + 1.6 * rnd(i + 7), '#fff', op(0.4 + 0.5 * rnd(i + 3)))) + C(x, y, r * 2, '#dfe6f5', op(0.15)) + C(x, y, r, '#eef1f6'); }
    if (o.clouds !== false && t !== 'night') s += cloud(380, 170, 1.1) + cloud(1050, 250, 0.8, '#fff', 0.6);
    if (o.far) s += far(o.far, t, hz, o.seed || 1);
    if (g === 'water') {
      s += R(0, hz, 1600, 900 - hz, `url(#${u}g)`) + rep(14, i => R(80 + rnd(i) * 1400, hz + 30 + i * 18, 60 + 120 * rnd(i + 4), 3, '#e9f2f5', op(0.35)));
    } else if (g !== 'none') s += R(0, hz, 1600, 900 - hz, `url(#${u}g)`);
  }
  let b = typeof body === 'function' ? body(u) : body;
  if (Array.isArray(b)) [b, glow] = b;
  s += b;
  if (t === 'evening') s += R(0, 0, 1600, 900, '#7a3f3a', op(0.08));
  if (t === 'night') s += R(0, 0, 1600, 900, '#0b1230', op(0.3));
  return s + glow + '</svg>';
}

/* ---------- 小物 ---------- */
const person = (x, y, s = 1, f = '#3d3a3a') => C(x, y - 34 * s, 6 * s, f) + P(`M${q(x - 7 * s)} ${y}L${q(x - 5 * s)} ${q(y - 26 * s)}Q${x} ${q(y - 31 * s)} ${q(x + 5 * s)} ${q(y - 26 * s)}L${q(x + 7 * s)} ${y}Z`, f);
const people = (pts, s = 1, f) => pts.map(([x, y], i) => person(x, y, s * (0.9 + 0.2 * rnd(i + x)), f)).join('');
const palm = (x, y, s = 1, f = '#4f6b3c', t = '#7a6248') => G(x, y, s, P('M-6 0Q-2 -110 14 -210L22 -208Q8 -110 6 0Z', t) +
  P('M18 -212Q-40 -240 -90 -190Q-40 -225 18 -206ZM18 -212Q80 -250 130 -195Q75 -228 18 -206ZM18 -212Q-20 -280 -60 -280Q-15 -262 16 -210ZM18 -212Q60 -285 100 -270Q55 -258 20 -210ZM18 -212Q-50 -200 -70 -140Q-40 -190 16 -206ZM18 -212Q90 -205 100 -140Q75 -190 20 -206Z', f));
const tree = (x, y, s = 1, f = '#5f7d4a') => G(x, y, s, R(-6, -60, 12, 60, '#6b5240') + C(0, -92, 50, f) + C(-38, -70, 36, f) + C(38, -72, 38, f) + C(-12, -110, 30, '#fff', op(0.08)));
const pine = (x, y, s = 1, f = '#3f5c44') => G(x, y, s, R(-6, -40, 12, 40, '#5a4535') + P('M0 -230L-44 -150H44ZM0 -190L-60 -100H60ZM0 -140L-76 -40H76Z', f));
const jpine = (x, y, s = 1, f = '#3d5a3e') => G(x, y, s, P('M-8 0Q-14 -80 10 -140Q30 -170 20 -200L28 -200Q42 -165 20 -135Q0 -80 8 0Z', '#5b4636') + E(-30, -150, 62, 18, f) + E(44, -190, 56, 16, f) + E(10, -112, 52, 15, f) + E(-6, -210, 40, 13, f));
const cypress = (x, y, s = 1, f = '#4e6340') => G(x, y, s, P('M0 -230Q30 -120 20 0H-20Q-30 -120 0 -230Z', f));
const bush = (x, y, s = 1, f = '#4c6b3e') => G(x, y, s, C(-40, -30, 40, f) + C(10, -48, 52, f) + C(56, -26, 36, f) + R(-80, -30, 172, 30, f));
const reeds = (x, y, s = 1, f = '#6a7d43') => G(x, y, s, rep(9, i => { const a = (i - 4) * 12, h = 110 + 60 * rnd(i + x), tx = i * 6 - 24 + a; return L(`M${i * 6 - 24} 0Q${q(i * 6 - 24 + a * 0.3)} ${q(-h / 2)} ${tx} ${q(-h)}`, f, 3) + P(`M${tx} ${q(-h)}l-16 -14q16 -8 32 0Z`, '#7f8f4a'); }));
const camel = (x, y, s = 1, f = '#5a4636', flip = false) => G(x, y, s, P('M8 0L12 -62Q2 -72 8 -84Q24 -118 52 -110Q62 -136 82 -112Q96 -102 102 -96L120 -128Q126 -140 136 -138L144 -132L140 -125L130 -123L116 -86Q110 -70 102 -64L100 0H93L90 -58H34L28 0H21L20 -56L14 0Z', f), flip);
const horse = (x, y, s = 1, f = '#4a3a30', flip = false, rider = false) => G(x, y, s, P('M12 0L16 -50Q8 -72 22 -82Q60 -92 100 -84L120 -112Q126 -120 136 -116L142 -102L132 -98L122 -78Q118 -62 110 -54L108 0H101L98 -50H42L34 0H27L27 -48L19 0ZM16 -78Q0 -70 2 -40L8 -42Q8 -64 20 -72Z', f) +
  (rider ? C(66, -140, 9, f) + P('M54 -84L58 -124Q66 -132 76 -124L82 -84Z', f) : ''), flip);
const gull = (x, y, s = 1) => L(`M${x - 14 * s} ${y}Q${x - 7 * s} ${y - 8 * s} ${x} ${y}Q${x + 7 * s} ${y - 8 * s} ${x + 14 * s} ${y}`, '#4a4a4a', 2.5);
const smoke = (x, y, n = 8, dx = -40, dy = -30, c = '#d9d6d0') => rep(n, i => C(x + dx * i + 8 * rnd(i), y + dy * i * (1 - i * 0.04), 16 + i * 7, c, op(0.75 - i * 0.07)));
// 反りのある屋根（東アジア）
const eave = (cx, y, w, h, f) => P(`M${q(cx - w / 2)} ${y}Q${q(cx - w / 2 + w * 0.08)} ${q(y - h * 0.15)} ${q(cx - w / 2 + w * 0.2)} ${q(y - h)}H${q(cx + w / 2 - w * 0.2)}Q${q(cx + w / 2 - w * 0.08)} ${q(y - h * 0.15)} ${q(cx + w / 2)} ${y}Q${q(cx + w / 2 - w * 0.06)} ${q(y + 10)} ${q(cx + w / 2 - w * 0.12)} ${q(y + 8)}H${q(cx - w / 2 + w * 0.12)}Q${q(cx - w / 2 + w * 0.06)} ${q(y + 10)} ${q(cx - w / 2)} ${y}Z`, f);
// アーチの穴の付いた面（evenodd）
const arcade = (x0, x1, top, bot, aw, gap, ab, f, a = '') => {
  let d = `M${x0} ${top}H${x1}V${bot}H${x0}Z`;
  for (let x = x0 + gap; x + aw <= x1; x += aw + gap) d += `M${x} ${bot}V${ab}A${aw / 2} ${aw / 2} 0 0 1 ${x + aw} ${ab}V${bot}Z`;
  return P(d, f, ' fill-rule="evenodd"' + a);
};
const house = (x, y, w, h, wall, roof, rh = 40) => R(x, y - h, w, h, wall) + P(`M${x - 8} ${y - h}L${x + w / 2} ${y - h - rh}L${x + w + 8} ${y - h}Z`, roof) + R(x + w * 0.4, y - h * 0.5, w * 0.2, h * 0.5, '#5a4a3c');
const flatHouse = (x, y, w, h, wall) => R(x, y - h, w, h, wall) + R(x - 4, y - h - 6, w + 8, 8, wall) + R(x + w * 0.3, y - h * 0.45, w * 0.18, h * 0.45, '#6b5544') + R(x + w * 0.65, y - h * 0.8, w * 0.14, h * 0.16, '#6b5544');
const pole = (x, y0, y1, c = '#5d4a3a', w = 8) => R(x - w / 2, y0, w, y1 - y0, c);

/* ---------- 場面 ---------- */
const S = {};
const def = (id, name, o, draw) => { S[id] = { name, o, draw }; };

def('wall-stone', '石積みの城壁', { far: 'hills', hz: 700 }, u => {
  const st = `url(#${u}p)`;
  return `<defs><pattern id="${u}p" width="96" height="48" patternUnits="userSpaceOnUse"><rect width="96" height="48" fill="#b8a88b"/><path d="M0 1H96M0 25H96M48 1V25M1 25V48M95 25V48" stroke="#8f8068" stroke-width="3"/></pattern></defs>` +
    R(0, 470, 1600, 230, st) + rep(23, i => R(i * 70 + 10, 436, 44, 36, st)) + R(0, 470, 1600, 10, '#8f8068', op(0.6)) +
    R(600, 330, 400, 370, st) + rep(6, i => R(604 + i * 72, 296, 46, 36, st)) + R(600, 330, 400, 10, '#8f8068', op(0.6)) +
    P('M720 700V570A80 80 0 0 1 880 570V700Z', '#3b352d') + R(664, 400, 14, 50, '#4a4238') + R(922, 400, 14, 50, '#4a4238') +
    R(0, 680, 1600, 22, '#6f6450', op(0.45)) + P('M720 700H880L1060 900H540Z', '#c9b48c') +
    people([[560, 760], [600, 790], [1010, 770]], 1.4) + tree(150, 720, 1.2) + tree(1450, 730, 1.3);
});

def('wall-mudbrick', '日干しれんがの城壁', { ground: 'desert', far: 'dunes', hz: 690 }, u => {
  const m = `url(#${u}m)`;
  const tower = x => P(`M${x} 690V360Q${x} 330 ${x + 50} 330Q${x + 100} 330 ${x + 100} 360V690Z`, m) + rep(4, i => P(`M${x + 6 + i * 24} 340v-16h6v-8h8v8h6v16Z`, '#c39561'));
  return `<defs><pattern id="${u}m" width="60" height="24" patternUnits="userSpaceOnUse"><rect width="60" height="24" fill="#c99d6a"/><path d="M0 23H60M30 0V12M0 12H60" stroke="#ab8050" stroke-width="2" opacity=".6"/></pattern></defs>` +
    R(0, 440, 1600, 250, m) + rep(40, i => P(`M${i * 40 + 6} 442v-18h8v-10h10v10h8v18Z`, '#c39561')) +
    tower(140) + tower(560) + tower(940) + tower(1360) + P('M700 690V560Q700 480 780 480Q860 480 860 560V690Z', '#4b3a2a') +
    R(0, 680, 1600, 14, '#8a6440', op(0.4)) + palm(380, 760, 1.1) + palm(1180, 780, 1.25) + palm(1250, 770, 0.9) + people([[790, 740], [830, 750]], 1.3);
});

def('pyramid', 'ピラミッド', { ground: 'desert', far: 'dunes', hz: 660 }, () =>
  P('M330 420L150 642L430 656Z', '#dcbc82') + P('M330 420L430 656L500 632Z', '#b8915c') +
  P('M860 230L480 662L1070 686Z', '#e0bf84') + P('M860 230L1070 686L1220 640Z', '#b48d58') +
  rep(9, i => L(`M${q(860 - (380 * (i + 1)) / 10)} ${q(230 + 43.2 * (i + 1))}L${q(860 + 210 * (i + 1) / 10)} ${q(230 + 45.6 * (i + 1))}`, '#c9a670', 2, op(0.6))) +
  P('M1360 470L1240 652L1430 664Z', '#d8b77d') + P('M1360 470L1430 664L1510 642Z', '#b08a56') +
  camel(1080, 780, 0.9) + camel(1220, 790, 0.85) + person(1060, 790, 1.2) + palm(120, 800, 1.1));

def('ziggurat', 'ジッグラト', { ground: 'dirt', far: 'dunes', hz: 660 }, () =>
  P('M380 660L440 520H1160L1220 660Z', '#b9895b') + P('M540 520L580 420H1020L1060 520Z', '#c69a69') + P('M680 420L710 340H890L920 420Z', '#d1a876') + R(740, 290, 120, 52, '#bf8e5d') + R(770, 312, 22, 30, '#6b4b30') +
  P('M770 660L790 420H810L830 660Z', '#a87a4e') + P('M560 660L780 540H800L600 660Z', '#a87a4e') + P('M1040 660L820 540H800L1000 660Z', '#a87a4e') +
  rep(8, i => L(`M${q(400 + i * 7)} ${q(640 - i * 15)}H${q(1200 - i * 7)}`, '#9e7349', 2, op(0.5))) +
  R(0, 780, 1600, 120, '#7aa0b0') + rep(8, i => R(100 + rnd(i) * 1300, 800 + i * 12, 90, 3, '#d8e6ea', op(0.5))) +
  reeds(120, 790, 0.8) + reeds(1480, 795, 0.9) + palm(260, 680, 0.9) + palm(1320, 690, 1) + people([[700, 700], [740, 706]], 1.1));

def('greek-temple', 'ギリシアの神殿の列柱', { far: 'hills', hz: 650, seed: 3 }, () =>
  P('M200 680Q500 600 800 610Q1100 600 1400 680Z', '#a4ad7a') + R(400, 392, 800, 208, '#b8b1a1') +
  rep(8, i => { const x = 420 + i * 102; return R(x, 400, 44, 200, '#ede7d7') + L(`M${x + 11} 404V598M${x + 22} 404V598M${x + 33} 404V598`, '#d2cbb9', 2) + R(x - 8, 390, 60, 12, '#e4ddcb'); }) +
  R(400, 350, 800, 42, '#e4ddcc') + R(400, 330, 800, 22, '#d6cfbd') + rep(16, i => R(420 + i * 50, 334, 12, 16, '#bfb8a6')) +
  P('M390 332L800 230L1210 332Z', '#eae3d2') + P('M444 324L800 246L1156 324Z', '#d9d1bf') +
  R(380, 600, 840, 20, '#e7e0cf') + R(360, 620, 880, 20, '#ddd5c2') + R(340, 640, 920, 24, '#d0c7b2') +
  cypress(220, 660, 1.1) + cypress(270, 670, 0.9) + cypress(1340, 668, 1.15) + tree(1470, 760, 1.1, '#6f7f55') + tree(120, 780, 1.2, '#6f7f55') + people([[760, 700], [800, 704]], 1));

def('aqueduct', 'ローマの水道橋', { far: 'hills', hz: 760, seed: 4 }, () => {
  const f = '#c8b48e';
  return arcade(0, 1600, 430, 770, 140, 40, 560, f) + arcade(0, 1600, 300, 432, 66, 24, 372, '#cdb994') + R(0, 282, 1600, 22, '#b9a47e') +
    R(0, 426, 1600, 8, '#a99572') + R(0, 760, 1600, 140, '#7d9a62') + P('M0 820Q400 790 800 812Q1200 834 1600 806V860Q1200 880 800 860Q400 840 0 870Z', '#86aab8') +
    tree(260, 800, 1.1) + tree(1300, 790, 1) + people([[900, 800], [940, 806]], 1.1);
});

def('colosseum', '円形闘技場', { ground: 'city', hz: 720, seed: 5 }, u => {
  const out = 'M180 720V320Q610 286 1040 300L1060 340L1110 350L1130 420L1180 440L1200 510L1260 530L1290 600L1350 620L1420 600V720Z';
  return `<defs><clipPath id="${u}k"><path d="${out}"/></clipPath></defs>` + P(out, '#cbb48c') +
    `<g clip-path="url(#${u}k)">` + arcade(200, 1400, 610, 720, 72, 38, 640, '#bfa77f') + arcade(200, 1400, 490, 600, 66, 44, 520, '#c6ae86') + arcade(200, 1400, 370, 480, 60, 50, 400, '#ceb790') +
    rep(14, i => R(240 + i * 82, 330, 26, 28, '#9c8664')) + L('M180 600H1420M180 480H1420M180 362H1420', '#a89068', 6) + '</g>' +
    R(0, 720, 1600, 180, '#b7ad9c') + people([[620, 780], [660, 790], [1100, 800]], 1.3) + cypress(80, 740, 1.2) + cypress(1520, 740, 1.1);
});

def('great-wall', '万里の長城', { time: 'morning', far: 'mountains', hz: 780, seed: 6 }, () => {
  const wall = 'M-20 560Q200 450 380 490T760 390T1120 460T1620 370';
  const tw = (x, y) => R(x - 34, y - 70, 68, 76, '#b3a385') + R(x - 40, y - 78, 80, 10, '#9d8e72') + R(x - 8, y - 50, 16, 22, '#5e5446');
  return P('M-20 900V600Q200 480 380 520T760 420T1120 490T1620 400V900Z', '#7b9568') + P('M-20 900V720Q400 640 800 700T1620 660V900Z', '#617b50') +
    L(wall, '#b9a888', 30) + L(wall, '#a39374', 10, ' transform="translate(0 -18)" stroke-dasharray="12 14"') + tw(380, 490) + tw(760, 390) + tw(1120, 460) +
    pine(200, 760, 0.8) + pine(1400, 740, 0.9) + people([[560, 452], [590, 446]], 0.8);
});

def('china-gate', '中国の宮殿の門', { ground: 'city', hz: 720, seed: 7 }, () =>
  R(240, 470, 1120, 250, '#a8463a') + rep(3, i => P(`M${560 + i * 200} 720V600Q${600 + i * 200} 540 ${640 + i * 200} 600V720Z`, '#3c2a24')) + R(232, 450, 1136, 24, '#e2d9c8') +
  R(380, 340, 840, 112, '#b8493d') + rep(12, i => R(392 + i * 72, 344, 14, 106, '#8e3229')) + rep(11, i => R(416 + i * 72, 362, 40, 50, '#d9b26a', op(0.35))) +
  eave(800, 350, 980, 16, '#465954') + eave(800, 300, 1020, 100, '#4a5d58') + R(560, 192, 480, 12, '#3a4a46') +
  rep(30, i => L(`M${360 + i * 30} 300L${q(570 + i * 15.6)} 210`, '#3d4f4a', 2, op(0.5))) + R(0, 720, 1600, 180, '#c9c0ae') +
  rep(5, i => L(`M0 ${740 + i * 34}H1600`, '#b3a995', 2)) + people([[700, 800], [740, 812], [900, 790]], 1.3) + tree(120, 740, 1.2, '#5f7d4a') + tree(1480, 740, 1.2, '#5f7d4a'));

def('pagoda', '五重塔', { time: 'evening', far: 'hills', hz: 720, seed: 8 }, () => {
  let y = 690, s = '';
  for (let i = 0; i < 5; i++) {
    const bw = 150 - i * 18, bh = 64 - i * 4, rw = 340 - i * 38;
    s += R(800 - bw / 2, y - bh, bw, bh, '#8c5b3e') + R(800 - bw / 2 + 10, y - bh + 14, bw - 20, bh - 28, '#a36c48');
    y -= bh;
    s += eave(800, y, rw, 34, '#3f3a3a');
    y -= 34;
  }
  s += R(796, y - 140, 8, 140, '#6b6156') + rep(9, i => R(786, y - 30 - i * 12, 28, 4, '#857a6e')) + C(800, y - 146, 8, '#857a6e');
  return R(690, 690, 220, 30, '#9a9084') + s + jpine(320, 760, 1.2) + jpine(1300, 770, 1.3) + jpine(1460, 740, 0.9) + people([[600, 790], [1000, 800]], 1.2);
});

def('stupa', '寺院の仏塔（ストゥーパ）', { far: 'hills', hz: 700, seed: 9, ground: 'dirt' }, () =>
  R(560, 600, 480, 100, '#d9cfbd') + rep(24, i => R(566 + i * 20, 586, 6, 20, '#cfc4b0')) + R(560, 584, 480, 6, '#cfc4b0') +
  P('M580 600A220 220 0 0 1 1020 600Z', '#ede5d5') + P('M880 392A220 220 0 0 1 1020 600H930Q930 470 880 392Z', '#d6ccb9') +
  R(768, 358, 64, 32, '#d6ccb9') + R(797, 290, 6, 70, '#8a7a64') + E(800, 344, 46, 7, '#b0a28a') + E(800, 322, 36, 6, '#b0a28a') + E(800, 302, 26, 5, '#b0a28a') +
  R(260, 470, 24, 230, '#bfae90') + R(420, 470, 24, 230, '#bfae90') + P('M224 476Q352 462 480 476V492Q352 478 224 492Z', '#b29f80') + R(250, 520, 204, 14, '#b29f80') + R(250, 560, 204, 14, '#b29f80') +
  tree(1260, 720, 1.3, '#68804c') + tree(1420, 740, 1.1, '#68804c') + people([[700, 760], [740, 768], [880, 750]], 1.2));

def('hindu-temple', 'ヒンドゥーの寺院', { time: 'morning', ground: 'dirt', far: 'hills', hz: 700, seed: 10 }, u => {
  const sh = (cx, base, h, w) => `M${cx - w} ${base}L${cx - w} ${base - h * 0.45}Q${cx - w * 0.9} ${base - h * 0.85} ${cx} ${base - h}Q${cx + w * 0.9} ${base - h * 0.85} ${cx + w} ${base - h * 0.45}L${cx + w} ${base}Z`;
  const tower = (cx, base, h, w, f, k) => `<clipPath id="${u}c${k}"><path d="${sh(cx, base, h, w)}"/></clipPath>` + P(sh(cx, base, h, w), f) +
    `<g clip-path="url(#${u}c${k})">${rep(Math.floor(h / 26), i => R(cx - w, base - 20 - i * 26, w * 2, 6, '#8e5a36', op(0.45)))}${R(cx + w * 0.3, base - h, w, h, '#000', op(0.1))}</g>` + E(cx, base - h - 4, w * 0.36, w * 0.12, '#9e6a42') + R(cx - 3, base - h - 30, 6, 26, '#9e6a42');
  return R(400, 640, 800, 60, '#b9875c') + tower(520, 640, 200, 70, '#c48d5c', 1) + tower(1080, 640, 200, 70, '#c48d5c', 2) +
    P('M600 640V520L680 460L760 520V640Z', '#bb8556') + tower(800, 640, 460, 120, '#cc935f', 3) + R(770, 580, 60, 60, '#4a3324') +
    P('M760 700L780 640H820L840 700Z', '#a87a52') + palm(220, 760, 1.2) + palm(1400, 770, 1.3) + people([[880, 720], [920, 728]], 1.1);
});

def('mosque', 'モスクのドームとミナレット', { time: 'evening', ground: 'dirt', far: 'dunes', hz: 700, seed: 11 }, () => {
  const min = x => R(x, 250, 40, 450, '#e5d9c3') + R(x - 10, 330, 60, 12, '#cdbfa6') + R(x - 8, 450, 56, 10, '#cdbfa6') + P(`M${x - 2} 250L${x + 20} 180L${x + 42} 250Z`, '#9c8a6a') + R(x + 18, 160, 4, 24, '#9c8a6a');
  return R(500, 470, 600, 230, '#e7dcc8') + rep(8, i => P(`M${530 + i * 72} 700V610Q${530 + i * 72} 572 ${556 + i * 72} 556Q${582 + i * 72} 572 ${582 + i * 72} 610V700Z`, '#8d806d')) +
    R(640, 400, 320, 72, '#ddd0b9') + P('M640 410C600 300 700 230 800 196C900 230 1000 300 960 410Z', '#c8b28b') + P('M800 196C900 230 1000 300 960 410H880C900 320 860 240 800 196Z', '#b39c76') + R(797, 150, 6, 50, '#9c8a6a') +
    P('M500 470A60 60 0 0 1 620 470Z', '#d2c2a4') + P('M980 470A60 60 0 0 1 1100 470Z', '#d2c2a4') + min(380) + min(1180) +
    palm(200, 780, 1.2) + palm(1420, 790, 1.1) + people([[760, 750], [800, 756]], 1.2);
});

def('cathedral', 'ゴシックの大聖堂', { ground: 'city', hz: 720, seed: 12 }, () => {
  const lancet = (x, y, w, h) => P(`M${x} ${y + h}V${y + w}Q${x} ${y} ${x + w / 2} ${y - w / 2}Q${x + w} ${y} ${x + w} ${y + w}V${y + h}Z`, '#5d5a66');
  return house(80, 720, 160, 150, '#d6c6a8', '#8a5a48') + house(1360, 720, 170, 140, '#d9cbb0', '#8a5a48') + house(240, 720, 130, 110, '#cdbb9b', '#7c5244') + house(1240, 720, 120, 120, '#cdbb9b', '#7c5244') +
    R(560, 300, 130, 420, '#bcb3a2') + R(910, 300, 130, 420, '#bcb3a2') + P('M552 304L625 110L698 304Z', '#9d9483') + P('M902 304L975 110L1048 304Z', '#9d9483') +
    P('M690 720V360L800 262L910 360V720Z', '#c6bdac') + C(800, 410, 52, '#6d6a80') + L('M800 358V462M748 410H852M763 373L837 447M837 373L763 447', '#c6bdac', 5) +
    P('M750 720V630Q750 580 800 560Q850 580 850 630V720Z', '#4e4a52') + lancet(600, 420, 50, 140) + lancet(950, 420, 50, 140) + lancet(605, 620, 40, 100) + lancet(955, 620, 40, 100) +
    R(0, 720, 1600, 180, '#b5ab98') + people([[660, 800], [700, 812], [980, 790], [1020, 800]], 1.3);
});

def('castle-stone', '石の城', { far: 'hills', hz: 780, seed: 13 }, () => {
  const rt = x => R(x, 380, 90, 210, '#a69d8b') + P(`M${x - 10} 384L${x + 45} 280L${x + 100} 384Z`, '#6d504a') + R(x + 38, 430, 14, 36, '#4c463e');
  return P('M0 900V700Q400 560 800 560Q1200 560 1600 720V900Z', '#7d9560') + R(500, 430, 600, 160, '#ada492') + rep(13, i => R(504 + i * 46, 410, 28, 24, '#ada492')) +
    R(720, 270, 160, 170, '#b4ab98') + rep(5, i => R(722 + i * 34, 248, 22, 26, '#b4ab98')) + R(790, 320, 18, 46, '#4c463e') + rt(440) + rt(1070) +
    P('M760 590V520Q760 490 800 490Q840 490 840 520V590Z', '#4c463e') + P('M780 590L700 900H900L820 590Z', '#b6a684') + tree(200, 760, 1.3) + tree(1400, 780, 1.2) + people([[770, 680], [810, 700]], 1);
});

def('viking-ship', 'ヴァイキングの船', { time: 'morning', ground: 'water', hz: 600, seed: 14, far: 'mountains' }, () =>
  P('M-20 600L-20 260Q120 300 260 420L340 600Z', '#56665a') + P('M1620 600L1620 220Q1480 280 1340 440L1260 600Z', '#4e5e53') +
  P('M380 560Q800 650 1220 560L1250 520Q1270 470 1240 440Q1222 432 1214 452Q1220 500 1180 540Q800 590 430 540Q392 500 396 452Q388 432 370 440Q340 470 352 520Z', '#6b4b33') +
  P('M420 560Q800 640 1190 560L1180 580Q800 668 430 580Z', '#4f3624') + rep(13, i => C(470 + i * 56, 568, 18, i % 2 ? '#c9a45c' : '#8c4a3a')) +
  R(796, 260, 8, 300, '#4a3a2c') + P('M640 290H960L976 520H624Z', '#e8dcc4') + rep(5, i => R(668 + i * 64, 290, 30, 230, '#b4513e', op(0.85))) + R(630, 284, 340, 8, '#4a3a2c') +
  rep(8, i => L(`M${500 + i * 90} 590L${470 + i * 90} 660`, '#4a3a2c', 5)) + P('M380 680Q800 720 1220 680', '#2f5466', op(0.3)) + gull(300, 200) + gull(340, 230, 0.8));

def('galley', 'ガレー船', { ground: 'water', hz: 600, far: 'hills', seed: 15 }, () =>
  rep(10, i => R(1100 + i * 40, 560 - 10 * rnd(i), 34, 30 + 10 * rnd(i), '#eee6d6')) + rep(6, i => R(200 + i * 44, 568 - 8 * rnd(i + 5), 36, 26, '#e8e0cf')) +
  P('M300 640Q800 690 1300 640L1350 600Q1370 570 1350 556Q1330 590 1300 600H290Q270 590 260 570L270 610Z', '#6a4a34') + R(296, 596, 1010, 8, '#a8743e') +
  rep(18, i => L(`M${360 + i * 52} 640L${330 + i * 52} 720`, '#4a3626', 5)) + R(796, 300, 8, 300, '#4a3a2c') + P('M650 300L1120 560H760Z', '#ecdfc6') + L('M620 290L1150 570', '#4a3a2c', 6) + gull(500, 260) + gull(540, 280, 0.8));

def('sailing-ship', '帆船（キャラック・ガレオン）', { time: 'evening', ground: 'water', hz: 640, seed: 16 }, () => {
  const sail = (x, y, w, h) => P(`M${x - w} ${y}Q${x} ${y - 16} ${x + w} ${y}L${x + w - 10} ${y + h}Q${x} ${y + h + 26} ${x - w + 10} ${y + h}Z`, '#efe5d0');
  return P('M470 640L450 560H560L600 540H1000L1040 510H1170L1150 600Q1110 660 1000 672H570Q500 668 470 640Z', '#6a4430') + L('M462 590H1160', '#c59a4e', 5) + rep(7, i => R(640 + i * 60, 600, 18, 18, '#3d281c')) +
    R(616, 240, 8, 320, '#4a3226') + R(816, 180, 8, 380, '#4a3226') + R(1016, 260, 8, 300, '#4a3226') + L('M470 560L330 470', '#4a3226', 8) +
    sail(620, 270, 90, 110) + sail(620, 410, 110, 120) + sail(820, 210, 100, 120) + sail(820, 360, 130, 150) + sail(1020, 300, 80, 110) + P('M330 470L440 560H360Z', '#efe5d0') +
    L('M620 240L330 470M820 180L620 240M820 180L1020 260M1020 260L1160 510', '#4a3226', 2) + P('M440 700Q800 740 1180 700', '#2a3f55', op(0.3));
});

def('junk', 'ジャンク船', { ground: 'water', far: 'karst', hz: 620, seed: 17 }, () => {
  const sail = (x, y, w, h) => P(`M${x} ${y}L${x + w} ${y + 30}Q${x + w + 30} ${y + h * 0.6} ${x + w + 10} ${y + h}L${x} ${y + h}Z`, '#b0633e') + rep(6, i => L(`M${x} ${q(y + (h / 6) * (i + 1))}L${q(x + w + 14)} ${q(y + 30 + ((h - 30) / 6) * (i + 1))}`, '#6d3a22', 3));
  return P('M460 660Q800 704 1120 660L1170 600H1240L1230 570H1080V610H520L450 620Z', '#6a4632') + R(520, 604, 560, 10, '#8f6040') +
    R(616, 290, 8, 320, '#4a3226') + R(856, 240, 8, 370, '#4a3226') + R(1096, 380, 8, 200, '#4a3226') + sail(620, 300, 150, 280) + sail(860, 250, 180, 330) + sail(1100, 390, 90, 170) +
    P('M480 720Q800 750 1120 720', '#2f5466', op(0.3)) + gull(300, 220) + gull(330, 250, 0.7);
});

def('caravan', '隊商（らくだ）', { time: 'evening', ground: 'desert', far: 'dunes', hz: 640, seed: 18 }, () =>
  P('M-20 900V740Q400 660 800 690T1620 700V900Z', '#d0a874') + P('M-20 900V800Q600 760 1620 820V900Z', '#c09460') +
  rep(6, i => { const s = 1.1 - i * 0.12, x = 1300 - i * 190, y = 730 - i * 10; return camel(x, y, s, '#4d3a2e') + C(x + 56 * s, y - 128 * s, 8 * s, '#4d3a2e') + P(`M${q(x + 46 * s)} ${q(y - 108 * s)}L${q(x + 48 * s)} ${q(y - 122 * s)}H${q(x + 64 * s)}L${q(x + 66 * s)} ${q(y - 108 * s)}Z`, '#4d3a2e') + E(x + 50 * s, y + 4, 90 * s, 8, '#8a6040', op(0.35)); }));

def('yurt-steppe', '草原のゲル', { ground: 'steppe', far: 'mountains', hz: 640, seed: 19 }, () => {
  const ger = (x, y, s) => G(x, y, s, R(-64, -54, 128, 54, '#efe8da') + P('M-68 -52Q0 -100 68 -52Z', '#e6ddca') + L('M-64 -36H64M-64 -20H64', '#b8a888', 3) + R(-12, -40, 24, 40, '#a0533e') + C(0, -88, 6, '#b8a888'));
  return ger(420, 700, 1.3) + ger(640, 680, 1) + ger(300, 670, 0.8) + ger(820, 668, 0.75) + horse(1050, 740, 0.9) + horse(1220, 760, 1, '#6a4a34', true) + horse(1350, 700, 0.6) +
    smoke(640, 580, 5, 20, -30, '#e8e4dc') + people([[520, 740], [560, 744]], 1.3);
});

def('horse-riders', '遊牧の騎馬', { ground: 'steppe', far: 'mountains', hz: 660, seed: 20 }, () =>
  rep(5, i => { const x = 300 + i * 230, y = 760 - (i % 2) * 40, s = 1 - (i % 2) * 0.15; return E(x - 40, y + 4, 140 * s, 14, '#a59a62', op(0.5)) + horse(x, y, s, '#3f3229', false, true); }) +
  rep(5, i => E(200 + i * 60, 770 - i * 6, 50, 16, '#d6cfa8', op(0.35))));

def('stone-circle', '石の円柱遺跡', { time: 'morning', far: 'hills', hz: 660, seed: 21 }, () => {
  const st = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, x = 800 + 500 * Math.cos(a), y = 690 + 70 * Math.sin(a), k = 0.75 + 0.25 * ((y - 620) / 140);
    st.push({ x, y, k, i });
  }
  st.sort((a, b) => a.y - b.y);
  return st.map(({ x, y, k, i }) => R(x - 26 * k, y - 170 * k, 52 * k, 170 * k, i % 3 ? '#9d9a90' : '#8f8c82') + R(x - 26 * k, y - 170 * k, 14 * k, 170 * k, '#b4b1a6') + (i % 2 ? R(x - 34 * k, y - 190 * k, 120 * k, 24 * k, '#a29f95') : '')).join('') +
    R(0, 600, 1600, 60, '#fff', op(0.18)) + R(0, 700, 1600, 40, '#fff', op(0.12)) + people([[260, 780]], 1.2);
});

def('maya-pyramid', 'マヤのピラミッド', { far: 'forest', hz: 700, seed: 22 }, () =>
  rep(8, i => { const w = 560 - i * 56, h = 48; return R(800 - w / 2, 690 - (i + 1) * h, w, h, i % 2 ? '#c4b79a' : '#cfc2a4') + R(800 - w / 2, 690 - (i + 1) * h, w, 6, '#a99d82'); }) +
  P('M760 690L770 306H830L840 690Z', '#b1a487') + rep(20, i => R(768, 320 + i * 18, 64, 3, '#968a70')) +
  R(730, 220, 140, 86, '#d3c6a8') + R(780, 256, 40, 50, '#4a4235') + R(744, 170, 112, 50, '#c7ba9c') +
  bush(160, 760, 1.4, '#3e6b3e') + bush(1380, 770, 1.5, '#3e6b3e') + bush(420, 790, 1, '#4c7a46') + bush(1160, 800, 1, '#4c7a46') + palm(1500, 760, 1.1) + people([[760, 730]], 1));

def('inca-wall', 'インカの石垣', { far: 'snowpeaks', hz: 560, seed: 23 }, () => {
  const cols = 9, rows = 4, jit = (i, j) => [i * (1600 / cols) + (i % cols && i ? 34 * (rnd(i * 13 + j) - 0.5) : 0), 600 + j * 100 + (j && j < rows ? 26 * (rnd(j * 7 + i) - 0.5) : 0)];
  let s = '';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = jit(i, j), b = jit(i + 1, j), c = jit(i + 1, j + 1), d = jit(i, j + 1);
    s += `<polygon points="${[a, b, c, d].map(p => p.map(q).join(',')).join(' ')}" fill="${['#a39f90', '#989485', '#ada999', '#928e80'][(i + j * 3) % 4]}" stroke="#6b675b" stroke-width="5" stroke-linejoin="round"/>`;
  }
  return rep(5, i => R(0, 480 + i * 22, 1600, 16, i % 2 ? '#8fa56a' : '#7f965e')) + s + P('M730 900L750 640H850L870 900Z', '#3d3a33') + P('M720 640H880V620H720Z', '#8a8678') + people([[640, 900]], 2.2, '#3d3a3a');
});

def('mud-mosque', 'アフリカの泥のモスク', { ground: 'desert', far: 'dunes', hz: 700, seed: 24 }, () => {
  const tw = x => P(`M${x} 700V320Q${x} 270 ${x + 40} 250Q${x + 80} 270 ${x + 80} 320V700Z`, '#b47f52') + C(x + 40, 246, 10, '#d8c8a8');
  return R(380, 430, 840, 270, '#bd8858') + rep(20, i => P(`M${396 + i * 42} 432V404Q${408 + i * 42} 388 ${420 + i * 42} 404V432Z`, '#b47f52')) + tw(460) + tw(760) + tw(1060) +
    rep(5, j => rep(15, i => R(410 + i * 54, 470 + j * 44, 20, 6, '#6b4a2e'))) + rep(3, j => rep(3, i => R(470 + i * 300 + 16, 340 + j * 70, 18, 6, '#6b4a2e'))) +
    P('M760 700V600Q800 560 840 600V700Z', '#4a3322') + palm(220, 780, 1.1) + people([[700, 770], [740, 780], [900, 760]], 1.3);
});

def('market', '市場の屋台', { time: 'morning', ground: 'dirt', hz: 640, seed: 25 }, () => {
  const stall = (x, y, c1, c2, k) => pole(x, y - 170, y) + pole(x + 240, y - 170, y) + rep(6, i => R(x - 10 + i * 43.3, y - 190, 43.4, 50, i % 2 ? c1 : c2)) + rep(6, i => C(x + 12 + i * 43.3, y - 140, 21.6, i % 2 ? c1 : c2)) +
    R(x - 6, y - 80, 252, 16, '#7a5a3e') + R(x + 6, y - 64, 12, 64, '#7a5a3e') + R(x + 222, y - 64, 12, 64, '#7a5a3e') + rep(8, i => C(x + 20 + i * 28, y - 90, 12, ['#d88a3c', '#9fb04a', '#c4473a', '#e2c04a'][(i + k) % 4]));
  return flatHouse(40, 640, 200, 170, '#e1d3b8') + flatHouse(280, 640, 160, 210, '#d8c6a4') + flatHouse(980, 640, 220, 190, '#e6d9bf') + flatHouse(1240, 640, 300, 150, '#d4c19e') + palm(560, 640, 1) +
    stall(200, 800, '#c2563f', '#efe4ce', 0) + stall(640, 780, '#3f6f8c', '#efe4ce', 1) + stall(1100, 810, '#7d8f4a', '#efe4ce', 2) + people([[540, 840], [580, 850], [980, 830], [1440, 850], [900, 860]], 1.6);
});

def('harbor', '港の町', { ground: 'water', hz: 620, seed: 26 }, () =>
  P('M0 620V480Q400 420 800 470T1600 440V620Z', '#9aab7c') + rep(14, i => house(40 + i * 112, 600 - 10 * rnd(i), 80, 50 + 40 * rnd(i + 2), ['#e9e0cc', '#dccfb3', '#e4d7bd'][i % 3], ['#a5553f', '#8f4b3a'][i % 2], 30)) +
  R(0, 596, 1600, 30, '#9c9282') + R(0, 626, 1600, 8, '#7d7466') +
  rep(3, k => { const x = 260 + k * 420; return P(`M${x} 700Q${x + 120} 730 ${x + 240} 700L${x + 260} 670H${x - 20}Z`, '#6a4a34') + R(x + 116, 470, 7, 200, '#4a3a2c') + P(`M${x + 126} 490L${x + 230} 650H${x + 126}Z`, '#efe5d0') + P(`M${x + 112} 500L${x + 20} 650H${x + 112}Z`, '#e5dac4'); }) +
  gull(700, 300) + gull(740, 330, 0.8) + people([[540, 600], [580, 604]], 1));

def('rice-village', '田んぼと農村', { time: 'morning', ground: 'field', far: 'mountains', hz: 560, seed: 27 }, () =>
  rep(6, i => { const y0 = 580 + i * 50 + i * i * 6, y1 = y0 + 40 + i * 9; return P(`M0 ${y0}H1600V${y1}H0Z`, '#a9c4cc', op(0.85)) + rep(Math.max(8, 30 - i * 3), j => R(20 + j * (1600 / Math.max(8, 30 - i * 3)), y0 + 8, 3 + i, 6 + i * 2, '#6f9a4a')); }) +
  rep(4, i => { const x = 140 + i * 200; return R(x, 520, 140, 60, '#a88b64') + P(`M${x - 30} 524L${x + 20} 450H${x + 120}L${x + 170} 524Z`, '#8d7a5a') + R(x + 56, 540, 28, 40, '#4e3f30'); }) +
  tree(1100, 580, 1, '#5a7a44') + tree(1250, 570, 1.2, '#5a7a44') + person(900, 760, 1.6) + P('M884 702L900 690L916 702Z', '#cdb787'));

def('kofun', '古墳', { far: 'hills', hz: 640, seed: 28 }, () =>
  E(800, 730, 680, 120, '#7fa6b6') + E(800, 730, 640, 100, '#88aebd') +
  P('M300 720L420 560H820L870 720Z', '#62824a') + P('M780 720Q800 470 1030 456Q1260 470 1280 720Z', '#58783f') +
  rep(28, i => C(420 + rnd(i) * 820, 560 + rnd(i + 40) * 120, 18 + 14 * rnd(i + 2), i % 2 ? '#4d6b38' : '#6a8b4f')) +
  R(0, 830, 1600, 70, '#8fa66a') + rep(6, i => R(400 + i * 80, 548, 14, 18, '#b57a4f')) + people([[1400, 860], [1440, 866]], 1.3));

def('japan-castle', '城（日本）', { far: 'hills', hz: 720, seed: 29 }, () => {
  const roof = (cx, y, w) => eave(cx, y, w, 34, '#454e58') + P(`M${cx - 44} ${y - 30}L${cx} ${y - 66}L${cx + 44} ${y - 30}Z`, '#454e58') + P(`M${cx - 30} ${y - 32}L${cx} ${y - 56}L${cx + 30} ${y - 32}Z`, '#efebe3');
  return P('M500 720Q560 610 560 520H1040Q1040 610 1100 720Z', '#9a958a') + rep(8, i => L(`M${q(560 - i * 7 - (i * i) * 0.6)} ${530 + i * 24}H${q(1040 + i * 7 + i * i * 0.6)}`, '#7f7a70', 2)) +
    R(590, 430, 420, 90, '#f2eee6') + rep(7, i => R(614 + i * 56, 462, 20, 26, '#3f3a36')) + roof(800, 432, 500) +
    R(640, 330, 320, 72, '#f2eee6') + rep(5, i => R(668 + i * 58, 354, 18, 24, '#3f3a36')) + roof(800, 330, 390) +
    R(690, 240, 220, 60, '#f2eee6') + rep(3, i => R(728 + i * 64, 258, 16, 22, '#3f3a36')) + eave(800, 240, 290, 60, '#454e58') +
    jpine(260, 800, 1.3) + jpine(1350, 790, 1.2) + R(0, 760, 1600, 40, '#86aab8') + people([[700, 860]], 1.3);
});

def('torii', '鳥居と社', { time: 'morning', far: 'forest', hz: 680, seed: 30 }, () =>
  R(560, 440, 480, 160, '#8f6a4c') + rep(7, i => R(580 + i * 68, 450, 10, 150, '#6a4a34')) + P('M500 450Q560 420 600 360H1000Q1040 420 1100 450Z', '#5e5246') + R(560, 600, 480, 20, '#b8ad9a') +
  pine(380, 700, 1.4, '#365239') + pine(1240, 700, 1.5, '#365239') +
  R(540, 330, 34, 420, '#c4513a') + R(1026, 330, 34, 420, '#c4513a') + R(520, 400, 560, 24, '#c4513a') + R(520, 318, 560, 26, '#b9473a') + P('M460 300Q800 324 1140 300L1150 280Q800 304 450 280Z', '#2f2a28') + R(784, 344, 32, 56, '#c4513a') +
  P('M700 900L760 640H840L900 900Z', '#cfc4ae') + rep(6, i => R(706 + i * 6, 880 - i * 44, 188 - i * 12, 6, '#b8ad9a')) + people([[800, 760]], 1.3));

def('steam-train', '蒸気機関車', { far: 'hills', hz: 640, seed: 31 }, () =>
  rep(40, i => R(i * 42, 722, 24, 8, '#6a5a4a')) + R(0, 714, 1600, 6, '#5a5a5a') + R(0, 700, 1600, 30, '#b5a888', op(0.4)) +
  R(420, 570, 200, 110, '#5a3e34') + R(640, 570, 220, 110, '#5a3e34') + rep(4, i => R(436 + i * 46, 590, 30, 30, '#e9dcb8')) + rep(4, i => R(656 + i * 50, 590, 34, 30, '#e9dcb8')) + R(410, 560, 220, 12, '#3a2a24') + R(630, 560, 240, 12, '#3a2a24') +
  rep(4, i => C(460 + i * 120 + (i > 1 ? 40 : 0), 690, 20, '#2a2a2a')) +
  R(880, 520, 110, 160, '#2f3436') + R(870, 510, 130, 14, '#1f2324') + R(990, 580, 250, 90, '#383e40') + C(1240, 625, 45, '#2f3436') + R(1170, 506, 34, 74, '#2a2e30') + R(1160, 496, 54, 14, '#2a2e30') + C(1080, 572, 20, '#2f3436') +
  C(1000, 690, 40, '#1f2224') + C(1100, 690, 40, '#1f2224') + C(1210, 700, 28, '#1f2224') + L('M1000 690H1100', '#8a8a8a', 6) + P('M1250 690L1300 714H1240Z', '#2a2e30') +
  smoke(1188, 480, 10, -60, -14, '#e6e3de'));

def('factory', '工場の煙突', { ground: 'city', far: 'city', hz: 700, seed: 32 }, () =>
  rep(3, k => { const x = 200 + k * 420; return R(x, 500, 380, 200, '#9b5a45') + rep(4, i => P(`M${x + i * 95} 500L${x + i * 95} 440L${x + 95 + i * 95} 500Z`, '#7d4636')) + rep(6, i => R(x + 20 + i * 60, 560, 34, 50, '#e2c48a', op(0.7))); }) +
  rep(4, i => { const x = 300 + i * 330, h = 360 + 60 * rnd(i); return P(`M${x} 700L${x + 8} ${700 - h}H${x + 44}L${x + 52} 700Z`, '#7a4535') + R(x + 2, 700 - h, 48, 12, '#5d3428') + smoke(x + 26, 680 - h, 7, 50, -12, '#cfccc6'); }) +
  R(0, 0, 1600, 900, '#c9c2b5', op(0.15)) + people([[700, 780], [740, 790]], 1.3));

def('steamship', '蒸気船', { ground: 'water', hz: 620, seed: 33, far: 'hills' }, () =>
  P('M360 640L340 580H1260L1240 640Q1200 690 1100 690H460Q390 685 360 640Z', '#2f3438') + R(340, 640, 920, 10, '#8e3a2e') + R(470, 540, 600, 42, '#eee8dc') + rep(12, i => C(500 + i * 48, 560, 8, '#3f4a52')) +
  R(680, 400, 50, 140, '#a8452e') + R(680, 400, 50, 16, '#222') + R(850, 410, 50, 130, '#a8452e') + R(850, 410, 50, 16, '#222') + smoke(705, 380, 7, -50, -10, '#bdb9b2') + smoke(875, 390, 6, -50, -10, '#bdb9b2') +
  R(520, 330, 7, 250, '#3a2e26') + R(1060, 350, 7, 230, '#3a2e26') + P('M800 580A70 70 0 0 1 940 580Z', '#4a4f54') + L('M440 600L520 330L1060 350L1200 600', '#3a2e26', 2) + P('M420 720Q800 760 1200 720', '#2f5466', op(0.3)));

def('parliament', '議事堂のドーム', { ground: 'city', hz: 720, seed: 34 }, () =>
  R(260, 480, 1080, 240, '#e4ddcd') + rep(2, j => rep(16, i => (i < 7 || i > 8) ? R(290 + i * 64, 520 + j * 90, 26, 50, '#8a8576') : '')) + R(250, 470, 1100, 14, '#d0c8b6') +
  R(640, 420, 320, 300, '#e9e3d4') + rep(6, i => R(660 + i * 54, 500, 22, 220, '#f2ede2')) + P('M620 430L800 360L980 430Z', '#ddd5c3') +
  R(660, 290, 280, 70, '#e4ddcd') + rep(8, i => R(670 + i * 35, 296, 12, 60, '#f2ede2')) + P('M650 300Q650 150 800 126Q950 150 950 300Z', '#d5ccb8') + P('M800 126Q950 150 950 300H880Q880 180 800 126Z', '#c3baa6') +
  R(780, 70, 40, 60, '#e4ddcd') + C(800, 64, 14, '#c3baa6') + R(0, 720, 1600, 180, '#bdb5a6') +
  rep(4, i => pole(160 + i * 420, 620, 800, '#3c3a3a', 8) + C(160 + i * 420, 616, 14, '#3c3a3a')) + people([[740, 800], [780, 808], [1100, 790]], 1.3) + tree(120, 760, 1, '#5f7d4a') + tree(1500, 760, 1, '#5f7d4a'));

def('iron-tower', '鉄塔', { far: 'hills', hz: 760, seed: 35 }, () => {
  const w = y => 6 + 190 * Math.pow((y - 120) / 640, 1.7), lv = [760, 640, 540, 450, 370, 300, 240, 190, 150];
  let s = L(`M${q(800 - w(760))} 760${lv.map(y => `L${q(800 - w(y))} ${y}`).join('')}L800 120`, '#5b5552', 10) + L(`M${q(800 + w(760))} 760${lv.map(y => `L${q(800 + w(y))} ${y}`).join('')}L800 120`, '#5b5552', 10);
  for (let i = 0; i < lv.length - 1; i++) { const a = lv[i], b = lv[i + 1]; s += L(`M${q(800 - w(a))} ${a}L${q(800 + w(b))} ${b}M${q(800 + w(a))} ${a}L${q(800 - w(b))} ${b}M${q(800 - w(b))} ${b}H${q(800 + w(b))}`, '#6c6663', 4); }
  return s + R(796, 70, 8, 52, '#5b5552') + R(q(800 - w(540) - 16), 532, q(2 * w(540) + 32), 14, '#4e4946') + R(q(800 - w(300) - 10), 294, q(2 * w(300) + 20), 10, '#4e4946') +
    tree(300, 800, 1.2) + tree(1300, 810, 1.3) + people([[880, 820], [920, 826]], 1.2);
});

def('bridge', '橋', { time: 'evening', ground: 'water', far: 'city', hz: 640, seed: 36 }, () => {
  // 吊り橋のケーブル（2次ベジェ。各区間で x は t に比例する）
  const yC = x => x < 520 ? 380 - 110 * (x / 520) ** 2 : x > 1080 ? 380 - 110 * ((1600 - x) / 520) ** 2 : (t => 270 + 720 * t * (1 - t))((x - 520) / 560);
  return R(0, 600, 1600, 26, '#4c4a4e') + R(0, 626, 1600, 8, '#3a383c') +
    L('M0 380Q260 380 520 270Q800 630 1080 270Q1340 380 1600 380', '#4c4a4e', 8) + rep(31, i => { const x = 25 + i * 50; if (Math.abs(x - 520) < 30 || Math.abs(x - 1080) < 30) return ''; return L(`M${x} ${q(yC(x))}V600`, '#5e5c60', 2); }) +
    rep(2, k => { const x = 500 + k * 560; return R(x - 6, 220, 22, 500, '#4c4a4e') + R(x + 34, 220, 22, 500, '#4c4a4e') + R(x - 6, 240, 62, 16, '#4c4a4e') + R(x - 6, 420, 62, 16, '#4c4a4e'); }) +
    P('M0 700Q800 740 1600 700', '#3a5066', op(0.25));
});

def('skyscraper', '摩天楼', { time: 'night', ground: 'city', hz: 780, seed: 37 }, () => {
  let s = '', g = '';
  const bs = [[40, 340, 150], [210, 460, 120], [350, 280, 170], [540, 520, 130], [690, 190, 120], [830, 420, 150], [1000, 300, 140], [1160, 480, 130], [1310, 360, 150], [1470, 440, 120]];
  bs.forEach(([x, top, w], k) => {
    s += R(x, top, w, 780 - top, k % 2 ? '#2b3245' : '#323a50');
    for (let y = top + 24; y < 760; y += 40) for (let xx = x + 14; xx < x + w - 14; xx += 28) if (rnd(xx * 3 + y) > 0.62) g += R(xx, y, 12, 14, '#f3d68a', op(0.75));
  });
  s += P('M690 190L710 160H790L810 190Z', '#323a50') + P('M720 160L735 120H765L780 160Z', '#323a50') + R(746, 60, 8, 62, '#323a50');
  return [s, g];
});

def('airplane', '飛行機', { ground: 'field', far: 'hills', hz: 680, seed: 38 }, () =>
  rep(6, i => P(`M${i * 300 - 100} 900L${i * 260 + 60} 680H${i * 260 + 200}L${i * 300 + 200} 900Z`, i % 2 ? '#9db26e' : '#b3c27e', op(0.9))) +
  cloud(300, 420, 1.3) + cloud(1300, 380, 1) +
  G(820, 330, 1.3, P('M-220 0Q-200 -24 -120 -26H150Q200 -22 216 -4Q200 12 150 14H-140Q-200 12 -220 0Z', '#c9cfd4') + P('M-170 -24L-230 -90H-196L-120 -24Z', '#a9b2ba') + P('M-180 4L-240 20H-150Z', '#a9b2ba') +
    P('M-40 -6L-110 60H-40L40 4Z', '#b2bac1') + P('M-40 -14L20 -70H70L30 -14Z', '#9aa3ab') + R(-30, -22, 60, 14, '#556a7a') + E(222, -4, 6, 34, '#4a4a4a', op(0.6)) + L('M-20 14L-30 50M40 14L50 50', '#4a4a4a', 4) + C(-30, 56, 9, '#333') + C(50, 56, 9, '#333')));

def('rocket', 'ロケット', { time: 'morning', ground: 'dirt', far: 'none', hz: 720, seed: 39 }, () =>
  R(0, 660, 1600, 60, '#8fb0bf') + R(560, 700, 480, 30, '#8a8478') +
  L('M600 700V200M680 700V200', '#7a3e34', 10) + rep(12, i => L(`M600 ${700 - i * 42}L680 ${658 - i * 42}M680 ${700 - i * 42}L600 ${658 - i * 42}`, '#8a4a3e', 3)) + R(680, 300, 90, 10, '#7a3e34') + R(680, 460, 90, 10, '#7a3e34') +
  R(780, 260, 90, 420, '#ecebe7') + P('M780 260Q825 140 870 260Z', '#ecebe7') + R(780, 420, 90, 26, '#3c3f45') + R(780, 560, 90, 12, '#3c3f45') + P('M780 600L740 690H780ZM870 600L910 690H870Z', '#b5463a') + R(796, 680, 58, 20, '#4a4a4a') +
  rep(9, i => C(640 + i * 50 + 20 * rnd(i), 700 - 10 * rnd(i + 3), 40 + 20 * rnd(i + 6), '#f2f0ec', op(0.85))));

def('space', '宇宙', { sky: false }, u =>
  `<defs><radialGradient id="${u}e" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#6fa7d6"/><stop offset="1" stop-color="#1f4f88"/></radialGradient></defs>` +
  R(0, 0, 1600, 900, '#0b1024') + rep(120, i => C(rnd(i) * 1600, rnd(i + 300) * 700, 0.8 + 1.8 * rnd(i + 5), '#fff', op(0.3 + 0.6 * rnd(i + 8)))) +
  C(800, 2000, 1320, '#8fc0ec', op(0.25)) + C(800, 2000, 1290, `url(#${u}e)`) + rep(8, i => E(200 + i * 170 + 40 * rnd(i), 760 + 70 * rnd(i + 2), 110, 18, '#fff', op(0.5))) + P('M380 860Q520 790 700 830Q760 860 700 900H360Z', '#6d8f5a', op(0.7)) +
  G(1080, 300, 1, R(-40, -30, 80, 60, '#c9a55c') + R(-240, -14, 180, 28, '#2e4c8a') + R(60, -14, 180, 28, '#2e4c8a') + rep(5, i => L(`M${-240 + i * 36} -14V14M${60 + i * 36} -14V14`, '#9ab0d8', 2)) + L('M-60 0H-40M40 0H60', '#999', 4) + P('M0 -30L-24 -70A30 30 0 0 0 24 -70Z', '#ddd')));

const indoorWall = (c1, c2) => u => R(0, 0, 1600, 900, c1) + R(0, 640, 1600, 260, c2);
def('clay-tablet', '粘土板と書記の机', { sky: false }, u =>
  indoorWall('#c9a77a', '#8f6c4c')(u) + P('M1100 120H1400V420H1100Z', '#e9d7b0') + P('M1100 120H1400V150H1100Z', '#a9875c') + R(1110, 380, 280, 40, '#e2c07f', op(0.6)) +
  R(200, 600, 1200, 44, '#8b6a48') + R(240, 644, 30, 200, '#6e5238') + R(1330, 644, 30, 200, '#6e5238') +
  rep(4, k => { const x = 300 + k * 250; return `<g transform="rotate(${-6 + k * 4} ${x + 80} 560)">` + R(x, 500, 170, 110, '#c6a576', ' rx="14"') + rep(5, j => rep(9, i => P(`M${x + 18 + i * 16} ${512 + j * 20}l8 4l-8 4Z`, '#8e7050'))) + '</g>'; }) +
  L('M1260 590L1380 520', '#7a5a34', 8) + P('M160 600Q160 540 200 540H260Q300 540 300 600Z', '#a6744a') + E(230, 540, 20, 8, '#e8b45a') + C(230, 520, 10, '#ffd27a', op(0.8)));

def('scroll', '巻物と筆', { sky: false }, u =>
  R(0, 0, 1600, 900, '#efe6d2') + rep(12, i => R(i * 140, 0, 6, 640, '#8a6e52')) + rep(6, i => R(0, i * 110, 1600, 5, '#8a6e52')) + R(0, 640, 1600, 260, '#b59a72') +
  R(240, 600, 1120, 40, '#5e4430') + R(280, 640, 24, 120, '#4a3424') + R(1296, 640, 24, 120, '#4a3424') +
  R(360, 520, 760, 80, '#f6efdc') + R(340, 512, 26, 96, '#9b5a3a') + R(1114, 512, 26, 96, '#9b5a3a') + rep(14, i => L(`M${1060 - i * 50} 534q${3 * rnd(i)} 22 0 ${30 + 20 * rnd(i + 2)}`, '#5a5550', 4, op(0.7))) +
  R(1180, 556, 120, 40, '#2e2c2c') + L('M1170 540L1300 450', '#6b4c2e', 7) + P('M1300 450L1320 434L1314 446Z', '#222'));

def('printing-press', '印刷機', { sky: false }, u =>
  R(0, 0, 1600, 900, '#cdb48f') + rep(18, i => R(0, i * 50, 1600, 2, '#b89c76')) + R(0, 720, 1600, 180, '#7d5f44') +
  L('M300 120Q500 160 760 130', '#5a4636', 3) + rep(4, i => R(330 + i * 110, 136 + i * 3, 80, 110, '#f3ecdb') + rep(5, j => R(340 + i * 110, 156 + i * 3 + j * 16, 60, 4, '#8a8478'))) +
  R(840, 160, 40, 560, '#6b4a30') + R(1180, 160, 40, 560, '#6b4a30') + R(820, 140, 420, 50, '#5a3e28') + R(1010, 190, 40, 120, '#8a8a8a') + R(920, 300, 220, 40, '#5a3e28') +
  L('M1050 240L1300 210', '#5a3e28', 12) + R(800, 480, 480, 40, '#5a3e28') + R(860, 460, 200, 20, '#f3ecdb') + R(840, 520, 20, 200, '#5a3e28') + R(1220, 520, 20, 200, '#5a3e28') +
  R(200, 480, 280, 240, '#6b4a30') + rep(4, j => rep(6, i => R(214 + i * 44, 494 + j * 54, 38, 46, '#5a3e28'))) + person(620, 760, 2.4, '#4a3a30'));

def('globe', '地球儀', { sky: false }, u =>
  R(0, 0, 1600, 900, '#7e6a58') + R(980, 100, 440, 480, '#a9c8da') + R(980, 100, 440, 480, 'none', ' stroke="#4e3e30" stroke-width="18"') + L('M1200 100V580M980 340H1420', '#4e3e30', 10) +
  R(0, 640, 1600, 260, '#5a4232') + R(160, 600, 1280, 40, '#6e5038') +
  `<defs><clipPath id="${u}gc"><circle cx="600" cy="380" r="170"/></clipPath></defs>` + C(600, 380, 170, '#6f9fc2') +
  `<g clip-path="url(#${u}gc)">${P('M470 260Q520 230 560 270T600 360Q560 420 500 380T470 260Z', '#c8b67e')}${P('M640 300Q700 260 740 320T720 460Q680 520 640 470T640 300Z', '#b9a86f')}${P('M560 470Q600 450 620 500T580 560Z', '#c8b67e')}${E(600, 380, 60, 170, 'none', ' stroke="#e9e2cc" stroke-width="2"')}${E(600, 380, 130, 170, 'none', ' stroke="#e9e2cc" stroke-width="2"')}${L('M430 380H770M440 300H760M440 460H760', '#e9e2cc', 2)}</g>` +
  L('M410 380A190 190 0 0 0 790 380', '#a88a4a', 10) + R(590, 560, 20, 40, '#a88a4a') + E(600, 600, 90, 12, '#8a6e3a') +
  R(900, 560, 260, 40, '#e8dcc0') + E(900, 580, 14, 20, '#d8c8a8') + E(1160, 580, 14, 20, '#d8c8a8') + R(300, 568, 160, 32, '#7a3a30'));

def('compass', '羅針盤', { sky: false }, u =>
  R(0, 0, 1600, 900, '#6e5440') + C(1300, 220, 130, '#9cc0d2') + C(1300, 220, 130, 'none', ' stroke="#3e2e22" stroke-width="22"') + R(1180, 250, 240, 90, '#4f7c94') +
  `<g transform="rotate(-4 800 620)">${R(180, 420, 1240, 440, '#e8dab8')}${rep(16, i => { const a = i * Math.PI / 8; return L(`M520 600L${q(520 + 900 * Math.cos(a))} ${q(600 + 900 * Math.sin(a))}`, '#b59a6a', 2); })}${P('M900 430Q1000 520 1120 500T1360 600Q1300 700 1400 860H1420V420H900Z', '#cbb98c')}</g>` +
  C(520, 600, 150, '#7a5a3a') + C(520, 600, 130, '#efe6cf') + P('M520 480L548 600L520 720L492 600Z', '#2f2a28') + P('M400 600L520 572L640 600L520 628Z', '#8a7a5a') + C(520, 600, 10, '#b5463a') +
  L('M900 500L1000 760M900 500L1060 740', '#6b6b6b', 6) + C(900, 500, 10, '#6b6b6b'));

def('cannon', '大砲（煙）', { ground: 'water', hz: 560, seed: 40 }, () =>
  rep(3, i => G(300 + i * 400, 560 + 6 * i, 0.3, P('M-120 0Q0 30 120 0L130 -20H-130Z', '#5a4a3a') + R(-4, -200, 8, 180, '#5a4a3a') + P('M6 -190L90 -40H6Z', '#e9e1cf'))) +
  R(0, 640, 1600, 260, '#9c947f') + rep(5, j => rep(9, i => R(i * 180 + (j % 2) * 90, 650 + j * 50, 176, 46, j % 2 ? '#a49b86' : '#968e7a'))) + R(0, 620, 600, 40, '#a8a08b') + R(1000, 620, 600, 40, '#a8a08b') +
  `<g transform="rotate(-8 760 600)">${R(560, 560, 420, 70, '#3a3a3a')}${R(560, 556, 30, 78, '#2a2a2a')}${R(940, 566, 40, 58, '#2a2a2a')}</g>` +
  R(600, 610, 260, 60, '#6b4a30') + C(650, 680, 40, '#4a3424') + C(830, 680, 40, '#4a3424') + rep(9, i => C(1040 + i * 50, 520 - i * 18 + 10 * rnd(i), 30 + i * 8, '#efede8', op(0.85 - i * 0.07))));

def('tent-camp', 'テント村', { time: 'evening', far: 'mountains', hz: 660, seed: 41 }, () =>
  rep(6, i => { const x = 160 + i * 240, y = 700 + (i % 2) * 50, s = 1 - (i % 2) * 0.1; return G(x, y, s, P('M-90 0L0 -130L90 0Z', i % 3 ? '#d9cbb0' : '#c4a982') + P('M0 -130L90 0H30Z', '#b09670') + P('M-14 0L0 -50L14 0Z', '#4a3a2c')); }) +
  E(800, 820, 40, 10, '#8a4a2a') + P('M780 820L800 780L820 820Z', '#f0a24a') + smoke(800, 760, 6, 14, -40, '#cfc8c0') + people([[720, 840], [880, 846]], 1.4));

def('snow-pass', '雪の峠', { ground: 'snow', far: 'snowpeaks', hz: 620, seed: 42 }, () =>
  P('M-20 900V640Q300 560 600 640T1200 620T1620 680V900Z', '#e6ecf0') + P('M600 640Q900 700 1200 620V900H600Z', '#cfd9e1', op(0.6)) + L('M200 900Q400 780 700 760T1100 680T1400 640', '#c3ccd3', 14) +
  rep(6, i => { const x = 560 + i * 90, y = 776 - i * 16; return person(x, y, 1.1 - i * 0.08, '#3a3a44') + R(x - 10, y - 30, 12, 16, '#6b4a34'); }) + pine(160, 760, 0.9, '#3a5442') + pine(1450, 720, 0.8, '#3a5442'));

def('oasis', '砂漠のオアシス', { ground: 'desert', far: 'dunes', hz: 640, seed: 43 }, () =>
  E(800, 760, 360, 70, '#6fa2b0') + E(800, 750, 300, 46, '#8cbac6') + rep(4, i => flatHouse(200 + i * 300, 660, 140, 100 + 20 * rnd(i), '#d8b88a')) +
  palm(440, 760, 1.2) + palm(560, 740, 0.9) + palm(1080, 760, 1.3) + palm(1180, 730, 0.9) + palm(900, 700, 0.8) + camel(240, 840, 0.9) + camel(1320, 850, 1, '#5a4636', true) + people([[700, 840]], 1.3));

def('reed-boat', '大河と葦舟', { time: 'morning', ground: 'water', hz: 600, seed: 44 }, () =>
  P('M0 600V560Q400 520 800 550T1600 540V600Z', '#d8c08c') + palm(200, 570, 0.7) + palm(260, 576, 0.55) + palm(1300, 566, 0.7) + palm(1400, 574, 0.6) +
  reeds(120, 760, 1.4) + reeds(240, 780, 1.1) + reeds(1460, 770, 1.3) + reeds(1360, 790, 1) +
  P('M520 700Q800 760 1080 700Q1120 660 1110 630Q1090 680 1040 690Q800 730 560 690Q510 680 490 630Q480 660 520 700Z', '#c9a95c') + rep(8, i => L(`M${600 + i * 60} 696V${716 + 6 * Math.sin(i)}`, '#8a6a34', 4)) +
  person(820, 696, 1.6) + L('M840 600L900 800', '#5a4636', 5) + P('M520 760Q800 790 1080 760', '#3f6c82', op(0.3)));

def('jomon-village', '縄文の集落（竪穴住居）', { far: 'forest', hz: 660, seed: 45 }, () => {
  const hut = (x, y, s) => G(x, y, s, P('M-100 0L0 -150L100 0Q0 14 -100 0Z', '#9a7f58') + rep(6, i => L(`M${-80 + i * 32} -4L${-12 + i * 5} -120`, '#7d6646', 2)) + P('M-22 0L-14 -46H14L22 0Z', '#3d3024'));
  return hut(360, 760, 1.2) + hut(640, 720, 0.9) + hut(1180, 770, 1.3) + hut(900, 700, 0.7) +
    rep(3, i => R(1360 + i * 70, 380, 18, 340, '#6e5236')) + R(1340, 440, 180, 12, '#6e5236') + R(1340, 560, 180, 12, '#6e5236') + R(1340, 380, 180, 14, '#6e5236') +
    tree(120, 740, 1.3, '#56723f') + tree(820, 690, 0.9, '#56723f') + smoke(640, 600, 5, 16, -30, '#e8e4dc') + people([[500, 780], [800, 780]], 1.3);
});

def('edo-town', '江戸の町並み', { ground: 'dirt', hz: 640, seed: 46 }, () =>
  P('M900 640L1200 330L1500 640Z', '#a3b3c0') + P('M1200 330L1150 382L1180 376L1200 392L1222 376L1250 384Z', '#f2f4f6') +
  rep(7, i => { const x = 20 + i * 180, h = 150 - i * 6; return R(x, 640 - h, 170, h, '#8a6a4e') + rep(4, j => R(x + 14 + j * 38, 640 - h + 40, 28, 54, '#c9b48e')) + P(`M${x - 14} ${640 - h + 6}L${x + 20} ${640 - h - 34}H${x + 150}L${x + 184} ${640 - h + 6}Z`, '#4b4f55') + R(x + 50, 640 - 40, 70, 30, '#3d4a6a'); }) +
  R(0, 720, 1600, 120, '#7ea0ae') + P('M500 730Q800 600 1100 730H1060Q800 640 540 730Z', '#8a6a4e') + rep(9, i => R(540 + i * 64, 680 - 40 * Math.sin((i / 8) * Math.PI), 6, 50, '#6e5236')) +
  R(1420, 360, 12, 280, '#6e5236') + R(1480, 360, 12, 280, '#6e5236') + rep(8, i => R(1420, 400 + i * 30, 72, 4, '#6e5236')) + P('M1406 364L1456 324L1506 364Z', '#4b4f55') + people([[300, 870], [340, 880], [1200, 870]], 1.3));

def('western-town', 'れんがの洋館街とガス灯', { time: 'evening', ground: 'city', hz: 720, seed: 47 }, () => {
  let s = '', g = '';
  for (let i = 0; i < 5; i++) {
    const x = i * 330, h = 300 + 60 * rnd(i);
    s += R(x, 720 - h, 320, h, i % 2 ? '#9b5a45' : '#a8664c') + R(x - 6, 720 - h - 16, 332, 18, '#d8ccb4') + rep(3, j => rep(4, k => P(`M${x + 30 + k * 72} ${720 - h + 60 + j * 80 + 50}V${720 - h + 60 + j * 80 + 14}Q${x + 30 + k * 72 + 16} ${720 - h + 60 + j * 80} ${x + 30 + k * 72 + 32} ${720 - h + 60 + j * 80 + 14}V${720 - h + 60 + j * 80 + 50}Z`, '#e6c98a')));
  }
  for (let i = 0; i < 4; i++) { const x = 200 + i * 400; s += pole(x, 590, 820, '#2f2c2c', 8) + R(x - 14, 570, 28, 24, '#2f2c2c'); g += C(x, 582, 34, '#ffd98a', op(0.3)) + C(x, 582, 10, '#fff0c0'); }
  s += horse(1000, 840, 0.8, '#3a2f28') + R(820, 760, 150, 70, '#3a2f28') + C(860, 836, 22, '#3a2f28') + C(940, 836, 22, '#3a2f28') + people([[500, 860], [540, 866]], 1.4, '#2f2c2c');
  return [s, g];
});

def('port-modern', '近代の港とクレーン', { ground: 'water', hz: 600, far: 'city', seed: 48 }, () =>
  R(0, 560, 1600, 50, '#8a8478') + rep(6, j => rep(10, i => R(60 + i * 64, 560 - (j + 1) * 30 * (i % 3 ? 1 : 0.6), 60, 28, ['#b5463a', '#3f6f8c', '#7d8f4a', '#c49a3a'][(i + j) % 4]))) +
  rep(2, k => { const x = 900 + k * 320; return L(`M${x} 600L${x + 40} 260M${x + 120} 600L${x + 80} 260M${x + 20} 430H${x + 100}`, '#c4573a', 12) + R(x - 120, 250, 340, 22, '#c4573a') + L(`M${x + 60} 272V420`, '#333', 3); }) +
  P('M640 700L620 640H1400L1380 700Q1360 730 1300 730H700Q650 726 640 700Z', '#2f3a46') + rep(8, i => R(700 + i * 74, 600, 70, 40, ['#b5463a', '#3f6f8c', '#7d8f4a', '#c49a3a'][i % 4])) + R(1300, 560, 60, 80, '#e9e4d8'));

def('palace-baroque', '宮殿と庭園', { far: 'forest', hz: 600, seed: 49 }, () =>
  R(160, 380, 1280, 220, '#e9dfc8') + P('M150 384L200 330H1400L1450 384Z', '#6a6e78') + rep(2, j => rep(22, i => R(190 + i * 56, 420 + j * 90, 22, 56, '#8a99a8'))) +
  R(660, 320, 280, 280, '#efe6d1') + P('M640 326L800 250L960 326Z', '#e4d9c0') + P('M720 260Q800 180 880 260Z', '#6a6e78') + rep(6, i => R(680 + i * 46, 400, 18, 200, '#f6efde')) +
  R(0, 640, 1600, 260, '#9db277') + rep(4, i => P(`M${100 + i * 380} 680H${380 + i * 380}L${420 + i * 380} 880H${60 + i * 380}Z`, '#6f8f55')) + L('M800 640V900M0 760H1600', '#e8dcc0', 30) +
  C(800, 760, 70, '#8cbac6') + C(800, 760, 70, 'none', ' stroke="#e0d4bb" stroke-width="10"') + rep(6, i => cypress(130 + i * 270, 640, 0.4, '#4b6a3e')) + people([[700, 800], [900, 810]], 1.3));

def('hall-meeting', '会議の広間', { sky: false }, u =>
  R(0, 0, 1600, 900, '#d9cdb4') + rep(4, i => R(140 + i * 380, 120, 180, 420, '#bcd2dc') + R(140 + i * 380, 120, 180, 420, 'none', ' stroke="#a08a62" stroke-width="14"') + P(`M${140 + i * 380} 120Q${230 + i * 380} 40 ${320 + i * 380} 120Z`, '#a08a62')) +
  R(0, 600, 1600, 300, '#7a4a3a') + R(0, 600, 1600, 12, '#5a3428') +
  L('M800 0V110', '#a08a62', 4) + rep(7, i => C(740 + i * 20, 140 + 10 * Math.sin(i), 8, '#f3d58a')) + P('M720 130Q800 170 880 130L860 150Q800 180 740 150Z', '#a08a62') +
  P('M260 720H1340L1440 820H160Z', '#5e3a2a') + R(160, 820, 1280, 20, '#4a2c20') + rep(9, i => R(300 + i * 120, 660, 40, 60, '#4a2c20') + R(300 + i * 120, 700, 40, 20, '#6a3e2e')) + rep(9, i => R(300 + i * 120, 744, 80, 30, '#efe6d2', op(0.6))));

def('windmill', '風車', { far: 'hills', ground: 'field', hz: 640, seed: 50 }, () =>
  rep(6, i => P(`M${-200 + i * 340} 900L${400 + i * 160} 640H${480 + i * 160}L${140 + i * 340} 900Z`, i % 2 ? '#c4b36a' : '#a8bf6e')) + R(0, 700, 1600, 16, '#7fa6b6') +
  P('M700 700L730 360H870L900 700Z', '#8a6a4e') + P('M716 364Q800 290 884 364Z', '#4e4a48') + R(780, 560, 40, 70, '#4a3a2c') + R(760, 440, 24, 30, '#e8dcc0') +
  G(800, 350, 1, rep(4, i => `<g transform="rotate(${20 + i * 90})">${R(-10, -330, 20, 300, '#e8dcc0', op(0.9))}${rep(8, j => L(`M-36 ${-60 - j * 34}H36`, '#8a6a4e', 3))}${L('M-36 -320V-50M36 -320V-50', '#8a6a4e', 3)}</g>`) + C(0, 0, 16, '#4e4a48')) +
  house(180, 720, 120, 70, '#c9a07a', '#8a4b3a', 40) + house(1280, 720, 140, 80, '#d4b08a', '#8a4b3a', 44) + tree(1500, 720, 0.9));

/* ---------- 公開する関数 ---------- */
export const SCENES = Object.fromEntries(Object.entries(S).map(([id, s]) => [id, s.name]));

export function sceneSvg(id, opts = {}) {
  const s = S[id];
  if (!s) return null;
  const o = { ...s.o };
  if (opts.time && SKY[opts.time]) o.time = opts.time;
  if (opts.ground && GR[opts.ground]) o.ground = opts.ground;
  return frame(o, s.draw);
}
