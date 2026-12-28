// Yer bilgisi: Türkçe Vikipedi'den yazı ve fotoğraf, çevredeki önemli yerler, Open-Meteo'dan o anki hava ve yerel saat.
// Hepsi anahtarsız ve isteğe bağlı: gelmezse gezinti etkilenmez. Hava için koordinat yaklaşık 1 kilometreye yuvarlanır.
const V = 'https://tr.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&action=query&redirects=1&';
const bellek = new Map();
async function al(u, kez = 0) {
  if (bellek.has(u)) return bellek.get(u);
  const c = await fetch(u, { signal: AbortSignal.timeout(9000) }); if (!c.ok) throw new Error('bilgi ' + c.status);
  const j = await c.json();
  // Vikipedi yoğunken 200 ile "meşgul" der: bunu "sonuç yok" sayma, saklama; kısa arayla iki kez daha sor
  if (j.error) { if (kez > 1) throw new Error('bilgi ' + j.error.code); await new Promise((r) => setTimeout(r, 900 * (kez + 1))); return al(u, kez + 1); }
  if (bellek.size > 60) bellek.delete(bellek.keys().next().value); bellek.set(u, j); return j;
}
const uz = (a, b, c, d) => Math.hypot((a - c) * 111.2, (b - d) * 111.2 * Math.cos((a * Math.PI) / 180));   // km
/** Yazıyı panele sığan sayfalara böler; cümle ortasından kesmez. */
export function sayfala(m, n = 620) {
  const s = []; let k = '';
  for (const c of m.replace(/\s+/g, ' ').trim().match(/.+?(?:[.!?]["”’)]*(?=\s+["“(]?[A-ZÇĞİÖŞÜ0-9])|$)/g) ?? []) { const t = c.trim(); if (!t) continue; if (k && k.length + t.length > n) { s.push(k); k = t; } else k = k ? k + ' ' + t : t; }
  if (k) s.push(k); return s;
}
/** Madde: { ad, sayfalar, foto: {url, hak} | null } */
export async function madde(ad) {
  const j = await al(V + 'prop=extracts%7Cpageimages&explaintext=1&exsectionformat=plain&exintro=1&piprop=thumbnail%7Cname&pithumbsize=640&titles=' + encodeURIComponent(ad)), p = j.query?.pages?.[0];
  if (!p || p.missing || !p.extract) return null;
  // okunuş ve başka dillerdeki adları taşıyan ayraçlar panelde yer kaplamasın
  const metin = p.extract.replace(/\s*\((?=[^()]*(?:\/|\[|:|;|okunuş|telaffuz|IPA|İngilizce|Latince|Yunanca|Arapça|Osmanlı))[^()]*(?:\([^()]*\)[^()]*)*\)/gi, '').replace(/\s+([,.;])/g, '$1');
  const m = { ad: p.title, sayfalar: sayfala(metin), foto: null };
  if (p.pageimage && p.thumbnail && !/\.svg$/i.test(p.pageimage)) {
    try {   // lisansı bilinmeyen görüntü gösterilmez
      const i = (await al(V + 'prop=imageinfo&iiprop=extmetadata&iiextmetadatafilter=Artist%7CLicenseShortName&titles=' + encodeURIComponent('Dosya:' + p.pageimage))).query.pages[0].imageinfo?.[0]?.extmetadata, l = i?.LicenseShortName?.value ?? '';
      if (/^(cc|public|pd|attribution|gfdl|no restr)/i.test(l)) { const d = new DOMParser().parseFromString(i.Artist?.value ?? '', 'text/html').body.textContent.replace(/\s+/g, ' ').trim(); m.foto = { url: p.thumbnail.source, hak: `${(d || 'Wikimedia Commons').slice(0, 60)}, ${l}` }; }
    } catch { /* fotoğrafsız da olur */ }
  }
  return m;
}
/** Çevredeki yerler: [{ ad, la, lo, u (km), boy }], önemlisi önce (madde uzunluğu / uzaklık) */
export async function cevre(la, lo, km) {
  const j = await al(V + `generator=geosearch&ggscoord=${la.toFixed(3)}%7C${lo.toFixed(3)}&ggsradius=${Math.round(Math.min(10, Math.max(0.5, km)) * 1000)}&ggslimit=50&prop=coordinates%7Cinfo&colimit=50`);
  return (j.query?.pages ?? []).filter((p) => p.coordinates?.[0]).map((p) => { const k = p.coordinates[0], u = uz(la, lo, k.lat, k.lon); return { ad: p.title, la: k.lat, lo: k.lon, u, boy: p.length, puan: Math.log(1 + p.length / 1500) / (1 + u / Math.max(1, km * 0.6)) }; }).sort((a, b) => b.puan - a.puan);
}
const GOK = { 0: 'açık', 1: 'az bulutlu', 2: 'parçalı bulutlu', 3: 'kapalı', 45: 'sisli', 48: 'sisli', 51: 'çiseleme', 53: 'çiseleme', 55: 'çiseleme', 56: 'buzlu çiseleme', 57: 'buzlu çiseleme', 61: 'hafif yağmurlu', 63: 'yağmurlu', 65: 'kuvvetli yağmurlu', 66: 'buzlu yağmur', 67: 'buzlu yağmur', 71: 'hafif kar yağışlı', 73: 'kar yağışlı', 75: 'yoğun kar yağışlı', 77: 'kar taneli', 80: 'sağanak yağışlı', 81: 'sağanak yağışlı', 82: 'kuvvetli sağanak', 85: 'kar sağanağı', 86: 'kar sağanağı', 95: 'gök gürültülü', 96: 'dolulu fırtına', 99: 'dolulu fırtına' };
/** O anki hava: { derece, gok, bulut (0-1), ruzgar (km/sa), fark (sn) } */
export async function hava(la, lo) {
  const c = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la.toFixed(2)}&longitude=${lo.toFixed(2)}&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m&timezone=auto`, { signal: AbortSignal.timeout(9000) });
  if (!c.ok) throw new Error('hava ' + c.status); const j = await c.json(), k = j.current;
  return { derece: Math.round(k.temperature_2m), gok: GOK[k.weather_code] ?? '', bulut: k.cloud_cover / 100, ruzgar: Math.round(k.wind_speed_10m), fark: j.utc_offset_seconds };
}
export const saat = (fark) => new Date(Date.now() + fark * 1000).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
