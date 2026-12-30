// Dünya yüzeyi: gerçek uydu görüntüsü, arazi, yollar, binalar ve adlar. Kürenin tamamı tek bir karo ağacıdır.
// Konum çift duyarlıkla (ECEF, metre) tutulur, çizime yalnız oyuncuya göre farklar gider. Yükseldikçe dünya küçültülür:
// 2 km'den bakınca bir maket kentin üstünde durur gibi olursun, yere inince her şey gerçek boyunda.
import * as THREE from 'three';
import { yazi } from './sahne.js';
import { gurultu, Agaclar } from './doga.js';
import { bicimBul, bicimNo } from './buyukdoku.js';
const R = 6371000, D = Math.PI / 180, G = 32, S = G + 1;
export const KAYNAK = 'Uydu: Powered by Esri (Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community); uzaktan Sentinel-2 cloudless 2020 © EOX (Copernicus) · Harita: © OpenStreetMap, OpenFreeMap, OpenMapTiles; binalar ayrıca Overture Maps, Microsoft · Arazi: Mapterhorn (© DLR, Airbus, Copernicus), Terrain Tiles';
const carp = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], ic = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const birim = (a) => { const u = Math.hypot(...a) || 1; return a.map((q) => q / u); }, topla = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const nokta = (la, lo, r = 1) => [r * Math.cos(la * D) * Math.cos(lo * D), r * Math.sin(la * D), -r * Math.cos(la * D) * Math.sin(lo * D)];
export const enBoy = (c) => { const u = birim(c); return [Math.asin(Math.max(-1, Math.min(1, u[1]))) / D, Math.atan2(-u[2], u[0]) / D]; };
const AYRINTI = 2, DURAN = 2.9;   // karo, eninin kaç katından yakındaysa bölünür (512 piksel: en kötü yerde derecede 18 piksel). Yavaşlayınca DURAN'a çıkar: 26 piksel, Quest 3 ekranının gösterebildiği kadar
const kis = THREE.MathUtils.clamp, yum = THREE.MathUtils.smoothstep;

const ortakU = {
  uGun: { value: new THREE.Vector3(0, 1, 0) }, uGercek: { value: 0 }, uOrt: { value: 1 }, uPus: { value: new THREE.Color(0.66, 0.77, 0.9) }, uSis: { value: new THREE.Vector2(1, 0.8) },
  uGece: { value: null }, uCatiY: { value: null }, uUst: { value: new THREE.Vector3(0, 1, 0) }, uCukur: { value: 0 }, uYogun: { value: 1 }, uHale: { value: 0.02 }, uIsikV: { value: 1 }, uDoku: { value: null }, uZaman: { value: 0 }, uSuAc: { value: 1 },
};
// gün ışığı: yüzey noktasının yer dikmesi (vD, ECEF) ile Güneş yönü (uGun, ECEF)
const ISIK = `uniform vec3 uGun,uPus; uniform float uGercek,uYogun,uIsikV; uniform vec2 uSis;
float gunduz(vec3 d){ return mix(1.,smoothstep(-.12,.22,dot(d,uGun)),uGercek); }
vec3 ton(vec3 c){ c=pow(c,vec3(.9))*1.1; c=max(mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.14),0.); return c-max(c-.6,0.)*.5; }   // parlak beton ve kum bembeyaz patlamasın
vec3 pusla(vec3 c,float u,float g){ float t=(1.-exp(-u*uSis.x))*uSis.y; return mix(c,uPus*(.04+.96*g),t); }`;
const KARO_VS = `uniform vec3 uMerkez,uYer; attribute vec4 egim; varying vec2 vUv; varying vec3 vD,vG; varying vec4 vE; varying float vU; void main(){ vUv=uv; vE=egim; vG=position+uYer; vD=(position+uMerkez)/${R.toFixed(1)}; vec4 p=modelViewMatrix*vec4(position,1.); vU=length(p.xyz); gl_Position=projectionMatrix*p; }`;
const KARO_FS = `${ISIK} uniform sampler2D uMap,uGece,uDoku; uniform vec2 uDetay; uniform float uOlcek,uZaman,uSuAc; uniform vec3 uSu; varying vec2 vUv; varying vec3 vD,vG; varying vec4 vE; varying float vU;
float rs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float gr(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(rs(i),rs(i+vec2(1.,0.)),f.x),mix(rs(i+vec2(0.,1.)),rs(i+vec2(1.,1.)),f.x),f.y); }
// 5 örnekli Catmull-Rom (Jimenez): büyütülen uydu pikseli yayvan leke değil, keskin kenar verir
vec3 kubik(vec2 uv){ vec2 s=uv*512., p=floor(s-.5)+.5, f=s-p, w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, o=(p+w2/w)/512., a=(p-1.)/512., c=(p+2.)/512.;
  float k0=w.x*w0.y,k1=w0.x*w.y,k2=w.x*w.y,k3=w3.x*w.y,k4=w.x*w3.y; return clamp((textureLod(uMap,vec2(o.x,a.y),0.).rgb*k0+textureLod(uMap,vec2(a.x,o.y),0.).rgb*k1+textureLod(uMap,o,0.).rgb*k2+textureLod(uMap,vec2(c.x,o.y),0.).rgb*k3+textureLod(uMap,vec2(o.x,c.y),0.).rgb*k4)/(k0+k1+k2+k3+k4),0.,1.); }
void main(){ vec2 px=dFdx(vUv)*512., py=dFdy(vUv)*512.; float bu=max(dot(px,px),dot(py,py)); vec3 m=texture2D(uMap,vUv,-.3).rgb; if(bu<1.) m=mix(kubik(vUv),m,smoothstep(.36,1.,bu)); vec3 c=ton(m);
  // yere yakınken uydu pikselinin bulanıklığını kıran ince doku; uDetay.y: görüntünün pikseli iriyse uzağa kadar sürer. Yeşil yerde yaprak yaprak, öbür yerde kum gibi
  float yk=vU*uOlcek/uDetay.y; if(uDetay.x>0.&&yk<90.){ vec2 q=mod(vUv*uDetay.x,512.); float y=1.-smoothstep(12.,90.,yk), ye=smoothstep(.02,.10,(2.*m.g-m.r-m.b)/(m.r+m.g+m.b+.01)); c*=1.+(mix(gr(q)*.5+gr(q*4.3)*.3+gr(q*15.)*.2,gr(q*.9+7.)*.3+gr(q*2.7)*.45+gr(q*9.)*.25,ye)-.5)*mix(.24,.42,ye)*y; }
  vec3 d=normalize(vD); float g=gunduz(d);
  // yamaçlar Güneş'e göre aydınlanır (uydu görüntüsünün kendi gölgesi var: gündüz kipinde hafif)
  c*=clamp(1.+(dot(normalize(vE.xyz),uGun)-dot(d,uGun))*mix(.45,1.5,uGercek),.3,1.6);
  // deniz ve göl: dalga, gökyüzü yansıması, güneş parıltısı
  float su=vE.w*uSuAc; if(su>.02){ su*=smoothstep(.0,.06,m.b-m.r); if(su>.01){
    vec3 V=normalize(vG), E=normalize(cross(vec3(0.,1.,0.),d)), N=cross(d,E); vec2 q=vUv*uSu.z+uSu.xy; float uz=vU*uOlcek;
    vec2 w=(texture2D(uDoku,q*11.+uZaman*vec2(.011,.007)).ba-.5)*.5+(texture2D(uDoku,q*43.-uZaman*vec2(.043,-.028)).ba-.5)*.4*(1.-smoothstep(100.,900.,uz))+(texture2D(uDoku,q*2.7+uZaman*vec2(-.0016,.0021)).ba-.5)*.35;
    vec3 n=normalize(d+(E*w.x+N*w.y)*.55), Y=reflect(V,n); float fr=.02+.8*pow(1.-max(dot(-V,n),0.),5.), gk=max(dot(Y,uGun),0.), kes=mix(420.,60.,smoothstep(300.,9000.,uz));
    vec3 gok=mix(uPus,vec3(.24,.44,.78),clamp(dot(Y,d)*1.6,0.,1.)); c=mix(c,gok,fr*su); c+=vec3(1.,.93,.78)*(pow(gk,kes)*1.3+pow(gk,24.)*.10)*su*smoothstep(-.03,.08,dot(d,uGun)); } }
  if(uGercek>.5){ vec2 u=vec2(atan(-d.z,d.x)/6.2831853+.5,.5+asin(clamp(d.y,-1.,1.))/3.14159265); vec3 is=textureLod(uGece,u,0.).rgb; float ya=1.-smoothstep(20000.,200000.,uOlcek*vU), pa=dot(is,vec3(.4,.4,.2));
    // yakında kent ışığı yerin kendi rengini aydınlatır, uzaktan ışık lekesi olarak görünür
    c=c*(g*uIsikV+.07+(1.-g)*ya*pa*vec3(.75,.55,.34))+is*is*vec3(1.7,1.35,.9)*(1.-g)*(1.-ya); }
  gl_FragColor=vec4(pusla(c,vU,g),1.); }`;
