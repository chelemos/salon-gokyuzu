// Yer bulma: yazarken öneri (Photon), yazılan her şeyi arama (Nominatim), çevrede türüne göre arama, yer ayrıntısı ve kayıtlı yerler.
// Hepsi OpenStreetMap verisi, anahtarsız. Kurallar: Nominatim'e yalnız kullanıcı "Ara" deyince ya da bir yer seçince, saniyede en çok bir istek; yazarken öneri yalnız Photon'dan.
import { nominatim } from './rota.js';
import { kusUcusu } from './cizim.js';
export const ARA_KAYNAK = 'Yerler: © OpenStreetMap katkıcıları, ODbL · arama: Photon (komoot) ve Nominatim';
const PHOTON = 'https://photon.komoot.io/', BELLEK = 'sg-kayit', SON = 'sg-son';
/** Çevrede arama türleri. e: Photon etiketleri, km: arama yarıçapı */
export const KATEGORI = [
  { k: 'eczane', ad: 'Eczane', renk: '#d93025', harf: 'E', km: 4, e: ['amenity:pharmacy'] },
  { k: 'hastane', ad: 'Hastane', renk: '#d93025', harf: 'H', km: 15, e: ['amenity:hospital'] },
  { k: 'market', ad: 'Market', renk: '#1f7ae0', harf: 'M', km: 3, e: ['shop:supermarket', 'shop:convenience'] },
  { k: 'lokanta', ad: 'Lokanta', renk: '#e0702a', harf: 'L', km: 3, e: ['amenity:restaurant', 'amenity:fast_food'] },
  { k: 'kafe', ad: 'Kafe', renk: '#8a5a1e', harf: 'K', km: 3, e: ['amenity:cafe'] },
  { k: 'firin', ad: 'Fırın, pastane', renk: '#b0722a', harf: 'F', km: 3, e: ['shop:bakery', 'shop:pastry'] },
  { k: 'benzin', ad: 'Benzinlik', renk: '#5a3fc0', harf: 'B', km: 12, e: ['amenity:fuel'] },
  { k: 'sarj', ad: 'Araç şarjı', renk: '#18a558', harf: 'Ş', km: 15, e: ['amenity:charging_station'] },
  { k: 'otopark', ad: 'Otopark', renk: '#2f5fd0', harf: 'P', km: 3, e: ['amenity:parking'] },
  { k: 'banka', ad: 'Banka, ATM', renk: '#2b7a4b', harf: '₺', km: 4, e: ['amenity:bank', 'amenity:atm'] },
  { k: 'otel', ad: 'Otel', renk: '#a0398a', harf: 'O', km: 8, e: ['tourism:hotel', 'tourism:guest_house', 'tourism:hostel'] },
  { k: 'cami', ad: 'Cami, ibadethane', renk: '#1f8a7a', harf: 'C', km: 5, e: ['amenity:place_of_worship'] },
  { k: 'okul', ad: 'Okul', renk: '#c77700', harf: 'O', km: 5, e: ['amenity:school', 'amenity:university', 'amenity:kindergarten'] },
  { k: 'park', ad: 'Park', renk: '#2e9e44', harf: 'P', km: 5, e: ['leisure:park', 'leisure:playground'] },
  { k: 'muze', ad: 'Müze', renk: '#7a4fc0', harf: 'M', km: 15, e: ['tourism:museum', 'tourism:gallery'] },
  { k: 'gezi', ad: 'Gezilecek yer', renk: '#c0399a', harf: 'G', km: 10, e: ['tourism:attraction', 'tourism:viewpoint', 'historic:monument', 'historic:castle', 'historic:archaeological_site'] },
  { k: 'durak', ad: 'Durak, istasyon', renk: '#1f7ae0', harf: 'D', km: 3, e: ['highway:bus_stop', 'railway:station', 'railway:tram_stop', 'amenity:bus_station'] },
  { k: 'guvenlik', ad: 'Polis, jandarma', renk: '#22408a', harf: 'P', km: 20, e: ['amenity:police'] },
];
const TUR = { 'amenity:pharmacy': 'Eczane', 'amenity:hospital': 'Hastane', 'amenity:clinic': 'Klinik', 'amenity:doctors': 'Muayenehane', 'amenity:dentist': 'Diş hekimi', 'shop:supermarket': 'Market', 'shop:convenience': 'Bakkal, büfe', 'shop:mall': 'Alışveriş merkezi', 'shop:bakery': 'Fırın', 'shop:pastry': 'Pastane', 'amenity:restaurant': 'Lokanta', 'amenity:fast_food': 'Hızlı yemek', 'amenity:cafe': 'Kafe', 'amenity:fuel': 'Benzinlik', 'amenity:charging_station': 'Araç şarj istasyonu', 'amenity:parking': 'Otopark', 'amenity:bank': 'Banka', 'amenity:atm': 'ATM', 'tourism:hotel': 'Otel', 'tourism:guest_house': 'Pansiyon', 'tourism:hostel': 'Hostel', 'amenity:place_of_worship': 'İbadethane', 'amenity:school': 'Okul', 'amenity:university': 'Üniversite', 'amenity:college': 'Yüksekokul', 'amenity:kindergarten': 'Anaokulu', 'leisure:park': 'Park', 'leisure:playground': 'Çocuk parkı', 'leisure:stadium': 'Stadyum', 'leisure:sports_centre': 'Spor merkezi', 'tourism:museum': 'Müze', 'tourism:gallery': 'Sanat galerisi', 'tourism:attraction': 'Gezilecek yer', 'tourism:viewpoint': 'Seyir noktası', 'tourism:zoo': 'Hayvanat bahçesi', 'tourism:theme_park': 'Lunapark', 'historic:monument': 'Anıt', 'historic:memorial': 'Anıt', 'historic:castle': 'Kale', 'historic:ruins': 'Kalıntı', 'historic:archaeological_site': 'Ören yeri', 'highway:bus_stop': 'Otobüs durağı', 'railway:station': 'İstasyon', 'railway:halt': 'Durak', 'railway:tram_stop': 'Tramvay durağı', 'amenity:bus_station': 'Otogar', 'aeroway:aerodrome': 'Havalimanı', 'amenity:police': 'Polis ya da jandarma', 'amenity:fire_station': 'İtfaiye', 'amenity:townhall': 'Belediye', 'amenity:library': 'Kitaplık', 'amenity:theatre': 'Tiyatro', 'amenity:cinema': 'Sinema', 'natural:peak': 'Dağ', 'natural:volcano': 'Yanardağ', 'natural:beach': 'Plaj', 'natural:water': 'Göl, su', 'natural:bay': 'Koy', 'waterway:river': 'Irmak', 'waterway:waterfall': 'Şelale', 'place:country': 'Ülke', 'place:state': 'Eyalet', 'place:province': 'İl', 'place:city': 'Şehir', 'place:town': 'İlçe, kasaba', 'place:village': 'Köy', 'place:hamlet': 'Mezra', 'place:suburb': 'Semt', 'place:quarter': 'Mahalle', 'place:neighbourhood': 'Mahalle', 'place:island': 'Ada', 'place:sea': 'Deniz', 'place:ocean': 'Okyanus' };
const GENEL = { highway: 'Cadde, sokak', building: 'Bina', boundary: 'Bölge', place: 'Yer', shop: 'Dükkân', office: 'İş yeri', tourism: 'Gezilecek yer', historic: 'Tarihî yer', natural: 'Doğa', leisure: 'Dinlence yeri', railway: 'Demiryolu', aeroway: 'Havacılık', healthcare: 'Sağlık', landuse: 'Alan', craft: 'Zanaat', man_made: 'Yapı', waterway: 'Su', amenity: 'Hizmet' };
export const turAd = (k, v) => TUR[k + ':' + v] ?? GENEL[k] ?? '';
/** büyük harf, Türkçe harf ve şapka ayrımı yapmadan karşılaştırmak için */
export const sade = (m) => m.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/['’.,()-]/g, ' ').replace(/\s+/g, ' ').trim();
const iste = async (u) => { const c = await fetch(u, { signal: AbortSignal.timeout(9000) }); if (!c.ok) throw new Error('arama ' + c.status); return c.json(); };
const adres = (p) => [...new Set([[p.street, p.housenumber].filter(Boolean).join(' '), p.district ?? p.locality, p.city ?? p.county, p.countrycode === 'TR' ? (p.state !== p.city ? p.state : '') : p.country].filter((q) => q && q !== p.name))].join(', ');
/** boy: sınır kutusu (derece) → bakış yüksekliği */
const yuks = (g, k) => Math.min(2.5e6, Math.max(350, Math.abs(k - g) * 111000 * 0.7));
function photonYer(f) {
  const p = f.properties, [lo, la] = f.geometry.coordinates, e = p.extent, ad = p.name || [p.street, p.housenumber].filter(Boolean).join(' '); if (!ad) return null;
  return { ad, la, lo, h: e ? yuks(e[1], e[3]) : 350, tur: p.osm_value === 'place_of_worship' && /cami|mescid/i.test(ad) ? 'Cami' : turAd(p.osm_key, p.osm_value), adres: adres(p), osm: p.osm_id ? `${p.osm_type}${p.osm_id}` : '' };
}
/** aynı yerin iki kaydı (alan ve nokta) listede bir kez dursun */
function tekle(l, m = 400) { const s = []; for (const q of l) if (q && !s.some((w) => sade(w.ad) === sade(q.ad) && kusUcusu(w, q) < m)) s.push(q); return s; }
/** Yazarken öneri; yakındakiler önce */
export async function oneri(m, yer) { const j = await iste(`${PHOTON}api/?q=${encodeURIComponent(m)}&limit=10${yer ? `&lat=${yer.la.toFixed(2)}&lon=${yer.lo.toFixed(2)}&zoom=11` : ''}`); return tekle((j.features ?? []).map(photonYer)); }
/** "39.92, 32.85" gibi yazılan koordinat; değilse null */
export function koordinat(m) { const e = m.trim().match(/^(-?\d{1,2}(?:[.,]\d+)?)\s*°?\s*([KNGS])?[\s,;]+(-?\d{1,3}(?:[.,]\d+)?)\s*°?\s*([DEBW])?$/i); if (!e) return null; const la = parseFloat(e[1].replace(',', '.')) * (/[GS]/i.test(e[2] ?? '') ? -1 : 1), lo = parseFloat(e[3].replace(',', '.')) * (/[BW]/i.test(e[4] ?? '') ? -1 : 1); return Math.abs(la) <= 85 && Math.abs(lo) <= 180 ? { ad: `${la.toFixed(4)}, ${lo.toFixed(4)}`, la, lo, h: 500, tur: 'Koordinat', adres: '' } : null; }
/** Yazılanı bütün dünyada arar ("Eyfel Kulesi" gibi Türkçe adlar da bulunur) */
export async function ara(m) {
  const j = await nominatim(`search?format=jsonv2&limit=10&accept-language=tr&addressdetails=1&extratags=1&q=${encodeURIComponent(m)}`);
  return tekle(j.map((q) => { const b = q.boundingbox?.map(Number); return { ad: (q.name || q.display_name.split(',')[0]).slice(0, 60), la: +q.lat, lo: +q.lon, h: b ? yuks(b[0], b[1]) : 350, tur: turAd(q.category, q.type), adres: nomAdres(q), osm: q.osm_id ? `${q.osm_type[0].toUpperCase()}${q.osm_id}` : '', ek: ekler(q) }; }));
}
function nomAdres(q) { const a = q.address ?? {}, tr = a.country_code === 'tr'; return [...new Set([[a.road ?? a.pedestrian, a.house_number].filter(Boolean).join(' '), a.neighbourhood ?? a.suburb ?? a.quarter ?? a.village, a.town ?? a.city_district ?? a.county, a.province ?? a.city ?? a.state, tr ? '' : a.country].filter((w) => w && w !== q.name))].join(', '); }
const ekler = (q) => { const e = q.extratags ?? {}; return { saat: e.opening_hours ?? '', tel: e.phone ?? e['contact:phone'] ?? '', site: (e.website ?? e['contact:website'] ?? '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''), viki: /^tr:/.test(e.wikipedia ?? '') ? e.wikipedia.slice(3) : '', tekerlek: e.wheelchair ?? '', mutfak: e.cuisine ?? '' }; };
const bilinen = new Map();
/** Seçilen yerin çalışma saati, telefonu, sitesi, açık adresi */
export async function ayrinti(osm) { if (bilinen.has(osm)) return bilinen.get(osm); const [q] = await nominatim(`lookup?format=jsonv2&accept-language=tr&addressdetails=1&extratags=1&osm_ids=${osm}`), s = q ? { ...ekler(q), adres: nomAdres(q) } : null; bilinen.set(osm, s); return s; }
/** Çevrede bu türden yerler, yakındaki önce: [{ ad, la, lo, u (m), ... }] */
export async function cevrede(kat, yer) {
  const al = async (km) => (await iste(`${PHOTON}reverse?lat=${yer.la.toFixed(5)}&lon=${yer.lo.toFixed(5)}&radius=${km}&limit=20&${kat.e.map((q) => 'osm_tag=' + q).join('&')}`)).features ?? []; let f = await al(kat.km); if (f.length < 3) f = await al(Math.min(50, kat.km * 6));
  return tekle(f.map((q) => { const w = photonYer(q); return w ?? { ad: turAd(q.properties.osm_key, q.properties.osm_value) || kat.ad, la: q.geometry.coordinates[1], lo: q.geometry.coordinates[0], h: 350, tur: kat.ad, adres: adres(q.properties), osm: q.properties.osm_id ? `${q.properties.osm_type}${q.properties.osm_id}` : '' }; }), 60).map((q) => ({ ...q, u: kusUcusu(yer, q) })).sort((a, b) => a.u - b.u).slice(0, 12);
}

// ---- çalışma saatleri (OpenStreetMap opening_hours yazımının yaygın kısmı)
const GUN = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'], GUNTR = { Mo: 'Pzt', Tu: 'Sal', We: 'Çar', Th: 'Per', Fr: 'Cum', Sa: 'Cmt', Su: 'Paz', PH: 'resmî tatil' }, AY = { Jan: 'Oca', Feb: 'Şub', Mar: 'Mar', Apr: 'Nis', May: 'May', Jun: 'Haz', Jul: 'Tem', Aug: 'Ağu', Sep: 'Eyl', Oct: 'Eki', Nov: 'Kas', Dec: 'Ara' };
/** { yazi, acik: true | false | null, tatil: resmî tatil kuralı var mı }; fark: o yerin saat farkı (sn), bilinmiyorsa null */
export function saatOku(m, fark, simdi = Date.now()) {
  if (!m) return null; if (/^24\/7$/.test(m.trim())) return { yazi: 'her gün 24 saat', acik: true };
  const yazi = m.replace(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/g, (q) => AY[q]).replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH)\b/g, (q) => GUNTR[q]).replace(/\b(off|closed)\b/g, 'kapalı').replace(/;\s*/g, ' · ').replace(/\s+/g, ' '); if (fark == null) return { yazi, acik: null };
  const t = new Date(simdi + fark * 1000), g = (t.getUTCDay() + 6) % 7, dk = t.getUTCHours() * 60 + t.getUTCMinutes(), gunler = [null, null];   // bugünün ve dünün (gece yarısını aşan) aralıkları; sonraki kural öncekini ezer
  for (const k of m.split(';').map((q) => q.trim()).filter(Boolean)) {
    const e = k.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?(?:\s*,\s*)?)*)\s*((?:\d{1,2}:\d{2}\s*-\s*\d{1,2}:\d{2}(?:\s*,\s*)?)+|off|closed)$/); if (!e) return { yazi, acik: null };
    const gn = new Set(); if (!e[1]) for (let i = 0; i < 7; i++) gn.add(i); else for (const p of e[1].split(',')) { const [a, b] = p.trim().split('-').map((q) => GUN.indexOf(q)); if (a < 0) continue; for (let i = a; ; i = (i + 1) % 7) { gn.add(i); if (b === undefined || i === b) break; } }
    const ar = /^\d/.test(e[2]) ? e[2].split(',').filter((q) => q.trim()).map((q) => q.split('-').map((w) => { const [s, d] = w.trim().split(':'); return +s * 60 + +d; })).map(([a, b]) => [a, b <= a ? b + 1440 : b]) : [];
    [g, (g + 6) % 7].forEach((q, i) => { if (gn.has(q)) gunler[i] = ar; });
  }
  return { yazi, tatil: /\bPH\b/.test(m), acik: (gunler[0] ?? []).some(([a, b]) => dk >= a && dk < b) || (gunler[1] ?? []).some(([, b]) => dk + 1440 < b) };
}

