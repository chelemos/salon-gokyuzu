// Zaman yolculuğu: istenen gecenin göğü (doğduğun gece, doğum yıldızın) ve tutulmalar. Salonda çalışır; zamanı, yeri ve kuzeyi geçici değiştirir, kapanınca hepsini geri koyar.
import * as THREE from 'three';
import { UZAK } from './sahne.js';
import { hikaye } from './anlatim.js';
import { yonAdi } from './gok.js';
const A = window.Astronomy, D = Math.PI / 180, BUYUT = 6, KM = 149597870.7;   // BUYUT: Güneş ve Ay kolay görülsün diye göründüklerinden kaç kat büyük çizilir
const kis = THREE.MathUtils.clamp, yum = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** g: Güneş, a: Ay tutulması. t: aramanın başladığı gün; yer yoksa kullanıcının yeri */
export const TUTULMA = [
  { k: 'side', g: 1, ad: 'Side, 29 Mart 2006', yer: 'Side', la: 36.767, lo: 31.39, t: '2006-03-20', dilim: 'Europe/Istanbul' },
  { k: 'harput', g: 1, ad: 'Harput, 11 Ağustos 1999', yer: 'Harput', la: 38.704, lo: 39.257, t: '1999-08-01', dilim: 'Europe/Istanbul' },
  { k: 'luksor', g: 1, ad: 'Luksor, 2 Ağustos 2027', yer: 'Luksor, Mısır', la: 25.7, lo: 32.64, t: '2027-07-20', dilim: 'Africa/Cairo' },
  { k: 'burgos', g: 1, ad: 'Burgos, 12 Ağustos 2026', yer: 'Burgos, İspanya', la: 42.34, lo: -3.7, t: '2026-08-01', dilim: 'Europe/Madrid' },
  { k: 'adana', g: 1, ad: 'Adana, 30 Nisan 2060', yer: 'Adana', la: 37, lo: 35.32, t: '2060-04-20', dilim: 'Europe/Istanbul' },
  { k: 'burada', g: 1, ad: 'Bulunduğun yerde sıradaki' },
  { k: 'ay25', a: 1, ad: 'Kanlı Ay, 7 Eylül 2025', t: '2025-08-25' },
  { k: 'ay28', a: 1, ad: 'Yılbaşı gecesi Ay tutulması, 2028', t: '2028-12-20' },
];
const VS = 'varying vec2 vP; varying vec3 vD; uniform float uYari; uniform mat4 uYerel; void main(){ vP=(uv*2.-1.)*uYari; vD=(uYerel*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// p: Güneş'in yarıçapı birim. uAy: Ay'ın ortası (xy) ve yarıçapı (z); uAcik: Güneş'in açıkta kalan payı
const GUNES_FS = `uniform vec3 uAy; uniform float uAcik, uYari, uGir, uUfuk; varying vec2 vP; varying vec3 vD;
  float dal(float a, float r){ return .5+.5*sin(a*3.+1.7+.6*sin(r*2.))*sin(a*7.+r*1.3)+.25*sin(a*19.+3.*sin(a*4.)); }
  void main(){ float r=length(vP), w=fwidth(r)*.8+1e-4, dm=length(vP-uAy.xy)-uAy.z, ay=1.-smoothstep(-w,w,dm), gun=(1.-smoothstep(1.-w,1.+w,r))*(1.-ay), tam=1.-smoothstep(0.,.014,uAcik), kenar=1.-smoothstep(.72,1.,r/uYari);
    vec3 c=vec3(0.); float a=0.;
    float k=max(r-1.,0.), e=abs(vP.y*.35+vP.x*.94)/max(r,.01), tac=(exp(-k*2.6)*.95+exp(-k*.75)*.42*(.35+.65*dal(atan(vP.y,vP.x),r))*(.55+.65*e*e))*step(1.,r+w)*kenar*tam;
    c+=vec3(.93,.96,1.)*tac; a+=tac;
    float f=uAcik*(1.-tam*.6), hale=(exp(-k*1.5)*.5+exp(-k*.35)*.16)*smoothstep(0.,.35,uAcik)*kenar; c+=vec3(1.,.93,.74)*hale; a+=hale;
    vec2 y=length(uAy.xy)>1e-4?-normalize(uAy.xy):vec2(0.,1.); float el=smoothstep(0.,.00005,uAcik)*(1.-smoothstep(.006,.05,uAcik)), u=length(vP-y); c+=vec3(1.,.98,.92)*(exp(-u*u*26.)*1.6+exp(-u*3.2)*.5*kenar)*el; a+=(exp(-u*u*26.)*1.6+exp(-u*3.2)*.5*kenar)*el;
    float pem=(1.-smoothstep(1.004,1.03+.035*pow(max(0.,sin(atan(vP.y,vP.x)*4.+.8)),14.),r))*step(1.,r)*tam*(1.-ay); c=mix(c,vec3(1.,.28,.36),pem*.85); a=max(a,pem);
    float ks=1.-ay*mix(.4,1.,tam); c*=ks; a=mix(a*ks,1.,ay*tam); c=mix(c,vec3(.012,.014,.022),ay*tam);
    vec3 yuzey=vec3(1.,.96,.84)*(.62+.38*sqrt(max(0.,1.-r*r))); c=mix(c,yuzey*1.08,gun); a=max(a,gun);
    vec3 yo=normalize(vD); float ya=atan(yo.z,yo.x), yh=yo.y-uUfuk*(.014+.006*sin(ya*5.+1.)+.004*sin(ya*13.+2.)+.0022*sin(ya*31.)), uf=smoothstep(0.,fwidth(yh)+1e-5,yh); gl_FragColor=vec4(c/max(a,1e-3)*min(a,1.),min(a,1.))*uGir*uf; }`;