const BINA_VS = `uniform vec3 uMerkez; attribute vec4 renk; attribute vec2 duvar; varying vec3 vC,vN,vD; varying vec2 vDu; varying float vU,vCati; void main(){ vC=renk.rgb; vCati=renk.a; vDu=duvar; vN=normal; vD=normalize(position+uMerkez); vec4 p=modelViewMatrix*vec4(position,1.); vU=length(p.xyz); gl_Position=projectionMatrix*p; }`;
const BINA_FS = `${ISIK} uniform sampler2D uCati,uCatiY,uDoku; uniform vec3 uCY; uniform float uCatiVar; varying vec3 vC,vN,vD; varying vec2 vDu; varying float vU,vCati; 
void main(){ vec3 n=normalize(vN); float g=gunduz(vD); float l=.62+.5*max(dot(n,uGun),0.)+.08*dot(n,vD); vec2 yk0=vDu*uCY.z+uCY.xy, yx=dFdx(yk0), yy=dFdy(yk0); vec3 ct=texture2D(uCati,vDu).rgb; float ck=uCatiVar; if(vCati>.5&&uCY.z>0.&&min(yk0.x,yk0.y)>.002&&max(yk0.x,yk0.y)<.998){ ct=textureGrad(uCatiY,yk0,yx,yy).rgb; ck=1.; } vec3 kk=vCati>.5&&ck>.5?ton(ct):vC; vec3 c=kk*mix(.6+.46*max(dot(n,uGun),0.)+.06*dot(n,vD),l,uGercek)*(g*.93+vec3(.07)+(1.-g)*vec3(.19,.145,.095));
  if(vCati<.5){ // duvar: her binanın kendi pencere düzeni; yk: bina yüksekliği (m), 126: penceresiz (kule, kubbe, anıt parçası)
    float t=fract(dot(floor(vC*255.+.5)/255.,vec3(127.1,311.7,74.7))*3.7), yk=vCati*255., kat=mix(2.9,3.4,fract(t*7.)), ar=mix(2.1,3.9,fract(t*13.)); vec2 q=vec2(vDu.x/ar,(vDu.y-.4)/kat), f=fract(q), w=fwidth(q); float net=1.-smoothstep(.25,.7,max(w.x,w.y)), no=floor(q.y);
    float leke=texture2D(uDoku,vec2(vDu.x*.021,vDu.y*.034)+t).g; c*=.88+.24*leke;
    if(yk<124.5&&vDu.y>.4){ float en=mix(.16,.30,fract(t*29.)), alt2=mix(.18,.36,fract(t*17.)); bool zemin=no<.5&&yk>7.&&t>.45; if(zemin){ en=.07; alt2=.10; }
      float p=smoothstep(en,en+w.x+.01,f.x)*smoothstep(1.-en,1.-en-w.x-.01,f.x)*smoothstep(alt2,alt2+w.y+.01,f.y)*smoothstep(.86,.86-w.y-.01,f.y);
      float cer=smoothstep(en-.05,en-.05+w.x+.01,f.x)*smoothstep(1.05-en,1.05-en-w.x-.01,f.x)*smoothstep(alt2-.06,alt2-.06+w.y+.01,f.y)*smoothstep(.91,.91-w.y-.01,f.y);
      float ust=yk>119.?1.:smoothstep(.6,.9,yk-vDu.y); p*=ust; cer*=ust; float r=fract(sin(dot(floor(q),vec2(41.3,289.1))+t*50.)*4373.7);
      vec3 gun=mix(vec3(.13,.18,.24),mix(vec3(.42,.55,.70),vec3(.62,.58,.50),step(.72,r)),.25+.55*f.y*fract(r*7.)); vec3 cam=mix(gun*(g+.05),vec3(1.,.78,.42)*step(.55,r)+.02,(1.-g));
      c=mix(c,c*1.16,cer*net*.8); c=mix(c,cam,p*net*.9);
      // balkon ya da kat silmesi, dükkân tentesi
      float bant=smoothstep(.02+w.y,.02,abs(f.y-.05)-.045); if(fract(t*41.)>.4) c*=1.-.28*bant*net*step(.5,no);
      if(zemin) c=mix(c,mix(vec3(.55,.16,.13),vec3(.14,.30,.42),step(.5,fract(t*61.)))*(g*.9+.1),smoothstep(.84,.88,f.y)*net*.85); }
    if(yk<119.&&yk>1.) c*=1.+.22*smoothstep(.55,.4,yk-vDu.y)-.3*smoothstep(.5,.62,yk-vDu.y)*smoothstep(1.1,.62,yk-vDu.y);   // saçak ve gölgesi
    c*=.74+.26*smoothstep(0.,6.,vDu.y); }
  gl_FragColor=vec4(pusla(c,vU,g),1.); }`;

