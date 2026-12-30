// Dünya yüzeyi işçisi (Web Worker): uydu karosu + arazi yüksekliği -> ağ; OpenStreetMap vektör karosu -> yol, bina, yer adı.
// Eksenler (ECEF, three.js düzeni): x = (0°,0°), y = kuzey kutbu, z = -(0°, 90° doğu). Uzunluklar metre.
import { ShapeUtils, Vector2 } from '../lib/three.core.js';
import { kademeler } from './sikistir.js';
import { PMTiles } from './pmtiles.js';
import { ulkeAt, ulkeKaro } from './ulusal.js';
const R = 6371000, D = Math.PI / 180, G = 32;
const UYDU = (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${z}/${y}/${x}.jpg`;
// yakın görüntü: Esri World Imagery, kentlerde 0,3-0,5 m (12. basamaktan sonra; altı Sentinel-2). blankTile=false: olmayan karo boş resim yerine 404 verir
const ESRI = 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer', ESRI_ILK = 11;
// iki resmî adres: tarayıcı adres başına en çok altı bağlantı açıyor, karo hep aynı adresten istenir ki önbellek çalışsın
const YAKIN = (z, x, y) => `${(x + y) & 1 ? ESRI : ESRI.replace('services.', 'server.')}/tile/${z}/${y}/${x}?blankTile=false`;
let bicim = 'ham', esriAra = 0, esriHata = 0;   // esriAra: kaynak yanıt vermiyorsa bu ana kadar Sentinel-2 kullanılır
// Mapterhorn (Copernicus GLO-30 ve ülkelerin kendi ölçümleri): Türkiye'de Terrain Tiles'tan daha ayrıntılı; o yanıt vermezse eskisi
const ARAZI2 = (z, x, y) => `https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`;
const ARAZI = (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;

class Bellek {
  constructor(n, at) { this.n = n; this.at = at; this.m = new Map(); }
  al(k, uret) {
    let v = this.m.get(k); if (v) { this.m.delete(k); this.m.set(k, v); return v; }
    v = uret(); this.m.set(k, v); v.catch(() => this.m.delete(k));
    if (this.m.size > this.n) { const [e, q] = this.m.entries().next().value; this.m.delete(e); if (this.at) q.then(this.at, () => {}); }
    return v;
  }
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
/** ms: bu kadar beklenir (bağlantı askıda kalırsa öbür karolar tıkanmasın); kez: kaç kez daha denenir */
async function getir(u, ms = 30000, kez = 2) {
  for (let i = 0; ; i++) {
    let c = null; try { c = await fetch(u, { signal: AbortSignal.timeout(ms) }); } catch (e) { if (i >= kez) throw e; }
    if (c?.ok) return c; if (c && c.status < 500 && c.status !== 429) throw new Error('karo ' + c.status);
    if (i >= kez) throw new Error('karo ' + c?.status); await bekle(c?.status === 429 ? Math.min(20000, (+c.headers.get('retry-after') || 5) * 1000) : 500 * 3 ** i);
  }
}
const resim = async (u, ms, kez) => createImageBitmap(await (await getir(u, ms, kez)).blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
const araziB = new Bellek(28), uyduB = new Bellek(24), vekB = new Bellek(10), varB = new Bellek(300);
const arazi = (z, x, y) => araziB.al(`${z}/${x}/${y}`, async () => {
  const b = await (Date.now() > arazi2Kapali ? resim(ARAZI2(z, x, y), 8000, 0).then((r) => { arazi2Hata = 0; return r; }, (e) => { if (!/karo 404/.test(e.message) && ++arazi2Hata > 2) { arazi2Hata = 0; arazi2Kapali = Date.now() + 120e3; } return resim(ARAZI(z, x, y)); }) : resim(ARAZI(z, x, y)));
  const B = b.width, g = new OffscreenCanvas(B, B).getContext('2d', { willReadFrequently: true });
  g.drawImage(b, 0, 0); b.close(); const p = g.getImageData(0, 0, B, B).data, f = new Float32Array(B * B);
  for (let i = 0; i < B * B; i++) f[i] = Math.max(0, p[i * 4] * 256 + p[i * 4 + 1] + p[i * 4 + 2] / 256 - 32768);   // deniz dibi değil, deniz yüzeyi
  if (B === 512 && z > 10) kentDuzle(f, B, (2 * Math.PI * R * Math.cos(enlem(y + 0.5, 2 ** z))) / 2 ** z / B); return { f, B };
});
let arazi2Kapali = 0, arazi2Hata = 0;   // art arda üç kez yanıt vermezse iki dakika sorulmaz
/** GLO-30 yüzey ölçümüdür: kentte binalar yeri kabartır. Eğimin az olduğu yerde küçük kabarıklıklar alınır; yamaç ve vadilere, bir de komşu karoyla birleşme yerine dokunulmaz. */
function kentDuzle(f, B, mp) {
  const r = Math.max(1, Math.round(44 / mp)); let a = f, b = new Float32Array(B * B);
  const gec = (enk, yatay) => { const s = yatay ? 1 : B, t = yatay ? B : 1; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { let v = a[j * t + i * s]; for (let k = Math.max(0, i - r); k <= Math.min(B - 1, i + r); k++) { const q = a[j * t + k * s]; if (enk ? q < v : q > v) v = q; } b[j * t + i * s] = v; } if (a === f) { a = b; b = new Float32Array(B * B); } else [a, b] = [b, a]; };
  gec(true, true); gec(true, false); gec(false, true); gec(false, false);
  for (let n = 0; n < 4; n++) { const yatay = n % 2 === 0, s = yatay ? 1 : B, t = yatay ? B : 1; for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const o = j * t + i * s; b[o] = (a[j * t + Math.max(0, i - 1) * s] + 2 * a[o] + a[j * t + Math.min(B - 1, i + 1) * s]) / 4; } [a, b] = [b, a]; }
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const o = j * B + i; if (f[o] <= 0) continue; const e = Math.hypot(a[j * B + Math.min(B - 1, i + 2)] - a[j * B + Math.max(0, i - 2)], a[Math.min(B - 1, j + 2) * B + i] - a[Math.max(0, j - 2) * B + i]) / (4 * mp), q = Math.min(1, Math.max(0, (e - 0.05) / 0.1)), w = (1 - q * q * (3 - 2 * q)) * Math.min(1, i / 8, j / 8, (B - 1 - i) / 8, (B - 1 - j) / 8); if (f[o] - a[o] < 25) f[o] += (a[o] - f[o]) * w; }
}
const uydu = (z, x, y) => uyduB.al(`${z}/${x}/${y}`, () => resim(UYDU(z, x, y)));
/** karo içi (0-1) konumda yükseklik; karo z'nin arazisi en çok 3 basamak yukarıdan alınır */
async function yukseklik(z, x, y) {
  const a = Math.max(0, Math.min(12, z - 4)), k = 2 ** (z - a), { f, B } = await arazi(a, Math.floor(x / k), Math.floor(y / k)), sx = x % k, sy = y % k, son = B - 1.001;
  return (u, v) => {
    const px = Math.min(son, Math.max(0, ((sx + u) / k) * B - 0.5)), py = Math.min(son, Math.max(0, ((sy + v) / k) * B - 0.5));
    const i = px | 0, j = py | 0, s = px - i, t = py - j, q = j * B + i;
    return (f[q] * (1 - s) + f[q + 1] * s) * (1 - t) + (f[q + B] * (1 - s) + f[q + B + 1] * s) * t;
  };
}
// yalnız gerçekten olmayan karo deniz düzeyi sayılır; kopan bağlantı hata verir ki karo sonra yeniden istensin
const yok = (e) => { if (/karo 40[34]/.test(e.message)) return () => 0; throw e; };
const enlem = (y, n) => Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))), boylam = (x, n) => (x / n) * 2 * Math.PI - Math.PI;
const nokta = (la, lo, r) => [r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)];

// ---- vektör karo (protobuf) çözücü
function oku(b) {
  let p = 0; const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), yz = new TextDecoder();
  const vi = () => { let r = 0, k = 1, q; do { q = b[p++]; r += (q & 127) * k; k *= 128; } while (q > 127); return r; };
  const zz = (n) => (n % 2 ? -(n + 1) / 2 : n / 2);
  const alan = (son, f) => { while (p < son) { const t = vi(), n = t >> 3, w = t & 7; if (w === 2) { const e = vi() + p; f(n, e); p = e; } else if (w === 0) f(n, 0, vi()); else if (w === 5) { f(n, 0, dv.getFloat32(p, true)); p += 4; } else { f(n, 0, dv.getFloat64(p, true)); p += 8; } } };
  const kat = {};
  alan(b.length, (n, e) => {
    if (n !== 3) return; const k = { ad: '', oge: [], anahtar: [], deger: [], en: 4096 };
    alan(e, (m, e2, v) => {
      if (m === 1) k.ad = yz.decode(b.subarray(p, e2));
      else if (m === 3) k.anahtar.push(yz.decode(b.subarray(p, e2)));
      else if (m === 5) k.en = v;
      else if (m === 4) { let d = null; alan(e2, (q, e3, w) => { d = q === 1 ? yz.decode(b.subarray(p, e3)) : q === 6 ? zz(w) : q === 7 ? !!w : w; }); k.deger.push(d); }
      else if (m === 2) k.oge.push([p, e2]);
    });
    kat[k.ad] = k;
  });
  /** katmanın ögeleri: f(tur, halkalar, ozellikler) */
  return (ad, f) => {
    const k = kat[ad]; if (!k) return;
    for (const [bas, son] of k.oge) {
      p = bas; let tur = 0; const oz = {}, h = [];
      alan(son, (m, e, v) => {
        if (m === 3) tur = v;
        else if (m === 2) while (p < e) { const a = vi(), d = vi(); oz[k.anahtar[a]] = k.deger[d]; }
        else if (m === 4) { let x = 0, y = 0, c = null; while (p < e) { const q = vi(), kod = q & 7, n = q >> 3; if (kod === 7) continue; for (let i = 0; i < n; i++) { x += zz(vi()); y += zz(vi()); if (kod === 1) h.push((c = [])); c.push([x / k.en, y / k.en]); } } }
      });
      f(tur, h, oz);
    }
  };
}
let kaynak = null;
const vektor = (z, x, y) => vekB.al(`${z}/${x}/${y}`, async () => {
  kaynak ??= getir('https://tiles.openfreemap.org/planet').then((c) => c.json()).then((j) => j.tiles[0]);
  kaynak.catch(() => { kaynak = null; });
  const c = await getir((await kaynak).replace('{z}', z).replace('{x}', x).replace('{y}', y));
  return oku(new Uint8Array(await c.arrayBuffer()));
});

const YOL = { motorway: 24, trunk: 19, primary: 15, secondary: 12, tertiary: 9.5, minor: 7, service: 4, track: 3, path: 2, pedestrian: 5, rail: 4, ferry: 0, aerialway: 0 };
/** Bu basamakta dört karonun hepsi var mı? 8x8'lik bloklar hâlinde sorulur. */
async function yakinVar(z, x, y) {
  if (z < 14) return true; const X = x - (x % 8), Y = y - (y % 8);
  const f = await varB.al(`${z}/${X}/${Y}`, async () => { const j = await (await getir(`${ESRI}/tilemap/${z}/${Y}/${X}/8/8`)).json(); const o = new Uint8Array(64), l = j.location; if (!j.error && l) j.data.forEach((v, i) => { const a = l.left - X + (i % l.width), b = l.top - Y + Math.floor(i / l.width); if (a >= 0 && a < 8 && b >= 0 && b < 8) o[b * 8 + a] = v; }); return o; });
  const i = (y % 8) * 8 + (x % 8); return !!(f[i] && f[i + 1] && f[i + 8] && f[i + 9]);
}
/** n x n karoyu tek görüntüde birleştirir -> RGBA pikseller */
async function birlestir(url, z, x, y, n) {
  const s = await Promise.allSettled(Array.from({ length: n * n }, (_, i) => resim(url(z, x + (i % n), y + Math.floor(i / n))))), bozuk = s.find((q) => q.reason);
  if (bozuk) { for (const q of s) q.value?.close(); throw bozuk.reason; }
  const B = 256 * n, g = new OffscreenCanvas(B, B).getContext('2d', { willReadFrequently: true }); s.forEach((q, i) => { g.drawImage(q.value, (i % n) * 256, Math.floor(i / n) * 256, 256, 256); q.value.close(); });
  return g.getImageData(0, 0, B, B).data;
}
const yakinAcik = () => Date.now() > esriAra;
// ---- ulusal hava fotoğrafı (ulusal.js)
const ulkeB = new Bellek(80), ulkeD = {}, kabul = (b) => b.size > 2600;   // kapsamın dışında tek renk ya da büyütülmüş uydu görüntüsü gelir: dosyası çok küçüktür
/** Ulusal karo. Sunucu yanıt vermiyorsa beklenmez (Esri hazır), ama kopan istek bir kez yinelenir.
    Aynı anda en çok altı istek (tarayıcı bir adrese zaten altı bağlantı açar): süre, istek yola çıkınca başlasın; sırada bekleyeni de sayıyordu, yavaş bağlantıda boşuna koparıyordu.
    Kaynak ancak bir istek sürerken ondan hiçbir yanıt gelmediyse kapanır; süre 20 saniyeden başlar, art arda kapandıkça uzar, ilk yanıtta sıfırlanır. */
const ulkeDurum = (q) => (ulkeD[q.k] ??= { yolda: 0, sira: [], son: 0, ara: 0, kez: 0, hata: 0 });
async function ulkeGetir(q, u, once) {
  const d = ulkeDurum(q); if (d.yolda >= 6) await new Promise((r) => (once ? d.sira.unshift(r) : d.sira.push(r))); d.yolda++;   // once: yer ve ağaç karoları (4 parça) çatının 64 parçasını beklemesin
  try {
    for (let i = 0; ; i++) {
      if (Date.now() < d.ara) throw new Error('kapalı'); const t = Date.now(), geldi = () => { d.son = Date.now(); d.kez = d.hata = 0; };
      try { const b = await (await getir(u, 4000, 0)).blob(); geldi(); return b; } catch (e) {
        if (/karo 40/.test(e.message)) { geldi(); throw e; } const sustu = /Timeout|Abort/.test(e.name); if (!sustu && !i) continue;
        if (Date.now() >= d.ara && d.son < t && (sustu || ++d.hata > 2)) { d.ara = Date.now() + [20e3, 180e3, 600e3, 1800e3][Math.min(3, d.kez++)]; d.hata = 0; } throw e;
      }
    }
  } finally { d.yolda--; d.sira.shift()?.(); }
}
/** Kapsamın bittiği yer: IGN tam beyaz, PNOA tam siyah bırakır */
const bosMu = (p, i) => { const a = p[i], b = p[i + 1], c = p[i + 2]; return (a > 251 && b > 251 && c > 251) || (a < 3 && b < 3 && c < 3); };
/** Bütünüyle boş 16x16'lık kareler görüntünün binde dördünü geçiyor mu */
function bosluk(p, B) {
  let n = 0; for (let y = 0; y < B; y += 16) kare: for (let x = 0; x < B; x += 16) { for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) if (!bosMu(p, ((y + j) * B + x + i) * 4)) continue kare; n++; } return n * 256 > B * B * 0.004;
}
const kucult = async (c) => { const b = await c, r = await createImageBitmap(b, { colorSpaceConversion: 'none' }), g = new OffscreenCanvas(64, 64).getContext('2d', { willReadFrequently: true }); g.drawImage(r, 0, 0, 64, 64); r.close(); return { p: g.getImageData(0, 0, 64, 64).data, b }; };
/** l'deki piksellerde her rengin ortalaması ve yayılımı */
const olc = (p, l) => [0, 1, 2].map((k) => { let t = 0, q = 0; for (const i of l) { t += p[i + k]; q += p[i + k] ** 2; } t /= l.length; return [t, Math.sqrt(Math.max(1, q / l.length - t * t))]; });
/** Ulusal görüntüyü Esri'nin tonuna getiren çarpan ve kayma: iki kaynağın birleştiği yerde renk sıçramasın. Uymayan karoda null */
const ton = (q, x, y) => ulkeB.al(`${q.k}/${x}/${y}`, async () => {
  const [n, e] = await Promise.all([kucult(ulkeGetir(q, ulkeKaro(q)(14, x, y), true)), kucult(getir(YAKIN(14, x, y), 9000, 1).then((c) => c.blob()))]); if (!kabul(n.b)) return null;
  const l = []; for (let i = 0; i < 16384; i += 4) if (!bosMu(n.p, i)) l.push(i); if (l.length < 3277) return null;   // beşte birinden çoğu boşsa ölçü güvenilmez; boş yerler iki kaynakta da sayılmaz
  const E = olc(e.p, l); return olc(n.p, l).flatMap(([m, s], k) => { const c = Math.min(1.5, Math.max(0.55, E[k][1] / s)); return [c, E[k][0] - m * c]; });
});
/** n x n karo ulusal kaynaktan, tonu uyarlanmış; o yerde yoksa ya da yanıt vermezse null (Esri'ye dönülür) */
async function ulusal(z, x, y, n) {
  if (z < 16 || z > 19) return null; const N = 2 ** z, q = ulkeAt(enlem(y + n / 2, N) / D, boylam(x + n / 2, N) / D); if (!q || Date.now() < ulkeDurum(q).ara) return null;
  try {
    const k = 2 ** (z - 14), X = [x / k - 0.5, (x + n) / k - 0.5], Y = [y / k - 0.5, (y + n) / k - 0.5], T = new Map(); for (const a of X) for (const b of Y) for (const i of [0, 1]) for (const j of [0, 1]) T.set(`${Math.floor(a) + i}/${Math.floor(b) + j}`, null);
    const u = ulkeKaro(q), s = Array.from({ length: n * n }, async (_, i) => { const b = await ulkeGetir(q, u(z, x + (i % n), y + Math.floor(i / n)), n < 3); if (!kabul(b)) throw new Error('karo 404'); return createImageBitmap(b, { colorSpaceConversion: 'none' }); });
    const [r, ...tt] = await Promise.all([Promise.allSettled(s), ...[...T.keys()].map((a) => ton(q, ...a.split('/').map(Number)).catch(() => null))]), bozuk = r.find((v) => v.reason); [...T.keys()].forEach((a, i) => T.set(a, tt[i]));
    const biri = tt.find(Boolean); if (bozuk || !biri) { for (const v of r) v.value?.close(); if (bozuk && !/karo 40/.test(bozuk.reason.message)) throw bozuk.reason; return null; }
    const B = 256 * n, g = new OffscreenCanvas(B, B).getContext('2d', { willReadFrequently: true }); r.forEach((v, i) => { g.drawImage(v.value, (i % n) * 256, Math.floor(i / n) * 256, 256, 256); v.value.close(); }); const p = g.getImageData(0, 0, B, B).data; if (bosluk(p, B)) return null;
    // çarpanlar 14. basamak karolarının ortaları arasında yumuşakça geçer: karo kenarında çizgi olmasın
    const al = (a, b) => { const i = Math.floor(a), j = Math.floor(b), s = a - i, t = b - j, w = [(1 - s) * (1 - t), s * (1 - t), (1 - s) * t, s * t], v = [[i, j], [i + 1, j], [i, j + 1], [i + 1, j + 1]].map(([c, d]) => T.get(`${c}/${d}`) ?? biri); return v[0].map((_, c) => v.reduce((o, e, d) => o + e[c] * w[d], 0)); };
    const [a, b, c, d] = [al(X[0], Y[0]), al(X[1], Y[0]), al(X[0], Y[1]), al(X[1], Y[1])]; let parlak = 0;
    for (let j = 0, i = 0; j < B; j++) { const t = (j + 0.5) / B, L = a.map((v, e) => v * (1 - t) + c[e] * t), S = b.map((v, e) => (v * (1 - t) + d[e] * t - L[e]) / B); for (let m = 0; m < B; m++, i += 4) { if (p[i] + p[i + 1] + p[i + 2] > 735) parlak++; for (let e = 0; e < 3; e++) p[i + e] = p[i + e] * (L[e * 2] + S[e * 2] * m) + L[e * 2 + 1] + S[e * 2 + 1] * m; } }
    return parlak > B * B * 0.6 ? null : p;   // kar parlamış, ayrıntı kalmamış
  } catch (e) { if (e.message !== 'kapalı') console.warn('ulusal görüntü', e.message); return null; }
}
async function yakin(z, x, y, n) {
  return (await ulusal(z, x, y, n)) ?? esri(z, x, y, n);
}
async function esri(z, x, y, n) {
  try { const p = await birlestir(YAKIN, z, x, y, n); esriHata = 0; return p; } catch (e) { if (++esriHata > 5) { esriAra = Date.now() + 180e3; esriHata = 0; } throw e; }
}
/** Karonun 512 piksellik görüntüsü: bir alt basamağın dört karosu. */
async function karoDoku(z, x, y) {
  if (z >= ESRI_ILK && yakinAcik()) { const u = await ulusal(z + 1, x * 2, y * 2, 2); if (u) return u; if (!(await yakinVar(z + 1, x * 2, y * 2).catch(() => true))) throw new Error('yok'); return esri(z + 1, x * 2, y * 2, 2); }
  const p = z > 14 ? await yakinDoku(z, x, y) : await birlestir(UYDU, z + 1, x * 2, y * 2, 2);
  // Sentinel-2 mozaiği daha sarı ve parlak: iki kaynağın birleştiği yerde renk sıçramasın
  for (let i = 0; i < p.length; i += 4) { p[i] *= 0.9; p[i + 1] *= 0.98; p[i + 2] = Math.min(255, p[i + 2] * 1.12); }
  return p;
}
/** Bina çatılarına giydirilecek görüntü: 14. basamak karosunun tamamı, d = 16 (1024 px) ya da 17 (2048 px) */
async function cati({ x, y, d }) {
  const n = 2 ** (d - 14); if (!yakinAcik()) throw new Error('kapalı'); const p = await esri(d, x * n, y * n, n), mips = kademeler(p, 256 * n, 256 * n, bicim);   // bu basamakta ulusal görüntü belirgin keskin değil, ama yavaş: yakındaki çatılar ondan gelir (catiYakin)
  return [{ mips }, mips.map((m) => m.data.buffer)];
}
/** Yakındaki çatılar için keskin parça: z basamağından 8 x 8 karo (2048 px), kullanıcının çevresi */
async function catiYakin({ z, x, y }) {
  if (!yakinAcik()) throw new Error('kapalı'); let p = await ulusal(z, x, y, 8); if (!p) for (const [i, j] of [[0, 0], [6, 0], [0, 6], [6, 6]]) if (!(await yakinVar(z, x + i, y + j))) throw new Error('yok');
  p ??= await esri(z, x, y, 8); const mips = kademeler(p, 2048, 2048, bicim); return [{ mips }, mips.map((m) => m.data.buffer)];
}
async function yakinDoku(z, x, y) {
  // yakın görüntü kaynağı yanıt vermezse, 14'ten derin karolar: uydu görüntüsü büyütülür, üstüne OpenStreetMap yolları ve suları çizilir
  const k = 2 ** (z - 15), B = 512, c = new OffscreenCanvas(B, B), g = c.getContext('2d', { willReadFrequently: true }), b = await uydu(15, Math.floor(x / k), Math.floor(y / k));
  g.imageSmoothingQuality = 'high'; const s = 256 / k; g.drawImage(b, (x % k) * s, (y % k) * s, s, s, 0, 0, B, B);
  const kv = 2 ** (z - 14), vx = Math.floor(x / kv), vy = Math.floor(y / kv), ver = await vektor(14, vx, vy).catch(() => null);
  if (ver) {
    const la = enlem(y + 0.5, 2 ** z), mp = (2 * Math.PI * R * Math.cos(la)) / 2 ** z / B, o = B * kv, dx = (x % kv) * B, dy = (y % kv) * B;
    const ciz = (h, kapa) => { g.beginPath(); for (const r of h) { r.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] * o - dx, q[1] * o - dy)); if (kapa) g.closePath(); } };
    ver('water', (t, h) => { if (t === 3) { ciz(h, true); g.fillStyle = 'rgba(20,46,66,.14)'; g.fill('evenodd'); } });
    const yol = []; ver('transportation', (t, h, p) => { const e = YOL[p.class] ?? (/_construction$/.test(p.class) ? 0 : 3); if (t === 2 && e && p.brunnel !== 'tunnel') yol.push([h, p.class, e]); });
    yol.sort((a, b2) => a[2] - b2[2]); g.lineCap = g.lineJoin = 'round';
    for (const [h, , e] of yol) if (e > 4) { ciz(h); g.strokeStyle = 'rgba(176,170,160,.55)'; g.lineWidth = (e + 3) / mp; g.stroke(); }
    for (const [h, s2, e] of yol) { ciz(h); g.strokeStyle = s2 === 'rail' ? 'rgba(90,80,74,.8)' : e <= 3 ? 'rgba(190,172,140,.7)' : 'rgba(84,86,92,.82)'; g.lineWidth = Math.max(1, e / mp); g.stroke(); }
    if (mp < 0.7) for (const [h, , e] of yol) if (e > 6) { ciz(h); g.strokeStyle = 'rgba(240,238,225,.7)'; g.lineWidth = 0.2 / mp; g.setLineDash([3 / mp, 5 / mp]); g.stroke(); g.setLineDash([]); }
  }
  return g.getImageData(0, 0, B, B).data;
}

async function karo({ z, x, y }) {
  const [px, h] = await Promise.all([karoDoku(z, x, y), yukseklik(z, x, y).catch(yok)]), mips = kademeler(px, 512, 512, bicim);
  const n = 2 ** z, M = nokta(enlem(y + 0.5, n), boylam(x + 0.5, n), R), S = G + 1, konum = new Float32Array((S * S + 4 * S) * 3), yuk = new Float32Array(S * S);
  const en = (2 * Math.PI * R * Math.cos(enlem(y + 0.5, n))) / n; let r = 0, tepe = 0;
  // yüzey normali (yamaç ışığı) ve su: deniz (yükseklik tam 0) ya da göl (800 m çevresi dümdüz)
  const egim = new Int8Array((S * S + 4 * S) * 4), hc = en / G, gl = z >= 9 ? 400 / en : 0;
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = i / G, v = j / G, dx = (h(u + 1 / G, v) - h(u - 1 / G, v)) / (2 * hc), dy = -(h(u, v + 1 / G) - h(u, v - 1 / G)) / (2 * hc), b = 126 / Math.hypot(dx, dy, 1), o = (j * S + i) * 4, m = h(u, v);
    // eksenler köşenin kendi dikmesinden: büyük karolarda ortadan alınırsa düz yer bile eğik sayılır
    const la = enlem(y + v, n), lo = boylam(x + u, n), sa = Math.sin(la), ca = Math.cos(la), so = Math.sin(lo), co = Math.cos(lo), E = [-so, 0, -co], N = [-sa * co, ca, sa * so], U = [ca * co, sa, -ca * so];
    for (let k = 0; k < 3; k++) egim[o + k] = (U[k] - E[k] * dx - N[k] * dy) * b;
    egim[o + 3] = m <= 0 ? 127 : gl && [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]].every(([p, q]) => Math.abs(h(u + p * gl, v + q * gl) - m) < 0.03) ? 127 : 0;
  }
  const yaz = (i, la, lo, rr) => { const q = nokta(la, lo, rr); for (let k = 0; k < 3; k++) konum[i * 3 + k] = q[k] - M[k]; r = Math.max(r, Math.hypot(konum[i * 3], konum[i * 3 + 1], konum[i * 3 + 2])); };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const v = h(i / G, j / G); yuk[j * S + i] = v; tepe = Math.max(tepe, v); yaz(j * S + i, enlem(y + j / G, n), boylam(x + i / G, n), R + v); }
  // etek: komşu karoların ayrıntısı farklıysa arada boşluk görünmesin
  const e = Math.min(en * 0.05, 9000); let q = S * S;
  for (const [f] of [[(i) => [i, 0]], [(i) => [i, G]], [(i) => [0, i]], [(i) => [G, i]]]) for (let i = 0; i < S; i++) { const [a, b] = f(i), o = (b * S + a) * 4; egim.set(egim.subarray(o, o + 4), q * 4); yaz(q++, enlem(y + b / G, n), boylam(x + a / G, n), R + yuk[b * S + a] - e); }
  return [{ mips, konum, yuk, egim, merkez: M, r, tepe }, [...mips.map((m) => m.data.buffer), konum.buffer, yuk.buffer, egim.buffer]];
}

const alani = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const s = r[i], u = r[(i + 1) % r.length]; a += s[0] * u[1] - u[0] * s[1]; } return Math.abs(a) / 2; };
/** çokgeni karonun 0-1 karesine kırpar (Sutherland-Hodgman) */
function kirp(r) {
  for (const [i, s, y] of [[0, 0, 1], [0, 1, -1], [1, 0, 1], [1, 1, -1]]) {
    const c = []; for (let k = 0; k < r.length; k++) { const a = r[k], b = r[(k + 1) % r.length], ia = (a[i] - s) * y >= 0, ib = (b[i] - s) * y >= 0; if (ia) c.push(a); if (ia !== ib) { const t = (s - a[i]) / (b[i] - a[i]), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; q[i] = s; c.push(q); } }
    r = c;
  }
  return r;
}
/** neredeyse düz giden ara köşeleri atar */
const koseler = (r) => r.filter((q, i) => { const a = r[(i + r.length - 1) % r.length], b = r[(i + 1) % r.length], x1 = q[0] - a[0], y1 = q[1] - a[1], x2 = b[0] - q[0], y2 = b[1] - q[1]; return Math.abs(x1 * y2 - y1 * x2) > 0.2 * Math.hypot(x1, y1) * Math.hypot(x2, y2); });
const DUVAR = [[214, 203, 186], [226, 221, 211], [203, 184, 160], [190, 186, 180], [219, 196, 170], [232, 226, 208], [178, 160, 146], [206, 210, 212]];
// Overture Maps: OpenStreetMap'te çizilmemiş binaların Microsoft'un uydu görüntüsünden çıkardığı dış hatları (ilçelerde çok fark ediyor: Ayaş 20 -> 1.159). Sürüm adı iki ayda bir değişir, listeden okunur.
let ov = null, ovKapali = 0; const ovB = new Bellek(12);
const ovAc = () => (ov ??= fetch('https://stac.overturemaps.org/catalog.json', { signal: AbortSignal.timeout(8000) }).then((c) => c.json()).then(async (j) => { const p = new PMTiles(`https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/${j.latest}/buildings.pmtiles`); await p.kur(); return p; }));
const overture = (z, x, y) => (Date.now() < ovKapali ? Promise.resolve(null) : ovB.al(`${z}/${x}/${y}`, async () => { const b = await (await ovAc()).karo(z, x, y); return b && oku(b); }).catch((e) => { console.warn('overture', e.message); ov = null; ovKapali = Date.now() + 120e3; return null; }));
/** dünyaya girilirken: bina listesinin başlığı önceden okunur */
const isit = async () => { await ovAc().catch(() => { ov = null; }); return [{}, []]; };
/** İki aşamada: OpenStreetMap binaları hemen; Overture gecikirse eksik: true döner, dunya.js tam: true ile yeniden ister. */
async function bina({ x, y, tam }) {
  const z = 14, n = 2 ** z, ekS = overture(z, x, y), ver = await vektor(z, x, y), ek = await (tam ? ekS : Promise.race([ekS, bekle(250).then(() => undefined)])), h = await yukseklik(16, x * 4, y * 4).catch(yok);
  const c = new OffscreenCanvas(256, 256), g = c.getContext('2d', { willReadFrequently: true });
  await resim(UYDU(14, x, y)).then((b) => { g.drawImage(b, 0, 0); b.close(); }, () => {});
  const px = g.getImageData(0, 0, 256, 256).data, la = enlem(y + 0.5, n), lo = boylam(x + 0.5, n), en = (2 * Math.PI * R * Math.cos(la)) / n;
  const [sa, ca, so, co] = [Math.sin(la), Math.cos(la), Math.sin(lo), Math.cos(lo)], E = [-so, 0, -co], N = [-sa * co, ca, sa * so], U = [ca * co, sa, -ca * so];
  const P = [0, 1, 2, 3].map(() => ({ k: [], n: [], r: [], d: [], ix: [] }));
  const koy = (p, a, b, u, nx, ny, nu, renk, d0, d1, cati = nu ? 255 : 0) => {
    const v = u - (a * a + b * b) / (2 * R); for (let i = 0; i < 3; i++) { p.k.push(E[i] * a + N[i] * b + U[i] * v); p.n.push((E[i] * nx + N[i] * ny + U[i] * nu) * 127); }
    p.n.push(0); p.r.push(renk[0], renk[1], renk[2], cati); p.d.push(d0, d1); return p.k.length / 3 - 1;
  };
  let ucgen = 0;
  const ekle = (t, hal, oz) => {
    if (t !== 3 || ucgen > 260000 || oz.hide_3d) return;   // hide_3d: ayrıntılı parçaları ayrıca gelen yapının dış hattı
    const cok = []; // dış halka + delikleri
    for (const r0 of hal) {
      // karo sınırını aşan bina iki karoda da gelir: her biri kendi tarafını çizer
      const tasan = r0.some((q) => q[0] < 0 || q[0] > 1 || q[1] < 0 || q[1] > 1), r = tasan ? kirp(r0) : r0;
      const e = r.map((q) => [(q[0] - 0.5) * en, (0.5 - q[1]) * en, q[0], q[1]]); if (e.length > 1 && e[0][0] === e.at(-1)[0] && e[0][1] === e.at(-1)[1]) e.pop(); if (e.length < 3) continue;
      let a = 0; for (let i = 0; i < e.length; i++) { const s = e[i], u = e[(i + 1) % e.length]; a += s[0] * u[1] - u[0] * s[1]; }
      if (a < 0) { e.reverse(); cok.push([[e], tasan ? alani(r0) * en * en : -a / 2, tasan, r0]); } else if (cok.length) { e.reverse(); cok.at(-1)[0].push(e); }
    }
    for (const [hk, alan, kenarda, tam] of cok) {
      if (alan < 12) continue; const d = hk[0]; let cx = 0, cy = 0, taban = Infinity;
      // taban bölünmemiş dış hattan: iki karodaki yarılar aynı yüksekliğe otursun
      for (const q of tam) taban = Math.min(taban, h(q[0] * 4, q[1] * 4));
      for (const q of d) { cx += q[2]; cy += q[3]; } cx /= d.length; cy /= d.length;
      // iki karoya bölünen binanın iki yarısı aynı görünsün diye onda rastgelelik yok
      const t0 = kenarda ? 0.3 : Math.abs(Math.sin(Math.round(cx * 4096) * 12.9898 + Math.round(cy * 4096) * 78.233) * 43758.5453) % 1;
      let yk = oz.render_height ?? 0; const alt = oz.render_min_height ?? 0;
      if (!yk || (yk === 5 && !alt && !oz.colour)) yk = kenarda ? (oz.ml ? 4 + t0 * 3 : 7 + t0 * 6) : oz.ml ? (alan < 60 ? 3.2 : alan < 140 ? 3.6 + t0 * 3 : alan < 420 ? 5.5 + t0 * 4.5 : 7 + t0 * 3) : alan < 45 ? 3.4 : alan < 130 ? 6.5 + t0 * 3 : alan < 1500 ? 9 + t0 * 9 : 9;   // veride yükseklik yoksa taban alanından tahmin
      const i = (Math.min(255, Math.max(0, cy * 256)) | 0) * 1024 + (Math.min(255, Math.max(0, cx * 256)) | 0) * 4;
      const cati = [0, 1, 2].map((q) => Math.min(235, px[i + q] * 1.15 + 14)); let dv = DUVAR[(t0 * 997) % DUVAR.length | 0].map((q) => q * (0.9 + 0.14 * t0));
      if (oz.colour) { g.fillStyle = '#010203'; g.fillStyle = oz.colour; const s = g.fillStyle; if (s !== '#010203' && s[0] === '#') dv = [1, 3, 5].map((q) => Math.round(50 + parseInt(s.slice(q, q + 2), 16) * 0.78)); }   // siyah, bej gibi adlar da olur
      const p = P[(cx > 0.5 ? 1 : 0) + (cy > 0.5 ? 2 : 0)], ust = taban + yk, dip = alt ? taban + alt : taban - 5;
      // duvarın 4. renk sayısı bina yüksekliği (m, en çok 120); 126: penceresiz (kulübe, kule, kubbe parçası)
      const dvY = alt || (oz.colour && yk < 40) || alan < 40 ? 126 : Math.min(120, Math.round(yk));
      for (const r of hk) { let s = 0; for (let k = 0; k < r.length; k++) {
        const a = r[k], b = r[(k + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 0.05) continue;
        if ((a[2] === b[2] && (a[2] === 0 || a[2] === 1)) || (a[3] === b[3] && (a[3] === 0 || a[3] === 1))) continue;   // karo sınırındaki kesik: duvar değil
        const nx = dy / l, ny = -dx / l, q = koy(p, a[0], a[1], dip, nx, ny, 0, dv, s, dip - taban, dvY); koy(p, b[0], b[1], dip, nx, ny, 0, dv, s + l, dip - taban, dvY); koy(p, b[0], b[1], ust, nx, ny, 0, dv, s + l, yk, dvY); koy(p, a[0], a[1], ust, nx, ny, 0, dv, s, yk, dvY);
        p.ix.push(q, q + 1, q + 2, q, q + 2, q + 3); s += l; ucgen += 2;
      } }
      // kiremit çatı: uydu renginde kırmızı baskınsa dört köşeli küçük binalara kırma çatı
      const kos = hk.length === 1 && !kenarda && !alt && yk < 22 && alan < 700 && px[i] > px[i + 2] * 1.16 && px[i] > px[i + 1] * 1.03 ? koseler(d) : null;
      if (kos?.length === 4) {
        const uz = kos.map((a, k) => Math.hypot(kos[(k + 1) % 4][0] - a[0], kos[(k + 1) % 4][1] - a[1])), [A, B, C, F] = uz[0] + uz[2] >= uz[1] + uz[3] ? kos : [kos[1], kos[2], kos[3], kos[0]];   // AB ve CF uzun kenar
        const ort = (a, b, t) => a.map((q, k) => q + (b[k] - q) * t), kisa = Math.min(uz[0] + uz[2], uz[1] + uz[3]) / 2, uzun = Math.max(uz[0] + uz[2], uz[1] + uz[3]) / 2, t = Math.min(0.5, (kisa / 2) / uzun), m1 = ort(B, C, 0.5), m0 = ort(F, A, 0.5), s0 = ort(m0, m1, t), s1 = ort(m1, m0, t), ty = ust + kisa * 0.24;
        const yuz = (...k) => { const [a, b, c] = k, v1 = [b[0][0] - a[0][0], b[0][1] - a[0][1], b[1] - a[1]], v2 = [c[0][0] - a[0][0], c[0][1] - a[0][1], c[1] - a[1]], nn = [v1[1] * v2[2] - v1[2] * v2[1], v1[2] * v2[0] - v1[0] * v2[2], v1[0] * v2[1] - v1[1] * v2[0]], bb = Math.hypot(...nn) || 1, ix = k.map(([q, u]) => koy(p, q[0], q[1], u, nn[0] / bb, nn[1] / bb, nn[2] / bb, cati, q[2], q[3], 255)); for (let w = 2; w < ix.length; w++) { p.ix.push(ix[0], ix[w - 1], ix[w]); ucgen++; } };
        yuz([A, ust], [B, ust], [s1, ty], [s0, ty]); yuz([C, ust], [F, ust], [s0, ty], [s1, ty]); yuz([B, ust], [C, ust], [s1, ty]); yuz([F, ust], [A, ust], [s0, ty]); continue;
      }
      const ek = hk.map((r) => r.map((q) => new Vector2(q[0], q[1]))), ilk = p.k.length / 3;
      for (const r of hk) for (const q of r) koy(p, q[0], q[1], ust, 0, 0, 1, cati, q[2], q[3]);
      for (const f of ShapeUtils.triangulateShape(ek[0], ek.slice(1))) { p.ix.push(ilk + f[0], ilk + f[1], ilk + f[2]); ucgen++; }
    }
  };
  ver('building', ekle);
  ek?.('building', (t, hal, oz) => { if (!oz.is_underground && !/openstreetmap/i.test(oz['@geometry_source'] ?? '')) ekle(t, hal, { ml: true, render_height: oz.height ?? (oz.num_floors ? oz.num_floors * 3.1 : 0) }); });
  const akt = [], par = P.filter((p) => p.ix.length).map((p) => { const o = { konum: new Float32Array(p.k), normal: new Int8Array(p.n), renk: new Uint8Array(p.r), duvar: new Float32Array(p.d), ix: new Uint32Array(p.ix) }; for (const k in o) akt.push(o[k].buffer); return o; });
  return [{ parcalar: par, merkez: nokta(la, lo, R), ucgen, eksik: ek === undefined }, akt];
}

async function adlar({ z, x, y }) {
  const ver = await vektor(z, x, y), n = 2 ** z, a = [];
  const ekle = (t, hal, oz, sinif, puan) => {
    const ad = oz['name:tr'] ?? oz['name:latin'] ?? oz.name; if (!ad || !hal[0]?.[0]) return; if (sinif === 'continent' && /avrasya/i.test(ad)) return; const [u, v] = hal[0][0]; if (u < 0 || u > 1 || v < 0 || v > 1) return;
    a.push({ ad: String(ad), sinif, puan, la: enlem(y + v, n) / D, lo: boylam(x + u, n) / D, ek: oz.ele ? Math.round(oz.ele) : 0 });
  };
  const S = { continent: 0, country: 1, state: 6, province: 6, city: 3, town: 6, village: 8, suburb: 9, quarter: 10, neighbourhood: 11, island: 7, hamlet: 11, isolated_dwelling: 14 };
  ver('place', (t, h, o) => ekle(t, h, o, o.class, (S[o.class] ?? 12) + (o.rank ?? 10) * 0.18 - (o.capital === 2 ? 2 : 0)));
  ver('mountain_peak', (t, h, o) => ekle(t, h, o, 'dag', 7.5 + (o.rank ?? 5) * 0.4 - Math.min(4, (o.ele ?? 0) / 1500)));
  if (z >= 13) ver('poi', (t, h, o) => { if (['attraction', 'museum', 'castle', 'stadium', 'monument', 'place_of_worship', 'railway', 'college', 'hospital', 'park'].includes(o.class) && (o.rank ?? 99) < 12) ekle(t, h, o, 'yer', 9.5 + (o.rank ?? 9) * 0.2); });
  return [{ adlar: a }, []];
}
/** 16. basamak karosundaki ağaçlar: uydu görüntüsünde yeşil, koyu ve pütürlü yerler (haritada orman olan yerde pütür aranmaz); bina, yol ve suya dikilmez */
async function agac({ x, y }) {
  if (!yakinAcik()) throw new Error('kapalı'); const z = 16, n = 2 ** z, B = 512, [px, h, ver] = await Promise.all([yakin(17, x * 2, y * 2, 2), yukseklik(z, x, y).catch(yok), vektor(14, x >> 2, y >> 2).catch(() => null)]);
  const la = enlem(y + 0.5, n), lo = boylam(x + 0.5, n), en = (2 * Math.PI * R * Math.cos(la)) / n, mp = en / B, M = nokta(la, lo, R), g = new OffscreenCanvas(B, B).getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, B, B);
  if (ver) {
    const o = B * 4, dx = (x % 4) * B, dy = (y % 4) * B, ciz = (hh) => { g.beginPath(); for (const r of hh) r.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] * o - dx, q[1] * o - dy)); };
    ver('landcover', (t, hh, p) => { if (t === 3 && p.class === 'wood') { ciz(hh); g.fillStyle = '#0f0'; g.fill('evenodd'); } });
    ver('water', (t, hh) => { if (t === 3) { ciz(hh); g.fillStyle = '#f00'; g.fill('evenodd'); } }); g.strokeStyle = '#f00'; g.lineJoin = 'round';
    ver('transportation', (t, hh, p) => { const e = YOL[p.class] ?? 3; if (t === 2 && e > 2 && p.brunnel !== 'tunnel') { ciz(hh); g.lineWidth = (e + 2) / mp; g.stroke(); } });
    ver('building', (t, hh) => { if (t === 3) { ciz(hh); g.fillStyle = '#f00'; g.fill('evenodd'); g.lineWidth = 3 / mp; g.stroke(); } });
  }
  const ms = g.getImageData(0, 0, B, B).data, k = [], r = [], b = [], ad = 7.5 / mp, s = (i, j) => { const q = Math.sin(i * 12.9898 + j * 78.233 + x * 3.1 + y * 1.7) * 43758.5453; return q - Math.floor(q); }, S = Math.floor(B / ad);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const X = Math.floor((i + 0.15 + 0.7 * s(i, j)) * ad), Y = Math.floor((j + 0.15 + 0.7 * s(j + 91, i)) * ad); if (X < 4 || Y < 4 || X > B - 5 || Y > B - 5) continue; const o = (Y * B + X) * 4; if (ms[o] > 100) continue; const orman = ms[o + 1] > 100;
    let R0 = 0, G0 = 0, B0 = 0, L = 0, L2 = 0, w = 0; for (let v = -4; v <= 4; v += 2) for (let u = -4; u <= 4; u += 2) { const q = ((Y + v) * B + X + u) * 4, l = px[q] * 0.3 + px[q + 1] * 0.59 + px[q + 2] * 0.11; L += l; L2 += l * l; w++; if (Math.abs(u) < 3 && Math.abs(v) < 3) { R0 += px[q]; G0 += px[q + 1]; B0 += px[q + 2]; } }
    R0 /= 9; G0 /= 9; B0 /= 9; L /= w; const sap = Math.sqrt(Math.max(0, L2 / w - L * L)), yes = (2 * G0 - R0 - B0) / (R0 + G0 + B0 + 1), lu = (R0 + G0 + B0) / 3;
    if (orman ? yes < 0.01 || lu > 125 : yes < 0.055 || lu > 105 || sap < 7.5 || G0 < R0) continue;
    const yy = h(X / B, Y / B), q = nokta(enlem(y + Y / B, n), boylam(x + X / B, n), R + yy); k.push(q[0] - M[0], q[1] - M[1], q[2] - M[2]);
    const t = s(i + 7, j + 13), par = Math.min(1.7, 92 / Math.max(45, lu)) * (0.85 + 0.3 * t), cam = orman && (yy > 900 || Math.abs(la) > 0.87) ? 0.75 + 0.25 * t : t > 0.86 ? 0.8 : 0.05;
    r.push(Math.min(255, R0 * par), Math.min(255, G0 * par * 1.04), Math.min(255, B0 * par * 0.9), cam * 255); b.push((orman ? 7.5 : 5) + s(i + 3, j + 5) * (orman ? 6 : 4.5), t);
  }
  const O = { konum: new Float32Array(k), renk: new Uint8Array(r), boy: new Float32Array(b) }; return [{ n: b.length / 2, merkez: M, ...O }, [O.konum.buffer, O.renk.buffer, O.boy.buffer]];
}
const IS = { isit, karo, bina, adlar, cati, catiYakin, agac };
self.onmessage = async ({ data }) => {
  bicim = data.bicim;
  try { const [s, akt] = await IS[data.is](data); self.postMessage({ no: data.no, ...s }, akt); }
  catch (e) { self.postMessage({ no: data.no, hata: String(e?.message ?? e) }); }
};