// p: Ay'ın yarıçapı birim. uGolge: Dünya gölgesinin ortası (xy), koyu gölgenin (z) ve yarı gölgenin (w) yarıçapı
const AY_FS = `uniform sampler2D uDoku; uniform vec4 uGolge; uniform vec2 uKuzey; uniform float uAcik, uYari, uGir, uUfuk; varying vec2 vP; varying vec3 vD;
  void main(){ float r=length(vP), w=fwidth(r); float a=1.-smoothstep(1.-w,1.+w*.5,r); vec2 q=vec2(vP.x*uKuzey.x-vP.y*uKuzey.y,vP.x*uKuzey.y+vP.y*uKuzey.x); float z=sqrt(max(0.,1.-r*r));
    vec2 uv=vec2(.5+atan(q.x,z)/6.2831853,.5+asin(clamp(q.y,-1.,1.))/3.14159265); vec3 t=textureGrad(uDoku,uv,vec2(w*.16,0.),vec2(0.,w*.32)).rgb; t=pow(t,vec3(.85))*1.25;
    float d=length(vP-uGolge.xy), y=mix(.42,1.,smoothstep(uGolge.z,uGolge.w,d)), g=1.-smoothstep(uGolge.z-.05,uGolge.z+.03,d), ic=clamp(d/uGolge.z,0.,1.), ada=mix(1.,2.1,smoothstep(.12,0.,uAcik));
    vec3 kan=mix(vec3(.17,.035,.012),vec3(.42,.13,.055),ic*ic)*ada+vec3(.02,.06,.09)*smoothstep(.86,1.,ic); vec3 c=t*mix(vec3(y),kan,g);
    float k=max(r-1.,0.), hale=exp(-k*2.2)*.22*(1.-smoothstep(.6,1.,r/uYari)); vec3 hr=mix(vec3(.5,.16,.08)*.5,vec3(.9,.93,1.),smoothstep(0.,.3,uAcik)); vec3 yo=normalize(vD); float ya=atan(yo.z,yo.x), yh=yo.y-uUfuk*(.014+.006*sin(ya*5.+1.)+.004*sin(ya*13.+2.)+.0022*sin(ya*31.)), kes=smoothstep(0.,fwidth(yh)+1e-5,yh); gl_FragColor=vec4(mix(hr*hale,c,a),mix(hale,1.,a))*uGir*kes; }`;
