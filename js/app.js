// クイズ！世界史ニュース速報
// ビルド不要。データは data/ 以下のJSON。記録は端末内（localStorage）に保存する。

import { studioSvg } from './studio.js';
import { makeCaster, castOf } from './caster.js?v=0.10.10';

const APP_VERSION = '0.10.10';
const STORE_KEY = 'snq-v1';
const $app = document.getElementById('app');
const $clock = document.getElementById('bandClock');
const $back = document.getElementById('bandBack');
const $telop = document.getElementById('telopLayer');
// 放送の再生中は、端末の画面が自動で暗くならないようにする（対応していない端末では何もしない）
const wake = {
  want: false, lock: null, busy: false,
  async set(on) {
    this.want = on;
    if (this.busy) return;
    this.busy = true;
    try {
      if (this.want && !this.lock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
        const l = await navigator.wakeLock.request('screen');
        l.addEventListener('release', () => { if (this.lock === l) this.lock = null; });
        this.lock = l;
      }
      if (!this.want && this.lock) { const l = this.lock; this.lock = null; await l.release(); }
    } catch { this.lock = null; }
    this.busy = false;
  }
};
// 画面に戻ってきたとき、再生中なら取り直す（裏に回ると端末が自動で解除するため）
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && wake.want) wake.set(true); });


/* ---------- 記録 ---------- */
const store = {
  data: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch { this.data = {}; }
    this.data.settings ??= { sound: true, reduceMotion: false };
    this.data.stages ??= {};
    this.data.learned ??= {};
    this.data.rush ??= { best: 0, plays: 0 };
    this.data.souvenirs ??= {}; // 0.7.1〜 記念品（回の番号 → { tier, item, score, total, era, date }）
    return this.data;
  },
  save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); return true; } catch { return false; }
  },
  reset() { localStorage.removeItem(STORE_KEY); this.load(); }
};
store.load();
applyMotionSetting();

function applyMotionSetting() {
  document.documentElement.classList.toggle('reduce-motion', !!store.data.settings.reduceMotion);
}
function motionReduced() {
  return store.data.settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/* ---------- 効果音（コードで生成） ---------- */
const sound = {
  ctx: null,
  ensure() {
    if (!store.data.settings.sound) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) this.ctx = new AC();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(freq, start, dur, { type = 'sine', gain = 0.18, attack = 0.01, dest = null, at = null } = {}) {
    const c = this.ctx; if (!c) return;
    const t0 = (at ?? c.currentTime) + start;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(dest || c.destination);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  // 柔らかいベル風の音（基音＋倍音）
  bell(freq, start, dur, gain = 0.16) {
    this.tone(freq, start, dur, { gain });
    this.tone(freq * 2.01, start, dur * 0.6, { gain: gain * 0.35 });
  },
  bulletin() {
    if (!this.ensure()) return;
    // 3音の上行＋余韻。既存の放送で使われる音型は避け、間隔の広い素朴な音型にしている
    this.bell(659.25, 0.00, 0.9);
    this.bell(987.77, 0.22, 0.9);
    this.bell(1318.5, 0.44, 1.4, 0.13);
  },
  correct() {
    if (!this.ensure()) return;
    this.bell(784, 0, 0.35, 0.14); this.bell(1046.5, 0.11, 0.55, 0.14);
  },
  wrong() {
    if (!this.ensure()) return;
    this.tone(196, 0, 0.32, { type: 'triangle', gain: 0.16 });
    this.tone(174.6, 0.14, 0.4, { type: 'triangle', gain: 0.14 });
  },
  // 番組のジングル（短い音型。実在の放送局の音に似せないよう、素朴な分散和音だけで作る）。鳴らした長さ（秒）を返す
  jingle(kind) {
    if (!this.ensure()) return 0;
    const F = { G4: 392, A4: 440, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, D6: 1174.66, E6: 1318.51 };
    const S = {
      opening: { n: [['G4', 0, .45], ['C5', .13, .45], ['E5', .26, .45], ['G5', .39, .5], ['C6', .56, 1.1], ['E5', .56, 1.1], ['G5', .56, 1.1]], len: 1.2 },
      corner: { n: [['E6', 0, .22], ['A5', .1, .45]], len: .45 },
      cornerShort: { n: [['A5', 0, .2]], len: .22 },
      cmIn: { n: [['C6', 0, .16], ['D6', .09, .16], ['G5', .18, .16], ['E6', .3, .45]], len: .6, tri: true },
      cmOut: { n: [['E6', 0, .16], ['G5', .09, .16], ['D6', .18, .16], ['C6', .3, .45]], len: .55, tri: true },
      ending: { n: [['C6', 0, .45], ['G5', .2, .45], ['E5', .4, .45], ['C5', .62, 1.3], ['E5', .62, 1.3], ['G4', .62, 1.3]], len: 1.3 },
    }[kind];
    if (!S) return 0;
    S.n.forEach(([k, t, d]) => S.tri ? this.tone(F[k], t, d, { type: 'triangle', gain: 0.11 }) : this.bell(F[k], t, d, 0.09));
    return S.len;
  },
  tap() {
    if (!this.ensure()) return;
    this.tone(1200, 0, 0.05, { gain: 0.05 });
  },
  /* ---- オープニングの曲 ----
     明るいニュース番組風の、独自のメロディ（約20秒・テンポ120・ハ長調）。
     和音は C–Am–F–G–C–Em–F–G のよくある進行で、旋律は既存の曲をもとにしていない。
     オープニングの区切りの間だけ、ナレーションの下で小さく繰り返し、終わったらフェードアウトする。 */
  bgm: null,
  noiseBuf() {
    const c = this.ctx;
    if (this._noise && this._noise.sampleRate === c.sampleRate) return this._noise;
    const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.3), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return (this._noise = b);
  },
  hit(t, out, { dur = 0.05, gain = 0.05, hp = 6000 } = {}) {
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf(); f.type = 'highpass'; f.frequency.value = hp;
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(out); src.start(t); src.stop(t + dur + 0.02);
  },
  kick(t, out, gain = 0.16) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(out); o.start(t); o.stop(t + 0.25);
  },
  bgmScore(t0, out) {
    const B = 0.5, BAR = 4 * B;
    const hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const note = (m, at, len, o) => this.tone(hz(m), 0, len, { at, dest: out, ...o });
    // 和音（各小節）：根音、和音の3音
    const CH = [[48, [60, 64, 67]], [48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]],
      [48, [60, 64, 67]], [40, [55, 59, 64]], [41, [57, 60, 65]], [43, [55, 59, 62]], [48, [60, 64, 67]]];
    // 旋律（小節, 拍, 音, 長さ[拍]）。2〜9小節目
    const MEL = [
      [1, 0, 76, 1], [1, 1, 79, .5], [1, 1.5, 84, 1], [1, 2.5, 83, .5], [1, 3, 79, 1],
      [2, 0, 81, 1.5], [2, 1.5, 76, .5], [2, 2, 81, .5], [2, 2.5, 84, .5], [2, 3, 83, 1],
      [3, 0, 81, 1], [3, 1, 77, .5], [3, 1.5, 81, .5], [3, 2, 84, 1], [3, 3, 86, .5], [3, 3.5, 84, .5],
      [4, 0, 83, 1.5], [4, 1.5, 79, .5], [4, 2, 74, 1], [4, 3, 79, 1],
      [5, 0, 76, .5], [5, .5, 79, .5], [5, 1, 84, 1], [5, 2, 88, 1], [5, 3, 86, 1],
      [6, 0, 83, 1.5], [6, 1.5, 79, .5], [6, 2, 76, 1], [6, 3, 79, 1],
      [7, 0, 81, .5], [7, .5, 84, .5], [7, 1, 86, 1], [7, 2, 84, .5], [7, 2.5, 81, .5], [7, 3, 77, 1],
      [8, 0, 79, 1], [8, 1, 81, .5], [8, 1.5, 83, .5], [8, 2, 86, 1], [8, 3, 83, 1],
      [9, 0, 84, 2.5]];
    CH.forEach(([root, tri], bar) => {
      const tb = t0 + bar * BAR;
      // ベース：8分音符で根音とオクターブ
      for (let k = 0; k < 8; k++) note(root + (k % 2 ? 12 : 0), tb + k * B / 2, B * 0.42, { type: 'triangle', gain: 0.07 });
      // 和音：やわらかく伸ばす（前奏の小節は鳴らさない）
      if (bar > 0) tri.forEach(m => note(m, tb, BAR * 0.95, { gain: 0.022, attack: 0.08 }));
      // リズム：1・3拍目に低い打音、裏拍に軽い音、2・4拍目に少し強い音
      for (let k = 0; k < 4; k++) {
        if (k % 2 === 0) this.kick(tb + k * B, out);
        else this.hit(tb + k * B, out, { dur: 0.12, gain: 0.05, hp: 1800 });
        this.hit(tb + k * B + B / 2, out, { dur: 0.04, gain: 0.035 });
      }
    });
    MEL.forEach(([bar, beat, m, len]) => {
      const at = t0 + bar * BAR + beat * B;
      note(m, at, len * B * 0.95, { type: 'triangle', gain: 0.085, attack: 0.015 });
      note(m + 12, at, len * B * 0.6, { gain: 0.02 });
    });
    return CH.length * BAR;
  },
  // 鳴らし始める。前奏の長さ（秒）を返す（ナレーションはそのあとに始める）
  bgmStart() {
    const c = this.ensure(); if (!c) return 0;
    this.bgmStop(0);
    const out = c.createGain(), now = c.currentTime;
    out.gain.setValueAtTime(0.0001, now); out.gain.exponentialRampToValueAtTime(0.6, now + 0.3);
    out.connect(c.destination);
    const st = { out, timer: 0, t: now + 0.08 };
    this.bgm = st;
    const sched = () => {
      if (this.bgm !== st) return;
      st.t += this.bgmScore(st.t, st.out);
      st.timer = setTimeout(sched, Math.max(0, (st.t - c.currentTime - 1.5) * 1000));
    };
    sched();
    return 2.0;
  },
  // フェードアウトして止める
  bgmStop(fade = 1.5) {
    const st = this.bgm; if (!st) return;
    this.bgm = null; clearTimeout(st.timer);
    const c = this.ctx, now = c.currentTime, g = st.out.gain;
    g.cancelScheduledValues(now); g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.exponentialRampToValueAtTime(0.0001, now + Math.max(0.03, fade));
    setTimeout(() => { try { st.out.disconnect(); } catch { /* 止め済み */ } }, (Math.max(0.03, fade) + 0.3) * 1000);
  }
};

/* ---------- データ ---------- */
const DB = { sources: null, regions: null, events: null, links: null, index: null, stages: {}, land: null };
async function getJSON(path) {
  const r = await fetch(`${path}?v=${APP_VERSION}`, { cache: 'no-cache' });
  if (!r.ok) throw new Error(`${path} を読み込めませんでした（${r.status}）`);
  return r.json();
}
async function loadBase() {
  if (DB.index) return;
  const [sources, regions, events, links, index] = await Promise.all([
    getJSON('data/sources.json'), getJSON('data/regions.json'), getJSON('data/events.json'),
    getJSON('data/links.json'), getJSON('data/stages/index.json')
  ]);
  Object.assign(DB, { sources, regions, events: events.items, links: links.items, index });
}
async function loadStage(id) {
  if (!DB.stages[id]) DB.stages[id] = await getJSON(`data/stages/${id}.json`);
  return DB.stages[id];
}
const readyStages = () => DB.index.stages.filter(s => s.ready);
async function loadAllStages() { await Promise.all(readyStages().map(s => loadStage(s.id))); }
// 幅が100年を超えるステージでは「同じころ」ではなく「同じ時代に」と言う
function kindText(st, kind) {
  const wide = st.range && (st.range[1] - st.range[0]) > 100;
  return wide ? kind.replace('同じころ', '同じ時代に') : kind;
}
async function loadLand() { if (!DB.land) DB.land = (await getJSON('data/land.json')).d; return DB.land; }

const region = id => DB.regions.items[id] || { name: id, color: '#666' };
const ev = id => DB.events[id];
const lk = id => DB.links[id];

/* ---------- 小道具 ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEYS = ['ア', 'イ', 'ウ', 'エ'];
const MAPKEYS = ['A', 'B', 'C', 'D'];
function shuffle(a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function yearText(y) { return y < 0 ? `前${-y}年` : `${y}年`; }
function century(y) { return y < 0 ? -Math.ceil(-y / 100) : Math.ceil(y / 100); }
function centuryText(c) { return c < 0 ? `前${-c}世紀` : `${c}世紀`; }
function setClock(main, sub = '') { $clock.innerHTML = main ? `<b>${esc(main)}</b>${esc(sub)}` : ''; }
function setBack(handler) {
  $back.hidden = !handler;
  $back.onclick = handler || null;
}
function render(html) {
  $app.innerHTML = html;
  window.scrollTo(0, 0);
  $app.focus({ preventScroll: true });
}
function setTicker(text) {
  document.querySelector('.ticker')?.remove();
  document.body.classList.toggle('has-ticker', !!text);
  if (!text) return;
  const t = document.createElement('div');
  t.className = 'ticker'; t.setAttribute('aria-hidden', 'true');
  t.innerHTML = `<span>${esc(text)}</span>`;
  document.body.appendChild(t);
}

// 問題の確認状況：根拠の出来事・つながりから決める
function questionStatus(q) {
  if (q.status) return q.status;
  const evs = (q.events || []).map(ev).filter(Boolean);
  const lks = (q.links || []).map(lk).filter(Boolean);
  if (evs.some(e => e.status !== '確認済み') || lks.some(l => l.certainty === '確認中')) return '確認中';
  if (lks.some(l => l.certainty === '説')) return '諸説あり';
  return '確認済み';
}
function statusBadge(st) {
  if (st === '確認中') return '<span class="badge badge-wait">確認中</span>';
  if (st === '諸説あり') return '<span class="badge badge-theory">諸説あり</span>';
  return '';
}

function sourceItems(ids) {
  return ids.map(id => {
    const s = DB.sources.items[id]; if (!s) return '';
    const works = s.works ? `（${s.works.join('、')}）` : '';
    return `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.site)}「${esc(s.title)}」</a>${esc(works)}</li>`;
  }).join('');
}
function evidenceBlock(q) {
  const evs = (q.events || []).map(id => [id, ev(id)]).filter(x => x[1]);
  const lks = (q.links || []).map(id => lk(id)).filter(Boolean);
  const evHtml = evs.map(([, e]) => `
    <div class="src-ev">
      <div><span class="yr">${esc(e.yearLabel || yearText(e.year))}</span>${esc(e.headline)} ${e.status !== '確認済み' ? statusBadge('確認中') : ''}</div>
      ${e.note ? `<div class="note">${esc(e.note)}</div>` : ''}
      <ul class="src-list">${sourceItems(e.sources)}</ul>
    </div>`).join('');
  const lkHtml = lks.map(l => `
    <div class="src-ev">
      <div><span class="yr">${esc(l.kind)}</span>${esc(ev(l.from)?.headline)} → ${esc(ev(l.to)?.headline)} ${l.certainty === '説' ? statusBadge('諸説あり') : l.certainty === '確認中' ? statusBadge('確認中') : ''}</div>
      <div class="small">${esc(l.text)}</div>
      <ul class="src-list">${sourceItems(l.sources)}</ul>
    </div>`).join('');
  return `<details class="src"><summary>根拠と出典</summary>${evHtml}${lkHtml}</details>`;
}

/* ---------- 地図 ---------- */
function viewBox(view) {
  const [lo1, la1, lo2, la2] = view;
  return [lo1 + 180, 90 - la2, lo2 - lo1, la2 - la1];
}
const px = (lat, lon) => [lon + 180, 90 - lat];
function graticule(vb) {
  let s = '';
  for (let lon = -180; lon <= 180; lon += 30) s += `M${lon + 180} 0V180`;
  for (let lat = -60; lat <= 60; lat += 30) s += `M0 ${90 - lat}H360`;
  return `<path class="grat" d="${s}" stroke-width="${vb[2] / 900}"/>`;
}
function mapSVG({ view, markers = [], events = [], arcs = [], label }) {
  const vb = viewBox(view); const w = vb[2];
  const r = events.length ? Math.max(w / 80, 1.1) : w / 55, hit = w / 18, fs = events.length ? r * 1.7 : w / 34;
  const marks = markers.map((m, i) => {
    const [x, y] = px(m.lat, m.lon);
    return `<g class="mk" data-i="${i}" role="button" tabindex="0" aria-label="${esc(m.aria || MAPKEYS[i])}">
      <circle class="hit" cx="${x}" cy="${y}" r="${hit}"/>
      <circle class="dot" cx="${x}" cy="${y}" r="${r * 1.35}" stroke-width="${r / 4}"/>
      <text x="${x}" y="${y}" font-size="${fs}">${esc(m.key)}</text>
      ${m.label ? `<text class="lbl" x="${x}" y="${y - r * 2.6}" font-size="${fs * 0.95}" stroke-width="${fs / 5}" style="fill:var(--c-text)">${esc(m.label)}</text>` : ''}
    </g>`;
  }).join('');
  const arcHtml = arcs.map(a => {
    const [x1, y1] = px(a.from.lat, a.from.lon), [x2, y2] = px(a.to.lat, a.to.lon);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * 0.25;
    return `<path class="arc ${a.cls || ''}" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" stroke-width="${w / 220}" marker-end="url(#ah)"/>`;
  }).join('');
  // 近い地点の番号が重ならないよう、印を少しずつ押し離し、元の地点へ細い線を引く
  const er = r * 1.15;
  const pos = events.map(e => { const [x, y] = px(e.lat, e.lon); return { x0: x, y0: y, x, y }; });
  for (let it = 0; it < 60; it++) {
    for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
      const a = pos[i], b = pos[j];
      let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      const min = er * 2.3;
      if (d < min) {
        if (d < 1e-6) { dx = 1; dy = 0.3; d = Math.hypot(dx, dy); }
        const push = (min - d) / 2;
        a.x -= dx / d * push; a.y -= dy / d * push; b.x += dx / d * push; b.y += dy / d * push;
      }
    }
  }
  const evHtml = events.map((e, i) => {
    const p = pos[i];
    const lead = Math.hypot(p.x - p.x0, p.y - p.y0) > er * 0.6
      ? `<line x1="${p.x0}" y1="${p.y0}" x2="${p.x}" y2="${p.y}" stroke="#1e4a38" stroke-width="${w / 700}"/><circle cx="${p.x0}" cy="${p.y0}" r="${er / 3}" fill="#1e4a38"/>` : '';
    return `${lead}<circle class="ev" cx="${p.x}" cy="${p.y}" r="${er}" stroke-width="${r / 4}"/><text class="evn" x="${p.x}" y="${p.y}" font-size="${fs * 0.78}">${i + 1}</text>`;
  }).join('');
  return `<svg viewBox="${vb.join(' ')}" role="img" aria-label="${esc(label || '地図')}" preserveAspectRatio="xMidYMid meet">
    <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#b3261e"/></marker></defs>
    <rect x="0" y="0" width="360" height="180" fill="#d5e5da"/>
    ${graticule(vb)}
    <path class="land" d="${DB.land}" stroke-width="${w / 700}"/>
    ${arcHtml}${evHtml}${marks}
  </svg>`;
}

