// Uzay: Güneş Sistemi'nde uçuş. Gezegenlerin yönleri, eksen eğiklikleri ve o anki dönüşleri gerçek; uzaklıklar ve boylar
// sıkıştırılmış (yoksa gezegenler arası boşluk dakikalarca sürerdi). Oyuncu odada durur, dünya onun çevresinde kayar.
import * as THREE from 'three';
import { yazi } from './sahne.js';
import { Saturn } from './saturn.js';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { buyukDoku } from './buyukdoku.js';
import { KUM } from './netlik.js';
const A = window.Astronomy, D = Math.PI / 180, YUKARI = new THREE.Vector3(0, 1, 0);
/** 8192 x 4096 haritası olanlar (gezegen/<ad>-8k). Uranüs, Neptün ve Titan'ın bu kadar ayrıntılı gerçek haritası yok; Satürn'ünki 3600 x 1801 (saturn-8k klasöründe 4096 x 2048 durur). */
const SEKIZ = new Set(['ay', 'mars', 'merkur', 'dunya', 'dunya-bulut', 'dunya-gece', 'jupiter', 'pluto', 'charon', 'io', 'europa', 'ganymede', 'callisto', 'enceladus', 'triton', 'gunes']), DORT = new Set(['gunes']);   // DORT: 4096 x 2048 (klasör adı yine -8k)
/** Yüksekliği ölçülmüş yüzeyler: LOLA (Ay), MOLA (Mars), MESSENGER (Merkür), New Horizons (Charon) */
const EGIM = new Set(['ay', 'mars', 'merkur', 'charon']);
const boy = (km) => 6.5 * (km / 6371) ** 0.55, YOR = (au) => 200 * au ** 0.55;

export const CISIM = [
  { id: 'Sun', ad: 'Güneş', r: 45, doku: 'gunes', renk: '#ffcf60' },
  { id: 'Mercury', ad: 'Merkür', r: boy(2440), doku: 'merkur', renk: '#8f867c', keskin: '4k' },
  { id: 'Venus', ad: 'Venüs', r: boy(6052), doku: 'venus', renk: '#d9b98a', hava: [1, 0.86, 0.6, 0.55], kal: 0.007, keskin: '4k' },
  { id: 'Earth', ad: 'Dünya', r: boy(6371), doku: 'dunya', renk: '#2c5a92', hava: [0.35, 0.62, 1, 0.95], kal: 0.0065, keskin: '6k' },
  { id: 'Moon', ad: 'Ay', r: boy(1737), doku: 'ay', renk: '#8c8a86', keskin: '6k' },
  { id: 'Mars', ad: 'Mars', r: boy(3390), doku: 'mars', renk: '#b5613a', hava: [0.95, 0.62, 0.42, 0.3], kal: 0.005, keskin: '6k' },
  { id: 'Jupiter', ad: 'Jüpiter', r: boy(69911), doku: 'jupiter', renk: '#c9a785', gaz: 1, keskin: '4k' },
  { id: 'Saturn', ad: 'Satürn', r: boy(58232), renk: '#dcc48f' },
  { id: 'Uranus', ad: 'Uranüs', r: boy(25362), doku: 'uranus', renk: '#a9dfe8', gaz: 1 },
  { id: 'Neptune', ad: 'Neptün', r: boy(24622), doku: 'neptun', renk: '#4f78dc', gaz: 1 },
  { id: 'Pluto', ad: 'Plüton', r: boy(1188), doku: 'pluto', renk: '#b99878' },
];
// Jüpiter'in dördünün yeri hesaplanır; ötekiler ana gezegenin ekvator düzleminde, gerçek dolanma süreleriyle (evreleri yaklaşık)
export const UYDU = [
  { k: 'io', ad: 'İo', km: 1822, renk: '#c9b35a', ana: 'Jupiter' }, { k: 'europa', ad: 'Europa', km: 1561, renk: '#dcd3c2', ana: 'Jupiter' }, { k: 'ganymede', ad: 'Ganymede', km: 2634, renk: '#9c8d7c', ana: 'Jupiter' }, { k: 'callisto', ad: 'Kallisto', km: 2410, renk: '#6f6459', ana: 'Jupiter' },
  { k: 'enceladus', ad: 'Enceladus', km: 252, renk: '#e6eef2', ana: 'Saturn', gun: 1.370218, uz: 2.75, faz: 0.55 }, { k: 'titan', ad: 'Titan', km: 2575, renk: '#d69a46', ana: 'Saturn', gun: 15.945421, uz: 4.1, faz: 0.45, hava: [1, 0.72, 0.36, 0.75], kal: 0.02 },
  { k: 'triton', ad: 'Triton', km: 1353, renk: '#c9b8b0', ana: 'Neptune', gun: -5.876854, uz: 3.1, faz: 0.2 }, { k: 'charon', ad: 'Charon', km: 606, renk: '#9a948e', ana: 'Pluto', gun: 6.387221, uz: 4.2, faz: 0.6 },
];
/** Uzay araçları: 3B model yanına gidince yüklenir. yer(t): uzaydaki yeri; boy: ekrandaki uzunluğu */
export const ARACLAR = [{ k: 'webb', ad: 'Webb Teleskobu', boy: 5, r: 2.4 }, { k: 'voyager', ad: 'Voyager 1', boy: 6, r: 2.4 }];

