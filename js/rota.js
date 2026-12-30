// Rota: iki nokta arasında gerçek yol ağında araba, yürüyüş ya da bisiklet yolu. Yol ve süre OpenStreetMap yol ağından hesaplanır
// (süre trafiksizdir). O anki trafik için aynı iki nokta Google Haritalar'da açılır: o bağlantı anahtar istemez.
import * as THREE from 'three';
import { enBoy } from './dunya.js';
import { topluBul, TOPLU_KAYNAK, topluYazi } from './toplu.js';
import { Serit, Pinler, hazirla, kusUcusu, sureYaz, sureKisa, kmYaz, kis, R, D } from './cizim.js';
export { kusUcusu, sureYaz, sureKisa, kmYaz, TOPLU_KAYNAK, topluYazi };
/** enCok: kuş uçuşu bu kadar metreden uzaksa süresi kendiliğinden sorulmaz (istenirse yine hesaplanır) */
export const KIP = {
  araba: { ad: 'Araba', ile: 'Arabayla', val: 'auto', yol: 'routed-car', google: 'driving', renk: '#2f7bff', enCok: 2e6 },
  yaya: { ad: 'Yürüyüş', ile: 'Yürüyerek', val: 'pedestrian', yol: 'routed-foot', google: 'walking', renk: '#e0702a', enCok: 6e4 },
  bisiklet: { ad: 'Bisiklet', ile: 'Bisikletle', val: 'bicycle', yol: 'routed-bike', google: 'bicycling', renk: '#18a558', enCok: 1.5e5 },
  toplu: { ad: 'Toplu taşıma', kisa: 'Toplu', ile: 'Toplu taşımayla', google: 'transit', renk: '#1486b8', enCok: 0 },   // yalnız istenince sorulur (toplu.js)
};
export const ROTA_KAYNAK = 'Yol ve süre: © OpenStreetMap katkıcıları, ODbL · hesap: Valhalla ve OSRM, FOSSGIS sunucuları';
/** o anki trafiği gösteren bağlantı (belgesi: developers.google.com/maps/documentation/urls) */
export const googleBag = (a, b, kip) => `https://www.google.com/maps/dir/?api=1&origin=${a.la.toFixed(6)}%2C${a.lo.toFixed(6)}&destination=${b.la.toFixed(6)}%2C${b.lo.toFixed(6)}&travelmode=${KIP[kip].google}`;

