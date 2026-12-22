import { Resvg } from '/tmp/jsd/node_modules/@resvg/resvg-js/index.js';
import fs from 'fs';
const mod = await import('file:///home/user/snq/js/scenes.js?' + Date.now());
const ids = process.argv[2] ? process.argv[2].split(',') : Object.keys(mod.SCENES);
const outdir = process.argv[3] || '/tmp/sv/png';
fs.mkdirSync(outdir, { recursive: true });
for (const id of ids) {
  const svg = mod.sceneSvg(id);
  if (!svg) { console.log('none', id); continue; }
  const png = new Resvg(svg, { fitTo: { mode: 'width', value: +(process.env.W || 480) } }).render().asPng();
  fs.writeFileSync(`${outdir}/${id}.png`, png);
}
console.log('rendered', ids.length);
