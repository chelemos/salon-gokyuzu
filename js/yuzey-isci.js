// Ay ve Mars yüzeyi işçisi (Web Worker): uydu görüntüsü karoları + ölçülmüş yükseklik -> ağ; yakında taşların yeri.
// Eksenler cismin kendi eksenleri: x = (0°,0°), y = kuzey kutbu, z = -(0°, 90° doğu). Karolar boylam-enlem düzeninde: z basamağında 2^(z+1) x 2^z karo, her biri 180/2^z derece.
import { kademeler } from './sikistir.js';
import { zeminKur, zeminYuk, guc, DONEM } from './zemin.js';
import { CISIM } from './yuzeyler.js';
import { yukseklikAc, dizinAl, varMi, VERI } from './yuzey-yuk.js';
import { izCiz } from './yuzey-iz.js';
const D = Math.PI / 180, G = 32, S = G + 1, B = 512; let bicim = 'ham';

class Bellek {
  /** at: listeden düşeni boşaltan işlev; kullanan varken beklenir (birak ile bırakılır) */
  constructor(n, at) { this.n = n; this.at = at; this.m = new Map(); this.tut = new Map(); }
  tutan(k, d) { const s = (this.tut.get(k)?.s ?? 0) + d, t = this.tut.get(k) ?? {}; t.s = s; if (s > 0) this.tut.set(k, t); else { this.tut.delete(k); if (t.at) t.at.then(this.at, () => {}); } }
  bosalt() { for (const [e, q] of this.m) if (this.at) { const t = this.tut.get(e); if (t) t.at = q; else q.then(this.at, () => {}); } this.m.clear(); }
  al(k, uret) { let v = this.m.get(k); if (v) { this.m.delete(k); this.m.set(k, v); return v; } v = uret(); this.m.set(k, v); v.catch(() => this.m.delete(k)); if (this.m.size > this.n) { const [e, q] = this.m.entries().next().value; this.m.delete(e); if (this.at) { const t = this.tut.get(e); if (t) t.at = q; else q.then(this.at, () => {}); } } return v; }
}
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
async function getir(u, ms = 30000, kez = 2) {
  for (let i = 0; ; i++) {
    let c = null; try { c = await fetch(u, { signal: AbortSignal.timeout(ms) }); } catch (e) { if (i >= kez) throw e; }
    if (c?.ok) return c; if (c && c.status < 500 && c.status !== 429) return null;   // o karo yok
    if (i >= kez) throw new Error('karo ' + c?.status); await bekle(c?.status === 429 ? Math.min(20000, (+c.headers.get('retry-after') || 5) * 1000) : 500 * 3 ** i);
  }
}
const nokta = (la, lo, r) => [r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)];
const kutu = (z, x, y) => { const a = 180 / 2 ** z; return [90 - (y + 1) * a, 90 - y * a, x * a - 180, (x + 1) * a - 180]; };   // güney, kuzey, batı, doğu
const kesisir = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2], kaplar = (a, b) => a[0] <= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] >= b[3], HER = [-90, 90, -180, 180];