// Gündüz göğü: Güneş örtüldükçe kararır; tam tutulmada ufuk çepeçevre gün batımı rengi alır
const GOK_FS = `uniform vec3 uGun; uniform float uAcik, uGir; varying vec3 vY;
  void main(){ vec3 d=normalize(vY); float az=atan(d.z,d.x), h=d.y-(.014+.006*sin(az*5.+1.)+.004*sin(az*13.+2.)+.0022*sin(az*31.)), b=pow(clamp(uAcik,0.,1.),.33), s=max(dot(d,uGun),0.), uf=exp(-max(h,0.)*3.2);
    vec3 gun=mix(vec3(.13,.32,.68),vec3(.60,.76,.94),uf)+vec3(1.,.93,.78)*(pow(s,40.)*.22+pow(s,6.)*.07), gece=mix(vec3(.012,.02,.055),vec3(.05,.075,.16),uf)+vec3(.72,.36,.13)*exp(-max(h,0.)*11.)*.85;
    vec3 c=mix(gece,gun*mix(.35,1.,b),b); float a=mix(.38+.62*exp(-max(h,0.)*7.),1.,smoothstep(0.,.25,b));
    float w=fwidth(h), yer=smoothstep(w,-w,h); vec3 y=vec3(.34,.30,.24)*mix(.10,1.,b)*(.75+.25*smoothstep(-.6,0.,h)); y=mix(y,mix(gece,gun,b)*.8,exp(min(h,0.)*30.)*.5); gl_FragColor=vec4(mix(c,y,yer),mix(a,1.,yer)*uGir); }`;
const sure = (s) => { const d = Math.floor(s / 60), n = Math.round(s % 60); return `${d ? d + ' dakika ' : ''}${n ? n + ' saniye' : ''}`.trim(); };
const EVRE = ['yeni ay', 'ince hilal', 'ilk dördün', 'dolunaya yaklaşan Ay', 'dolunay', 'küçülmeye başlayan Ay', 'son dördün', 'sabah hilali'];

export class Zaman {
  /** b: { gok, S, git(kayma), bak(az, alt), geriBak(), oda(), acGok(), cevir(yön), metin(h), yenile, anlat, sus } */
  constructor(b) { this.b = b; this.menu = ''; this.olay = null; this.oyna = false; this.gir = 0; this.secim = null; }
  get acik() { return !!this.menu; }
  ac(m = 'ana') { if (!this.menu) this.eski = this.b.kayma(); this.menu = m; if (m === 'tarih' && !this.gun) { const t = new Date(); t.setHours(22, 0, 0, 0); this.gun = t; } if (m === 'tarih') { this.b.acGok(); this.tarihe(); } }
  tarihe() { this.b.git(this.gun - Date.now()); }

