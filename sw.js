/* Salonda Gökyüzü: internetsiz açılış. Yeni sürümde SURUM artar. Sesler (Range isteği), 360° fotoğraflar ve büyük uzay görüntüleri karışılmadan ağdan gelir. */
const SURUM = 'sg-0.7.0', FOTO = 'foto-1', YUZEY = 'yuzey-1';   // FOTO: gezilen fotoğraflar (foto-isci.js ile aynı ad); değişen fotoğraf foto.js YENI'ye yazılır
let yuzSay = 0;
const DOSYALAR = ['./', 'index.html', 'manifest.webmanifest', 'lib/three.module.js', 'lib/three.core.js', 'js/astronomy.browser.min.js',
  'js/hikayeler.js', 'js/ana.js', 'js/gok.js', 'js/sahne.js', 'js/saturn.js', 'js/panel.js', 'js/anlatim.js', 'js/zaman.js',
  'js/gezi.js', 'js/uzay.js', 'js/dunya.js', 'js/isci.js', 'js/ulusal.js', 'js/sikistir.js', 'js/istasyon.js', 'js/derin.js', 'js/konfor.js', 'js/yerler.js',
  'js/doga.js', 'js/bilgi.js', 'js/rota.js', 'js/toplu.js', 'js/cizim.js', 'js/yerbul.js', 'js/sokak.js', 'js/foto.js', 'js/foto-isci.js', 'js/buyukdoku.js', 'js/netlik.js', 'js/katman.js', 'js/pmtiles.js',
  'js/yuzey.js', 'js/yuzey-golge.js', 'js/yuzey-iz.js', 'js/yuzey-model.js', 'js/yuzey-isci.js', 'js/yuzey-kip.js', 'js/yuzey-yerler.js', 'js/yuzey-yuk.js', 'js/yuzeyler.js', 'js/zemin.js',
  'lib/loaders/GLTFLoader.js', 'lib/utils/BufferGeometryUtils.js', 'lib/utils/SkeletonUtils.js', 'veri/yildizlar.json',
  'veri/takimyildizlar.json', 'veri/samanyolu.json', 'veri/derin.json', 'veri/sonuk.bin', 'gezegen/halka.bin', 'gezegen/saturn.webp', 'gezegen/samanyolu.webp', 'gezegen/ay.webp', 'ikon/ikon-180.png', 'ikon/ikon-192.png', 'ikon/ikon-512.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: 'reload' }))))   // tarayıcının ara belleğindeki eski dosya yeni sürüme karışmasın
  .then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys()
  .then((k) => Promise.all(k.filter((a) => (a.startsWith('sg-') && a !== SURUM) || (a.startsWith('foto-') && a !== FOTO) || (a.startsWith('yuzey-') && a !== YUZEY)).map((a) => caches.delete(a))))
  .then(() => caches.open(FOTO)).then(async (c) => { for (const q of await c.keys()) if (/\/ay1[27]\/\w+\.webp$/.test(q.url)) await c.delete(q); })   // ?2 oldular (foto.js YENI)
  .catch(() => {}).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const q = e.request;
  // Ay ve Mars karoları (oradaki fotoğraflar değil: onları foto-isci.js saklar) ayrı bir depodan gelir ve değişmez: bir kez inen saklanır, en eskileri silinir (veri yenilenirse YUZEY'in adı değişir)
  if (q.method === 'GET' && /^\/salon-gokyuzu-veri\/(?!foto\/).+\.(webp|bin|glb)$/.test(new URL(q.url).pathname) && new URL(q.url).origin === location.origin) {
    e.respondWith(caches.open(YUZEY).then(async (c) => (await c.match(q)) ?? fetch(q).then((r) => { if (r.ok) c.put(q, r.clone()).then(async () => { if (++yuzSay % 60) return; const k = await c.keys(); for (const w of k.slice(0, Math.max(0, k.length - 1200))) await c.delete(w); }).catch(() => {}); return r; }))); return;
  }
  if (q.method !== 'GET' || q.headers.has('range') || new URL(q.url).origin !== location.origin || /\/(ses|foto)\/|-8k\/|-egim\.webp|derin\/\w+\//.test(q.url)) return;
  e.respondWith((async () => {
    const o = await caches.open(SURUM), kayitli = await o.match(q, { ignoreSearch: true });
    const ag = fetch(q, { cache: 'no-cache' }).then((c) => { if (c.ok) o.put(q, c.clone()); return c; });
    if (!kayitli) return ag;
    ag.catch(() => {});
    return Promise.race([ag, new Promise((r) => setTimeout(r, 3000, null))]).then((c) => (c?.ok ? c : kayitli), () => kayitli);
  })());
});