// ---- görüntü
const resB = new Bellek(36, (r) => r?.close());
/** Kaynak art arda düşerse bir dakika sorulmaz: arazi eldeki görüntüyle hemen çizilsin */
const dusen = {}; async function canliGetir(k, u) { const s = (dusen[k.k] ??= { n: 0, t: 0 }); if (s.t > Date.now()) throw new Error('kaynak kapalı'); try { const c = await getir(u, 10000, 1); s.n = 0; return c; } catch (e) { if (++s.n >= 4) { s.n = 0; s.t = Date.now() + 60000; } throw e; } }
/** kaynağın L basamağından tek karo; yoksa null */
const ad_ = (k, L, x, y) => `${k.k}/${L}/${x}/${y}`, kaynakKaro = (k, L, x, y) => resB.al(ad_(k, L, x, y), async () => { const c = await canliGetir(k, k.u(L, x, y)).catch((e) => { if (/karo 5/.test(e.message)) return null; throw e; }); if (!c) return null; const b = await c.blob(); if (b.size < (k.enaz ?? 0)) return null; return createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }).catch(() => null); });   // kaynağın kendisinde kesik duran karolar var: orada üst basamağın görüntüsü kalır
const tuval = () => new OffscreenCanvas(B, B).getContext('2d', { willReadFrequently: true });
/** karonun k katmanındaki görüntüsü -> { p: RGBA, a: 0-1 örtme payı (null: bütünüyle kaplı) } */
async function parca(k, z, x, y) {
  const g = tuval(); let var_ = false; if (k.tam) {   // 512 piksellik karolar: bizim karoyla aynı yer
    const L = Math.min(z, k.z1), f = 2 ** (z - L), X = Math.floor(x / f), Y = Math.floor(y / f), ad = ad_(k, L, X, Y); resB.tutan(ad, 1);
    try { const b = await kaynakKaro(k, L, X, Y); if (!b) return null; const s = b.width; g.imageSmoothingQuality = 'high'; g.drawImage(b, ((x - X * f) * s) / f, ((y - Y * f) * s) / f, s / f, s / f, 0, 0, B, B); } finally { resB.tutan(ad, -1); }
    const p = g.getImageData(0, 0, B, B).data; return { p, a: k.delik === false ? null : ortu(k, p, z, x, y) };
  }
  const L = Math.min(z + 1, k.z1), f = 2 ** (z + 1 - L);
  const kare = f === 1 ? [0, 1, 2, 3].map((i) => [x * 2 + (i & 1), y * 2 + (i >> 1)]) : [[Math.floor((x * 2) / f), Math.floor((y * 2) / f)]], adlar = kare.map((q) => ad_(k, L, ...q)); for (const a of adlar) resB.tutan(a, 1);
  try { const l = await Promise.all(kare.map((q) => kaynakKaro(k, L, ...q))); if (f === 1) l.forEach((b, i) => { if (!b) return; var_ = true; g.drawImage(b, (i & 1) * 256, (i >> 1) * 256, 256, 256); });
  else { const X = (x * 2) / f, Y = (y * 2) / f, [x0, y0] = kare[0], b = l[0]; if (b) { var_ = true; const s = b.width; g.imageSmoothingQuality = 'high'; g.drawImage(b, (X - x0) * s, (Y - y0) * s, (2 / f) * s, (2 / f) * s, 0, 0, B, B); } } } finally { for (const a of adlar) resB.tutan(a, -1); }
  if (!var_) return null; const p = g.getImageData(0, 0, B, B).data; return { p, a: k.delik === false ? null : ortu(k, p, z, x, y) };
}
/** Boş (siyah ya da saydam) yerler ve katmanın kenarı alttaki görüntüye yumuşakça geçer */
function ortu(k, p, z, x, y) {
  const a = new Float32Array(B * B), s0 = new Float32Array(B * B); let bos = 0, say = 0; const es = k.bos ?? 2;
  for (let i = 0, j = 0; i < a.length; i++, j += 4) { const d = p[j + 3] > 200 && Math.max(p[j], p[j + 1], p[j + 2]) > es; a[i] = d ? 1 : 0; if (!d) bos++; if (p[j + 3] > 200) s0[i] = 1; else say++; }
  if (bos === a.length) return a; const kb = k.b ?? HER, ku = kutu(z, x, y), kenar = !kaplar(kb, ku) || k.tuy; if (!bos && !kenar) return null;
  if (bos > 12) {   // küçük kara noktalar (derin gölge) boşluk değildir: önce genişlet, sonra aşındır, sonra yumuşat
    const kay = (f0, r, a) => { for (const [s, t] of [[1, B], [B, 1]]) { const w = new Float32Array(B); for (let j = 0; j < B; j++) { for (let i = 0; i < B; i++) w[i] = a[j * t + i * s]; for (let i = 0; i < B; i++) { let v = w[i]; for (let q = Math.max(0, i - r); q <= Math.min(B - 1, i + r); q++) v = f0(v, w[q]); a[j * t + i * s] = v; } } } };
    const yum_ = (r, a) => { for (let n = 0; n < 2; n++) for (const [s, t] of [[1, B], [B, 1]]) { const w = new Float32Array(B); for (let j = 0; j < B; j++) { for (let i = 0; i < B; i++) w[i] = a[j * t + i * s]; let top = 0; const al = (i) => w[Math.max(0, Math.min(B - 1, i))]; for (let i = -r; i <= r; i++) top += al(i); for (let i = 0; i < B; i++) { a[j * t + i * s] = top / (2 * r + 1); top += al(i + r + 1) - al(i - r); } } } };
    kay(Math.max, 5, a); kay(Math.min, 11, a); yum_(5, a); if (say) { kay(Math.min, 4, s0); yum_(4, s0); }   // saydam olan yer kesin boşluktur (paftalar arasındaki ince çizgi): incecik de olsa alttaki görüntü görünür
    for (let i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(a[i], say ? s0[i] : 1) * 1.6 - 0.6);
  }
  if (kenar) { const t = k.tuy ?? (kb[1] - kb[0]) * 0.05, en = (ku[1] - ku[0]) / B, yum = (d) => { const q = Math.min(1, Math.max(0, d / t)); return q * q * (3 - 2 * q); }; for (let j = 0; j < B; j++) { const la = ku[1] - (j + 0.5) * en, e = yum(Math.min(la - kb[0], kb[1] - la)); for (let i = 0; i < B; i++) { const lo = ku[2] + (i + 0.5) * en; a[j * B + i] *= Math.min(e, yum(Math.min(lo - kb[2], kb[3] - lo))); } } }
  return a;
}
/** Hazır karo (araclar/yuzey_gor.py): bütün gezegen 5. basamağa, gezilen yerler yarım metreye kadar */
const hazirKaro = (C, z, x, y) => resB.al(`p/${C.zemin}/${z}/${x}/${y}`, async () => { const c = await getir(`${VERI}${C.zemin}/g/${z}/${x}_${y}.webp`); return c ? createImageBitmap(await c.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) : null; });
async function hazirCiz(C, z, x, y, q) {   // q: hangi basamaktaki atadan
  const f = 2 ** (z - q), X = Math.floor(x / f), Y = Math.floor(y / f), ad = `p/${C.zemin}/${q}/${X}/${Y}`, g = tuval(); resB.tutan(ad, 1);
  try { const b = await hazirKaro(C, q, X, Y); if (!b) return null; g.imageSmoothingQuality = 'high'; g.drawImage(b, ((x - X * f) * B) / f, ((y - Y * f) * B) / f, B / f, B / f, 0, 0, B, B); } finally { resB.tutan(ad, -1); }
  return g.getImageData(0, 0, B, B).data;
}
/** tek kanal yumuşatma (dörtte bir ölçekte üç kutu); w: geçerli yerler */
function yumusat(a, w, r) {
  const K = 4, n = B / K, q = Math.max(1, Math.round(r / K)); let p = new Float32Array(n * n), v = new Float32Array(n * n);
  for (let j = 0; j < B; j++) for (let i = 0; i < B; i++) { const o = ((j / K) | 0) * n + ((i / K) | 0), k = w ? w[j * B + i] : 1; p[o] += a[j * B + i] * k; v[o] += k; }
  const kay = (f) => { for (const [s, t] of [[1, n], [n, 1]]) { const o = new Float32Array(n * n); for (let j = 0; j < n; j++) { const al = (i) => f[j * t + Math.max(0, Math.min(n - 1, i)) * s]; let top = 0; for (let i = -q; i <= q; i++) top += al(i); for (let i = 0; i < n; i++) { o[j * t + i * s] = top / (2 * q + 1); top += al(i + q + 1) - al(i - q); } } f = o; } return f; };
  for (let i = 0; i < 2; i++) { p = kay(p); v = kay(v); } for (let i = 0; i < p.length; i++) p[i] /= Math.max(1e-3, v[i]);
  const o = new Float32Array(B * B); for (let j = 0; j < B; j++) { const y = Math.min(n - 1.001, Math.max(0, (j + 0.5) / K - 0.5)), b = y | 0, t = y - b; for (let i = 0; i < B; i++) { const x = Math.min(n - 1.001, Math.max(0, (i + 0.5) / K - 0.5)), c = x | 0, s = x - c, k = b * n + c; o[j * B + i] = (p[k] * (1 - s) + p[k + 1] * s) * (1 - t) + (p[k + n] * (1 - s) + p[k + n + 1] * s) * t; } } return o;
}
/** Karonun 512 piksellik görüntüsü; bu yerde bu basamakta gerçek görüntü yoksa null (üstteki karonunki kullanılır). Dönen pik: gerçek ayrıntı (m/piksel). */
async function karoDoku(C, z, x, y) {
  const d = (await dizinAl(C.zemin)).g; if (varMi(d, z, x, y)) return hazirCiz(C, z, x, y, z);
  // hazır karonun olmadığı yer: ayrıntı doğrudan NASA'nın karolarından; açıklığı ve rengi hazır karonunkine uydurulur
  const ku = kutu(z, x, y), l = C.katman.filter((k) => z + (k.tam ? 0 : 1) >= k.z0 && z + (k.tam ? 0 : 1) <= k.z1 && kesisir(k.b ?? HER, ku)); if (!l.length) return null;
  let dus = false, q = z - 1; while (q > 2 && !varMi(d, q, x >> (z - q), y >> (z - q))) q--;
  const [T, ...pr] = await Promise.all([hazirCiz(C, z, x, y, q), ...l.map((k) => parca(k, z, x, y).catch(() => { dus = true; return null; }))]); if (!T || !pr.some((v) => v && (!v.a || v.a.some((a) => a > 0.02)))) return dus ? { dus } : null;
  const o = new Uint8ClampedArray(T), r = Math.min(110, 1.6 * 2 ** (z - q)), G_ = new Float32Array(B * B), Tg = new Float32Array(B * B); for (let i = 0, j = 0; i < Tg.length; i++, j += 4) Tg[i] = T[j] * 0.3 + T[j + 1] * 0.59 + T[j + 2] * 0.11;
  const Ty = yumusat(Tg, null, r);
  for (let n = l.length - 1; n >= 0; n--) {
    const v = pr[n]; if (!v) continue; for (let i = 0, j = 0; i < G_.length; i++, j += 4) G_[i] = v.p[j] * 0.3 + v.p[j + 1] * 0.59 + v.p[j + 2] * 0.11;
    const Gy = yumusat(G_, v.a, r); for (let i = 0, j = 0; i < G_.length; i++, j += 4) { const a = v.a ? v.a[i] : 1; if (a <= 0) continue; const m = Math.max(3, Tg[i]), k = Math.max(0.02, Ty[i] + (G_[i] - Gy[i]) * Math.min(l[n].kz ?? 2.4, Ty[i] / Math.max(4, Gy[i]))) / m; for (let c = 0; c < 3; c++) o[j + c] += (T[j + c] * k - o[j + c]) * a; }
  }
  for (let j = 3; j < o.length; j += 4) o[j] = 255; return o;
}

