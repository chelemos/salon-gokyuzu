// PMTiles v3 okuyucu (belgesi: github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md): dev tek dosyadan yalnız gereken baytlar istenir.
// Overture bina karoları için yazıldı: başlık ve kök dizin bir kez, sonra karo başına en çok iki küçük istek.
const ac = async (b, bicim) => (bicim === 2 ? new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) : b);
function dizin(b) {
  let p = 0; const vi = () => { let r = 0, k = 1, q; do { q = b[p++]; r += (q & 127) * k; k *= 128; } while (q > 127); return r; };
  const n = vi(), no = new Float64Array(n), tekrar = new Float64Array(n), uzun = new Float64Array(n), yer = new Float64Array(n); let a = 0;
  for (let i = 0; i < n; i++) no[i] = a += vi(); for (let i = 0; i < n; i++) tekrar[i] = vi(); for (let i = 0; i < n; i++) uzun[i] = vi();
  for (let i = 0; i < n; i++) { const v = vi(); yer[i] = v ? v - 1 : yer[i - 1] + uzun[i - 1]; } return { n, no, tekrar, uzun, yer };
}
/** karonun sırası: z'den önceki bütün karolar + Hilbert eğrisindeki yeri */
export function karoNo(z, x, y) {
  let d = (4 ** z - 1) / 3; for (let s = 2 ** (z - 1); s >= 1; s /= 2) { const rx = Math.floor(x / s) % 2, ry = Math.floor(y / s) % 2; d += s * s * ((3 * rx) ^ ry); x %= s; y %= s; if (!ry) { if (rx) { x = s - 1 - x; y = s - 1 - y; } [x, y] = [y, x]; } } return d;
}
const bul = (d, id) => { let a = 0, b = d.n - 1; while (a <= b) { const m = (a + b) >> 1; if (d.no[m] === id) return m; if (d.no[m] < id) a = m + 1; else b = m - 1; } return b; };
export class PMTiles {
  constructor(url) { this.url = url; this.yaprak = new Map(); }
  async parca(bas, uz) { const c = await fetch(this.url, { headers: { Range: `bytes=${bas}-${bas + uz - 1}` }, signal: AbortSignal.timeout(12000) }); if (c.status !== 206) { c.body?.cancel(); throw new Error('parça ' + c.status); } return new Uint8Array(await c.arrayBuffer()); }
  kur() {
    return (this.kurulu ??= (async () => {
      const b = await this.parca(0, 16384), v = new DataView(b.buffer), s = (i) => Number(v.getBigUint64(i, true)); if (String.fromCharCode(...b.subarray(0, 7)) !== 'PMTiles' || b[7] !== 3) throw new Error('PMTiles değil');
      const kb = s(8), ku = s(16); this.yy = s(40); this.ky = s(56); this.ic = b[97]; this.karoB = b[98]; this.kok = dizin(await ac(kb + ku <= 16384 ? b.subarray(kb, kb + ku) : await this.parca(kb, ku), this.ic));
    })().catch((e) => { this.kurulu = null; throw e; }));
  }
  /** açılmış karo baytları; karo yoksa null */
  async karo(z, x, y) {
    await this.kur(); const id = karoNo(z, x, y); let d = this.kok;
    for (let k = 0; k < 4; k++) {
      const i = bul(d, id); if (i < 0) return null;
      if (d.tekrar[i]) return id < d.no[i] + d.tekrar[i] ? ac(await this.parca(this.ky + d.yer[i], d.uzun[i]), this.karoB) : null;
      const bas = this.yy + d.yer[i], uz = d.uzun[i]; let q = this.yaprak.get(bas); if (!q) { q = this.parca(bas, uz).then((b) => ac(b, this.ic)).then(dizin); this.yaprak.set(bas, q); q.catch(() => this.yaprak.delete(bas)); if (this.yaprak.size > 12) this.yaprak.delete(this.yaprak.keys().next().value); } d = await q;
    }
    return null;
  }
}
