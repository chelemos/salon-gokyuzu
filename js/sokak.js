// Sokak görünümü: Panoramax'taki 360 derece sokak fotoğrafları (gönüllüler ve belediyeler yükler; yüzler ve plakalar orada bulanıklaştırılır). Anahtar istemez.
// Yalnız kullanıcı isteyince küçük sorgular: girerken bir, her adımda bir tane.
import * as THREE from 'three';
import { kusUcusu, kis } from './cizim.js';
const D = Math.PI / 180, TAM = Math.PI * 2, API = 'https://api.panoramax.xyz/api/search', EN = 1024;
export const SOKAK_KAYNAK = 'Panoramax · fotoğraflar açık lisanslı';
/** a noktasından b'ye pusula yönü (derece) */
export const yonu = (a, b) => (Math.atan2((b.lo - a.lo) * Math.cos(a.la * D), b.la - a.la) / D + 360) % 360;
const fark = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
// dizi başına yön düzeltmesi: bazı dizilerde fotoğrafın pusula yönü yanlış yazılmış
const oku = () => { try { return JSON.parse(localStorage.getItem('sg-sokak')) ?? {}; } catch { return {}; } };
export const duzeltme = (dizi) => oku()[dizi] ?? 0;
export function duzelt(dizi, aci) { const o = oku(); delete o[dizi]; o[dizi] = Math.round((aci + 720) % 360); try { localStorage.setItem('sg-sokak', JSON.stringify(Object.fromEntries(Object.entries(o).slice(-60)))); } catch {} }

/** yolun gidişi: dizideki sonraki (yoksa öncekinin tersi) fotoğrafa doğru */
function ileri(q, f) { for (const [r, ek] of [['next', 0], ['prev', 180]]) { const c = q.links?.find((w) => w.rel === r)?.geometry?.coordinates; if (c && kusUcusu(f, { la: c[1], lo: c[0] }) > 1) return (yonu(f, { la: c[1], lo: c[0] }) + ek) % 360; } return null; }
function sade(q) {
  const p = q.properties ?? {}, a = q.assets ?? {}, m = p['tiles:tile_matrix_sets']?.geovisio?.tileMatrix?.[0], [en, boy] = p['pers:interior_orientation']?.sensor_array_dimensions ?? [], href = q.asset_templates?.tiles?.href;
  // en az 4K ve tam küre olmayan görüntü alınmaz
  if (!a.sd?.href || !href || !m || !(en >= 3840) || Math.abs(en / boy - 2) > 0.02 || m.matrixWidth !== 2 * m.matrixHeight) return null;
  const [lo, la] = q.geometry.coordinates, li = p.license ?? '', cek = (q.providers ?? []).filter((w) => w.roles?.includes('producer')).map((w) => w.name).at(-1) ?? q.providers?.at(-1)?.name ?? 'Panoramax gönüllüsü';
  return { id: 'so:' + q.id, sokak: true, la, lo, az: p['view:azimuth'] ?? 0, dizi: q.collection, en, t: Date.parse(p.datetime) || 0, sd: a.sd.href, href, mw: m.matrixWidth, mh: m.matrixHeight, sira: ['prev', 'next'].map((r) => q.links?.find((w) => w.rel === r)?.id), ileri: ileri(q, { la, lo }), hak: `${cek} · Panoramax · ${li.replace(/^CC-BY-SA-/, 'CC BY-SA ').replace(/^CC-BY-/, 'CC BY ') || 'açık lisans'}`, is };
}
/** foto-isci.js'in işi: i. parçaya düşen karolar ve parçanın içindeki yerleri; i < 0: bütünün küçüğü */
function is(i) {
  if (i < 0) return { en: 2048, boy: 1024, karo: [{ u: this.sd, x: 0, y: 0, w: 2048, h: 1024 }] };
  const s = i % 8, r = Math.floor(i / 8), k = this.mw / 8, w = EN / k, l = []; for (let y = Math.floor(r * k); y < (r + 1) * k; y++) for (let x = Math.floor(s * k); x < (s + 1) * k; x++) l.push({ u: this.href.replace('{TileCol}', x).replace('{TileRow}', y), x: Math.round((x - s * k) * w), y: Math.round((y - r * k) * w), w: Math.round(w), h: Math.round(w) });
  return { en: EN, boy: EN, karo: l };
}
async function sor(q, r, n) {
  const c = await fetch(`${API}?place_position=${q.lo.toFixed(6)},${q.la.toFixed(6)}&place_distance=0-${r}&filter=field_of_view%3D360&limit=${n}`, { signal: AbortSignal.timeout(15000) }); if (!c.ok) throw new Error('sokak ' + c.status);
  return ((await c.json()).features ?? []).map(sade).filter(Boolean).map((f) => ({ ...f, u: kusUcusu(q, f) })).sort((a, b) => a.u - b.u);
}
/** q noktasına en yakın fotoğraf: önce yakında, yoksa 3 km çevrede; hiç yoksa null */
export async function enYakin(q) { for (const [r, n] of [[60, 8], [600, 8], [3000, 5]]) { const l = await sor(q, r, n); if (l.length) return l.sort((a, b) => a.u - b.u - (a.t - b.t) / 3.15e10 * 2)[0]; } return null; }   // eşit uzaklıkta yenisi
/** Bir fotoğraftan yürünebilecek yerler: her yönde bir tane, 8-15 metre ötesi yeğlenir, aynı dizi önce */
export async function komsular(f) {
  const l = (await sor(f, 45, 60)).filter((q) => q.id !== f.id && q.u > 3).map((q) => ({ q, y: yonu(f, q), p: Math.abs(q.u - 11) + (q.dizi === f.dizi ? 0 : 7) + Math.abs(q.t - f.t) / 3.15e10 * 3 })).sort((a, b) => a.p - b.p), s = [];
  for (const k of l) if (s.length < 6 && s.every((w) => fark(w.y, k.y) > 38)) s.push(k); return s;
}