/* ---------- 画面：ホーム ---------- */
/* ---------- 画面：ステージ一覧 ---------- */
async function viewStages() {
  setBack(() => go('#/quiz')); setClock('ステージ'); setTicker('');
  await loadBase();
  const byEra = DB.index.eras.map(era => {
    const list = DB.index.stages.filter(s => s.era === era);
    const items = list.map(s => {
      if (!s.ready) return `<li><div class="stage-item soon"><span class="slice">${esc(s.slice)}</span><span>準備中</span><span></span></div></li>`;
      const rec = store.data.stages[s.id];
      const sc = rec ? `最高 ${rec.best}/9` : '未挑戦';
      return `<li><a class="stage-item" href="#/stage/${s.id}"><span class="slice">${esc(s.slice)}</span><span>${esc(s.title)}</span><span class="score">${sc}</span></a></li>`;
    }).join('');
    const nReady = list.filter(s => s.ready).length;
    return `<section class="era"><h2>${esc(era)}<span>${list.length}ステージ${nReady ? `（公開 ${nReady}）` : ''}</span></h2><ul class="stage-list">${items}</ul></section>`;
  }).join('');
  render(`<div><h1>ステージを選ぶ</h1><p class="muted small" style="margin-top:4px">${readyStages().length === DB.index.stages.length ? `全${DB.index.stages.length}ステージを公開しています。` : `全${DB.index.stages.length}ステージのうち、${readyStages().length}ステージを公開しています。`}</p>${byEra}</div>`);
}

/* ---------- 画面：ステージ開始 ---------- */
async function viewStageIntro(id) {
  await loadBase();
  const [st] = await Promise.all([loadStage(id), loadLand()]);
  setBack(() => go('#/stages')); setClock(st.slice, ' の世界'); setTicker('');
  const chips = st.lanes.map(r => `<li class="chip" style="--rc:${region(r).color}"><i></i>${esc(region(r).name)}</li>`).join('');
  render(`
    <div class="stack">
      <div class="kicker">${esc(st.era)}</div>
      <div class="intro-slice">${esc(st.slice)}</div>
      <h1>${esc(st.title)}</h1>
      <p>${esc(st.lead)}</p>
      <div><div class="kicker" style="margin-bottom:6px">登場する地域</div><ul class="chips">${chips}</ul></div>
      <div>
        <div class="kicker">番組の流れ</div>
        <ol class="steps">
          <li>${esc(region(st.main.region).name)}の流れを追う主問題（5問）</li>
          <li>途中で2回、別の地域からニュース速報（各1問）</li>
          <li>主問題と速報のつながりを問う問題（2問）</li>
          <li>年表と地図で、同時に起きたことと、その後を確かめる</li>
        </ol>
      </div>
      <div class="sticky-foot stack-s"><button class="btn btn-primary" id="start" type="button">放送開始</button>
        ${store.data.stages[st.id] ? `<a class="btn btn-quiet" href="#/review/${st.id}">年表と地図だけを見る</a>` : ''}</div>
    </div>`);
  document.getElementById('start').onclick = () => { sound.ensure(); sound.tap(); playStage(st); };
}

/* ---------- 出題の流れ ---------- */
function buildFlow(st) {
  const flow = [];
  const mq = st.main.questions;
  mq.forEach((q, i) => {
    flow.push({ kind: 'q', sec: 'main', label: `主問題 ${i + 1}/5`, q, region: st.main.region, era: st.slice });
    const b = st.bulletins.find(b => b.after === i + 1);
    if (b) { flow.push({ kind: 'bulletin', b }); flow.push({ kind: 'q', sec: 'bulletin', label: '速報問題', q: b.question, region: b.region, era: st.slice }); }
  });
  const places = st.events.map(id => ev(id)?.place).filter(Boolean);
  const all = places.length ? autoView(places, 2) : WORLD;
  st.connections.forEach((q, i) => flow.push({ kind: 'q', sec: 'link', label: `つながり問題 ${i + 1}/2`, q, view: all, era: st.slice, tag: '世界' }));
  return flow;
}

function progressBar(flow, pos) {
  return `<div class="progress" aria-hidden="true">${flow.map((f, i) =>
    `<span class="${f.kind === 'bulletin' ? 'bul ' : ''}${i < pos ? 'done' : i === pos ? 'now' : ''}"></span>`).join('')}</div>`;
}

function playStage(st) {
  const flow = buildFlow(st);
  const state = { pos: 0, score: 0, total: flow.filter(f => f.kind === 'q').length, results: [] };
  setTicker(`${st.slice}の世界　${st.lanes.map(r => region(r).name).join('／')}　${st.lead}`);
  const quit = () => {
    const bar = document.getElementById('quitBar');
    if (bar) { bar.remove(); return; }
    $app.insertAdjacentHTML('afterbegin', `<div class="confirm-bar stack-s" id="quitBar" role="alertdialog" aria-label="中断の確認">
      <p>このステージを中断して一覧に戻りますか。途中の結果は保存されません。</p>
      <div class="btn-row"><button class="btn btn-quiet" type="button" id="qNo">続ける</button><button class="btn btn-primary" type="button" id="qYes">中断する</button></div></div>`);
    document.getElementById('qNo').onclick = () => document.getElementById('quitBar').remove();
    document.getElementById('qYes').onclick = () => go('#/stages');
    document.getElementById('qNo').focus();
  };
  setBack(quit);
  const next = () => {
    state.pos++;
    if (state.pos >= flow.length) return finishStage(st, state);
    step();
  };
  const step = () => {
    const f = flow[state.pos];
    if (f.kind === 'bulletin') {
      setClock(st.slice, ' 速報');
      showBulletin({ ...f.b, kind: kindText(st, f.b.kind) }, progressBar(flow, state.pos), next, st.slice);
    } else {
      setClock(st.slice, ` ${f.label}`);
      showQuestion(f, progressBar(flow, state.pos), (ok) => {
        if (ok) state.score++;
        state.results.push({ id: f.q.id, ok });
      }, next);
    }
  };
  step();
}

/* ---------- テレビ画面 ---------- */
const WORLD = [-180, -58, 180, 80];
let GRAT = '';
for (let lon = -180; lon <= 180; lon += 15) GRAT += `M${lon + 180} 0V180`;
for (let lat = -75; lat <= 75; lat += 15) GRAT += `M0 ${90 - lat}H360`;
// 経緯の範囲を16:9に広げる（画面の形に合わせ、地図が切れないようにする）
function fit169(v, padTop = 0, padBottom = 0) {
  let [lo1, la1, lo2, la2] = v;
  const h0 = la2 - la1; la2 += h0 * padTop; la1 -= h0 * padBottom;
  const w = lo2 - lo1, h = la2 - la1, R = 16 / 9;
  if (w / h > R) { const a = (w / R - h) / 2; la1 -= a; la2 += a; } else { const a = (h * R - w) / 2; lo1 -= a; lo2 += a; }
  return [lo1, la1, lo2, la2];
}
function tvMap(view, extra = '') {
  return `<svg class="tv-map" viewBox="${viewBox(fit169(view)).join(' ')}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <rect class="sea" x="-360" y="-180" width="1080" height="540"/><path class="grat" d="${GRAT}"/><path class="land" d="${DB.land}"/>${extra}</svg>`;
}
function tvChrome(era, tag, label, news = false) {
  return `<div class="tv-bug"><span class="tv-bug-mark"></span>世界史速報</div>
    <div class="tv-era">${esc(era || '')}</div>
    <div class="tv-lower${news ? ' tv-lower-news' : ''}"><span class="tv-tag">${esc(tag)}</span><span class="tv-label">${esc(label)}</span></div>`;
}

/* ---------- 速報 ---------- */
// 世界地図を映し、速報の現場へ寄っていく
function showBulletin(b, bar, onNext, era) {
  const r = region(b.region);
  const e = ev(b.event);
  const pl = e?.place;
  const target = pl ? [pl.lon - 24, pl.lat - 13.5, pl.lon + 24, pl.lat + 13.5] : (r.view || WORLD);
  render(`${bar}
    <div class="bw" id="bw">
      <figure class="tv tv-news">
        <div class="tv-screen" id="tvs">
          ${tvMap(WORLD)}
          <div class="tv-reticle" aria-hidden="true"></div>
          <div class="tv-flash" aria-hidden="true"><span>ニュース速報</span></div>
          ${tvChrome(era, '速報', b.headline, true)}
          <button class="tv-skip" type="button" id="tvSkip">飛ばす</button>
        </div>
      </figure>
      <article class="bcard" aria-labelledby="bh">
        <div class="bcard-top"><span class="bcard-kind">${esc(b.kind)}</span><span class="bcard-region">${esc(r.name)}</span></div>
        <h2 class="bulletin-head" id="bh">${esc(b.headline)}</h2>
        <p class="bulletin-text">${esc(b.body)}</p>
        <div class="bulletin-meta"><span>${esc(e?.yearLabel || '')}</span><span>${esc(pl?.name || '')}</span></div>
      </article>
    </div>
    <div class="sticky-foot"><button class="btn btn-red" type="button" id="toQ">速報問題へ</button></div>`);
  sound.bulletin();
  const bw = document.getElementById('bw');
  const svg = bw.querySelector('.tv-map');
  const from = viewBox(fit169(WORLD)), to = viewBox(fit169(target));
  const setVB = v => svg.setAttribute('viewBox', v.map(n => n.toFixed(3)).join(' '));
  let raf = 0, timer = 0, done = false;
  const pin = () => {
    if (!pl) return '';
    const [x, y] = px(pl.lat, pl.lon), w = to[2];
    const rr = w / 70, fs = w / 24;
    return `<g class="tv-pin"><circle class="pulse" cx="${x}" cy="${y}" r="${rr * 2.4}"/>
      <circle class="dot" cx="${x}" cy="${y}" r="${rr}"/>
      <text x="${x}" y="${y - rr * 3}" font-size="${fs}" stroke-width="${fs / 4}">${esc(pl.name)}</text></g>`;
  };
  const end = () => {
    if (done) return; done = true;
    cancelAnimationFrame(raf); clearTimeout(timer);
    setVB(to);
    svg.insertAdjacentHTML('beforeend', pin());
    bw.classList.remove('ph-flash', 'ph-zoom'); bw.classList.add('ph-on');
    document.getElementById('tvSkip')?.remove();
  };
  if (motionReduced()) end();
  else {
    bw.classList.add('ph-flash');
    timer = setTimeout(() => {
      if (!svg.isConnected) return;
      bw.classList.remove('ph-flash'); bw.classList.add('ph-zoom');
      const D = 1800, t0 = performance.now();
      const fc = [from[0] + from[2] / 2, from[1] + from[3] / 2], tc = [to[0] + to[2] / 2, to[1] + to[3] / 2];
      const tick = (now) => {
        if (!svg.isConnected || done) return;
        const t = Math.min(1, (now - t0) / D);
        const k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const w = from[2] * Math.pow(to[2] / from[2], k), h = w * 9 / 16;
        const cx = fc[0] + (tc[0] - fc[0]) * k, cy = fc[1] + (tc[1] - fc[1]) * k;
        setVB([cx - w / 2, cy - h / 2, w, h]);
        if (t < 1) raf = requestAnimationFrame(tick); else end();
      };
      raf = requestAnimationFrame(tick);
    }, 1100);
  }
  document.getElementById('tvSkip').onclick = end;
  document.getElementById('tvs').addEventListener('click', end);
  document.getElementById('toQ').onclick = () => { end(); sound.tap(); onNext(); };
}

/* ---------- 出題 ---------- */
function showQuestion(f, bar, onAnswer, onNext) {
  const q = f.q;
  const st = questionStatus(q);
  const secCls = f.sec === 'bulletin' ? 'sec-bulletin' : f.sec === 'link' ? 'sec-link' : '';
  const reg = f.region ? region(f.region) : null;
  const tvView = reg?.view || f.view || WORLD;
  const tag = reg ? reg.name : (f.tag || '世界');
  // 地図問題は地点の印を画面に映す（下の帯に隠れないよう余白をとる）
  const mapView = q.type === 'map' ? fit169(q.view || autoView(q.options), 0.14, 0.3) : null;
  const screen = mapView ? `<div class="map tv-q-map" id="qmap"></div>` : tvMap(tvView);
  const head = `${bar}
    <div class="q-head"><span class="q-sec ${secCls}">${esc(f.label)}</span>
      <span class="badge badge-level">${esc(q.level || '標準')}</span>${statusBadge(st)}</div>
    <figure class="tv${mapView ? ' tv-mapq' : ' tv-drift'}">
      <div class="tv-screen">${screen}${tvChrome(f.era, tag, mapView ? '地図の中から選んでください' : f.label)}</div>
      <figcaption class="tv-caption"><p class="q-prompt" id="qp">${esc(q.prompt)}</p></figcaption>
    </figure>`;
  let answered = false;
  const finish = (ok) => {
    if (answered) return; answered = true;
    ok ? sound.correct() : sound.wrong();
    onAnswer(ok);
    const fb = document.getElementById('fb');
    fb.className = `feedback ${ok ? 'ok' : 'ng'}`;
    fb.innerHTML = `<p class="verdict">${ok ? '正解' : '不正解'}</p>
      <p style="margin-top:6px">${esc(q.explain)}</p>
      ${st === '確認中' ? '<p class="small" style="margin-top:6px;color:var(--c-warn)">この問題の根拠には、まだ複数の資料で確かめられていない内容が含まれます。</p>' : ''}
      ${st === '諸説あり' ? '<p class="small muted" style="margin-top:6px">この問題に関わる因果関係は、研究者の間で見方が分かれています。</p>' : ''}
      ${evidenceBlock(q)}
      <div style="margin-top:var(--sp-4)"><button class="btn btn-primary" type="button" id="nx">次へ</button></div>`;
    fb.hidden = false;
    const nx = document.getElementById('nx');
    nx.onclick = () => { sound.tap(); onNext(); };
    fb.scrollIntoView({ behavior: motionReduced() ? 'auto' : 'smooth', block: 'nearest' });
    nx.focus({ preventScroll: true });
  };
  const fbBox = `<section id="fb" hidden aria-live="polite"></section>`;

  if (q.type === 'choice') {
    const order = shuffle(q.choices.map((c, i) => i));
    render(`${head}<ul class="choices" role="list">${order.map((ci, k) =>
      `<li><button class="choice" type="button" data-ci="${ci}"><span class="key">${KEYS[k]}</span><span>${esc(q.choices[ci])}</span></button></li>`).join('')}</ul>${fbBox}`);
    $app.querySelectorAll('.choice').forEach(btn => btn.onclick = () => {
      const ci = +btn.dataset.ci; const ok = ci === q.answer;
      $app.querySelectorAll('.choice').forEach(b => {
        b.disabled = true;
        if (+b.dataset.ci === q.answer) b.classList.add('is-correct');
      });
      if (!ok) btn.classList.add('is-wrong');
      finish(ok);
    });
  } else if (q.type === 'map') {
    const order = shuffle(q.options.map((o, i) => i));
    const markers = order.map((oi, k) => ({ ...q.options[oi], key: MAPKEYS[k], aria: `${MAPKEYS[k]}の地点`, label: '' }));
    const view = mapView;
    render(`${head}
      <div class="map-keys">${order.map((oi, k) => `<button class="choice" type="button" data-k="${k}" data-oi="${oi}">${MAPKEYS[k]}</button>`).join('')}</div>${fbBox}`);
    document.getElementById('qmap').innerHTML = mapSVG({ view, markers, label: '選択肢の地点を示した地図' });
    const choose = (k) => {
      if (answered) return;
      const oi = order[k]; const ok = oi === q.answer;
      const ck = order.indexOf(q.answer);
      // 正解・不正解を地図に表示し、地名を出す
      const done = markers.map((m, i) => ({ ...m, label: q.options[order[i]].label }));
      document.getElementById('qmap').innerHTML = mapSVG({ view, markers: done, label: '答えを示した地図' });
      document.querySelectorAll('#qmap .mk').forEach((g, i) => {
        if (i === ck) g.classList.add('is-correct');
        else if (i === k && !ok) g.classList.add('is-wrong');
        g.removeAttribute('tabindex');
      });
      $app.querySelectorAll('.map-keys .choice').forEach((b, i) => {
        b.disabled = true;
        b.textContent = `${MAPKEYS[i]} ${q.options[order[i]].label}`;
        if (i === ck) b.classList.add('is-correct'); else if (i === k && !ok) b.classList.add('is-wrong');
      });
      finish(ok);
    };
    $app.querySelectorAll('.map-keys .choice').forEach(b => b.onclick = () => choose(+b.dataset.k));
    $app.querySelectorAll('#qmap .mk').forEach(g => {
      g.onclick = () => choose(+g.dataset.i);
      g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(+g.dataset.i); } };
    });
  } else if (q.type === 'order') {
    const correct = q.items.map((it, i) => i); // データは古い順で持つ
    const pool = shuffle(correct);
    let picked = [];
    const draw = () => {
      const slots = q.items.map((_, i) => {
        const it = picked[i] != null ? q.items[picked[i]] : null;
        return `<li class="order-slot ${it ? 'filled' : ''}"><span class="num">${i + 1}</span>${it ? `<button type="button" data-rm="${i}" aria-label="${esc(it.label)}を外す">${esc(it.label)}</button>` : '<span>ここに入る出来事を下から選ぶ</span>'}</li>`;
      }).join('');
      const rest = pool.filter(i => !picked.includes(i));
      const html = `${head}<ol class="order-slots" aria-label="選んだ順">${slots}</ol>
        <ul class="choices order-pool" role="list">${rest.map(i => `<li><button class="choice" type="button" data-pk="${i}">${esc(q.items[i].label)}</button></li>`).join('')}</ul>
        <div class="btn-row" style="margin-top:var(--sp-3)"><button class="btn btn-quiet" type="button" id="oReset" ${picked.length ? '' : 'disabled'}>やり直す</button>
        <button class="btn btn-primary" type="button" id="oCheck" ${picked.length === q.items.length ? '' : 'disabled'}>答え合わせ</button></div>${fbBox}`;
      render(html);
      $app.querySelectorAll('[data-pk]').forEach(b => b.onclick = () => { sound.tap(); picked.push(+b.dataset.pk); draw(); });
      $app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { picked.splice(+b.dataset.rm, 1); draw(); });
      document.getElementById('oReset').onclick = () => { picked = []; draw(); };
      document.getElementById('oCheck').onclick = () => {
        const ok = picked.every((v, i) => v === correct[i]);
        const slotsEl = $app.querySelectorAll('.order-slot');
        slotsEl.forEach((li, i) => {
          const it = q.items[picked[i]];
          li.classList.add(picked[i] === correct[i] ? 'ok' : 'ng');
          li.innerHTML = `<span class="num">${i + 1}</span><span>${esc(it.label)}<span class="yr">${esc(yearText(it.year))}</span></span>`;
        });
        document.getElementById('oReset').disabled = true;
        document.getElementById('oCheck').disabled = true;
        const right = q.items.map(it => `${it.label}（${yearText(it.year)}）`).join(' → ');
        finish(ok);
        if (!ok) document.querySelector('#fb .verdict').insertAdjacentHTML('afterend', `<p class="small" style="margin-top:4px">正しい順：${esc(right)}</p>`);
      };
    };
    draw();
  }
}

