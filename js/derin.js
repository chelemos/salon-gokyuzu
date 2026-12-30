// Derin uzay: Hubble ve Webb görüntüleri, gökteki gerçek yerlerinde (J2000 sağ açıklık, dik açıklık; derece).
// Hak satırları görüntü dosyalarına gömülü özgün metindir, değiştirilmez.
// Görüntüler görülsün diye gerçek boylarından çok büyük çizilir. Kaynak: ESA/Hubble ve ESA/Webb (CC BY 4.0).
import * as THREE from 'three';
import { birim } from './gok.js';
import { gokYazisi, UZAK } from './sahne.js';
import { buyukDoku } from './buyukdoku.js';
import { Levha, levhaOnayli, dokudanYaz } from './katman.js';
/** Büyük resimlerin gerçek boyutu (araclar/derin_hazirla.py): dosyalar 256'nın ve 512'nin katına siyahla tamamlanmıştır. */
const BOY = { antenler: [3915, 3885], atbasi: [2704, 2826], derin: [4096, 4096], firildak: [4096, 3202], girdap: [4096, 2843], guneyhalka: [4096, 3815], halka: [3179, 3179], karina: [4096, 2372], kelebek: [3514, 4096], ngc1275: [4096, 3174], ngc602: [3749, 3659], orion: [4096, 4096], sombrero: [4096, 2295], stephan: [4096, 3927], sutunlar: [3927, 4096], tarantula: [3868, 3952], webbderin: [4014, 4096], yengec: [3864, 3864] };
const BUYUT = [1, 1.6, 2.5];
const H = 'Hubble', W = 'James Webb';
export const DERIN = [
  ['orion', 'Avcı Bulutsusu', 83.82, -5.39, H, 'Avcı takımyıldızında, yaklaşık 1.350 ışık yılı uzakta dev bir yıldız doğumevi. Karanlık bir gecede çıplak gözle, Avcı\'nın kılıcında soluk bir leke olarak görülür. İçinde binlerce genç yıldız var.', 'NASA, ESA, M. Robberto (Space Telescope Science Institute/ESA) and the Hubble Space Telescope Orion Treasury Project Team'],
  ['yengec', 'Yengeç Bulutsusu', 83.63, 22.01, H, '1054 yılında Çinli gökbilimciler gündüz bile görünen yeni bir yıldız yazdı. Patlayan o yıldızdan geriye bu bulutsu kaldı. Ortasında saniyede yaklaşık otuz kez dönen bir nötron yıldızı var. Uzaklığı yaklaşık 6.500 ışık yılı.', 'NASA, ESA and Allison Loll/Jeff Hester (Arizona State University). Acknowledgement: Davide De Martin (ESA/Hubble)'],
  ['sutunlar', 'Yaratılış Sütunları', 274.70, -13.81, H, 'Kartal Bulutsusu\'nun içinde, birkaç ışık yılı boyunda gaz ve toz sütunları. İçlerinde yeni yıldızlar oluşuyor. Yakındaki genç yıldızların ışınımı sütunları yavaş yavaş aşındırıyor. Uzaklığı yaklaşık 6.500 ışık yılı.', 'NASA, ESA/Hubble and the Hubble Heritage Team'],
  ['girdap', 'Girdap Gökadası', 202.47, 47.20, H, 'Kolları çok belirgin bir sarmal gökada. Kolunun ucundaki küçük komşusunun çekimi, kollarını belirginleştiriyor. Uzaklığı yaklaşık 30 milyon ışık yılı.', 'NASA, ESA, S. Beckwith (STScI), and The Hubble Heritage Team (STScI/AURA)'],
  ['kelebek', 'Kelebek Bulutsusu', 258.44, -37.10, H, 'Ömrünün sonundaki bir yıldızın uzaya savurduğu gaz. Kanat gibi görünen iki kol, saatte yüz binlerce kilometre hızla yayılıyor. Ortasındaki yıldız, bilinen en sıcak yıldızlardan biri.', 'NASA, ESA and the Hubble SM4 ERO Team'],
  ['halka', 'Halka Bulutsusu', 283.40, 33.03, H, 'Güneş\'e benzer bir yıldızın son evresi: dış katmanlarını bıraktı, ortasında küçük ve sıcak bir beyaz cüce kaldı. Çalgı takımyıldızında, yaklaşık 2.000 ışık yılı uzakta.', 'NASA, ESA, and C. Robert O’Dell (Vanderbilt University)'],
  ['sombrero', 'Sombrero Gökadası', 189.998, -11.62, H, 'Neredeyse yandan gördüğümüz bir gökada. Kenarındaki koyu şerit, yıldızların önünü kesen toz. Merkezinde Güneş\'in yaklaşık bir milyar katı kütlede bir kara delik var. Uzaklığı yaklaşık 30 milyon ışık yılı.', 'NASA/ESA and The Hubble Heritage Team (STScI/AURA)'],
  ['firildak', 'Fırıldak Gökadası', 210.80, 54.35, H, 'Büyük Ayı\'nın yakınında, tam karşıdan gördüğümüz bir sarmal gökada. Çapı Samanyolu\'nunkinden büyük, yaklaşık 170 bin ışık yılı. Uzaklığı 20 milyon ışık yılından fazla.', 'Image: European Space Agency & NASA Acknowledgements: Project Investigators for the original Hubble data: K.D. Kuntz (GSFC), F. Bresolin (University of Hawaii), J. Trauger (JPL), J. Mould (NOAO), and Y.-H. Chu (University of Illinois, Urbana) Image processing: Davide De Martin (ESA/Hubble) CFHT image: Canada-France-Hawaii Telescope/J.-C. Cuillandre/Coelum NOAO image: George Jacoby, Bruce Bohannan, Mark Hanna/NOAO/AURA/NSF'],
  ['atbasi', 'Atbaşı Bulutsusu', 85.25, -2.46, H, 'Avcı Kuşağı\'nın hemen altında, at başına benzeyen yoğun bir toz ve gaz bulutu. Bu görüntü kızılötesi ışıkla çekildi; bu yüzden toz yarı saydam görünüyor.', 'NASA, ESA, and the Hubble Heritage Team (AURA/STScI)'],
  ['antenler', 'Çarpışan Gökadalar', 180.47, -18.87, H, 'Anten Gökadaları: iki sarmal gökada yüz milyonlarca yıldır iç içe geçiyor. Çarpışma, gaz bulutlarını sıkıştırıp milyarlarca yeni yıldız doğuruyor. Samanyolu ile Andromeda da milyarlarca yıl sonra böyle birleşebilir.', 'NASA, ESA, and the Hubble Heritage Team (STScI/AURA)-ESA/Hubble Collaboration. Acknowledgement: B. Whitmore (Space Telescope Science Institute) and James Long (ESA/Hubble)'],
  ['tarantula', 'Tarantula Bulutsusu', 84.68, -69.10, H, 'Büyük Macellan Bulutu adlı komşu gökadada, yakın çevremizdeki en etkin yıldız doğum bölgelerinden biri. Uzaklığı yaklaşık 160 bin ışık yılı. Türkiye\'den görünmez.', 'NASA, ESA'],
  ['derin', 'Hubble Ultra Derin Alan', 53.16, -27.79, H, 'Hubble gökte boş görünen küçücük bir noktaya günlerce baktı ve yaklaşık on bin gökada buldu. En uzaktakilerin ışığı bize ulaşmak için on üç milyar yıla yakın yol aldı.', 'NASA, ESA, and S. Beckwith (STScI) and the HUDF Team'],
  ['ngc602', 'NGC 602', 22.40, -73.56, H, 'Küçük Macellan Bulutu\'nun kenarında genç bir yıldız kümesi. Yıldızların ışığı, çevrelerindeki gaz ve tozda bir oyuk açmış. Uzaklığı yaklaşık 200 bin ışık yılı.', 'NASA, ESA and the Hubble Heritage Team (STScI/AURA)-ESA/Hubble Collaboration'],
  ['ngc1275', 'Kahraman A Gökadası', 49.95, 41.51, H, 'Kahraman gökada kümesinin merkezindeki dev gökada. Ortasındaki kara deliğin itelediği gaz, on binlerce ışık yılı uzunluğunda ince iplikler oluşturuyor. Uzaklığı 230 milyon ışık yılı kadar.', 'NASA, ESA and Andy Fabian (University of Cambridge, UK)'],
  ['karina', 'Kozmik Uçurumlar', 159.30, -58.62, W, 'Karina Bulutsusu\'nda bir yıldız doğum bölgesinin kenarı. En yüksek tepeler yaklaşık yedi ışık yılı boyunda. James Webb teleskobunun ilk görüntülerinden biri.', 'NASA, ESA, CSA, and STScI'],
  ['guneyhalka', 'Güney Halka Bulutsusu', 151.76, -40.44, W, 'Ölmekte olan bir yıldızın binlerce yıl boyunca bıraktığı gaz ve toz katmanları. Ortasında birbirinin çevresinde dönen yıldızlar var. Uzaklığı yaklaşık 2.000 ışık yılı.', 'NASA, ESA, CSA, STScI, and the Webb ERO Production Team'],
  ['stephan', 'Stephan Beşlisi', 339.01, 33.96, W, 'Beş gökada yan yana görünüyor. Dördü birbirine çok yakın ve çarpışıyor; biri ise aslında bize çok daha yakın. Dörtlünün uzaklığı yaklaşık 290 milyon ışık yılı.', 'NASA, ESA, CSA, and STScI'],
  ['webbderin', 'Webb\'in İlk Derin Alanı', 110.83, -73.45, W, 'Ortadaki gökada kümesinin çekimi, arkasındaki gökadaların ışığını büküp büyütüyor: yay gibi görünenler bunlar. Kümenin ışığı yaklaşık 4,6 milyar yıl önce yola çıktı.', 'NASA, ESA, CSA, and STScI'],
].map(([k, ad, ra, dec, kim, metin, hak], i) => ({ tur: 'derin', id: 'dr:' + k, k, ad, ra, dec, kim, metin, hak, i, j: birim(ra, dec) }));

