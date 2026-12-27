// Yörünge: Uluslararası Uzay İstasyonu ve Hubble teleskobu gerçek boyunda; altta gerçek Dünya (dunya.js) kayar.
// Yer, yayımlanan yörünge ögelerinden (CelesTrak) hesaplanır: Kepler + J2 dönmesi, sapma birkaç on kilometre.
import * as THREE from 'three';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
const A = window.Astronomy, D = Math.PI / 180, YUKARI = new THREE.Vector3(0, 1, 0), MU = 398600.4418, RE = 6378.137;
export const ARAC = {
  iss: { ad: 'Uzay İstasyonu', no: 25544, boy: 109, uzak: 85, yedek: { EPOCH: '2026-12-26T16:04:20.616', MEAN_MOTION: 15.50007816, ECCENTRICITY: 0.0006566, INCLINATION: 51.6322, RA_OF_ASC_NODE: 67.3895, ARG_OF_PERICENTER: 170.3643, MEAN_ANOMALY: 189.7473, MEAN_MOTION_DOT: 5.637e-5 } },
  hubble: { ad: 'Hubble Teleskobu', no: 20580, boy: 13.2, uzak: 17, yedek: { EPOCH: '2026-12-26T20:49:58.162656', MEAN_MOTION: 15.32696015, ECCENTRICITY: 0.00023378, INCLINATION: 28.4712, RA_OF_ASC_NODE: 201.7019, ARG_OF_PERICENTER: 121.7083, MEAN_ANOMALY: 238.3742, MEAN_MOTION_DOT: 2.98e-5 } },
};
/** yörünge ögeleri -> ECEF (three.js düzeni, metre) */
export function yorunge(e, tarih) {
  const t0 = Date.parse(e.EPOCH + (/[zZ]$/.test(e.EPOCH) ? '' : 'Z')), dt = (tarih - t0) / 86400e3, n = e.MEAN_MOTION * 2 * Math.PI, a = Math.cbrt(MU / (n / 86400) ** 2), ec = e.ECCENTRICITY, i = e.INCLINATION * D, p = a * (1 - ec * ec), k = 1.5 * 1.08263e-3 * (RE / p) ** 2 * n;
  const om = e.RA_OF_ASC_NODE * D - k * Math.cos(i) * dt, w = e.ARG_OF_PERICENTER * D + k * (2 - 2.5 * Math.sin(i) ** 2) * dt, M = e.MEAN_ANOMALY * D + n * dt + 2 * Math.PI * (e.MEAN_MOTION_DOT ?? 0) * dt * dt;
  let E = M; for (let q = 0; q < 6; q++) E -= (E - ec * Math.sin(E) - M) / (1 - ec * Math.cos(E));
  const r = a * (1 - ec * Math.cos(E)), v = 2 * Math.atan2(Math.sqrt(1 + ec) * Math.sin(E / 2), Math.sqrt(1 - ec) * Math.cos(E / 2)) + w;
  const x = r * (Math.cos(om) * Math.cos(v) - Math.sin(om) * Math.sin(v) * Math.cos(i)), y = r * (Math.sin(om) * Math.cos(v) + Math.cos(om) * Math.sin(v) * Math.cos(i)), z = r * Math.sin(v) * Math.sin(i);
  const g = A.SiderealTime(new Date(tarih)) * 15 * D, c = Math.cos(g), s = Math.sin(g);
  return [(x * c + y * s) * 1000, z * 1000, -(-x * s + y * c) * 1000];
}
export async function ogeler(id) {
  const k = ARAC[id], ad = 'sg-yorunge-' + id; let s = null; try { s = JSON.parse(localStorage.getItem(ad)); } catch { /* yok */ }
  if (s && Date.now() - s.t < 8 * 3600e3) return s.e;
  try {
    const c = await fetch(`https://celestrak.org/NORAD/elements/gp.php?CATNR=${k.no}&FORMAT=JSON`, { signal: AbortSignal.timeout(8000) }), e = (await c.json())[0]; if (!e?.EPOCH) throw new Error('boş');
    try { localStorage.setItem(ad, JSON.stringify({ t: Date.now(), e })); } catch { /* dolu */ } return e;
  } catch { return s?.e ?? k.yedek; }
}
export class Istasyon {
  constructor() {
    this.kok = new THREE.Group(); this.kok.visible = false; this.P = new THREE.Vector3(); this.A = new THREE.Vector3(); this.yaw = 0; this.hiz = new THREE.Vector3(); this.model = {}; this.soz = {}; this.id = null; this.e = null; this.oto = null;
    this.gun = new THREE.DirectionalLight('#fff4e2', 3.4); this.yer = new THREE.HemisphereLight('#26324a', '#7fa8e0', 1.1); this.kok.add(this.yer); this.isik = new THREE.Group(); this.isik.add(this.gun, this.gun.target); this.isik.visible = false;
  }
  /** Ögeler + model; sahneye dokunmaz. Aynı model bir kez yüklenir. */
  async yukle(id) {
    const [e, m] = await Promise.all([ogeler(id), this.soz[id] ??= new GLTFLoader().loadAsync(`model/${id}.glb`).then((g) => {
      const o = g.scene, k = new THREE.Box3().setFromObject(o), b = k.getSize(new THREE.Vector3()), c = k.getCenter(new THREE.Vector3()), s = ARAC[id].boy / Math.max(b.x, b.y, b.z), d = new THREE.Group();
      o.position.sub(c); d.add(o); d.scale.setScalar(s); d.traverse((q) => { if (q.isMesh) { q.renderOrder = 12; q.material.metalness = Math.min(0.15, q.material.metalness ?? 0); q.material.roughness = 0.62; q.material.transparent = true; q.material.depthWrite = true; if (q.material.map) q.material.map.anisotropy = 4; } });
      return (this.model[id] = d);
    }).catch((h) => { delete this.soz[id]; throw h; })]);
    return { id, e, m };
  }
  /** Yükleneni sahneye koyar; karanlıkta, basla()'dan hemen önce çağrılır. */
  tak({ id, e, m }) {
    this.id = id; this.e = e; for (const k in this.model) this.model[k].removeFromParent(); this.kok.add(m); m.updateMatrixWorld(true);
  }
  basla(bas, basYon) { const u = ARAC[this.id].uzak; this.P.set(u * 0.55, u * 0.3, u * 0.75); this.A.copy(bas); const y = this.P.clone().negate(); this.yaw = Math.atan2(basYon.x, basYon.z) - Math.atan2(y.x, y.z); this.hiz.set(0, 0, 0); this.oto = null; }
  /** ögeler eskiyse yer yaklaşıktır */
  get yaklasik() { return !!this.e && Math.abs(Date.now() - Date.parse(this.e.EPOCH + (/[zZ]$/.test(this.e.EPOCH) ? '' : 'Z'))) > 3 * 86400e3; }
  capala(bas) { this.P.add(_a.copy(bas).sub(this.A).applyAxisAngle(YUKARI, -this.yaw)); this.A.copy(bas); }
  don(bas, a) { this.capala(bas); this.yaw += a; }
  guncelle(dt, bas, istek, dunya, tarih) {
    if (!this.e) return 0; const m = ARAC[this.id], v = THREE.MathUtils.clamp((this.P.length() - m.boy * 0.3) * 0.35, 1.4, 16);
    this.hiz.lerp(_a.copy(istek).multiplyScalar(v), 1 - Math.exp(-7 * dt)); this.P.add(_a.copy(this.hiz).multiplyScalar(dt).applyAxisAngle(YUKARI, -this.yaw)); this.P.clampLength(0, 420);
    // yörünge: hız yönü yerel +z (NASA modelinde Harmony ucu +z, Zvezda -z), yukarısı +y
    const a = yorunge(this.e, tarih), b = yorunge(this.e, +tarih + 1000), u = Math.hypot(...a), U = a.map((q) => q / u); let V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const dk = V[0] * U[0] + V[1] * U[1] + V[2] * U[2]; V = V.map((q, i) => q - U[i] * dk); const vu = Math.hypot(...V); V = V.map((q) => q / vu); this.surat = Math.sqrt(MU / (u / 1000)) * 1000;   // Dünya'nın dönüşü katılmamış yörünge hızı
    const S = [V[1] * U[2] - V[2] * U[1], V[2] * U[0] - V[0] * U[2], V[0] * U[1] - V[1] * U[0]], f = _a.set(0, 0, -1).applyAxisAngle(YUKARI, -this.yaw);
    dunya.C = a; dunya.F = V.map((q, i) => q * f.z - S[i] * f.x); dunya.A.copy(bas);
    this.kok.rotation.y = this.yaw; this.kok.position.copy(this.P).applyAxisAngle(YUKARI, this.yaw).negate().add(this.A); this.kok.updateMatrixWorld(true);
    return Math.min(1, this.hiz.length() / v) * 0.5;
  }
  isikla(dunya) { if (!dunya.gunOda) return; this.gun.position.copy(dunya.gunOda).multiplyScalar(50); const g = dunya.gercek ? THREE.MathUtils.smoothstep(dunya.gunOda.dot(YUKARI), -0.4, -0.3) : 1; this.gun.intensity = 3.4 * g; this.yer.intensity = 0.12 + g; }
}
const _a = new THREE.Vector3();
