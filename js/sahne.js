// Gökyüzü sahnesi: açılan tavan, yıldızlar, Samanyolu, takımyıldızlar, Güneş, Ay, gezegenler.
//
// "Açılan tavan": her gök noktası, gözden çıkan ışın tavandaki açıklıktan geçiyorsa görünür. Işın her göz için ayrı
// hesaplandığından delik gerçekten tavan yüksekliğinde durur; yürüyünce kenarından başka yıldızlar görünür.
import * as THREE from 'three';
import { GEZEGENLER, birim } from './gok.js';
import { KUM } from './netlik.js';

export const UZAK = 60;   // gök kubbenin yarıçapı (m); hep başın çevresinde, yani sonsuzda gibi
const D = Math.PI / 180;

export const ortak = {
  uMerkez: { value: new THREE.Vector3(0, 2.6, 0) },  // açıklığın ortası, y = tavan
  uYaricap: { value: 0 },
  uAcik: { value: 0 },    // 0 tavan deliği, 1 ufka kadar bütün gök
  uOda: { value: 0 },     // 0 oda görünür, 1 oda tamamen kaybolur (yer de kararır)
  uUzay: { value: 0 },   // 1 uzay/yeryüzü kipi: ufuk ve tavan yok, yıldızlar her yönde
  uDerin: { value: 0 },  // 1 gezegenler arasında: gözle görülmeyen sönük yıldızlar da çizilir
  uYildiz: { value: 1 }, // yıldızların parlaklığı: Ay'da gündüz kısılır, Mars'ta gündüz söner
  uZaman: { value: 0 },
  uNokta: { value: 900 }, // 1 radyanın piksel karşılığı
};
const DELIK = /* glsl */ `
uniform vec3 uMerkez; uniform float uYaricap, uAcik, uOda, uUzay, uYildiz;
float delik(vec3 goz, vec3 d) {
  if (uUzay > 0.5) return 1.0;
  float ufuk = smoothstep(-0.002, 0.02, d.y);
  float m = 0.0;
  if (d.y > 0.0005 && uMerkez.y > goz.y) {
    vec2 p = goz.xz + d.xz * ((uMerkez.y - goz.y) / d.y);
    m = 1.0 - smoothstep(uYaricap - 0.012, uYaricap, distance(p, uMerkez.xz));
    if (uYaricap <= 0.001) m = 0.0;
  } else if (d.y > 0.0005) m = step(distance(goz.xz, uMerkez.xz), uYaricap);
  // "bütün gök": açıklık tepeden ufka doğru büyür
  float acilma = smoothstep(1.0 - uAcik * 1.06, 1.04 - uAcik * 1.06, d.y + 0.02) * step(0.001, uAcik);
  return max(m, acilma) * ufuk;
}`;
/** JS karşılığı: ışın bu göğü görüyor mu? */
export function gorunur(goz, d) {
  if (ortak.uUzay.value > 0.5) return true;
  if (d.y < 0.005) return false;
  if (ortak.uAcik.value > 0.95) return true;
  const t = (ortak.uMerkez.value.y - goz.y) / d.y;
  return t > 0 && Math.hypot(goz.x + d.x * t - ortak.uMerkez.value.x, goz.z + d.z * t - ortak.uMerkez.value.z) < ortak.uYaricap.value;
}

const malz = (ek) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, ...ek,
  uniforms: { ...ortak, ...(ek.uniforms ?? {}) } });

