// 360 derece fotoğrafı açar, parçalara böler ve ekran kartının okuduğu biçime sıkıştırır; her parça hazır oldukça yollanır.
import { kademeler } from './sikistir.js';
self.onmessage = async ({ data: { no, url, bicim, sut, sat, pay, payda } }) => {
  try {
    const c = await fetch(url); if (!c.ok) throw new Error('fotoğraf ' + c.status);
    const g = await createImageBitmap(await c.blob(), { colorSpaceConversion: 'none' }), en = g.width / sut, boy = g.height / sat, t = new OffscreenCanvas(en, boy), x = t.getContext('2d', { willReadFrequently: true });
    // önce ufuk hizası: kararma açılmadan bakılan yer hazır olsun
    const sira = Array.from({ length: sut * sat }, (_, i) => i).sort((a, b) => Math.abs(Math.floor(a / sut) - (sat - 1) / 2) - Math.abs(Math.floor(b / sut) - (sat - 1) / 2)).filter((q, i) => i % payda === pay);
    for (const i of sira) { x.drawImage(g, (i % sut) * en, Math.floor(i / sut) * boy, en, boy, 0, 0, en, boy); const mips = kademeler(x.getImageData(0, 0, en, boy).data, en, boy, bicim); self.postMessage({ no, i, mips }, [...new Set(mips.map((m) => m.data.buffer))]); }
    g.close(); self.postMessage({ no, bitti: true });
  } catch (e) { self.postMessage({ no, hata: String(e?.message ?? e) }); }
};
