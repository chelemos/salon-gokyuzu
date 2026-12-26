// Elle tutulan Satürn. Birim: ekvator yarıçapı = 1. Halka sınırları gerçek ölçülerinde (ekvator yarıçapı 60.268 km).
import * as THREE from 'three';

const KM = 60268, IC = 74658 / KM, DIS = 140400 / KM;
function rasgele(t) { let a = t; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; }

/** Halkanın merkezden dışa kesiti: rgb parlaklık, a örtücülük. */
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
    v.set([c, c * 0.915, c * 0.78, THREE.MathUtils.clamp(a, 0, 1) * 255], i * 4);
  }
  const t = new THREE.DataTexture(v, N, 1);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
/** Kutuptan kutba renk kuşakları. */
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

export class Saturn extends THREE.Group {
  constructor() {
    super();
    const halka = halkaDokusu();
    this.isik = new THREE.Vector3(0.6, 0.5, 0.6).normalize();   // dünyada ışığın geldiği yön
    this.u = { uHalka: { value: halka }, uKusak: { value: kusakDokusu() }, uL: { value: new THREE.Vector3() }, uDon: { value: 0 } };
    const ORT = `uniform sampler2D uHalka; uniform vec3 uL; varying vec3 vO, vG;
      vec4 halka(float r){ float u=(r-${IC.toFixed(5)})/${(DIS - IC).toFixed(5)}; vec4 c=texture2D(uHalka,vec2(u,.5)); return (u<0.||u>1.)?vec4(0.):c; }`;
    const VS = `varying vec3 vO, vG; void main(){ vO=position; vG=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
    const kg = new THREE.SphereGeometry(1, 96, 64); kg.scale(1, 0.902, 1);
    this.kure = new THREE.Mesh(kg, new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VS, transparent: true, depthWrite: true,
      fragmentShader: `${ORT} uniform sampler2D uKusak; uniform float uDon;
        void main(){
          vec3 n=normalize(vO/vec3(1.,.8136,1.)); vec3 g=normalize(vG-vO);
          float bo=atan(vO.z,vO.x)+uDon, en=asin(clamp(n.y,-1.,1.));
          float dal=(sin(bo*5.+en*22.)+.6*sin(bo*11.-en*37.)+.4*sin(bo*23.+en*60.))*.0016*cos(en);
          vec3 c=texture2D(uKusak,vec2(.5+en/3.14159265+dal,.5)).rgb;
          // kuzey kutbundaki altıgen fırtına
          float kr=1.5708-en; float al=cos(3.14159265/6.)/cos(mod(bo,3.14159265/3.)-3.14159265/6.);
          float h=kr/(.225*al); c=mix(c,c*vec3(.84,.88,.90),1.-smoothstep(.93,1.,h)); c*=1.+.22*exp(-pow((h-1.)*16.,2.))*step(0.,n.y);
          c*=1.-.45*exp(-kr*kr*900.);
          float nl=dot(n,uL); float isik=smoothstep(-.06,1.,nl)*1.12;
          if(uL.y*vO.y<0.){ float t=-vO.y/uL.y; vec4 q=halka(length(vO.xz+uL.xz*t)); isik*=1.-q.a*.78; }
          float ken=pow(max(dot(n,g),0.),.42);
          c*=(isik+.035)*mix(.55,1.,ken);
          gl_FragColor=vec4(c,1.);
        }`,
    }));
    const hg = new THREE.RingGeometry(IC, DIS, 192, 1); hg.rotateX(-Math.PI / 2);
    this.halka = new THREE.Mesh(hg, new THREE.ShaderMaterial({
      uniforms: this.u, vertexShader: VS, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      fragmentShader: `${ORT}
        void main(){ vec4 c=halka(length(vO.xz)); if(c.a<.004) discard;
          float b=dot(vO,uL), q=b*b-dot(vO,vO)+1.; float golge=b<0.?smoothstep(-.015,.03,q):0.;
          // ışık gelmeyen yüzünden bakınca halka, içinden süzülen ışıkla sönük görünür
          float ayni=uL.y*vG.y>0.?1.:mix(.55,.22,c.a);
          c.rgb*=(.30+.80*pow(abs(uL.y),.35))*ayni*(1.-golge*.94);
          gl_FragColor=c; }`,
    }));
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
