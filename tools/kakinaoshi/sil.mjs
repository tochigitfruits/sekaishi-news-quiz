import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire('/tmp/jsd/node_modules/');
const { Resvg } = require('@resvg/resvg-js');
const src = fs.readFileSync(process.argv[2], 'utf8');
const m = src.match(/<svg class="tv-sil" id="tvSil".*?<\/svg>/)[0];
const z = +process.argv[4];
const body = m.replace(/<svg[^>]*>/, '').replace('</svg>', '');
// 通常（右側の人）と2人目（左右反転）。CSS と同じ表示の切り替えをここでまねる
const norm = body.replace(/<path class="sil2"[^>]*\/>/, '').replace(/<g class="rimR".*?<\/g>/, '');
const alt = body.replace(/<g class="ear">.*?<\/g>/, '').replace(/<path class="sil1"[^>]*\/>/, '').replace(/<g class="rimL".*?<\/g>/, '').replace(/id="sil(\w)"/g, 'id="silx$1"').replace(/url\(#sil(\w)\)/g, 'url(#silx$1)');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 120" width="${220 * z}" height="${120 * z}"><rect width="220" height="120" fill="#b9c9c0"/><g fill="rgba(22,40,32,.86)">${norm}</g><g fill="rgba(22,40,32,.86)" transform="translate(220 0) scale(-1 1)">${alt}</g></svg>`;
fs.writeFileSync(process.argv[3], new Resvg(svg, { fitTo: { mode: 'original' } }).render().asPng());