// ---- yükseklik: ölçülmüş arazi + üretilen küçük ayrıntı
const yukler = {}; const yuk = (g) => (yukler[g] ??= yukseklikAc(CISIM[g], getir, Bellek));
/** Ek ayrıntının bu ağ sıklığında görünebilen bölümü; sp: köşeler arası (m) */
const pay = (g, sp) => { const y = (a, b) => { const t = Math.min(1, Math.max(0, (b - sp) / (b - a))); return t * t * (3 - 2 * t); }; return [g[0] * y(12, 60), g[1] * y(0.9, 5), g[2] * y(0.12, 0.6)]; };
/** capa: üretilen dokunun başlangıç noktası [enlem, boylam] (derece) */
const yerel = (C, capa, la, lo) => [(lo - capa[1]) * D * C.R * Math.cos(capa[0] * D), (la - capa[0]) * D * C.R];

async function karo({ g, z, x, y, capa, pik }) {
  const C = CISIM[g], ku = kutu(z, x, y), ad = ku[1] - ku[0], en = Math.PI * C.R / 2 ** z, [px_, h] = await Promise.all([karoDoku(C, z, x, y), yuk(g).ac(ku, en / G)]), px = px_?.dus ? null : px_;
  const ort = [0, 0, 0]; if (px) { let n = 0; for (let j = 0; j < px.length; j += 412) { ort[0] += px[j]; ort[1] += px[j + 1]; ort[2] += px[j + 2]; n++; } for (let i = 0; i < 3; i++) ort[i] /= n * 255; }
  const mips = px && kademeler(px, B, B, bicim), pk = px ? en / B : pik, gc = pay(guc(pk), en / G), H = gc[0] + gc[1] + gc[2] > 0 ? zeminKur(C.zemin).H : null;
  const M = nokta((ku[0] + ku[1]) / 2 * D, (ku[2] + ku[3]) / 2 * D, C.R), yk = new Float32Array(S * S), konum = new Float32Array((S * S + 4 * S) * 3), egim = new Int8Array((S * S + 4 * S) * 4); let r = 0, tepe = -1e9;
  const yaz = (o, la, lo, R) => { const p = nokta(la * D, lo * D, R); for (let k = 0; k < 3; k++) konum[o * 3 + k] = p[k] - M[k]; r = Math.max(r, Math.hypot(konum[o * 3], konum[o * 3 + 1], konum[o * 3 + 2])); };
  for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) {
    const o = b * S + a, la = ku[1] - (b / G) * ad, lo = ku[2] + (a / G) * ad; let m = h(a / G, b / G); const ca = Math.max(0.02, Math.cos(la * D)), dx = (h((a + 0.5) / G, b / G) - h((a - 0.5) / G, b / G)) / (en * ca / G), dy = (h(a / G, (b - 0.5) / G) - h(a / G, (b + 0.5) / G)) / (en / G);
    const U = nokta(la * D, lo * D, 1), E = [-Math.sin(lo * D), 0, -Math.cos(lo * D)], N = [-Math.sin(la * D) * Math.cos(lo * D), Math.cos(la * D), Math.sin(la * D) * Math.sin(lo * D)], bo = 127 / Math.hypot(dx, dy, 1); for (let k = 0; k < 3; k++) egim[o * 4 + k] = (U[k] - E[k] * dx - N[k] * dy) * bo;
    if (H) m += zeminYuk(H, ...yerel(C, capa, la, lo), gc); yk[o] = m; tepe = Math.max(tepe, m); yaz(o, la, lo, C.R + m);
  }
  // etek: farklı basamaktaki komşuyla arada boşluk görünmesin
  let q = S * S; const e = Math.min(en * 0.08, 4000) + 0.02; for (const f of [(i) => [i, 0], (i) => [i, G], (i) => [0, i], (i) => [G, i]]) for (let i = 0; i < S; i++) { const [a, b] = f(i), o = b * S + a; egim.set(egim.subarray(o * 4, o * 4 + 4), q * 4); yaz(q++, ku[1] - (b / G) * ad, ku[2] + (a / G) * ad, C.R + yk[o] - e); }
  const [E0, N0] = yerel(C, capa, ku[1], ku[2]), kat = (v) => ((v % DONEM) + DONEM) % DONEM;
  return [{ mips, dus: !!px_?.dus, konum, yuk: yk, egim, merkez: M, r, tepe, pik: pk, ort, zem: [kat(E0), kat(N0), ad * D * C.R * Math.cos(capa[0] * D), -ad * D * C.R] }, [...(mips ?? []).map((m) => m.data.buffer), konum.buffer, yk.buffer, egim.buffer]];
}