  // ---- tutulma
  hesapla(q) {
    const y = this.b.gok.yer, yer = q.la === undefined ? { la: y.enlem, lo: y.boylam, ad: y.ad } : { la: q.la, lo: q.lo, ad: q.yer }, o = new A.Observer(yer.la, yer.lo, 0); let t = q.t ? new Date(q.t) : new Date();
    if (q.g) {
      let e; for (let i = 0; i < 40; i++) { e = A.SearchLocalSolarEclipse(t, o); if (e.peak.altitude > 3) break; t = new Date(+e.peak.time.date + 5 * 864e5); }
      return { q, yer, o, tam: e.kind === 'total', oran: e.obscuration, b: +e.partial_begin.time.date, s: +e.partial_end.time.date, tb: e.total_begin && +e.total_begin.time.date, ts: e.total_end && +e.total_end.time.date, orta: +e.peak.time.date };
    }
    const e = A.SearchLunarEclipse(t), p = +e.peak.date, m = A.Equator('Moon', e.peak, o, true, true); if (A.Horizon(e.peak, o, m.ra, m.dec, null).altitude < 5 && q.la === undefined) return this.hesapla({ ...q, la: 39.93, lo: 32.86, yer: 'Ankara' });   // Ay o anda burada ufkun altındaysa Ankara'dan izlenir
    return { q, yer, o, ay: true, tam: e.kind === 'total', oran: e.obscuration, b: p - (e.sd_partial + 12) * 6e4, s: p + (e.sd_partial + 8) * 6e4, tb: e.sd_total ? p - e.sd_total * 6e4 : 0, ts: e.sd_total ? p + e.sd_total * 6e4 : 0, orta: p };
  }
  /** Güneş ya da Ay ufkun altındayken izlenecek bir şey yok: başı ve sonu doğuşa ve batışa kırpılır */
  kirp(e) {
    const yuk = (t) => { const T = A.MakeTime(new Date(t)), m = A.Equator(e.ay ? 'Moon' : 'Sun', T, e.o, true, true); return A.Horizon(T, e.o, m.ra, m.dec, null).altitude; }, ara = (son) => { const y = Math.sign(son - e.orta) * 6e4; let t = e.orta; while (Math.abs(son - t) > 6e4) { if (yuk(t + y) < 0.5) return t; t += y; } return son; };
    if (yuk(e.orta) > 0.5) { e.b = ara(e.b); e.s = ara(e.s); } return e;
  }
  tutulma(k) {
    const q = TUTULMA.find((x) => x.k === k), e = this.kirp(this.hesapla(q)), g = this.b.gok; this.kurCizim(); if (e.ay) this.ayDoku(); this.asil ??= { yer: g.yer }; g.yer = { enlem: e.yer.la, boylam: e.yer.lo, ad: e.yer.ad };
    this.olay = e; this.acikta = 1; this.menu = 'olay'; this.an = e.b - (e.ay ? 0 : 6e4); this.oyna = true; this.evre = -1; this.sonSes = ''; this.gir = 0; this.git_(); const c = this.konum(); this.b.oda(); this.b.bak(c.az, c.alt); this.evreBak();
  }
  git_() { this.b.git(this.an - Date.now()); }
  /** hız: parçalı bölüm çabuk, tam tutulmanın çevresi yavaş akar */
  hiz() { const e = this.olay, t = this.an; if (e.ay) return 200; if (!e.tam) return 160; if (t >= e.tb && t <= e.ts) return Math.min(12, (e.ts - e.tb) / 24e3);   // tam tutulma en az 24 saniye sürsün: anlatımı yarıda kalmasın
    const u = t < e.tb ? e.tb - t : t > e.ts ? t - e.ts : 0; return 12 + 190 * yum(6e4, 42e4, u); }
  /** Güneş, Ay ve gölgenin o anki yerleri (kuzey düzeltmesiz) */
  konum() {
    const e = this.olay, t = A.MakeTime(new Date(this.an)), yon = (id) => { const q = A.Equator(id, t, e.o, true, true), h = A.Horizon(t, e.o, q.ra, q.dec, null), c = Math.cos(h.altitude * D); return { az: h.azimuth, alt: h.altitude, km: q.dist * KM, v: new THREE.Vector3(c * Math.sin(h.azimuth * D), Math.sin(h.altitude * D), -c * Math.cos(h.azimuth * D)) }; };
    const g = yon('Sun'), a = yon('Moon'), m = e.ay ? a : g, sag = new THREE.Vector3().crossVectors(m.v, new THREE.Vector3(0, 1, 0)).normalize(), yuk = new THREE.Vector3().crossVectors(sag, m.v), rg = Math.asin(695700 / g.km), ra = Math.asin(1737.4 / a.km); return { ...m, g, a, sag, yuk, rg, ra, t };
  }
  kurCizim() {
    if (this.kume) return; const m = (fs, u, ek = {}) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: u, fragmentShader: fs, vertexShader: VS, ...ek }); this.kume = new THREE.Group();
    this.kubbe = new THREE.Mesh(new THREE.SphereGeometry(UZAK * 0.97, 48, 32), m(GOK_FS, { uGun: { value: new THREE.Vector3() }, uAcik: { value: 1 }, uGir: { value: 0 } }, { side: THREE.BackSide, vertexShader: 'varying vec3 vY; void main(){ vY=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }' })); this.kubbe.renderOrder = 4.5;
    this.gunes = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m(GUNES_FS, { uAy: { value: new THREE.Vector3(9, 0, 1) }, uAcik: { value: 1 }, uGir: { value: 0 }, uYari: { value: 7 }, uUfuk: { value: 1 }, uYerel: { value: new THREE.Matrix4() } }, { premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.gunes.renderOrder = 4.6;
    this.ay = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m(AY_FS, { uDoku: { value: null }, uGolge: { value: new THREE.Vector4(9, 0, 2.6, 4.6) }, uKuzey: { value: new THREE.Vector2(1, 0) }, uAcik: { value: 1 }, uGir: { value: 0 }, uYari: { value: 3 }, uUfuk: { value: 0 }, uYerel: { value: new THREE.Matrix4() } }, { premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.ay.renderOrder = 4.6;
    for (const o of [this.kubbe, this.gunes, this.ay]) { o.frustumCulled = false; this.kume.add(o); } this.b.S.kok.add(this.kume);
  }
  /** Ay'ın görüntüsü; gelmezse sonraki Ay tutulmasında yeniden istenir, o arada göğün kendi Ay'ı durur */
  ayDoku() { if (this.ayVar) return; this.ayVar = true; new THREE.TextureLoader().load(new URL('../gezegen/ay.webp', import.meta.url).href, (t) => { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; this.ay.material.uniforms.uDoku.value = t; }, undefined, () => { this.ayVar = false; }); }
  /** yarıçapları r ve R, ortaları u uzaklıkta iki dairede: birincinin örtülen payı */
  static ortu(r, R, u) { if (u >= r + R) return 0; if (u <= Math.abs(R - r)) return R >= r ? 1 : (R / r) ** 2; const a = Math.acos(kis((u * u + r * r - R * R) / (2 * u * r), -1, 1)), b = Math.acos(kis((u * u + R * R - r * r) / (2 * u * R), -1, 1)); return (r * r * (a - Math.sin(2 * a) / 2) + R * R * (b - Math.sin(2 * b) / 2)) / (Math.PI * r * r); }
  ciz() {
    const e = this.olay, S = this.b.S; const gunduz = !!e && !e.ay && (this.acikta ?? 1) > 0.02; S.gunduz = gunduz; S.gizli = e ? (e.ay ? (this.ay.material.uniforms.uDoku.value ? AYSIZ : null) : gunduz ? HEPSI : GUNSUZ) : null; if (gunduz !== this.gunduz) { this.gunduz = gunduz; for (const y of S.takimAdlari) y.visible = !gunduz; } if (this.kume) this.kume.visible = !!e; if (!e) return;
    const k = this.konum(), o = e.ay ? this.ay : this.gunes; this.b.izle(k.az, k.alt); const u = o.material.uniforms, r = e.ay ? k.ra : k.rg, xy = (v) => [v.dot(k.sag) / r, v.dot(k.yuk) / r]; this.kubbe.visible = this.gunes.visible = !e.ay; this.ay.visible = !!e.ay && !!u.uDoku?.value;
    for (const x of [this.kubbe, o]) x.material.uniforms.uGir.value = this.gir; o.position.copy(k.v).multiplyScalar(UZAK * 0.96); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(k.sag, k.yuk, k.v.clone().negate())); o.scale.setScalar(2 * UZAK * 0.96 * Math.tan(r) * BUYUT * u.uYari.value); o.updateMatrix(); u.uYerel.value.copy(o.matrix);
    if (!e.ay) { const [x, y] = xy(k.a.v); u.uAy.value.set(x, y, k.ra / k.rg); this.acikta = u.uAcik.value = 1 - Zaman.ortu(1, k.ra / k.rg, Math.hypot(x, y)); const g = this.kubbe.material.uniforms; g.uGun.value.copy(k.v); g.uAcik.value = this.acikta; return; }
    const pa = Math.asin(6378.1 / k.a.km), pg = Math.asin(6378.1 / k.g.km), O = A.GeoVector('Sun', k.t, true), M = A.GeoVector('Moon', k.t, true), dik = new THREE.Vector3(-O.x, -O.y, -O.z).normalize().multiplyScalar(Math.hypot(M.x, M.y, M.z)), kay = dik.sub(new THREE.Vector3(M.x, M.y, M.z)).divideScalar(Math.hypot(M.x, M.y, M.z));   // gölgenin ortası Ay'a göre (yer merkezinden, J2000)
    const w = kay.applyMatrix4(this.b.gok.matris), [x, y] = xy(w), z = 1.02 * (0.9983 * pa + pg - k.rg) / k.ra, wY = 1.02 * (0.9983 * pa + pg + k.rg) / k.ra; u.uGolge.value.set(x, y, z, wY); this.acikta = u.uAcik.value = 1 - Zaman.ortu(1, z, Math.hypot(x, y));
    const n = A.RotationAxis('Moon', k.t).north, nv = new THREE.Vector3(n.x, n.y, n.z).applyMatrix4(this.b.gok.matris), nx = nv.dot(k.sag), ny = nv.dot(k.yuk), nn = Math.hypot(nx, ny) || 1; u.uKuzey.value.set(ny / nn, nx / nn);
  }
  /** 0 başlıyor, 1 tam (ya da en çok), 2 bitiyor, 3 bitti */
  evreBak() { const e = this.olay, b = e.tam ? e.tb : e.orta - 6e5, s = e.tam ? e.ts : e.orta + 6e5, n = this.an < b ? 0 : this.an < s ? 1 : this.an < e.s ? 2 : 3; if (n === this.evre) return; const ilk = this.evre < 0; this.evre = n; const y = this.yazi(); if (n < 3 && y !== this.sonSes) this.b.anlat((this.sonSes = y)); if (!ilk) this.b.yenile(); }
  yazi() { const e = this.olay; return e.ay ? ['zt:ay0', 'zt:ay1', 'zt:ay2', 'zt:ay2'][this.evre] : e.tam ? ['zt:gunes0', 'zt:gunes1', 'zt:gunes2', 'zt:gunes2'][this.evre] : ['zt:gunes0', 'zt:parcali', 'zt:parcali', 'zt:parcali'][this.evre]; }
  adim(dt) {
    if (this.isaret) { const i = this.isaret; i.t -= dt; i.m.visible = this.b.S.yonu(i.h).y > 0; if (i.t < 0) { this.isaretSil(); this.b.yenile(); } } if (this.menu === 'tarih') this.tarihe();   // seçilen an sabit durur, gök akmaz
    if (this.menu !== 'olay') return false; this.gir = Math.min(1, this.gir + dt / 1.6); if (this.oyna) { this.an += dt * 1000 * this.hiz(); if (this.an >= this.olay.s) { this.an = this.olay.s; this.oyna = false; } } this.git_(); this.evreBak(); return true;
  }
  /** sol çubuk: tutulmada ileri geri sarar, tarihte saati değiştirir */
  kaydir(m) { const e = this.olay; if (e) { this.oyna = false; this.an = kis(this.an + m * 15 * 6e4, e.b, e.s); } else if (this.menu === 'tarih') { this.gun = new Date(+this.gun + m * 1.6 * 36e5); this.tarihe(); } }
  olayBitir() { if (!this.olay) return; this.olay = null; this.oyna = false; if (this.asil) { this.b.gok.yer = this.asil.yer; this.asil = null; } this.b.git(this.eski ?? 0); this.b.sus(); this.ciz(); }
  kapat() { this.olayBitir(); this.isaretSil(); this.secim = null; if (this.menu) { this.menu = ''; this.b.sus(); this.b.git(this.eski ?? 0); this.b.geriBak(); } }

  // ---- doğduğun gece
  /** ışığı o gün yola çıkıp bu yıl gelen yıldız: uzaklığı geçen yıla en yakın olan; parlaklar öne alınır, şehirde de seçilebilsin */
  yildiz() { const y = (Date.now() - this.gun) / 315576e5, enlem = this.b.gok.yer.enlem; if (y < 4 || y > 110) return null; let en = null, p = 1e9; for (const s of this.b.gok.yildiz) { if (!s[7] || s[4] < 1 || Math.abs(s[1] - enlem) > 82) continue;   // buradan hiç doğmayanlar elenir
    const u = Math.abs(s[4] - y) + Math.max(0, s[2] - 3.2) * 2; if (u < p) { p = u; en = s; } } return en && { s: en, yil: Math.round(y), tam: Math.abs(en[4] - y) <= Math.max(1.5, y * 0.05) }; }
  /** yıldızın çevresinde birkaç saniye halka durur */
  isaretle(s) {
    this.isaretSil(); const h = this.b.S.yildizOge(s), v = this.b.S.yonu(h), alt = Math.asin(v.y) / D; this.secim = h;
    if (alt > 0) { const m = new THREE.Mesh(new THREE.RingGeometry(UZAK * 0.034, UZAK * 0.038, 48), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); m.position.copy(h.j).multiplyScalar(UZAK * 0.97); m.lookAt(0, 0, 0); m.renderOrder = 5; m.frustumCulled = false; this.b.S.yildizG.add(m); this.isaret = { m, h, t: 25 }; this.b.cevir(v); } this.b.anlat(h.id);
  }
  isaretSil() { const m = this.isaret?.m; if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } this.isaret = null; }
  az(h) { const v = h.j.clone().applyMatrix4(this.b.gok.matris); return (Math.atan2(v.x, -v.z) / D + 360) % 360; }
  geceYazi() {
    if (this.secim) { const h = this.secim; let y = ''; if (h.tur === 'yildiz') { const alt = Math.asin(kis(this.b.S.yonu(h).y, -1, 1)) / D; y = alt > 0 ? `: ${yonAdi(this.az(h))} yönünde, ufuktan ${Math.round(alt)}° yukarıda${this.isaret ? '; halkayla gösteriliyor' : ''}` : ': şu an ufkun altında, saati değiştirince doğar'; } return `${h.ad}${y}. ${this.b.metin(h)}`; }
    const t = this.b.gok.tarih, a = A.MoonPhase(t), ev = EVRE[Math.round(a / 45) % 8], g = [...this.b.gok.cisim.values()].filter((c) => !['Sun', 'Moon', 'Uranus', 'Neptune', 'Pluto'].includes(c.id) && c.alt > 3).map((c) => c.ad), ay = this.b.gok.cisim.get('Moon'), gun = this.b.gok.cisim.get('Sun'), y = this.yildiz();
    let m = `Bu anda Ay'ın hâli: ${ev}${ay.alt > 0 ? '' : ' (ufkun altında)'}. ` + (g.length ? `Ufkun üstündeki gezegenler: ${g.join(', ')}. ` : 'Parlak gezegenlerin hepsi ufkun altında. ') + (gun.alt > 0 ? 'Gündüz; yıldızlar yine de yerlerinde. ' : '');
    if (y) m += `${y.tam ? 'Bu tarihin yıldızı' : 'Bu tarihe en yakın yıldız'}: ${y.s[7]}. Bugün gördüğün ışığı yaklaşık ${Math.round(y.s[4])} yıl önce yola çıktı${y.tam ? ', yani o günlerde' : ''}.`; return m;
  }
  durum() {
    const g = this.b.gok, T = (t, z) => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', ...(z ? { timeZone: z } : {}) });
    if (this.menu === 'olay') {
      const e = this.olay, h = this.evre === 1 && e.tam ? `Tam tutulma ${sure((e.ts - e.tb) / 1000)} sürüyor. ` : '';
      return { baslik: e.q.k === 'burada' ? `${e.yer.ad}: sıradaki Güneş tutulması` : e.q.ad, alt: `${e.yer.ad} · ${T(Math.round(this.an / 6e4) * 6e4, e.q.dilim)} · ${e.ay ? 'Ay' : 'Güneş'}'${e.ay ? 'ın' : 'in'} yüzde ${Math.round((1 - (this.acikta ?? 1)) * 100)}'${ek(Math.round((1 - (this.acikta ?? 1)) * 100))} ${e.ay ? 'gölgede' : 'örtülü'}`, metin: h + (hikaye(this.yazi()) ?? ''), kaynak: 'Güneş ve Ay kolay görülsün diye altı kat büyük çizildi; zaman hızlandırıldı.',
        dugmeler: [{ id: 'zoyna', ad: this.oyna ? 'Durdur' : this.evre === 3 ? 'Baştan oynat' : 'Devam et', secili: true }, ...(e.tam && this.an < e.tb - 9e4 ? [{ id: 'zatla', ad: 'Tam tutulmaya geç', secili: true }] : []), { id: 'zbas', ad: 'Başa sar' }, { id: 'ztut', ad: 'Öbür tutulmalar' }, { id: 'zkapat', ad: 'Salona dön' }] };
    }
    if (this.menu === 'tutulma') return { baslik: 'Tutulmalar', alt: '', metin: 'Bir tutulma seç: o güne ve o yere gidersin, bütün gök çevreni sarar, zaman hızlanır. Güneş\'in yeri, Ay\'ın gölgesi ve saatler gerçek hesap.', dugmeler: [...TUTULMA.map((q) => ({ id: 'zt:' + q.k, ad: q.ad })), { id: 'zana', ad: 'Geri' }] };
    if (this.menu === 'tarih') { const y = this.yildiz(), kay = [['y10', '10 yıl'], ['y', '1 yıl'], ['a', '1 ay'], ['g', '1 gün'], ['s', '1 saat']]; return { baslik: T(this.gun), alt: `${g.yer.ad} göğü`, metin: this.geceYazi(), dugmeler: [...kay.map(([k, ad]) => ({ id: 'z-' + k, ad: ad + ' geri' })), ...kay.map(([k, ad]) => ({ id: 'z+' + k, ad: ad + ' ileri' })), ...(y ? [{ id: 'zyildiz', ad: `${y.s[7].replace(/\s*\(.*/, '')} nerede?`, secili: true }] : []), { id: 'zana', ad: 'Geri' }, { id: 'zsimdi', ad: 'Şimdiye dön' }] }; }
    return { baslik: 'Zaman yolculuğu', alt: g.yer.ad, metin: hikaye('zt:zaman'), dugmeler: [{ id: 'ztarih', ad: 'Doğduğun gece', secili: true }, { id: 'ztut', ad: 'Tutulmalar', secili: true }, { id: 'zkapat', ad: 'Geri' }] };
  }
  bas_(id) {
    this.secim = null; if (id !== 'zyildiz') this.isaretSil(); if (id === 'zkapat' || id === 'zsimdi') { if (id === 'zsimdi') this.eski = 0; this.kapat(); } else if (id === 'zana') { this.olayBitir(); this.b.sus(); this.b.git(this.eski ?? 0); this.b.geriBak(); this.menu = 'ana'; } else if (id === 'ztut') { this.olayBitir(); this.b.geriBak(); this.menu = 'tutulma'; } else if (id === 'ztarih') { this.ac('tarih'); }
    else if (id.startsWith('zt:')) this.tutulma(id.slice(3)); else if (id === 'zoyna') { if (this.evre === 3) { this.bas_('zbas'); return true; } this.oyna = !this.oyna; if (!this.oyna) this.b.sus(); }
    else if (id === 'zbas') { this.an = this.olay.b - (this.olay.ay ? 0 : 6e4); this.oyna = true; this.evre = -1; this.sonSes = ''; this.evreBak(); } else if (id === 'zatla') { this.an = this.olay.tb - (this.olay.ay ? 3e5 : 45e3); this.oyna = true; this.b.sus(); }
    else if (/^z[-+]/.test(id)) { const y = id[1] === '+' ? 1 : -1, t = new Date(this.gun), k = id.slice(2), gun = t.getDate(); if (k === 'y10' || k === 'y' || k === 'a') { t.setDate(1); if (k === 'a') t.setMonth(t.getMonth() + y); else t.setFullYear(t.getFullYear() + y * (k === 'y' ? 1 : 10)); t.setDate(Math.min(gun, new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); } else if (k === 'g') t.setDate(gun + y); else t.setTime(+t + y * 36e5); if (t.getFullYear() > 1799 && t.getFullYear() < 2200) this.gun = t; this.tarihe(); }
    else if (id === 'zyildiz') { const y = this.yildiz(); if (y) this.isaretle(y.s); } else return false; return true;
  }
}
const GUNSUZ = new Set(['Sun', 'Moon']), AYSIZ = new Set(['Moon']), HEPSI = new Set(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']);   // gündüz göğünde adlar görünmez
/** yüzdenin ardından gelen ek: 5'i, 40'ı, 100'ü */
const ek = (n) => (n === 0 ? 'ı' : n === 100 ? 'ü' : n % 10 ? ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][n % 10] : { 10: 'u', 20: 'si', 30: 'u', 40: 'ı', 50: 'si', 60: 'ı', 70: 'i', 80: 'i', 90: 'ı' }[n]);
