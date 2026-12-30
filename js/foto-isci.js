// Bir görüntüyü indirir, açar ve ekran kartının okuduğu biçime sıkıştırır: 360 derece fotoğrafın bir parçası ya da (serit: true) gezegen haritasının bir şeridi (buyukdoku.js).
import { kademeler } from './sikistir.js';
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
self.onmessage = async ({ data: { no, i, url, bicim, serit, birlesik } }) => {
  try {
    if (birlesik) { const x = await karola(birlesik), mips = kademeler(x.getImageData(0, 0, birlesik.en, birlesik.boy).data, birlesik.en, birlesik.boy, bicim); self.postMessage({ no, i, mips }, [...new Set(mips.map((m) => m.data.buffer))]); return; }
    const c = await fetch(url, { signal: AbortSignal.timeout(serit ? 60000 : 25000) }); if (!c.ok) throw new Error('görüntü ' + c.status);
    const g = await createImageBitmap(await c.blob(), { colorSpaceConversion: 'none' }), en = g.width, boy = g.height;
    if (serit) { const o = seritle(g, bicim); g.close(); self.postMessage({ no, i, ...o }, o.mips.map((m) => m.buffer)); return; }
    const x = tuval(en, boy); x.drawImage(g, 0, 0); const mips = kademeler(x.getImageData(0, 0, en, boy).data, en, boy, bicim); g.close(); self.postMessage({ no, i, mips }, [...new Set(mips.map((m) => m.data.buffer))]);
  } catch (e) { self.postMessage({ no, i, hata: String(e?.message ?? e) }); }
};