function samanyoluDokusu(veri) {
  const G = 2048, Y = 1024, c = document.createElement('canvas');
  c.width = G; c.height = Y;
  const x0 = c.getContext('2d');
  x0.fillStyle = '#000'; x0.fillRect(0, 0, G, Y);
  const guc = [0.16, 0.16, 0.17, 0.2, 0.22];
  // Safari tuval bulanıklığını desteklemez: orada katman küçük çizilip yumuşatılarak büyütülür
  const bulanik = 'filter' in CanvasRenderingContext2D.prototype, asil = x0;
  veri.forEach((s, i) => {
    let x = asil, kc = null;
    if (!bulanik) { kc = document.createElement('canvas'); kc.width = G / 16; kc.height = Y / 16; x = kc.getContext('2d'); x.scale(1 / 16, 1 / 16); }
    else x.filter = `blur(${[9, 7, 6, 5, 4][i]}px)`;
    x.fillStyle = `rgba(${[200, 210, 222, 235, 250][i]},${[208, 214, 220, 226, 235][i]},${[255, 248, 238, 226, 215][i]},${guc[i]})`;
    x.beginPath();
    for (const p of s.poligon) {
      // sağ açıklığı kesintisiz yap; bütün göğü dolanan halkayı kutba kapat (iki halka "evenodd" ile kuşak olur)
      const n = [[...p[0]]];
      for (let k = 1; k < p.length; k++) {
        let r = p[k][0]; const o = n[k - 1][0];
        r += Math.round((o - r) / 360) * 360;
        n.push([r, p[k][1]]);
      }
      const bas = n[0], son = n[n.length - 1];
      if (Math.abs(son[0] - bas[0]) > 180) {
        const kapanis = bas[0] + Math.sign(son[0] - bas[0]) * 360;
        n.push([kapanis, bas[1]], [kapanis, -100], [bas[0], -100]);
      }
      for (const k of [-720, -360, 0, 360, 720]) {
        // dolanan halkanın kopyaları yan yana gelir, üst üste binmez
        n.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](((q[0] + k) / 360) * G, ((90 - q[1]) / 180) * Y));
        x.closePath();
      }
    }
    x.fill('evenodd');
    if (kc) { asil.imageSmoothingQuality = 'high'; asil.drawImage(kc, 0, 0, G, Y); }
  });
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return t;
}

