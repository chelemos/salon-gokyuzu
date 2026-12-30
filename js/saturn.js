// Elle tutulan Satürn. Birim: ekvator yarıçapı = 1. Halka sınırları gerçek ölçülerinde (ekvator yarıçapı 60.268 km).
import * as THREE from 'three';

const KM = 60268, IC = 74500 / KM, DIS = 140500 / KM;
function rasgele(t) { let a = t; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }

/** Veri inene kadar (ve internetsiz ilk açılışta) çizilen yaklaşık halka: rgb halkanın yolladığı ışık, a örtücülük. */
function halkaDokusu() {
  const N = 2048, v = new Uint8Array(N * 4), r = rasgele(77);
  const dalga = Array.from({ length: 46 }, () => [18 + r() * 520, r() * 6.28, 0.25 + r()]);
  for (let i = 0; i < N; i++) {
    const km = (IC + (DIS - IC) * (i / (N - 1))) * KM;
    let g = 0; for (const [f, z, k] of dalga) g += Math.sin((i / N) * f + z) * k;
    g /= 12;
    let a = 0, b = 0.8;
    if (km < 92000) { a = 0.10 + 0.14 * ((km - 74658) / 17342) + g * 0.05; b = 0.55; }        // C (tül) halkası
    else if (km < 117580) { a = 0.80 + 0.16 * Math.min(1, (km - 92000) / 9000) + g * 0.12; b = 0.90 + g * 0.13; } // B
    else if (km < 122170) { a = 0.07 + g * 0.03; b = 0.5; }                                 // Cassini Aralığı
    else if (km < 136775) { a = 0.66 + g * 0.08; b = 0.74 + g * 0.07; if (Math.abs(km - 133589) < 190) a = 0.03; } // A, Encke
    else if (Math.abs(km - 140180) < 120) { a = 0.25; b = 0.7; }                             // F
    const c = THREE.MathUtils.clamp(b, 0, 1) * 255;
    const e = c * THREE.MathUtils.clamp(a, 0, 1); v.set([e, e * 0.915, e * 0.78, THREE.MathUtils.clamp(a, 0, 1) * 255], i * 4);
  }
  const t = new THREE.DataTexture(v, N, 1);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/** Harita inene kadar: kutuptan kutba renk kuşakları. */
function kusakDokusu() {
  const N = 512, v = new Uint8Array(N * 4), r = rasgele(5), c = new THREE.Color(), b = new THREE.Color();
  const dur = [[0, '#8d8a78'], [0.08, '#a79a78'], [0.2, '#c9b283'], [0.33, '#dcc48f'], [0.42, '#cfae78'], [0.47, '#ecd8a6'],
    [0.5, '#f4e6bd'], [0.54, '#ead3a0'], [0.6, '#cdab75'], [0.7, '#dcc592'], [0.82, '#c4ae80'], [0.93, '#a59b7c'], [1, '#7f8a86']];
  const d = Array.from({ length: 14 }, () => [15 + r() * 110, r() * 6.28, r()]);
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1); let k = 0; while (k < dur.length - 2 && u > dur[k + 1][0]) k++;
    c.set(dur[k][1]).convertLinearToSRGB(); b.set(dur[k + 1][1]).convertLinearToSRGB();
    c.lerp(b, THREE.MathUtils.smoothstep(u, dur[k][0], dur[k + 1][0]));
    let g = 0; for (const [f, z, s] of d) g += Math.sin(u * f + z) * s;
    const p = 1 + g * 0.012;
    v.set([c.r, c.g, c.b].map((q) => Math.min(255, q * p * 255)).concat(255), i * 4);
  }
  const t = new THREE.DataTexture(v, N, 1);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/** Cassini'nin ölçtüğü halka (araclar/saturn_hazirla.py): iki satır, 8192 yarıçap; aydınlık yüz ve ışığın arkadan süzüldüğü yüz. Bir kez iner, iki Satürn paylaşır. */
let veri; const gercekHalka = () => (veri ??= fetch(new URL('../gezegen/halka.bin', import.meta.url)).then((c) => (c.ok ? c.arrayBuffer() : Promise.reject(new Error('halka ' + c.status)))).then((b) => [0, 1].map((k) => {
  const t = new THREE.DataTexture(new Uint8Array(b, k * b.byteLength / 2, b.byteLength / 2), b.byteLength / 8, 1); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
})).catch((e) => { veri = null; throw e; }));
let harita; const gercekKure = () => (harita ??= new THREE.TextureLoader().loadAsync(new URL('../gezegen/saturn.webp', import.meta.url).href).then((t) => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; return t; }).catch((e) => { harita = null; throw e; }));

