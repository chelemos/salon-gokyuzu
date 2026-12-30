// Yeryüzündeki çizgiler ve işaretler: rota, mesafe ölçme ve arama sonuçları bunları ortak kullanır.
import * as THREE from 'three';
import { nokta, enBoy } from './dunya.js';
import { keskin } from './netlik.js';
export const R = 6371000, D = Math.PI / 180, YT = 'system-ui, "Segoe UI", Roboto, sans-serif';
export const kis = THREE.MathUtils.clamp;
/** iki nokta arası, metre (küre üstünde) */
export const kusUcusu = (a, b) => 2 * R * Math.asin(Math.min(1, Math.sqrt(Math.sin(((b.la - a.la) * D) / 2) ** 2 + Math.cos(a.la * D) * Math.cos(b.la * D) * Math.sin(((b.lo - a.lo) * D) / 2) ** 2)));
export const sureYaz = (s) => { const d = Math.max(1, Math.round(s / 60)); return d < 60 ? `${d} dakika` : d < 1440 ? `${Math.floor(d / 60)} saat${d % 60 ? ` ${d % 60} dakika` : ''}` : `${Math.floor(d / 1440)} gün ${Math.round((d % 1440) / 60)} saat`; };
/** düğmelere sığan kısa süre: 8 dk, 2 sa 5 dk */
export const sureKisa = (s) => { const d = Math.max(1, Math.round(s / 60)); return d < 60 ? `${d} dk` : d < 1440 ? `${Math.floor(d / 60)} sa${d % 60 ? ` ${d % 60} dk` : ''}` : `${(d / 1440).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} gün`; };
export const kmYaz = (m) => (m < 950 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: m < 20000 ? 1 : 0 })} km`);

/** Çizginin noktalarını hazırlar: birim yönler (u) ve baştan uzaklıklar (t). r: { la, lo, n } */
export function hazirla(r) {
  if (r.u) return r; const n = r.n; r.u = new Float64Array(n * 3); r.t = new Float64Array(n); let m = 0;
  for (let i = 0; i < n; i++) { const q = nokta(r.la[i], r.lo[i]); r.u.set(q, i * 3); if (i) m += R * Math.hypot(q[0] - r.u[i * 3 - 3], q[1] - r.u[i * 3 - 2], q[2] - r.u[i * 3 - 1]); r.t[i] = m; } r.top = m; return r;
}
const VS = `uniform vec3 uYer,uMerkez; uniform float uGen,uEnAz,uKalk; attribute vec3 teget; attribute vec2 yol; attribute vec4 renk; varying float vY,vM,vW; varying vec4 vR;
void main(){ vR=renk;  vec3 q=position+uYer, dik=normalize(position+uMerkez), k=normalize(cross(teget,-q)); float d=length(q), w=max(uEnAz,d*uGen); vY=yol.x*1.06; vM=yol.y; vW=w;
  // şerit hep göze dönük (yandan bakınca incelmesin); derinliği göze %3 yaklaştırılır ki alt yarısı toprağa gömülmesin
  vec4 v=modelViewMatrix*vec4(position+k*yol.x*w*1.06+dik*(1.1+d*uKalk),1.), y=projectionMatrix*vec4(v.xyz*.97,1.); gl_Position=projectionMatrix*v; gl_Position.z=y.z/y.w*gl_Position.w; }`;
const FS = `uniform vec3 uRenk; uniform float uSay,uZaman,uGecti,uOk; varying float vY,vM,vW; varying vec4 vR;
void main(){ float a=abs(vY); vec3 r=vM<uGecti?vec3(.52,.57,.66):vR.a<-.5?uRenk:vR.rgb, c=mix(r,vec3(1.),smoothstep(.70,.78,a));
  // yürüyen oklar gidiş yönünü gösterir; araları çizginin kalınlığına göre
  float p=exp2(floor(log2(max(vW,.01))+.5))*9., f=fract(vM/p-uZaman*.22+a*.12), ok=smoothstep(.0,.02,f)*(1.-smoothstep(.09,.11,f))*step(a,.62)*uOk;
  if(vR.a>.5){ if(fract(vM/(p*.22))>.6) discard; ok=0.; }   // toplu taşımada yürünen yer kesik çizgi
  c=mix(c,vec3(1.),ok*.9); gl_FragColor=vec4(c,uSay*(1.-smoothstep(.94,1.05,a))); }`;

/** Yeryüzüne serilen çizgi. Yükseklik o an yüklü araziden okunur; uzaklaştıkça seyrek nokta. */
export class Serit {
  constructor(dunya, ok = 1) {
    this.d = dunya; this.r = null; this.zaman = 0; this.kurT = -9;
    const u = { uYer: { value: new THREE.Vector3() }, uMerkez: { value: new THREE.Vector3() }, uGen: { value: 0.0062 }, uEnAz: { value: 1.8 }, uKalk: { value: 0.002 }, uRenk: { value: new THREE.Color() }, uZaman: { value: 0 }, uGecti: { value: 0 }, uOk: { value: ok } }; this.u = u;
    // iki geçiş: görünen kısım tam renkte, binanın ya da tepenin arkasında kalan kısım soluk
    this.mesh = [[0.3, THREE.GreaterDepth, 12.4], [0.96, THREE.LessEqualDepth, 12.5]].map(([say, derinlik, sira]) => {
      const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthFunc: derinlik, side: THREE.DoubleSide, uniforms: { ...u, uSay: { value: say } }, vertexShader: VS, fragmentShader: FS }));
      m.renderOrder = sira; m.frustumCulled = false; m.visible = false; dunya.ic.add(m); return m;
    });
  }
  koy(r, renk) { this.r = hazirla(r); this.u.uRenk.value.set(renk).convertLinearToSRGB(); this.u.uGecti.value = 0; this.kurT = -9; }
  /** r.par: [{ bas: metre, renk, w: kesik çizgi }] varsa her parça kendi renginde; yoksa a = -1, çizginin tek rengi */
  renkler(T) {
    const o = new Float32Array(T.length * 8), p = this.r.par; if (!p) { o.fill(-1); return o; } const c = p.map((q) => { const k = new THREE.Color(q.renk).convertLinearToSRGB(); return [k.r, k.g, k.b, q.w ? 1 : 0]; }); let k = 0;
    T.forEach((m, i) => { while (k + 1 < p.length && p[k + 1].bas <= m) k++; o.set(c[k], i * 8); o.set(c[k], i * 8 + 4); }); return o;
  }
  sil() { this.r = null; this.merkez = null; this.kurT = -9; for (const m of this.mesh) m.visible = false; this.mesh[0].geometry.dispose(); }
  kur() {
    const r = this.r, d = this.d; if (!r) return; const C = d.C, yk = d.yukseklikSira(), P = [], T = [], K = []; let son = -1e9, oncekiVar = false; const uf = Math.cos(Math.min(3, d.ufuk ?? 3)), cu = d.U;
    const ekle = (x, y, z, m) => {
      const b = Math.hypot(x, y, z); x /= b; y /= b; z /= b; if (x * cu[0] + y * cu[1] + z * cu[2] < uf) { oncekiVar = false; return; }
      const [la, lo] = enBoy([x, y, z]), yy = R + (yk(la, lo) ?? d.zemin); P.push(x * yy - C[0], y * yy - C[1], z * yy - C[2]); T.push(m); const i = T.length - 1; if (oncekiVar) K.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); oncekiVar = true; son = m;
    };
    for (let i = 0; i < r.n; i++) {
      const x = r.u[i * 3], y = r.u[i * 3 + 1], z = r.u[i * 3 + 2], u = Math.max(d.h, Math.hypot(x * (R + d.zemin) - C[0], y * (R + d.zemin) - C[1], z * (R + d.zemin) - C[2]));
      if (i) { const seg = r.t[i] - r.t[i - 1], ad = Math.max(12, u * 0.035), k = Math.min(120, Math.floor(seg / ad)); for (let j = 1; j <= k; j++) { const s = j / (k + 1); ekle(r.u[i * 3 - 3] * (1 - s) + x * s, r.u[i * 3 - 2] * (1 - s) + y * s, r.u[i * 3 - 1] * (1 - s) + z * s, r.t[i - 1] + seg * s); } }
      if (!i || i === r.n - 1 || r.t[i] - son > u * 0.004) ekle(x, y, z, r.t[i]);
    }
    const n = T.length, pos = new Float32Array(n * 6), teg = new Float32Array(n * 6), yol = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3, t = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]], l = Math.hypot(...t) || 1; for (let s = 0; s < 2; s++) { const o = (i * 2 + s) * 3; for (let k = 0; k < 3; k++) { pos[o + k] = P[i * 3 + k]; teg[o + k] = t[k] / l; } yol[(i * 2 + s) * 2] = s ? 1 : -1; yol[(i * 2 + s) * 2 + 1] = T[i]; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('teget', new THREE.BufferAttribute(teg, 3)); g.setAttribute('yol', new THREE.BufferAttribute(yol, 2)); g.setAttribute('renk', new THREE.BufferAttribute(this.renkler(T), 4)); g.setIndex(new THREE.BufferAttribute(n > 32000 ? new Uint32Array(K) : new Uint16Array(K), 1));
    this.mesh[0].geometry.dispose(); this.merkez = C.slice(); this.u.uMerkez.value.set(...C); for (const m of this.mesh) { m.geometry = g; m.visible = true; } this.kurH = d.h; this.kurKaro = d.karoNo; this.kurT = this.zaman; this.noktaSay = n;
  }
  /** her kare; gerekiyorsa yeniden kurulur: yeni karo geldiyse yükseklikler, yer ya da yükseklik değiştiyse nokta sıklığı değişir */
  adim(dt, acik) {
    this.zaman += dt; const d = this.d; this.u.uZaman.value = this.zaman % 1000; if (!acik || !this.r) { for (const m of this.mesh) m.visible = false; return; }
    const gec = this.zaman - this.kurT, kay = this.merkez ? Math.hypot(d.C[0] - this.merkez[0], d.C[1] - this.merkez[1], d.C[2] - this.merkez[2]) : Infinity;
    if (gec > 8 || this.kurT < 0 || (gec > 0.7 && (this.kurKaro !== d.karoNo || kay > Math.max(25, d.h * 0.3) || Math.abs(Math.log(d.h / this.kurH)) > 0.35))) this.kur();
    for (const m of this.mesh) { m.visible = !!this.merkez; if (m.visible) d.fark(m, this.merkez); }
  }
}

const _v = new THREE.Vector3(), UZ = 48;
/** Yerin üstünde duran yazılı işaretler. Uzaklık ne olursa olsun aynı büyüklükte görünür. */
export class Pinler {
  constructor(dunya, sahne) { this.d = dunya; this.g = new THREE.Group(); sahne.add(this.g); this.pin = {}; }
  /** q: { la, lo }; harf yuvarlağın içine, s1 üst satıra, s2 (varsa) alt satıra; boy: 1 rota işareti kadar */
  koy(k, q, { harf, renk, s1, s2, boy = 1, sira = 14, oge = null }) {
    const an = [harf, renk, s1, s2, q.la, q.lo].join('|'); if (this.pin[k]?.userData.an === an) return; this.sil(k);
    const c = document.createElement('canvas'), x = c.getContext('2d'), iki = s2 !== undefined, f1 = `700 ${iki ? 50 : 46}px ${YT}`, f2 = `500 38px ${YT}`, enc = 660; x.font = f1; let g = x.measureText(s1).width; if (iki) { x.font = f2; g = Math.max(g, x.measureText(s2).width); }
    const Yk = iki ? 140 : 96, Y = Yk + 50, cap = iki ? 42 : 32, sol = cap * 2 + 38, G = Math.ceil(Math.min(enc, g) + sol + 30); c.width = G; c.height = Y;
    x.fillStyle = 'rgba(10,16,34,.92)'; x.beginPath(); x.roundRect(3, 3, G - 6, Yk, 34); x.fill(); x.beginPath(); x.moveTo(G / 2 - 26, Yk + 2); x.lineTo(G / 2 + 26, Yk + 2); x.lineTo(G / 2, Y - 2); x.fill();
    x.fillStyle = renk; x.beginPath(); x.arc(cap + 24, Yk / 2 + 3, cap, 0, 7); x.fill(); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `800 ${iki ? 50 : 38}px ${YT}`; x.fillText(harf, cap + 24, Yk / 2 + 6, cap * 1.7);
    x.textAlign = 'left'; x.fillStyle = '#ffe2a8'; x.font = f1; x.fillText(s1, sol, iki ? 48 : Yk / 2 + 5, enc); if (iki) { x.fillStyle = '#eef3ff'; x.font = f2; x.fillText(s2, sol, 104, enc); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), keskin(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })));
    m.renderOrder = sira; m.userData = { an, oran: G / Y, boy: (boy * Y) / 190, q, oge, u: nokta(q.la, q.lo) }; m.visible = false; this.pin[k] = m; this.g.add(m);
  }
  sil(k) { const m = this.pin[k]; if (!m) return; this.g.remove(m); m.material.map.dispose(); m.material.dispose(); m.geometry.dispose(); delete this.pin[k]; }
  temizle() { for (const k in this.pin) this.sil(k); }
  /** ışının değdiği işaret (öndeki) */
  bul(o, d) { const l = Object.values(this.pin).filter((m) => m.visible); if (!l.length || !this.g.visible) return null; (this.isin ??= new THREE.Raycaster()).set(o, d); const h = this.isin.intersectObjects(l, false).sort((a, b) => b.object.renderOrder - a.object.renderOrder)[0]; return h ? h.object.userData : null; }
  /** yerin baştan görünen yönü (ufkun altındaysa null); sonuç _v'de */
  yon(u, q, bas) { const d = this.d, B = d.B, ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; if (ic(u, d.U) < Math.cos(Math.min(3, d.ufuk ?? 3))) return null; const z = R + (d.yukseklikte(q.la, q.lo) ?? d.zemin), v = u.map((w, i) => w * z - d.C[i]); return _v.set(ic(v, B.r), ic(v, B.y), -ic(v, B.f)).multiplyScalar(d.s).add(d.A).sub(bas); }
  adim(bas, acik) {
    const d = this.d; this.g.visible = acik && d.ic.visible; if (!this.g.visible) return;
    for (const k in this.pin) {
      const m = this.pin[k], { u, q, boy, oran } = m.userData; if (!(m.visible = !!this.yon(u, q, bas))) continue; const g = UZ / _v.length(), b = UZ * 0.082 * boy; m.position.copy(bas).addScaledVector(_v, g); m.scale.set(b * oran, b, 1); m.lookAt(bas); m.updateMatrixWorld();
    }
  }
}

/** 360 derece fotoğrafların haritadaki yerleri. Üst üste binenlerden biri görünür (yaklaşınca açılırlar); aynı yerdekiler tek işarette. */
export class FotoPin extends Pinler {
  constructor(dunya, sahne, foto) {
    super(dunya, sahne); this.t = 0; this.l = [];
    for (const f of foto) { if (f.la === undefined) continue; const g = this.l.find((q) => Math.abs(q.la - f.la) < 0.02 && Math.abs(q.lo - f.lo) < 0.025); if (g) g.f.push(f); else this.l.push({ la: f.la, lo: f.lo, f: [f], u: nokta(f.la, f.lo) }); }
    this.l.forEach((g, i) => { g.k = 'f' + i; g.ad = g.f[0].ad + (g.f.length > 1 ? ` +${g.f.length - 1}` : ''); g.en = 0.004 * (g.ad.length + 4.5); });
  }
  /** en yakın fotoğraf yeri, m metreden yakınsa */
  yakin(la, lo, m) { let en = null, u = m; const c = Math.cos(la * D); for (const g of this.l) { const w = Math.hypot(g.la - la, (((g.lo - lo + 540) % 360) - 180) * c) * 111200; if (w < u) { u = w; en = g; } } return en; }
  adim(bas, acik, dt = 0) {
    super.adim(bas, acik); if (!this.g.visible || (this.t -= dt) > 0) return; this.t = 0.2;
    const al = [], sira = [...this.l].sort((a, b) => !!this.pin[b.k] - !!this.pin[a.k]);   // görünenler önce: işaretler titremesin
    for (const g of sira) { const v = al.length < 28 && this.yon(g.u, g, bas); if (!v) continue; const f = v.clone().normalize(), r = new THREE.Vector3(-f.z, 0, f.x).normalize(), y = r.clone().cross(f); if (!al.some((q) => Math.abs(q.f.dot(r)) < g.en + q.g.en && Math.abs(q.f.dot(y)) < 0.058 && q.f.dot(f) > 0)) al.push({ g, f }); }
    for (const g of this.l) if (this.pin[g.k] && !al.some((q) => q.g === g)) this.sil(g.k);
    let n = 0; for (const { g } of al) if (!this.pin[g.k]) { this.koy(g.k, g, { harf: '360', renk: '#00796b', s1: g.ad, boy: 0.75, sira: 14.1, oge: g }); if (++n > 3) { this.t = 0; break; } }   // karede en çok dört yeni yazı
  }
}

/** Google Haritalar'daki "mesafeyi ölç": noktalar arası kuş uçuşu uzunluk, istenirse çevrelenen alan */
export class Olcum {
  constructor(dunya, sahne) { this.d = dunya; this.s = new Serit(dunya, 0); this.p = new Pinler(dunya, sahne); this.l = []; this.acik = this.alan = false; this.m = 0; }
  koy(q) { if (this.l.length > 60) return; this.l.push({ la: q.la, lo: q.lo }); this.kur(); }
  geri() { this.l.pop(); this.kur(); }
  sil() { this.l = []; this.alan = false; this.kur(); }
  kur() {
    const l = this.l, kap = this.alan && l.length > 2, r = kap ? [...l, l[0]] : l; this.p.temizle(); this.m = 0;
    if (r.length > 1) { const s = { la: r.map((q) => q.la), lo: r.map((q) => q.lo), n: r.length }; this.s.koy(s, '#ffb020'); this.m = 0; for (let i = 1; i < r.length; i++) this.m += kusUcusu(r[i - 1], r[i]); } else this.s.sil();
    let m = 0; l.forEach((q, i) => { if (i) m += kusUcusu(l[i - 1], q); const son = i === l.length - 1; this.p.koy(i, q, { harf: `${i + 1}`, renk: '#c77700', s1: kap && son ? alanYaz(this.alanM2()) : i ? olcuYaz(m) : 'Başlangıç', boy: son ? 0.95 : 0.7, sira: 13.5 + i * 0.001 }); });
  }
  /** küre üstünde çokgen alanı, m² */
  alanM2() { const l = this.l; let a = 0; for (let i = 0; i < l.length; i++) { const p = l[i], q = l[(i + 1) % l.length]; let dl = q.lo - p.lo; if (dl > 180) dl -= 360; else if (dl < -180) dl += 360; a += dl * D * (2 + Math.sin(p.la * D) + Math.sin(q.la * D)); } return Math.abs((a * R * R) / 2); }
  /** ilk ve son nokta arasındaki yükseklik farkı (m); arazi yüklü değilse null */
  fark() { const l = this.l; if (l.length < 2) return null; const a = this.d.yukseklikte(l[0].la, l[0].lo), b = this.d.yukseklikte(l.at(-1).la, l.at(-1).lo); return a == null || b == null ? null : Math.round(b - a); }
  adim(dt, bas, acik) { this.s.adim(dt, acik); this.p.adim(bas, acik); }
}
export const olcuYaz = (m) => (m < 100 ? `${m.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} m` : m < 10000 ? `${Math.round(m).toLocaleString('tr-TR')} m` : `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km`);
export const alanYaz = (a) => (a < 1e4 ? `${Math.round(a).toLocaleString('tr-TR')} m²` : a < 1e6 ? `${(a / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} dönüm` : `${(a / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: a < 1e8 ? 1 : 0 })} km²`);