/** Yazıdan sprite (ad, yön harfi). */
export function yazi(metin, { boy = 64, renk = '#cfe0ff', kalin = 500 } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const yt = `${kalin} ${boy}px system-ui, "Segoe UI", Roboto, sans-serif`;
  x.font = yt;
  c.width = Math.ceil(x.measureText(metin).width) + 28; c.height = Math.ceil(boy * 1.5);
  x.font = yt; x.textBaseline = 'middle'; x.fillStyle = renk;
  x.shadowColor = 'rgba(0,8,30,.95)'; x.shadowBlur = 10;
  x.fillText(metin, 14, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return { doku: t, oran: c.width / c.height };
}
export function gokYazisi(metin, derece, ayar) {
  const y = yazi(metin, ayar);
  y.doku.colorSpace = THREE.NoColorSpace;   // gök malzemeleri ekran değerini doğrudan yazar
  const m = malz({
    uniforms: { uDoku: { value: y.doku }, uSaydam: { value: 1 }, uBoy: { value: new THREE.Vector2(derece * D * UZAK * y.oran, derece * D * UZAK) } },
    // başın dönüşüyle yatmasın: yazının üstü hep tepeye bakar
    vertexShader: `uniform vec2 uBoy; varying vec2 vUv; varying vec3 vP;
      void main(){ vUv=uv; vec3 p=(modelMatrix*vec4(0.,0.,0.,1.)).xyz; vec3 n=normalize(p-cameraPosition);
      vec3 u=abs(n.y)>.995?vec3(0.,0.,-1.):vec3(0.,1.,0.); vec3 s=normalize(cross(n,u)); vec3 y=cross(s,n);
      p+=s*position.x*uBoy.x+y*position.y*uBoy.y; vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `${DELIK} uniform sampler2D uDoku; uniform float uSaydam; varying vec2 vUv; varying vec3 vP;
      void main(){ vec4 c=texture2D(uDoku,vUv,-.5); c.a*=uSaydam*delik(cameraPosition,normalize(vP-cameraPosition)); if(c.a<.01)discard; gl_FragColor=c; }`,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  o.frustumCulled = false; o.renderOrder = 8;
  return o;
}

export class Sahne {
  constructor(gok) {
    this.gok = gok;
    this.kok = new THREE.Group();       // başla birlikte gelir, kuzeye göre döner
    this.yildizG = new THREE.Group();   // J2000 -> dünya
    this.yildizG.matrixAutoUpdate = false;
    this.kok.add(this.yildizG);
    this.oda = new THREE.Group();       // odada sabit duran parçalar (tavan kenarı)
    this.kurKubbe(); this.kurYildiz(); this.kurTakim(); this.kurCisimler(); this.kurYonler(); this.kurTavan();
  }

  kurKubbe() {
    const m = malz({
      side: THREE.BackSide,
      uniforms: { uSaman: { value: samanyoluDokusu(this.gok.samanyolu) }, uGercekS: { value: null }, uGs: { value: 0 }, uS8: { value: null }, uS8k: { value: 0 }, uTers: { value: new THREE.Matrix3() } },
      vertexShader: `varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: `${DELIK} uniform sampler2D uSaman,uGercekS,uS8; uniform float uGs,uS8k; uniform mat3 uTers; varying vec3 vP;
        void main(){
          vec3 d=normalize(vP-cameraPosition); float a=delik(cameraPosition,d);
          vec3 yer=vec3(.012,.014,.02)*smoothstep(-1.,0.,d.y);
          a=max(a,uOda);
          if(a<.003) discard;
          vec3 j=uTers*d; float ra=atan(j.y,j.x)/6.2831853; 
          vec2 u=vec2(ra,.5+asin(clamp(j.z,-1.,1.))/3.14159265);
          // uGs: gerçek Samanyolu görüntüsü (NASA) geldiyse çizim yerine o; sağ açıklık sola doğru artar, orta 0 saat
          vec2 w=vec2(.5-ra,u.y); vec3 k=max(textureLod(uGercekS,w,0.).rgb,0.);
          // uS8k: renk 2048'lik görüntüden, ayrıntı 8192 x 4096 parlaklıktan (karekökü saklı)
          if(uS8k>0.){ float l=textureLod(uS8,w,0.).r; k*=mix(1.,min(l*l/max(dot(k,vec3(.3333)),.006),4.),uS8k); }
          vec3 s=uGs<.5?textureLod(uSaman,u,0.).rgb:sqrt(k)*(uUzay>.5?1.:.86);
          vec3 g=mix(vec3(.060,.085,.165),vec3(.018,.028,.070),smoothstep(0.,.7,d.y))+s*s*vec3(.78,.80,.90);
          g+=${KUM}; if(uUzay>.5) gl_FragColor=vec4(vec3(.006,.008,.018)*uYildiz+s*s*vec3(.95,.97,1.08)*uYildiz*uYildiz+${KUM},1.);
          else gl_FragColor=vec4(d.y>0.?g:mix(g,yer,smoothstep(0.,-.02,d.y)),a);
        }`,
    });
    this.kubbe = new THREE.Mesh(new THREE.SphereGeometry(UZAK * 1.2, 48, 32), m);
    this.kucukSaman().catch(() => {});
    this.kubbe.renderOrder = 0; this.kubbe.frustumCulled = false;
    this.kok.add(this.kubbe);
  }

  /** Samanyolu'nun küçük, renkli görüntüsü; inmediyse sonraki çağrıda yeniden istenir */
  kucukSaman() { return (this.samanSoz ??= new THREE.TextureLoader().loadAsync('gezegen/samanyolu.webp').then((t) => { const u = this.kubbe.material.uniforms; t.wrapS = THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; u.uGercekS.value = t; u.uGs.value = 1; }, () => { this.samanSoz = null; throw new Error('samanyolu.webp inmedi'); })); }
  /** Samanyolu'nun 8192 x 4096 parlaklığı: dört şerit, arada soluklanarak (kare takılmasın). Sıkıştırılmaz: karanlık gökte kare kare iz bırakır. */
  async samanyolu8(renderer) {
    if (this.s8 || renderer.capabilities.maxTextureSize < 8192) return; const no = (this.s8 = this.s8no = (this.s8no ?? 0) + 1); this.yukleniyor = (this.yukleniyor ?? 0) + 1; let t;
    try {
      await this.kucukSaman(); if (no !== this.s8) return;
      t = new THREE.DataTexture(null, 8192, 4096, THREE.RedFormat); const u = this.kubbe.material.uniforms; t.source.dataReady = false; t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; let hazir = false;
      for (let i = 0; i < 4; i++) {
        const c = await fetch(`gezegen/samanyolu-8k/${i}.webp`); if (!c.ok) throw new Error('samanyolu ' + c.status);
        const b = await createImageBitmap(await c.blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none' }), p = new THREE.Texture(b); p.flipY = false; p.format = THREE.RedFormat; p.generateMipmaps = false; p.minFilter = THREE.LinearFilter;
        if (no !== this.s8) { b.close(); t.dispose(); return; } if (!hazir) { renderer.initTexture(t); hazir = true; } renderer.copyTextureToTexture(p, t, null, new THREE.Vector2(0, (3 - i) * 1024)); p.dispose(); b.close(); await new Promise((r) => setTimeout(r, 250)); if (no !== this.s8) { t.dispose(); return; }
      }
      u.uS8.value = t; u.uS8k.value = 0.01;
    } catch (e) { t?.dispose(); console.warn('8K Samanyolu', e.message); setTimeout(() => { if (no === this.s8) this.s8 = 0; }, 30000); } finally { this.yukleniyor--; }
  }
  /** ekran kartının belleği sıfırlandı: 8K parlaklık yeniden iner, o ana kadar küçüğü görünür */
  tazele(renderer) { const u = this.kubbe.material.uniforms, vardi = this.s8; u.uS8k.value = 0; u.uS8.value?.dispose(); u.uS8.value = null; this.s8 = 0; if (vardi) this.samanyolu8(renderer); }
  /** 6,5-8,2 kadir arası yıldızlar (HYG): yalnız uzayda; ilk çıkışta iner. */
  async sonukYildiz() {
    if (this.sonuk !== undefined) return; this.sonuk = null;
    try {
      const c = await fetch('veri/sonuk.bin'); if (!c.ok) throw new Error('' + c.status); const b = await c.arrayBuffer(), n = b.byteLength / 6, ra = new Uint16Array(b, 0, n), de = new Int16Array(b, n * 2, n), m = new Uint8Array(b, n * 4, n), ci = new Uint8Array(b, n * 5, n);
      this.sonuk = this.noktalar(n, (i) => [ra[i] / 65535 * 360, de[i] / 32767 * 90, 6 + m[i] / 100, ci[i] / 100 - 0.4]); this.sonuk.visible = false;
    } catch (e) { this.sonuk = undefined; console.warn('sönük yıldızlar', e.message); }
  }
  kurYildiz() {
    const Y = this.gok.yildiz; this.noktalar(Y.length, (i) => Y[i]);
    this.adli = Y.filter((s) => s[7] && s[2] < 3.2).map((s) => this.yildizOge(s));
  }
  yildizOge(s) { return { tur: 'yildiz', id: 'y:' + s[8], ad: s[7], j: birim(s[0], s[1]), s }; }
  noktalar(n, al) {
    const p = new Float32Array(n * 3), r = new Float32Array(n * 3), k = new Float32Array(n), c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const s = al(i);
      birim(s[0], s[1]).multiplyScalar(UZAK).toArray(p, i * 3);
      // B-V renginden yaklaşık renk
      const bv = THREE.MathUtils.clamp(s[3] ?? 0.5, -0.3, 1.9);
      if (bv < 0.4) c.setRGB(0.68 + (bv + 0.3) * 0.45, 0.80 + (bv + 0.3) * 0.28, 1);
      else c.setRGB(1, 1 - (bv - 0.4) * 0.27, 1 - (bv - 0.4) * 0.48);
      c.toArray(r, i * 3); k[i] = s[2];
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('renk', new THREE.BufferAttribute(r, 3));
    g.setAttribute('kadir', new THREE.BufferAttribute(k, 1));
    const m = this.noktaMalz ??= malz({
      blending: THREE.AdditiveBlending,
      vertexShader: `${DELIK} uniform float uNokta,uZaman; attribute vec3 renk; attribute float kadir; varying vec3 vR; varying float vA;
        void main(){ vec4 p=modelMatrix*vec4(position,1.); vec3 d=normalize(p.xyz-cameraPosition);
          float isik=pow(10.,-.4*(kadir-1.)); float b=clamp(.0030+.0088*pow(isik,.34),.0,.022);
          float px=b*uNokta; float en=max(px,3.);
          // ufka yakın yıldızlar daha çok kırpışır
          float kirp=uUzay>.5?1.:1.-.28*(1.-smoothstep(.1,.7,d.y))*(.5+.5*sin(uZaman*(5.+fract(position.x*7.)*6.)+position.y*40.));
          vA=delik(cameraPosition,d)*clamp(.42+.80*pow(isik,.36),0.,1.)*exp(-.75*max(kadir-6.3,0.))*min(1.,.45+.75*px*px/(en*en))*kirp*max(uUzay,smoothstep(0.,.12,d.y))*uYildiz;
          vR=renk; gl_PointSize=en; gl_Position=projectionMatrix*viewMatrix*p; if(vA<.004) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: `varying vec3 vR; varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.;
          float a=exp(-r*r*6.)*1.3+exp(-r*r*40.); a*=1.-smoothstep(.8,1.,r); vec3 c=mix(vR,vec3(1.),exp(-r*r*26.)*.7);
          gl_FragColor=vec4(c,min(a,1.)*vA); }`,
    });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 2;
    this.yildizG.add(o); return o;
  }

  kurTakim() {
    this.takimAdlari = [];
    const p = [], no = [], u = [], ix = [];
    this.gok.takim.forEach((k, ti) => {
      k.ti = ti; k.nokta = [];
      for (const h of k.hat) for (let i = 1; i < h.length; i++) {
        const a = birim(...h[i - 1]), b = birim(...h[i]);
        // yıldızlara değmesin diye uçlardan kısalt
        const aci = a.angleTo(b), pay = Math.min(0.012 / aci, 0.3);
        const a2 = a.clone().lerp(b, pay).normalize(), b2 = b.clone().lerp(a, pay).normalize();
        const yan = a2.clone().cross(b2).normalize().multiplyScalar(0.0011);
        for (let q = 0; q <= 6; q++) k.nokta.push(a.clone().lerp(b, q / 6).normalize());
        const t = p.length / 3;
        for (const [v, s] of [[a2, 1], [a2, -1], [b2, 1], [b2, -1]]) {
          v.clone().addScaledVector(yan, s).multiplyScalar(UZAK).toArray(p, p.length); no.push(ti); u.push(s);
        }
        ix.push(t, t + 1, t + 2, t + 2, t + 1, t + 3);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setAttribute('no', new THREE.Float32BufferAttribute(no, 1));
    g.setAttribute('kenar', new THREE.Float32BufferAttribute(u, 1));
    g.setIndex(ix);
    this.takimMalz = malz({
      side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      uniforms: { uSecili: { value: -1 }, uHepsi: { value: 0.34 } },
      vertexShader: `attribute float no,kenar; varying float vNo,vK; varying vec3 vP; void main(){ vNo=no; vK=kenar; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: `${DELIK} uniform float uSecili,uHepsi; varying float vNo,vK; varying vec3 vP;
        void main(){ vec3 d=normalize(vP-cameraPosition); float s=1.-step(.5,abs(vNo-uSecili));
          float a=delik(cameraPosition,d)*mix(uHepsi,1.,s)*(1.-.6*vK*vK); if(a<.004)discard;
          gl_FragColor=vec4(mix(vec3(.42,.60,1.),vec3(1.,.80,.42),s),a); }`,
    });
    const o = new THREE.Mesh(g, this.takimMalz); o.frustumCulled = false; o.renderOrder = 1;
    this.yildizG.add(o);
    for (const k of this.gok.takim) {
      if (k.rank > 1 && !['Cyg', 'Lyr', 'UMi', 'Gem', 'Cas'].includes(k.id)) continue;
      const y = gokYazisi(k.ad, 1.9, { renk: '#9db9f5' });
      y.position.copy(birim(...k.etiket[0]).multiplyScalar(UZAK * 0.99));
      y.material.uniforms.uSaydam.value = 0.7;
      this.yildizG.add(y); this.takimAdlari.push(y);
    }
  }

  kurCisimler() {
    this.cisimler = new Map();
    for (const g of GEZEGENLER) {
      const kap = new THREE.Group(); this.kok.add(kap);
      let o;
      if (g.id === 'Moon') {
        // Ay küçük bir küre; Güneş yönünden aydınlandığı için evresi kendiliğinden doğru çıkar (gerçeğinin ~3 katı boyda)
        this.ayMalz = malz({
          uniforms: { uGunes: { value: new THREE.Vector3() } },
          vertexShader: `varying vec3 vN,vP,vO; void main(){ vO=normalize(position); vN=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
          fragmentShader: `${DELIK} uniform vec3 uGunes; varying vec3 vN,vP,vO;
            float leke(vec3 p){ return sin(p.x*3.1+1.)*sin(p.y*4.3+2.)*sin(p.z*3.7)+.5*sin(p.x*7.+p.y*5.)*sin(p.z*8.+1.); }
            void main(){ vec3 n=normalize(vN); float l=smoothstep(-.04,.35,dot(n,uGunes));
              vec3 c=vec3(1.,.97,.90)*(.86-.20*smoothstep(-.1,.5,leke(vO)))*(l+.035);
              gl_FragColor=vec4(c,delik(cameraPosition,normalize(vP-cameraPosition))); }`,
        });
        o = new THREE.Mesh(new THREE.SphereGeometry(UZAK * 0.8 * D, 32, 24), this.ayMalz);
      } else {
        const gunes = g.id === 'Sun', b = (gunes ? 9 : g.boy * 1.15) * D * UZAK;
        const c = new THREE.Color(g.renk).convertLinearToSRGB();
        o = new THREE.Mesh(new THREE.PlaneGeometry(b, b), malz({
          blending: THREE.AdditiveBlending, uniforms: { uRenk: { value: c }, uCek: { value: gunes ? 0.09 : 0.16 } },
          vertexShader: `varying vec2 vUv; varying vec3 vP; void main(){ vUv=uv*2.-1.; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
          fragmentShader: `${DELIK} uniform vec3 uRenk; uniform float uCek; varying vec2 vUv; varying vec3 vP;
            void main(){ float r=length(vUv); float ic=1.-smoothstep(uCek,uCek*1.35,r); float hale=exp(-r*r*9.)*.55*(1.-smoothstep(.7,1.,r));
              gl_FragColor=vec4(mix(uRenk,vec3(1.),ic*.65),(ic+hale)*delik(cameraPosition,normalize(vP-cameraPosition))); }`,
        }));
      }
      o.renderOrder = 4; o.frustumCulled = false; kap.add(o);
      const y = gokYazisi(g.ad, 1.7, { renk: '#ffe7b8', kalin: 600 });
      y.position.y = -(g.id === 'Sun' ? 2.6 : 1.9) * D * UZAK; kap.add(y);
      this.cisimler.set(g.id, { kap, o, y, tur: 'gezegen', id: 'gz:' + g.id, ad: g.ad, gid: g.id });
    }
  }

  kurYonler() {
    this.yonler = [];
    for (const [ad, az] of [['Kuzey', 0], ['Doğu', 90], ['Güney', 180], ['Batı', 270]]) {
      const y = gokYazisi(ad, 3, { renk: '#ff9d7a', kalin: 700 });
      y.position.set(Math.sin(az * D) * UZAK, UZAK * 0.055, -Math.cos(az * D) * UZAK);
      this.kok.add(y); this.yonler.push(y);
    }
    // tavan deliğinin kenarında yön harfleri (odada, tavanda)
    this.harfler = [['K', 0], ['D', 90], ['G', 180], ['B', 270]].map(([h, az]) => {
      const y = yazi(h, { boy: 96, renk: h === 'K' ? '#ff8a66' : '#e8eefc', kalin: 700 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * y.oran, 0.16),
        new THREE.MeshBasicMaterial({ map: y.doku, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
      m.renderOrder = 11; m.userData.az = az * D; this.oda.add(m); return m;
    });
  }

  kurTavan() {
    // deliğin iç yüzü (sıva kalınlığı) ve ışıklı kenar
    const sil = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true); sil.translate(0, 0.5, 0);
    this.kesit = new THREE.Mesh(sil, new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false,
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv; void main(){ float k=pow(1.-vUv.y,1.6);
        gl_FragColor=vec4(mix(vec3(.045,.06,.11),vec3(.50,.50,.52),k),1.); 
      }`,
    }));
    this.kesit.renderOrder = 9;
    this.kenar = new THREE.Mesh(new THREE.TorusGeometry(1, 0.007, 8, 128).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#9cc4ff', transparent: true }));
    this.kenar.renderOrder = 10;
    this.oda.add(this.kesit, this.kenar);
  }

  /** Her kare: başın yeri, kuzey açısı, süreler. */
  guncelle(bas, kuzey, uzayMatris = null) {
    const salon = !uzayMatris;
    this.kok.position.copy(bas); this.kok.rotation.y = salon ? kuzey : 0;
    this.yildizG.matrix.copy(uzayMatris ?? this.gok.matris);
    this.oda.visible = salon; if (this.sonuk) this.sonuk.visible = ortak.uDerin.value > 0;
    const s8 = this.kubbe.material.uniforms.uS8k; if (s8.value > 0 && s8.value < 1) s8.value = Math.min(1, s8.value + 0.02);
    for (const y of this.yonler) y.visible = salon;
    for (const [id, c] of this.cisimler) c.kap.visible = salon && !this.gizli?.has(id);
    this.kok.updateMatrixWorld(true);
    this.kubbe.material.uniforms.uTers.value.setFromMatrix4(this.yildizG.matrixWorld).transpose();
    if (!salon) return;
    for (const [id, c] of this.cisimler) {
      const g = this.gok.cisim.get(id);
      c.kap.position.copy(g.yon).multiplyScalar(UZAK * 0.985);
      this.kaydir(c.y.position, g.yon, id === 'Sun' ? -2.6 : -1.9).sub(g.yon).multiplyScalar(UZAK * 0.985);
      if (id !== 'Moon') c.o.lookAt(bas);
    }
    this.ayMalz.uniforms.uGunes.value.copy(this.gok.cisim.get('Sun').yon).applyAxisAngle(YUKARI, kuzey);
    const R = ortak.uYaricap.value, M = ortak.uMerkez.value, g = R > 0.02 && ortak.uAcik.value < 0.5;
    this.kesit.visible = this.kenar.visible = g;
    this.kesit.position.copy(M); this.kesit.scale.set(R, 0.16, R);
    this.kenar.position.copy(M); this.kenar.scale.set(R, 1, R);
    this.harfler.forEach((h) => {
      h.visible = g && R > 0.8;
      const a = h.userData.az - kuzey;
      h.position.set(M.x + Math.sin(a) * (R + 0.16), M.y - 0.02, M.z - Math.cos(a) * (R + 0.16));
      // aşağıdan bakınca okunur, üst kenarı ortaya bakar
      h.rotation.set(Math.PI / 2, 0, 0); h.rotation.order = 'YXZ'; h.rotation.y = -a;
    });
  }

  /** Işının gösterdiği gök cismi: gezegen ya da adlı yıldız, yoksa takımyıldız. */
  bul(goz, yon) {
    if (!gorunur(goz, yon)) return null;
    let en = null, puan = Infinity;
    // en yakın olan kazanır; gezegene küçük bir öncelik
    const dene = (h, v, esik, once = 0) => { const a = v.angleTo(yon) / D; if (a < esik && a - once < puan) { puan = a - once; en = h; } };
    const v = new THREE.Vector3();
    if (!ortak.uUzay.value) for (const c of this.cisimler.values()) if (!this.gizli?.has(c.gid)) dene(c, v.copy(c.kap.position).applyQuaternion(this.kok.quaternion).normalize(), 3.5, 0.4);
    if (this.gunduz) return en;   // tutulmanın aydınlık bölümünde yıldız seçilmez (zaman.js)
    const mw = this.yildizG.matrixWorld;
    for (const y of this.adli) dene(y, v.copy(y.j).transformDirection(mw), y.s[2] < 1.6 ? 2.2 : 1.4);
    if (en) return en;
    let k0 = null; puan = 1;
    for (const k of this.gok.takim) for (const n of k.nokta) {
      const a = v.copy(n).transformDirection(mw).angleTo(yon) / D / 5;
      if (a < puan) { puan = a; k0 = k; }
    }
    return k0 && { tur: 'takim', id: 'tk:' + k0.id, ad: k0.ad, k: k0 };
  }
  /** Gök kubbede tepeye doğru (eksi: ufka doğru) derece kadar kaydırılmış yön. */
  kaydir(hedef, yon, derece) {
    const t = _t.copy(YUKARI).addScaledVector(yon, -yon.y);
    if (t.lengthSq() < 1e-6) t.set(0, 0, -1);
    return hedef.copy(yon).multiplyScalar(Math.cos(derece * D)).addScaledVector(t.normalize(), Math.sin(derece * D));
  }
  yonu(h) {
    const mw = this.yildizG.matrixWorld, v = new THREE.Vector3();
    if (h.tur === 'gezegen') return v.copy(h.kap.position).applyQuaternion(this.kok.quaternion).normalize();
    if (h.tur === 'yildiz') return v.copy(h.j).transformDirection(mw);
    return birim(...h.k.etiket[0]).transformDirection(mw);
  }
}
const YUKARI = new THREE.Vector3(0, 1, 0), _t = new THREE.Vector3();
