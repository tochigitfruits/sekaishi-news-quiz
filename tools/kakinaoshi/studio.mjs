import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire('/tmp/jsd/node_modules/');
const { Resvg } = require('@resvg/resvg-js');
const m = await import(process.argv[2]);
const css = '<style>.st-t{fill:#fff;font-weight:800;text-anchor:middle}.st-s{font-weight:700;text-anchor:middle}.st-logo{fill:#fff;font-weight:800}</style>';
let svg = m.studioSvg({ mode: 'news', title: 'ナイル川流域に統一の王', sub: 'トップニュース' }).replace(/<defs>/, css + '<defs>');
fs.writeFileSync(process.argv[3], new Resvg(svg, { fitTo: { mode: 'width', value: +process.argv[4] }, font: { loadSystemFonts: true } }).render().asPng());