/** Servisler tek yerde: biri kapanırsa ya da değişmesi istenirse yalnız burası değişir. Kuralları LISANSLAR.md'de. */
const SERVIS = { valhalla: 'https://valhalla1.openstreetmap.de/route', osrm: 'https://routing.openstreetmap.de/', ad: 'https://nominatim.openstreetmap.org/' };
const iste = (u, ms) => fetch(u, { signal: AbortSignal.timeout(ms) });
const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
/** Sunucuların kuralı: ms içinde en çok n istek; fazlası sırasını bekler. bos(): şu an beklemeden kaç istek gider */
export const sinir = (n, ms) => { const son = [], f = async () => { const t = Date.now(), gir = son.length < n ? t : Math.max(t, son[0] + ms); son.push(gir); if (son.length > n) son.shift(); if (gir > t) await bekle(gir - t); }; f.bos = () => n - son.filter((q) => q > Date.now() - ms).length; return f; };
const yolSira = sinir(10, 60e3), adSira = sinir(1, 1100);
/** Nominatim: bütün uygulamada saniyede en çok bir istek */
export async function nominatim(yol, ms = 12000) { await adSira(); const c = await iste(SERVIS.ad + yol, ms); if (!c.ok) throw new Error('nominatim ' + c.status); return c.json(); }
/** sıkıştırılmış çizgi (6 basamak): [enlemler, boylamlar] */
export function cizgiCoz(m, bol = 1e6) {
  const la = [], lo = []; let i = 0, a = 0, b = 0; const al = () => { let r = 0, k = 0, c; do { c = m.charCodeAt(i++) - 63; r += (c & 31) * 2 ** k; k += 5; } while (c >= 32); return r % 2 ? -(r + 1) / 2 : r / 2; };
  while (i < m.length) { a += al(); b += al(); la.push(a / bol); lo.push(b / bol); } return [la, lo];
}
/** adimlar: [{ q: sokak adı, m: uzunluk }] → yolun çoğunu oluşturan en çok 4 ad, yol sırasıyla; ve hangi metreden sonra hangi sokak */
function sokaklar(adimlar, top) {
  const ad = new Map(), sok = []; let sira = 0, m = 0; for (const s of adimlar) { if (s.q) { const w = ad.get(s.q) ?? { q: s.q, m: 0, sira: sira++ }; w.m += s.m; ad.set(s.q, w); if (sok.at(-1)?.q !== s.q) sok.push({ m, q: s.q }); } m += s.m; }
  return { sok, yollar: [...ad.values()].sort((p, q) => q.m - p.m).slice(0, 4).filter((q) => q.m > top * 0.06).sort((p, q) => p.sira - q.sira).map((q) => q.q) };
}
// yol tarifinin sözleri kendimizin: iki servis de aynı sade Türkçeyle yazsın. [ok, söz]
const VAL = { 7: ['↑', 'Düz devam et'], 8: ['↑', 'Düz devam et'], 22: ['↑', 'Düz devam et'], 9: ['↗', 'Hafif sağa dön'], 10: ['→', 'Sağa dön'], 11: ['→', 'Keskin sağa dön'], 12: ['↓', 'U dönüşü yap'], 13: ['↓', 'U dönüşü yap'], 14: ['←', 'Keskin sola dön'], 15: ['←', 'Sola dön'], 16: ['↖', 'Hafif sola dön'], 17: ['↑', 'Bağlantı yoluna gir'], 18: ['↗', 'Sağdaki bağlantı yoluna gir'], 19: ['↖', 'Soldaki bağlantı yoluna gir'], 20: ['↗', 'Sağdaki çıkıştan çık'], 21: ['↖', 'Soldaki çıkıştan çık'], 23: ['↗', 'Sağdan devam et'], 24: ['↖', 'Soldan devam et'], 25: ['↑', 'Yola katıl'], 37: ['↗', 'Sağdan yola katıl'], 38: ['↖', 'Soldan yola katıl'], 28: ['↑', 'Feribota bin'], 29: ['↑', 'Feribottan in'], 39: ['↑', 'Asansöre bin'], 40: ['↑', 'Merdiveni kullan'], 41: ['↑', 'Yürüyen merdiveni kullan'], 42: ['↑', 'Binaya gir'], 43: ['↑', 'Binadan çık'] };
const YON = { uturn: ['↓', 'U dönüşü yap'], 'sharp right': VAL[11], right: VAL[10], 'slight right': VAL[9], straight: VAL[8], 'slight left': VAL[16], left: VAL[15], 'sharp left': VAL[14] };
const BASLA = ['●', 'Yola çık'], VAR = ['◆', 'Vardın'], kavsak = (n) => ['↻', n ? `Dönel kavşakta ${n}. çıkıştan çık` : 'Dönel kavşağa gir'];
/** Peş peşe gelen "düz devam et" adımları birleşir, dönel kavşaktan çıkış ayrı adım sayılmaz */
function sadele(l) { const s = []; for (const a of l) { const o = s.at(-1); if (o && (a.atla || (a.ne[1] === VAL[8][1] && (!a.q || a.q === o.q)))) { o.m += a.m; if (!o.q) o.q = a.q; } else s.push({ ...a }); } return s; }
/** 3 metrelik eşikle toplam çıkış ve iniş (küçük dalgalanmalar sayılmaz) */
function yokus(h) { let c = 0, i = 0, son = h[0]; for (const q of h) { const f = q - son; if (f > 3) { c += f; son = q; } else if (f < -3) { i -= f; son = q; } } return { cikis: Math.round(c), inis: Math.round(i) }; }
/** Valhalla: kent içinde ışıkları, dönüşleri hesaba katar (Kızılay–Ulus 8 dk; OSRM 4 dk der). En çok 1.500 km. */
async function valhalla(a, b, kip, uz) {
  await yolSira(); const c = await iste(`${SERVIS.valhalla}?json=${encodeURIComponent(JSON.stringify({ locations: [a, b].map((q) => ({ lat: +q.la.toFixed(6), lon: +q.lo.toFixed(6) })), costing: KIP[kip].val, language: 'tr-TR', units: 'kilometers', ...(uz < 1e5 && { alternates: 2 }), ...(uz < 6e4 && { elevation_interval: 30 }) }))}`, 15000), j = await c.json().catch(() => null);
  if (!c.ok || !j?.trip?.legs?.length) { const h = new Error('valhalla ' + (j?.error_code ?? c.status)); h.yok = [170, 171, 442].includes(j?.error_code); throw h; }
  return [j.trip, ...(j.alternates ?? []).map((q) => q.trip)].map((t) => {
    const la = [], lo = [], ad = [], yk = []; for (const l of t.legs) { const [p, q] = cizgiCoz(l.shape), i0 = la.length; la.push(...p); lo.push(...q); yk.push(...(l.elevation ?? [])); for (const s of l.maneuvers) { const n = s.type; ad.push({ q: s.street_names?.[0] ?? s.begin_street_names?.[0], m: s.length * 1000, i: i0 + s.begin_shape_index, atla: n === 27, ne: n < 4 ? BASLA : n < 7 ? VAR : n === 26 ? kavsak(s.roundabout_exit_count) : VAL[n] ?? VAL[8] }); } }
    const o = t.summary; return { m: o.length * 1000, s: o.time, la, lo, ad, parali: !!o.has_toll, feribot: !!o.has_ferry, ...(yk.length > 2 && yokus(yk)) };
  });
}
/** Yedek ve uzun yollar */
async function osrm(a, b, kip, uz) {
  await yolSira(); const c = await iste(`${SERVIS.osrm}${KIP[kip].yol}/route/v1/driving/${a.lo.toFixed(6)},${a.la.toFixed(6)};${b.lo.toFixed(6)},${b.la.toFixed(6)}?overview=full&geometries=polyline6&steps=true${uz < 1e5 ? '&alternatives=2' : ''}`, 25000), j = await c.json().catch(() => null);
  if (j?.code !== 'Ok' || !j.routes?.[0]) { const h = new Error('osrm ' + (j?.code ?? c.status)); h.yok = /NoRoute|NoSegment/.test(j?.code); throw h; }
  return j.routes.map((r) => { const [la, lo] = cizgiCoz(r.geometry); return { m: r.distance, s: r.duration, la, lo, feribot: r.legs.some((l) => l.steps.some((s) => s.mode === 'ferry')), ad: r.legs.flatMap((l) => l.steps.map((s) => { const n = s.maneuver.type; return { q: s.name || s.ref?.split(';')[0], m: s.distance, atla: /^exit r/.test(n), ne: n === 'depart' ? BASLA : n === 'arrive' ? VAR : /^(roundabout|rotary)$/.test(n) ? kavsak(s.maneuver.exit) : n === 'merge' ? VAL[25] : n === 'on ramp' ? VAL[/left/.test(s.maneuver.modifier) ? 19 : 18] : n === 'off ramp' ? VAL[/left/.test(s.maneuver.modifier) ? 21 : 20] : n === 'new name' ? VAL[8] : YON[s.maneuver.modifier] ?? VAL[8] }; })) }; });
}
/** Yollar, en iyisi önce: [{ m, s, n: nokta sayısı, la, lo, yollar, sok, tarif, uzakA, uzakB (m, seçilen yer ile yolun ucu arası), parali, feribot, cikis, inis }]; yol yoksa null */
export async function yolBul(a, b, kip) {
  if (kip === 'toplu') return topluBul(a, b);
  const uz = kusUcusu(a, b); let l = null, hata = null, yok = 0;
  // Valhalla uzun yolu reddeder: sınırına yakınsa doğrudan öbürü sorulur
  for (const f of uz > 1.1e6 ? [osrm] : [valhalla, osrm]) { try { l = await f(a, b, kip, uz); break; } catch (e) { console.warn(e.message); hata = e; if (e.yok) yok++; } }
  if (!l) { if (yok) return null; throw hata; }
  l = l.map((r) => {
    const n = r.la.length, uc = (q, i) => kusUcusu(q, { la: r.la[i], lo: r.lo[i] }); if (n < 2) return null; const o = hazirla({ ...r, ...sokaklar(r.ad, r.m), n, uzakA: uc(a, 0), uzakB: uc(b, n - 1) });
    let m = 0; o.tarif = sadele(r.ad.map((q) => { const s = { ...q, bas: q.i === undefined ? (m * o.top) / Math.max(1, r.m) : o.t[Math.min(n - 1, q.i)] }; m += q.m; return s; })); return o;
  }).filter((r) => r && Math.max(r.uzakA, r.uzakB) < 5000);
  return l.length ? l : null;
}
const adlar = new Map();
/** Noktanın adı: bina ya da iş yeri adı, yoksa sokak ve kapı numarası (yalnız kullanıcı nokta seçtiğinde bir istek) */
export async function yerAdi(la, lo) {
  const an = la.toFixed(5) + ',' + lo.toFixed(5); if (adlar.has(an)) return adlar.get(an);
  const j = await nominatim(`reverse?format=jsonv2&zoom=18&accept-language=tr&lat=${la.toFixed(5)}&lon=${lo.toFixed(5)}`, 9000), q = j.address ?? {}, sok = q.road ?? q.pedestrian ?? q.footway ?? '', semt = q.neighbourhood ?? q.suburb ?? q.quarter ?? q.village ?? q.town ?? q.city ?? '';
  const ad = (j.name && j.name !== sok ? j.name : sok ? sok + (q.house_number ? ` ${q.house_number}` : '') : semt || j.display_name?.split(',')[0] || '').slice(0, 44); adlar.set(an, ad); return ad;
}