function autoView(points, maxRatio = 1.6) {
  const lats = points.map(p => p.lat), lons = points.map(p => p.lon);
  let [lo1, lo2, la1, la2] = [Math.min(...lons), Math.max(...lons), Math.min(...lats), Math.max(...lats)];
  const padX = Math.max(12, (lo2 - lo1) * 0.25), padY = Math.max(10, (la2 - la1) * 0.3);
  lo1 -= padX; lo2 += padX; la1 -= padY; la2 += padY;
  // 縦横比が横長になりすぎないようにする（縦画面向け）
  const w = lo2 - lo1, h = la2 - la1;
  if (w / h > maxRatio) { const add = (w / maxRatio - h) / 2; la1 -= add; la2 += add; }
  return [Math.max(-180, lo1), Math.max(-85, la1), Math.min(180, lo2), Math.min(85, la2)];
}

/* ---------- まとめ ---------- */
function finishStage(st, state) {
  const rec = store.data.stages[st.id] || { plays: 0, best: 0 };
  rec.plays++; rec.best = Math.max(rec.best, state.score); rec.last = state.score; rec.date = new Date().toISOString().slice(0, 10);
  store.data.stages[st.id] = rec;
  st.events.forEach(id => { store.data.learned[id] = true; });
  const saved = store.save();
  setBack(() => go('#/stages')); setTicker('');
  viewSummary(st, state, saved);
}

async function viewSummary(st, state, saved = true) {
  await loadLand();
  setClock(st.slice, ' まとめ');
  const scoreHtml = state ? `<div class="score-box"><b>${state.score}</b><span>/ ${state.total} 問正解</span></div>` : '';
  const evs = st.events.map(id => ({ id, ...ev(id) }));
  const links = st.links.map(id => ({ id, ...lk(id) }));
  render(`
    <div class="stack">
      ${scoreHtml}
      ${saved ? '' : '<p class="confirm-bar small">記録を端末に保存できませんでした。プライベートブラウズでは保存されないことがあります。</p>'}
      <div><div class="kicker">${esc(st.slice)}　まとめ</div><h1>${esc(st.title)}</h1></div>
      <p>${esc(st.summary.together)}</p>
      <div class="tabs" role="tablist">
        <button role="tab" type="button" id="tabTl" aria-selected="true" aria-controls="panel">年表</button>
        <button role="tab" type="button" id="tabMap" aria-selected="false" aria-controls="panel">地図</button>
      </div>
      <div id="panel" role="tabpanel"></div>
      <section class="stack-s">
        <h2>つながり</h2>
        <ul class="links-list">${links.map(l => `<li>
          <div class="link-ends">${esc(ev(l.from).headline)}<span class="arr" aria-label="から">→</span>${esc(ev(l.to).headline)}</div>
          <div style="margin:4px 0"><span class="badge badge-kind">${esc(l.kind)}</span> ${l.certainty === '説' ? statusBadge('諸説あり') : l.certainty === '確認中' ? statusBadge('確認中') : ''}</div>
          <p>${esc(l.text)}</p></li>`).join('')}</ul>
      </section>
      <section class="stack-s"><h2>その後</h2><p>${esc(st.summary.after)}</p></section>
      <details class="src"><summary>このステージの出典（${countSources(st)}件）</summary>
        ${evs.map(e => `<div class="src-ev"><div><span class="yr">${esc(e.yearLabel)}</span>${esc(e.headline)}</div>${e.note ? `<div class="note">${esc(e.note)}</div>` : ''}<ul class="src-list">${sourceItems(e.sources)}</ul></div>`).join('')}
        <p class="small muted" style="margin-top:8px">確認日：${esc(DB.sources.checked)}</p>
      </details>
      <div class="btn-row"><a class="btn btn-quiet" href="#/stage/${st.id}">もう一度</a><a class="btn btn-primary" href="#/stages">ステージ一覧</a></div>
    </div>`);
  const panel = document.getElementById('panel');
  const tabs = { tl: document.getElementById('tabTl'), map: document.getElementById('tabMap') };
  const show = (which) => {
    tabs.tl.setAttribute('aria-selected', which === 'tl'); tabs.map.setAttribute('aria-selected', which === 'map');
    if (which === 'tl') renderTimeline(panel, st); else renderSummaryMap(panel, st);
  };
  tabs.tl.onclick = () => show('tl'); tabs.map.onclick = () => show('map');
  show('tl');
}
function countSources(st) {
  const s = new Set();
  st.events.forEach(id => ev(id).sources.forEach(x => s.add(x)));
  st.links.forEach(id => lk(id).sources.forEach(x => s.add(x)));
  return s.size;
}

const KIND_CLASS = { '原因と結果': 'k-cause', '影響': 'k-effect', '背景': 'k-bg' };
function legendHtml() {
  return `<div class="legend tl-legend">
    <span><svg width="30" height="8" aria-hidden="true"><path d="M1 4H29" stroke="#1e4a38" stroke-width="2"/></svg>原因と結果</span>
    <span><svg width="30" height="8" aria-hidden="true"><path d="M1 4H29" stroke="#b3261e" stroke-width="2"/></svg>影響</span>
    <span><svg width="30" height="8" aria-hidden="true"><path d="M1 4H29" stroke="#7b828c" stroke-width="2"/></svg>背景</span>
    <span><svg width="30" height="8" aria-hidden="true"><path d="M1 4H29" stroke="#1e4a38" stroke-width="2" stroke-dasharray="6 4"/></svg>諸説あり</span>
    <span><svg width="30" height="8" aria-hidden="true"><path d="M1 4H29" stroke="#a4a9b0" stroke-width="2" stroke-dasharray="2 4"/></svg>確認中</span>
  </div>`;
}

function renderTimeline(panel, st) {
  const lanes = st.lanes;
  const evs = st.events.map(id => ({ id, ...ev(id) })).sort((a, b) => a.year - b.year);
  const years = [...new Set(evs.map(e => e.year))];
  const rows = years.map(y => `<div class="tl-row"><div class="tl-year">${esc(y)}</div>${lanes.map(r => {
    const here = evs.filter(e => e.year === y && e.region === r);
    return `<div class="tl-cell">${here.map(e => `<button class="tl-ev" type="button" data-ev="${e.id}" aria-pressed="false" aria-label="${esc(e.yearLabel)} ${esc(e.headline)}" style="--rc:${region(e.region).color}"><span class="dot"></span><span class="lbl">${esc(e.short || e.headline)}</span></button>`).join('')}</div>`;
  }).join('')}</div>`).join('');
  const lanesMissing = evs.filter(e => !lanes.includes(e.region));
  panel.innerHTML = `
    <div class="tl-scroll"><div class="tl" id="tl" style="--lanes:${lanes.length}">
      <div class="tl-head"><div></div>${lanes.map(r => `<div style="--rc:${region(r).color}">${esc(region(r).lane || region(r).name)}</div>`).join('')}</div>
      <div class="tl-body" style="position:relative">${rows}<svg class="tl-links" id="tlLinks" aria-hidden="true"></svg></div>
    </div></div>
    ${legendHtml()}
    ${lanesMissing.length ? `<p class="small muted">年表の列にない地域：${lanesMissing.map(e => esc(e.headline)).join('、')}</p>` : ''}
    <div id="evDetail" class="ev-detail" style="margin-top:var(--sp-3)"><p class="small muted">出来事を押すと、ここに解説と出典が出ます。</p></div>`;
  const draw = () => {
    const body = panel.querySelector('.tl-body'); const svg = document.getElementById('tlLinks');
    if (!body || !svg) return;
    const br = body.getBoundingClientRect();
    svg.setAttribute('width', br.width); svg.setAttribute('height', br.height);
    svg.setAttribute('viewBox', `0 0 ${br.width} ${br.height}`);
    const pos = id => {
      const d = body.querySelector(`[data-ev="${id}"] .dot`); if (!d) return null;
      const r = d.getBoundingClientRect();
      return [r.left - br.left + r.width / 2, r.top - br.top + r.height / 2];
    };
    svg.innerHTML = `<defs>
      <marker id="tlah-k-cause" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1e4a38"/></marker>
      <marker id="tlah-k-effect" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b3261e"/></marker>
      <marker id="tlah-k-bg" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#7b828c"/></marker></defs>` +
      st.links.map(id => {
        const l = lk(id); const a = pos(l.from), b = pos(l.to); if (!a || !b) return '';
        const kc = KIND_CLASS[l.kind] || 'k-bg';
        const cls = `${kc} ${l.certainty === '説' ? 'theory' : l.certainty === '確認中' ? 'wait' : ''}`;
        // 点の縁から出て縁で止まるように少し縮める
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, s = 10;
        const a2 = [a[0] + dx / len * s, a[1] + dy / len * s], b2 = [b[0] - dx / len * s, b[1] - dy / len * s];
        const cy = (a2[1] + b2[1]) / 2;
        const d = Math.abs(dx) < 4 ? `M${a2[0]} ${a2[1]}C${a2[0] + 28} ${a2[1]} ${b2[0] + 28} ${b2[1]} ${b2[0]} ${b2[1]}`
          : `M${a2[0]} ${a2[1]}C${a2[0]} ${cy} ${b2[0]} ${cy} ${b2[0]} ${b2[1]}`;
        return `<path class="${cls}" d="${d}" marker-end="url(#tlah-${kc})"/>`;
      }).join('');
  };
  requestAnimationFrame(draw);
  if (panel._ro) panel._ro.disconnect();
  panel._ro = new ResizeObserver(() => draw());
  panel._ro.observe(panel);
  panel.querySelectorAll('.tl-ev').forEach(b => b.onclick = () => {
    panel.querySelectorAll('.tl-ev').forEach(x => x.setAttribute('aria-pressed', 'false'));
    b.setAttribute('aria-pressed', 'true');
    const e = ev(b.dataset.ev);
    const rel = st.links.map(lk).filter(l => l.from === b.dataset.ev || l.to === b.dataset.ev);
    document.getElementById('evDetail').innerHTML = `
      <div class="kicker">${esc(region(e.region).name)}　${esc(e.yearLabel)}</div>
      <h3>${esc(e.headline)}</h3><p style="margin-top:4px">${esc(e.text)}</p>
      ${e.note ? `<p class="small" style="margin-top:4px;color:var(--c-warn)">${esc(e.note)}</p>` : ''}
      ${rel.length ? `<p class="small" style="margin-top:6px">${rel.map(l => `${esc(l.kind)}：${esc(ev(l.from).headline)} → ${esc(ev(l.to).headline)}`).join('<br>')}</p>` : ''}
      <ul class="src-list">${sourceItems(e.sources)}</ul>`;
  });
}

function renderSummaryMap(panel, st) {
  const evs = st.events.map(id => ({ id, ...ev(id) }));
  // 同じ地点の出来事は番号を一つにまとめる
  const places = [];
  evs.forEach(e => {
    let p = places.find(p => Math.abs(p.lat - e.place.lat) < 0.5 && Math.abs(p.lon - e.place.lon) < 0.5);
    if (!p) { p = { lat: e.place.lat, lon: e.place.lon, name: e.place.name, evs: [] }; places.push(p); }
    p.evs.push(e);
  });
  const placeOf = id => places.find(p => p.evs.some(e => e.id === id));
  const arcs = st.links.map(id => lk(id)).map(l => {
    const a = placeOf(l.from), b = placeOf(l.to);
    if (!a || !b || a === b) return null;
    return { from: a, to: b, cls: l.certainty === '説' ? 'theory' : l.certainty === '確認中' ? 'wait' : '' };
  }).filter(Boolean);
  const view = autoView(places, 1.35);
  panel.innerHTML = `<div class="map">${mapSVG({ view, events: places, arcs, label: `${st.slice}の出来事の地図` })}</div>
    <p class="small muted" style="margin-top:4px">赤い矢印は、出来事どうしのつながり（地点が同じものは省略）。点線は諸説あり・確認中。</p>
    <ol class="map-legend">${places.map((p, i) => `<li><span class="n">${i + 1}</span><span><b>${esc(p.name)}</b><br>${p.evs.map(e => `${esc(e.yearLabel)} ${esc(e.headline)}`).join('<br>')}</span></li>`).join('')}</ol>`;
}

/* ---------- 速報ラッシュ ---------- */
const RUSH_N = 10;
async function viewRush() {
  setBack(() => go('#/quiz')); setClock('速報ラッシュ'); setTicker('');
  await loadBase(); await loadAllStages(); await loadLand();
  const all = [];
  readyStages().forEach(s => DB.stages[s.id].bulletins.forEach(b => all.push({ st: DB.stages[s.id], b })));
  const rec = store.data.rush;
  render(`<div class="stack">
    <h1>速報ラッシュ</h1>
    <p>各ステージのニュース速報だけを、時代を混ぜて続けて出します。速報を読んで、すぐに答えましょう。</p>
    <p class="small muted">全${all.length}問から${Math.min(RUSH_N, all.length)}問を出題／最高 ${rec.best}問正解／挑戦 ${rec.plays}回</p>
    <div class="sticky-foot"><button class="btn btn-red" type="button" id="go">速報ラッシュを始める</button></div></div>`);
  document.getElementById('go').onclick = () => { sound.ensure(); runRush(shuffle(all).slice(0, RUSH_N)); };
}
function runRush(list) {
  let i = 0, score = 0;
  const flow = list.flatMap(x => [{ kind: 'bulletin' }, { kind: 'q' }]);
  setBack(() => go('#/rush'));
  const step = () => {
    if (i >= list.length) {
      const rec = store.data.rush; rec.plays++; rec.best = Math.max(rec.best, score); store.save();
      setClock('速報ラッシュ', ' 結果');
      render(`<div class="stack"><div class="score-box"><b>${score}</b><span>/ ${list.length} 問正解</span></div>
        <p>速報の出来事は、各ステージのまとめの年表で前後関係を確かめられます。</p>
        <div class="btn-row"><a class="btn btn-quiet" href="#/rush">もう一度</a><a class="btn btn-primary" href="#/table">世界年表を見る</a></div></div>`);
      return;
    }
    const { st, b } = list[i];
    setClock('速報ラッシュ', ` ${i + 1}/${list.length}`);
    showBulletin({ ...b, kind: `${st.slice}　${kindText(st, b.kind)}` }, progressBar(flow, i * 2), () => {
      showQuestion({ sec: 'bulletin', label: `速報問題 ${i + 1}/${list.length}`, q: b.question, region: b.region, era: st.slice }, progressBar(flow, i * 2 + 1),
        ok => { if (ok) score++; st.events.includes(b.event) && (store.data.learned[b.event] = true); },
        () => { i++; step(); });
    });
  };
  step();
}

