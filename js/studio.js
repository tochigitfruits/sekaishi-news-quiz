// スタジオの画面（SVG）。机・キャスターの背後のモニター・キャスターのシルエット（顔は描かない）
// 実在の番組のセットに似せないよう、深い藍と青緑の壁に、地球儀の線をあしらった独自の形にしている。
// 画面の形（4:3・16:9・横長）が変わっても大事なものが切れないよう、横1600×縦900の中央（x 200〜1400）に寄せて描く。

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 文字の幅のめやす（全角1、半角0.6）
const textW = t => [...String(t || '')].reduce((a, ch) => a + (/[\x00-\x7f]/.test(ch) ? 0.6 : 1), 0);
// モニターの幅に収まる文字の大きさ
const fitSize = (t, width, max) => Math.max(18, Math.min(max, width / Math.max(1, textW(t))));
// 長い見出しは2行に分ける（読点・空白・助詞の切れ目を優先）
function split2(t) {
  t = String(t || '');
  if (textW(t) <= 12) return [t];
  const mid = t.length / 2;
  let best = -1, bd = 1e9;
  for (let i = 3; i < t.length - 2; i++) {
    if (/[、，。・　\s]/.test(t[i - 1]) || /[のにでをがと]/.test(t[i - 1])) { const d = Math.abs(i - mid); if (d < bd) { bd = d; best = i; } }
  }
  if (best < 0) best = Math.round(mid);
  return [t.slice(0, best).trim(), t.slice(best).trim()];
}

const ACCENT = { opening: '#f2b632', news: '#4fc3c8', talk: '#8fd18a', ending: '#f08c6c' };

/**
 * スタジオのSVGを文字列で返す。
 * @param {{mode?: 'opening'|'news'|'talk'|'ending', title?: string, sub?: string, uid?: string}} opts
 *   mode：場面（色の差し色が変わる）／title：背後のモニターの大きな文字／sub：モニターの小さな文字
 */
export function studioSvg(opts = {}) {
  const mode = ACCENT[opts.mode] ? opts.mode : 'news';
  const ac = ACCENT[mode];
  const id = 'st' + (opts.uid || mode);
  const lines = split2(opts.title || '');
  const mw = 520; // モニターの文字の幅
  const fs = Math.min(...lines.map(l => fitSize(l, mw, 64)));
  const titleSvg = lines.map((l, i) => `<text x="1080" y="${(lines.length === 1 ? 372 : 340 + i * fs * 1.2).toFixed(0)}" font-size="${fs.toFixed(1)}" class="st-t">${esc(l)}</text>`).join('');
  const sub = opts.sub ? `<text x="1080" y="262" font-size="${fitSize(opts.sub, mw, 34).toFixed(1)}" class="st-s" fill="${ac}">${esc(opts.sub)}</text>` : '';
  // 地球儀の線（壁の飾り）
  let globe = '';
  for (let k = 1; k <= 4; k++) globe += `<ellipse cx="330" cy="330" rx="${k * 48}" ry="200"/>`;
  for (let k = -2; k <= 2; k++) globe += `<path d="M130 ${330 + k * 70}Q330 ${330 + k * 70 - 18 * Math.sign(k || 1)} 530 ${330 + k * 70}"/>`;
  return `<svg class="studio" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<defs>
  <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a3a"/><stop offset=".62" stop-color="#123f45"/><stop offset="1" stop-color="#0a2330"/></linearGradient>
  <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#173c5a"/><stop offset="1" stop-color="#0c2238"/></linearGradient>
  <linearGradient id="${id}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9e4d6"/><stop offset="1" stop-color="#c9c2ae"/></linearGradient>
  <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26343d"/><stop offset="1" stop-color="#141c22"/></linearGradient>
  <radialGradient id="${id}l" cx=".5" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="900" fill="url(#${id}w)"/>
<g opacity=".5">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${60 + i * 200}" y="0" width="90" height="640" fill="#fff" opacity="${i % 2 ? 0.025 : 0.05}"/>`).join('')}</g>
<g fill="none" stroke="${ac}" stroke-opacity=".28" stroke-width="3">${globe}</g>
<rect x="0" y="600" width="1600" height="300" fill="url(#${id}f)"/>
<ellipse cx="800" cy="40" rx="760" ry="420" fill="url(#${id}l)"/>
<g>
  <rect x="780" y="150" width="600" height="360" rx="18" fill="#0a1218"/>
  <rect x="796" y="166" width="568" height="328" rx="10" fill="url(#${id}m)"/>
  <rect x="796" y="166" width="568" height="10" fill="${ac}" opacity=".9"/>
  <path d="M796 440Q1000 400 1364 452V494H796Z" fill="#fff" opacity=".05"/>
  ${sub}${titleSvg}
  <rect x="1060" y="510" width="40" height="70" fill="#0a1218"/>
</g>
<g fill="#0b1820">
  <ellipse cx="540" cy="356" rx="62" ry="74"/>
  <path d="M500 418h80v40h-80z"/>
  <path d="M352 640C356 520 420 452 540 446C660 452 724 520 728 640Z"/>
</g>
<path d="M150 600H1450L1500 700H100Z" fill="url(#${id}d)"/>
<path d="M100 700H1500V770H100Z" fill="#1d3a46"/>
<rect x="100" y="700" width="1400" height="8" fill="${ac}"/>
<g transform="translate(800 742)">
  <rect x="-120" y="-24" width="240" height="44" rx="6" fill="#0f2a33"/>
  <rect x="-108" y="-12" width="20" height="20" fill="#c0281f"/>
  <text x="-78" y="7" font-size="24" class="st-logo">世界史速報</text>
</g>
<rect x="100" y="770" width="1400" height="130" fill="#101a20"/>
</svg>`;
}