export class Rota {
  constructor(dunya, sahne) {
    this.d = dunya; this.hal = 'bos'; this.kip = 'araba'; this.a = this.b = this.hedef = null; this.sonuc = {}; this.yok = {}; this.no = 0; this.gez = null; this.zaman = 0;
    this.s = new Serit(dunya); this.p = new Pinler(dunya, sahne); this.arac = aracYap(); this.arac.visible = false; dunya.ic.add(this.arac);
  }
  /** nokta seçiliyor mu: tetik uçurmaz, yer seçer */
  get seciyor() { return this.hal === 'a' || this.hal === 'b'; }
  /** seçili araçla seçili yol */
  get bulunan() { const q = this.hal === 'var' && this.sonuc[this.kip]; return q ? q.l[q.i] : null; }
  sil() { this.no++; this.hal = 'bos'; this.a = this.b = this.hedef = null; this.sonuc = {}; this.yok = {}; this.dur(); this.s.sil(); this.p.temizle(); }
  /** başlangıç ya da varış; ad verilmezse noktanın adı sorulur. degisti: panel yenilensin */
  koy(q, degisti) {
    const k = this.hal === 'b' ? 'b' : 'a'; if (k === 'a') { const h = this.hedef; this.sil(); this.hal = 'b'; this.hedef = h; } const n = { la: q.la, lo: q.lo, ad: q.ad ?? '' }; this[k] = n;
    this.pinYaz(k); if (!q.ad) yerAdi(q.la, q.lo).then((ad) => { if (this[k] !== n) return; n.ad = ad; this.pinYaz(k); degisti(); }, () => {});
    if (k === 'b') return this.hesapla(degisti); degisti();
  }
  async hesapla(degisti, kip = this.kip) {
    this.kip = kip; this.dur(); this.eski = false; const gecti = kip === 'toplu' && this.sonuc.toplu?.l.some((r) => r.kalkis < Date.now() - 60000);   // seferi kaçtıysa yeniden sorulur; yeni yanıt gelene kadar eskisi silinmez (metroda internet olmayabilir)
    if (this.sonuc[kip] && !gecti) { this.hal = 'var'; this.yerles(); degisti(); return; }
    const no = ++this.no, { a, b } = this; this.hal = 'araniyor'; this.s.sil(); this.pinYaz('b'); degisti();
    try { const l = await yolBul(a, b, kip); if (no !== this.no) return; if (l) this.sonuc[kip] = { l, i: 0 }; else { this.yok[kip] = true; delete this.sonuc[kip]; } if (kip === this.kip) { this.hal = l ? 'var' : 'yok'; if (l) this.yerles(); } } catch (e) { if (no !== this.no) return; console.warn(e.message); if (kip === this.kip) { this.eski = !!this.sonuc[kip]; this.hal = this.eski ? 'var' : 'hata'; if (this.eski) this.yerles(); } }   // beklerken öbür araca dönüldüyse onun yolu bozulmasın
    degisti(); if (kip === this.kip && this.hal === 'var') this.oburleri(degisti, no);
  }
  /** öbür araçlarla ne kadar sürdüğü de düğmelerde yazsın; kullanıcının sıradaki isteğine yer bırakır */
  async oburleri(degisti, no) {
    const { a, b } = this, uz = kusUcusu(a, b);
    for (const k of Object.keys(KIP)) { if (this.sonuc[k] || this.yok[k] || uz > KIP[k].enCok || yolSira.bos() < 4) continue; try { const l = await yolBul(a, b, k); if (no !== this.no) return; if (l) this.sonuc[k] = { l, i: 0 }; else this.yok[k] = true; degisti(); } catch { if (no !== this.no) return; } }
  }
  /** aynı araçla sıradaki seçenek yol */
  baska() { const q = this.sonuc[this.kip]; if (this.hal !== 'var' || q.l.length < 2) return; this.dur(); q.i = (q.i + 1) % q.l.length; this.yerles(); }
  sec(i) { const q = this.sonuc[this.kip]; if (this.hal !== 'var' || !q.l[i]) return; this.dur(); q.i = i; this.yerles(); }
  ters(degisti) { [this.a, this.b] = [this.b, this.a]; this.sonuc = {}; this.yok = {}; this.pinYaz('a'); this.hesapla(degisti); }
  yerles() { this.s.koy(this.bulunan, KIP[this.kip].renk); this.pinYaz('b'); }
  pinYaz(k) { const q = this[k]; if (!q) return; const r = k === 'b' && this.bulunan; this.p.koy(k, q, { harf: k === 'a' ? 'A' : 'B', renk: k === 'a' ? '#1f9d55' : '#d93025', s1: r ? `${sureKisa(r.s)} · ${kmYaz(r.m)}` : k === 'a' ? 'Başlangıç' : 'Varış', s2: q.ad || '…', sira: k === 'a' ? 14 : 14.2 }); }

