// オフラインでも遊べるようにするサービスワーカー
// 通信できるときは常に最新を取り、つながらないときだけ保存分を使う
const CACHE = 'snq-0.10.10';
const SHELL = [
  './', 'index.html', 'css/app.css', 'js/app.js', 'js/studio.js', 'js/caster.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/favicon.svg', 'icons/favicon-32.png', 'favicon.ico',
  'data/sources.json', 'data/regions.json', 'data/events.json', 'data/links.json', 'data/land.json',
  'data/stages/index.json', 'data/borders.json', 'data/images.json', 'data/images-seg.json', 'data/casters.json',
  'data/episodes/index.json', 'data/episodes/shapes-common.json',
  'data/episodes/kodai.json', 'data/episodes/c01-06.json', 'data/episodes/c07-12.json', 'data/episodes/c13-15.json',
  'data/episodes/c16-18.json', 'data/episodes/c19.json', 'data/episodes/c20.json'
];
// 公開中のステージのデータも、はじめに保存しておく
async function cacheAll(c) {
  await c.addAll(SHELL);
  const idx = await (await fetch('data/stages/index.json')).json();
  await c.addAll(idx.stages.filter(s => s.ready).map(s => `data/stages/${s.id}.json`));
}
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(cacheAll).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
