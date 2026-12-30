// Büyük dokular: <klasör>/0.webp, 1.webp… (üstten alta eşit şeritler; gezegenlerde dört tane 8192 x 1024). İşçilerde açılıp ekran kartının biçimine
// sıkıştırılır: 179 MB yerine 45 MB (ASTC, BC7) ya da 22 MB, açılırken kare takılmaz. Şerit olmasının bir nedeni de iPad: tuval en çok 16,7 milyon piksel.
import * as THREE from 'three';
import { kademeler } from './sikistir.js';
/** [ad, eklenti, three biçimi]: ilk bulunan kullanılır */
const BICIM = [['astc', 'WEBGL_compressed_texture_astc', THREE.RGBA_ASTC_4x4_Format], ['bc7', 'EXT_texture_compression_bptc', THREE.RGBA_BPTC_Format], ['etc', 'WEBGL_compressed_texture_etc', THREE.RGB_ETC2_Format], ['dxt', 'WEBGL_compressed_texture_s3tc', THREE.RGB_S3TC_DXT1_Format]];
export const bicimBul = (renderer) => BICIM.find((q) => renderer.extensions.has(q[1]))?.[0] ?? 'ham', bicimNo = (ad) => BICIM.find((q) => q[0] === ad)[2];
/** Sıkıştırma yoksa ya da ekran kartı bu boyu almıyorsa null; çağıran eski küçük görüntüyü yükler. */
export async function buyukDoku(renderer, klasor, say = 4, enaz = 8192) {
  const bicim = bicimBul(renderer); if (bicim === 'ham' || renderer.capabilities.maxTextureSize < enaz) return null;
  const par = new Array(say), n = (navigator.hardwareConcurrency ?? 4) > 4 ? 4 : 2; let sira = 0;
  await Promise.all(Array.from({ length: n }, () => new Promise((tamam, hata) => {
    const w = new Worker(new URL('./foto-isci.js', import.meta.url), { type: 'module' }), son = (e) => { w.terminate(); e ? hata(e) : tamam(); };
    const ver = () => { if (sira >= say) { son(); return; } const i = sira++; w.postMessage({ i, url: typeof klasor === 'function' ? klasor(i) : new URL(`../${klasor}/${i}.webp`, import.meta.url).href, bicim, serit: true }); };
    w.onerror = (e) => { sira = say; son(new Error(e.message || 'işçi')); }; w.onmessage = ({ data }) => { if (data.hata) { sira = say; son(new Error(data.hata)); return; } par[data.i] = data; ver(); }; ver();
  })));
  par.reverse();   // küre dokusunda ilk satır güney kutbu
  const kat = (l) => { const d = new Uint8Array(l.reduce((a, q) => a + q.length, 0)); let k = 0; for (const q of l) { d.set(q, k); k += q.length; } return d; }, { en, boy } = par[0], K = par[0].mips.length;
  const mips = Array.from({ length: K }, (_, k) => ({ data: kat(par.map((p) => p.mips[k])), width: en >> k, height: (boy * say) >> k }));
  mips.push(...kademeler(kat(par.map((p) => p.kucuk)), en >> K, (boy * say) >> K, bicim));
  const t = new THREE.CompressedTexture(mips, en, boy * say, bicimNo(bicim));
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true;
  renderer.initTexture(t); t.mipmaps = []; return t;   // ekran kartına geçti: bellekteki kopyası gitsin
}