/** Yerdeki oklar: bakınca hangi yöne yürünebileceği görünür. */
export class Oklar {
  constructor(sahne) {
    this.g = new THREE.Group(); this.g.visible = false; sahne.add(this.g); this.l = []; const s = new THREE.Shape([[0, 0.34], [0.42, -0.12], [0.42, -0.36], [0, 0.08], [-0.42, -0.36], [-0.42, -0.12]].map(([x, y]) => new THREE.Vector2(x, y))); this.geo = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
  }
  /** l: komsular(); az: kürenin yatay ortasının pusula yönü */
  koy(l) {
    this.temizle(); this.l = l;
    for (const k of l) { const g = new THREE.Group(), m = (r, o, b, si) => { const w = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: r, transparent: true, opacity: o, depthTest: false, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); w.scale.setScalar(b); w.renderOrder = si; g.add(w); return w; }; m(0x06101f, 0.5, 1.22, 5); k.ic = m(0xffffff, 0.92, 1, 5.1); k.g = g; this.g.add(g); }
  }
  temizle() { for (const k of this.l) for (const m of k.g?.children ?? []) m.material.dispose(); this.g.clear(); this.l = []; }
  /** ışın yere bakıyorsa o yöndeki ok */
  bul(d) { if (!this.g.visible || d.y > -0.09) return null; const a = Math.atan2(d.x, -d.z); let en = null, iyi = 0.62; for (const k of this.l) { const w = Math.abs(Math.atan2(Math.sin(a - k.a), Math.cos(a - k.a))); if (w < iyi) { iyi = w; en = k; } } return en; }
  /** bakılan yöndeki ok (çubukla yürürken) */
  yonde(d) { const a = Math.atan2(d.x, -d.z); return this.l.map((k) => [Math.cos(a - k.a), k]).filter(([c]) => c > 0.5).sort((x, y) => y[0] - x[0])[0]?.[1] ?? null; }
  /** kuz: pusulanın kuzeyinin odadaki açısı */
  adim(bas, kuz, uzerinde, acik) {
    this.g.visible = acik && this.l.length > 0; if (!this.g.visible) return; this.g.position.copy(bas);
    for (const k of this.l) { k.a = k.y * D + kuz; const u = kis(k.q.u * 0.1 + 2.7, 3, 4.6); k.g.position.set(Math.sin(k.a) * u, -1.45, -Math.cos(k.a) * u); k.g.rotation.y = -k.a; const s = uzerinde === k; k.ic.material.color.setHex(s ? 0xffc24a : 0xffffff); k.g.scale.setScalar(s ? 1.5 : 1.25); }
  }
}
/** Bol fotoğraflı, denenmiş yerler: bulunduğun kentte yoksa buradan başlanır. */
export const SOKAK_YER = [
  ['Sultanahmet', 41.0083, 28.9732], ['Kapalıçarşı', 41.0106, 28.9694], ['Galata Köprüsü', 41.0178, 28.9749], ['Üsküdar', 41.0199, 29.0208], ['Kadıköy', 40.9904, 29.0258], ['Bursa: Ulu Cami', 40.1835, 29.0620], ['İzmir: Konak', 38.4163, 27.1270], ['Paris: Eyfel', 48.8577, 2.2950], ['Paris: Louvre', 48.8621, 2.3368], ['Paris: Zafer Takı', 48.8741, 2.2952], ['Lyon', 45.7600, 4.8270], ['Strazburg', 48.5815, 7.7511], ['Brüksel', 50.8467, 4.3525], ['Amsterdam', 52.3732, 4.8937], ['Roma: Kolezyum', 41.8909, 12.4919], ['Tokyo', 35.6679, 139.6916], ['Taipei 101', 25.0339, 121.5654],
].map(([ad, la, lo]) => ({ ad, la, lo, yol: true }));