export class Saturn extends THREE.Group {
  constructor() {
    super();
    const halka = halkaDokusu();
    this.isik = new THREE.Vector3(0.6, 0.5, 0.6).normalize();   // dünyada ışığın geldiği yön
    // uOn, uArka: halkanın iki yüzü; uG: gerçek küre haritası geldi mi
    this.u = { uOn: { value: halka }, uArka: { value: halka }, uKusak: { value: kusakDokusu() }, uDoku: { value: null }, uG: { value: 0 }, uL: { value: new THREE.Vector3() }, uDon: { value: 0 } };
    const ORT = `uniform sampler2D uOn,uArka; uniform vec3 uL; varying vec3 vO, vG;
      vec4 halka(float r,float on){ float u=(r-${IC.toFixed(5)})/${(DIS - IC).toFixed(5)}; vec4 c=mix(texture2D(uArka,vec2(u,.5)),texture2D(uOn,vec2(u,.5)),on); return (u<0.||u>1.)?vec4(0.):c; }
      float kalin(float a){ return -log(max(1.-a,.003)); }   // dik örtücülük -> optik derinlik
      `;
    const VS = `varying vec3 vO, vG; void main(){ vO=position; vG=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
    const kg = new THREE.SphereGeometry(1, 96, 64); kg.scale(1, 0.902, 1);
    this.kure = new THREE.Mesh(kg, new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VS, transparent: true, depthWrite: true,
      fragmentShader: `${ORT} uniform sampler2D uKusak,uDoku; uniform float uDon,uG;
        void main(){
          vec3 n=normalize(vO/vec3(1.,.8136,1.)); vec3 g=normalize(vG-vO);
          float bo=atan(vO.z,vO.x)+uDon, en=asin(clamp(n.y,-1.,1.));
          // Cassini haritası: doğu boylamı sağa artar, enlem merkezden ölçülür. İki aday: 180. boylamda dikiş görünmesin
          float b1=fract(.5-bo/6.2831853), b2=fract(b1+.5)-.5, bx=fwidth(b1)<fwidth(b2)+.0005?b1:b2;
          vec3 c=mix(texture2D(uKusak,vec2(.5+en/3.14159265,.5)).rgb,texture2D(uDoku,vec2(bx,.5+asin(clamp(normalize(vO).y,-1.,1.))/3.14159265)).rgb,uG);
          // kuzey kutbundaki altıgen fırtına
          float kr=1.5708-en; float al=cos(3.14159265/6.)/cos(mod(bo,3.14159265/3.)-3.14159265/6.);
          float h=kr/(.225*al); c=mix(c,c*vec3(.84,.88,.90),1.-smoothstep(.93,1.,h)); c*=1.+.16*exp(-pow((h-1.)*16.,2.))*step(0.,n.y);
          c*=1.-.45*exp(-kr*kr*900.);
          float nl=dot(n,uL); float isik=smoothstep(-.06,1.,nl)*1.12;
          // halkanın gölgesi: Cassini Aralığı'ndan ve C halkasından ışık geçer
          if(uL.y*vO.y<0.){ float t=-vO.y/uL.y; vec4 q=halka(length(vO.xz+uL.xz*t),1.); isik*=mix(.05,1.,exp(-kalin(q.a)/max(abs(uL.y),.08))); }
          float ken=pow(max(dot(n,g),0.),.42);
          c*=(isik+.03)*mix(.55,1.,ken);
          gl_FragColor=vec4(c,1.);
        }`,
    }));
    const hg = new THREE.RingGeometry(IC, DIS, 192, 1); hg.rotateX(-Math.PI / 2);
    this.halka = new THREE.Mesh(hg, new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VS, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true,
      fragmentShader: `${ORT}
        void main(){ float on=step(0.,uL.y*vG.y); vec4 c=halka(length(vO.xz),on);
          // eğik bakınca ışın halkanın içinden daha uzun geçer: seyrek yerler de belirginleşir
          float mu=max(abs(normalize(vG-vO).y),.07), a=1.-exp(-kalin(c.a)/mu);
          vec3 r=c.rgb*min(1.9,.35+.65*a/max(c.a,.02))*mix(.46,1.,on)*(.30+.80*pow(abs(uL.y),.35));
          float b=dot(vO,uL), q=b*b-dot(vO,vO)+1.; float golge=b<0.?smoothstep(-.015,.03,q):0.;
          r=min(r,vec3(1.))*(1.-golge*.96); if(max(a,r.r)<.004) discard;
          gl_FragColor=vec4(r,a); }`,   // renk saydamlıkla çarpılmış gelir (halkanın yolladığı ışık), arkadaki a kadar örtülür
    }));
    gercekHalka().then(([o, a]) => { this.u.uOn.value = o; this.u.uArka.value = a; }, (e) => console.warn(e.message));
    gercekKure().then((t) => { this.u.uDoku.value ??= t; this.u.uG.value = 1; }, (e) => console.warn('satürn', e.message));
    this.kure.renderOrder = 20; this.halka.renderOrder = 21;
    this.add(this.kure, this.halka);
    this.hiz = new THREE.Vector3();
    this.hal = 'yok';           // yok | geliyor | burada | gidiyor
    this.visible = false;
  }

  guncelle(dt) {
    this.u.uDon.value += dt * 0.12;
    this.updateMatrixWorld(true);
    const q = new THREE.Quaternion(); this.getWorldQuaternion(q);
    this.u.uL.value.copy(this.isik).applyQuaternion(q.invert());
  }
}
