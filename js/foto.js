// 360 derece fotoğraflar: gerçek yerlerde çekilmiş tam küre görüntüler. Baş hep kürenin ortasındadır, yalnız dönülür.
// Alanlar: kimlik, ad, enlem, boylam, bakış yönü (fotoğrafın kaçta kaçı önde açılsın), hak satırı, nereye dönülür.
import * as THREE from 'three';
const PH = (k) => `${k} · Poly Haven · CC0`, SUT = 8, SAT = 4;
export const FOTO = [
  ['ay12', 'Ay: Apollo 12', null, 0.78, 'NASA / Apollo 12, 1969 (ayak altı ve gök tamamlandı)', 'Moon', 'Kasım 1969. İki astronot Fırtınalar Okyanusu\'na indi. Karşındaki, onları Ay\'a indiren araç; yanındaki şemsiye gibi anten, sesi ve görüntüyü Dünya\'ya yolluyordu. Ay\'da hava olmadığı için gökyüzü gündüz bile kapkara.'],
  ['ay17', 'Ay: Apollo 17', null, 0.92, 'NASA / Apollo 17, 1972 (ayak altı ve gök tamamlandı)', 'Moon', 'Aralık 1972. İnsanların Ay\'a son gidişi. Karşındaki dört tekerlekli araba, astronotların Taurus-Littrow vadisinde kilometrelerce gezmesini sağladı. Arkana dönünce göreceğin gölge, fotoğrafı çeken astronotun.'],
  ['mars', 'Mars: Jezero Krateri', null, 0.2, 'NASA / JPL-Caltech / MSSS / ASU (gök tamamlandı)', 'Mars', 'Şubat 2021. Perseverance gezgininin Mars\'a indikten birkaç gün sonra çektiği görüntü. Aşağıda gezginin kendi gövdesi, uzakta Jezero Krateri\'nin kenarı var. Burada milyarlarca yıl önce bir göl vardı.'],
  ['vlt', 'Paranal\'da gece', [-24.6275, -70.4044], 0.44, 'M. Cabral/ESO · CC BY 4.0 (aydınlatıldı)', '', 'Şili\'deki Atakama Çölü, 2.600 metre yükseklik. Büyük yapıların her birinin içinde 8,2 metre aynalı bir teleskop var. Hava çok kuru ve kent ışığı yok; Samanyolu bir kemer gibi görünüyor.'],
  ['vltic', 'Dev teleskobun içi', [-24.6275, -70.4044], 0.5, 'ESO · CC BY 4.0', '', 'Paranal\'daki dört büyük teleskoptan birinin kubbesinin içi. Aynasının çapı 8,2 metre, kalınlığı ise yalnızca 18 santimetre kadar. Biçimi bozulmasın diye alttan sürekli düzeltilir.'],
  ['lasilla', 'La Silla\'da gece', [-29.2567, -70.7377], 0.33, 'ESO/B. Tafreshi (twanight.org) · CC BY 4.0 (yolun altı tamamlandı, aydınlatıldı)', '', 'Şili\'deki La Silla Gözlemevi. Bu kubbedeki 3,6 metrelik teleskop, HARPS adlı aygıtıyla başka yıldızların çevresinde çok sayıda gezegen buldu.'],
  ['kolezyum', 'Roma: Kolezyum', [41.8902, 12.4922], 0.87, PH('Colosseum'), '', 'Yaklaşık iki bin yıllık dev gösteri alanı. Milattan sonra 80 yılında açıldı. Elli bin kadar seyirci alabildiği düşünülüyor. Bastığın taşlar da Roma döneminden kalma yol taşları.'],
  ['vatikan', 'San Pietro Meydanı', [41.9022, 12.4573], 0.3, PH('St Peters Square Night'), '', 'Dünyanın en küçük ülkesi Vatikan\'ın meydanı, gece. Ortadaki dikilitaş Mısır\'dan getirildi. Çevredeki sütun sıralarını 17. yüzyılda Bernini tasarladı.'],
  ['venedik', 'Venedik: San Marco', [45.4340, 12.3388], 0.55, PH('Piazza San Marco'), '', 'Suyun üstüne kurulu kentin ana meydanı. Ortadaki kule yaklaşık 99 metre; 1902\'de çöktü ve aynısı yeniden yapıldı. Deniz yükselince meydan bazen su altında kalır.'],
  ['gunbatimi', 'Venedik\'te gün batımı', [45.4303, 12.3541], 0.65, PH('Venice Sunset'), '', 'Venedik\'in rıhtımından lagünde gün batımı. Kent yüzden fazla küçük adanın üstünde durur; sokaklarının çoğu kanaldır.'],
  ['cinseddi', 'Çin Seddi kulesi', [40.4329, 116.5700], 0.61, PH('Mutianyu'), '', 'Çin Seddi\'nin Mutianyu bölümünde bir gözetleme kulesinin içi. Nöbetçiler tehlikeyi görünce ateş ve duman yakıp bir sonraki kuleye haber verirdi.'],
  ['pekin', 'Pekin: Yazlık Saray', [39.9991, 116.2760], 0.45, PH('Xiequ Yuan'), '', 'Çin imparatorlarının yazın kaldığı sarayın küçük bahçesi, Uyumlu İlgiler Bahçesi. Saray, UNESCO Dünya Mirası listesinde.'],
  ['sanghay', 'Şanghay geceleri', [31.2417, 121.4860], 0.62, PH('Shanghai Bund'), '', 'Şanghay\'da ırmak kıyısındaki Bund gezinti yolu. Karşı kıyıdaki gökdelenler arasında 632 metrelik Şanghay Kulesi de var: dünyanın en yüksek yapılarından biri.'],
  ['kibris', 'Kıbrıs: Bellapais', [35.3067, 33.3553], 0.3, PH('Bellapais Abbey Ruins'), '', 'Girne yakınında, Beşparmak Dağları\'nın eteğindeki Bellapais Manastırı\'nın yıkıntıları. Yapımı 1200 yılı dolaylarında başladı.'],
  ['notredame', 'Paris: Notre-Dame', [48.8530, 2.3499], 0.46, 'gadl (Flickr) · CC BY-SA 2.0', '', 'Paris\'in ünlü katedrali, gece. Yapımı 1163\'te başladı ve iki yüzyıla yakın sürdü. 2019\'da çatısı yandı; onarılıp Aralık 2024\'te yeniden açıldı.'],
  ['arles', 'Arles amfitiyatrosu', [43.6777, 4.6310], 0.67, 'Esby · CC BY-SA 3.0', '', 'Fransa\'nın güneyinde, milattan sonra 90 dolaylarında yapılmış Roma amfitiyatrosu. İki bin yıla yakın süre sonra bugün hâlâ gösteriler için kullanılıyor.'],
  ['teide', 'Teide Yanardağı', [28.2200, -16.6300], 0.62, 'Gjacquenot · CC BY-SA 3.0', '', 'Kanarya Adaları\'ndaki Tenerife. Karşıdaki sivri tepe Teide: 3.715 metreyle İspanya\'nın en yüksek noktası ve etkin bir yanardağ.'],
  ['gullfoss', 'Gullfoss Şelalesi', [64.3271, -20.1199], 0.55, 'G. Edward Johnson · CC BY 4.0', '', 'İzlanda\'nın "Altın Şelale"si. Su iki basamakta toplam 32 metre düşer ve dar bir yarığın içinde kaybolur.'],
  ['strokkur', 'Strokkur gayzeri', [64.3127, -20.3009], 0.45, 'G. Edward Johnson · CC BY 4.0', '', 'İzlanda\'da birkaç dakikada bir fışkıran sıcak su kaynağı. Yer altında ısınan su, 15 ile 20 metre kadar yükseğe fırlar.'],
].map(([k, ad, yer, on, hak, don, metin]) => ({ id: 'ft:' + k, k, ad, la: yer?.[0], lo: yer?.[1], on, hak, don, metin }));

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export class Foto {
  constructor(dokuYap, bicim) {
    this.dokuYap = dokuYap; this.bicim = bicim; this.kok = new THREE.Group(); this.kok.visible = false; this.kok.scale.x = -1; /* küreye içeriden bakılır: ayna görüntüsü olmasın */ this.acik = null; this.no = 0; this.hazir = this.hata = false; this.parca = [];
    for (let i = 0; i < SUT * SAT; i++) {
      const x = i % SUT, y = Math.floor(i / SUT), g = new THREE.SphereGeometry(40, 8, 8, (x / SUT) * Math.PI * 2, Math.PI * 2 / SUT, (y / SAT) * Math.PI, Math.PI / SAT);
      // kenarda yarım piksel içeride kal: parçalar arasında çizgi görünmesin
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { uDoku: { value: null } }, vertexShader: VS, fragmentShader: 'uniform sampler2D uDoku; varying vec2 vUv; void main(){ vec2 u=clamp(vec2(vUv.x,1.-vUv.y),.0006,.9994); gl_FragColor=vec4(texture2D(uDoku,u).rgb,1.); }' }));
      m.renderOrder = 4; m.frustumCulled = true; m.visible = false; this.kok.add(m); this.parca.push(m);
    }
  }
  /** Fotoğrafı yüklemeye başlar; ufuk parçaları gelince hazir olur. */
  ac(f) {
    this.kapat(); this.acik = f; const no = ++this.no; this.hazir = this.hata = false; let say = 0;
    const gelen = ({ data }) => {
      if (no !== this.no) return; if (data.hata) { this.hata = true; this.isciBirak(); return; } if (data.bitti) { if (this.hazir) this.isciBirak(); return; }
      const t = this.dokuYap(data), p = this.parca[data.i]; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; p.material.uniforms.uDoku.value = t; p.visible = true; if (++say >= SUT * SAT) this.hazir = true;
    };
    this.isci = [0, 1].map((pay) => { const w = new Worker(new URL('./foto-isci.js', import.meta.url), { type: 'module' }); w.onmessage = gelen; w.onerror = () => { if (no === this.no) { this.hata = true; this.isciBirak(); } }; w.postMessage({ no, pay, payda: 2, url: new URL(`../foto/${f.k}.webp`, import.meta.url).href, bicim: this.bicim, sut: SUT, sat: SAT }); return w; });
  }
  isciBirak() { for (const w of this.isci ?? []) w.terminate(); this.isci = null; }
  /** baktığın yönde fotoğrafın f.on kesri dursun */
  yonelt(yon) { this.kok.rotation.y = (this.acik.on - 0.75) * Math.PI * 2 - Math.atan2(yon.x, -yon.z); }
  kapat() { this.no++; this.isciBirak(); this.acik = null; for (const p of this.parca) { p.visible = false; const u = p.material.uniforms.uDoku; u.value?.dispose(); u.value = null; } }
}
