// Bir görüntüyü indirir, açar ve ekran kartının okuduğu biçime sıkıştırır: 360 derece fotoğrafın bir parçası ya da (serit: true) gezegen haritasının bir şeridi (buyukdoku.js).
import { kademeler } from './sikistir.js';
const FOTO = 'foto-1';   // bir kez gezilen fotoğraf bilgisayarda kalır: yeniden girince ve internetsizken beklemeden açılır (sw.js ile aynı ad)
async function al(url, sakla, sure) {
  const o = sakla && self.caches ? await caches.open(FOTO).catch(() => null) : null, v = await o?.match(url).catch(() => null); if (v) return v.blob();
  const c = await fetch(url, { signal: AbortSignal.timeout(sure), ...(sakla === 'sonra' ? { priority: 'low' } : {}) }); if (!c.ok) throw new Error('görüntü ' + c.status);
  const b = await c.blob(); if (o) o.put(url, new Response(b, { headers: { 'content-type': b.type } })).catch(() => {}); return b;   // yer kalmadıysa saklanmaz, o kadar
}
const tuval = (en, boy) => new OffscreenCanvas(en, boy).getContext('2d', { willReadFrequently: true });
/** Haritanın bir şeridi (boyu 512'nin katı): kademeler alttan üste, 4 satıra inene kadar. Kalan küçük kademeler için kucuk: şeridin 1/256'sı, ham. */
function seritle(g, bicim) {
  const en = g.width, boy = g.height, S = 512, x = tuval(en, S), par = [];
  for (let y = 0; y < boy; y += S) { x.setTransform(1, 0, 0, -1, 0, S); x.drawImage(g, 0, boy - y - S, en, S, 0, 0, en, S); par.push(kademeler(x.getImageData(0, 0, en, S).data, en, S, bicim).slice(0, 8)); }
  const mips = Array.from({ length: 8 }, (_, k) => { const p = par.map((q) => q[k].data), d = new Uint8Array(p.reduce((a, q) => a + q.length, 0)); let n = 0; for (const q of p) { d.set(q, n); n += q.length; } return d; });
  const e = en >> 8, b = boy >> 8, z = tuval(e, b); z.imageSmoothingQuality = 'high'; z.setTransform(1, 0, 0, -1, 0, b); z.drawImage(g, 0, 0, e, b);
  return { en, boy, mips, kucuk: new Uint8Array(z.getImageData(0, 0, e, b).data) };
}
/** Sokak fotoğrafı (sokak.js): bir ya da birkaç karo tek parçada birleşir. */
async function karola({ en, boy, karo }) {
  const x = tuval(en, boy); x.imageSmoothingQuality = 'high';
  await Promise.all(karo.map(async (q) => { const c = await fetch(q.u, { signal: AbortSignal.timeout(25000) }); if (!c.ok) throw new Error('karo ' + c.status); const g = await createImageBitmap(await c.blob(), { colorSpaceConversion: 'none' }); x.drawImage(g, q.x, q.y, q.w, q.h); g.close(); }));
  return x;
}
// enCok: gözlükte fotoğraf 8192 piksellik katmana gider (katman.js), parça önceden o boya iner: hem daha az sıkıştırma hem daha keskin (tek adımda küçülür). tek: yalnız birinci kademe
self.onmessage = async ({ data: { no, i, url, bicim, serit, birlesik, enCok, tek, onIndir } }) => {
  try {
    if (onIndir) { for (const u of onIndir) await al(u, 'sonra', 25000); self.close(); return; }
    if (birlesik) { const x = await karola(birlesik), mips = kademeler(x.getImageData(0, 0, birlesik.en, birlesik.boy).data, birlesik.en, birlesik.boy, bicim, tek); self.postMessage({ no, i, mips }, [...new Set(mips.map((m) => m.data.buffer))]); return; }
    const g = await createImageBitmap(await al(url, !serit, serit ? 60000 : 25000), { colorSpaceConversion: 'none' }), k = i >= 0 && enCok && g.height > enCok ? enCok / g.height : 1, en = k < 1 ? Math.round(g.width * k / 4) * 4 : g.width, boy = Math.round(g.height * k);
    if (serit) { const o = seritle(g, bicim); g.close(); self.postMessage({ no, i, ...o }, o.mips.map((m) => m.buffer)); return; }
    const x = tuval(en, boy); x.imageSmoothingQuality = 'low'; x.drawImage(g, 0, 0, en, boy); const mips = kademeler(x.getImageData(0, 0, en, boy).data, en, boy, bicim, tek && i >= 0); g.close(); self.postMessage({ no, i, mips }, [...new Set(mips.map((m) => m.data.buffer))]);
  } catch (e) { self.postMessage({ no, i, hata: String(e?.message ?? e) }); }
};
