// Ay ve Mars'ın ölçülmüş yükseklikleri: araclar/yuzey_yuk.py'nin ürettiği karolar (NASA'nın lazer ve stereo ölçümleri). Her karo 256 aralık + iki yandan 2 örnek taşma.
// Değerler kübik B-eğrisiyle okunur: kaba karoda bile yüzey pürüzsüz eğrilir, ince karonun kenarı kabasına tam oturur (pişirme aracı aynı eğriyi kullanır).
const A = 256, K = 2, W = A + 2 * K + 1;
/** veri deposunun kökü: yayında ikinci depo (salon-gokyuzu-veri), denemede yerel sunucu */
export const VERI = new URL('../../salon-gokyuzu-veri/', import.meta.url).href;
const dizinler = {}; const KOD = { ay: 'ay', mars: 'mars' };
/** hangi karolar var: { h: { basamak: { y: [x0, x1, …] } }, g: … } */
export const dizinAl = (g) => (dizinler[g] ??= fetch(`${VERI}${KOD[g]}/dizin.json`, { signal: AbortSignal.timeout(10000) }).then((c) => { if (!c.ok) throw new Error('dizin ' + c.status); return c.json(); }).catch((e) => { delete dizinler[g]; throw e; }));
export const varMi = (d, z, x, y) => { const l = d?.[z]?.[y]; if (l) for (let i = 0; i < l.length; i += 2) if (x >= l[i] && x <= l[i + 1]) return true; return false; };
async function coz(c) {
  const b = new Uint8Array(await new Response(c.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), g = new DataView(b.buffer), q = g.getFloat32(0, true), taban = g.getFloat32(4, true), n = g.getUint32(8, true), H = new Float32Array(W * W), I = new Int32Array(W * W); let o = 12, r = 12 + 4 * n;
  for (let j = 0, i = 0; j < W; j++) for (let k = 0; k < W; k++, i++) { let z = b[r++]; if (z === 255) { z = g.getUint32(o, true); o += 4; } const f = z & 1 ? -(z + 1) / 2 : z / 2; I[i] = f + (j ? (k ? I[i - W] + I[i - 1] - I[i - W - 1] : I[i - W]) : k ? I[i - 1] : 0); H[i] = I[i] * q + taban; }
  return H;
}
export function yukseklikAc(C, getir, Bellek) {
  const kod = C.zemin, bel = new Bellek(48), karo = (L, x, y) => bel.al(`${L}/${x}/${y}`, async () => { const c = await getir(`${VERI}${kod}/h/${L}/${x}_${y}.bin`); if (!c) throw new Error('yükseklik yok'); return coz(c); });
  const agir = (t) => [(1 - t) ** 3 / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, (t * t * t) / 6];
  /** ku: [güney, kuzey, batı, doğu]; sp: istenen aralık (m). Dönen işlev: (u, v) 0-1 -> metre; biraz dışarı taşabilir */
  return { bosalt: () => bel.bosalt(), ac: async (ku, sp) => {
    const d = (await dizinAl(kod)).h, la = (ku[0] + ku[1]) / 2, lo = (ku[2] + ku[3]) / 2, en = 180 / 2 ** 0; let L = 0, X = 0, Y = 0;
    for (const s of Object.keys(d)) { const l = +s, n = 2 ** l, x = Math.min(2 * n - 1, Math.floor(((lo + 180) / en) * n)), y = Math.min(n - 1, Math.floor(((90 - la) / en) * n)); if (l > L && ku[1] - ku[0] <= 180 / n + 1e-9 && (180 / n / A) * (Math.PI / 180) * C.R > sp * 0.9 && varMi(d, l, x, y)) { L = l; X = x; Y = y; } }
    // istenen aralıktan ince de olsa en kaba basamak (4) o yerin karosundan okunur; aradaki ayrıntı ortalanır, yoksa uzak tepeler karo değiştikçe zıplar
    const kaba = !L; if (kaba) { L = 4; X = Math.min(31, Math.max(0, Math.floor(((lo + 180) / 180) * 16))); Y = Math.min(15, Math.max(0, Math.floor(((90 - la) / 180) * 16))); } const ad = 180 / 2 ** L, ks = ku[1] - ku[0], kd = ku[3] - ku[2], fazla = ks > ad + 1e-9;
    const oku = (H, x, y) => { x = Math.min(W - 1.001, Math.max(0, x)); y = Math.min(W - 1.001, Math.max(0, y)); const i = Math.min(W - 3, Math.max(1, Math.floor(x))), j = Math.min(W - 3, Math.max(1, Math.floor(y))), a = agir(x - i), b = agir(y - j); let s = 0; for (let q = 0; q < 4; q++) { const o = (j + q - 1) * W + i - 1; s += b[q] * (a[0] * H[o] + a[1] * H[o + 1] + a[2] * H[o + 2] + a[3] * H[o + 3]); } return s; };
    if (!fazla) { const H = await karo(L, X, Y), bx = ((ku[2] + 180 - X * ad) / ad) * A + K, by = ((Y * ad - (90 - ku[1])) / -ad) * A + K, dx = (kd / ad) * A, dy = (ks / ad) * A, e = kaba ? Math.min(3, sp / ((ad / A) * (Math.PI / 180) * C.R) / 4) : 0; if (e < 0.3) return (u, v) => oku(H, bx + u * dx, by + v * dy); return (u, v) => { const x = bx + u * dx, y = by + v * dy; return (oku(H, x - e, y - e) + oku(H, x + e, y - e) + oku(H, x - e, y + e) + oku(H, x + e, y + e)) / 4; }; }
    // kök karolar bir yükseklik karosundan büyük: birkaçı birden
    const n = 2 ** L, x0 = Math.round(((ku[2] + 180) / 180) * n), y0 = Math.round(((90 - ku[1]) / 180) * n), k = Math.round(ks / ad), T = await Promise.all(Array.from({ length: k * k }, (_, i) => karo(L, x0 + (i % k), y0 + ((i / k) | 0))));
    return (u, v) => { const x = Math.min(k - 1e-6, Math.max(0, u * k)), y = Math.min(k - 1e-6, Math.max(0, v * k)), i = x | 0, j = y | 0; return oku(T[j * k + i], (u * k - i) * A + K, (v * k - j) * A + K); };
  } };
}