/* ---------- 世界年表 ---------- */
async function viewTable() {
  setBack(() => go('#/quiz')); setClock('世界年表'); setTicker('');
  await loadBase(); await loadAllStages();
  const learned = store.data.learned;
  const used = new Set(readyStages().flatMap(s => DB.stages[s.id].events));
  const allEv = Object.entries(DB.events).filter(([id]) => used.has(id));
  const cents = [...new Set(allEv.map(([, e]) => century(e.year)))].sort((a, b) => a - b);
  const regs = DB.regions.order.filter(r => allEv.some(([, e]) => e.region === r));
  const got = allEv.filter(([id]) => learned[id]).length;
  const cell = (c, r) => {
    const all = allEv.filter(([, e]) => century(e.year) === c && e.region === r);
    if (!all.length) return '<td class="wt-empty" aria-label="出来事なし">・</td>';
    const mine = all.filter(([id]) => learned[id]);
    if (!mine.length) return `<td><span class="muted small">？ ${all.length}件</span></td>`;
    return `<td><button class="wt-cell" type="button" data-c="${c}" data-r="${r}" style="--rc:${region(r).color}">
      <span class="n">${mine.length}/${all.length}</span>${mine.slice(0, 2).map(([, e]) => `<span class="h">${esc(e.headline)}</span>`).join('')}${mine.length > 2 ? '<span class="h muted">ほか</span>' : ''}</button></td>`;
  };
  render(`<div class="stack">
    <h1>世界年表</h1>
    <p>ステージをクリアすると、その時代の出来事がここに埋まっていきます。縦が世紀、横が地域です。</p>
    <div><div class="meter" aria-hidden="true"><i style="width:${allEv.length ? got / allEv.length * 100 : 0}%"></i></div>
      <p class="small muted">学んだ出来事 ${got} / ${allEv.length}件</p></div>
    <div class="wt-wrap"><table class="wt"><thead><tr><th scope="col">世紀</th>${regs.map(r => `<th scope="col">${esc(region(r).name)}</th>`).join('')}</tr></thead>
      <tbody>${cents.map(c => `<tr><th scope="row">${esc(centuryText(c))}</th>${regs.map(r => cell(c, r)).join('')}</tr>`).join('')}</tbody></table></div>
    <div id="wtDetail" class="ev-detail"><p class="small muted">埋まったマスを押すと、出来事の一覧が出ます。</p></div>
  </div>`);
  $app.querySelectorAll('.wt-cell').forEach(b => b.onclick = () => {
    const c = +b.dataset.c, r = b.dataset.r;
    const mine = allEv.filter(([id, e]) => learned[id] && century(e.year) === c && e.region === r).sort((a, b) => a[1].year - b[1].year);
    const d = document.getElementById('wtDetail');
    d.innerHTML = `<div class="kicker">${esc(centuryText(c))}　${esc(region(r).name)}</div>` +
      mine.map(([, e]) => `<div class="src-ev"><div><span class="yr">${esc(e.yearLabel)}</span><b>${esc(e.headline)}</b></div><p class="small">${esc(e.text)}</p>${e.note ? `<div class="note">${esc(e.note)}</div>` : ''}</div>`).join('');
    d.scrollIntoView({ behavior: motionReduced() ? 'auto' : 'smooth', block: 'nearest' });
  });
}

/* ---------- 設定・方針 ---------- */
function viewSettings() {
  setBack(() => go('#/')); setClock('設定'); setTicker('');
  const s = store.data.settings;
  render(`<div class="stack">
    <h1>設定</h1>
    <div>
      <label class="setting"><span>効果音<br><span class="small muted">iPhoneの消音モード中は鳴りません。</span></span>
        <span class="switch"><input type="checkbox" id="sSound" ${s.sound ? 'checked' : ''}><span></span></span></label>
      <label class="setting"><span>動きを減らす<br><span class="small muted">速報テロップや文字の流れを止めます。</span></span>
        <span class="switch"><input type="checkbox" id="sMotion" ${s.reduceMotion ? 'checked' : ''}><span></span></span></label>
    </div>
    <label class="setting"><span>番組の読み上げ<br><span class="small muted">音声ファイルがない文は端末の読み上げに切り替わります。</span></span>
      <select id="sVoice" class="sel"><option value="auto">音声ファイル→端末の読み上げ</option><option value="tts">端末の読み上げだけ</option><option value="text">読み上げない（文字だけ）</option></select></label>
    <button class="btn btn-quiet" type="button" id="sTest">効果音を試す</button>
    <hr class="rule">
    <div class="stack-s"><h2>記録</h2><p class="small muted">記録はこの端末のブラウザ内だけに保存されます。</p>
      <div id="resetArea"><button class="btn btn-quiet" type="button" id="sReset">記録を消す</button></div></div>
    <p class="small muted">版：${APP_VERSION}</p>
  </div>`);
  document.getElementById('sSound').onchange = e => { s.sound = e.target.checked; store.save(); if (s.sound) sound.correct(); };
  document.getElementById('sMotion').onchange = e => { s.reduceMotion = e.target.checked; store.save(); applyMotionSetting(); };
  document.getElementById('sTest').onclick = () => sound.bulletin();
  const sv = document.getElementById('sVoice'); sv.value = s.voiceMode || 'auto'; sv.onchange = e => { s.voiceMode = e.target.value; store.save(); };
  document.getElementById('sReset').onclick = () => {
    document.getElementById('resetArea').innerHTML = `<div class="confirm-bar stack-s" role="alertdialog"><p>ステージの成績と世界年表の記録をすべて消します。元に戻せません。</p>
      <div class="btn-row"><button class="btn btn-quiet" type="button" id="rNo">やめる</button><button class="btn btn-primary" type="button" id="rYes">消す</button></div></div>`;
    document.getElementById('rNo').onclick = viewSettings;
    document.getElementById('rYes').onclick = () => { const keep = store.data.settings; store.reset(); store.data.settings = keep; store.save(); viewSettings(); };
    document.getElementById('rNo').focus();
  };
}
async function viewAbout() {
  setBack(() => go('#/')); setClock('出典と方針'); setTicker('');
  await loadBase();
  render(`<div class="stack">
    <h1>出典と確認の方針</h1>
    <p>${esc(DB.sources.policy)}</p>
    <ul class="small" style="padding-left:1.2em">
      <li>出来事（年・地域・見出し・解説・出典）と、出来事どうしのつながり（原因と結果・影響・背景）を別々に記録しています。</li>
      <li>資料によって年が分かれるものは、解説に注記しています。</li>
      <li>研究者の間で見方が分かれる因果関係は「諸説あり」とし、断定しません。</li>
      <li>確認が済んでいないつながりや問題には「確認中」と表示します。</li>
      <li>教科書・用語集の文章は写していません。</li>
    </ul>
    <p class="small muted">資料の確認日：${esc(DB.sources.checked)}／登録している資料：${Object.keys(DB.sources.items).length}件</p>
    <p class="small muted">地図の陸地データ：Natural Earth（パブリックドメイン）を簡略化して使用。</p>
    <h2>番組に出てくる人物について</h2>
    <ul class="small" style="padding-left:1.2em">
      <li>キャスターは、画像生成で作った架空の人物です。実在の人物ではなく、名前もありません（画面の表示は「キャスター」だけです）。声は端末の読み上げ機能です。</li>
      <li>街の声のインタビューと中継の記者も、名前のない架空の人物です。</li>
      <li>ニュースの絵の一部も画像生成で作った再現のイメージで、当時の写真ではありません。</li>
    </ul>
  </div>`);
}

