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
  // 地球儀の線（壁の飾り）：経線・緯線を球に沿わせ、左上から光が当たって見えるよう線の濃さを変える
  let globe = '';
  for (let k = 1; k <= 4; k++) globe += `<ellipse cx="330" cy="330" rx="${k * 48}" ry="200" stroke-opacity="${(0.5 - k * 0.07).toFixed(2)}"/>`;
  for (let k = -2; k <= 2; k++) globe += `<path d="M${330 - Math.sqrt(40000 - (k * 70) ** 2) | 0} ${330 + k * 70}Q330 ${330 + k * 70 - 18 * Math.sign(k || 1)} ${330 + Math.sqrt(40000 - (k * 70) ** 2) | 0} ${330 + k * 70}"/>`;
  // 壁の縦板（左ほど明るい）
  const panels = Array.from({ length: 8 }, (_, i) => `<rect x="${i * 200}" y="0" width="196" height="600" fill="#fff" opacity="${(0.07 - i * 0.008).toFixed(3)}"/><rect x="${i * 200 + 196}" y="0" width="4" height="600" fill="#000" opacity=".25"/><rect x="${i * 200}" y="0" width="2" height="600" fill="#fff" opacity=".06"/>`).join('');
  // 床の板目（奥ほど細かく）
  const floor = Array.from({ length: 9 }, (_, i) => { const y = 606 + i * i * 4.2; return `<rect x="0" y="${y.toFixed(1)}" width="1600" height="1.6" fill="#000" opacity=".22"/>`; }).join('');
  return `<svg class="studio" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
<defs>
  <linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a3a"/><stop offset=".62" stop-color="#123f45"/><stop offset="1" stop-color="#0a2330"/></linearGradient>
  <linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1d4a6c"/><stop offset=".55" stop-color="#143352"/><stop offset="1" stop-color="#0a1c30"/></linearGradient>
  <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a4a55"/><stop offset=".3" stop-color="#151f27"/><stop offset="1" stop-color="#05090c"/></linearGradient>
  <linearGradient id="${id}d" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4efe2"/><stop offset=".55" stop-color="#e1d9c6"/><stop offset="1" stop-color="#bfb69f"/></linearGradient>
  <linearGradient id="${id}e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#27495a"/><stop offset="1" stop-color="#14303c"/></linearGradient>
  <linearGradient id="${id}f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c3b45"/><stop offset="1" stop-color="#121a20"/></linearGradient>
  <radialGradient id="${id}l" cx=".2" cy="0" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".26"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}g" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="${ac}" stop-opacity=".16"/><stop offset="1" stop-color="${ac}" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
<rect width="1600" height="900" fill="url(#${id}w)"/>
${panels}
<rect x="0" y="560" width="1600" height="40" fill="#000" opacity=".22"/><rect x="0" y="556" width="1600" height="4" fill="#fff" opacity=".07"/>
<circle cx="330" cy="330" r="200" fill="url(#${id}g)"/>
<g fill="none" stroke="${ac}" stroke-width="3">${globe}</g>
<path d="M190 190A200 200 0 0 1 330 130" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/>
<rect x="0" y="600" width="1600" height="300" fill="url(#${id}f)"/>
${floor}
<ellipse cx="320" cy="40" rx="1100" ry="560" fill="url(#${id}l)"/>
<g>
  <ellipse cx="1092" cy="600" rx="260" ry="16" fill="url(#${id}s)"/>
  <rect x="1060" y="505" width="40" height="80" fill="#0a1218"/><rect x="1060" y="505" width="10" height="80" fill="#fff" opacity=".08"/>
  <rect x="1000" y="580" width="160" height="14" rx="4" fill="#0e171d"/>
  <rect x="780" y="150" width="600" height="360" rx="18" fill="url(#${id}b)"/>
  <rect x="784" y="154" width="592" height="2" rx="1" fill="#fff" opacity=".25"/>
  <rect x="796" y="166" width="568" height="328" rx="10" fill="url(#${id}m)"/>
  <rect x="796" y="166" width="568" height="10" fill="${ac}" opacity=".9"/>
  <path d="M796 176H1150L960 494H796Z" fill="#fff" opacity=".04"/>
  <path d="M796 440Q1000 400 1364 452V494H796Z" fill="#fff" opacity=".05"/>
  ${sub}${titleSvg}
</g>
<ellipse cx="545" cy="636" rx="230" ry="18" fill="url(#${id}s)"/>
<g transform="translate(335 128) scale(4.2)"><defs><linearGradient id="${id}silB" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="#34493f"/><stop offset="1" stop-color="#121d18"/></linearGradient><radialGradient id="${id}silH" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#3a5046"/><stop offset="1" stop-color="#16231d"/></radialGradient><linearGradient id="${id}silN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0e1813"/><stop offset="1" stop-color="#1d2b24"/></linearGradient></defs><path d="M42.5 57h15l1.5 26h-18z" fill="url(#${id}silN)"/><path d="M5 121c1-20 9-30 25-35l12-6h16l12 6c16 5 24 15 25 35z" fill="url(#${id}silB)"/><path d="M42.5 77l7.5 20 7.5-20 4 2-7.5 25-4-4-4 4-7.5-25z" fill="#41574c"/><path d="M38 80l12 26-3 15h-8l-9-31z" fill="#1a2722" opacity=".9"/><path d="M62 80l-12 26 3 15h8l9-31z" fill="#0f1814" opacity=".9"/><path d="M30 92c4 2 6 6 6 10" fill="none" stroke="#0b130f" stroke-opacity=".6" stroke-width="1.2"/><path d="M70 92c-4 2-6 6-6 10" fill="none" stroke="#0b130f" stroke-opacity=".6" stroke-width="1.2"/><g><ellipse cx="30.5" cy="44" rx="3.4" ry="5.8" fill="#22332b"/><ellipse cx="69.5" cy="44" rx="3.4" ry="5.8" fill="#16231d"/></g><path d="M50 17c11.5 0 20 8.5 20 22 0 14-8 26-20 26s-20-12-20-26c0-13.5 8.5-22 20-22z" fill="url(#${id}silH)"/><path d="M29.5 40c-1-16 8.5-25 20.5-25s21 9 20.5 24c-2-6-5-9.5-8.5-10.5-6 3-17 3-24 0-4 2-6.5 6.5-8.5 11.5z" fill="#0d1612"/><g fill="none" stroke="#a9cbb9" stroke-linecap="round"><path d="M31.5 32c2-10 9-15 18-16" stroke-opacity=".55" stroke-width="1.4"/><path d="M8 116c1-14 8-24 22-29" stroke-opacity=".4" stroke-width="1.6"/></g></g>
<path d="M150 600H1450L1500 700H100Z" fill="url(#${id}d)"/>
<path d="M150 600H1450L1454 608H146Z" fill="#fff" opacity=".6"/>
<path d="M150 600H1450L1500 700H100Z" fill="url(#${id}r)"/>
<path d="M100 700H1500V770H100Z" fill="url(#${id}e)"/>
<path d="M100 700H800V770H100Z" fill="#fff" opacity=".04"/>
<rect x="100" y="700" width="1400" height="8" fill="${ac}"/><rect x="100" y="708" width="1400" height="3" fill="#000" opacity=".3"/>
<g transform="translate(800 742)">
  <rect x="-120" y="-24" width="240" height="44" rx="6" fill="#0f2a33"/>
  <rect x="-120" y="-24" width="240" height="2" rx="1" fill="#fff" opacity=".18"/>
  <rect x="-108" y="-12" width="20" height="20" fill="#c0281f"/>
  <text x="-78" y="7" font-size="24" class="st-logo">世界史速報</text>
</g>
<rect x="100" y="770" width="1400" height="130" fill="#101a20"/>
<rect x="100" y="770" width="1400" height="6" fill="#000" opacity=".35"/>
</svg>`;
}