export class Derin {
  constructor(renderer) {
    this.renderer = renderer; this.kok = new THREE.Group(); this.kok.visible = false; this.acik = null;
    this.u = { uDoku: { value: null } };
    for (const d of DERIN) {
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uDoku: this.u.uDoku, uK: { value: new THREE.Vector2(d.i % 6, 2 - Math.floor(d.i / 6)) } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'uniform sampler2D uDoku; uniform vec2 uK; varying vec2 vUv; void main(){ vec3 c=texture2D(uDoku,(vUv*.98+.01+uK)/vec2(6.,3.)).rgb; float r=length(vUv-.5)*2.; float h=smoothstep(.93,.96,r)*(1.-smoothstep(.97,1.,r)); gl_FragColor=vec4(c*(1.-smoothstep(.82,.95,r))+vec3(.55,.75,1.)*h*.8,1.); }' });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m); p.position.copy(d.j).multiplyScalar(UZAK * 0.97); p.scale.setScalar(UZAK * 0.062); p.up.set(0, 0, 1); p.lookAt(0, 0, 0); p.renderOrder = 6; p.frustumCulled = false;
      const y = gokYazisi(d.ad, 1.25, { renk: '#a8d8ff' }); y.position.copy(birim(d.ra, d.dec + (d.k === 'atbasi' ? 2.6 : -2.6))).multiplyScalar(UZAK * 0.97); y.material.uniforms.uSaydam.value = 0.85;
      this.kok.add(p, y);
    }
    // seçilince önünde açılan büyük görüntü
    this.tablo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, uniforms: { uDoku: { value: null }, uA: { value: 0 }, uPay: { value: new THREE.Vector2(1, 1) } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform sampler2D uDoku; uniform float uA; uniform vec2 uPay; varying vec2 vUv; void main(){ vec2 k=smoothstep(vec2(0.),vec2(.05),vUv)*smoothstep(vec2(0.),vec2(.05),1.-vUv); gl_FragColor=vec4(texture2D(uDoku,vUv*uPay+vec2(0.,1.-uPay.y),-.4).rgb,k.x*k.y*uA); }' }));
    this.tablo.renderOrder = 14; this.tablo.visible = false; this.levha = new Levha(renderer, 1, 'graphics-optimized'); this.resim = this.tablo.material;
    // görüntü ayrı katmandan gelirken (katman.js) sahnede yeri aynı yumuşak kenarlarla oyulur
    this.delik = new THREE.ShaderMaterial({ transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: this.resim.uniforms, vertexShader: this.resim.vertexShader,
      fragmentShader: 'uniform float uA; varying vec2 vUv; void main(){ vec2 k=smoothstep(vec2(0.),vec2(.05),vUv)*smoothstep(vec2(0.),vec2(.05),1.-vUv); gl_FragColor=vec4(0.,0.,0.,k.x*k.y*uA); }' });
  }
  async doku(ad) { const c = await fetch(`derin/${ad}.webp`); if (!c.ok) throw new Error('görüntü ' + c.status); const t = new THREE.Texture(await createImageBitmap(await c.blob(), { imageOrientation: 'flipY', colorSpaceConversion: 'none' })); t.flipY = false; t.anisotropy = 8; t.needsUpdate = true; return t; }
  async yukle() { this.u.uDoku.value ??= await this.doku('kucuk'); }
  async goster(d, bas, basYon) {
    this.kapat(); this.acik = d; const t = await this.doku(d.k).catch(() => null); if (!t) return; if (this.acik !== d) { t.dispose(); return; }
    const o = t.image.width / t.image.height, b = 2.3, m = this.tablo; m.material.uniforms.uDoku.value = t; m.material.uniforms.uA.value = 0; m.material.uniforms.uPay.value.set(1, 1); this.en0 = b * Math.min(1.35, Math.sqrt(o)); this.oran = o; this.boyK = 0; this.boySimdi = 1; m.scale.set(this.en0, this.en0 / o, 1);
    const f = basYon.clone().setY(0); if (f.lengthSq() < 0.01) f.set(0, 0, -1); m.position.copy(bas).addScaledVector(f.normalize(), 2.7); m.position.y += 0.15; m.lookAt(bas); m.visible = true;
    // büyüğü arkadan gelir; gelmezse küçüğü kalır
    const [w, h] = BOY[d.k], W = Math.ceil(w / 256) * 256, B = Math.ceil(h / 512) * 512;
    this.yukleniyor = (this.yukleniyor ?? 0) + 1; buyukDoku(this.renderer, 'derin/' + d.k, B / 512, 4096).finally(() => { this.yukleniyor--; }).then((n) => { if (!n) return; const q = m.material.uniforms; if (this.acik !== d || q.uDoku.value !== t) { n.dispose(); return; } n.wrapS = THREE.ClampToEdgeWrapping; q.uDoku.value = n; q.uPay.value.set(w / W, h / B); t.dispose(); t.image.close?.(); }, (e) => console.warn('büyük görüntü', e.message));
  }
  /** Üç boy: önünde bir tablo, geniş bir pencere, görüşü dolduran bir duvar. */
  buyut() { this.boyK = (this.boyK + 1) % BUYUT.length; }
  get enBuyuk() { return this.boyK === BUYUT.length - 1; }
  kapat() { this.acik = null; this.levha?.kapat(); this.tablo.material = this.resim; const u = this.tablo.material.uniforms; this.tablo.visible = false; if (u.uDoku.value) { u.uDoku.value.dispose(); u.uDoku.value.image?.close?.(); u.uDoku.value = null; } }
  adim(dt) { const u = this.tablo.material.uniforms.uA; u.value = Math.min(1, u.value + dt * 1.6); if (this.tablo.visible) { const f = BUYUT[this.boyK] - this.boySimdi; this.boySimdi = Math.abs(f) < 0.004 ? BUYUT[this.boyK] : this.boySimdi + f * Math.min(1, dt * 5); const e = this.en0 * this.boySimdi; this.tablo.scale.set(e, e / this.oran, 1); } }
  /** Gözlükte her karede: büyük görüntü indiyse onu gözlük tek örneklemeyle çizer. İki küçük boyda yarı ölçü yeter, yıldızlar titreşmez. */
  katmanAdim(oda) {
    const m = this.tablo, t = this.resim.uniforms.uDoku.value, b = this.acik && t?.isCompressedTexture ? BOY[this.acik.k] : null, kat = this.enBuyuk ? 1 : 2, gx = b ? Math.floor(b[0] / kat) : 0, gy = b ? Math.floor(b[1] / kat) : 0;
    if (!b && this.levha.l) this.levha.kapat(); this.levha.adim(!!b && m.visible && levhaOnayli() && !oda, m, m.scale.x, m.scale.y, gx, gy, t?.id, (s) => dokudanYaz(this.renderer, s, t, this.resim.uniforms.uPay.value, gx, gy, kat)); const g = this.levha.gorunur ? this.delik : this.resim; if (m.material !== g) m.material = g;
  }
  bul(yon, mw) { let en = null, m = 2.3; const v = new THREE.Vector3(); for (const d of DERIN) { const a = v.copy(d.j).transformDirection(mw).angleTo(yon) * 57.2958; if (a < m) { m = a; en = d; } } return en; }
}