const VS = `varying vec2 vUv; varying vec3 vO,vG; void main(){ vUv=uv; vO=position; vG=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FS = `uniform sampler2D uDoku,uGece,uBulut,uEgim,uBugun; uniform float uBg; uniform vec3 uL,uRenk; uniform vec4 uHava; uniform float uVar,uDunya,uEg,uGaz,uKay;
varying vec2 vUv; varying vec3 vO,vG;
void main(){
  vec3 n=normalize(vO), g=normalize(vG-vO), ham=n;
  vec3 c=mix(uRenk,texture2D(uDoku,vUv,-.3).rgb,uVar);
  float v=max(dot(ham,g),0.), hl=dot(ham,uL);
  if(uEg>0.&&abs(n.y)<.9995){
    // uzay araçlarının ölçtüğü eğim (araclar/kabarti_hazirla.py): üst yarı doğuya, alt yarı kuzeye. Işık alçaldıkça dağlar ve kraterler belirir
    vec3 dogu=normalize(cross(vec3(0.,1.,0.),n)), kuz=cross(n,dogu); float y=clamp(vUv.y,.001,.999)*.5;
    vec2 e=vec2(texture2D(uEgim,vec2(vUv.x,y+.5)).r,texture2D(uEgim,vec2(vUv.x,y)).r)*2.-1.0039; e*=sqrt(abs(e))*.5*uEg;
    n=normalize(n-dogu*e.x-kuz*e.y);
  }
  float nl=dot(n,uL), gun;
  if(uHava.a+uGaz<.01){
    // havasız gök cismi: ışık birden kesilir, dolunay kenarda kararmaz (Ay-Lambert yansıması)
    float m=max(nl,0.), L=clamp(1.-acos(clamp(dot(uL,g),-1.,1.))/1.9,0.,1.);
    gun=pow(min(mix(m,2.*m/(m+v+.02),L),1.3),.55)*1.1*smoothstep(-.05,.03,hl);
  } else gun=pow(clamp((nl+.03+.09*uHava.a)/(1.03+.09*uHava.a),0.,1.),.5)*1.1;
  if(uDunya>.5&&uVar>.5){
    float deniz=smoothstep(.0,.12,c.b-c.r)*(1.-smoothstep(.25,.5,c.g));
    c=c*vec3(.98,.95,.9)+deniz*pow(max(dot(reflect(-uL,ham),g),0.),60.)*vec3(.95,.8,.55)*.42;
    float b=texture2D(uBulut,vUv+vec2(uKay,0.)).r, bg=texture2D(uBulut,vUv+vec2(uKay,0.)+vec2(.0012,.0008)).r;
    c*=1.-bg*.35; c=mix(c,vec3(1.),b*.88);
    // uBg: NASA'nın dünkü uydu görüntüsü, bulutlarıyla; kutup gecesi gibi çekilemeyen (siyah) yerlerde eski harita kalır
    if(uBg>0.){ vec3 y=texture2D(uBugun,vUv,-.3).rgb; c=mix(c,y*1.04+vec3(.012,.016,.03),smoothstep(.02,.09,max(y.r,max(y.g,y.b)))*uBg); }
    vec3 is=texture2D(uGece,vUv).rgb; is=is*is*vec3(1.7,1.35,.9)*(1.-b*.7);
    // gündüz-gece sınırında güneş alçalır, ışık kızarır
    c=c*(gun*1.2*mix(vec3(1.,.60,.36),vec3(1.),smoothstep(-.03,.18,nl))+.010)+is*(1.-smoothstep(-.12,.06,nl));
  } else c*=gun+.012;
  c*=mix(1.,mix(.42,1.,pow(v,.5)),uGaz);
  c=mix(c,uHava.rgb*smoothstep(-.12,.45,hl),uHava.a*(.05+.95*pow(1.-v,3.5)));
  gl_FragColor=vec4(c+${KUM},1.);
}`;
/** Hava katmanı: bakış çizgisinin yüzeye en çok yaklaştığı yükseklikte ne kadar hava varsa o kadar parlar; Güneş batan yerde kızıl. uKal: yarıçapa göre incelme boyu (görülsün diye gerçeğin birkaç katı). */
const HALE = `uniform vec3 uL; uniform vec4 uHava; uniform float uKal; varying vec3 vO,vG; void main(){ vec3 d=normalize(vO-vG), t=vG-d*dot(vG,d); float b=length(t)*(1.+uKal*6.), y=max(b-1.,0.)/uKal, s=dot(normalize(t),uL);
  vec3 r=mix(vec3(1.,.42,.16),uHava.rgb,smoothstep(-.1,.2,s)); r=mix(r,vec3(1.),.45*exp(-y*1.6)*smoothstep(0.,.4,s)); gl_FragColor=vec4(r,exp(-y)*smoothstep(-.3,.15,s)*uHava.a*(1.-smoothstep(4.5,6.,y))+${KUM}); }`;

/** cisim eksenleri -> EQJ: x = 0. boylam, y = kuzey kutbu, z = -(90° doğu). three.js küresinin doku düzeniyle aynı. */
export function eksenler(id, t) {
  const e = A.RotationAxis(id, t), ra = e.ra * 15 * D, w = (e.spin % 360) * D;
  const N = new THREE.Vector3(e.north.x, e.north.y, e.north.z).normalize();
  const Q = new THREE.Vector3(-Math.sin(ra), Math.cos(ra), 0), NQ = N.clone().cross(Q);
  const X = Q.multiplyScalar(Math.cos(w)).addScaledVector(NQ, Math.sin(w));
  return new THREE.Matrix4().makeBasis(X, N, X.clone().cross(N));
}

export class Uzay {
  constructor(renderer) {
    this.renderer = renderer;
    this.kok = new THREE.Group(); this.kok.visible = false;
    this.P = new THREE.Vector3(); this.A = new THREE.Vector3(); this.yaw = 0; this.hiz = new THREE.Vector3();
    this.oto = null; this.sonHesap = 0; this.cizgi = true; this.yuklendi = false; this.yukleniyor = this.nesil = 0; this.cisim = new Map();
    // EQJ -> uzay: tutulum düzlemi yatay, y kuzey tutulum kutbu
    const r = A.Rotation_EQJ_ECL(), k = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => A.RotateVector(r, new A.Vector(...v, A.MakeTime(new Date()))));
    this.E = new THREE.Matrix4().set(k[0].x, k[1].x, k[2].x, 0, k[0].z, k[1].z, k[2].z, 0, -k[0].y, -k[1].y, -k[2].y, 0, 0, 0, 0, 1);
    this.yildizM = new THREE.Matrix4();
    this.kur();
  }

  kur() {
    const kg = new THREE.SphereGeometry(1, 160, 96), bos = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); bos.needsUpdate = true; this.bos = bos;
    for (const c of CISIM) {
      const o = { ...c, yer: new THREE.Vector3(), don: new THREE.Quaternion(), grup: new THREE.Group() };
      if (c.id === 'Saturn') {
        o.sat = new Saturn(); o.u = o.sat.u; o.sat.visible = true; o.sat.scale.setScalar(c.r); o.sat.kure.renderOrder = 12; o.sat.halka.renderOrder = 13; o.grup.add(o.sat);
      } else if (c.id === 'Sun') {
        o.u = { uDoku: { value: bos }, uVar: { value: 0 }, uZ: { value: 0 } };
        const m = new THREE.Mesh(kg, new THREE.ShaderMaterial({ transparent: true, uniforms: o.u, vertexShader: VS,
          fragmentShader: `uniform sampler2D uDoku; uniform float uVar,uZ; varying vec2 vUv; varying vec3 vO,vG;
            void main(){ vec3 n=normalize(vO); float v=max(dot(n,normalize(vG-vO)),0.);
              // SDO'nun gerçek görüntüsü (304 Å); parlak bölgeler hafifçe kıpırdar, kenarda sıcak gaz parlar
              vec3 t=mix(vec3(.95,.42,.06),texture2D(uDoku,vUv,-.3).rgb,uVar); float p=dot(t,vec3(.2,.6,.2));
              vec3 c=t*vec3(1.08,1.22,1.3)+vec3(.10,.035,.0); c*=1.+smoothstep(.45,.9,p)*.10*sin(uZ*1.3+vO.x*9.+vO.y*13.); c+=vec3(.9,.42,.10)*pow(1.-v,3.)*.75; gl_FragColor=vec4(c,1.); }` }));
        m.scale.setScalar(c.r); m.renderOrder = 12; o.grup.add(m); o.kure = m;
        o.isilti = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: 'varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
          fragmentShader: 'varying vec2 vU; void main(){ float r=length(vU), k=atan(vU.y,vU.x); float is=.5+.5*sin(k*9.+sin(k*4.)*2.)*sin(k*5.+1.); float a=(exp(-r*r*7.)*.75+exp(-r*3.2)*(.18+.16*is))*(1.-smoothstep(.7,1.,r)); gl_FragColor=vec4(mix(vec3(1.,.62,.28),vec3(1.,.9,.7),exp(-r*4.)),a); }' }));
        o.isilti.scale.setScalar(c.r * 7); o.isilti.renderOrder = 11; o.grup.add(o.isilti);
      } else {
        o.u = { uDoku: { value: bos }, uGece: { value: bos }, uBulut: { value: bos }, uL: { value: new THREE.Vector3() }, uRenk: { value: new THREE.Color(c.renk).convertLinearToSRGB() },
          uHava: { value: new THREE.Vector4(...(c.hava ?? [0, 0, 0, 0])) }, uVar: { value: 0 }, uDunya: { value: +(c.id === 'Earth') }, uEgim: { value: bos }, uEg: { value: 0 }, uBugun: { value: bos }, uBg: { value: 0 }, uGaz: { value: c.gaz ?? 0 },
          uKay: { value: 0 }, uKal: { value: c.kal ?? 0.01 } };
        const m = new THREE.Mesh(kg, new THREE.ShaderMaterial({ transparent: true, uniforms: o.u, vertexShader: VS, fragmentShader: FS }));
        m.scale.setScalar(c.r); m.renderOrder = 12; o.grup.add(m); o.kure = m;
        if (c.hava) {
          const h = new THREE.Mesh(kg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: o.u, vertexShader: VS, fragmentShader: HALE }));
          h.scale.setScalar(c.r * (1 + 6 * c.kal)); h.renderOrder = 13; o.grup.add(h); o.hale = h;
        }
      }
      o.etiket = this.adYaz(c.ad); this.kok.add(o.grup, o.etiket); this.cisim.set(c.id, o);
    }
    const uKure = new THREE.SphereGeometry(1, 96, 64);
    this.uydular = UYDU.map((q) => {
      const u = { uDoku: { value: bos }, uGece: { value: bos }, uBulut: { value: bos }, uL: { value: new THREE.Vector3() }, uRenk: { value: new THREE.Color(q.renk).convertLinearToSRGB() }, uHava: { value: new THREE.Vector4(...(q.hava ?? [0, 0, 0, 0])) }, uVar: { value: 0 }, uDunya: { value: 0 }, uEgim: { value: bos }, uEg: { value: 0 }, uBugun: { value: bos }, uBg: { value: 0 }, uGaz: { value: q.hava ? 0.6 : 0 }, uKay: { value: 0 }, uKal: { value: q.kal ?? 0.01 } };
      const m = new THREE.Mesh(uKure, new THREE.ShaderMaterial({ transparent: true, uniforms: u, vertexShader: VS, fragmentShader: FS })), r = boy(q.km); m.renderOrder = 12; m.scale.setScalar(r); const e = this.adYaz(q.ad, '#cfdcff'); this.kok.add(m, e);
      const o = { ...q, r, m, u, etiket: e, yer: m.position }; if (q.hava) { const h = new THREE.Mesh(uKure, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: u, vertexShader: VS, fragmentShader: HALE })); h.scale.setScalar(1 + 6 * q.kal); h.renderOrder = 13; m.add(h); } return o;
    });
    // uzay araçları: Güneş ışığı yalnız onlar için
    this.isik = new THREE.Group(); this.gun = new THREE.DirectionalLight('#fff4e2', 3.2); this.ortam = new THREE.AmbientLight('#aebfe4', 0.5); this.isik.add(this.gun, this.gun.target, this.ortam); this.isik.visible = false; this.kok.add(this.isik);
    this.araclar = ARACLAR.map((q) => { const m = new THREE.Group(), e = this.adYaz(q.ad, '#bfe3ff'); this.kok.add(m, e); const o = { ...q, arac: true, m, etiket: e, yer: m.position }; this.uydular.push(o); return o; });
    // asteroit kuşağı: gerçekte çok seyrektir, burada görülsün diye toplandı
    const n = 420, ig = new THREE.IcosahedronGeometry(1, 1), q = ig.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const s = 1 + 0.28 * Math.sin(v.x * 5 + v.y * 3) * Math.cos(v.z * 4 + v.x); q.setXYZ(i, v.x * s, v.y * s * 0.8, v.z * s); }
    ig.computeVertexNormals();
    const k = new THREE.InstancedMesh(ig, new THREE.ShaderMaterial({ transparent: true,
      vertexShader: 'varying float vI; varying vec3 vP; void main(){ vec4 p=instanceMatrix*vec4(position,1.); vec3 n=normalize(mat3(instanceMatrix)*normal); vI=max(dot(n,normalize(-p.xyz)),0.); vP=position; gl_Position=projectionMatrix*modelViewMatrix*p; }',
      fragmentShader: 'varying float vI; varying vec3 vP; void main(){ float g=.8+.2*sin(vP.x*23.)*sin(vP.y*29.)*sin(vP.z*19.); gl_FragColor=vec4(vec3(.62,.57,.51)*g*(vI*1.05+.03),1.); }' }), n);
    const mt = new THREE.Matrix4(), e = new THREE.Euler(), qq = new THREE.Quaternion(); let t = 9; const rs = () => (t = (t * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) {
      const a = rs() * 6.2832, R = YOR(2.2 + rs() * 1.1); v.set(Math.cos(a) * R, (rs() - 0.5) * 34, Math.sin(a) * R);
      k.setMatrixAt(i, mt.compose(v.clone(), qq.setFromEuler(e.set(rs() * 6, rs() * 6, rs() * 6)), new THREE.Vector3().setScalar(0.25 + 1.5 * rs() ** 3)));
    }
    k.renderOrder = 12; k.frustumCulled = false; this.kok.add(k);
    this.yorungeler = new THREE.Group(); this.kok.add(this.yorungeler);
  }
  adYaz(ad, renk = '#ffe7b8') {
    const y = yazi(ad, { renk, kalin: 600 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: y.doku, transparent: true, depthWrite: false }));
    m.renderOrder = 14; m.userData.oran = y.oran; return m;
  }

  async yukle() {
    if (this.yuklendi) return; this.yuklendi = true;
    await Promise.all(CISIM.filter((c) => c.doku && !this.cisim.get(c.id).kucuk).map(async (c) => {
      const o = this.cisim.get(c.id);
      if (c.id === 'Earth') [o.u.uGece.value, o.u.uBulut.value] = await Promise.all([this.doku('dunya-gece'), this.doku('dunya-bulut')]);
      o.kucuk = await this.doku(c.doku); o.u.uDoku.value = o.kucuk; o.u.uVar.value = 1;
    }).map((p) => p.catch((e) => { this.yuklendi = false; console.warn('gezegen görüntüsü gelmedi', e.message); })));
  }
  async doku(ad) {
    const c = await fetch(`gezegen/${ad}.webp`); if (!c.ok) throw new Error(ad + ' ' + c.status);
    const t = new THREE.Texture(await createImageBitmap(await c.blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none' }));
    t.flipY = false; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; if (ad.startsWith('dunya-bulut') || ad.endsWith('-egim')) t.format = THREE.RedFormat;   // tek renk: belleğin dörtte biri
    t.needsUpdate = true; return t;
  }
  /** Yakına gelince 4-6 bin piksellik görüntüler yüklenir, uzaklaşınca bellek boşaltılır. */
  keskinlik(o, d) {
    if (o.sat) { if (d < o.r * 14 && !o.keskinDurum) { const n = this.nesil; o.keskinDurum = 'geliyor'; this.yukleniyor++; buyukDoku(this.renderer, 'gezegen/saturn-8k', 4, 4096).then((t) => { if (n !== this.nesil) { t?.dispose(); o.keskinDurum = ''; return; } o.keskinDurum = 'var'; if (t) { o.kucukS = o.u.uDoku.value; o.buyukS = o.u.uDoku.value = t; o.u.uG.value = 1; } }, (e) => { o.keskinDurum = 'yok'; setTimeout(() => { if (o.keskinDurum === 'yok') o.keskinDurum = ''; }, 30000); console.warn('satürn', e.message); }).finally(() => { this.yukleniyor--; }); } return; }
    if ((!o.keskin && !SEKIZ.has(o.doku)) || !o.kucuk) return;
    if (d < o.r * 14 && !o.keskinDurum) {
      const no = (o.keskinNo = (o.keskinNo ?? 0) + 1); o.keskinDurum = 'geliyor'; o.buyuk = [];
      const koy = (ad, u) => (SEKIZ.has(ad) ? buyukDoku(this.renderer, `gezegen/${ad}-8k`, 4, DORT.has(ad) ? 4096 : 8192).catch((e) => { console.warn('8K', e.message); return null; }) : Promise.resolve(null)).then((t) => t ?? (u === o.u.uDoku && !o.keskin ? Promise.reject(new Error(ad)) : this.doku(`${ad}-${u === o.u.uDoku ? o.keskin : '4k'}`))).then((t) => {
        if (no !== o.keskinNo) { t.dispose(); t.image.close?.(); return; }
        this.renderer.initTexture(t); o.buyuk.push([u, u.value, t]); u.value = t;
      });
      // sırayla: hepsi birden yüklenirse kare takılır
      (async () => { this.yukleniyor++; await koy(o.doku, o.u.uDoku); await this.egimKoy(o, o.doku, () => no === o.keskinNo); if (o.id === 'Earth') { await koy('dunya-bulut', o.u.uBulut); await koy('dunya-gece', o.u.uGece); } })()
        .then(() => { if (no === o.keskinNo) o.keskinDurum = 'var'; }, () => { if (no === o.keskinNo) o.keskinDurum = 'yok'; }).finally(() => { this.yukleniyor--; });
    } else if (d > o.r * 30 && o.keskinDurum) this.bulanik(o);
  }
  bulanik(o) {
    o.keskinNo++; o.keskinDurum = ''; for (const [u, eski, t] of o.buyuk ?? []) { u.value = eski; t.dispose(); t.image.close?.(); } o.buyuk = []; this.egimSil(o);
  }
  async egimKoy(o, ad, gecerli) {
    if (!EGIM.has(ad)) return; const t = await this.doku(ad + '-egim'); if (!gecerli()) { t.dispose(); t.image.close?.(); return; }
    this.renderer.initTexture(t); o.egim = t; o.u.uEgim.value = t; o.u.uEg.value = 0.01;   // guncelle() yavaşça açar
  }
  /** Dünya'nın dünkü gerçek görüntüsü (NASA GIBS, VIIRS uydusu): dört şerit 8192 x 1024. Gün UTC; son geçişler işlensin diye 32 saat geriden. */
  async dunku() {
    const o = this.cisim.get('Earth'), gun = new Date(Date.now() - 32 * 3600e3).toISOString().slice(0, 10), n = this.nesil; if (o.bugun && (o.bgHedef || o.bugunGun === gun)) { o.bgHedef = o.bgHedef ? 0 : 1; return o.bugunGun; }   // açılırken gün değişmişse yenisi iner
    if (o.bgYol) return gun; o.bgYol = true; this.yukleniyor++;
    try {
      const t = await buyukDoku(this.renderer, (i) => `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=VIIRS_NOAA20_CorrectedReflectance_TrueColor&STYLES=&CRS=EPSG:4326&BBOX=${45 - 45 * i},-180,${90 - 45 * i},180&WIDTH=8192&HEIGHT=1024&FORMAT=image/jpeg&TIME=${gun}`);
      if (!t) throw new Error('bu aygıt büyük görüntüyü açamıyor'); if (n !== this.nesil) { t.dispose(); throw new Error('ekran kartı sıfırlandı'); } o.bugun?.dispose(); o.bugun = t; o.bugunGun = gun; o.u.uBugun.value = t; o.bgHedef = 1; return gun;
    } finally { o.bgYol = false; this.yukleniyor--; }
  }
  egimSil(o) { if (!o.egim) return; o.u.uEg.value = 0; o.u.uEgim.value = this.bos; o.egim.dispose(); o.egim.image.close?.(); o.egim = null; }
  /** Uydunun yüzey haritası ve aracın modeli yaklaşınca gelir, uzaklaşınca bırakılır. */
  ayrinti(o, d) {
    if (o.arac) {
      if (d < 90 && !o.durum && !(o.bekle > performance.now())) { o.durum = 1; new GLTFLoader().loadAsync(`model/${o.k}.glb`).then((g) => { const s = g.scene, k = new THREE.Box3().setFromObject(s), b = k.getSize(new THREE.Vector3()), c = k.getCenter(new THREE.Vector3()), w = o.boy / Math.max(b.x, b.y, b.z); s.position.sub(o.k === 'voyager' ? c.set(0, 0, 0) : c); o.ic = new THREE.Group(); o.ic.add(s); o.ic.scale.setScalar(w); o.ic.traverse((q) => { if (q.isMesh) { q.renderOrder = 12; q.material.metalness = Math.min(0.2, q.material.metalness ?? 0); q.material.roughness = 0.55; q.material.transparent = true; q.material.depthWrite = true; } }); o.m.add(o.ic); o.durum = 2; }, () => { o.durum = 0; o.bekle = performance.now() + 8000; }); }
      if (o.ic) { if (d < 500) { /* model bir kez geldi mi uzaktan da görünür: ışıksız kalırsa kapkara */ this.isik.visible = true; this.ortam.intensity = o.k === 'webb' ? 2.2 : 0.7; this.gun.position.copy(o.yer).setLength(Math.max(1, o.yer.length() - 100)); this.gun.target.position.copy(o.yer); } } return;
    }
    if (d < o.r * 40 && !o.durum) { o.durum = 1; this.doku(o.k).then((t) => { o.t = t; this.renderer.initTexture(t); o.u.uDoku.value = t; o.u.uVar.value = 1; o.durum = 2; }, () => { o.durum = 3; setTimeout(() => { o.durum = 0; }, 8000); }); }
    else if (d > o.r * 110 && o.durum === 2) this.uyduBirak(o);
    else if (d < o.r * 12 && o.durum === 2 && !o.t8 && SEKIZ.has(o.k)) { const no = (o.no8 = (o.no8 ?? 0) + 1); o.t8 = 'geliyor'; this.yukleniyor++; buyukDoku(this.renderer, `gezegen/${o.k}-8k`).then((t) => { if (no !== o.no8) { t?.dispose(); return; } if (t) o.u.uDoku.value = o.t8 = t; return this.egimKoy(o, o.k, () => no === o.no8).catch((e) => console.warn('eğim', e.message)); }).catch((e) => { console.warn('8K', e.message); setTimeout(() => { if (no === o.no8) o.t8 = null; }, 20000); }).finally(() => { this.yukleniyor--; }); }
  }
  uyduBirak(o) { this.egimSil(o); o.no8 = (o.no8 ?? 0) + 1; o.t8?.dispose?.(); o.t8 = null; o.u.uVar.value = 0; o.u.uDoku.value = this.bos; o.t.dispose(); o.t.image.close?.(); o.durum = 0; }
  /** uzaydan çıkınca büyük görüntülerin belleği Dünya karolarına kalsın */
  hafifle() { for (const o of this.cisim.values()) if (o.keskinDurum && !o.sat) this.bulanik(o); for (const o of this.uydular) if (o.durum === 2 && !o.arac) this.uyduBirak(o); }

  /** Ekran kartının belleği sıfırlandı (iPad'de uygulama uzun süre arkada kalınca olur). Bellekte kopyası olmayan büyük görüntüler bırakılır, yaklaşınca yeniden iner. */
  tazele() {
    this.nesil++; this.hafifle();
    for (const o of this.cisim.values()) if (o.sat && o.buyukS) { o.buyukS.dispose(); o.buyukS = null; o.u.uDoku.value = o.kucukS ?? null; o.u.uG.value = +!!o.kucukS; o.keskinDurum = ''; }
    const e = this.cisim.get('Earth'); if (e?.bugun) { e.u.uBugun.value = this.bos; e.u.uBg.value = e.bgHedef = 0; e.bugun.dispose(); e.bugun = null; }
  }

  hesapla(tarih) {
    const t = A.MakeTime(tarih), v = new THREE.Vector3(); this.t = t;
    for (const o of this.cisim.values()) {
      if (o.id === 'Moon') continue;
      if (o.id !== 'Sun') { const h = A.HelioVector(o.id, t); v.set(h.x, h.y, h.z); const u = v.length(); o.au = u; o.yer.copy(v).normalize().applyMatrix4(this.E).multiplyScalar(YOR(u)); }
      o.don.setFromRotationMatrix(eksenler(o.id, t).premultiply(this.E));
    }
    const ay = this.cisim.get('Moon'), du = this.cisim.get('Earth'), g = A.GeoMoon(t);
    ay.yer.set(g.x, g.y, g.z).normalize().applyMatrix4(this.E).multiplyScalar(38).add(du.yer);
    ay.don.setFromRotationMatrix(eksenler('Moon', t).premultiply(this.E));
    const J = A.JupiterMoons(t), gunSay = t.ut;
    for (const u of this.uydular) {
      if (u.arac) continue; const ana = this.cisim.get(u.ana);
      if (u.ana === 'Jupiter') { const m = J[u.k]; v.set(m.x, m.y, m.z); const rj = (v.length() * 149597870.7) / 71492; v.normalize().applyMatrix4(this.E).multiplyScalar(ana.r * (1.2 + 0.36 * Math.sqrt(rj))); }
      else { const e = A.RotationAxis(u.ana, t), N = _a.set(e.north.x, e.north.y, e.north.z).normalize(), Q = _b.set(-Math.sin(e.ra * 15 * D), Math.cos(e.ra * 15 * D), 0), NQ = _d.copy(N).cross(Q), w = 2 * Math.PI * (u.faz + gunSay / u.gun); v.copy(Q).multiplyScalar(Math.cos(w)).addScaledVector(NQ, Math.sin(w)).applyMatrix4(this.E).multiplyScalar(ana.r * u.uz); }
      u.m.position.copy(v).add(ana.yer);
      // hep aynı yüzü ana gezegene bakar (0. boylam)
      const x = v.clone().negate().normalize(), n = _a.set(0, 1, 0); if (Math.abs(x.y) > 0.9) n.set(1, 0, 0); const z = x.clone().cross(n).normalize(); u.m.quaternion.setFromRotationMatrix(_m.makeBasis(x, z.clone().cross(x), z));
      u.u.uL.value.copy(u.m.position).negate().normalize().applyQuaternion(u.m.quaternion.clone().invert());
    }
    // Webb: Dünya'nın Güneş'ten uzak yanında (L2), Voyager 1: Yılancı yönünde, Plüton'un çok ötesinde
    const [webb, voy] = this.araclar; webb.m.position.copy(du.yer).normalize().multiplyScalar(56).add(du.yer).add(_a.set(0, 9, 0)); voy.m.position.set(...[17.2 * 15 * D].flatMap((r) => [Math.cos(12.2 * D) * Math.cos(r), Math.cos(12.2 * D) * Math.sin(r), Math.sin(12.2 * D)])).applyMatrix4(this.E).multiplyScalar(1750);
    // Webb'in güneşliği hep Güneş'e döner, aynası gölgede kalır; Voyager'ın çanağı hep eve, Güneş'in yanındaki Dünya'ya bakar
    for (const o of this.araclar) { const y = _a.copy(o.yer).normalize().multiplyScalar(o.k === 'webb' ? 1 : -1), z = _b.copy(y).cross(YUKARI).normalize(); o.m.quaternion.setFromRotationMatrix(_m.makeBasis(_d.copy(y).cross(z), y, z)); }
    for (const o of this.cisim.values()) {
      o.grup.position.copy(o.yer); (o.sat ?? o.kure).quaternion.copy(o.don); o.hale?.quaternion.copy(o.don);
      if (o.u?.uL && !o.sat) o.u.uL.value.copy(o.yer).negate().normalize().applyQuaternion(o.don.clone().invert());
    }
    if (!this.yorungeler.children.length) this.yorungeKur(t);
  }
  yorungeKur(t) {
    const YIL = { Mercury: 88, Venus: 224.7, Earth: 365.26, Mars: 687, Jupiter: 4332.6, Saturn: 10759, Uranus: 30687, Neptune: 60190, Pluto: 90560 };
    const m = new THREE.LineBasicMaterial({ color: '#5f86d8', transparent: true, opacity: 0.32, depthWrite: false }), v = new THREE.Vector3();
    for (const id in YIL) {
      const p = []; for (let i = 0; i < 160; i++) { const h = A.HelioVector(id, t.AddDays((YIL[id] * i) / 160)); v.set(h.x, h.y, h.z); const u = v.length(); v.normalize().applyMatrix4(this.E).multiplyScalar(YOR(u)).toArray(p, p.length); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const l = new THREE.LineLoop(g, m); l.renderOrder = 10; this.yorungeler.add(l);
    }
  }

  // ---- oyuncunun yeri. oda = Ry(yaw)·(uzay - P) + A
  odadan(v, h = new THREE.Vector3()) { return h.copy(v).sub(this.A).applyAxisAngle(YUKARI, -this.yaw).add(this.P); }
  yon(v, h = new THREE.Vector3()) { return h.copy(v).applyAxisAngle(YUKARI, -this.yaw); }
  capala(bas) { this.P.copy(this.odadan(bas, _d)); this.A.copy(bas); }
  /** Başın uzaydaki yeri p olsun; bakılan yatay yön hedefe dönsün. */
  koy(p, bas, basYon, hedef) {
    this.P.copy(p); this.A.copy(bas); this.oto = null; this.hiz.set(0, 0, 0);
    if (hedef) { const v = hedef.clone().sub(p); if (Math.hypot(v.x, v.z) > 0.01) this.yaw = Math.atan2(basYon.x, basYon.z) - Math.atan2(v.x, v.z); }
  }
  don(bas, aci) { this.capala(bas); this.yaw += aci; }
  /** Cismin aydınlık yüzünü gören durak. Uzay araçlarında yandan: Webb'in aynası, Voyager'ın çanağı görünsün. */
  /** Satürn: halkanın Güneş gören yüzünden bakılsın diye yukarı pay (ötekilerde yok) */
  halkaPayi(o) { if (!o.sat) return null; const n = new THREE.Vector3(0, 1, 0).applyQuaternion(o.don); return n.multiplyScalar(o.yer.dot(n) < 0 ? 0.42 : -0.42); }
  durak(o) {
    const ust = this.halkaPayi(o);
    if (o.arac) { const y = _a.set(0, 1, 0).applyQuaternion(o.m.quaternion), z = _b.set(0, 0, 1).applyQuaternion(o.m.quaternion); return z.clone().addScaledVector(y, o.k === 'webb' ? 0.12 : 0.75).setY(0.14).normalize().multiplyScalar(this.durus(o)).add(o.yer); }
    const g = o.id === 'Sun' ? new THREE.Vector3(0, 0, 1) : o.yer.clone().negate().normalize(), yan = g.clone().cross(YUKARI).normalize();
    return g.addScaledVector(yan, 0.6).add(ust ?? _a.set(0, 0.18, 0)).normalize().multiplyScalar(this.durus(o)).add(o.yer);
  }
  durus(o) { return o.arac ? o.boy * 1.25 : o.r * (o.sat ? 4.2 : o.id === 'Sun' ? 2.6 : 3) + 1.5; }
  basla(bas, basYon, id = 'Earth') { const o = this.cisim.get(id) ?? this.uydular.find((u) => u.k === id) ?? this.cisim.get('Earth'); this.koy(this.durak(o), bas, basYon, o.yer); }

  /** Oraya uç. karart(fn): kısa karartmanın ortasında fn çalışır (dönüş ve karanlık yüzden aydınlığa geçiş için). */
  git(id, bas, basYon, karart) {
    const o = this.cisim.get(id) ?? this.uydular.find((u) => u.k === id); if (!o) return;
    this.capala(bas); this.hiz.set(0, 0, 0);
    const yol = o.yer.clone().sub(this.P), u = yol.length(), d = this.durus(o); yol.divideScalar(u);
    const gun = o.yer.clone().negate().normalize(), aydin = id === 'Sun' || -yol.dot(gun) > -0.1;
    const b = this.yon(basYon), fark = Math.abs(Math.atan2(b.x * yol.z - b.z * yol.x, b.x * yol.x + b.z * yol.z));
    if (u < d * 1.25) { const don = !aydin || (!!o.arac && fark > 0.35); if (don || fark > 0.35) karart(() => this.koy(don ? this.durak(o) : this.P.clone(), bas, basYon, o.yer)); return; }
    const kur = () => {
      const son = o.yer.clone().addScaledVector(yol, -d), pay = this.halkaPayi(o); if (pay) son.sub(o.yer).normalize().add(pay).setLength(d).add(o.yer);
      this.oto = { a: this.P.clone(), b: son, o, t: 0, T: THREE.MathUtils.clamp(2.6 + u / 150, 3, 8), yuk: u * 0.1, atla: this.cisim.has(id) ? !aydin : !aydin || !!o.arac || Math.abs(yol.y) > 0.35 };
    };
    if (fark > 0.35 && Math.hypot(yol.x, yol.z) > 0.2) karart(() => { this.koy(this.P.clone(), bas, basYon, o.yer); kur(); }); else kur();
  }
  enYakin(p) {
    let en = null, m = Infinity;
    for (const o of [...this.cisim.values(), ...this.uydular]) { const u = p.distanceTo(o.yer) - o.r; if (u < m) { m = u; en = o; } }
    return { o: en, u: Math.max(m, 0) };
  }

  /** istek: oda çerçevesinde birim hız isteği. Dönen değer: görüş alanındaki akış (0-1), rahatlık karartması için. */
  guncelle(dt, bas, basYon, istek, karart) {
    const p = this.odadan(bas); let akis = 0;
    const y = this.enYakin(p); this.yakin = y;
    if (istek.lengthSq() > 0.01) { if (this.oto) { this.capala(bas); this.oto = null; } }
    if (this.oto) {
      const o = this.oto; o.t = Math.min(1, o.t + dt / o.T); const k = o.t * o.t * o.t * (o.t * (o.t * 6 - 15) + 10);
      this.P.lerpVectors(o.a, o.b, k); this.P.y += Math.sin(Math.PI * k) * o.yuk; akis = Math.sin(Math.PI * o.t);
      if (o.atla && o.t > 0.72) { o.atla = false; karart(() => this.koy(this.durak(o.o), bas, basYon, o.o.yer)); }
      if (o.t >= 1) { this.oto = null; this.hiz.set(0, 0, 0); }
    } else {
      // hız en yakın yüzeye uzaklıkla orantılı: yaklaştıkça kendiliğinden yavaşlar
      const v = THREE.MathUtils.clamp(y.u * 0.75, 2.2, 75);
      const h = _a.copy(istek).multiplyScalar(v); this.hiz.lerp(h, 1 - Math.exp(-9 * dt));
      if (this.hiz.lengthSq() > 1e-4) { this.P.add(this.yon(this.hiz, _b).multiplyScalar(dt)); akis = Math.min(1, this.hiz.length() / v); }
      this.P.clampLength(0, 1900);
    }
    this.odadan(bas, p);
    for (const o of [...this.cisim.values(), ...this.uydular]) {
      const en = o.r * 1.1 + 0.5, u = p.distanceTo(o.yer);
      if (u < en) { const it = _a.copy(p).sub(o.yer); if (it.lengthSq() < 1e-6) it.set(0, 1, 0); it.setLength(en - u); this.P.add(it); p.add(it); }
    }
    // dünyayı yerleştir
    this.kok.rotation.y = this.yaw; this.kok.position.copy(this.P).applyAxisAngle(YUKARI, this.yaw).negate().add(this.A); this.kok.updateMatrixWorld(true);
    this.yildizM.makeRotationY(this.yaw).multiply(this.E);
    const su = this.cisim.get('Sun'); su.u.uZ.value += dt; su.isilti.quaternion.setFromAxisAngle(YUKARI, -this.yaw).multiply(_q.setFromRotationMatrix(_m.lookAt(bas, su.grup.getWorldPosition(_a), YUKARI)));
    const du = this.cisim.get('Earth'), bg = du.u.uBg; du.u.uKay.value -= dt * 0.00012; if (bg.value !== (du.bgHedef ?? 0)) bg.value = THREE.MathUtils.clamp(bg.value + Math.sign((du.bgHedef ?? 0) - bg.value) * dt * 0.7, 0, 1);
    const sat = this.cisim.get('Saturn').sat; sat.isik.copy(this.cisim.get('Saturn').yer).negate().normalize().applyAxisAngle(YUKARI, this.yaw); sat.guncelle(dt * 0.3);
    this.isik.visible = false;
    for (const o of [...this.cisim.values(), ...this.uydular]) {
      const u = p.distanceTo(o.yer), e = o.etiket; if (o.egim && o.u.uEg.value < 1) o.u.uEg.value = Math.min(1, o.u.uEg.value + dt * 0.8); if (o.id) this.keskinlik(o, u); else this.ayrinti(o, u);
      e.visible = u > o.r * 5.5 && (!!o.id || o.k === 'voyager' || u < 160); if (o.id === 'Moon') e.visible &&= u < 230;
      if (!e.visible) continue;
      const b = u * 0.032; e.scale.set(b * e.userData.oran, b, 1); e.position.copy(o.yer); e.position.y += o.r * (o.sat ? 1.2 : 1.1) + b * 0.9;
      e.quaternion.setFromRotationMatrix(_m.lookAt(p, e.position, YUKARI));
    }
    this.yorungeler.visible = this.cizgi;
    return akis;
  }

  /** Işının gösterdiği cisim (oda çerçevesinde ışın). */
  bul(o, d) {
    const p = this.odadan(o), y = this.yon(d); let en = null, m = Infinity;
    for (const c of [...this.cisim.values(), ...this.uydular]) {
      const v = _a.copy(c.yer).sub(p), u = v.length(); if (!c.id && c.k !== 'voyager' && u > 200) continue;
      const a = v.angleTo(y), r = Math.asin(Math.min(1, c.r / u));
      if (a > Math.max(r, 2.2 * D) + 0.4 * D) continue;
      const puan = a < r ? u * 0.01 : 1000 + a * 1000; if (puan < m) { m = puan; en = c; }
    }
    return en && { tur: en.id ? 'gezegen' : 'uydu', uzay: true, id: en.id ? 'gz:' + en.id : 'uy:' + en.k, gid: en.id ?? en.k, ad: en.ad, o: en };
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _m = new THREE.Matrix4();