  // ---- yolu izle: araba önde gider, sen arkasından yüksekten bakarsın; bakış yönün kendiliğinden dönmez (gözlükte mide bulandırır)
  /** m metredeki yer; uçların dışı doğrultu boyunca uzar */
  yerAt(m, o = []) {
    const r = this.bulunan, t = r.t; let i = 0, j = r.n - 1; const q = kis(m, 0, r.top); while (j - i > 1) { const k = (i + j) >> 1; if (t[k] <= q) i = k; else j = k; }
    const s = (q - t[i]) / Math.max(1e-6, t[j] - t[i]); for (let k = 0; k < 3; k++) o[k] = r.u[i * 3 + k] * (1 - s) + r.u[j * 3 + k] * s; const b = Math.hypot(...o); for (let k = 0; k < 3; k++) o[k] /= b;
    if (m !== q) { const w = Math.min(r.top, 60), e = m < 0 ? this.yerAt(w) : this.yerAt(r.top - w), f = (m - q) / (m < 0 ? w : -w); const y = o.map((v, k) => v + (e[k] - v) * f), bb = Math.hypot(...y); for (let k = 0; k < 3; k++) o[k] = y[k] / bb; }
    return o;
  }
  /** kıvrımları yumuşatılmış yol: kamera zikzak çizmesin */
  ortaAt(m, w) { const o = [0, 0, 0]; for (let i = -3; i <= 3; i++) { const q = this.yerAt(m + (i / 3) * w); for (let k = 0; k < 3; k++) o[k] += q[k] * (4 - Math.abs(i)); } const b = Math.hypot(...o); return o.map((v) => v / b); }
  /** m metrede hangi sokaktayız */
  sokakAt(m) { const l = this.bulunan?.sok ?? []; let q = ''; for (const s of l) { if (s.m > m + 5) break; q = s.q; } return q; }
  /** izleme ölçüsü: akış yormasın diye yükseklik hıza göre */
  olcu() { const L = this.bulunan.top, T = kis(25 + Math.sqrt(L) * 0.35, 30, 150), v = L / T; return { v, h: kis(v / 0.42, 90, 9000) }; }
  /** yolun m metresindeki yönü, kuzeyden saat yönünde derece */
  basYon(h, m = 0) { const [a, b] = [this.yerAt(m), this.yerAt(Math.min(this.bulunan.top, m + h * 2.5))], [la, lo] = enBoy(a), [lb, lc] = enBoy(b); return Math.atan2((lc - lo) * Math.cos(la * D), lb - la) / D; }
  basla() { const { v, h } = this.olcu(); this.gez = { m: 0, v, h, bekle: false }; this.arac.visible = true; this.d.surucu = (dt) => this.sur(dt); }
  sur(dt) {
    const g = this.gez, d = this.d; if (!g || !this.bulunan) { this.dur(); return; }
    if (!g.bekle) { const L = this.bulunan.top, uc = kis(Math.min(g.m + g.v * 0.6, (L - g.m) * 1.2) / (g.v * 2.5), 0.06, 1); g.m = Math.min(L, g.m + g.v * uc * dt); if (g.m >= L - 1) { g.m = L; g.bekle = g.bitti = true; g.bitince?.(); } }
    const u = this.ortaAt(g.m - g.h * ARKA, g.h * 0.9); d.C = u.map((q) => q * (R + d.zeminY + g.h)); d.duzelt(); d.otur = g.h; this.s.u.uGecti.value = g.m;
    // yalnız düz ekranda: araba önde kalsın diye dünya yavaşça döner. Gözlükte başını sen çevirirsin.
    if (this.takip?.()) { const v = this.yerAt(g.m), B = d.B, ic = (b) => v[0] * b[0] + v[1] * b[1] + v[2] * b[2] - (u[0] * b[0] + u[1] * b[1] + u[2] * b[2]), a = Math.atan2(ic(B.r), ic(B.f)), k = kis(a * 0.9 * dt, -0.6 * dt, 0.6 * dt), c = Math.cos(k), s = Math.sin(k), y = [0, 1, 2].map((i) => B.f[i] * c + B.r[i] * s); d.F = y; d.duzelt(); }
  }
  /** kaldığı yerden sürer; birakti ise kamera önce arabanın arkasına alınır (çağıran karartır) */
  devam() { const g = this.gez; if (!g) return; if (g.bitti) { g.m = 0; g.bitti = false; } g.bekle = g.birakti = false; this.d.surucu = (dt) => this.sur(dt); }
  dur() { this.gez = null; this.d.surucu = null; this.arac.visible = false; this.s.u.uGecti.value = 0; }
  /** m metredeyken içinde olunan tarif adımının sırası */
  adimAt(m) { const l = this.bulunan?.tarif ?? []; let i = 0; while (i + 1 < l.length && l[i + 1].bas <= m + 3) i++; return i; }
  /** her kare: şerit, işaretler ve yoldaki araç yerine konur */
  adim(dt, bas, acik) {
    this.zaman += dt; const d = this.d, r = this.bulunan; this.s.adim(dt, acik && !!r); this.p.adim(bas, acik); if (!acik) { this.arac.visible = false; return; }
    if (this.gez && !d.surucu) this.gez.bekle = this.gez.birakti = true;   // çubuğa dokunan kendi uçar, "devam" deyince araç kaldığı yerden
    const g = this.gez; this.arac.visible = !!g && !!r; if (!this.arac.visible) return;
    const u = this.yerAt(g.m), i = this.yerAt(Math.min(r.top, g.m + 4)), e = this.yerAt(Math.max(0, g.m - 4)), [la, lo] = enBoy(u), z = R + (d.yukseklikte(la, lo) ?? d.zemin), p = u.map((q) => q * z), v = p.map((q, k) => q - d.C[k]), m = Math.hypot(...v), f = i.map((q, k) => q - e[k]), y = _y.set(...u), F = _f.set(...f).normalize(), S = _s.crossVectors(F, y).normalize();
    const yuru = r.par?.findLast((q) => q.bas <= g.m)?.w; for (const q of this.arac.children) q.visible = q.name === (yuru ? 'yaya' : this.kip);
    this.arac.quaternion.setFromRotationMatrix(_m.makeBasis(S, y, F.crossVectors(y, S).negate())); this.arac.scale.setScalar(Math.max(1, m * (this.kip === 'araba' ? 0.011 : 0.018))); this.arac.position.set(...v).addScaledVector(y, 1 + m * 0.005);
  }
}
/** yolu izlerken önden giden küçük model: araba, yürüyen ya da bisikletli */
function aracYap() {
  const k = new THREE.Group(), grup = (ad) => { const g = new THREE.Group(); g.name = ad; k.add(g); return (e, y, b, x, yy, z, ust, yan, egim = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(e, y, b), [yan, yan, ust, yan, yan, yan].map((c) => new THREE.MeshBasicMaterial({ color: c, transparent: true }))); m.position.set(x, yy, z); m.rotation.x = egim; m.renderOrder = 12.6; g.add(m); }; };
  let q = grup('araba'); q(1.9, 0.75, 4.4, 0, 0.75, 0, '#ff5a45', '#d5301f'); q(1.62, 0.62, 2.2, 0, 1.4, 0.25, '#ff6f5b', '#2b3a52'); for (const x of [-0.9, 0.9]) for (const z of [-1.35, 1.35]) q(0.3, 0.7, 0.7, x, 0.4, z, '#20242c', '#14171d'); for (const x of [-0.6, 0.6]) q(0.42, 0.2, 0.1, x, 0.85, -2.2, '#fff3c4', '#fff3c4');
  const insan = (y, egim) => { q(0.52, 0.72, 0.3, 0, y + 0.36, egim ? 0.1 : 0, '#ff8a3c', '#e0702a', egim); q(0.3, 0.32, 0.3, 0, y + 0.92, egim ? -0.12 : 0, '#5a3a22', '#f0c49a'); for (const x of [-0.33, 0.33]) q(0.14, 0.62, 0.16, x, y + 0.4, egim ? -0.18 : x * 0.5, '#e0702a', '#c65f20', egim ? -0.9 : x); };
  q = grup('yaya'); insan(0.85, 0); for (const x of [-0.14, 0.14]) q(0.2, 0.86, 0.22, x, 0.43, x * 1.1, '#2b3a52', '#22304a', -x * 2.4);
  q = grup('bisiklet'); insan(1.0, -0.35); for (const z of [-0.62, 0.62]) for (let i = 0; i < 4; i++) q(0.07, 0.68, 0.1, 0, 0.36, z, '#14171d', '#14171d', (i * Math.PI) / 4); q(0.08, 0.1, 1.1, 0, 0.72, 0, '#18a558', '#118243'); q(0.6, 0.07, 0.07, 0, 1.12, -0.6, '#14171d', '#14171d'); for (const x of [-0.12, 0.12]) q(0.15, 0.62, 0.17, x, 0.72, 0.05 + x, '#2b3a52', '#22304a', -0.5 + x * 2);
  q = grup('toplu'); q(2.5, 2.5, 11, 0, 1.75, 0, '#e8eef8', '#1486b8'); q(2.54, 0.8, 10.2, 0, 2.25, 0, '#e8eef8', '#22304a'); for (const x of [-1.15, 1.15]) for (const z of [-3.6, 3.4]) q(0.36, 1, 1, x, 0.5, z, '#20242c', '#14171d'); for (const x of [-0.8, 0.8]) q(0.4, 0.24, 0.1, x, 0.95, -5.52, '#fff3c4', '#fff3c4');
  return k;
}
/** kamera arabanın kaç yükseklik boyu gerisinde (1,9: araba ufkun 28° altında) */
export const ARKA = 1.9;
const _y = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();