export class Dunya {
  constructor() {
    this.kok = new THREE.Group(); this.kok.visible = false; this.kok.matrixAutoUpdate = false; this.ic = new THREE.Group(); this.kok.add(this.ic);   // ic: karanlıkta çizilmeyen bölüm
    this.hava = this.havaKur(); this.adG = new THREE.Group(); this.adG.visible = false;
    this.C = nokta(39.925, 32.837, R + 9e6); this.F = [0, 1, 0]; this.A = new THREE.Vector3(); this.zemin = 0; this.zeminY = 0; this.otur = null; this.H0 = 20; this.duz = false; this.s = 1; this.oto = null; this.hiz = [0, 0, 0];
    this.karolar = new Map(); this.kuyruk = []; this.ucus = 0; this.binalar = new Map(); this.adKaro = new Map(); this.adlar = []; this.adAcik = true; this.gercek = false; this.hataSay = 0; this.sayac = 0; this.yuklenen = []; this.ayrinti = AYRINTI; this.gorunenMB = this.gorunen = 0;
    this.gunduzYon = [0, 1, 0]; this.bulut = 0.35; this.bulutK = [0, 0]; this.bulutC = null; this.dogaAcik = true; this.agacKaro = new Map(); this.sonDoga = -9; this.sonAgac = -9; this.sonBina = -9; this.sonAd = -9; this.zaman = 0; this.yakinAd = ''; this.karoNo = 0; this.surucu = null;   // surucu(dt): rota izlenirken konumu o verir (rota.js)
    this.geo();
  }
  geo() {
    // bütün karoların paylaştığı üçgen dizisi ve doku koordinatı
    const uv = new Float32Array((S * S + 4 * S) * 2), ix = [[], [], [], []];
    // ix: dörtte birlere ayrı ayrı (0: kuzeybatı, 1: kuzeydoğu, 2: güneybatı, 3: güneydoğu)
    const Y = G / 2, dort = (i, j) => (i < Y ? 0 : 1) + (j < Y ? 0 : 2); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { uv.set([i / G, j / G], (j * S + i) * 2); if (i < G && j < G) { const a = j * S + i; ix[dort(i, j)].push(a, a + S, a + 1, a + 1, a + S, a + S + 1); } }
    let q = S * S; const kenar = [(i) => [i, 0], (i) => [i, G], (i) => [0, i], (i) => [G, i]];
    kenar.forEach((f, k) => { for (let i = 0; i < S; i++, q++) { const [a, b] = f(i); uv.set([a / G, b / G], q * 2); if (i < G) { const [c, d] = f(i + 1), u = b * S + a, v = d * S + c, x = ix[dort(Math.min(a, G - 1), Math.min(b, G - 1))]; if (k === 0 || k === 3) x.push(u, v, q, v, q + 1, q); else x.push(u, q, v, v, q, q + 1); } } });
    this.uv = new THREE.BufferAttribute(uv, 2); this.ixD = ix; this.ixM = [];
  }
  /** maske: çizilecek dörtte birler (bit) -> paylaşılan üçgen dizisi */
  dizin(m) { return (this.ixM[m] ??= new THREE.BufferAttribute(new Uint16Array(this.ixD.flatMap((a, i) => (m & (1 << i) ? a : []))), 1)); }
  havaKur() {
    const m = new THREE.Mesh(new THREE.SphereGeometry(55, 48, 40), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, uniforms: { ...ortakU, uGunOda: { value: new THREE.Vector3(0, 1, 0) }, uBulut: { value: new THREE.Vector3(0.35, 2500, 1) }, uBulutK: { value: new THREE.Vector2() }, uDogu: { value: new THREE.Vector3(1, 0, 0) }, uKuzey: { value: new THREE.Vector3(0, 0, -1) } },
      vertexShader: 'varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform vec3 uUst,uPus,uGunOda; uniform float uCukur,uYogun,uHale,uGercek,uOrt; uniform vec3 uBulut,uDogu,uKuzey; uniform vec2 uBulutK; uniform sampler2D uDoku; varying vec3 vP;
        void main(){ vec3 d=normalize(vP-cameraPosition); float e=asin(clamp(dot(d,uUst),-1.,1.))+uCukur;   // ufuktan yukarı açı
          float gs=dot(uUst,uGunOda), gun=mix(1.,smoothstep(-.16,.12,gs),uGercek), al=uGercek*smoothstep(-.22,-.02,gs)*(1.-smoothstep(.02,.3,gs));
          vec3 mavi=mix(vec3(.62,.78,.95),vec3(.12,.30,.66),smoothstep(0.,.9,e)); mavi=mix(uPus,mavi,smoothstep(0.,.18,e));
          mavi=mix(mavi,vec3(1.,.52,.25),al*exp(-max(e,0.)*5.)*smoothstep(-.3,1.,dot(d,uGunOda)));
          float hale=exp(-max(e,0.)/uHale), a=e<0.?1.:max(uYogun,hale*.9); vec3 c=mix(vec3(.30,.56,1.),mavi,uYogun);
          float gu=smoothstep(.9994,.99985,dot(d,uGunOda))+.35*exp((dot(d,uGunOda)-1.)*900.)+.10*exp((dot(d,uGunOda)-1.)*60.); c=c*gun+vec3(1.,.93,.75)*gu; a=max(a*mix(.05,1.,gun),gu);
          float ao=max(a,uOrt*gun); if(e>=0.){ c*=a/max(ao,.001); a=ao; }   // gündüz, uçak yüksekliğinde yıldız görünmez
          if(e<0.){ c=uPus*(.05+.95*gun)*mix(.35,1.,uYogun); a=1.; }
          // bulutlar: uBulut.x kapalılık (0-1), y tabanına uzaklık (m), z görünürlük; altından bakılan ince bir katman
          float ust=dot(d,uUst); if(e>0.&&uBulut.z>.01&&ust>.015){ float t=uBulut.y/ust; vec2 p=vec2(dot(d,uDogu),dot(d,uKuzey))*t/11000.+uBulutK;
            float b1=texture2D(uDoku,p).r, n=b1*.70+texture2D(uDoku,p*3.7+.31).g*.24+texture2D(uDoku,p*11.3+.7).g*.12, es=1.03-uBulut.x*.95, ort=smoothstep(es-.04,es+.24,n);
            vec2 gd=vec2(dot(uGunOda,uDogu),dot(uGunOda,uKuzey)); float n2=texture2D(uDoku,p+gd*.045).r, is=clamp(.78+(b1-n2)*1.5-ort*.22,.35,1.08);
            vec3 br=mix(vec3(.56,.62,.71),vec3(1.,.99,.97),is)*mix(1.,.84,smoothstep(.75,1.,uBulut.x)); br=mix(br*(.05+.95*gun),vec3(1.,.55,.32)*is,al*.75*smoothstep(-.2,.9,dot(d,uGunOda)));
            c=mix(c,br,ort*exp(-t/26000.)*uBulut.z*.94); }
          c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/160.;   // renk basamakları görünmesin
          gl_FragColor=vec4(c,clamp(a,0.,1.)); }` }));
    m.renderOrder = 5; m.frustumCulled = false; m.visible = false; return m;
  }
  /** kararıp varırken dünya çizilmez, yalnız yüklenir */
  set gizli(a) { this.ic.visible = !a; }
  /** WebGL bağlamı yenilendi: kapatılmış görüntüler yeniden yüklenemez, karolar baştan istenir */
  tazele() { this.catiYSil(); for (const [k, b] of this.binalar) if (b.grup) this.binaSil(k, b); for (const k of [...this.karolar.values()]) if (!k.yolda) this.at(k); }
  geceKoy(t) { ortakU.uGece.value = t; }
  /** renderer: ekran kartının okuyabildiği sıkıştırma biçimini seçmek için */
  kur(renderer) {
    if (this.isci) return; this.renderer = renderer; ortakU.uDoku.value = gurultu(); this.agaclar = new Agaclar(this.ic, ISIK, ortakU, this.olcekU); this.bicim = bicimBul(renderer);
    const soz = new Map(); let no = 0;
    const ac = () => { const w = new Worker(new URL('./isci.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { const s = soz.get(data.no); soz.delete(data.no); data.hata ? s[1](new Error(data.hata)) : s[0](data); }; w.onerror = (e) => { console.error('işçi', e.message); }; return (is, v) => new Promise((a, b) => { soz.set(++no, [a, b]); w.postMessage({ no, is, bicim: this.bicim, ...v }); }); };
    // karolar iki işçide; komşular aynı işçiye gider ki arazi verisini paylaşsınlar
    const n = (navigator.hardwareConcurrency ?? 4) > 4 ? 3 : 2, k = Array.from({ length: n }, ac); this.isci = (is, v) => k[((v.x >> 2) + (v.y >> 2) * 2) % n](is, v); this.isci2 = ac(); this.isci3 = ac(); this.isci2('isit', {}).catch(() => {});
  }
  /** işçiden gelen hazır kademeler -> doku; ekran kartına geçince bellekteki kopyası bırakılır */
  doku({ mips }) {
    const { width: w, height: h } = mips[0], ham = this.bicim === 'ham', t = ham ? new THREE.DataTexture(mips[0].data, w, h) : new THREE.CompressedTexture(mips, w, h, bicimNo(this.bicim));
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = ham; t.anisotropy = 8; t.needsUpdate = true;
    t.onUpdate = () => { if (ham) t.image.data = null; else t.mipmaps = []; t.onUpdate = null; }; t.userData.mb = mips.reduce((a, m) => a + m.data.length, 0) * (ham ? 1.33 : 1) / 1e6; return t;
  }

  // ---- yer ve yön
  get boy() { return Math.hypot(...this.C) - R; }
  get h() { return Math.max(1, this.boy - this.zeminY); }
  get U() { return birim(this.C); }
  duzelt() { const u = this.U; this.F = birim(topla(this.F, u, -ic(this.F, u))); }
  egim(h) { return this.duz ? 0 : 68 * D * yum(Math.log10(Math.max(h, 1)), 4.75, 6.6); }
  taban() {
    this.duzelt(); const u = this.U, th = this.egim(this.h), c = Math.cos(th), s = Math.sin(th);
    return { u, r: carp(this.F, u), y: topla(u.map((q) => q * c), this.F, s), f: topla(this.F.map((q) => q * c), u, -s), th };
  }
  /** oda yönü -> ECEF yönü */
  yon(v) { const b = this.B; return topla(topla(b.r.map((q) => q * v.x), b.y, v.y), b.f, -v.z); }
  capala(bas) { const d = this.yon(new THREE.Vector3().copy(bas).sub(this.A)); this.C = topla(this.C, d, 1 / this.s); this.A.copy(bas); if (this.otur !== null) this.otur = this.h; }
  don(bas, aci) { this.capala(bas); const u = this.U, c = Math.cos(aci), s = Math.sin(aci), k = carp(u, this.F); this.F = birim(topla(this.F.map((q) => q * c), k, s)); }
  /** (la, lo) üstünde h metrede, kuzeye bakarak; ileride=true ise yer tam önünde kalır */
  koy(la, lo, h, { bas, yon, ileride = false, kuzey = true, az = 0 } = {}) {
    const u = nokta(la, lo); this.oto = null; this.eksik = Infinity; this.zmaxN = false; this.hiz = [0, 0, 0]; if (bas) this.A.copy(bas);
    if (kuzey) { this.F = birim(topla([0, 1, 0], u, -u[1])); if (yon) { const a = Math.atan2(yon.x, -yon.z) - az * D, c = Math.cos(a), s = Math.sin(a); this.F = birim(topla(this.F.map((q) => q * c), carp(u, this.F), s)); } }
    const z = this.yukseklikte(la, lo) ?? 0; this.zemin = this.zeminY = z; this.C = u.map((q) => q * (R + z + h)); this.duzelt();
    this.otur = h;
    if (ileride) { const g = yon ? this.bakisTeget(yon) : this.F; this.C = birim(topla(this.C, g, -h * (ileride === true ? 1.4 : ileride))).map((q) => q * (R + z + h)); this.duzelt(); }
  }
  /** Kararıp varış: hedefin karoları hemen istenmeye başlar; hazir olunca karanlık açılır. */
  varis(la, lo, h) { this.hedefN = { la, lo, h }; this.eksik = Infinity; }
  /** Baktığın yöndeki karolar olması gerekenin en çok 4 katı kaba (iki basamak) ve arazi oturmuş */
  get hazir() { return this.eksik <= 4 && this.yerZ >= Math.min(this.zmax ?? 9, 12) && this.zmaxN; }
  bakisTeget(yon) { const a = Math.atan2(yon.x, -yon.z), u = this.U; return birim(topla(this.F.map((q) => q * Math.cos(a)), carp(this.F, u), Math.sin(a))); }
  /** Uçarak git: önce yüksel, sonra oraya in. */
  git(la, lo, h, bas, yon) {
    this.surucu = null; this.capala(bas); this.otur = null; const a = this.U, b = nokta(la, lo), w = Math.acos(kis(ic(a, b), -1, 1)), m = w * R;
    const g = this.bakisTeget(yon), ha = this.h; this.hiz = [0, 0, 0];
    // hedefin biraz gerisinde dur ki önünde kalsın; geliş yönü yol boyunca taşınır
    this.oto = { t: 0, a, b, w, ha, h, tepe: Math.max(ha, h, Math.min(m * 0.45, 3.5e6)), T: kis(4 + Math.log10(1 + m / 1000) * 1.3, 4, 10), g, geri: h * 1.4 };
  }

  yukseklikte(la, lo) {
    let en = null; const y0 = (1 - Math.asinh(Math.tan(la * D)) / Math.PI) / 2, x0 = (lo + 180) / 360;
    for (let z = 2; z < 19; z++) { const n = 2 ** z, k = this.karolar.get(`${z}/${Math.floor(x0 * n)}/${Math.floor(y0 * n)}`); if (k?.yuk) en = [k, x0 * n - k.x, y0 * n - k.y]; }
    if (!en) return null; const [k, u, v] = en; this.araziZ = k.z; const p = Math.min(G - 0.001, u * G), q = Math.min(G - 0.001, v * G), i = p | 0, j = q | 0, s = p - i, t = q - j, o = j * S + i, Y = k.yuk;
    return (Y[o] * (1 - s) + Y[o + 1] * s) * (1 - t) + (Y[o + S] * (1 - s) + Y[o + S + 1] * s) * t;
  }

  /** art arda komşu noktalar için hızlı yükseklik: son karodan başlar, varsa daha keskin çocuğuna iner */
  yukseklikSira() {
    let k = null; return (la, lo) => {
      const Y0 = (1 - Math.asinh(Math.tan(la * D)) / Math.PI) / 2, X0 = (lo + 180) / 360; let z = 2; if (k) { const n = 2 ** k.z; if (Math.floor(X0 * n) === k.x && Math.floor(Y0 * n) === k.y) z = k.z + 1; else k = null; }
      for (let bos = 0; z < 19 && bos < 3; z++) { const n = 2 ** z, q = this.karolar.get(`${z}/${Math.floor(X0 * n)}/${Math.floor(Y0 * n)}`); if (q?.yuk) { k = q; bos = 0; } else if (k) bos++; }
      if (!k) return null; const n = 2 ** k.z, p = Math.min(G - 0.001, (X0 * n - k.x) * G), q = Math.min(G - 0.001, (Y0 * n - k.y) * G), i = p | 0, j = q | 0, s = p - i, t = q - j, o = j * S + i, Y = k.yuk;
      return (Y[o] * (1 - s) + Y[o + 1] * s) * (1 - t) + (Y[o + S] * (1 - s) + Y[o + S + 1] * s) * t;
    };
  }
  /** Işının (oda) değdiği yer: önce binalar, sonra gerçek arazi. Dönen: { la, lo, u: uzaklık (m), bina } */
  isabet(o, d) {
    if (!this.B) return null; const g = [...this.binalar.values()].filter((b) => b.grup).map((b) => b.grup); let en = null;
    if (g.length) { _isin.set(o, d); const h = _isin.intersectObjects(g, true)[0]; if (h) { const v = topla(this.C, this.yon(_v.copy(h.point).sub(this.A)), 1 / this.s), [la, lo] = enBoy(v); en = { la, lo, u: h.distance / this.s, bina: true }; } }
    const y = this.yon(d), C0 = topla(this.C, this.yon(_v.copy(o).sub(this.A)), 1 / this.s), yk = this.yukseklikSira(), alt = (t) => { const p = topla(C0, y, t), [la, lo] = enBoy(p); return [Math.hypot(...p) - R - (yk(la, lo) ?? this.zemin), la, lo]; };
    let t = 0, q = alt(0), once = 0; for (let i = 0; i < 160 && t < 3e6; i++) { once = t; t += Math.max(3, Math.abs(q[0]) * 0.45, t * 0.02); q = alt(t); if (q[0] <= 0) break; if (en && t > en.u) return en; }
    if (q[0] > 0) return en; let a = once, b = t; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; if (alt(m)[0] > 0) a = m; else b = m; } const [, la, lo] = alt(b); return en && en.u <= b + 1 ? en : { la, lo, u: b, bina: false };
  }

  // ---- her kare. istek: {ileri, yan, dik} -1..1, bakis: oda yönü (uçuş yönü)
  guncelle(dt, bas, bakis, istek, hizli = 1, kafa) {
    this.zaman += dt; this.B = this.taban(); this.bakE = this.yon(kafa ?? bakis); let akis = 0;
    const var_ = Math.abs(istek.ileri) + Math.abs(istek.yan) + Math.abs(istek.dik) > 0.02;
    if (var_ && this.oto) { this.oto = null; this.otur = this.h; this.capala(bas); }
    if (var_ && this.yerZ >= Math.min(this.zmax ?? 9, 12)) this.otur = null;   // arazi netleşti: artık düz uçulur
    if (var_ && this.surucu) { this.surucu = null; this.otur = this.h; this.capala(bas); }
    if (this.oto && !this.yorunge) akis = this.otoAdim(dt);
    else if (this.surucu && !this.yorunge) this.surucu(dt);
    else if (!this.yorunge) {
      const h = this.h, v = kis(h * 0.62, 2.4, 4e6) * hizli, th = this.B.th / (68 * D), g = this.bakisTeget(bakis), yan = carp(g, this.B.u), fi = Math.asin(kis(bakis.y, -1, 1)) + this.B.th * 0;
      const dik = istek.dik * kis(h * 0.75, 1.6, 3e6) * hizli + istek.ileri * v * Math.sin(fi) * (1 - th), yat = istek.ileri * v * (Math.cos(fi) * (1 - th) + th);
      const he = topla(topla(g.map((q) => q * yat), yan, istek.yan * v), this.B.u, dik), k = 1 - Math.exp(-9 * dt); this.hiz = this.hiz.map((q, i) => q + (he[i] - q) * k);
      const b = Math.hypot(...this.hiz); if (b > 0.005) {
        // küre yüzeyi boyunca ilerle: teğet kısım yüksekliği değiştirmesin
        const u = this.B.u, d = ic(this.hiz, u), r0 = Math.hypot(...this.C) + d * dt, t = topla(this.hiz, u, -d); if (this.otur !== null) this.otur = Math.max(1.65, this.otur + d * dt); this.C = birim(topla(this.C, t, dt)).map((q) => q * r0); akis = Math.min(1, b / (v / hizli));
      }
    }
    const [la, lo] = enBoy(this.C), z = this.yukseklikte(la, lo); if (z !== null) { this.zemin = z; this.yerZ = this.araziZ; }
    const eskiH = this.h; this.zeminY += (this.zemin - this.zeminY) * (this.hedefN ? 1 : 1 - Math.exp(-(eskiH < 60 ? 9 : 2.5) * dt));
    // varılan yükseklik, arazi netleşip kullanıcı kıpırdayana kadar korunur: ilk gelen kaba arazi vadiyi dağ sanıp yukarı itmesin
    if (this.otur !== null && !this.oto && !this.yorunge) this.C = this.U.map((q) => q * (R + this.zeminY + this.otur));
    const enAz = Math.max(this.zemin, this.zeminY) + 1.65, r = Math.hypot(...this.C) - R; if (!this.yorunge && r < enAz) { this.C = this.C.map((q) => (q * (R + enAz)) / (R + r)); }
    if (r > 1.6e7) this.C = this.C.map((q) => (q * (R + 1.6e7)) / (R + r));
    this.la = la; this.lo = lo;
    this.yerlestir(bas);
    if (this.zaman - this.sonAgac > 0.12) { this.sonAgac = this.zaman; this.agac(); }
    this.yukleAdim();
    if (this.zaman - this.sonBina > 0.5) { this.sonBina = this.zaman; this.binaAdim(); this.catiYakinAdim(); }
    if (this.zaman - this.sonDoga > 0.4) { this.sonDoga = this.zaman; this.dogaAdim(); }
    if (this.zaman - this.sonAd > 0.7) { this.sonAd = this.zaman; this.adAdim(); }
    this.adYerlestir(bas);
    return akis;
  }
  otoAdim(dt) {
    const o = this.oto; o.t = Math.min(1, o.t + dt / o.T); const t = o.t, k = t * t * t * (t * (t * 6 - 15) + 10);
    // yükseklik logaritmada kayar, ortada tepe yapar
    const L = Math.log, taban = L(o.ha) + (L(o.h) - L(o.ha)) * k, kabar = Math.max(0, L(o.tepe) - Math.max(L(o.ha), L(o.h))), hh = Math.exp(taban + kabar * Math.sin(Math.PI * k) ** 0.8);
    const kw = o.w < 1e-9 ? 0 : k, si = Math.sin(o.w) || 1;
    let u = o.w < 1e-6 ? o.b : topla(o.a.map((q) => (q * Math.sin((1 - kw) * o.w)) / si), o.b, Math.sin(kw * o.w) / si); u = birim(u);
    const eski = this.U, z = this.zeminY; this.C = u.map((q) => q * (R + z + hh)); this.duzelt();
    // bakılan yönü taşı ve sonda geri çekil
    o.g = birim(topla(o.g, u, -ic(o.g, u))); const ger = o.geri * k; this.C = birim(topla(this.C, o.g, -ger)).map((q) => q * (R + z + hh)); this.duzelt();
    if (t >= 1) { this.oto = null; this.hiz = [0, 0, 0]; this.otur = o.h; } return Math.sin(Math.PI * t) * Math.min(1, 0.4 + ic(eski, u) * 0);
  }
  yerlestir(bas) {
    this.B = this.taban(); const { u, r, y, f } = this.B, h = this.h, s = (this.s = 1 / Math.max(1, h / this.H0)), e = this.kok.matrix.elements;
    for (let i = 0; i < 3; i++) { e[i * 4] = r[i] * s; e[i * 4 + 1] = y[i] * s; e[i * 4 + 2] = -f[i] * s; } this.A.toArray(e, 12); this.kok.matrixWorldNeedsUpdate = true;
    for (const k of this.karolar.values()) if (k.ag?.visible) this.fark(k.ag, k.merkez);
    for (const b of this.binalar.values()) if (b.grup) this.fark(b.grup, b.merkez);
    const A = this.agaclar; if (A?.merkez) { for (const m of [A.uzak, A.yakin]) if (m.visible) this.fark(m, A.merkez); A.u.uKay.value.copy(A.uzak.visible ? A.uzak.position : A.yakin.position); }
    if (this.kure) { this.fark(this.kure, [0, 0, 0]); this.kure.visible = h > 4e5; }
    const o = (v) => new THREE.Vector3(ic(v, r), ic(v, y), -ic(v, f)), U = ortakU, hy = Math.max(2, this.boy);
    U.uUst.value.copy(o(u)); U.uCukur.value = Math.acos(R / (R + hy)); U.uYogun.value = Math.min(1, Math.exp(-hy / 14000) * 1.15); U.uOrt.value = 1 - THREE.MathUtils.smoothstep(hy, 15000, 45000); U.uHale.value = Math.max(0.006, 90000 / (Math.sqrt(2 * R * hy + hy * hy) + 9e5) * 0.6 + 0.004);
    U.uSis.value.set(1 / (s * (42000 + h * 5)), 0.86 * Math.max(0.35, U.uYogun.value)); U.uGercek.value = +this.gercek; U.uGun.value.set(...this.gunduzYon);
    // gündüz kipinde Güneş uydu görüntüsündeki gibi güneydoğuda (güney yarıkürede kuzeydoğuda), 45° yukarıda
    const dogu = birim(carp([0, 1, 0], u)), kuzey = carp(u, dogu), g = this.gercek ? this.gunduzYon : birim(topla(topla(u, dogu, 0.55), kuzey, u[1] < 0 ? 0.62 : -0.62)); if (!this.gercek) U.uGun.value.set(...g);
    const hu = this.hava.material.uniforms; hu.uDogu.value.copy(o(dogu)); hu.uKuzey.value.copy(o(kuzey)); U.uZaman.value = this.zaman % 1000;
    // bulutlar yere göre durur: yürüdükçe altlarından geçersin, kendileri de yavaşça kayar
    if (this.bulutC && Math.hypot(...topla(this.C, this.bulutC, -1)) < 2e5) { const v = topla(this.C, this.bulutC, -1); this.bulutK[0] += ic(v, dogu) / 11000; this.bulutK[1] += ic(v, kuzey) / 11000; } this.bulutC = this.C.slice();
    hu.uBulutK.value.set((this.bulutK[0] + this.zaman * 0.0009) % 10, (this.bulutK[1] + this.zaman * 0.0004) % 10);   // 10: üç katmanın (1 - 3,7 - 11,3) ortak dönemi
    const by = Math.max(300, 2600 - (this.boy - this.zeminY)); hu.uBulut.value.set(this.bulut, by, this.dogaAcik ? 1 - yum(this.boy - this.zeminY, 1500, 2350) : 0); this.gunOda = o(g); this.hava.material.uniforms.uGunOda.value.copy(this.gunOda);
    this.hava.position.copy(bas); this.olcekU.value = 1 / s; this.kok.updateMatrixWorld(true);
  }
  olcekU = { value: 1 };
  fark(o, m) { o.position.set(m[0] - this.C[0], m[1] - this.C[1], m[2] - this.C[2]); o.material?.uniforms?.uYer?.value.copy(o.position); }

  // ---- karo ağacı
  agac() {
    for (const k of this.karolar.values()) if (k.ag) k.ag.visible = false;
    this.istek = []; this.sayac++; this.zmaxN = true; this.gorunenMB = this.gorunen = this.eksik = 0; const h = Math.max(2, this.boy - this.zemin);
    this.zmax = this.yorunge ? 9 : derin(h); this.ufuk = Math.acos(R / (R + Math.max(2, this.boy))) + Math.acos(R / (R + 5000)); this.u = this.U;
    for (let x = 0; x < 4; x++) for (let y = 0; y < 4; y++) this.gez(2, x, y);
    // bulunduğun yerin ve uçtuğun yerin karoları basamak basamak beklenmeden, birlikte istenir
    if (!this.yorunge) { this.onden(this.la, this.lo, Math.min(this.zmax, bolunur(h)), 0, 0.3); if (this.oto) this.onden(...enBoy(this.oto.b), Math.min(derin(this.oto.h), bolunur(this.oto.h)), 1, -1); }
    if (this.hedefN) { const q = this.hedefN; this.onden(q.la, q.lo, Math.min(derin(q.h), bolunur(q.h)), 0, -1); }
    this.istek.sort((a, b) => a.oncelik - b.oncelik); this.kuyruk = this.istek; this.iste();
    // bütçe (çevrendeki bütün karolar, ekranda görünen bunun üçte biri kadar): aşılırsa ayrıntı biraz geriye çekilir
    const tavan = !this.oto && !this.hedefN && !this.yorunge && Math.hypot(...this.hiz) < h * 0.25 ? DURAN : AYRINTI;   // hızlı giderken ağ yetişsin
    if (this.gorunenMB > 200 || this.gorunen > 460) this.ayrinti = Math.max(0.8, this.ayrinti - 0.04); else if (this.ayrinti > tavan) this.ayrinti = Math.max(tavan, this.ayrinti - 0.05); else if (this.gorunenMB < 150 && this.gorunen < 400) { if (this.ayrinti < AYRINTI) this.ayrinti = Math.min(AYRINTI, this.ayrinti + 0.02); else if (!this.kuyruk.length && this.ucus < 8) this.ayrinti = Math.min(tavan, this.ayrinti + 0.05); }   // önce her yer temel keskinliğine gelsin, sonra inceltilsin
    this.toplamMB = 0; for (const k of this.karolar.values()) this.toplamMB += k.mb ?? 0;
    if (this.toplamMB > 270 || this.karolar.size > 1900) this.temizle();
  }
  dugum(z, x, y) {
    const a = `${z}/${x}/${y}`; let k = this.karolar.get(a); if (k) return k;
    const n = 2 ** z, la = (v) => Math.atan(Math.sinh(Math.PI * (1 - (2 * v) / n))) / D, l = la(y + 0.5), c = nokta(l, ((x + 0.5) / n) * 360 - 180, R), en = (2 * Math.PI * R * Math.cos(l * D)) / n;
    k = { a, z, x, y, c, en, aci: (en * 0.72) / R, u: birim(c) }; if (z === 2) k.aci = 1.3; this.karolar.set(a, k); return k;
  }
  gez(z, x, y) {
    const k = this.dugum(z, x, y); k.son = this.sayac; if (this.ufukta(k)) return;
    const m = k.merkez ?? k.c, zz = k.merkez ? k.orta : this.zemin, d = Math.max(2, Math.hypot(m[0] + k.u[0] * zz - this.C[0], m[1] + k.u[1] * zz - this.C[1], m[2] + k.u[2] * zz - this.C[2]) - k.en * 0.62, this.boy - (k.tepe ?? this.zemin + 100));
    k.d = d; let maske = 15;   // karonun kendisinin çizileceği dörtte birler
    if (z < this.zmax && (!k.ag || d < k.en * this.incelik(k, m, zz))) {
      const c = KARDES.map(([i, j]) => this.dugum(z + 1, x * 2 + i, y * 2 + j));
      if (!c.some((q) => q.yok)) {   // yok: kaynakta daha yakını bulunmuyor
        maske = 0; c.forEach((q, i) => {
          q.son = this.sayac; if (this.dolu(q)) { this.gez(q.z, q.x, q.y); return; } if (this.ufukta(q)) return;
          // gelmeyen parçanın yerini üst karonun o dörtte biri doldurur, ötekiler beklemez
          maske |= 1 << i; if (k.ag) this.isteT(q, d / k.en); this.kaba(q, k.en);
        });
        if (!maske) return;
      }
    }
    if (!k.ag) { this.isteT(k, 0); if (maske === 15) this.kaba(k, Infinity); return; }
    // yeri burada verilir: yerlestir() bu karede henüz görünmeyen karoyu atladı
    if (k.maske !== maske) { k.maske = maske; k.ag.geometry.setIndex(this.dizin(maske)); } k.ag.visible = true; this.fark(k.ag, k.merkez); this.gorunenMB += k.mb; this.gorunen++;
  }
  ufukta(k) { return Math.acos(kis(ic(k.u, this.u), -1, 1)) > this.ufuk + k.aci; }
  /** karonun yeri çizilebiliyor mu: kendisi ya da dört çocuğu (onların da çocukları) hazır */
  dolu(k) { if (k.ag) return true; if (k.z >= this.zmax) return false; for (const [i, j] of KARDES) { const q = this.karolar.get(`${k.z + 1}/${k.x * 2 + i}/${k.y * 2 + j}`); if (!q || !this.dolu(q)) return false; } return true; }
  /** varış için: baktığın yönde, q karosunun yerinde en boyunda (m) bir karo duruyor */
  kaba(q, en) {
    if (!this.hedefN) return; const v = [0, 1, 2].map((i) => q.c[i] + q.u[i] * this.zemin - this.C[i]), u = Math.hypot(...v); if (u > q.en && ic(v, this.bakE) < u * 0.35) return;
    const d = Math.max(2, u - q.en * 0.62, this.h * 0.9); const o = (en * this.ayrinti) / d / (d > this.h * 6 ? 3 : 1); this.eksik = Math.max(this.eksik, o); if (o > 4 && q.istekNo === this.sayac) q.oncelik = -3 + q.z * 0.02;   // karanlığı uzatan karo sıranın başına
  }
  /** ister; indirilemeyen karonun yerine çocukları da istenir */
  isteT(k, o) { this.isteK(k, o); if (k.kez > 0 && !k.ag && k.z < 14) for (const [i, j] of KARDES) { const q = this.dugum(k.z + 1, k.x * 2 + i, k.y * 2 + j); q.son = this.sayac; if (!q.ag) this.isteK(q, o + 0.1); } }
  /** Uçarken yolun ayrıntısı azalır (hedef önden iner); tam arkanda kalan karolar da kaba durur, dönünce keskinleşir. */
  incelik(k, m, zz) {
    const o = this.oto; if (o && (o.w * R > 2e4 || o.ha > 2e4 || o.tepe > 2e4)) return Math.min(1, this.ayrinti); const v = [m[0] + k.u[0] * zz - this.C[0], m[1] + k.u[1] * zz - this.C[1], m[2] + k.u[2] * zz - this.C[2]], u = Math.hypot(...v);
    // karanlıkta varırken önce baktığın yön iner, yanlar açıldıktan sonra keskinleşir
    return u > k.en && ic(v, this.bakE) < u * (this.hedefN ? 0.3 : -0.15) ? this.ayrinti * (this.hedefN ? 0.35 : 0.6) : this.ayrinti;
  }
  /** baktığın yön önce: arkadaki karolar sıranın sonuna */
  isteK(k, o, once = false) { if (k.istekNo === this.sayac) { if (once) k.oncelik = Math.min(k.oncelik, o + k.z * 0.02); return; } if (!k.yolda && !k.yok && !(k.hata > this.zaman)) { k.istekNo = this.sayac; const m = topla(topla(k.c, k.u, this.zemin), this.C, -1); k.oncelik = o + k.z * 0.02 + (!once && ic(m, this.bakE) < Math.hypot(...m) * 0.25 ? 1.5 : 0); this.istek.push(k); } }
  /** (la, lo) noktasını taşıyan karolar ve kardeşleri, 3. basamaktan zmax'a; w: son basamaklarda çevreden kaç karo */
  onden(la, lo, zmax, w, o) {
    const X = (lo + 180) / 360, Y = (1 - Math.asinh(Math.tan(kis(la, -85, 85) * D)) / Math.PI) / 2;
    for (let z = 3; z <= zmax; z++) {
      const n = 2 ** z, g = z > 12 ? w : 0, a = (v) => Math.floor((Math.floor(v * n) - g) / 2) * 2, b = (v) => Math.floor((Math.floor(v * n) + g) / 2) * 2 + 1;
      for (let x = a(X); x <= b(X); x++) for (let y = a(Y); y <= b(Y); y++) if (y >= 0 && y < n) { const k = this.dugum(z, (x + n) % n, y); k.son = this.sayac; if (this.karolar.get(`${z - 1}/${k.x >> 1}/${k.y >> 1}`)?.yok) { k.yok = true; continue; } if (!k.ag) this.isteK(k, o, true); }
    }
  }
  iste() {
    while (this.ucus < 24 && this.kuyruk.length) {
      const k = this.kuyruk.shift(); if (k.yolda || k.ag) continue; k.yolda = true; this.ucus++;
      this.isci('karo', { z: k.z, x: k.x, y: k.y }).then((v) => { this.yuklenen.push([k, v]); this.hataSay = 0; }, (e) => { k.yolda = false; if (e.message === 'yok') { k.yok = true; return; } k.kez = (k.kez ?? 0) + 1; k.hata = this.zaman + ([1, 3, 8][k.kez - 1] ?? 15); this.hataSay++; }).finally(() => { this.ucus--; this.iste(); });
    }
  }
  yukleAdim() {
    const k0 = !this.ic.visible; for (let i = 0; i < (k0 ? 12 : 3) && this.yuklenen.length; i++) {
      const [k, v] = this.yuklenen.shift(); k.yolda = false; if (this.karolar.get(k.a) !== k || !this.kok.visible) continue;
      const t = this.doku(v); if (k0) this.renderer.initTexture(t);   // karanlıkta: açılınca takılmasın diye şimdiden ekran kartına
      const g = new THREE.BufferGeometry(); g.setAttribute('egim', new THREE.BufferAttribute(v.egim, 4, true)); g.setAttribute('position', new THREE.BufferAttribute(v.konum, 3)); g.setAttribute('uv', this.uv); g.setIndex(this.dizin(15)); k.maske = 15; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), v.r);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, uniforms: { ...ortakU, uMap: { value: t }, uMerkez: { value: new THREE.Vector3(...v.merkez) }, uDetay: { value: new THREE.Vector2(k.z >= 14 ? Math.min(k.en * 1.2, 1400) : 0, Math.max(1, k.en / 117)) }, uYer: { value: new THREE.Vector3() }, uSu: { value: dalga(k) }, uOlcek: this.olcekU }, vertexShader: KARO_VS, fragmentShader: KARO_FS }));
      m.renderOrder = 12; m.visible = false; Object.assign(k, { ag: m, yuk: v.yuk, merkez: v.merkez, tepe: v.tepe, doku: t, orta: v.yuk[(G / 2) * S + G / 2], mb: t.userData.mb }); this.ic.add(m); this.karoNo++;
    }
  }
  at(k) { if (k.ag) { this.ic.remove(k.ag); k.ag.geometry.deleteAttribute('uv'); k.ag.geometry.setIndex(null); k.ag.geometry.dispose(); k.ag.material.dispose(); k.doku.dispose(); } this.karolar.delete(k.a); }
  temizle() {
    const e = [...this.karolar.values()].filter((k) => k.son < this.sayac - 8 && !k.yolda && k.z > 3).sort((a, b) => a.son - b.son || b.z - a.z);
    for (const k of e) { if (this.toplamMB < (this.bicim === 'astc' || this.bicim === 'bc7' ? 400 : 225) && this.karolar.size < 1550) break; this.toplamMB -= k.mb ?? 0; this.at(k); }
  }

  // ---- binalar: yalnız alçaktan ve yakında
  binaAdim() {
    const h = this.h, istenen = new Set();
    if (h < 2600 && !this.oto && !this.yorunge) {
      const n = 2 ** 14, fx = ((this.lo + 180) / 360) * n, fy = ((1 - Math.asinh(Math.tan(this.la * D)) / Math.PI) / 2) * n, en = (2 * Math.PI * R * Math.cos(this.la * D)) / n, menzil = 1300 + h * 0.9, a = [];
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = Math.floor(fx) + i, y = Math.floor(fy) + j, u = Math.hypot(Math.max(x - fx, fx - x - 1, 0), Math.max(y - fy, fy - y - 1, 0)) * en; if (u < menzil) a.push([u, x, y]); }
      a.sort((p, q) => p[0] - q[0]); let ucgen = 0;
      for (const [u, x, y] of a.slice(0, 9)) { const k = `${x}/${y}`; let b = this.binalar.get(k); if (ucgen > 650000) break; istenen.add(k); if (b?.grup) this.catiAdim(b, x, y, u < 700 && h < 900 ? 17 : 16); if (!b || b.hata < this.zaman) { b = { yolda: true, ucgen: 0, kez: (b?.kez ?? 0) + 1 }; this.binalar.set(k, b); this.isci2('bina', { x, y }).then((v) => { this.binaKoy(k, b, v); if (v.eksik && b.grup) this.isci2('bina', { x, y, tam: true }).then((t) => this.binaKoy(k, b, t), () => {}); }, () => { b.yolda = false; b.hata = this.zaman + geri(b.kez); }); } ucgen += b.ucgen; }
    }
    for (const [k, b] of this.binalar) if (b.hata && !istenen.has(k) && b.hata < this.zaman) this.binalar.delete(k); else if (b.grup) { if (istenen.has(k)) b.bos = 0; else if (++b.bos > 6 || h > 5000) this.binaSil(k, b); }
  }
  /** Çevrendeki çatılara yerdeki kadar keskin görüntü: 2048 piksellik tek parça, sen ilerledikçe yenilenir. Uydu hep 8 x 8 karo ister; çoğu yer için bu karolar zaten indirilmiştir. */
  catiYakinAdim() {
    const h = this.h, Y = this.catiY, var_ = h < 1500 && !this.oto && !this.hedefN && this.binalar.size, yokMu = (q) => this.catiYok?.z === q && Math.abs(this.catiYok.la - this.la) < 0.03;   // burada o basamak yok
    if (!var_) { if (Y && h > 5000) this.catiYSil(); return; }
    const z = h < 260 ? 19 : 18, n = 2 ** z, X = ((this.lo + 180) / 360) * n, W = ((1 - Math.asinh(Math.tan(this.la * D)) / Math.PI) / 2) * n;
    if (this.catiYYolda || this.catiYHata > this.zaman || (Y && (Y.z === z || yokMu(z)) && Math.hypot(X / 2 ** (z - Y.z) - Y.x - 4, W / 2 ** (z - Y.z) - Y.y - 4) < 1.6)) return;
    if (Math.hypot(...this.hiz) > h * 0.6) return; const zz = yokMu(z) ? z - 1 : z, m = 2 ** (z - zz), x = Math.round((X / m - 4) / 2) * 2, y = Math.round((W / m - 4) / 2) * 2; if (Y && Y.z === zz && Y.x === x && Y.y === y) return; this.catiYYolda = true;
    this.isci3('catiYakin', { z: zz, x, y }).then((v) => { if (!this.kok.visible) return; const t = this.doku(v); this.catiYSil(); this.catiY = { z: zz, x, y, t }; ortakU.uCatiY.value = t; for (const [k, b] of this.binalar) if (b.malz) this.catiYBagla(k, b); }, (e) => { if (e.message === 'yok' && zz === z && z > 18) this.catiYok = { z, la: this.la }; else this.catiYHata = this.zaman + 40; }).finally(() => { this.catiYYolda = false; });
  }
  catiYBagla(k, b) { const Y = this.catiY, u = b.malz.uniforms.uCY.value; if (!Y) { u.set(0, 0, 0); return; } const [x, y] = k.split('/').map(Number), m = 2 ** (Y.z - 14); u.set((x * m - Y.x) / 8, (y * m - Y.y) / 8, m / 8); }
  catiYSil() { this.catiY?.t.dispose(); this.catiY = null; ortakU.uCatiY.value = null; for (const [k, b] of this.binalar) if (b.malz) this.catiYBagla(k, b); }
  binaSil(k, b) { this.ic.remove(b.grup); for (const m of b.grup.children) m.geometry.dispose(); b.malz.dispose(); b.cati?.dispose(); this.binalar.delete(k); }
  /** Çatılara gerçek uydu görüntüsü: teker teker istenir, yaklaşınca keskini gelir. */
  catiAdim(b, x, y, d) {
    if (this.catiYolda || (b.d ?? 0) >= d || b.catiHata > this.zaman) return; this.catiYolda = true;
    this.isci3('cati', { x, y, d }).then((v) => { if (this.binalar.get(`${x}/${y}`) !== b) return; const t = this.doku(v); b.cati?.dispose(); b.cati = t; b.d = d; b.malz.uniforms.uCati.value = t; b.malz.uniforms.uCatiVar.value = 1; }, () => { b.catiHata = this.zaman + 60; }).finally(() => { this.catiYolda = false; });
  }
  binaKoy(k, b, v) {
    if (this.binalar.get(k) !== b) return;   // bu arada silinip yeniden istenmiş: geç gelen yanıt yenisine dokunmasın
    if (!this.kok.visible) { if (b.grup) this.binaSil(k, b); else this.binalar.delete(k); return; }
    const g = new THREE.Group(), m = new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, uniforms: { ...ortakU, uCati: { value: null }, uCatiVar: { value: 0 }, uCY: { value: new THREE.Vector3() }, uMerkez: { value: new THREE.Vector3(...v.merkez) } }, vertexShader: BINA_VS, fragmentShader: BINA_FS });
    for (const p of v.parcalar) { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(p.konum, 3)); q.setAttribute('normal', new THREE.BufferAttribute(p.normal, 4, true)); q.setAttribute('renk', new THREE.BufferAttribute(p.renk, 4, true)); q.setAttribute('duvar', new THREE.BufferAttribute(p.duvar, 2)); q.setIndex(new THREE.BufferAttribute(p.ix, 1)); q.computeBoundingSphere(); const o = new THREE.Mesh(q, m); o.renderOrder = 12; g.add(o); }
    const eski = b.grup; if (eski) { this.ic.remove(eski); for (const q of eski.children) q.geometry.dispose(); m.uniforms.uCati.value = b.malz.uniforms.uCati.value; m.uniforms.uCatiVar.value = b.malz.uniforms.uCatiVar.value; b.malz.dispose(); }   // ikinci aşama: çatı görüntüsü kalır
    this.catiYBagla(k, Object.assign(b, { malz: m })); Object.assign(b, { grup: g, malz: m, merkez: v.merkez, ucgen: v.ucgen, yolda: false, bos: 0 }); this.ic.add(g);
  }

  // ---- ağaçlar: yalnız alçaktan; yerleri işçide uydu görüntüsünden bulunur
  dogaAdim() {
    const h = this.h, A = this.agaclar, ac = this.dogaAcik && h < 700 && !this.oto && !this.yorunge; if (!A) return; A.u.uBuyu.value = ac ? 1 - yum(h, 480, 690) : 0;
    if (!ac) { if (A.tum.size) { A.temizle(); this.agacKaro.clear(); } return; }
    const n = 2 ** 16, fx = ((this.lo + 180) / 360) * n, fy = ((1 - Math.asinh(Math.tan(this.la * D)) / Math.PI) / 2) * n, en = (2 * Math.PI * R * Math.cos(this.la * D)) / n, menzil = 320 + h * 0.9, ist = new Set();
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const x = Math.floor(fx) + i, y = Math.floor(fy) + j, u = Math.hypot(Math.max(x - fx, fx - x - 1, 0), Math.max(y - fy, fy - y - 1, 0)) * en; if (u < menzil) ist.add(`${x}/${y}`); }
    for (const k of ist) { const q = this.agacKaro.get(k); if (this.agacYolda >= 2 || (q && !(q.hata < this.zaman))) continue; const [x, y] = k.split('/').map(Number), w = { kez: (q?.kez ?? 0) + 1 }; this.agacKaro.set(k, w); this.agacYolda = (this.agacYolda ?? 0) + 1; this.isci3('agac', { x, y }).then((v) => { if (this.agacKaro.get(k) === w && v.n) A.ekle(k, v); }, () => { w.hata = this.zaman + geri(w.kez); }).finally(() => { this.agacYolda--; }); }
    for (const k of [...this.agacKaro.keys()]) if (!ist.has(k)) { this.agacKaro.delete(k); A.sil(k); }
    let bu = 0; for (const b of this.binalar.values()) bu += b.ucgen ?? 0;   // kentte binalara öncelik
    if (A.tum.size && (A.degisti || !A.merkez || Math.hypot(...topla(this.C, A.merkez, -1)) > Math.max(5, h * 0.08))) { A.diz(this.C, menzil, bu > 350000 ? 1500 : bu > 150000 ? 3000 : 6000); A.u.uMenzil.value = A.sinir; A.u.uUst2.value.set(...this.U); for (const m of [A.uzak, A.yakin]) this.fark(m, A.merkez); A.u.uKay.value.set(0, 0, 0); }   // yeni dizilişin yeri bu karede verilir, yoksa ağaçlar titrer
  }

  // ---- yer adları
  adAdim() {
    if (this.yorunge || !this.adAcik || this.oto) return; const h = this.h, z = kis(Math.round(Math.log2(4e7 / (h * 3 + 1500))), 1, 14), n = 2 ** z;
    const ileri = birim(topla(this.C, this.B.f, h * (this.B.th > 0.5 ? 0.6 : 1.5))), [la, lo] = enBoy(ileri), fx = ((lo + 180) / 360) * n, fy = ((1 - Math.asinh(Math.tan(kis(la, -84, 84) * D)) / Math.PI) / 2) * n, a = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const x = (Math.floor(fx) + i + n) % n, y = Math.floor(fy) + j; if (y < 0 || y >= n) continue; const k = `${z}/${x}/${y}`; let q = this.adKaro.get(k);
      if (!q || q.hata < this.zaman) { q = { a: [], kez: (q?.kez ?? 0) + 1 }; this.adKaro.set(k, q); this.isci2('adlar', { z, x, y }).then((v) => { q.a = v.adlar; this.sonAd = Math.min(this.sonAd, this.zaman - 0.5); }, () => { q.hata = this.zaman + geri(q.kez); }); if (this.adKaro.size > 60) this.adKaro.delete(this.adKaro.keys().next().value); }
      a.push(...q.a);
    }
    const u = this.U, gor = new Map(); for (const q of a) if (!gor.has(q.ad)) { q.u ??= nokta(q.la, q.lo); if (Math.acos(kis(ic(q.u, u), -1, 1)) < this.ufuk) gor.set(q.ad, q); }
    // önem sırasıyla, birbirine değmeyecek biçimde seç
    const goz = this.C, sec = []; let yk = null, ym = Infinity;
    for (const q of [...gor.values()].sort((p, r) => p.puan - r.puan)) {
      const yuk = this.yukseklikte(q.la, q.lo) ?? 0, p = q.u.map((w) => w * (R + yuk)), v = topla(p, goz, -1), m = Math.hypot(...v); const v1 = v.map((w) => w / m); q.p = p; q.m = m;
      if (!['dag', 'yer', 'country', 'continent'].includes(q.sinif) && m < ym && m < h * 6 + 4000) { ym = m; yk = q; }
      if (sec.length < 26 && m < h * 14 + 9000 && !sec.some((w) => ic(w.v, v1) > 0.9965)) { q.v = v1; sec.push(q); }
    }
    this.yakinAd = yk?.ad ?? ''; const kal = new Set(sec.map((q) => q.ad));
    for (const o of [...this.adG.children]) if (!kal.has(o.userData.ad)) { o.material.map.dispose(); o.material.dispose(); this.adG.remove(o); }
    for (const q of sec) { let o = this.adG.children.find((w) => w.userData.ad === q.ad); if (!o) { const y = yazi(q.sinif === 'dag' ? `▲ ${q.ad}${q.ek ? ` ${q.ek} m` : ''}` : q.ad, { renk: q.sinif === 'dag' ? '#ffdcae' : q.sinif === 'yer' ? '#c9f0d2' : '#ffffff', kalin: q.puan < 6 ? 700 : 600 }); o = new THREE.Mesh(DUZ, new THREE.MeshBasicMaterial({ map: y.doku, transparent: true, depthWrite: false, depthTest: false })); o.renderOrder = 13; o.userData = { ad: q.ad, oran: y.oran }; this.adG.add(o); } o.userData.p = q.p; o.userData.boy = q.puan < 4 ? 0.036 : q.puan < 7 ? 0.029 : 0.024; }
  }
  /** (la, lo) yakınındaki en önemli yerin adı; m: en çok kaç metre uzakta */
  adBul(la, lo, m) {
    const u = nokta(la, lo); let en = '', p = Infinity;
    for (const q of this.adKaro.values()) for (const a of q.a) { if (['dag', 'yer', 'country', 'continent', 'state', 'province'].includes(a.sinif)) continue; a.u ??= nokta(a.la, a.lo); const w = Math.acos(kis(ic(u, a.u), -1, 1)) * R; if (w < m && a.puan + (w / m) * 4 < p) { p = a.puan + (w / m) * 4; en = a.ad; } }
    return en;
  }
  adYerlestir(bas) {
    const { r, y, f } = this.B; this.adG.visible = this.kok.visible && this.adAcik && !this.yorunge;
    for (const o of this.adG.children) { const v = topla(o.userData.p, this.C, -1), p = _v.set(ic(v, r), ic(v, y), -ic(v, f)).multiplyScalar(this.s).add(this.A).sub(bas), m = p.length(), g = 50 / m; o.position.copy(bas).addScaledVector(p, g); const b = 50 * o.userData.boy; o.position.y += b * 0.9; o.scale.set(b * o.userData.oran, b, 1); o.lookAt(bas); }
  }
  ac(a) { this.kok.visible = this.hava.visible = a; if (!a) { this.adG.visible = false; this.kuyruk = []; for (const [k] of this.yuklenen) k.yolda = false; this.yuklenen = []; for (const k of [...this.karolar.values()]) if (k.z > 5 && !k.yolda) this.at(k); for (const [k, b] of this.binalar) if (b.grup) this.binaSil(k, b); this.agaclar?.temizle(); this.agacKaro.clear(); } }
}
/** dalga dokusunun karodaki yeri: komşu ve farklı basamaktaki karolarda sürekli (birim: 14. basamak karosu) */
const dalga = (k) => { const o = 2 ** (14 - k.z), m = o >= 1 ? 1 : 1 / o; return new THREE.Vector3((k.x % m) / m, (k.y % m) / m, o); };
/** yerden h metrede tam altındaki karonun ağaçta bölünebileceği son basamak (daha derini çizilmez, istenmez) */
const bolunur = (h) => Math.ceil(Math.log2(6e7 / Math.max(h, 1)));
/** yerden h metrede inilecek en derin karo basamağı */
const derin = (h) => (h > 6000 ? 15 : h > 2500 ? 16 : h > 1000 ? 17 : h > 320 ? 18 : h > 120 ? 19 : 20);   // olmayan basamak istenmez (isci.js yakinVar)
/** başarısız istekten sonra bekleme (sn): 15, 30, 60 … en çok 4 dakika */
const geri = (n) => Math.min(240, 15 * 2 ** (n - 1));
const KARDES = [[0, 0], [1, 0], [0, 1], [1, 1]], DUZ = new THREE.PlaneGeometry(1, 1), _v = new THREE.Vector3(), _isin = new THREE.Raycaster();
