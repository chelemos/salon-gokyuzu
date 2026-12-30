// Toplu taşıma: iki nokta arasında otobüs, metro, tren, vapur seçenekleri. Seferler Transitous'tan gelir: gönüllülerin, işletmecilerin açık tarifelerinden
// işlettiği ücretsiz hizmet, anahtar istemez (kuralları LISANSLAR.md'de). Saatler tarife saatidir, araçların canlı yeri değildir.
import { cizgiCoz, sinir, kusUcusu } from './rota.js';
import { hazirla } from './cizim.js';
const UC = 'https://api.transitous.org/api/v6/plan';
export const TOPLU_KAYNAK = 'Sefer ve saat: Transitous (transitous.org/sources) ve işletmecilerin açık tarifeleri · Yürüyüş: © OpenStreetMap katkıcıları';
const YURU = '#e0702a';
// [ad, "… ile" değil "615 otobüsü" gibi okunan söz, renk, dairedeki harf]
const TUR = { BUS: ['otobüs', 'otobüsü', '#1486b8', 'O'], SUBWAY: ['metro', 'metrosu', '#cf2f6e', 'M'], TRAM: ['tramvay', 'tramvayı', '#c97a00', 'T'], RAIL: ['tren', 'treni', '#7a4fd0', 'T'], FERRY: ['vapur', 'vapuru', '#0b6fa8', 'V'], FUNICULAR: ['füniküler', 'füniküleri', '#8a6d1f', 'F'], AERIAL_LIFT: ['teleferik', 'teleferiği', '#8a6d1f', 'T'], AIRPLANE: ['uçak', 'uçağı', '#5a6b8c', 'U'] };
const turu = (m) => TUR[m] ?? (m === 'COACH' ? TUR.BUS : /RAIL|SUBURBAN|LONG_DISTANCE/.test(m) ? TUR.RAIL : /METRO/.test(m) ? TUR.SUBWAY : /LIFT|CABLE/.test(m) ? TUR.AERIAL_LIFT : ['araç', 'aracı', '#1486b8', 'O']);
/** "15 TEMMUZ KIZILAY" → "15 Temmuz Kızılay"; kısaltmalar büyük kalır */
const KISALT = /^(AŞTİ|ODTÜ|OSB|AVM|TCDD|MTA|EGO|DSİ|GATA|TBMM|İETT|TOKİ|TEDAŞ|PTT|TRT|YHT|MEB|TSE|BMC|ASKİ|TÜİK|[IVX]+|[B-DF-HJ-NP-TV-ZÇĞŞ]{1,4})$/;
export const adYap = (m = '', tz = 'Europe/Istanbul') => {
  m = m.trim(); const d = tz === 'Europe/Istanbul' ? 'tr' : 'und', kucult = (k) => (KISALT.test(k) ? k : k[0] + k.slice(1).toLocaleLowerCase(d));   // I harfi yalnız Türkçede ı olur
  return m === m.toLocaleUpperCase(d) && /\p{Lu}{3}/u.test(m) ? m.replace(/\([^)]*\)|\p{Lu}+/gu, (k) => (k[0] !== '(' ? kucult(k) : /\p{Lu}{4}/u.test(k) ? k.replace(/\p{Lu}+/gu, kucult) : k)) : m;
};
/** işletmecinin hat rengi; beyaz oklar ve yazı okunmayacak kadar açıksa kullanılmaz */
const renk = (h, y) => { if (!/^[0-9a-f]{6}$/i.test(h ?? '')) return y; const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); return r * 0.3 + g * 0.59 + b * 0.11 < 165 ? '#' + h : y; };
const dk = (s) => Math.max(1, Math.round(s / 60));
/** Saat, durağın kendi saat diliminde; bugün değilse günü de */
export function saat(t, tz) {
  const s = bicim('s', tz, t), g = bicim('g', tz, t); return g === bicim('g', tz, Date.now()) ? s : g === bicim('g', tz, Date.now() + 864e5) ? `yarın ${s}` : `${bicim('u', tz, t)} ${s}`;
}
// biçimleyici kurmak pahalı (panel saniyede bir yenileniyor): her saat dilimi için bir kez
const BICIM = { s: { hour: '2-digit', minute: '2-digit' }, g: { year: 'numeric', month: 'numeric', day: 'numeric' }, u: { day: 'numeric', month: 'long' } }, bicimler = new Map();
function bicim(b, tz, t) { let f = bicimler.get(b + tz); if (!f) bicimler.set(b + tz, (f = new Intl.DateTimeFormat('tr-TR', { ...BICIM[b], timeZone: tz }))); return f.format(t); }
/** Bir seçenek → rota.js'in yol biçimi. par: hangi metreden sonra hangi renk (w: yürüyüş, noktalı) */
function yolYap(q) {
  const la = [], lo = [], par = [], tarif = [], sok = [], hat = [], dilim = q.legs.flatMap((l) => [l.from.tz, l.to.tz]).filter(Boolean), tz = dilim[0], tzV = dilim.at(-1); let yuru = 0;
  const ekle = (a, o) => { const n = la.length; if (n && Math.abs(la[n - 1] - a) + Math.abs(lo[n - 1] - o) < 3e-6) return; la.push(a); lo.push(o); };
  q.legs.forEach((l, i) => {
    const w = l.mode === 'WALK', g = l.legGeometry, [p, r] = g?.points ? cizgiCoz(g.points, 10 ** (g.precision ?? 6)) : [[], []], i0 = Math.max(0, la.length - 1); if (p.length < 2) { p.splice(0, 9, l.from.lat, l.to.lat); r.splice(0, 9, l.from.lon, l.to.lon); } p.forEach((v, k) => ekle(v, r[k]));
    const T = turu(l.mode), bas = Date.parse(l.startTime), son = Date.parse(l.endTime), son_ = i === q.legs.length - 1;
    if (w) { yuru += l.duration; par.push({ i: i0, renk: YURU, w: 1 }); if (l.duration < 30) return;
      tarif.push({ i: i0, ne: ['↑', i && !son_ ? 'Aktarma' : 'Yürü'], q: son_ ? '' : adYap(l.to.name, l.to.tz), sag: `${dk(l.duration)} dk`, alt: l.distance > 5 ? `${Math.round(l.distance / 10) * 10} metre` : 'yürüyerek', renk: YURU }); sok.push({ i: i0, q: 'yürüyüş' }); return; }
    let ad = (l.displayName || l.routeShortName || '').trim(); const ank = /ankara_/.test(l.routeId ?? ''); if (ank) ad = ad.replace(/-[GD]$/, '');   // Ankara'da son harf gidiş ve dönüşü ayırıyor
    const soz = ank && ad === 'A1' ? 'Ankaray' : ank && ad === 'B1' ? 'Başkentray' : ad ? `${ad} ${T[1]}` : T[0][0].toLocaleUpperCase('tr') + T[0].slice(1), c = renk(l.routeColor, T[2]), n = (l.intermediateStops?.length ?? 0) + 1, yon = adYap(l.headsign || l.tripTo?.name || '', l.from.tz);
    par.push({ i: i0, renk: c, w: 0 }); sok.push({ i: i0, q: soz }); hat.push({ ad: ad && ad.length < 9 ? ad : soz, soz, durak: adYap(l.from.name, l.from.tz), t: bas, tz: l.from.tz, tur: T[0] });
    tarif.push({ i: i0, ne: [ad && ad.length < 5 ? ad : T[3], soz], q: yon ? `${yon} yönü` : '', renk: c, sag: `${dk(l.duration)} dk`, alt: `${saat(bas, l.from.tz ?? tz)} ${adYap(l.from.name, l.from.tz)} → ${saat(son, l.to.tz ?? tzV)} ${adYap(l.to.name, l.to.tz)} · ${n} durak` });
  });
  tarif.push({ i: la.length - 1, ne: ['◆', 'Vardın'], renk: '#d93025', sag: saat(Date.parse(q.endTime), tzV) });
  if (!hat.length || la.length < 2) return null; const r = hazirla({ la, lo, n: la.length }), t = (k) => r.t[Math.min(r.n - 1, k)]; for (const k of [par, tarif, sok]) for (const s of k) s.bas = s.m = t(s.i);
  return Object.assign(r, { m: r.top, s: q.duration, par, sok, yollar: [], hat, yuru, tz, tzV, kalkis: Date.parse(q.startTime), varis: Date.parse(q.endTime), aktarma: hat.length - 1, tarif: tarif.map((s) => ({ ...s, m: 0 })) });
}
let sira = null;
/** Seçenekler, en iyisi önce; bu iki yer için sefer yoksa null */
export async function topluBul(a, b) {
  sira ??= sinir(6, 60e3); await sira(); const n = (q) => `${q.la.toFixed(5)},${q.lo.toFixed(5)}`;
  const c = await fetch(`${UC}?fromPlace=${n(a)}&toPlace=${n(b)}&maxPreTransitTime=1800&maxPostTransitTime=1800&numItineraries=5&detailedTransfers=false&language=tr`, { signal: AbortSignal.timeout(20000) }); if (!c.ok) throw new Error('toplu ' + c.status);
  const l = ((await c.json()).itineraries ?? []).filter((q) => !q.legs.some((s) => s.cancelled)).map(yolYap).filter(Boolean); if (!l.length) return null;
  // erken varan önce; her aktarma 4 dakika, 10 dakikadan sonraki yürüyüşün yarısı geç varmış sayılır
  const puan = (r) => r.varis / 1000 + r.aktarma * 240 + Math.max(0, r.yuru - 600) * 0.5, uc = (q, r, i) => kusUcusu(q, { la: r.la[i], lo: r.lo[i] });
  return l.sort((p, q) => puan(p) - puan(q)).slice(0, 4).map((r) => Object.assign(r, { uzakA: uc(a, r, 0), uzakB: uc(b, r, r.n - 1) }));
}
/** Panelin yazısı: ne zaman çıkılır, ilk araç, aktarma, yürüyüş */
export function topluYazi(r) {
  const h = r.hat[0], d = Math.round((r.kalkis - Date.now()) / 60000), otobus = /Istanbul/.test(r.tz) && r.la[0] > 40.75 && r.la[0] < 41.6 && r.lo[0] > 27.9 && r.lo[0] < 29.95;
  return [`${d < -1 ? `Yola çıkma saati geçti (${saat(r.kalkis, r.tz)})` : `${saat(r.kalkis, r.tz)} yola çık${d > 0 && d < 90 ? ` (${d} dakika sonra)` : d <= 0 ? ' (hemen)' : ''}`}: ${h.soz}, ${saat(h.t, h.tz ?? r.tz)}, ${h.durak}.`, `${r.aktarma ? r.aktarma + ' aktarma' : 'Aktarmasız'}, ${dk(r.yuru)} dakika yürüyüş.`, saat(r.varis, r.tz) !== saat(r.varis, r.tzV) ? 'Varış, oranın kendi saatiyle yazılıdır.' : '', 'Tarife saati, canlı değil.', otobus ? 'İstanbul\'da yalnız otobüsler var; metro, Marmaray ve vapur için "Google\'da aç".' : ''].filter(Boolean).join(' ');
}