// ---- kayıtlı yerler ve son aramalar: yalnız bu cihazda durur
const oku = (k) => { try { const l = JSON.parse(localStorage.getItem(k)); return Array.isArray(l) ? l.filter((q) => q && typeof q.ad === 'string' && Number.isFinite(q.la) && Number.isFinite(q.lo)) : []; } catch { return []; } };
const yazL = (k, l) => { try { localStorage.setItem(k, JSON.stringify(l)); return true; } catch { return false; } };
const ayni = (a, b) => a.ad === b.ad && kusUcusu(a, b) < 60, kis_ = (q) => ({ ad: q.ad, la: q.la, lo: q.lo, h: q.h ?? 450, tur: q.tur ?? '', adres: q.adres ?? '', osm: q.osm ?? '' });
export const kayitlar = () => oku(BELLEK);
export const kayitliMi = (q) => oku(BELLEK).some((w) => ayni(w, q));
/** true: kaydedildi, false: silindi, null: tarayıcı izin vermedi */
export function kaydet(q) { const l = oku(BELLEK), i = l.findIndex((w) => ayni(w, q)); if (i >= 0) l.splice(i, 1); else l.unshift(kis_(q)); return yazL(BELLEK, l.slice(0, 60)) ? i < 0 : null; }
export const sonlar = () => oku(SON);
export function sonEkle(q) { yazL(SON, [kis_(q), ...oku(SON).filter((w) => !ayni(w, q))].slice(0, 8)); }
