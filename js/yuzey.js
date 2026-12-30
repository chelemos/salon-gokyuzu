// Ay ve Mars'ın yüzeyi: uydu görüntüsü, ölçülmüş arazi, yakında üretilen küçük kraterler ve taşlar, gerçek yerinde duran araçlar, gökte Dünya.
// Düzeni dunya.js'teki gibidir (karo ağacı, çift duyarlıklı konum, yükseldikçe küçülen dünya) ama karolar boylam-enlem düzeninde ve iki cismin yarıçapı başka.
import * as THREE from 'three';
import { yazi } from './sahne.js';
import { bicimBul, bicimNo } from './buyukdoku.js';
import { zeminDoku, guc, N as ZN } from './zemin.js';
import { CISIM } from './yuzeyler.js';
import { dizinAl, varMi, VERI } from './yuzey-yuk.js';
import { nokta, enBoy } from './dunya.js';
import * as Ggl from './yuzey-golge.js';
import { KURULAN } from './yuzey-model.js';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
/** Mars'ta yıllardır duran araçların üstü tozla kaplı (0-1) */
const TOZ = { curiosity: 0.55, perseverance: 0.5, ingenuity: 0.5, mer: 0.75, viking: 0.8, insight_m: 0.85 };
const tozlu = (m) => (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float ty = inverseTransformDirection(normal, viewMatrix).y, tz = ${m.toFixed(2)} * (0.22 + 0.78 * smoothstep(0.1, 0.9, ty)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.2, 0.11), tz); metalnessFactor *= 1.0 - tz; roughnessFactor = mix(roughnessFactor, 0.95, tz); }`); };
const D = Math.PI / 180, G = 32, S = G + 1, KOK = 2, kis = THREE.MathUtils.clamp, yum = THREE.MathUtils.smoothstep;
const carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const birim = (a) => { const u = Math.hypot(...a) || 1; return a.map((q) => q / u); }, topla = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const AYRINTI = 2, DURAN = 2.9, KARDES = [[0, 0], [1, 0], [0, 1], [1, 1]], GOZ = 1.65, DUZ = new THREE.PlaneGeometry(1, 1), _v = new THREE.Vector3(), HER = [-90, 90, -180, 180];
/** Taş sınıfları: hücrenin eni (m, yaklaşık), menzil (m), en küçük ve en büyük boy, sayı (km² değil hücre başına), küçüğün çokluğu */
const TAS = [{ en: 5.2, men: 13, b0: 0.022, b1: 0.09, n: 46, us: 2.1, say: 1500, sekil: 0 }, { en: 42, men: 95, b0: 0.09, b1: 0.55, n: 62, us: 2.3, say: 1600, sekil: 1 }, { en: 333, men: 900, b0: 0.5, b1: 3.6, n: 22, us: 2.2, say: 900, sekil: 2 }];
const GP = 2048, GM = 46;   // gölge haritası: kenar (piksel) ve yarı eni (m)

const k_hazir = (Y, k) => varMi(Y.paket, k.z, k.x, k.y);
export class Yuzey {
  constructor() {
    this.kok = new THREE.Group(); this.kok.visible = false; this.kok.matrixAutoUpdate = false; this.ic = new THREE.Group(); this.kok.add(this.ic); this.adG = new THREE.Group(); this.adG.visible = false; this.gokG = new THREE.Group(); this.gokG.visible = false;
    this.g = 'Moon'; this.R = CISIM.Moon.R; this.C = nokta(0, 0, this.R + 1e6); this.F = [0, 1, 0]; this.A = new THREE.Vector3(); this.hiz = [0, 0, 0]; this.zemin = this.zeminY = 0; this.otur = null; this.oto = null; this.s = 1; this.H0 = 20; this.vz = null; this.ziplaT = 0;
    this.karolar = new Map(); this.kuyruk = []; this.yuklenen = []; this.ucus = this.canli = 0; this.sayac = 0; this.hataSay = 0; this.ayrinti = AYRINTI; this.gorunen = this.gorunenMB = 0; this.zaman = 0; this.sonAgac = this.sonTas = this.sonEsya = this.sonAd = -9; this.adAcik = true; this.vakit = 'gun'; this.capa = [0, 0]; this.nesil = 0;
    this.gunduz = null; this.gunE = [1, 0, 0]; this.dunyaE = [1, 0, 0]; this.gunOda = new THREE.Vector3(0, 1, 0); this.tasH = TAS.map(() => new Map()); this.esya = []; this.model = {}; this.golgeKirli = true; this.golgeC = null; this.yakinEsya = null;
    this.U0 = { uGun: { value: new THREE.Vector3(0, 1, 0) }, uPus: { value: new THREE.Color(0.8, 0.62, 0.46) }, uGokI: { value: new THREE.Vector3() }, uGunR: { value: new THREE.Vector3(1, 1, 1) }, uAy: { value: 1 }, uKald: { value: 0 }, uIzP: { value: new THREE.Vector4() }, uIz: { value: null }, uSisK: { value: 0 }, uOlcek: { value: 1 }, uGolgeVar: { value: 0 }, uGolgeM: { value: new THREE.Matrix4() }, uGolge: { value: null }, uZemin: { value: null }, uDogu: { value: new THREE.Vector3() }, uKuzey: { value: new THREE.Vector3() }, uKat: { value: new THREE.Vector2(0, 0.35) }, uTasR: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, uUst2: { value: new THREE.Vector3(0, 1, 0) } };
    this.isik = new THREE.Group(); this.gunL = new THREE.DirectionalLight('#fff6ea', 3.4); this.yerL = new THREE.HemisphereLight('#1a1c22', '#6d6a64', 1); this.isik.add(this.gunL, this.gunL.target, this.yerL); this.isik.visible = false; this.geo();
  }
  geo() {
    const uv = new Float32Array((S * S + 4 * S) * 2), ix = [[], [], [], []], Y = G / 2, dort = (i, j) => (i < Y ? 0 : 1) + (j < Y ? 0 : 2);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { uv.set([i / G, j / G], (j * S + i) * 2); if (i < G && j < G) { const a = j * S + i; ix[dort(i, j)].push(a, a + S, a + 1, a + 1, a + S, a + S + 1); } }
    let q = S * S; [(i) => [i, 0], (i) => [i, G], (i) => [0, i], (i) => [G, i]].forEach((f, k) => { for (let i = 0; i < S; i++, q++) { const [a, b] = f(i); uv.set([a / G, b / G], q * 2); if (i < G) { const [c, d] = f(i + 1), u = b * S + a, v = d * S + c, x = ix[dort(Math.min(a, G - 1), Math.min(b, G - 1))]; if (k === 0 || k === 3) x.push(u, v, q, v, q + 1, q); else x.push(u, q, v, v, q, q + 1); } } });
    this.uv = new THREE.BufferAttribute(uv, 2); this.ixD = ix; this.ixM = [];
  }
  dizin(m) { return (this.ixM[m] ??= new THREE.BufferAttribute(new Uint16Array(this.ixD.flatMap((a, i) => (m & (1 << i) ? a : []))), 1)); }
  get K() { return CISIM[this.g]; }
  kur(renderer) {
    if (this.isci) return; this.renderer = renderer; this.bicim = bicimBul(renderer);
    // açılamayan işçinin (kod dosyası inemedi) bekleyenleri reddedilir, birkaç saniye sonra yenisi açılır
    const ac = () => {
      const soz = new Map(); let w = null, no = 0, son = -9e9;
      const yeni = () => { const q = (w = new Worker(new URL('./yuzey-isci.js', import.meta.url), { type: 'module' })); son = performance.now(); q.onmessage = ({ data }) => { const s = soz.get(data.no); soz.delete(data.no); if (s) data.hata ? s[1](new Error(data.hata)) : s[0](data); }; q.onerror = (e) => { console.error('yüzey işçisi', e.message); if (w !== q) return; q.terminate(); w = null; this.hataSay += 3; const l = [...soz.values()]; soz.clear(); for (const s of l) s[1](new Error('işçi açılmadı')); }; };
      yeni(); return (is, v) => new Promise((a, b) => { if (!w) { if (performance.now() - son < 4000) { b(new Error('işçi yok')); return; } yeni(); } soz.set(++no, [a, b]); w.postMessage({ no, is, bicim: this.bicim, g: this.g, ...v }); });
    };
    const n = (navigator.hardwareConcurrency ?? 4) > 4 ? 3 : 2, k = Array.from({ length: n }, ac); this.isci = (is, v) => k[((v.x >> 2) + (v.y >> 2) * 2) % n](is, v); this.isci2 = ac(); this.bosalt = () => { for (const q of [...k, this.isci2]) q('bosalt', {}).catch(() => {}); };
    this.tasKur(); this.golgeKur(); this.gokKur();
  }
  /** Ay ya da Mars; değişince eskisinin karoları atılır */
  sec(g) {
    if (this.secili === g) return; this.secili = g; this.temizleHepsi(); this.g = g; this.R = CISIM[g].R; this.nesil++; this.paket = null; this.paketT = 0; const K = this.K, U = this.U0;
    U.uZemin.value = (this.zDoku ??= {})[g] ??= (() => { const t = new THREE.DataTexture(zeminDoku(K.zemin), ZN, ZN); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; })();
    U.uAy.value = +(g === 'Moon'); U.uKald.value = g === 'Mars' ? 1.1 : 0; this.tasRenkVar = false; this.gokM.visible = g === 'Mars'; this.dunyaM.visible = g === 'Moon'; this.kureSil();
  }
  kureSil() { const k = this.kure; if (!k) return; this.ic.remove(k); k.geometry.dispose(); const t = k.material.map; k.material.dispose(); t.dispose(); t.image?.close?.(); this.kure = null; }
  /** alttaki kaba küre: karolar gelene kadar ve kutuplarda görünür */
  kureKoy(t) { if (this.kure || !this.kok.visible) { t.dispose(); t.image?.close?.(); return; } const m = new THREE.Mesh(new THREE.SphereGeometry(this.R * 0.9935, 128, 80), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.material.toneMapped = false; t.colorSpace = THREE.SRGBColorSpace; m.renderOrder = 11; m.frustumCulled = false; this.ic.add(m); this.kure = m; }
  doku({ mips }) {
    const { width: w, height: h } = mips[0], ham = this.bicim === 'ham', t = ham ? new THREE.DataTexture(mips[0].data, w, h) : new THREE.CompressedTexture(mips, w, h, bicimNo(this.bicim));
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = ham; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { if (ham) t.image.data = null; else t.mipmaps = []; t.onUpdate = null; }; t.userData.mb = mips.reduce((a, m) => a + m.data.length, 0) * (ham ? 1.33 : 1) / 1e6; return t;
  }
  set gizli(a) { this.ic.visible = !a; }
  tazele() { for (const k of [...this.karolar.values()]) if (!k.yolda) this.at(k); this.golgeKirli = true; this.izDoku?.dispose(); this.izDoku = this.izSec = null; this.U0.uIz.value = null; this.U0.uIzP.value.w = 0; }   // iz haritasının verisi yüklendikten sonra bırakılıyor: işçiden yeniden istenir

  // ---- yer ve yön (dunya.js ile aynı)
  get boy() { return Math.hypot(...this.C) - this.R; }
  get h() { return Math.max(1, this.boy - this.zeminY); }
  get U() { return birim(this.C); }
  duzelt() { const u = this.U; this.F = birim(topla(this.F, u, -ic(this.F, u))); }
  egim(h) { return 68 * D * yum(Math.log10(Math.max(h, 1)), 4.55, 6.2); }
  taban() { this.duzelt(); const u = this.U, th = this.egim(this.h), c = Math.cos(th), s = Math.sin(th); return { u, r: carp(this.F, u), y: topla(u.map((q) => q * c), this.F, s), f: topla(this.F.map((q) => q * c), u, -s), th }; }
  yon(v) { const b = this.B; return topla(topla(b.r.map((q) => q * v.x), b.y, v.y), b.f, -v.z); }
  capala(bas) { const d = this.yon(new THREE.Vector3().copy(bas).sub(this.A)), r0 = Math.hypot(...this.C); this.C = topla(this.C, d, 1 / this.s); this.A.copy(bas); if (this.otur !== null) this.otur += Math.hypot(...this.C) - r0;   /* this.h değil: ince arazi yeni gelmişken h bir iki saniye büyük okunur, dönen kullanıcı havada kalırdı */ }
  don(bas, aci) { this.capala(bas); const u = this.U, c = Math.cos(aci), s = Math.sin(aci), k = carp(u, this.F); this.F = birim(topla(this.F.map((q) => q * c), k, s)); }
  koy(la, lo, h, { bas, yon, ileride = false, az = 0 } = {}) {
    const u = nokta(la, lo), R = this.R; this.oto = null; this.vz = null; this.eksik = Infinity; this.hiz = [0, 0, 0]; if (bas) this.A.copy(bas); this.capaAyarla(la, lo, true);
    this.F = birim(topla([0, 1, 0], u, -u[1])); if (yon) { const a = Math.atan2(yon.x, -yon.z) - az * D, c = Math.cos(a), s = Math.sin(a); this.F = birim(topla(this.F.map((q) => q * c), carp(u, this.F), s)); }
    const z = this.yukseklikte(la, lo) ?? this.hedefY ?? 0; this.zemin = this.zeminY = z; this.C = u.map((q) => q * (R + z + h)); this.duzelt(); this.otur = h; this.B = this.taban();
    if (ileride) { const g = yon ? this.bakisTeget(yon) : this.F; this.C = birim(topla(this.C, g, -h * (ileride === true ? 1.4 : ileride))).map((q) => q * (R + z + h)); this.duzelt(); }
  }
  varis(la, lo, h) { this.hedefN = { la, lo, h }; this.eksik = Infinity; this.isci2('nokta', { l: [[la, lo]], capa: [la, lo], pik: 1 }).then(({ y }) => { if (this.hedefN?.la === la && this.hedefN.lo === lo) { this.hedefY = y[0]; if (this.yerZ === undefined && this.otur !== null) { this.zemin = this.zeminY = y[0]; } } }, () => {}); }
  /** karanlık açılabilir mi: baktığın yöndeki karolar yeterince keskin (süre uzadıkça biraz kabasına da razı), ayağının altındaki yer oturmuş */
  hazirMi(sure = 0) { return this.eksik <= Math.max(4, sure * 1.1) && this.yerZ >= Math.min(this.zmax ?? 9, 11); }
  bakisTeget(yon) { const a = Math.atan2(yon.x, -yon.z), u = this.U; return birim(topla(this.F.map((q) => q * Math.cos(a)), carp(this.F, u), Math.sin(a))); }
  /** Aracın içine girilmez, panel de arkasında kalmaz: h yüksekliğindeki C noktası aracın çevresindeki daireden dışarı alınır. yan: iç içeyse hangi yana, en: en çok kaç metre */
  disari(C, h, yan = C, en = 1e9) {
    for (const q of this.esya) {
      if (!q.p || !q.r || !q.model || h > (q.ust ?? 2) + 1.2) continue; const u = birim(q.p), yat = (P) => { const d = topla(P, q.p, -1); return topla(d, u, -ic(d, u)); }, d = yat(C), m = Math.hypot(...d), r = q.r + 0.5; if (m >= r) continue;
      let y = yat(yan); if (Math.hypot(...y) < 0.05) y = this.F; C = topla(m > 0.3 && yan === C ? C : topla(C, d, -1), birim(yan === C && m > 0.3 ? d : y), yan === C && m > 0.3 ? Math.min(en, r - m) : r);
    }
    return C;
  }
  git(la, lo, h, bas, yon) {
    this.capala(bas); this.otur = null; this.vz = null; const a = this.U, b = h < 10 ? birim(this.disari(nokta(la, lo, this.R + (this.yukseklikte(la, lo) ?? this.zemin)), h, this.C)) : nokta(la, lo), w = Math.acos(kis(ic(a, b), -1, 1)), m = w * this.R, g = this.bakisTeget(yon), ha = this.h; this.hiz = [0, 0, 0];
    this.oto = { t: 0, a, b, w, ha, h, tepe: Math.max(ha, h, Math.min(m * 0.45, 1e6)), T: kis(3 + Math.log10(1 + m / 300) * 1.5, 3, 10), g, geri: h < 4 ? 0 : h * 1.4 };
  }
  /** Yerçekimi az: Ay'da 6 kat, Mars'ta 2,6 kat yükseğe sıçranır. Kalkış hızı Dünya'daki orta bir sıçrayışınki. */
  zipla() { if (this.vz !== null || this.oto || this.h > 4) return false; this.vz = 2.45; this.havada = this.h; this.ziplaT = this.zaman; return true; }
  yukseklikte(la, lo) {
    let en = null; const y0 = (90 - la) / 180, x0 = (lo + 180) / 180; for (let z = KOK, bos = 0; z < 23 && bos < 4; z++) { const n = 2 ** z, X = x0 * n, Y = y0 * n, k = this.karolar.get(`${z}/${Math.floor(X)}/${Math.floor(Y)}`); if (k?.yuk) { en = [k, X - k.x, Y - k.y]; bos = 0; } else bos++; }
    if (!en) return null; const [k, u, v] = en; this.araziZ = k.z; return this.karoYuk(k, u, v);
  }
  karoYuk(k, u, v) { const p = Math.min(G - 0.001, u * G), q = Math.min(G - 0.001, v * G), i = p | 0, j = q | 0, s = p - i, t = q - j, o = j * S + i, Y = k.yuk; return (Y[o] * (1 - s) + Y[o + 1] * s) * (1 - t) + (Y[o + S] * (1 - s) + Y[o + S + 1] * s) * t; }
  /** Işının (oda) değdiği yer: { la, lo, u } */
  isabet(o, d) {
    if (!this.B) return null; const y = this.yon(d), C0 = topla(this.C, this.yon(_v.copy(o).sub(this.A)), 1 / this.s), alt = (t) => { const p = topla(C0, y, t), [la, lo] = enBoy(p); return [Math.hypot(...p) - this.R - (this.yukseklikte(la, lo) ?? this.zemin), la, lo]; };
    let t = 0, q = alt(0), once = 0; for (let i = 0; i < 150 && t < 3e6; i++) { once = t; t += Math.max(this.h < 10 ? 0.4 : 3, Math.abs(q[0]) * 0.45, t * 0.02); q = alt(t); if (q[0] <= 0) break; } if (q[0] > 0) return null;
    let a = once, b = t; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (alt(m)[0] > 0) a = m; else b = m; } const [, la, lo] = alt(b); return { la, lo, u: b };
  }

  // ---- her kare
  guncelle(dt, bas, bakis, istek, hizli = 1, kafa) {
    const R = this.R; this.zaman += dt; this.B = this.taban(); this.bakE = this.yon(kafa ?? bakis); let akis = 0; const var_ = Math.abs(istek.ileri) + Math.abs(istek.yan) + Math.abs(istek.dik) > 0.02;
    if (var_ && this.oto) { this.oto = null; this.otur = this.h; this.capala(bas); } if (var_ && this.yerZ >= Math.min(this.zmax ?? 9, 11)) this.otur = null;
    if (this.oto) akis = this.otoAdim(dt);
    else {
      const h = this.h, v = kis(h * 0.62, 2.4, 2e6) * hizli, th = this.B.th / (68 * D), g = this.bakisTeget(bakis), yan = carp(g, this.B.u), fi = Math.asin(kis(bakis.y, -1, 1)), yerde = h < 2.2 && this.vz === null;
      // yerdeyken yukarı bakıp yürümek havalandırmaz: ancak sağ çubukla ya da dik yukarı bakınca kalkılır
      const dik = istek.dik * kis(h * 0.75, 1.6, 2e6) * hizli + istek.ileri * v * Math.sin(fi) * (1 - th) * (yerde && fi > 0 && fi < 0.6 ? 0 : 1), yat = istek.ileri * v * (Math.cos(fi) * (1 - th) + th), he = topla(topla(g.map((q) => q * yat), yan, istek.yan * v), this.B.u, this.vz === null ? dik : 0), k = 1 - Math.exp(-(this.vz === null ? 9 : 1.6) * dt); this.hiz = this.hiz.map((q, i) => q + (he[i] - q) * k);
      const b = Math.hypot(...this.hiz); if (b > 0.005) { const u = this.B.u, d = ic(this.hiz, u), r0 = Math.hypot(...this.C) + d * dt, t = topla(this.hiz, u, -d); if (this.otur !== null) this.otur = Math.max(GOZ, this.otur + d * dt); this.C = birim(topla(this.C, t, dt)).map((q) => q * r0); akis = Math.min(1, b / (v / hizli)); }
    }
    if (!this.oto && this.h < 8 && !this.hedefN) { const r0 = Math.hypot(...this.C), y = this.disari(this.C, this.h, undefined, (Math.hypot(...this.hiz) + 2) * dt); if (y !== this.C) this.C = birim(y).map((q) => q * r0); }
    const [la, lo] = enBoy(this.C), z = this.yukseklikte(la, lo), eskiH = this.h, once = this.zeminY; if (z !== null) { this.zemin = z; this.yerZ = this.araziZ; } this.zeminY += (this.zemin - this.zeminY) * (this.hedefN ? 1 : 1 - Math.exp(-(eskiH < 60 ? 9 : 2.5) * dt));
    if (this.vz !== null) { this.vz -= this.K.cekim * dt; this.havada += this.vz * dt; if (this.havada <= GOZ) { this.vz = null; this.havada = GOZ; this.indi = this.zaman; } this.otur = null; this.C = this.U.map((q) => q * (R + this.zeminY + this.havada)); }
    else if (this.otur !== null && !this.oto) this.C = this.U.map((q) => q * (R + this.zeminY + this.otur)); else if (!this.oto && eskiH < 2.6) this.C = this.U.map((q) => q * (R + this.zeminY + Math.max(GOZ, this.boy - once)));   // yürürken zemini izle
    const enAz = Math.max(this.zemin, this.zeminY) + (this.vz === null ? GOZ : 0.6), r = Math.hypot(...this.C) - R; if (r < enAz) this.C = this.C.map((q) => (q * (R + enAz)) / (R + r)); if (r > this.K.enUst) this.C = this.C.map((q) => (q * (R + this.K.enUst)) / (R + r));
    this.la = la; this.lo = lo; this.capaAyarla(la, lo); this.isikAdim(); this.yerlestir(bas);
    if (this.zaman - this.sonAgac > 0.12) { this.sonAgac = this.zaman; this.agac(); } this.yukleAdim();
    if (this.zaman - this.sonTas > 0.25) { this.sonTas = this.zaman; this.tasAdim(); } if (this.zaman - this.sonEsya > 0.5) { this.sonEsya = this.zaman; this.esyaAdim(); } this.golgeAdim();
    if (this.zaman - this.sonAd > 0.4) { this.sonAd = this.zaman; this.adAdim(); } this.adYerlestir(bas); return akis;
  }
  otoAdim(dt) {
    const o = this.oto, R = this.R; o.t = Math.min(1, o.t + dt / o.T); const t = o.t, k = t * t * t * (t * (t * 6 - 15) + 10), L = Math.log, taban = L(o.ha) + (L(o.h) - L(o.ha)) * k, kabar = Math.max(0, L(o.tepe) - Math.max(L(o.ha), L(o.h))), hh = Math.exp(taban + kabar * Math.sin(Math.PI * k) ** 0.8), si = Math.sin(o.w) || 1;
    let u = o.w < 1e-6 ? o.b : topla(o.a.map((q) => (q * Math.sin((1 - k) * o.w)) / si), o.b, Math.sin(k * o.w) / si); u = birim(u); const z = this.zeminY; this.C = u.map((q) => q * (R + z + hh)); this.duzelt();
    o.g = birim(topla(o.g, u, -ic(o.g, u))); this.C = birim(topla(this.C, o.g, -o.geri * k)).map((q) => q * (R + z + hh)); this.duzelt(); if (t >= 1) { this.oto = null; this.hiz = [0, 0, 0]; this.otur = o.h; } return Math.sin(Math.PI * t) * 0.4;
  }
  yerlestir(bas) {
    this.B = this.taban(); const { u, r, y, f } = this.B, h = this.h, s = (this.s = 1 / Math.max(1, h / this.H0)), e = this.kok.matrix.elements, R = this.R, Rz = R + this.zeminY;
    for (let i = 0; i < 3; i++) { e[i * 4] = r[i] * s; e[i * 4 + 1] = y[i] * s; e[i * 4 + 2] = -f[i] * s; } this.A.toArray(e, 12); this.kok.matrixWorldNeedsUpdate = true;
    for (const k of this.karolar.values()) if (k.ag?.visible) this.fark(k.ag, k.merkez); for (const m of this.tasM) if (m.visible) { this.fark(m, m.userData.merkez); m.material.uniforms.uKay.value.copy(m.position); } for (const q of this.esya) if (q.o) this.fark(q.o, q.p); this.izAdim(); if (this.kure) { this.fark(this.kure, [0, 0, 0]); this.kure.visible = h > 6e4; }
    const o = (v) => new THREE.Vector3(ic(v, r), ic(v, y), -ic(v, f)), U = this.U0, dogu = birim(carp([0, 1, 0], u)), kuzey = carp(u, dogu); this.o = o; U.uUst2.value.set(...u); U.uDogu.value.set(...dogu); U.uKuzey.value.set(...kuzey); U.uOlcek.value = 1 / s;
    this.gunOda.copy(o(this.gunE)); const mars = this.g === 'Mars', gk = this.gokM.material.uniforms; gk.uUst.value.copy(o(u)); gk.uGunOda.value.copy(this.gunOda); gk.uCukur.value = Math.acos(Rz / (Rz + Math.max(0, h))); gk.uYogun.value = Math.min(1, Math.exp(-h / 26000) * 1.2);
    U.uSisK.value = mars ? 1 / (26000 + h * 6) : 0; this.gokG.position.copy(bas); const gunB = mars ? 0.35 : 0.533; this.gunesM.position.copy(this.gunOda).multiplyScalar(48); this.gunesM.lookAt(bas); this.gunesM.scale.setScalar(48 * 2 * Math.tan((gunB * D) / 2) * 30);
    if (!mars) { const q = o(this.dunyaE).multiplyScalar(47); this.dunyaM.position.copy(q); this.dunyaM.scale.setScalar(47 * Math.tan((this.dunyaAci * D) / 2)); this.dunyaM.material.uniforms.uGunOda.value.copy(this.gunOda); if (this.dunyaD) this.dunyaM.matrixWorldNeedsUpdate = true; }
    this.gunL.position.copy(this.gunOda).multiplyScalar(60); this.kok.updateMatrixWorld(true); this.gokG.updateMatrixWorld(true);
  }
  /** izler: yuzey-iz.js'in planları; yalnız en yakındakinin haritası bellekte */
  izKoy(l) { this.izler = l; this.izSec = null; this.izDoku?.dispose(); this.izDoku = null; this.U0.uIz.value = null; this.U0.uIzP.value.w = 0; this.izYer(); }
  izYer() { const l = this.izler, ne = this.nesil; this.izT = null; if (!l.length) return; this.isci2('nokta', { l: l.map((q) => [q.la, q.lo]), capa: this.capa, pik: 1 }).then(({ y }) => { if (l === this.izler && ne === this.nesil) l.forEach((q, i) => { q.p = nokta(q.la, q.lo, this.R + y[i]); }); }, () => { if (l === this.izler && ne === this.nesil) this.izT = this.zaman + 5; }); }
  izAdim() {
    const l = this.izler; if (!l?.length) return; let en = null, eu = 70; for (const q of l) { if (!q.p || q.hata > this.zaman) continue; const u = Math.hypot(...topla(q.p, this.C, -1)); if (u < eu) { eu = u; en = q; } }
    const w = this.U0.uIzP.value; if (en && en !== this.izSec && !this.izYolda) { const n = this.izN ?? 2048; this.izYolda = true; this.isci2('iz', { plan: { boy: en.boy, ayak: en.ayak, kume: en.kume, teker: en.teker, yasak: en.yasak }, n }).then((v) => { if (l !== this.izler) return; this.izDoku?.dispose(); const t = this.izDoku = new THREE.DataTexture(v.p, n, n, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; this.U0.uIz.value = t; this.izSec = en; }, () => { en.hata = this.zaman + 30; }).finally(() => { this.izYolda = false; }); }
    const s = this.izSec; if (s && this.izDoku) { w.set(s.p[0] - this.C[0], s.p[1] - this.C[1], s.p[2] - this.C[2], s.boy); if (Math.hypot(w.x, w.y, w.z) > 220) w.w = 0; } else w.w = 0;
  }
  fark(o, m) { o.position.set(m[0] - this.C[0], m[1] - this.C[1], m[2] - this.C[2]); o.material?.uniforms?.uYer?.value.copy(o.position); }
  /** Üretilen ayrıntının başlangıç noktası: uzaklaşınca yenilenir (metre hesabı bozulmasın) */
  capaAyarla(la, lo, zorla) { const u = Math.hypot(la - this.capa[0], (lo - this.capa[1]) * Math.cos(la * D)) * D * this.R; if (zorla ? u > 3000 : u > 40000) { this.capa = [Math.round(la * 20) / 20, Math.round(lo * 20) / 20]; for (const h of this.tasH) h.clear(); this.golgeKirli = true; } }

  // ---- ışık. vakit: gun (fotoğraflardaki yönden), batim, gece, simdi (Güneş'in o anki gerçek yeri)
  isikAdim() {
    const K = this.K, u = this.U, dogu = birim(carp([0, 1, 0], u)), kuzey = carp(u, dogu), U = this.U0, mars = this.g === 'Mars', yer = this.yerIsik, az = (yer?.gaz ?? K.gunAz) * D, yk = (this.vakit === 'batim' ? (mars ? 2.6 : 4) : this.vakit === 'gece' ? -24 : yer?.yk ?? K.gunYk) * D;
    if (this.vakit === 'simdi') this.gunE = this.gunGercek ?? this.gunE; else { const a = this.vakit === 'batim' && mars ? 268 * D : az; this.gunE = birim(topla(topla(dogu.map((q) => q * Math.sin(a) * Math.cos(yk)), kuzey, Math.cos(a) * Math.cos(yk)), u, Math.sin(yk))); }
    U.uGun.value.set(...this.gunE); const e = ic(this.gunE, u), g = yum(e, -0.02, 0.05), al = 1 - yum(e, 0.02, 0.4), gece = 1 - yum(e, -0.2, 0.02); U.uKat.value.set(this.vakit === 'gun' ? 0 : 1, this.vakit === 'gun' ? 0.35 : 1);
    if (mars) { const t = Math.max(0.05, yum(e, -0.18, 0.3)); U.uGunR.value.set(1 - 0.12 * al, 0.97 - 0.16 * al, 0.93 - 0.1 * al).multiplyScalar(0.72 + 0.1 * (1 - al)); U.uGokI.value.set(0.34, 0.29, 0.25).multiplyScalar(t); U.uPus.value.setRGB(0.80 - 0.25 * al, 0.62 - 0.18 * al, 0.46 - 0.08 * al).multiplyScalar(0.02 + 0.98 * yum(e, -0.2, 0.22)); }
    else { const d = Math.max(0, ic(this.dunyaE, u)) * (0.5 - 0.5 * ic(this.gunE, this.dunyaE)); U.uGunR.value.set(1, 0.985, 0.96); U.uGokI.value.set(0.028, 0.029, 0.032).multiplyScalar(g + 0.25).add(_v.set(0.13, 0.16, 0.21).multiplyScalar(gece * (0.15 + 0.85 * Math.min(1, d * 1.6)))); }
    this.gunL.intensity = 3.6 * g * (mars ? 0.72 : 1); this.yerL.intensity = mars ? 1.5 * Math.max(0.08, yum(e, -0.2, 0.2)) : 0.55 * g + 0.10; this.yerL.color.set(mars ? '#d9b48f' : '#15171c'); this.yerL.groundColor.set(mars ? '#8a5a3c' : '#77736c'); this.gunesM.material.uniforms.uKis.value = mars ? 0.8 : 1;
    const de = this.golgeGun; if (!de || ic(de, this.gunE) < 0.99995) this.golgeKirli = true;
  }
  /** göksel yönler (cisim eksenlerinde): o anki Güneş ve Dünya; gezi.js 5 saniyede bir verir */
  gokVer(gun, dunya, aci, don) { this.gunGercek = gun; this.dunyaE = dunya; this.dunyaAci = aci; this.dunyaD = don; }
  gokKur() {
    const u = { uUst: { value: new THREE.Vector3(0, 1, 0) }, uGunOda: { value: new THREE.Vector3(0, 1, 0) }, uCukur: { value: 0 }, uYogun: { value: 1 } }, ek = { transparent: true, depthWrite: false, depthTest: false };
    this.gokM = new THREE.Mesh(new THREE.SphereGeometry(55, 48, 40), new THREE.ShaderMaterial({ ...ek, side: THREE.BackSide, uniforms: u, vertexShader: Ggl.GOK_VS, fragmentShader: Ggl.GOK_FS })); this.gokM.renderOrder = 5;
    this.gunesM = new THREE.Mesh(DUZ, new THREE.ShaderMaterial({ ...ek, blending: THREE.AdditiveBlending, uniforms: { uKis: { value: 1 } }, vertexShader: Ggl.DUZ_VS, fragmentShader: Ggl.GUNES_FS })); this.gunesM.renderOrder = 6;
    this.dunyaM = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.ShaderMaterial({ ...ek, uniforms: { uDoku: { value: null }, uBulut: { value: null }, uGunOda: { value: new THREE.Vector3(0, 1, 0) } }, vertexShader: Ggl.CISIM_VS, fragmentShader: Ggl.DUNYA_FS })); this.dunyaM.renderOrder = 7;
    for (const m of [this.gokM, this.gunesM, this.dunyaM]) { m.frustumCulled = false; this.gokG.add(m); }
  }

  // ---- karo ağacı
  agac() {
    if (!this.paket) { const g = this.g; if (this.zaman > (this.paketT ?? 0)) { this.paketT = this.zaman + 3; dizinAl(this.K.zemin).then((d) => { if (this.g === g) { this.paketH = d.h; this.paket = d.g; } }, () => { this.hataSay += 3; }); } return; }   // hazır karoların listesi gelmeden hangi karoda görüntü olduğu bilinmez
    for (const k of this.karolar.values()) if (k.ag) k.ag.visible = false; const R = this.R, Rz = R + this.zeminY, h = Math.max(1, this.boy - this.zemin);
    this.istek = []; this.sayac++; this.gorunen = this.gorunenMB = this.eksik = 0; this.zmax = this.derin(h); this.ufuk = Math.acos(kis(Rz / (Rz + h), 0, 1)) + Math.acos(Rz / (Rz + 6000)); this.u = this.U; const n = 2 ** KOK;
    for (let x = 0; x < n * 2; x++) for (let y = 0; y < n; y++) this.gez(KOK, x, y);
    this.onden(this.la, this.lo, Math.min(this.zmax, this.bolunur(h)), 0, 0.3); if (this.oto) this.onden(...enBoy(this.oto.b), Math.min(this.derin(this.oto.h), this.bolunur(this.oto.h)), 1, -1); if (this.hedefN) { const q = this.hedefN; this.onden(q.la, q.lo, Math.min(this.derin(q.h), this.bolunur(q.h)), 0, -1); }
    this.istek.sort((a, b) => a.oncelik - b.oncelik); this.kuyruk = this.istek; this.iste(); const tavan = !this.oto && !this.hedefN && Math.hypot(...this.hiz) < h * 0.25 + 1 ? DURAN : AYRINTI;
    if (this.gorunenMB > 190 || this.gorunen > 430) this.ayrinti = Math.max(0.8, this.ayrinti - 0.04); else if (this.ayrinti > tavan) this.ayrinti = Math.max(tavan, this.ayrinti - 0.05); else if (this.gorunenMB < 145 && this.gorunen < 370) { if (this.ayrinti < AYRINTI) this.ayrinti = Math.min(AYRINTI, this.ayrinti + 0.02); else if (!this.kuyruk.length && this.ucus < 6) this.ayrinti = Math.min(tavan, this.ayrinti + 0.05); }
    this.toplamMB = 0; for (const k of this.karolar.values()) this.toplamMB += k.mb ?? 0; if (this.toplamMB > 250 || this.karolar.size > 2000) this.temizle();
  }
  /** en derin basamak: köşe aralığı göz yüksekliğinin onda biri kadar olsun (en çok 16 cm) */
  derin(h) { return Math.min(this.K.zEn, Math.max(8, Math.ceil(Math.log2((Math.PI * this.R) / (G * Math.max(0.11 * h, 0.17)))))); }
  bolunur(h) { return Math.ceil(Math.log2((Math.PI * this.R * 3) / Math.max(h, 1))); }
  /** (z, x, y) karosunun yerinde o basamakta gerçek görüntü olabilir mi (katmanların sınırlarına göre) */
  resimVar(z, x, y) { if (varMi(this.paket, z, x, y)) return true; const a = 180 / 2 ** z, k0 = 90 - (y + 1) * a, k1 = 90 - y * a, b0 = x * a - 180, b1 = b0 + a; return this.K.katman.some((k) => { const L = z + (k.tam ? 0 : 1); if (k.renk || L < k.z0 || L > k.z1) return false; const b = k.b ?? HER; return b[0] < k1 && b[1] > k0 && b[2] < b1 && b[3] > b0; }); }
  /** bu karonun çocuklarında ölçülmüş arazi daha ince çizilebilir mi (yükseklik karosu 256 aralık, ağ 32: üç basamak ince) */
  yukVar(k) { for (let L = 4; L < 16; L++) if (L + 3 > k.z && varMi(this.paketH, L, k.x >> Math.max(0, k.z - L), k.y >> Math.max(0, k.z - L)) && L <= k.z) return true; return false; }
  dugum(z, x, y) {
    const a = `${z}/${x}/${y}`; let k = this.karolar.get(a); if (k) return k; const n = 2 ** z, l = 90 - ((y + 0.5) * 180) / n, c = nokta(l, ((x + 0.5) * 180) / n - 180, this.R), en = (Math.PI * this.R) / n, co = Math.cos(l * D);
    k = { a, z, x, y, c, en, gen: en * Math.max(0.35, 0.5 + 0.5 * co), aci: ((en * 0.5) / this.R) * Math.hypot(1, Math.max(co, Math.cos((Math.abs(l) - 90 / n) * D))) * 1.02, u: birim(c), res: this.resimVar(z, x, y) }; this.karolar.set(a, k); return k;
  }
  gez(z, x, y) {   // yenile: görüntüsü ağ kesintisi yüzünden gelmemiş karo; eskisi, yenisi gelene kadar çizilir (atılsa zemin kaba karoya çökerdi)
    let k = this.dugum(z, x, y); k.son = this.sayac; if (k.yenile < this.zaman && !k.yolda) { if (k.ag) { k.res = this.resimVar(z, x, y); this.isteK(k, 2); } else { this.at(k); k = this.dugum(z, x, y); k.son = this.sayac; } } if (this.ufukta(k)) return; const m = k.merkez ?? k.c, zz = k.merkez ? 0 : this.zemin, d = Math.max(this.h * 0.7, Math.hypot(m[0] + k.u[0] * zz - this.C[0], m[1] + k.u[1] * zz - this.C[1], m[2] + k.u[2] * zz - this.C[2]) - (k.r ?? k.en * 0.7) * 0.9, this.boy - (k.tepe ?? this.zemin + 100)); k.d = d; let maske = 15;
    if (z < this.zmax && (!k.ag || d < k.gen * this.incelik(k, m, zz))) {
      const c = KARDES.map(([i, j]) => this.dugum(z + 1, x * 2 + i, y * 2 + j)); maske = 0;
      c.forEach((q, i) => { q.son = this.sayac; if (this.dolu(q)) { this.gez(q.z, q.x, q.y); return; } if (this.ufukta(q)) return; maske |= 1 << i; if (k.ag) this.isteT(q, d / k.en + (q.res ? 0 : 0.6)); this.kaba(q, k.en); }); if (!maske) return;
    }
    if (!k.ag) { this.isteT(k, 0); if (this.hedefN && k.istekNo === this.sayac) k.oncelik = -4; if (maske === 15) this.kaba(k, Infinity); return; }   // varışta önce çevrenin temeli: o olmadan karanlık açılamaz
    if (k.maske !== maske) { k.maske = maske; k.ag.geometry.setIndex(this.dizin(maske)); } k.ag.visible = true; this.fark(k.ag, k.merkez); this.gorunenMB += k.mb; this.gorunen++;
  }
  ufukta(k) { return Math.acos(kis(ic(k.u, this.u), -1, 1)) > this.ufuk + k.aci; }
  dolu(k) { if (k.ag) return true; if (k.z >= this.zmax) return false; for (const [i, j] of KARDES) { const q = this.karolar.get(`${k.z + 1}/${k.x * 2 + i}/${k.y * 2 + j}`); if (!q || !this.dolu(q)) return false; } return true; }
  kaba(q, en) {
    if (!this.hedefN || (!q.res && q.en < 60)) return; const v = [0, 1, 2].map((i) => q.c[i] + q.u[i] * this.zemin - this.C[i]), u = Math.hypot(...v); if (u > q.en && ic(v, this.bakE) < u * 0.35) return;
    const d = Math.max(2, u - q.en * 0.62, this.h * 0.9), o = (en * (q.res ? this.ayrinti : 1)) / d / (d > this.h * 6 ? 3 : 1); this.eksik = Math.max(this.eksik, o); if (o > 4 && q.istekNo === this.sayac) q.oncelik = -3 + q.z * 0.02;
  }
  isteT(k, o) { this.isteK(k, o); }
  /** görüntüsü olan karolar keskinlik için, yalnız arazisi olanlar küçük kraterlerin kabartısı için bölünür: ikincisi daha yakında yeter */
  incelik(k, m, zz) {
    const res = k.res && this.resimVar(k.z + 1, k.x * 2, k.y * 2) || KARDES.some(([i, j]) => this.resimVar(k.z + 1, k.x * 2 + i, k.y * 2 + j)), t = res ? this.ayrinti : this.yukVar(k) ? this.ayrinti * 0.8 : Math.min(1.05, this.ayrinti * 0.5), o = this.oto; if (o && o.tepe > 2e4) return Math.min(1, t);
    const v = [m[0] + k.u[0] * zz - this.C[0], m[1] + k.u[1] * zz - this.C[1], m[2] + k.u[2] * zz - this.C[2]], u = Math.hypot(...v); return u > k.en && ic(v, this.bakE) < u * (this.hedefN ? 0.3 : -0.15) ? t * (this.hedefN ? 0.35 : 0.6) : t;
  }
  isteK(k, o, once = false) { if (k.istekNo === this.sayac) { if (once) k.oncelik = Math.min(k.oncelik, o + k.z * 0.02); return; } if (!k.yolda && !(k.hata > this.zaman)) { k.istekNo = this.sayac; const m = topla(topla(k.c, k.u, this.zemin), this.C, -1); k.oncelik = o + k.z * 0.02 + (!once && ic(m, this.bakE) < Math.hypot(...m) * 0.25 ? 1.5 : 0); this.istek.push(k); } }
  onden(la, lo, zmax, w, o) {
    const X = (lo + 180) / 180, Y = (90 - kis(la, -89.99, 89.99)) / 180;
    for (let z = KOK + 1; z <= zmax; z++) { const n = 2 ** z, g = z > 9 ? w : 0, a = (v) => Math.floor((Math.floor(v * n) - g) / 2) * 2, b = (v) => Math.floor((Math.floor(v * n) + g) / 2) * 2 + 1; for (let x = a(X); x <= b(X); x++) for (let y = a(Y); y <= b(Y); y++) if (y >= 0 && y < n) { const k = this.dugum(z, (x + 2 * n) % (2 * n), y); k.son = this.sayac; if (!k.ag) this.isteK(k, o, true); } }
  }
  iste() {
    // hazır karolar hızlı, canlı NASA karoları yavaş gelir: yavaşlar hızlıların önünü tıkamasın
    for (let i = 0; this.ucus < (this.hedefN ? 12 : 16) + this.canli && i < this.kuyruk.length;) {   // az istek: sıra, gelen her karoyla yeniden kurulur
      const can = !k_hazir(this, this.kuyruk[i]) && this.kuyruk[i].res; if (can && this.canli >= 8) { i++; continue; } const k = this.kuyruk.splice(i, 1)[0], ne = this.nesil; if (k.yolda || (k.ag && !(k.yenile < this.zaman)) || (!k.res && !this.karolar.get(`${k.z - 1}/${k.x >> 1}/${k.y >> 1}`)?.ag)) continue; k.yolda = true; this.ucus++; if (can) this.canli++; let pik = 0; for (let q = k; q; q = this.karolar.get(`${q.z - 1}/${q.x >> 1}/${q.y >> 1}`)) if (q.pik) { pik = q.pik; break; }
      this.isci('karo', { z: k.z, x: k.x, y: k.y, capa: this.capa, pik: pik || k.en / 512 }).then((v) => { if (ne === this.nesil) this.yuklenen.push([k, v]); this.hataSay = 0; }, (e) => { k.yolda = false; k.kez = (k.kez ?? 0) + 1; k.hata = this.zaman + ([1, 3, 8][k.kez - 1] ?? 15); this.hataSay++; if (this.hataSay < 3) console.warn('yüzey karosu', k.a, e.message); }).finally(() => { this.ucus--; if (can) this.canli--; if (ne === this.nesil) this.iste(); });
    }
  }
  yukleAdim() {
    const k0 = !this.ic.visible; for (let i = 0; i < (k0 ? 12 : 3) && this.yuklenen.length; i++) {
      const [k, v] = this.yuklenen.shift(); k.yolda = false; if (this.karolar.get(k.a) !== k || !this.kok.visible) continue; let t = null, ana = k, uv = [0, 0, 1];
      if (v.mips) { t = this.doku(v); if (k0) this.renderer.initTexture(t); }
      else { // bu basamakta görüntü yok: üstteki en yakın görüntünün o parçası kullanılır
        for (let q = k, o = 1, a = 0, b = 0; ;) { a = (a + (q.x & 1)) / 2; b = (b + (q.y & 1)) / 2; o /= 2; q = this.karolar.get(`${q.z - 1}/${q.x >> 1}/${q.y >> 1}`); if (!q) { ana = null; break; } if (q.doku) { ana = q; uv = [a, b, o]; break; } }
        // üstündekiler tamamlanmadan ya da başka keskinliğe göre üretildiyse yeniden: komşularla aynı kabartıyı taşımalı
        const ust = this.karolar.get(`${k.z - 1}/${k.x >> 1}/${k.y >> 1}`); k.yenile = v.dus ? this.zaman + 65 : undefined; k.res = false; const pikAyri = !ana || Math.abs(Math.log(v.pik / ana.pik)) > 0.05; if (k.ag && ana === k.ana && !pikAyri) continue; if (k.ag && (pikAyri || !ust?.ag)) { k.yenile = this.zaman + 3; continue; }
        if (!ana || !ust?.ag || Math.abs(Math.log(v.pik / ana.pik)) > 0.05) { k.hata = this.zaman + (ust?.ag ? 0 : 0.3); continue; }
      }
      const eski = k.ag, eskiMaske = k.maske; if (eski) { this.ic.remove(eski); eski.geometry.deleteAttribute('uv'); eski.geometry.setIndex(null); eski.geometry.dispose(); eski.material.dispose(); if (k.ana !== k) k.ana?.alan?.delete(k); } if (t) k.yenile = undefined;
      const g = new THREE.BufferGeometry(); g.setAttribute('egim', new THREE.BufferAttribute(v.egim, 4, true)); g.setAttribute('position', new THREE.BufferAttribute(v.konum, 3)); g.setAttribute('uv', this.uv); g.setIndex(this.dizin(15)); k.maske = 15; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), v.r); const gc = guc(v.pik);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, uniforms: { ...this.U0, uMap: { value: t ?? ana.doku }, uUV: { value: new THREE.Vector3(...uv) }, uZem: { value: new THREE.Vector4(...v.zem) }, uGuc: { value: new THREE.Vector4(...gc) }, uMerkez: { value: new THREE.Vector3(...v.merkez) }, uYer: { value: new THREE.Vector3() } }, vertexShader: Ggl.KARO_VS, fragmentShader: Ggl.KARO_FS }));
      m.renderOrder = 12; m.visible = false; Object.assign(k, { ag: m, yuk: v.yuk, merkez: v.merkez, r: v.r, tepe: v.tepe, doku: t, ana, ort: t ? v.ort : null, pik: v.mips ? v.pik : 0, mb: t?.userData.mb ?? 0.05 }); if (!t) (ana.alan ??= new Set()).add(k); this.ic.add(m); this.karoNo = (this.karoNo ?? 0) + 1;
      // yerinde yenilenen karo aynı karede görünür; altındaki ince karolar da yeni görüntüye geçsin diye sırayla yenilenir
      if (eski) { k.maske = eskiMaske; g.setIndex(this.dizin(eskiMaske)); m.visible = eski.visible; this.fark(m, k.merkez); if (t) for (const q of this.karolar.values()) if (q.ag && !q.doku && q.ana.z < k.z && q.z > k.z && q.x >> (q.z - k.z) === k.x && q.y >> (q.z - k.z) === k.y) q.yenile = 0; }
    }
  }
  at(k) { if (k.alan) for (const q of [...k.alan]) this.at(q); if (k.ana && k.ana !== k) k.ana.alan?.delete(k); if (k.ag) { this.ic.remove(k.ag); k.ag.geometry.deleteAttribute('uv'); k.ag.geometry.setIndex(null); k.ag.geometry.dispose(); k.ag.material.dispose(); k.doku?.dispose(); } this.karolar.delete(k.a); }
  temizle() { const e = [...this.karolar.values()].filter((k) => k.son < this.sayac - 8 && !k.yolda && k.z > KOK).sort((a, b) => a.son - b.son || b.z - a.z); for (const k of e) { if (this.toplamMB < (this.bicim === 'astc' || this.bicim === 'bc7' ? 330 : 200) && this.karolar.size < 1600) break; if (this.karolar.get(k.a) !== k) continue; this.toplamMB -= k.mb ?? 0; this.at(k); } }
  temizleHepsi() { this.kuyruk = []; this.yuklenen = []; for (const k of [...this.karolar.values()]) this.at(k); this.karolar.clear(); this.yerZ = undefined; this.tasTemizle(); for (const q of this.esya) if (q.o) this.ic.remove(q.o); this.esya = []; this.izKoy([]); this.capa = [0, 0]; }

  // ---- taşlar
  tasKur() {
    const sekil = (no, ay) => { const t = new THREE.IcosahedronGeometry(1, no), p = t.attributes.position, h = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }, P = [], M = new Map();
      for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], a = v.map((q) => q.toFixed(3)).join(), kir = 0.14 * Math.sin(v[0] * 3.1 + 1) * Math.cos(v[2] * 2.7) + 0.10 * Math.sin(v[1] * 5.3 + v[0] * 4.1); let k = M.get(a); if (k === undefined) { k = 0.93 + kir + (h(...v.map((q) => Math.round(q * 1000))) - 0.5) * (ay ? 0.16 : 0.24); const kes = Math.max(...[[0.7, 0.5, 0.2], [-0.5, 0.6, -0.6], [0.1, 0.4, 0.9]].map((n) => v[0] * n[0] + v[1] * n[1] + v[2] * n[2])); k *= 1 - Math.max(0, kes - 0.72) * (ay ? 0.45 : 0.75); M.set(a, k); } P.push(v[0] * k, v[1] * k, v[2] * k); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); if (no < 2) return g;
      // yuvarlak yüzey için aynı noktadaki dikmeler ortalanır, yarıya kadar köşeli kalır
      const n = g.attributes.normal, T = new Map(), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = [q.getX(i), q.getY(i), q.getZ(i)].map((w) => w.toFixed(3)).join(); const s = T.get(a) ?? [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); T.set(a, s); } for (let i = 0; i < q.count; i++) { const s = birim(T.get([q.getX(i), q.getY(i), q.getZ(i)].map((w) => w.toFixed(3)).join())), v = birim([s[0] * 1.2 + n.getX(i), s[1] * 1.2 + n.getY(i), s[2] * 1.2 + n.getZ(i)]); n.setXYZ(i, ...v); } return g; };
    this.tasM = TAS.map((T) => { const k = sekil(T.sekil, true), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', k.attributes.position); g.setAttribute('normal', k.attributes.normal); g.setAttribute('aYer', new THREE.InstancedBufferAttribute(new Float32Array(T.say * 3), 3)); g.setAttribute('aBoy', new THREE.InstancedBufferAttribute(new Float32Array(T.say * 4), 4)); g.setAttribute('aEk', new THREE.InstancedBufferAttribute(new Float32Array(T.say * 3), 3)); g.instanceCount = 0;
      const u = { ...this.U0, uKay: { value: new THREE.Vector3() }, uMenzil: { value: T.men } }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, uniforms: u, vertexShader: Ggl.TAS_VS, fragmentShader: Ggl.TAS_FS })); m.renderOrder = 12; m.frustumCulled = false; m.visible = false; m.userData.merkez = [0, 0, 0]; this.ic.add(m); return m; });
  }
  tasTemizle() { for (const h of this.tasH) h.clear(); for (const m of this.tasM ?? []) { m.visible = false; m.geometry.instanceCount = 0; m.userData.c = null; } this.golgeKirli = true; }
  tasAdim() {
    const h = this.h, yk = this.yerIsik?.tas ?? this.K.tas ?? 1, bos = this.esya.filter((q) => q.p && q.r).map((q) => [q.la, q.lo, q.r]); { const k = this.altKaro(this.la, this.lo); if (k?.ort) { const c = this.U0.uTasR.value, t = this.K.tasRenk; c.lerp(_v.set(k.ort[0] * t[0], k.ort[1] * t[1], k.ort[2] * t[2]).multiplyScalar(1 + this.U0.uKald.value * (1 - yum(k.ort[0] * 0.3 + k.ort[1] * 0.59 + k.ort[2] * 0.11, 0.13, 0.46))), this.tasRenkVar ? 0.12 : 1); this.tasRenkVar = true; } }
    TAS.forEach((T, i) => {
      const H = this.tasH[i], m = this.tasM[i], ac = h < [9, 70, 420][i] && !this.oto && (Math.PI * this.R) / 2 ** (this.yerZ ?? 0) < [50, 200, 800][i];   // altlarındaki zemin ince çizilmeden taş görünmez: yoksa havada kalırlar
      if (!ac) { if (m.visible) { m.visible = false; if (i < 2) this.golgeKirli = true; } if (h > 1500) H.clear(); return; }
      const z = Math.round(Math.log2((Math.PI * this.R) / T.en)), n = 2 ** z, ad = 180 / n, en = (Math.PI * this.R) / n, co = Math.max(0.1, Math.cos(this.la * D)), X = (this.lo + 180) / ad, Y = (90 - this.la) / ad, men = T.men, w = Math.ceil(men / (en * co)), hh = Math.ceil(men / en), ist = [];
      for (let a = -w; a <= w; a++) for (let b = -hh; b <= hh; b++) { const x = Math.floor(X) + a, y = Math.floor(Y) + b, u = Math.hypot(Math.max(x - X, X - x - 1, 0) * en * co, Math.max(y - Y, Y - y - 1, 0) * en); if (u < men && y >= 0 && y < n) ist.push([u, x, y]); } ist.sort((p, q) => p[0] - q[0]); const gor = new Set(); let degisti = false;
      for (const [, x, y] of ist) { const a = `${x}/${y}`; gor.add(a); const es = H.get(a), pk = this.altKaro(90 - (y + 0.5) * ad, (x + 0.5) * ad - 180)?.pik; if (!pk || (es && Math.abs(Math.log(es.pik / pk)) < 0.2) || es?.yolda || (this.tasYolda ?? 0) >= 6) continue; const q = { v: es?.v ?? null, pik: pk, yolda: true }, ne = this.nesil, capa = this.capa; H.set(a, q); this.tasYolda = (this.tasYolda ?? 0) + 1; this.isci2('tas', { z, x: (x + 2 * n) % (2 * n), y, n: T.n * yk, b0: T.b0, b1: T.b1, us: T.us, capa, pik: pk, bos }).then((v) => { if (ne === this.nesil && H.get(a) === q) { q.v = v; this.tasKirli = (this.tasKirli ?? 0) | (1 << i); } }, () => { H.delete(a); }).finally(() => { q.yolda = false; this.tasYolda--; }); }
      if (H.size > 160) for (const a of [...H.keys()]) if (!gor.has(a)) H.delete(a); const c = m.userData.c; if (this.tasKirli & (1 << i) || !c || Math.hypot(...topla(this.C, c, -1)) > men * 0.12) { degisti = true; this.tasKirli &= ~(1 << i); }
      if (!degisti) return; const l = [], m2 = men * men; for (const a of gor) { const v = H.get(a)?.v; if (!v) continue; const d = topla(v.merkez, this.C, -1); for (let k = 0; k < v.n; k++) { const x = v.konum[k * 3] + d[0], y = v.konum[k * 3 + 1] + d[1], q = v.konum[k * 3 + 2] + d[2], u = x * x + y * y + q * q; if (u < m2) l.push([u, x, y, q, v, k]); } }
      l.sort((a, b) => a[0] - b[0]); const s = Math.min(l.length, T.say), { aYer, aBoy, aEk } = m.geometry.attributes; for (let k = 0; k < s; k++) { const [, x, y, q, v, j] = l[k]; aYer.array.set([x, y, q], k * 3); aBoy.array.set(v.boy.subarray(j * 4, j * 4 + 4), k * 4); aEk.array.set(v.ek.subarray(j * 3, j * 3 + 3), k * 3); }
      for (const q of [aYer, aBoy, aEk]) { q.clearUpdateRanges(); q.addUpdateRange(0, s * q.itemSize); q.needsUpdate = true; } m.geometry.instanceCount = s; m.visible = s > 0; m.material.uniforms.uMenzil.value = l.length > T.say ? Math.sqrt(l[T.say - 1][0]) : men; m.userData.c = m.userData.merkez = this.C.slice(); this.fark(m, m.userData.merkez); m.material.uniforms.uKay.value.copy(m.position); this.golgeKirli = true;
    });
  }
  /** o yerdeki en keskin yüklü görüntünün karosu (pik: m/piksel, ort: ortalama renk) */
  altKaro(la, lo) { const X = (lo + 180) / 180, Y = (90 - la) / 180; let p = null; for (let z = KOK; z < 20; z++) { const k = this.karolar.get(`${z}/${Math.floor(X * 2 ** z)}/${Math.floor(Y * 2 ** z)}`); if (k?.pik) p = k; } return p; }

  // ---- araçlar ve eşyalar: gerçek yerlerinde, gerçek boylarında. l: [{ k, ad, la, lo, model, az, boy, r, metin }]
  esyaKoy(l) { for (const q of this.esya) if (q.o) this.ic.remove(q.o); this.esya = l.map((q) => ({ ...q, o: null, p: null })); this.modelSil(); this.golgeKirli = true; this.tasTemizle(); this.esyaYer(); }
  esyaYer() { const e = this.esya, ne = this.nesil; this.esyaT = null; if (!e.length) return; this.isci2('nokta', { l: e.map((q) => [q.la, q.lo]), capa: this.capa, pik: this.K.esyaPik ?? 0.5 }).then(({ y }) => { if (e !== this.esya || ne !== this.nesil) return; e.forEach((q, i) => { q.y = y[i]; q.p = nokta(q.la, q.lo, this.R + y[i]); }); this.tasTemizle(); this.sonEsya = -9; }, () => { if (e === this.esya && ne === this.nesil) this.esyaT = this.zaman + 5; }); }
  /** metaller için çevre: üstte gök (Ay'da kapkara), altta Güneş vuran toprak */
  cevre(g) {
    this.cevreD ??= {}; if (this.cevreD[g]) return this.cevreD[g]; const w = 64, h = 32, a = new Float32Array(w * h * 4), mars = g === 'Mars';
    for (let j = 0; j < h; j++) { const e = ((j + 0.5) / h - 0.5) * 180, y = Math.exp(-Math.abs(e) / 14); const c = e > 0 ? (mars ? [0.62 + 0.28 * y, 0.47 + 0.25 * y, 0.34 + 0.18 * y] : [0.004, 0.004, 0.005]) : (mars ? [0.5, 0.31, 0.19] : [0.34, 0.33, 0.32]).map((q) => q * (0.75 + 0.45 * y)); for (let i = 0; i < w; i++) a.set([...c, 1], (j * w + i) * 4); }
    const t = new THREE.DataTexture(a, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return (this.cevreD[g] = t);
  }
  /** artık durulan yerde olmayan modeller ekran kartından ve bellekten silinir (gezginler 20-75 MB) */
  modelSil() {
    const ist = new Set(this.esya.map((q) => q.model)); for (const k of Object.keys(this.model)) if (!ist.has(k)) { const s = this.model[k]; delete this.model[k]; s.then((o) => o.traverse((q) => { if (!q.isMesh) return; q.geometry.dispose(); for (const m of [].concat(q.material)) { for (const a in m) { const t = m[a]; if (t?.isTexture && a !== 'envMap') { t.dispose(); t.image?.close?.(); } } m.dispose(); } }), () => {}); }
  }
  modelAl(k) { const cv = this.g; return (this.model[k] ??= (KURULAN[k] ? Promise.resolve({ scene: KURULAN[k]() }) : new GLTFLoader().loadAsync(`${VERI}model/${k}.glb`)).then((g) => { const o = g.scene; o.traverse((q) => { if (!q.isMesh) return; q.renderOrder = 12; for (const m of [].concat(q.material)) { m.transparent = true; m.depthWrite = true; if (m.map) m.map.anisotropy = 4; if (m.isMeshStandardMaterial) { m.envMap = this.cevre(cv); m.envMapIntensity = 0.9; if (TOZ[k]) { m.onBeforeCompile = tozlu(TOZ[k]); m.customProgramCacheKey = () => 'toz' + TOZ[k]; } } } }); return o; }).catch((e) => { delete this.model[k]; throw e; })); }
  esyaAdim() {
    if (this.esyaT && this.zaman > this.esyaT) this.esyaYer(); if (this.izT && this.zaman > this.izT) this.izYer(); let en = null, eu = 1e9; for (const q of this.esya) {
      if (!q.p) continue; const v = topla(q.p, this.C, -1), u = Math.hypot(...v); q.u = u; if (u < eu) { eu = u; en = q; } const y = this.yukseklikte(q.la, q.lo); if (y !== null && this.araziZ >= 14 && Math.abs(y - q.y) > 0.01) { q.y = y; q.p = nokta(q.la, q.lo, this.R + y); this.golgeKirli = true; }   // model, çizilen zemine otursun
      if (q.model && !q.o && !q.yolda && u < 2600 && !(q.hata > this.zaman)) { q.yolda = true; this.modelAl(q.model).then((m) => { q.yolda = false; if (!this.esya.includes(q)) return; const o = new THREE.Group(), i = m.clone(true); if (q.olcek) i.scale.multiplyScalar(q.olcek); i.position.y += q.kay ?? 0; o.add(i); const up = birim(q.p), d = birim(carp([0, 1, 0], up)), n = carp(up, d), a = ((q.az ?? 0) + (KURULAN[q.model] ? 0 : 180)) * D, f = topla(n.map((w) => w * Math.cos(a)), d, Math.sin(a)), r = carp(f, up); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...r), new THREE.Vector3(...up), new THREE.Vector3(...f).negate())); q.o = o; this.ic.add(o); this.fark(o, q.p); o.updateMatrixWorld(true); this.golgeKirli = true; }, (e) => { q.yolda = false; q.hata = this.zaman + 20; console.warn('model', q.model, e.message); }); }
      if (q.o) q.o.visible = u < 6000;
    }
    this.yakinEsya = eu < 40 ? en : null;
  }

  // ---- gölge haritası: araçların ve taşların gölgesi. Güneş kıpırdamadığı için yalnız yürüyünce yenilenir.
  golgeKur() {
    const t = new THREE.WebGLRenderTarget(GP, GP, { depthBuffer: true, stencilBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(GP, GP, THREE.UnsignedIntType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; t.depthTexture.compareFunction = null; this.golgeT = t; this.U0.uGolge.value = t.depthTexture;
    this.golgeS = new THREE.Scene(); this.golgeS.matrixWorldAutoUpdate = false; this.golgeK = new THREE.OrthographicCamera(-GM, GM, GM, -GM, 200 - 80, 200 + 80); this.golgeM = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    this.golgeTas = this.tasM.map((m) => { const o = new THREE.Mesh(m.geometry, new THREE.ShaderMaterial({ uniforms: m.material.uniforms, vertexShader: Ggl.GOLGE_TAS_VS, fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }', colorWrite: false, side: THREE.BackSide })); o.frustumCulled = false; this.golgeS.add(o); return o; }); this.golgeE = new THREE.Group(); this.golgeS.add(this.golgeE);
  }
  golgeAdim() {
    const h = this.h, u = this.U, e = ic(this.gunE, u), ac = h < 220 && e > 0.02 && !this.hedefN; if (!ac) { this.U0.uGolgeVar.value = 0; return; }
    if (this.golgeC) { const d = topla(this.C, this.golgeC, -1); if (Math.hypot(...d) > 7) this.golgeKirli = true; }
    if (this.golgeKirli && this.zaman - (this.golgeZ ?? -9) > 0.3) {
      this.golgeKirli = false; this.golgeZ = this.zaman; this.golgeC = this.C.slice(); this.golgeGun = this.gunE.slice(); const k = this.golgeK, y = new THREE.Vector3(...this.gunE), ust = new THREE.Vector3(...u), as = Math.min(h, 30);
      // merkez: ayağının altı, gölgenin uzadığı yöne biraz kaydırılmış
      const ort = ust.clone().multiplyScalar(-as); k.up.copy(ust); k.position.copy(ort).addScaledVector(y, 200); k.lookAt(ort); k.updateMatrixWorld(true); k.updateProjectionMatrix();
      this.golgeE.clear(); for (const q of this.esya) if (q.o && q.u < 160) { const c = q.o.clone(true); c.traverse((w) => { if (w.isMesh) { w.material = this.golgeM; w.frustumCulled = false; } }); c.position.set(...topla(q.p, this.C, -1)); this.golgeE.add(c); } this.golgeTas.forEach((o, i) => { o.visible = this.tasM[i].visible; o.position.copy(this.tasM[i].position); }); this.golgeS.updateMatrixWorld(true);
      const r = this.renderer, eski = r.getRenderTarget(), xr = r.xr.enabled, ot = r.autoClear; r.xr.enabled = false; r.autoClear = true; r.setRenderTarget(this.golgeT); r.clear(); r.render(this.golgeS, k); r.setRenderTarget(eski); r.xr.enabled = xr; r.autoClear = ot; this.golgeE.clear(); this.golgeP = new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse); this.golgeVar = true;
    }
    if (!this.golgeVar) return; const d = topla(this.C, this.golgeC, -1); this.U0.uGolgeVar.value = 1; this.U0.uGolgeM.value.copy(this.golgeP).multiply(_m.makeTranslation(d[0], d[1], d[2]));
  }

  // ---- adlar: uzaktan iniş yerleri, yakından araçlar
  adAdim() {
    const h = this.h, yer = this.yerler ?? [], esya = h < 1500 ? this.esya.filter((q) => q.p && q.ad && q.u < 1400) : [], l = [...yer.map((q) => ({ ad: q.ad, la: q.la, lo: q.lo, tur: 'yer', k: q.k })), ...esya.map((q) => ({ ad: q.ad, p: topla(q.p, birim(q.p), q.ust ?? 1.2), tur: 'esya', k: q.k, q }))], u = this.U, sec = [];
    if (this.adAcik && !this.oto) for (const q of l) { if (!q.p) { const v = nokta(q.la, q.lo); if (Math.acos(kis(ic(v, u), -1, 1)) > this.ufuk) continue; q.p = v.map((w) => w * (this.R + (this.yukseklikte(q.la, q.lo) ?? 0))); } const d = topla(q.p, this.C, -1), m = Math.hypot(...d); if (q.tur === 'yer' && (m < 2500 || m > h * 12 + 60000)) continue; q.v = d.map((w) => w / m); q.m = m; if (!sec.some((w) => ic(w.v, q.v) > (q.tur === 'esya' ? 0.9993 : 0.9985))) sec.push(q); }
    const ist = new Set(sec.map((q) => q.tur + q.k + q.ad)); for (const o of [...this.adG.children]) if (!ist.has(o.userData.k)) { o.material.map.dispose(); o.material.dispose(); this.adG.remove(o); }
    for (const q of sec) { const k = q.tur + q.k + q.ad; let o = this.adG.children.find((w) => w.userData.k === k); if (!o) { const y = yazi(q.ad, { renk: q.tur === 'esya' ? '#bfe3ff' : '#ffffff', kalin: 600 }); o = new THREE.Mesh(DUZ, new THREE.MeshBasicMaterial({ map: y.doku, transparent: true, depthWrite: false, depthTest: false })); o.renderOrder = 13; o.userData = { k, oran: y.oran }; this.adG.add(o); } Object.assign(o.userData, { p: q.p, oge: q, boy: q.tur === 'esya' ? 0.022 : 0.027 }); }
  }
  adYerlestir(bas) { const { r, y, f } = this.B; this.adG.visible = this.kok.visible && this.adAcik && this.ic.visible; for (const o of this.adG.children) { const v = topla(o.userData.p, this.C, -1), p = _v.set(ic(v, r), ic(v, y), -ic(v, f)).multiplyScalar(this.s).add(this.A).sub(bas), m = p.length(), b = 50 * o.userData.boy; o.position.copy(bas).addScaledVector(p, 50 / m); o.position.y += b * 0.9; o.scale.set(b * o.userData.oran, b, 1); o.lookAt(bas); } }
  /** ışının üstüne geldiği ad */
  adBul(o, d) { let en = null, e = 0.9994; for (const m of this.adG.visible ? this.adG.children : []) { const v = _v.copy(m.position).sub(o).normalize(), c = v.dot(d); if (c > e) { e = c; en = m.userData.oge; } } return en; }
  ac(a) { this.kok.visible = this.gokG.visible = this.isik.visible = a; if (!a) { this.adG.visible = false; this.nesil++; this.temizleHepsi(); this.modelSil(); this.kureSil(); this.golgeT?.dispose(); this.golgeVar = false; this.golgeKirli = true; this.bosalt?.(); this.secili = null; for (const o of [...this.adG.children]) { o.material.map.dispose(); o.material.dispose(); this.adG.remove(o); } } }
}
const _m = new THREE.Matrix4();