// ---- taşlar: her hücrede hep aynı yerde (karo numarasından türeyen sayılar)
const say = (a, b, c) => { let t = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791)) | 0; return () => { t = (t + 0x6d2b79f5) | 0; let q = Math.imul(t ^ (t >>> 15), 1 | t); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; };
/** z, x, y: hücre; n: ortalama taş sayısı; b0, b1: en küçük ve en büyük boy (m); us: küçüğün çokluğu; bos: [[la, lo, m]] taş konmayan yerler (araçların altı) */
async function tas({ g, z, x, y, n, b0, b1, us, capa, pik, bos }) {
  const C = CISIM[g], ku = kutu(z, x, y), ad = ku[1] - ku[0], en = Math.PI * C.R / 2 ** z, h = await yuk(g).ac(ku, 0), H = zeminKur(C.zemin).H, gc = guc(pik), r = say(x, y, z * 31 + 7), M = nokta((ku[0] + ku[1]) / 2 * D, (ku[2] + ku[3]) / 2 * D, C.R), konum = [], boy = [], ek = [];
  // taşlar öbek öbektir: hücreler arası sayı dağınık
  const kac = Math.round(n * (0.35 + 1.5 * r() ** 1.6) * Math.cos((ku[0] + ku[1]) / 2 * D)); const ob = Array.from({ length: 3 }, () => [r(), r(), 0.06 + 0.2 * r()]);
  for (let i = 0; i < kac; i++) {
    let u = r(), v = r(); if (r() < 0.4) { const [a, b, w] = ob[i % 3], t = r() * 6.2832, q = w * Math.sqrt(-2 * Math.log(1 - r() * 0.98)); u = a + Math.cos(t) * q; v = b + Math.sin(t) * q; if (u < 0 || v < 0 || u > 1 || v > 1) continue; }
    const d = Math.min(b1, b0 / (1 - r() * (1 - (b0 / b1) ** us)) ** (1 / us)), la = ku[1] - v * ad, lo = ku[2] + u * ad, a = r(), t = r(), e = r();
    if (bos?.some(([p, q, m]) => Math.hypot((la - p) * D * C.R, (lo - q) * D * C.R * Math.cos(p * D)) < m + d)) continue;
    const en_ = yerel(C, capa, la, lo), p = nokta(la * D, lo * D, C.R + h(u, v)); ek.push(...[0, 1, 2].map((i) => (gc[i] > 0 ? zeminYuk(H, ...en_, gc.map((q, j) => (j === i ? q : 0))) : 0))); konum.push(p[0] - M[0], p[1] - M[1], p[2] - M[2]); boy.push(d, a * 6.2832, 0.55 + 0.4 * t, e);
  }
  const k = new Float32Array(konum), b = new Float32Array(boy), e = new Float32Array(ek); return [{ n: boy.length / 4, konum: k, boy: b, ek: e, merkez: M }, [k.buffer, b.buffer, e.buffer]];
}
/** (la, lo) noktasının yüksekliği: araç ve ad yerleştirmek için */
async function nokta1({ g, l, capa, pik }) { const C = CISIM[g], H = zeminKur(C.zemin).H, gc = guc(pik); return [{ y: await Promise.all(l.map(async ([la, lo]) => { const a = 0.002, h = await yuk(g).ac([la - a, la + a, lo - a, lo + a], 1); return h(0.5, 0.5) + zeminYuk(H, ...yerel(C, capa, la, lo), gc); })) }, []]; }

const iz = async ({ plan, n }) => { const p = izCiz(plan, n); return [{ p, n }, [p.buffer]]; };
/** yüzeyden çıkılınca saklanan görüntüler ve yükseklikler bırakılır */
const bosalt = async () => { resB.bosalt(); for (const k in yukler) { yukler[k].bosalt(); delete yukler[k]; } return [{}, []]; };
const IS = { bosalt, karo, tas, nokta: nokta1, iz };
self.onmessage = async ({ data }) => { bicim = data.bicim; try { const [v, t] = await IS[data.is](data); self.postMessage({ no: data.no, ...v }, t); } catch (e) { self.postMessage({ no: data.no, hata: e.message || String(e) }); } };
