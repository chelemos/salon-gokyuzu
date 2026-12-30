// Gözlükte rahatlık ve güven: sıçramalar kısa karartmayla olur (uçarken kenar kararması yok, kullanıcı istemedi), başladığın yerden
// uzaklaşırsan gerçek odan görünür. Bir de elindeki kumandalar ve tuş kartları (uzayda gerçek ellerini göremezsin).
import * as THREE from 'three';
import { keskin } from './netlik.js';
const YT = 'system-ui, "Segoe UI", Roboto, sans-serif';
export class Konfor {
  constructor(sahne) {
    const g = new THREE.SphereGeometry(0.4, 32, 24), vs = 'varying vec3 vO; void main(){ vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
    this.u = { uKara: { value: 0 } }; this.g = { uOda: { value: 0 } };
    this.perde = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: this.u, vertexShader: vs,
      fragmentShader: 'uniform float uKara; void main(){ gl_FragColor=vec4(0.,0.,0.,uKara); }' }));
    // gerçek oda: önce çizilen her şeyi (saydamlık dahil) siler, altındaki kamera görüntüsü çıkar
    this.oda = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: this.g, vertexShader: vs, blending: THREE.CustomBlending,
      blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, fragmentShader: 'uniform float uOda; void main(){ gl_FragColor=vec4(0.,0.,0.,uOda); }' }));
    for (const m of [this.perde, this.oda]) { m.matrixAutoUpdate = false; m.frustumCulled = false; m.visible = false; sahne.add(m); }
    this.perde.renderOrder = 38; this.oda.renderOrder = 37;
    // ayak altındaki sabit halka: bedene bir dayanak, aynı zamanda güvenli alan
    this.zemin = new THREE.Mesh(new THREE.RingGeometry(0.8, 0.83, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fc0ff', transparent: true, opacity: 0.45, depthTest: false, depthWrite: false }));
    this.zemin.renderOrder = 36; this.zemin.visible = false; sahne.add(this.zemin);
    // panel kapalıyken de görünsün: çubuklar halkanın dışında çalışmaz
    const c = document.createElement('canvas'); c.width = 768; c.height = 96; const x = c.getContext('2d'); x.fillStyle = 'rgba(10,16,34,.88)'; x.beginPath(); x.roundRect(2, 2, 764, 92, 40); x.fill();
    x.fillStyle = '#ffe2a8'; x.font = `600 40px ${YT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Uçmak için halkanın içine dön', 384, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    this.uyari = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.07).translate(0, -0.3, -1.2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); this.uyari.renderOrder = 39; this.uyari.matrixAutoUpdate = false; this.uyari.frustumCulled = false; this.uyari.visible = false; sahne.add(this.uyari);
    // kararıp varırken karanlığın ortasında gidilen yerin adı
    const c2 = document.createElement('canvas'); c2.width = 1024; c2.height = 200; this.adX = c2.getContext('2d'); this.adT = new THREE.CanvasTexture(c2); this.adT.colorSpace = THREE.SRGBColorSpace;
    this.ad = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.14).translate(0, 0, -1.3), new THREE.MeshBasicMaterial({ map: this.adT, transparent: true, depthTest: false, depthWrite: false })); this.ad.renderOrder = 39; this.ad.matrixAutoUpdate = false; this.ad.frustumCulled = false; this.ad.visible = false; sahne.add(this.ad);
    this.is = null; this.tut = null; this.t = 0; this.merkez = new THREE.Vector3(); this.disarida = false;
  }
  /** Karart, tam karanlıkta fn'yi çalıştır, aç. Sürmekte olan varsa ikisi de aynı karanlıkta çalışır. */
  karart(fn, tut) { this.tut = tut ? { ...tut, gecen: 0 } : null; this.adYaz(tut?.yazi ?? ''); if (this.is) { this.is.push(fn); return; } if (this.t > 0.95) { fn(); return; } this.is = [fn]; }
  /** karanlık sürerken (kararma ya da bekleme) */
  get karanlik() { return !!this.is || !!this.tut; }
  adYaz(m) {
    const x = this.adX; if (m === this.adM) return; this.adM = m; x.clearRect(0, 0, 1024, 200); if (!m) return; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffe2a8';
    let f = 78; do { x.font = `600 ${f -= 4}px ${YT}`; } while (x.measureText(m).width > 1000 && f > 30); x.fillText(m, 512, 100, 1000); this.adT.needsUpdate = true;
  }
  ortala(bas) { this.merkez.copy(bas); this.zemin.position.set(bas.x, 0.01, bas.z); }
  adim(dt, kafa, bas, xr, ar, gezide) {
    if (this.is) { this.t = Math.min(1, this.t + dt / 0.22); if (this.t >= 1) { const f = this.is; this.is = null; for (const q of f) q(); } }
    // tut: {yazi, bekle(): hazır mı, enAz, enCok} saniye; yer hazır olana kadar karanlık sürer
    else if (this.tut) { const u = this.tut, n = performance.now(); this.t = 1; u.gecen = (n - (u.bas ??= n)) / 1000;   /* gerçek saat: yükleme sırasında kareler takılınca karanlık uzamasın */ if (u.gecen > u.enCok || (u.gecen > (u.enAz ?? 0.4) && u.bekle(u.gecen))) { this.tut = null; u.bitti?.(); } }
    else this.t = Math.max(0, this.t - dt / 0.45);
    this.u.uKara.value = this.t; const v = this.perde.visible = this.t > 0;
    const m = Math.hypot(bas.x - this.merkez.x, bas.z - this.merkez.z); this.disarida = xr && ar && gezide && m > (this.disarida ? 0.7 : 0.9);
    const o = this.g.uOda; o.value += ((this.disarida ? 0.85 : 0) - o.value) * (1 - Math.exp(-6 * dt)); this.oda.visible = o.value > 0.01; this.zemin.visible = xr && gezide;
    this.uyari.visible = this.disarida; this.ad.visible = !!this.adM && v; this.ad.material.opacity = this.t;
    for (const q of [this.perde, this.oda, this.uyari, this.ad]) if (q.visible || v) { q.matrix.copy(kafa); q.matrixWorldNeedsUpdate = true; }
  }
}

/** Kumanda ya da el görünümü ve üstündeki tuş kartı. */
export class ElGorunumu {
  constructor(e, sahne) {
    this.e = e; const k = (this.k = new THREE.Group()), m = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true }), ek = (g, c, p, r) => { const o = new THREE.Mesh(g, m(c)); o.position.set(...p); if (r) o.rotation.set(...r); o.renderOrder = 34; k.add(o); return o; };
    ek(new THREE.CapsuleGeometry(0.0165, 0.075, 6, 16), '#5d6474', [0, -0.004, 0.035], [Math.PI / 2 - 0.12, 0, 0]);
    ek(new THREE.CylinderGeometry(0.0255, 0.022, 0.022, 28), '#737b8d', [0, 0.004, -0.032], [0.28, 0, 0]);
    this.cubuk = ek(new THREE.CylinderGeometry(0.0085, 0.0065, 0.013, 18), '#dfe6f5', [e.i ? -0.006 : 0.006, 0.02, -0.036], [0.28, 0, 0]);
    ek(new THREE.BoxGeometry(0.014, 0.018, 0.02), '#8f98ad', [0, -0.017, -0.045]);
    this.dugme = [['#7fd18b', 0.012, -0.022], ['#ffb35c', 0.016, -0.036]].map(([c, x, z]) => ek(new THREE.CylinderGeometry(0.0042, 0.0042, 0.006, 14), c, [e.i ? x : -x, 0.018, z], [0.28, 0, 0]));
    e.g.add(k); this.k.visible = false;
    this.el = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), m('#9fb4d8'), 25); this.el.renderOrder = 34; this.el.frustumCulled = false; this.el.visible = false; sahne.add(this.el);
    const c = document.createElement('canvas'); c.width = 640; c.height = 460; this.x = c.getContext('2d'); this.t = new THREE.CanvasTexture(c); this.t.colorSpace = THREE.SRGBColorSpace; this.t.anisotropy = 8;
    this.kart = new THREE.Mesh(new THREE.PlaneGeometry(0.2, (0.2 * 460) / 640), keskin(new THREE.MeshBasicMaterial({ map: this.t, transparent: true, depthTest: false }))); this.kart.renderOrder = 35; this.kart.visible = false; sahne.add(this.kart); this.yazi = '';
  }
  yaz(satir) {
    const k = JSON.stringify(satir); if (k === this.yazi) return; this.yazi = k; const x = this.x; x.clearRect(0, 0, 640, 460); if (!satir.length) return;
    const h = 28 + satir.length * 76; x.fillStyle = 'rgba(10,16,34,.92)'; x.beginPath(); x.roundRect(3, 460 - h, 634, h - 4, 30); x.fill(); x.textBaseline = 'middle';
    satir.forEach(([a, b], i) => { const y = 460 - h + 50 + i * 76; x.textAlign = 'left'; x.fillStyle = '#ffce7a'; x.font = `700 34px ${YT}`; x.fillText(a, 26, y, 210); x.fillStyle = '#eef3ff'; x.font = `500 33px ${YT}`; x.fillText(b, 246, y, 376); }); this.t.needsUpdate = true;
  }
  adim(bas, kartlar, govde) {
    const e = this.e, var_ = !!e.kaynak && e.c.visible, el = !!e.kaynak?.hand, gp = e.kaynak?.gamepad;
    this.k.visible = var_ && !el && govde; this.el.visible = var_ && el && govde; this.kart.visible = var_ && !!kartlar;
    if (this.k.visible && gp) { this.cubuk.rotation.set(0.28 + (gp.axes[3] ?? 0) * 0.4, 0, -(gp.axes[2] ?? 0) * 0.4); this.dugme.forEach((d, i) => { d.position.y = gp.buttons[4 + i]?.pressed ? 0.0165 : 0.018; }); }
    if (this.el.visible) { let i = 0; for (const k in e.h.joints) { const j = e.h.joints[k]; if (!j.visible || i >= 25) continue; const r = Math.min(0.012, j.jointRadius ?? 0.008); this.el.setMatrixAt(i++, _m.makeScale(r, r, r).setPosition(_v.setFromMatrixPosition(j.matrixWorld))); } this.el.count = i; this.el.instanceMatrix.needsUpdate = true; }
    if (this.kart.visible) { this.yaz(kartlar[el ? 'el' : e.kaynak.handedness === 'left' ? 'sol' : 'sag'] ?? []); this.kart.position.copy(e.yer); this.kart.position.y += 0.13; this.kart.lookAt(bas); }
  }
}
const _m = new THREE.Matrix4(), _v = new THREE.Vector3();