/* ========== ニュース番組 ========== */
const TV = { index: null, eras: {}, common: null, borders: null };
async function loadTV() {
  if (!TV.index) {
    const [index, common, borders] = await Promise.all([getJSON('data/episodes/index.json'), getJSON('data/episodes/shapes-common.json'), getJSON('data/borders.json')]);
    Object.assign(TV, { index, common: common.shapes, borders: borders.d });
  }
  await loadLand();
}
async function loadEra(key) {
  if (!TV.eras[key]) TV.eras[key] = await getJSON(`data/episodes/${key}.json`);
  return TV.eras[key];
}
const tvStore = () => (store.data.tv ??= { watched: {}, lastDay: '' });
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const pad3 = n => String(n).padStart(3, '0');
const readyEps = () => TV.index.episodes.filter(e => e.ready);
function nextEpisode() {
  const w = tvStore().watched;
  return readyEps().find(e => !w[e.no]) || null;
}
/* ---- 記念品 ---- */
const TIER = {
  gold: { rank: 3, name: '金', fill: '#e8b923', edge: '#9c7409', ribbon: '#b3261e', ink: '#4f3700', metal: ['#fff4c2', '#b98a12', '#6a4c05'] },
  silver: { rank: 2, name: '銀', fill: '#d3d9de', edge: '#7c8892', ribbon: '#1e5bd8', ink: '#2f3b45', metal: ['#ffffff', '#9aa5ae', '#4f5a63'] },
  bronze: { rank: 1, name: '銅', fill: '#cf8c52', edge: '#874d1b', ribbon: '#1f8a3a', ink: '#45230a', metal: ['#f6c9a0', '#9b5e2c', '#5a3011'] },
};
// その回の記念品：CMの品（なければ運勢のアイテム）から、回の番号で決まった1つ。新しい事実は作らない
function souvenirOf(no, ep) {
  const cm = [], fo = [];
  ep.segments.forEach(s => {
    if (s.kind === 'cm' && s.card && s.card.title) cm.push(s.card.title);
    if (s.kind === 'fortune' && s.fortune) (s.fortune.types || [s.fortune]).forEach(t => t && t.item && fo.push(t.item));
  });
  const u = [...new Set((cm.length ? cm : fo).map(x => String(x).trim()).filter(Boolean))];
  return u.length ? u[no % u.length] : `${(ep.dateLabel || '').replace(/の世界$/, '')}の記念メダル`;
}
// メダルの形（リボンと円）。tier が無いときは空きの枠
// 絵柄の決まり（docs/egara-no-kimari.md）に合わせ、光は左上から。リボンは布の折り目、メダルは縁の段・月桂樹・浮き出た字で立体にする
const MEDAL_LEAF = (() => {
  // 下から左右へ上っていく月桂樹の葉（左右対称）
  let d = '';
  for (let i = 0; i < 6; i++) for (const side of [1, -1]) {
    const ang = 105 + i * 21, a = (side > 0 ? ang : 180 - ang) * Math.PI / 180, r = 11.3;
    const x = 20 + Math.cos(a) * r, y = 32 + Math.sin(a) * r, rot = side > 0 ? ang + 25 : 155 - ang;
    d += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="1.1" ry="2.3" transform="rotate(${rot.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return d;
})();
function medalSvg(tier) {
  const t = TIER[tier];
  if (!t) return '<svg class="medal" viewBox="0 0 40 52" aria-hidden="true"><path d="M10 1h7l4 15h-7zM30 1h-7l-4 15h7z" fill="none" stroke="#b8c2bb" stroke-width="1.2" stroke-dasharray="3 2.5"/><circle cx="20" cy="32" r="15" fill="#eef1ee" fill-opacity=".6" stroke="#a3b0a6" stroke-width="2" stroke-dasharray="4 3"/><circle cx="20" cy="32" r="10.5" fill="none" stroke="#c4ccc6" stroke-width="1" stroke-dasharray="2 3"/></svg>';
  const k = `md-${tier}`, [hi, lo, deep] = t.metal;
  return `<svg class="medal" viewBox="0 0 40 52" aria-hidden="true"><defs>` +
    `<linearGradient id="${k}-r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${t.ribbon}" stop-opacity=".75"/><stop offset=".45" stop-color="${t.ribbon}"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>` +
    `<radialGradient id="${k}-m" cx=".32" cy=".28" r=".85"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${t.fill}"/><stop offset="1" stop-color="${lo}"/></radialGradient>` +
    `<linearGradient id="${k}-e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${t.edge}"/><stop offset="1" stop-color="${deep}"/></linearGradient>` +
    `<linearGradient id="${k}-f" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${hi}"/><stop offset=".55" stop-color="${t.fill}"/><stop offset="1" stop-color="${lo}"/></linearGradient></defs>` +
    // リボン（後ろ側の帯 → 手前の帯。折り返しの影と白い縦じま）
    `<path d="M22.5 0.5h7.5l-5 17.5h-7.2z" fill="url(#${k}-r)"/><path d="M26 0.5h1.4l-5 17.5h-1.4z" fill="#fff" opacity=".55"/>` +
    `<path d="M10 0.5h7.5l4.7 17.5h-7.2z" fill="${t.ribbon}"/><path d="M10 0.5h2.2l4.7 17.5h-2.2z" fill="#fff" opacity=".22"/><path d="M13.2 0.5h1.4l4.7 17.5h-1.4z" fill="#fff" opacity=".55"/>` +
    `<path d="M15.6 15.2h8.8l-.6 3h-7.6z" fill="#000" opacity=".28"/>` +
    // つり輪
    `<rect x="16.6" y="14.6" width="6.8" height="3.4" rx="1.7" fill="url(#${k}-e)"/><rect x="17.6" y="15.3" width="4.8" height="1" rx=".5" fill="${hi}" opacity=".8"/>` +
    // 落ちる影・縁・面
    `<circle cx="21" cy="33.4" r="16" fill="#000" opacity=".18"/>` +
    `<circle cx="20" cy="32" r="16" fill="url(#${k}-e)"/><circle cx="20" cy="32" r="14.2" fill="url(#${k}-f)"/>` +
    `<circle cx="20" cy="32" r="13.1" fill="url(#${k}-m)"/>` +
    `<circle cx="20" cy="32" r="13.1" fill="none" stroke="${deep}" stroke-opacity=".35" stroke-width=".6"/>` +
    // 月桂樹（浮き彫り：影を右下へ、光を左上へ）
    `<g fill="${deep}" opacity=".35" transform="translate(.45 .45)">${MEDAL_LEAF}</g><g fill="${t.edge}" opacity=".85">${MEDAL_LEAF}</g><g fill="${hi}" opacity=".55" transform="translate(-.25 -.25) scale(1)">${MEDAL_LEAF}</g>` +
    // 字（浮き出し）
    `<text x="20.5" y="37.5" text-anchor="middle" font-size="12.5" font-weight="900" fill="${deep}" opacity=".45">${t.name}</text>` +
    `<text x="19.7" y="36.7" text-anchor="middle" font-size="12.5" font-weight="900" fill="${hi}" opacity=".9">${t.name}</text>` +
    `<text x="20" y="37" text-anchor="middle" font-size="12.5" font-weight="900" fill="${t.ink}">${t.name}</text>` +
    // つや
    `<path d="M9.2 27.5a11.6 11.6 0 0 1 9-8.4" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.4" stroke-linecap="round"/>` +
    `<circle cx="11.6" cy="24.6" r="1" fill="#fff" opacity=".85"/></svg>`;
}
function giftHtml(no, aw) {
  if (!aw) return '';
  if (!aw.tier) return `<p class="small muted">きょうのクイズは正解 0/${aw.total}。${aw.kept && TIER[aw.kept.tier] ? `前に取った${TIER[aw.kept.tier].name}の記念品（${esc(aw.kept.item)}）は、そのまま棚に飾っています。` : '1問以上正解すると記念品がもらえます。'}</p>`;
  const kept = aw.kept ? `　前に取った${TIER[aw.kept.tier].name}の記念品をそのまま飾っています。` : '';
  return `<div class="tvp-gift sv-${aw.tier}">${medalSvg(aw.tier)}<p>第${no}回の記念品：<b>${esc(aw.item)}</b>（${TIER[aw.tier].name}）<small>クイズ 正解 ${aw.n}/${aw.total}${kept}</small><a href="#/shelf">記念品の棚を見る ›</a></p></div>`;
}
async function viewShelf() {
  setBack(() => go('#/')); setClock('記念品の棚'); setTicker('');
  await loadTV();
  const sv = store.data.souvenirs || {}, all = TV.index.episodes;
  const cnt = t => Object.values(sv).filter(x => x.tier === t).length;
  const slot = e => {
    const g = sv[e.no], t = g && TIER[g.tier];
    const inner = `${medalSvg(t ? g.tier : null)}<span class="sv-no">第${e.no}回</span>` +
      (t ? `<b class="sv-item">${esc(g.item)}</b><span class="sv-tag">${t.name}</span>` : `<span class="sv-item sv-none">${e.ready ? 'まだ' : '準備中'}</span>`);
    return `<li class="sv ${t ? 'sv-' + g.tier : 'sv-empty'}">${e.ready ? `<a href="#/ep/${e.no}" aria-label="第${e.no}回${t ? `　記念品 ${esc(g.item)}（${t.name}）` : '　記念品はまだ'}">${inner}</a>` : `<div>${inner}</div>`}</li>`;
  };
  const eras = TV.index.eras.map(er => {
    const list = all.filter(e => e.era === er.key); if (!list.length) return '';
    const got = list.filter(e => sv[e.no]).length;
    return `<details class="shelf-era"${got ? ' open' : ''}><summary><span>${esc(er.name)}</span><small>${got}/${list.length}</small></summary><ol class="shelf">${list.map(slot).join('')}</ol></details>`;
  }).join('');
  render(`<div class="stack"><h1>記念品の棚</h1>
    <p>番組のプレゼントクイズとクイズ大会の正解数で、その回にちなんだ記念品がもらえます。全問正解で金、半分以上で銀、1問以上で銅。もう一度見て良い結果を取ると、取りかえます。</p>
    <div class="shelf-sum"><span class="sv-gold">${medalSvg('gold')}金 ${cnt('gold')}</span><span class="sv-silver">${medalSvg('silver')}銀 ${cnt('silver')}</span><span class="sv-bronze">${medalSvg('bronze')}銅 ${cnt('bronze')}</span><span class="muted">全${all.length}回中 ${Object.keys(sv).length}個</span></div>
    ${eras}</div>`);
}
function watchedToday() { return Object.values(tvStore().watched).filter(d => d === todayStr()).length; }

/* ---- ホーム ---- */
async function viewHome() {
  setBack(null); setClock(''); setTicker('');
  await loadBase(); await loadTV();
  const nx = nextEpisode();
  const seen = watchedToday();
  const all = TV.index.episodes, ready = readyEps().length, done = Object.keys(tvStore().watched).length;
  const card = nx ? `<a class="today" href="#/ep/${nx.no}">
      <span class="today-k">${seen ? 'もう1本見る' : '今日の放送'}</span>
      <span class="today-no">第${nx.no}回${nx.type === 'special' ? '　特集' : ''}</span>
      <span class="today-d">${esc(nx.dateLabel)}</span>
      <span class="today-t">${esc(nx.title)}</span>
      <span class="today-go">${seen ? '続けて見る' : '放送を見る'}</span></a>`
    : `<div class="today"><span class="today-k">今日の放送</span><span class="today-t">いま見られる回はすべて見終わりました。新しい回ができるまでお待ちください。</span></div>`;
  render(`
    <div class="stack">
      <section class="home-title">
        <div class="kicker">毎日5分、世界史のニュース</div>
        <h1>世界史ニュース速報</h1>
        <p>年代順に1日1回、世界の同じころの出来事をニュースでお伝えします。</p>
      </section>
      ${card}
      ${seen ? `<p class="small muted">今日はすでに${seen}本見ました。1日1本が目安ですが、続けて見ることもできます。</p>` : ''}
      <nav class="menu" aria-label="メニュー">
        <a class="btn btn-primary" href="#/schedule"><span class="menu-label">番組表<small>全${all.length}回中 ${ready}回が完成／視聴 ${done}回</small></span><span aria-hidden="true">›</span></a>
        <a class="btn" href="#/shelf"><span class="menu-label">記念品の棚<small>集めた記念品 ${Object.keys(store.data.souvenirs || {}).length}個</small></span><span aria-hidden="true">›</span></a>
        <a class="btn" href="#/quiz"><span class="menu-label">クイズコーナー<small>ステージ・速報ラッシュ・世界年表</small></span><span aria-hidden="true">›</span></a>
        <a class="btn btn-quiet" href="#/settings"><span class="menu-label">設定</span><span aria-hidden="true">›</span></a>
        <a class="btn btn-quiet" href="#/about"><span class="menu-label">出典と確認の方針</span><span aria-hidden="true">›</span></a>
      </nav>
      <p class="small muted">バージョン ${APP_VERSION}。年号と因果関係は複数の資料で確認し、確認できていないものには「確認中」と表示しています。</p>
    </div>`);
}
async function viewQuizCorner() {
  setBack(() => go('#/')); setClock('クイズコーナー'); setTicker('');
  await loadBase();
  const done = Object.keys(store.data.stages).length, learned = Object.keys(store.data.learned).length;
  render(`<div class="stack"><h1>クイズコーナー</h1>
    <p>番組で見た時代を、問題で確かめます。</p>
    <nav class="menu" aria-label="クイズコーナー">
      <a class="btn btn-primary" href="#/stages"><span class="menu-label">ステージを選ぶ<small>全${DB.index.stages.length}ステージ／クリア ${done}</small></span><span aria-hidden="true">›</span></a>
      <a class="btn" href="#/rush"><span class="menu-label">速報ラッシュ<small>速報問題だけを続けて復習</small></span><span aria-hidden="true">›</span></a>
      <a class="btn" href="#/table"><span class="menu-label">世界年表<small>学んだ出来事 ${learned}件</small></span><span aria-hidden="true">›</span></a>
      <a class="btn" href="#/shelf"><span class="menu-label">記念品の棚<small>番組のクイズで集めた記念品</small></span><span aria-hidden="true">›</span></a>
    </nav></div>`);
}

/* ---- 番組表 ---- */
async function viewSchedule() {
  setBack(() => go('#/')); setClock('番組表'); setTicker('');
  await loadTV();
  const w = tvStore().watched;
  const eraSel = sessionStorage.getItem('snq-era') || '';
  const draw = (era) => {
    const list = TV.index.episodes.filter(e => !era || e.era === era);
    document.getElementById('schList').innerHTML = list.map(e => {
      const st = e.ready ? (w[e.no] ? '<span class="sch-st seen">視聴済み</span>' : '<span class="sch-st new">見られます</span>') : '<span class="sch-st">準備中</span>';
      const inner = `<span class="sch-no">第${e.no}回</span><span class="sch-main"><span class="sch-d">${esc(e.dateLabel)}${e.type === 'special' ? '　<b class="sch-sp">特集</b>' : ''}</span><span class="sch-t">${esc(e.title)}</span></span>${st}`;
      return `<li>${e.ready ? `<a class="sch-row" href="#/ep/${e.no}">${inner}</a>` : `<div class="sch-row off">${inner}</div>`}</li>`;
    }).join('');
  };
  render(`<div class="stack"><h1>番組表</h1>
    <label class="small muted" for="schEra">時代</label>
    <select id="schEra" class="sel"><option value="">すべて</option>${TV.index.eras.map(e => `<option value="${e.key}" ${e.key === eraSel ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select>
    <ol class="sch" id="schList"></ol></div>`);
  draw(eraSel);
  document.getElementById('schEra').onchange = e => { sessionStorage.setItem('snq-era', e.target.value); draw(e.target.value); };
}

/* ---- 地図（番組のテレビ画面） ---- */
function fitAspect(v, aspect) {
  // 画面が隠れていて幅や高さが0のときも、計算が壊れないようにする
  if (!(aspect > 0) || !isFinite(aspect)) aspect = 16 / 9;
  let [lo1, la1, lo2, la2] = v;
  const w = Math.max(1e-6, lo2 - lo1), h = Math.max(1e-6, la2 - la1);
  lo2 = lo1 + w; la2 = la1 + h;
  if (w / h > aspect) { const a = (w / aspect - h) / 2; la1 -= a; la2 += a; } else { const a = (h * aspect - w) / 2; lo1 -= a; lo2 += a; }
  return [lo1, la1, lo2, la2];
}
function shapeOf(ref, era) {
  if (typeof ref !== 'string') return ref;
  return era.shapes?.[ref] || TV.common[ref] || null;
}
function polyPath(poly) { return 'M' + poly.map(([lon, lat]) => `${(lon + 180).toFixed(2)} ${(90 - lat).toFixed(2)}`).join('L') + 'Z'; }
function centroid(poly) { const n = poly.length; return [poly.reduce((a, p) => a + p[0], 0) / n, poly.reduce((a, p) => a + p[1], 0) / n]; }
// 文字の幅のめやす（全角1、半角0.6）
const textEm = t => [...String(t || '')].reduce((a, ch) => a + (/[\x00-\x7f]/.test(ch) ? 0.6 : 1), 0);
const boxHit = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
function mapLayers(m, era, vb) {
  const w = vb[2] > 0 ? vb[2] : 360, fs = w / 30, out = [], labels = [], obst = [];
  const area = (ref, cls) => {
    const s = shapeOf(ref, era); if (!s) return '';
    if (s.poly) {
      const [clon, clat] = centroid(s.poly);
      if (cls === 'realm' && s.label) labels.push({ pri: 3, text: `${s.label}（おおよその範囲）`, x: clon + 180, y: 90 - clat, f: fs * 0.85, cls: '' });
      return `<path class="ar ${cls}" d="${polyPath(s.poly)}"/>`;
    }
    const [x, y] = px(s.lat, s.lon);
    return `<circle class="ar ${cls}" cx="${x}" cy="${y}" r="${s.r || 1}"/>`;
  };
  (m.realms || []).forEach(r => out.push(area(r, 'realm')));
  (m.yellow || []).forEach(r => out.push(area(r, 'yel')));
  (m.red || []).forEach(r => out.push(area(r, 'red')));
  (m.arrows || []).forEach((a, i) => {
    const [x1, y1] = [a.from[0] + 180, 90 - a.from[1]], [x2, y2] = [a.to[0] + 180, 90 - a.to[1]];
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 - Math.hypot(x2 - x1, y2 - y1) * 0.18;
    out.push(`<path class="tv-arrow" style="animation-delay:${0.3 + i * 0.5}s" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" marker-end="url(#tvah)"/>`);
    // 矢印の線を、文字を避ける障害物として登録する
    const r = fs * 0.2;
    for (let k = 0; k <= 12; k++) {
      const t = k / 12, u = 1 - t;
      const x = u * u * x1 + 2 * u * t * mx + t * t * x2, y = u * u * y1 + 2 * u * t * my + t * t * y2;
      obst.push([x - r, y - r, r * 2, r * 2]);
    }
    if (a.label) labels.push({ pri: 1, text: a.label, x: mx, y: my - fs * 0.3, f: fs * 0.8, cls: ' arw' });
  });
  (m.pins || []).forEach(p => {
    const [x, y] = px(p.lat, p.lon), r = w / 120;
    out.push(`<circle class="pin" cx="${x}" cy="${y}" r="${r}"/>`);
    obst.push([x - r, y - r, r * 2, r * 2]);
    labels.push({ pri: 2, text: p.label, x, y: y - w / 60, f: fs * 0.75, cls: '' });
  });
  // 文字どうし・文字と矢印が重ならないよう、少しずつずらして置く（重なりがいちばん少ない位置を選ぶ）
  const placed = [];
  labels.sort((a, b) => a.pri - b.pri).forEach(L => {
    const tw = textEm(L.text) * L.f, h = L.f * 1.2;
    const C = [[0, 0], [0, -h], [0, h], [tw * 0.6, 0], [-tw * 0.6, 0], [tw * 0.55, -h], [-tw * 0.55, -h], [tw * 0.55, h], [-tw * 0.55, h], [0, -2 * h], [0, 2 * h]];
    let best = C[0], bestN = Infinity;
    for (const [dx, dy] of C) {
      const b = [L.x + dx - tw / 2, L.y + dy - L.f * 0.95, tw, h];
      const n = placed.filter(o => boxHit(b, o)).length * 3 + obst.filter(o => boxHit(b, o)).length;
      if (n < bestN) { bestN = n; best = [dx, dy]; if (!n) break; }
    }
    placed.push([L.x + best[0] - tw / 2, L.y + best[1] - L.f * 0.95, tw, h]);
    out.push(`<text class="ar-lbl${L.cls}" x="${(L.x + best[0]).toFixed(2)}" y="${(L.y + best[1]).toFixed(2)}" font-size="${L.f.toFixed(3)}" stroke-width="${(fs / 4).toFixed(3)}">${esc(L.text)}</text>`);
  });
  return out.join('');
}

/* ---- 再生 ---- */
// 声の役：anchor（女性キャスター）・male（男性キャスター）・cm・guest（街の声1人目）・guest2（2人目）・reporter（中継の記者）
const VOICE = { list: [], anchor: null, male: null, cm: null, guest: null, guest2: null, reporter: null };
// 端末の読み上げの名前から男性の声を見分ける（無ければ女性の声の高さを下げて区別する）
const MALE_RE = /otoya|hattori|ichiro|keita|daichi|naoki|takumi|kenji|kazuha?ru|male|男性/i;
function pickVoices() {
  if (!('speechSynthesis' in window)) return;
  const ja = speechSynthesis.getVoices().filter(v => /^ja/i.test(v.lang));
  VOICE.list = ja;
  VOICE.anchor = ja.find(v => /kyoko|o-ren|nanami|haruka|ayumi|sayaka|mizuki|aoi|shiori|female|女性/i.test(v.name)) || ja.find(v => !MALE_RE.test(v.name)) || ja[0] || null;
  VOICE.male = ja.find(v => v !== VOICE.anchor && MALE_RE.test(v.name)) || VOICE.anchor;
  VOICE.cm = ja.find(v => v !== VOICE.anchor) || VOICE.anchor;
  VOICE.guest = ja.find(v => v !== VOICE.anchor && v !== VOICE.cm) || VOICE.cm || VOICE.anchor;
  const used = [VOICE.anchor, VOICE.cm, VOICE.guest];
  VOICE.reporter = ja.find(v => !used.includes(v)) || VOICE.anchor;
  VOICE.guest2 = ja.find(v => !used.includes(v) && v !== VOICE.reporter) || VOICE.guest;
}
// 端末の声が足りず同じ声になるときは、高さと速さで聞き分けられるようにする
function voiceTune(role) {
  const v = VOICE[role] || VOICE.anchor, t = { voice: v, pitch: 1, rate: 1 };
  if (role === 'cm' && v === VOICE.anchor) t.pitch = 1.25;
  if (role === 'guest' && v === VOICE.anchor) t.pitch = 0.8;
  if (role === 'guest2') {
    if (v === VOICE.guest) t.pitch = VOICE.guest === VOICE.anchor ? 1.3 : 1.25;
    else if (v === VOICE.anchor) t.pitch = 1.3;
  }
  if (role === 'reporter' && v === VOICE.anchor) { t.pitch = 1.12; t.rate = 1.07; }
  if (role === 'male' && v === VOICE.anchor) t.pitch = 0.72;
  return t;
}
if ('speechSynthesis' in window) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }

async function viewEpisode(no) {
  await loadBase(); await loadTV();
  const meta = TV.index.episodes.find(e => e.no === no);
  if (!meta || !meta.ready) { render(`<div class="stack"><h1>第${no}回は準備中です</h1><a class="btn btn-primary" href="#/schedule">番組表へ</a></div>`); return; }
  const era = await loadEra(meta.era);
  const ep = era.episodes[String(no)];
  const srcAll = { ...DB.sources.items, ...(era.sources || {}) };
  const qStages = [...new Set(ep.segments.flatMap(s => s.quizIds || []).map(id => id.split('-')[0]))];
  await Promise.all(qStages.map(id => loadStage(id).catch(() => null)));
  const set = store.data.settings;
  set.voiceMode ??= 'auto'; set.rate ??= 1;
  setTicker(''); setClock(`第${no}回`, ' ' + (ep.type === 'special' ? '特集' : '放送中'));
  // 文を一列に並べる
  const lines = [];
  // 街の声が2人（肩書きが違う）の区切りは、2人目を別の声に。中継の記者も別の声
  ep.segments.forEach((s, si) => {
    const who = [...new Set(s.lines.filter(l => l.speaker).map(l => l.speaker.title))];
    s.lines.forEach((l, li) => {
      const gi = l.speaker ? Math.max(0, who.indexOf(l.speaker.title)) : -1;
      lines.push({ ...l, si, li, gi, voice: l.reporter ? 'reporter' : l.speaker ? (gi === 1 ? 'guest2' : 'guest') : (l.voice || s.voice || (l.who === 'm' ? 'male' : 'anchor')) });
    });
  });
  const IMG = (TV.images ||= await fetch('data/images.json').then(r => r.json()).then(j => j.items || {}).catch(() => ({})));
  // 区切りごとの絵（data/images-seg.json）。写真の次、汎用の絵より先に使う
  const SEGIMG = (TV.segImages ||= await fetch(`data/images-seg.json?v=${APP_VERSION}`).then(r => r.json()).then(j => j.items || {}).catch(() => ({})));
  // 写真（data/photos.json）と場面の絵（data/scenes.json ＋ js/scenes.js）。どちらも無くても動く
  const loadItems = path => fetch(path).then(r => r.ok ? r.json() : {}).then(j => (j && j.items) || {}).catch(() => ({}));
  const PH = (TV.photos ||= await loadItems('data/photos.json'));
  const SCN = (TV.scenes ||= await loadItems('data/scenes.json'));
  const CST = (TV.castCfg ||= await fetch('data/casters.json?v=' + APP_VERSION).then(r => r.ok ? r.json() : {}).catch(() => ({}))); // キャスターの絵（無くても動く）
  if (TV.sceneMod === undefined) TV.sceneMod = Object.keys(SCN).length ? await import(`./scenes.js?v=${APP_VERSION}`).catch(() => null) : null;
  const photoOf = (s, si) => { const p = PH[`${no}-${si}`]; return p && p.file ? p : (s.photo || null); };
  // エンディングで流す「取材協力」（その回の資料。重複は1回）
  const rollItems = [...new Set(ep.segments.flatMap(s => s.sources || []).map(id => srcAll[id]).filter(Boolean).map(x => `${x.site}「${x.title}」`))];
  // 年代に幅がある回（format 3 の span）は、dateLabel の代わりに幅の言い方を出す
  const epDate = ep.span ? `${ep.span}の世界` : (ep.dateLabel || '');
  const epClock = ep.span ? ep.span.replace(/紀元前/g, '前') : (ep.dateLabel || '').replace(/の世界$/, '').replace(/^紀元前/, '前').replace(/^西暦/, '');
  const stBadge = meta.status && meta.status !== '確認済み' ? statusBadge(meta.status) : '';
  // ---- 画面の中のクイズ：問題の一覧（gate＝その文を読み終えたところで出す） ----
  const QS = [];
  ep.segments.forEach((s, si) => {
    const segL = lines.map((l, i) => ({ l, i })).filter(x => x.l.si === si);
    if (s.kind === 'quiz') (s.questions || []).forEach((q, qi) => {
      const x = segL.find(x => x.l.li === q.line - 1);
      if (!x || !Array.isArray(q.choices) || !q.choices.length) return;
      QS.push({ key: `p-${si}-${qi}`, gate: x.i, kind: 'quiz', no: qi + 1, of: s.questions.length,
        prompt: x.l.text.replace(/^第[0-9０-９一二三四五六七八九十]+問[。．、：:\s]*/, ''), choices: q.choices, answer: q.answer, explain: q.explain || '' });
    });
    if (s.kind === 'quiztime' && segL.length) {
      const list = (s.quizIds || []).map((id, k) => ({ k, q: findQuiz(id) })).filter(x => x.q && Array.isArray(x.q.choices));
      list.forEach(({ k, q }, j) => QS.push({ key: `t-${si}-${k}`, gate: segL[segL.length - 1].i, kind: 'quiztime', no: j + 1, of: list.length,
        prompt: q.prompt, choices: q.choices, answer: q.answer, explain: q.explain || '' }));
    }
  });
  const qRes = {}; // この放送での答え（key → 正解か）
  const gateAt = i => QS.find(q => q.gate === i && !(q.key in qRes)) || null;
  const gift = souvenirOf(no, ep);
  const quizHtml = (s, si) => s.kind === 'quiz' ? '' : s.kind === 'quiztime' ? `<ol class="qt">${s.quizIds.map((id, k) => { const q = findQuiz(id); if (!q) return ''; return `<li class="qt-q" data-qid="${esc(id)}" data-key="t-${si}-${k}"><p class="qt-p">${k + 1}．${esc(q.prompt)}</p><div class="qt-c">${q.choices.map((c, ci) => `<button class="qc" type="button" data-ci="${ci}">${esc(c)}</button>`).join('')}</div><p class="qt-x" hidden></p></li>`; }).join('')}</ol>` : '';
  const lineHtml = (l, s) => {
    const qi = s.kind === 'quiz' ? (s.questions || []).findIndex(q => q.line === l.li + 1) : -1, q = qi >= 0 ? s.questions[qi] : null;
    const who = l.reporter ? `<span class="sl-who sl-live"><i>中継</i>${l.reporter.place ? `（${esc(l.reporter.place)}）` : ''}</span>`
      : l.speaker ? `<span class="sl-who">${esc(l.speaker.title)}${l.speaker.place ? `（${esc(l.speaker.place)}）` : ''}<small>架空のインタビュー</small></span>`
      : l.rank ? `<span class="sl-rk">${esc(l.rank)}位</span>` : '';
    const cls = l.reporter ? ' sl-rep' : l.speaker ? ` sl-guest${l.gi === 1 ? ' sl-g2' : ''}` : '';
    return `<p class="sl${cls}" data-n="${l.n}" tabindex="-1"><span class="sl-n">${l.n}</span><span class="sl-t">${who}${esc(l.text)}</span></p>` +
      (q ? `<div class="pq" data-n="${l.n}" data-key="p-${l.si}-${qi}">${q.choices.map((c, ci) => `<button class="qc" type="button" data-ci="${ci}" data-ans="${q.answer}">${esc(c)}</button>`).join('')}<p class="qt-x" hidden>${esc(q.explain || '')}</p></div>` : '');
  };
  const segHtml = ep.segments.map((s, si) => {
    const ls = lines.filter(l => l.si === si);
    const st = s.status && s.status !== '確認済み' ? statusBadge(s.status) : '';
    const src = (s.sources || []).map(id => srcAll[id]).filter(Boolean);
    const pc = photoOf(s, si);
    const credit = pc ? `<p class="seg-credit">写真：${esc(pc.title || pc.commonsFile || pc.file)}／${esc(pc.author || '作者不明')}／${esc(pc.license)}${pc.page ? `（<a href="${esc(pc.page)}" target="_blank" rel="noopener">ウィキメディア・コモンズ</a>）` : '（ウィキメディア・コモンズ）'}</p>` : '';
    const play = s.kind === 'fortune' ? '<span class="seg-play">遊びのコーナーです</span>' : '';
    return `<section class="seg seg-${s.kind}" data-si="${si}"><h2 class="seg-h">${esc(s.title || '')}${s.yearLabel ? `<small>${esc(s.yearLabel)}</small>` : ''}${st}${play}</h2>
      ${ls.map(l => lineHtml(l, s)).join('')}${quizHtml(s, si)}${credit}
      ${src.length ? `<details class="seg-src"><summary>出典</summary><ul>${src.map(x => `<li>${esc(x.site)}「${esc(x.title)}」${x.works ? `（${esc(x.works.join('・'))}）` : ''} <a href="${esc(x.url)}" target="_blank" rel="noopener">開く</a></li>`).join('')}</ul>${s.note ? `<p class="small muted">${esc(s.note)}</p>` : ''}</details>` : ''}</section>`;
  }).join('');
  render(`<div class="tvp">
    <div class="tvp-set"><div class="tvp-screen" id="tvs">
      <svg class="tvp-map" id="tvm" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><marker id="tvah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#b3261e"/></marker></defs>
        <rect class="sea" x="-360" y="-180" width="1080" height="540"/><path class="grat" d="${GRAT}"/><path class="land" d="${DB.land}"/><path class="border" d="${TV.borders}"/><g id="tvl"></g></svg>
      <div class="tv-img" id="tvImg" hidden><div class="tv-img-v"></div></div>
      <div class="tv-studio" id="tvStudio" aria-hidden="true"></div>
      <div class="tv-cast" id="tvCast" aria-hidden="true" hidden></div>
      <div class="tv-roll" id="tvRoll" hidden style="--roll-d:${Math.max(16, rollItems.length * 2.6).toFixed(1)}s"><div class="tv-roll-in"><b class="tv-roll-h">取材協力</b><ul>${rollItems.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="tv-roll-f">世界史ニュース速報</p></div></div>
      <div class="tv-news" id="tvNews" hidden>ニュース速報</div>
      <div class="tv-flash" aria-hidden="true"><span>ニュース速報</span></div>
      <div class="tv-card" id="tvCard" hidden></div>
      <div class="tv-quiz" id="tvQ" hidden role="group" aria-labelledby="tvQp"><span class="tq-k" id="tvQk"></span><p class="tq-p" id="tvQp" aria-live="polite"></p><ol class="tq-list" id="tvQl" aria-hidden="true"></ol><p class="tq-r" id="tvQr" aria-live="polite" hidden></p></div>
      <svg class="tv-sil" id="tvSil" viewBox="0 0 100 120" aria-hidden="true" hidden><defs><linearGradient id="silB" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#34493f"/><stop offset="1" stop-color="#121d18"/></linearGradient><radialGradient id="silH" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#3a5046"/><stop offset="1" stop-color="#16231d"/></radialGradient><linearGradient id="silN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1813"/><stop offset="1" stop-color="#1d2b24"/></linearGradient></defs><path d="M42.5 57h15l1.5 26h-18z" fill="url(#silN)"/><path d="M5 121c1-20 9-30 25-35l12-6h16l12 6c16 5 24 15 25 35z" fill="url(#silB)"/><path d="M42.5 77l7.5 20 7.5-20 4 2-7.5 25-4-4-4 4-7.5-25z" fill="#41574c"/><path d="M38 80l12 26-3 15h-8l-9-31z" fill="#1a2722" opacity=".9"/><path d="M62 80l-12 26 3 15h8l9-31z" fill="#0f1814" opacity=".9"/><path d="M30 92c4 2 6 6 6 10" fill="none" stroke="#0b130f" stroke-opacity=".6" stroke-width="1.2"/><path d="M70 92c-4 2-6 6-6 10" fill="none" stroke="#0b130f" stroke-opacity=".6" stroke-width="1.2"/><g class="ear"><ellipse cx="30.5" cy="44" rx="3.4" ry="5.8" fill="#22332b"/><ellipse cx="69.5" cy="44" rx="3.4" ry="5.8" fill="#16231d"/></g><path d="M50 17c11.5 0 20 8.5 20 22 0 14-8 26-20 26s-20-12-20-26c0-13.5 8.5-22 20-22z" fill="url(#silH)"/><path class="sil1" d="M29.5 40c-1-16 8.5-25 20.5-25s21 9 20.5 24c-2-6-5-9.5-8.5-10.5-6 3-17 3-24 0-4 2-6.5 6.5-8.5 11.5z" fill="#0d1612"/><path class="sil2" d="M30 39c0-16 8.5-24 20-24s20 8 20 24c0 12 2 26 6 36-5 3-12 2-16-2 2-8 3-18 2-27-2-9-6-13-12-14-6 1-10 5-12 14-1 9 0 19 2 27-4 4-11 5-16 2 4-10 6-24 6-36z" fill="#0d1612"/><g class="rimL" fill="none" stroke="#a9cbb9" stroke-linecap="round"><path d="M31.5 32c2-10 9-15 18-16" stroke-opacity=".55" stroke-width="1.4"/><path d="M8 116c1-14 8-24 22-29" stroke-opacity=".4" stroke-width="1.6"/></g><g class="rimR" fill="none" stroke="#a9cbb9" stroke-linecap="round"><path d="M68.5 32c-2-10-9-15-18-16" stroke-opacity=".55" stroke-width="1.4"/><path d="M92 116c-1-14-8-24-22-29" stroke-opacity=".4" stroke-width="1.6"/></g></svg>
      <div class="tv-tl"><div class="tv-clock" id="tvEra"><span class="ck-w" id="tvEraV"></span></div><div class="tv-place" id="tvPlace" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" fill="currentColor"/></svg><span id="tvPlaceT"></span></div></div>
      <div class="tv-tr"><div class="tv-seg" id="tvSeg"></div><div class="tv-live" id="tvLive" hidden><b>中継</b><span id="tvLiveP"></span></div><span class="tv-imgtag" id="tvImgTag" hidden></span><small class="tv-imgcr" id="tvImgCr" hidden></small></div>
      <div class="tv-bot">
        <div class="tv-band" id="tvBand" hidden><b>交通情報</b><span id="tvBandT"></span></div>
        <div class="tv-spk" id="tvSpk" hidden><b id="tvSpkName"></b><small>架空のインタビューです</small></div>
        <div class="tv-lower" id="tvLower"><span class="tv-tag" id="tvTag"></span><span class="tv-label" id="tvTelop"></span></div>
        <div class="tv-sub" id="tvSub"></div>
        <div class="tv-tick" id="tvTick"><span class="tv-bug"><span class="tv-bug-mark"></span>世界史速報</span><span class="tv-tick-w"><span id="tvTickT"></span></span></div>
      </div>
    </div></div>
    <div class="tvq-pad" id="tvQpad" hidden><div class="tq-c" id="tvQc"></div><div class="tq-a"><button type="button" class="tq-skip" id="tvQskip">答えを見る</button><button type="button" class="tq-next" id="tvQnext" hidden>つぎへ ›</button></div></div>
    <div class="tvp-script" id="scr">
      <div class="tvp-head"><span class="tvp-no">第${no}回${ep.type === 'special' ? '　特集' : ''}</span><span class="tvp-d">${esc(epDate)}</span>${stBadge}</div>
      ${ep.title ? `<h1 class="tvp-title">${esc(ep.title)}</h1>` : ''}
      ${segHtml}
      <div class="tvp-end" id="tvEnd" hidden></div>
    </div>
    <div class="tvp-ctrl">
      <button type="button" class="cb" id="cBack" aria-label="10秒戻る"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z" fill="currentColor"/></svg><span>10秒</span></button>
      <button type="button" class="cb cb-main" id="cPlay" aria-label="再生"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path id="cPlayIcon" d="M8 5v14l11-7z" fill="currentColor"/></svg></button>
      <label class="cb cb-rate"><span class="vh">速さ</span><select id="cRate">${[0.8, 1, 1.25, 1.5].map(r => `<option value="${r}" ${+set.rate === r ? 'selected' : ''}>${r}倍</option>`).join('')}</select></label>
      <button type="button" class="cb" id="cSnd" aria-pressed="${set.sound ? 'true' : 'false'}" aria-label="効果音"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path id="cSndW" d="${set.sound ? 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12' : 'M16 9l5 6M21 9l-5 6'}" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg></button>
      <span class="cb-pos" id="cPos">1/${lines.length}</span>
    </div></div>`);
  document.body.classList.add('tv-mode');
  setBack(() => { player.stop(); go('#/'); });
  const tvs = document.getElementById('tvs'), svg = document.getElementById('tvm'), layer = document.getElementById('tvl');
  // 画面が隠れて幅や高さが0のときは、ふつうの形として計算する
  const aspect = () => (tvs.clientWidth > 1 && tvs.clientHeight > 1) ? tvs.clientWidth / tvs.clientHeight : 16 / 9;
  let curView = WORLD, raf = 0, curSeg = -1;
  const setVB = v => svg.setAttribute('viewBox', viewBox(v).map(n => n.toFixed(3)).join(' '));
  setVB(fitAspect(WORLD, aspect()));
  const flyTo = (target, after) => {
    cancelAnimationFrame(raf);
    const to = fitAspect(target, aspect()), from = fitAspect(curView, aspect());
    curView = target;
    if (motionReduced()) { setVB(to); after && after(); return; }
    const D = 1300, t0 = performance.now();
    const fw = from[2] - from[0], tw = to[2] - to[0];
    const fc = [(from[0] + from[2]) / 2, (from[1] + from[3]) / 2], tc = [(to[0] + to[2]) / 2, (to[1] + to[3]) / 2];
    const ar = (to[3] - to[1]) / tw;
    const tick = now => {
      if (!svg.isConnected) return;
      const t = Math.min(1, (now - t0) / D), k = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const w = fw * Math.pow(tw / fw, k), h = w * ar, cx = fc[0] + (tc[0] - fc[0]) * k, cy = fc[1] + (tc[1] - fc[1]) * k;
      setVB([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]);
      if (t < 1) raf = requestAnimationFrame(tick); else after && after();
    };
    raf = requestAnimationFrame(tick);
  };
  new ResizeObserver(() => { if (tvs.clientWidth > 1 && tvs.clientHeight > 1) setVB(fitAspect(curView, aspect())); }).observe(tvs);
  const SEGNAME = { opening: 'オープニング', recap: '前回のおさらい', top: 'トップニュース', local: '各地のニュース', bulletin: 'ニュース速報', cm: 'CM', link: '解説　つながり', japan: 'そのころ日本では', quiz: 'プレゼントクイズ', fortune: 'きょうの運勢', preview: '明日の予告', special: '特集', review: '今週の振り返り', quiztime: 'クイズ大会', sponsor: '提供', traffic: '交易路の交通情報', market: 'きょうの相場' };
  const NEWSK = new Set(['top', 'local', 'bulletin', 'japan', 'special']);
  const imgOK = {};
  const tryImg = (src) => imgOK[src] ??= new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth > 0); im.onerror = () => res(false); im.src = src; });
  const nextLabel = (si) => {
    for (let k = si + 1; k < ep.segments.length; k++) {
      const n = ep.segments[k];
      if (n.kind === 'bulletin') continue; // 速報は予告しない
      if (NEWSK.has(n.kind)) return `次のニュース　${n.telop || ''}`;
      if (n.kind === 'cm' || n.kind === 'sponsor') continue; // 提供は予告しない
      return `このあと　${SEGNAME[n.kind] || n.title || ''}${n.kind === 'link' && n.telop ? '：' + n.telop : ''}`;
    }
    return 'このあと　また明日';
  };
  const lineupOf = () => ep.segments.filter(s => NEWSK.has(s.kind) && s.kind !== 'bulletin').map(s => s.telop).filter(Boolean);
  const $id = id => document.getElementById(id);
  const card = $id('tvCard'), low = $id('tvLower'), studio = $id('tvStudio'), roll = $id('tvRoll'), im = $id('tvImg');
  const cast = makeCaster($id('tvCast'), CST, motionReduced), crew = castOf(CST, no);
  // ---- 写真・絵・場面の絵（優先：写真 → 絵 → 場面の絵 → 地図だけ） ----
  const VISK = new Set(['top', 'local', 'japan', 'special', 'bulletin']);
  // 引きの地図 → 現場へ寄る（2026-12-22 本人の指示）
  const ZOOMK = new Set(['top', 'local', 'japan', 'special', 'traffic', 'market']);
  let zoomPending = null, zoomTimer = 0;
  const wideOf = v => {
    const cx = (v[0] + v[2]) / 2, cy = (v[1] + v[3]) / 2, w = Math.abs(v[2] - v[0]) || 10, h = Math.abs(v[3] - v[1]) || 6;
    const W = Math.min(260, Math.max(w * 3.5, 60)), H = Math.min(120, Math.max(h * 3.5, 34));
    const y0 = Math.max(-58, cy - H / 2), y1 = Math.min(80, y0 + H);
    return [cx - W / 2, y1 - H, cx + W / 2, y1];
  };
  const zoomIn = si => {
    if (!zoomPending || zoomPending.si !== si || curSeg !== si) return;
    const t = zoomPending.target; zoomPending = null; clearTimeout(zoomTimer);
    const sg = ep.segments[si], mm = sg.map;
    flyTo(t, () => { if (mm && curSeg === si) layer.innerHTML = mapLayers(mm, era, viewBox(fitAspect(curView, aspect()))); });
  };
  const visualOf = async (s, si) => {
    const cands = [];
    const p = PH[`${no}-${si}`];
    if (p && p.file) cands.push({ ...p, type: 'photo', src: p.file });
    if (s.photo && s.photo.src) cands.push({ ...s.photo, type: 'photo' });
    const own = SEGIMG[`${no}-${si}`];
    if (own && own.file) cands.push({ type: 'image', src: own.file });
    const reg = s.image && IMG[s.image];
    if (reg && reg.file) cands.push({ type: 'image', src: reg.file });
    for (const c of cands) if (await tryImg(c.src)) return c;
    const sid = SCN[`${no}-${si}`];
    if (sid && TV.sceneMod && TV.sceneMod.sceneSvg) { try { const svg = TV.sceneMod.sceneSvg(sid); if (svg) return { type: 'scene', svg }; } catch { /* 場面の絵が作れないときは地図だけ */ } }
    return null;
  };
  const credit = v => v.type === 'photo' ? `写真：${v.author || '作者不明'}／${v.license || ''}／ウィキメディア・コモンズ` : '';
  const visHtml = v => v.type === 'scene' ? `<div class="tv-scene">${v.svg}</div>` : `<img src="${esc(v.src)}" alt="${esc(v.title || '')}">`;
  const showVisual = v => {
    im.querySelector('.tv-img-v').innerHTML = visHtml(v);
    im.hidden = false; void im.offsetWidth; im.classList.add('on');
    const tag = $id('tvImgTag'), cr = $id('tvImgCr');
    tag.textContent = v.type === 'photo' ? '写真' : 'イメージ'; tag.hidden = false;
    cr.textContent = credit(v).replace(/^写真：/, ''); cr.hidden = v.type !== 'photo';
  };
  const hideVisual = (now = false) => { im.classList.remove('on'); if (now) im.hidden = true; $id('tvImgTag').hidden = true; $id('tvImgCr').hidden = true; };
  // ---- スタジオ ----
  const STUDIO_FULL = new Set(['opening', 'recap', 'review', 'preview', 'quiz', 'quiztime', 'fortune']);
  const STUDIO_HEAD = new Set(['top', 'local', 'japan', 'special']);
  let studioTimer = 0;
  const studioOn = (on, opts) => { clearTimeout(studioTimer); if (on && opts) studio.innerHTML = studioSvg(opts); studio.classList.toggle('on', !!on); };
  const studioOpts = s => s.kind === 'opening' ? { mode: 'opening', title: epClock, sub: 'きょうの世界' }
    : s.kind === 'preview' ? { mode: 'ending', title: s.telop || 'また明日', sub: '明日の予告' }
    : STUDIO_HEAD.has(s.kind) ? { mode: 'news', title: s.telop || '', sub: SEGNAME[s.kind] }
    : { mode: 'talk', title: s.telop || SEGNAME[s.kind] || '', sub: SEGNAME[s.kind] || '' };
  // ---- キャスター（画像生成で作った架空の人物）。女性がメイン、男性は「つながり」と「そのころ日本では」、特集は2人で交互 ----
  // 話すだけの場面は「寄り」、見出しや絵を見せる場面は「引き」（右の壁に重ねる）、地図やカードを大きく見せる場面は小さな枠。
  // 絵が届いていないキャスターは映さず、今までのスタジオのシルエットで代用する。
  const castMode = (s, L) => {
    if (!L || !L.who || L.speaker || L.reporter || s.kind === 'cm') return 'off';
    const k = s.kind, li = L.li;
    if (k === 'opening') return li < 2 ? 'close' : 'pip';
    if (k === 'recap' || k === 'review') return li < 1 ? 'close' : 'wide';
    if (k === 'preview') return 'wide';
    if (k === 'quiz' || k === 'quiztime') return 'close';
    if (k === 'link') return li < 1 ? 'close' : 'pip';
    if (STUDIO_HEAD.has(k)) return li < 1 ? 'close' : li < 2 ? 'wide' : 'pip';
    return 'pip'; // 提供・相場・運勢・交通情報・速報
  };
  const castClass = (on, m) => { ['close', 'wide', 'pip'].forEach(k => tvs.classList.toggle('cast-' + k, !!on && m === k)); };
  const setCast = (s, L, force) => {
    const m = force || castMode(s, L), id = L && L.who === 'm' ? crew.m : crew.f;
    const wall = (s.kind === 'preview' && !roll.hidden) ? null : { title: s.telop || SEGNAME[s.kind] || '', sub: SEGNAME[s.kind] || '' };
    const on = cast.show(id, m, wall);
    castClass(on, m);
    // 写真風のキャスターを映すときは、スタジオのシルエットを重ねて出さない（小さな枠のときは後ろに地図を見せる）
    if (on) { clearTimeout(studioTimer); studio.classList.remove('on'); }
  };
  // ---- 年代の表示（朝の番組の時刻表示のように。数字は大きく、変わるときはめくる） ----
  let clockCur = null;
  const setEra = t => {
    if (t === clockCur) return;
    const first = clockCur === null; clockCur = t;
    $id('tvEra').classList.toggle('ck-long', textEm(t) > 8.5); // 「630年代から640年代」のような幅の言い方は小さめに
    const box = $id('tvEraV'), nv = document.createElement('span');
    nv.className = 'ck-v'; nv.innerHTML = esc(t).replace(/\d[\d,]*/g, d => `<b>${d}</b>`);
    if (first || motionReduced()) { box.replaceChildren(nv); return; }
    [...box.children].forEach(o => { o.classList.remove('in'); o.classList.add('out'); setTimeout(() => o.remove(), 650); });
    nv.classList.add('in'); box.appendChild(nv);
  };
  // ---- 下の2段のテロップ（小見出し＋大見出し） ----
  const MINI = { traffic: '交通情報', market: '相場' };
  const SMALL = { sponsor: '提供', opening: 'きょうの放送', recap: '前回のおさらい', link: '解説', preview: '明日の予告', review: '今週の振り返り', quiz: 'プレゼントクイズ', quiztime: 'クイズ大会', fortune: 'きょうの運勢', cm: 'CM' };
  const smallOf = s => {
    if (s.kind === 'bulletin') return ['速報', s.yearLabel].filter(Boolean).join('　');
    if (NEWSK.has(s.kind)) return [s.region ? region(s.region).name : SEGNAME[s.kind], s.yearLabel].filter(Boolean).join('　');
    if (MINI[s.kind]) return [MINI[s.kind], s.yearLabel].filter(Boolean).join('　');
    return SMALL[s.kind] || '';
  };
  const setLower = s => {
    let big = s.telop || '', small = smallOf(s);
    if (!big) { big = small; small = ''; }
    // 同じ言葉を二重に出さない（小見出しと大見出し、右上のコーナー名と大見出し）
    if (small === big) small = '';
    const dupCorner = !small && big === (SEGNAME[s.kind] || '');
    $id('tvTag').textContent = small; $id('tvTag').hidden = !small;
    $id('tvTelop').textContent = big;
    low.dataset.empty = big && !dupCorner ? '' : '1';
  };
  const syncLower = () => low.classList.toggle('off', !card.hidden || low.dataset.empty === '1');
  const cmCard = (s, v) => {
    const t = s.card ? s.card.title : (s.telop || '');
    if (v) return ['tv-card cm photo', `<span class="tc-k">CM</span>${visHtml(v)}<b>${esc(t)}</b>${s.card && s.card.sub ? `<span class="tc-sub">${esc(s.card.sub)}</span>` : ''}<small class="tc-cr">${v.type === 'photo' ? esc(credit(v)) : 'イメージ'}</small>`];
    if (s.card) return ['tv-card cm', `<span class="tc-k">CM</span><b>${esc(s.card.title)}</b><span>${esc(s.card.sub || '')}</span><small>${esc(s.card.body || '')}</small>`];
    return null;
  };
  const cardHtml = (s, si) => {
    if (s.kind === 'opening') {
      const L = s.lineup || lineupOf();
      return L.length ? ['tv-card lineup', `<span class="tc-k">きょうのラインナップ</span><ol>${L.map(t => `<li>${esc(t)}</li>`).join('')}</ol>`] : null;
    }
    if (s.kind === 'cm') { const p = photoOf(s, si); return cmCard(s, p && (p.src || p.file) ? { ...p, type: 'photo', src: p.src || p.file } : null); }
    if (s.kind === 'quiz' || s.kind === 'quiztime') return ['tv-card quiz', `<span class="tc-k">${s.kind === 'quiz' ? 'プレゼントクイズ' : 'クイズ大会'}</span><b>問題が出たら、4色のボタンで答えてください</b>`];
    if (s.kind === 'sponsor') {
      const L = (s.sponsors || []).filter(Boolean);
      return ['tv-card sponsor', `<span class="tc-k">提供</span>${L.length ? `<ul class="tc-sp">${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`];
    }
    if (s.kind === 'market') {
      const pl = s.place && s.place.name;
      return ['tv-card market', `<span class="tc-k">きょうの相場</span><b class="tc-mk">${esc(s.telop || s.title || '')}</b>${pl || s.yearLabel ? `<span class="tc-mp">${esc([pl, s.yearLabel].filter(Boolean).join('　'))}</span>` : ''}`];
    }
    if (s.kind === 'fortune' && s.fortune && Array.isArray(s.fortune.ranking) && s.fortune.ranking.length) {
      const f = s.fortune, R = f.ranking.slice().sort((a, b) => (+a.rank || 0) - (+b.rank || 0));
      const lucky = f.item || f.place ? `<div class="tc-lk">${f.item ? `<span class="tc-f"><em>ラッキーアイテム</em><b>${esc(f.item)}</b>${f.itemWhy ? `<small>${esc(f.itemWhy)}</small>` : ''}</span>` : ''}${f.place ? `<span class="tc-f"><em>ラッキープレイス</em><b>${esc(f.place)}</b>${f.placeWhy ? `<small>${esc(f.placeWhy)}</small>` : ''}</span>` : ''}</div>` : '';
      return ['tv-card fortune rk', `<span class="tc-k">きょうの運勢ランキング</span><small class="tc-play">遊びのコーナーです</small><ol class="tc-rk">${R.map(r => `<li data-rank="${esc(r.rank)}"><em>${esc(r.rank)}位</em><b>${esc(r.who)}</b><small>${esc(r.why || '')}</small></li>`).join('')}</ol>${lucky}`];
    }
    if (s.kind === 'fortune' && s.fortune && s.fortune.types) { return ['tv-card fortune bt', `<span class="tc-k">きょうの運勢</span><small class="tc-play">遊びのコーナーです</small><div class="tc-btg">` + s.fortune.types.map(t => `<span class="tc-bt"><em>${esc(t.type)}型</em><b>${esc(t.luck)}</b><small>アイテム：${esc(t.item)}／プレイス：${esc(t.place)}</small><small class="tc-why">${esc(t.why)}</small></span>`).join('') + '</div>']; }
    if (s.kind === 'fortune' && s.fortune) { const f = s.fortune; return ['tv-card fortune', `<span class="tc-k">きょうの運勢</span><small class="tc-play">遊びのコーナーです</small><span class="tc-f"><em>ラッキーアイテム</em><b>${esc(f.item)}</b><small>${esc(f.itemWhy || '')}</small></span><span class="tc-f"><em>ラッキープレイス</em><b>${esc(f.place)}</b><small>${esc(f.placeWhy || '')}</small></span>`]; }
    return null;
  };
  // ラインナップは項目の数や長さで高さが変わるので、パネルに収まるまで文字を小さくする（キャスターの小窓で幅が変わったときもやり直す）
  const fitCard = () => {
    if (card.hidden || !card.classList.contains('lineup')) return;
    const ol = card.querySelector('ol'); if (!ol) return;
    ol.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(ol).fontSize) || 14;
    for (let i = 0; i < 40 && card.scrollHeight > card.clientHeight + 1 && fs > 9; i++) { fs -= 0.5; ol.style.fontSize = fs + 'px'; }
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => fitCard()).observe(card);
  const setCard = ch => { if (ch) { card.hidden = false; card.className = ch[0]; card.innerHTML = ch[1]; } else card.hidden = true; tvs.classList.toggle('has-card', !card.hidden); syncLower(); (typeof requestAnimationFrame === 'function' ? requestAnimationFrame : setTimeout)(fitCard); };
  let lastKind = '', segCard = null;
  const showSeg = (si) => {
    if (si === curSeg) {
      // 一時停止のあとオープニングの途中から再開したときは、曲をもう一度流す
      if (player.playing && ep.segments[si].kind === 'opening' && !sound.bgm) return sound.bgmStart();
      return 0;
    }
    curSeg = si;
    const s = ep.segments[si];
    const m = s.map || null;
    $id('tvSeg').textContent = SEGNAME[s.kind] || s.title || '';
    setLower(s);
    $id('tvTickT').textContent = nextLabel(si);
    $id('tvNews').hidden = s.kind !== 'bulletin';
    // 交易路の交通情報は、地図の上に「交通情報」の帯
    $id('tvBand').hidden = s.kind !== 'traffic'; $id('tvBandT').textContent = s.kind === 'traffic' ? ((s.place && s.place.name) || s.telop || '') : '';
    tvs.classList.toggle('is-bul', s.kind === 'bulletin');
    low.classList.toggle('news', s.kind === 'bulletin'); low.classList.toggle('big', NEWSK.has(s.kind)); low.classList.remove('in'); void low.offsetWidth; low.classList.add('in');
    setEra(s.yearLabel || epClock);
    const pl = $id('tvPlace'); $id('tvPlaceT').textContent = (s.place && s.place.name) || ''; pl.hidden = !(s.place && s.place.name);
    // カード（オープニングのラインナップは、あいさつのあとに出す）
    segCard = cardHtml(s, si);
    setCard(s.kind === 'opening' ? null : segCard);
    if (s.kind === 'cm') visualOf(s, si).then(v => { const img = card.querySelector('img'); if (v && curSeg === si && !(img && v.src && img.getAttribute('src') === v.src)) setCard(cmCard(s, v)); });
    // 写真・絵（区切りの頭の2文の間だけ）
    hideVisual(true);
    if (VISK.has(s.kind)) visualOf(s, si).then(v => { if (v && curSeg === si && curLi < 2) showVisual(v); });
    // スタジオ
    if (STUDIO_FULL.has(s.kind) || s.kind === 'link') studioOn(true, studioOpts(s));
    else if (STUDIO_HEAD.has(s.kind)) { studioOn(true, studioOpts(s)); studioTimer = setTimeout(() => studio.classList.remove('on'), motionReduced() ? 1200 : 1700); }
    else studioOn(false);
    roll.hidden = s.kind !== 'preview' || !rollItems.length;
    layer.innerHTML = '';
    const draw = () => { if (m) { const vb = viewBox(fitAspect(curView, aspect())); layer.innerHTML = mapLayers(m, era, vb); } };
    const go2 = () => {
      if (!(m && m.view)) { draw(); return; }
      if (m.view === 'world' || !ZOOMK.has(s.kind) || !Array.isArray(m.view)) { zoomPending = null; flyTo(m.view === 'world' ? WORLD : m.view, draw); return; }
      // ニュースは、まず引きの地図で場所を示し、そのあと現場へ寄る
      zoomPending = { si, target: m.view };
      flyTo(wideOf(m.view), () => { draw(); clearTimeout(zoomTimer); zoomTimer = setTimeout(() => { if (curSeg === si && !im.classList.contains('on')) zoomIn(si); }, 1400); });
    };
    // 音（再生中だけ鳴らす）。オープニングは曲、ほかは短いジングル
    let lead = 0;
    if (s.kind !== 'opening') sound.bgmStop(1.5);
    if (player.playing) {
      if (s.kind === 'bulletin') { sound.bulletin(); lead = 1.4; }
      else if (s.kind === 'opening') lead = sound.bgmStart();
      else if (s.kind === 'sponsor') lead = 0; // 提供は静かに（CMの入りの音は、このあとのCMで鳴る）
      else if (s.kind === 'cm' && lastKind !== 'cm') lead = sound.jingle('cmIn');
      else if (s.kind !== 'cm' && lastKind === 'cm') lead = sound.jingle('cmOut');
      else if (MINI[s.kind]) lead = sound.jingle('cornerShort');
      else if (s.kind !== 'cm') lead = sound.jingle('corner');
    }
    lastKind = s.kind;
    if (s.kind === 'bulletin') {
      tvs.classList.remove('flash'); void tvs.offsetWidth; tvs.classList.add('flash');
      setTimeout(go2, motionReduced() ? 0 : 1100);
    } else go2();
    return lead;
  };
  // 原稿の強調
  const scr = $id('scr');
  let curLi = 0;
  const mark = (i) => {
    scr.querySelectorAll('.sl.on').forEach(e => e.classList.remove('on'));
    const L = lines[i];
    const el = scr.querySelector(`.sl[data-n="${L.n}"]`);
    if (el) { el.classList.add('on'); el.scrollIntoView({ block: 'center', behavior: motionReduced() ? 'auto' : 'smooth' }); }
    $id('cPos').textContent = `${i + 1}/${lines.length}`;
    curLi = L.li;
    const lead = showSeg(L.si);
    const s = ep.segments[L.si];
    // 中継の間は、その区切りの写真・絵・場面の絵を出したままにする
    if (L.reporter) {
      if (s.kind !== 'link') studio.classList.remove('on');
      if (!im.classList.contains('on')) visualOf(s, L.si).then(v => { if (v && curSeg === L.si && lines[player.i] === L && !im.classList.contains('on')) showVisual(v); });
    } else if (L.li >= 2) { const had = im.classList.contains('on'); hideVisual(); if (zoomPending && zoomPending.si === L.si) { clearTimeout(zoomTimer); zoomTimer = setTimeout(() => zoomIn(L.si), had || cast.mode !== 'off' ? 700 : 0); } }
    if (s.kind === 'link') studio.classList.toggle('on', L.li < 1);
    setCast(s, L);
    if (s.kind === 'opening') setCard(L.li >= 2 ? segCard : null);
    // 横向きの全画面で出す字幕
    $id('tvSub').textContent = (L.reporter ? `中継${L.reporter.place ? '（' + L.reporter.place + '）' : ''}：` : L.speaker ? `${L.speaker.title}：` : '') + L.text;
    const spk = $id('tvSpk'), sil = $id('tvSil');
    if (L.speaker) { $id('tvSpkName').textContent = `${L.speaker.title}${L.speaker.place ? '（' + L.speaker.place + '）' : ''}`; spk.hidden = false; sil.hidden = false; }
    else { spk.hidden = true; sil.hidden = true; }
    // 街の声の2人目は、名前の枠の色とシルエットの形・向きを変える
    spk.classList.toggle('g2', L.gi === 1); sil.classList.toggle('alt', L.gi === 1);
    // 中継の枠（右上に赤い「中継」、その下に地名）
    const live = $id('tvLive');
    if (L.reporter) { $id('tvLiveP').textContent = L.reporter.place || (s.place && s.place.name) || ''; live.hidden = false; }
    else live.hidden = true;
    tvs.classList.toggle('is-live', !!L.reporter);
    // 運勢ランキング：読んでいる順位を強調。順位を読み終えたあとはラッキーアイテムとプレイスを強調
    if (s.kind === 'fortune' && card.classList.contains('rk')) {
      const segL = lines.filter(x => x.si === L.si), lastR = Math.max(-1, ...segL.filter(x => x.rank != null).map(x => x.li));
      card.querySelectorAll('.tc-rk li').forEach(li => li.classList.toggle('on', L.rank != null && li.dataset.rank === String(L.rank)));
      const lk = card.querySelector('.tc-lk'); if (lk) lk.classList.toggle('on', L.rank == null && lastR >= 0 && L.li > lastR);
    }
    return lead;
  };
  // ---- 画面の中のクイズ（4色のボタン。答えるまで先へ進まない） ----
  const QCOL = ['blue', 'red', 'green', 'yellow'], QMARK = ['A', 'B', 'C', 'D'], QCNAME = ['青', '赤', '緑', '黄'];
  const tq = $id('tvQ'), pad = $id('tvQpad');
  let qShown = null, qTimer = 0;
  const qResultHtml = (q) => {
    const ok = qRes[q.key], a = q.choices[q.answer] ?? '';
    return `<b class="tq-ox ${ok ? 'ok' : 'ng'}"><span aria-hidden="true">${ok ? '○' : '×'}</span>${ok ? '正解！' : '不正解'}</b>` +
      `<span class="tq-ans">正解は ${QMARK[q.answer] || ''}（${QCNAME[q.answer] || ''}）${esc(a)}</span>` + (q.explain ? `<small class="tq-ex">${esc(q.explain)}</small>` : '');
  };
  const paintQ = (q) => {
    const done = q.key in qRes;
    pad.querySelectorAll('.tq-b').forEach(b => {
      const ci = +b.dataset.ci; b.disabled = done;
      b.classList.toggle('is-correct', done && ci === q.answer);
      b.classList.toggle('is-wrong', done && ci === q.picked && ci !== q.answer);
      b.classList.toggle('is-dim', done && ci !== q.answer && ci !== q.picked);
    });
    const r = $id('tvQr'); r.hidden = !done; r.innerHTML = done ? qResultHtml(q) : '';
    tq.classList.toggle('done', done);
    $id('tvQskip').hidden = done; $id('tvQnext').hidden = !done;
  };
  const showQ = (q) => {
    clearTimeout(qTimer);
    qShown = q; player.hold = q;
    $id('tvQk').textContent = `${q.kind === 'quiz' ? 'プレゼントクイズ' : 'クイズ大会'}　第${q.no}問${q.of > 1 ? `／全${q.of}問` : ''}`;
    $id('tvQp').textContent = q.prompt;
    $id('tvQl').innerHTML = q.choices.map((c, ci) => `<li class="tq-${QCOL[ci % 4]}"><i>${QMARK[ci] || ci + 1}</i>${esc(c)}</li>`).join('');
    $id('tvQc').innerHTML = q.choices.map((c, ci) => `<button type="button" class="tq-b tq-${QCOL[ci % 4]}" data-ci="${ci}" aria-label="${QMARK[ci] || ''}（${QCNAME[ci % 4]}）${esc(c)}"><i aria-hidden="true">${QMARK[ci] || ci + 1}</i><span>${esc(c)}</span></button>`).join('');
    tq.hidden = false; pad.hidden = false; tvs.classList.add('is-quiz'); document.body.classList.add('tv-quiz-on');
    paintQ(q);
    if (!(q.key in qRes)) setTimeout(() => { const b = pad.querySelector('.tq-b'); if (b && qShown === q) b.focus({ preventScroll: true }); }, 0);
  };
  const hideQ = () => {
    clearTimeout(qTimer); qShown = null; player.hold = null;
    tq.hidden = true; pad.hidden = true; tvs.classList.remove('is-quiz'); document.body.classList.remove('tv-quiz-on');
  };
  // 答え（ci = -1 は「答えを見る」で、不正解の扱い）
  const answerQ = (q, ci) => {
    if (q.key in qRes) return;
    const ok = ci === q.answer; qRes[q.key] = ok; q.picked = ci;
    ok ? sound.correct() : sound.wrong();
    const box = scr.querySelector(`[data-key="${q.key}"]`);
    if (box) {
      box.dataset.done = 1;
      box.querySelectorAll('.qc').forEach(x => { x.disabled = true; if (+x.dataset.ci === q.answer) x.classList.add('is-correct'); else if (+x.dataset.ci === ci) x.classList.add('is-wrong'); });
      const x = box.querySelector('.qt-x'); if (x) { x.hidden = false; x.textContent = `${ok ? '正解' : '不正解'}。${q.explain || ''}`; }
    }
    if (Object.keys(qRes).length === QS.length) lastAward = award();
    if (qShown === q) {
      paintQ(q);
      if (lastAward && lastAward.tier && Object.keys(qRes).length === QS.length) $id('tvQr').insertAdjacentHTML('beforeend', `<span class="tq-gift sv-${lastAward.tier}">記念品：${esc(lastAward.item)}（${TIER[lastAward.tier].name}）</span>`);
      $id('tvQnext').focus({ preventScroll: true });
      if (player.hold === q && player.playing) qTimer = setTimeout(() => contQ(q), player.qwait(q) * 1000);
    }
  };
  // 答えたあと、続きへ（同じ所にまだ問題があれば、それを出す）
  const contQ = (q) => {
    if (q && player.hold !== q) return;
    hideQ();
    if (player.playing) player.next();
    else { const n = gateAt(player.i); if (n) showQ(n); }
  };
  // 記念品
  let lastAward = null;
  const award = () => {
    const total = QS.length; if (!total) return null;
    const n = Object.values(qRes).filter(Boolean).length;
    const tier = n === total ? 'gold' : n * 2 >= total ? 'silver' : n >= 1 ? 'bronze' : null;
    if (!tier) return { tier: null, n, total, kept: store.data.souvenirs[no] || null };
    const sv = store.data.souvenirs, old = sv[no];
    const better = !old || TIER[tier].rank > (TIER[old.tier]?.rank || 0) || (old.tier === tier && n > (old.score || 0));
    if (better) { sv[no] = { tier, item: gift, score: n, total, era: meta.era, date: todayStr() }; store.save(); }
    return { tier, item: gift, n, total, better, kept: better ? null : old };
  };
  pad.addEventListener('click', e => {
    const b = e.target.closest('.tq-b'), q = qShown; if (!q) return;
    if (b) return answerQ(q, +b.dataset.ci);
    if (e.target.closest('#tvQskip')) return answerQ(q, -1);
    if (e.target.closest('#tvQnext')) return contQ(q);
  });
  // 読み上げの仕組み：音声ファイル → 端末の読み上げ → 文字だけ
  const hasTTS = 'speechSynthesis' in window;
  const player = {
    i: 0, playing: false, ended: false, audio: null, timer: 0, poll: 0, token: 0, startedAt: 0, cancelledAt: 0,
    missing: new Set(), noAudio: null, unlocked: false, hold: null,
    rate() { return +document.getElementById('cRate').value || 1; },
    // 答えたあと、正解と解説を見せておく長さ（秒）
    qwait(q) { return Math.max(2.8, (q.explain || '').length / 9 + 1.5) / this.rate(); },
    est(i) { return Math.max(1.5, lines[i].yomi.replace(/\s/g, '').length / 7.5) / this.rate(); },
    stopOut() {
      this.token++; clearTimeout(this.timer); clearInterval(this.poll);
      if (this.audio) { this.audio.onended = this.audio.onerror = null; this.audio.pause(); this.audio = null; }
      if (hasTTS && (speechSynthesis.speaking || speechSynthesis.pending)) { speechSynthesis.cancel(); this.cancelledAt = performance.now(); }
      cast.talk(false);
    },
    say(i, offset = 0) {
      if (qShown) hideQ();
      this.stopOut(); const tk = this.token; this.i = i; this.ended = false; this.startedAt = performance.now();
      const lead = (this.playing ? mark(i) : (mark(i), 0)) * 1000;
      const L = lines[i];
      let fin = false;
      const done = () => { if (fin || tk !== this.token) return; fin = true; cast.talk(false); clearInterval(this.poll); clearTimeout(this.timer); if (this.playing) this.next(); };
      const talkOn = () => { if (tk === this.token && !fin) cast.talk(true); };
      const byTimer = () => { if (this.playing) talkOn(); this.timer = setTimeout(done, this.est(i) * 1000); };
      const tts = () => {
        if (tk !== this.token) return;
        if (set.voiceMode === 'text' || !hasTTS) return byTimer();
        const u = new SpeechSynthesisUtterance(L.yomi.replace(/\s+/g, ''));
        const vt = voiceTune(VOICE[L.voice] !== undefined ? L.voice : 'anchor');
        u.lang = 'ja-JP'; u.rate = this.rate() * vt.rate; if (vt.voice) u.voice = vt.voice;
        if (vt.pitch !== 1) u.pitch = vt.pitch;
        u.snqRole = L.voice; // 点検用（どの役の声で読んだか）
        u.onend = done;
        u.onstart = talkOn;
        u.onerror = (e) => { if (tk === this.token && e.error !== 'interrupted' && e.error !== 'canceled') byTimer(); };
        const go = () => {
          if (tk !== this.token) return;
          speechSynthesis.resume(); speechSynthesis.speak(u);
          // 読み終わりの知らせが来ない端末のための見張り
          let seen = false; const t0 = performance.now();
          this.poll = setInterval(() => {
            if (tk !== this.token) return clearInterval(this.poll);
            if (speechSynthesis.speaking) seen = true;
            else if ((seen && performance.now() - t0 > 600) || performance.now() - t0 > this.est(i) * 2000 + 4000) done();
          }, 400);
        };
        // 直前に止めた直後の speak は無視される端末があるので、少し待つ
        const wait = Math.max(120 - (performance.now() - this.cancelledAt), lead - (performance.now() - this.startedAt));
        wait > 0 ? setTimeout(go, wait) : go();
      };
      if (set.voiceMode !== 'auto' || this.noAudio === true || this.missing.has(L.n)) return tts();
      let fell = false;
      const fallback = () => { if (fell) return; fell = true; this.missing.add(L.n); if (this.audio === a) { this.audio.onended = this.audio.onerror = null; this.audio = null; } tts(); };
      const a = new Audio(`audio/${pad3(no)}-${pad3(L.n)}.mp3`);
      this.audio = a; a.playbackRate = this.rate();
      a.onended = done;
      a.onplay = talkOn;
      a.onerror = fallback;
      a.onloadedmetadata = () => { if (offset) a.currentTime = Math.min(offset, a.duration - 0.2); };
      const startA = () => { if (tk === this.token) a.play().catch(fallback); };
      lead > 0 ? setTimeout(startA, lead) : startA();
    },
    next() {
      // 読み終えた文に問題があれば、答えるまでここで止まる
      const g = gateAt(this.i); if (g) { this.stopOut(); showQ(g); return; }
      if (this.i + 1 >= lines.length) { this.playing = false; this.ended = true; this.icon(); finish(); return; }
      this.say(this.i + 1);
    },
    play() {
      sound.ensure();
      // iPhone では、最初の読み上げをボタンを押した瞬間に始めないと声が出ないので、空の文で解錠する
      if (hasTTS && !this.unlocked && set.voiceMode !== 'text') { const u = new SpeechSynthesisUtterance(''); u.volume = 0; speechSynthesis.speak(u); this.unlocked = true; this.cancelledAt = performance.now(); }
      if (this.hold) { const q = this.hold; this.playing = true; this.icon(); if (q.key in qRes) contQ(q); return; }
      if (this.ended) { this.i = 0; document.getElementById('tvEnd').hidden = true; }
      this.playing = true; this.icon(); this.say(this.i);
    },
    pause() { this.playing = false; clearTimeout(qTimer); this.stopOut(); sound.bgmStop(0.4); this.icon(); },
    stop() { this.playing = false; wake.set(false); clearTimeout(qTimer); this.stopOut(); sound.bgmStop(0.2); document.body.classList.remove('tv-mode'); },
    back10() {
      if (this.audio && this.audio.currentTime >= 10) { this.audio.currentTime -= 10; return; }
      let acc = this.audio ? this.audio.currentTime : (this.playing ? (performance.now() - this.startedAt) / 1000 : 0), j = this.i;
      while (j > 0 && acc < 10) { j--; acc += this.est(j); }
      if (this.playing) this.say(j);
      else { this.stopOut(); if (qShown) hideQ(); this.i = j; this.ended = false; mark(j); }
    },
    icon() { wake.set(this.playing); document.getElementById('cPlayIcon').setAttribute('d', this.playing ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'); document.getElementById('cPlay').setAttribute('aria-label', this.playing ? '一時停止' : '再生'); }
  };
  // 音声ファイルが置かれているかを最初に一度だけ確かめる（なければ端末の読み上げだけを使う）
  if (set.voiceMode === 'auto') fetch(`audio/${pad3(no)}-001.mp3`, { method: 'HEAD', cache: 'no-store' }).then(r => { player.noAudio = !r.ok; }).catch(() => { player.noAudio = true; });
  const finish = () => {
    sound.bgmStop(0.5); sound.jingle('ending');
    // 終わりはスタジオと「取材協力」のロール
    studioOn(true, { mode: 'ending', title: 'また明日', sub: `第${no}回　おわり` });
    cast.talk(false); setCast({ kind: 'ending', telop: 'また明日' }, { who: 'f', li: 0 }, 'close');
    setCard(null); hideVisual(true); roll.hidden = !rollItems.length;
    tvStore().watched[no] = todayStr(); store.save();
    const aw = lastAward && Object.keys(qRes).length === QS.length ? lastAward : award();
    const nx = nextEpisode();
    const end = document.getElementById('tvEnd'); end.hidden = false;
    end.innerHTML = `<p class="tvp-fin">第${no}回の放送は以上です。</p>${giftHtml(no, aw)}
      <div class="btn-row">${nx ? `<a class="btn btn-primary" href="#/ep/${nx.no}">もう1本見る（第${nx.no}回）</a>` : ''}<a class="btn btn-quiet" href="#/schedule">番組表へ</a></div>
      <p class="small muted">新しい回は1日1本が目安です。過去の回は番組表からいつでも見返せます。</p>`;
    end.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  document.getElementById('cPlay').onclick = () => player.playing ? player.pause() : player.play();
  document.getElementById('cBack').onclick = () => player.back10();
  document.getElementById('cSnd').onclick = (e) => { store.data.settings.sound = !store.data.settings.sound; store.save(); const on = store.data.settings.sound; e.currentTarget.setAttribute('aria-pressed', on ? 'true' : 'false'); document.getElementById('cSndW').setAttribute('d', on ? 'M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12' : 'M16 9l5 6M21 9l-5 6'); if (on) sound.jingle('corner'); else sound.bgmStop(0.3); };
  document.getElementById('cRate').onchange = e => { set.rate = +e.target.value; store.save(); if (player.playing && !player.hold) { if (player.audio) player.audio.playbackRate = set.rate; else player.say(player.i); } };
  scr.addEventListener('click', e => {
    const b = e.target.closest('.qc');
    if (b) {
      const box = b.closest('[data-key]'), q = box && QS.find(x => x.key === box.dataset.key);
      if (q) answerQ(q, +b.dataset.ci);
      return;
    }
    const l = e.target.closest('.sl');
    if (l) {
      const i = lines.findIndex(x => x.n === +l.dataset.n);
      if (player.playing) player.say(i);
      else { if (qShown) hideQ(); player.stopOut(); player.i = i; player.ended = false; mark(i); const g = gateAt(i); if (g) showQ(g); }
    }
  });
  mark(0);
  window.__player = player;
}
function findQuiz(id) {
  const sid = id.split('-')[0];
  const st = DB.stages[sid]; if (!st) return null;
  return [...st.main.questions, ...st.bulletins.map(b => b.question), ...st.connections].find(q => q.id === id) || null;
}

/* ---------- 画面の切り替え ---------- */
function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }
async function route() {
  $telop.innerHTML = '';
  window.__player?.stop(); window.__player = null; sound.bgmStop(0.2); document.body.classList.remove('tv-mode');
  const h = location.hash || '#/';
  const epm = h.match(/^#\/ep\/(\d+)$/);
  const m = h.match(/^#\/stage\/([\w-]+)$/);
  const rv = h.match(/^#\/review\/([\w-]+)$/);
  try {
    if (epm) await viewEpisode(+epm[1]);
    else if (h === '#/schedule') await viewSchedule();
    else if (h === '#/quiz') await viewQuizCorner();
    else if (h === '#/shelf') await viewShelf();
    else if (m) await viewStageIntro(m[1]);
    else if (rv) { await loadBase(); const st = await loadStage(rv[1]); setBack(() => go(`#/stage/${st.id}`)); setTicker(''); await viewSummary(st, null); }
    else if (h === '#/stages') await viewStages();
    else if (h === '#/rush') await viewRush();
    else if (h === '#/table') await viewTable();
    else if (h === '#/settings') viewSettings();
    else if (h === '#/about') await viewAbout();
    else await viewHome();
  } catch (err) {
    render(`<div class="stack"><h1>読み込めませんでした</h1><p>${esc(err.message)}</p><p class="small muted">通信状態を確かめて、もう一度開いてください。</p><a class="btn btn-primary" href="#/">ホームへ</a></div>`);
  }
}
window.addEventListener('hashchange', route);
loadLand().catch(() => {});
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
