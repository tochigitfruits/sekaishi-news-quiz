import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire('/tmp/jsd/node_modules/');
const { Resvg } = require('@resvg/resvg-js');
const src = fs.readFileSync(process.argv[2], 'utf8');
const a = src.indexOf('const TIER = {'), b = src.indexOf('function giftHtml');
const code = src.slice(a, b).replace('const TIER', 'globalThis.TIER');
eval(code + ';globalThis.medalSvg=medalSvg;');
const W = +process.argv[4] || 160;
let x = 0, parts = '';
for (const t of ['gold', 'silver', 'bronze', null]) { const s = medalSvg(t).replace('<svg class="medal"', `<svg x="${x}" y="0" width="40" height="52"`); parts += s; x += 46; }
const all = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 52" width="${184*W}" height="${52*W}" style="background:#fff">${parts}</svg>`;
const png = new Resvg(all, { fitTo: { mode: "original" }, background: '#ffffff', font: { loadSystemFonts: true } }).render().asPng();
fs.writeFileSync(process.argv[3], png);
