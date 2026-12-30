// 360 derece fotoğraflar: gerçek yerlerde çekilmiş tam küre görüntüler. Baş hep kürenin ortasındadır, yalnız dönülür.
// Alanlar: kimlik, ad, enlem, boylam, bakış yönü (fotoğrafın kaçta kaçı önde açılsın), hak satırı, nereye dönülür.
import * as THREE from 'three';
import { Katman, katmanVar, katmanAcik } from './katman.js';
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
  ['ardanuc', 'Artvin: Ardanuç kanyonu', [41.1342, 42.0517], 0.42, 'p20r4h08zu8 (Panoramax) · CC BY-SA 4.0', '', 'Artvin\'in Ardanuç ilçesi yakınında, dik kaya duvarlarının arasındasın. Kanyonu, kayayı çok uzun zaman boyunca aşındıran su açtı. Aşağı bakarsan fotoğrafı çeken kişiyi görürsün.'],
  ['beyazit', 'İstanbul: Beyazıt Meydanı', [41.0101, 28.9646], 0.28, 'p20r4h08zu8 (Panoramax) · CC BY-SA 4.0', '', 'İstanbul\'un en eski meydanlarından biri. Karşındaki Beyazıt Camisi 1506\'da tamamlandı. Meydanın öbür ucundaki büyük kapı, İstanbul Üniversitesi\'nin girişi. Aşağıda gördüklerin, fotoğrafı çeken kişiler.'],
  ['kapalicarsi', 'İstanbul: Kapalıçarşı', [41.0107, 28.9694], 0.42, 'p20r4h08zu8 (Panoramax) · CC BY-SA 4.0 (bir yüz bulanıklaştırıldı)', '', 'Dünyanın en eski ve en büyük kapalı çarşılarından biri. Yapımı 1400\'lü yıllarda, Fatih Sultan Mehmet döneminde başladı. Altmış kadar sokağında binlerce dükkân var. Aşağıda gördüklerin, fotoğrafı çeken kişiler.'],
  ['guneykutbu', 'Güney Kutbu\'nda gece', null, 0.56, 'NOIRLab/NSF/AURA · CC BY 4.0', '', 'Dünya\'nın en güney noktası. Burada Güneş yılda bir kez doğar, bir kez batar; fotoğraf altı ay süren gecenin içinde, Ağustos 2017\'de çekildi. Gökteki renkli perdeler kutup ışığı. Büyük çanak, Güney Kutbu Teleskobu.'],
  ['aytutulmasi', 'Ay tutulması gecesi', [-30.1711, -70.8036], 0.5, 'CTIO/NOIRLab/NSF/AURA/P. Horálek (Institute of Physics in Opava) · CC BY 4.0', '', 'Şili\'deki Cerro Tololo Gözlemevi, Mart 2025. Karşındaki parlak kemer Samanyolu. Sağa dönünce göreceğin küçük kırmızı nokta ise Ay: Dünya\'nın gölgesine girdiği için kızardı.'],
  ['vltaksam', 'Paranal\'da gün batımı', [-24.6275, -70.4044], 0.53, 'M. Cabral/ESO · CC BY 4.0', '', 'Şili\'deki Paranal Gözlemevi\'nde gün batıyor. Yolun ucundaki dört büyük yapının her birinde 8,2 metre aynalı bir teleskop var. Hava kararınca kubbeler açılır ve gözlem başlar.'],
  ['vltbahce', 'Çöldeki havuzlu bahçe', [-24.6275, -70.4044], 0.35, 'M. Cabral/ESO · CC BY 4.0', '', 'Dünyanın en kurak çölünde bir bahçe. Paranal Gözlemevi\'nde çalışanlar burada kalır. Bitkiler ve havuz havayı nemlendirir. Geceleri kubbenin üstü örtülür ki ışık sızıp teleskopları rahatsız etmesin.'],
  ['alma', 'ALMA\'nın dev çanakları', [-23.0166, -67.7723], 0.53, 'F. Char/ESO · CC BY 4.0', '', 'Şili\'de, deniz yüzeyinden 5.000 metre yüksekteki Chajnantor düzlüğü. Buradaki 66 çanak, birlikte tek bir dev teleskop gibi çalışır. Soğuk gaz bulutlarını ve yeni oluşan gezegenleri inceler.'],
  ['maunakea', 'Hawaii: Maunakea', [19.8236, -155.4692], 0.36, 'International Gemini Observatory/NOIRLab/NSF/AURA/ T. Slovinský · CC BY 4.0', '', 'Hawaii\'de, bulutların üstünde gün batımı. Maunakea uyuyan bir yanardağ; tepesi 4.200 metre. Deniz dibindeki tabanından ölçülürse boyu 10 kilometreyi buluyor. Soldaki gümüş kubbe, Gemini Kuzey teleskobunun.'],
  ['balina', 'Balina iskeletinin içi', null, 0.5, PH('Whale Skeleton'), '', 'Bir doğa müzesinde, balina iskeletinin kaburgaları arasındasın. Balinalar balık değil memelidir: havayla solur, yavrularını sütle beslerler. Göğüs yüzgeçlerinin içinde bizimki gibi parmak kemikleri vardır.'],
  ['baliklar', 'Köpek balıkları salonu', null, 0.28, PH('Hall Of Finfish'), '', 'Bir doğa müzesinin balıklar salonu. Duvardakiler köpek balıkları. İskeletleri kemikten değil, kulağındaki gibi esnek kıkırdaktan yapılmıştır. Köpek balıkları, dinozorlardan çok önce de denizlerdeydi.'],
  ['memeliler', 'Kaplan, aslan ve balina', null, 0.34, PH('Hall Of Mammals'), '', 'Bir doğa müzesinin memeliler salonu. Camın arkasında kaplanla aslan yan yana duruyor. Sağa dönünce göreceğin uzun iskelet bir balinanın; ağzındaki fırça gibi şeritler, sudaki küçük canlıları süzmeye yarar.'],
  ['kourion', 'Kıbrıs: Kourion', [34.6642, 32.8879], 0.36, PH('Kourion Ancient Amphitheater'), '', 'Kıbrıs\'ın güney kıyısında, denize bakan antik tiyatro. İlk hâli iki bin yıldan eski; sonra Romalılar büyüttü. Basamaklarda binlerce kişi oturabilir ve yazın burada hâlâ gösteriler yapılır.'],
  ['santangelo', 'Roma: Melek Kalesi', [41.9030, 12.4664], 0.5, PH('Castel St Angelo Roof'), '', 'Roma imparatoru Hadrianus\'un anıt mezarı olarak yapıldı ve milattan sonra 139\'da tamamlandı. Sonra kaleye çevrildi. Adını tepesindeki kanatlı melek heykelinden alır. Sola dönersen San Pietro\'nun büyük kubbesini uzakta görürsün.'],
  ['masadagi', 'Masa Dağı', [-33.9585, 18.4056], 0.72, PH('Table Mountain 1'), '', 'Güney Afrika\'da, tepesi masa gibi düz olan dağın üstündesin. Yüksekliği 1.080 metreyi geçer. Aşağıda Cape Town kenti ve okyanus var. Buradaki bitkilerin bir bölümü dünyanın başka hiçbir yerinde yetişmez.'],
  ['japonbahce', 'Nagoya: Japon bahçesi', [35.1849, 136.9020], 0.6, PH('Ninomaru Teien'), '', 'Nagoya Kalesi\'nin yanındaki Ninomaru Bahçesi. Japon bahçelerinde taşlar, su ve ağaçlar rastgele durmaz; dağların, denizin ve ormanın küçük bir benzeri olacak biçimde yerleştirilir.'],
  ['londra', 'Londra: Leadenhall Çarşısı', [51.5127, -0.0835], 0.51, PH('Leadenhall Market'), '', 'Londra\'nın en eski çarşılarından biri; burada 14. yüzyıldan beri pazar kuruluyor. Gördüğün süslü demir ve cam çatı 1881\'den kalma. İlk Harry Potter filminin bir sahnesi de burada çekildi.'],
  ['amsterdam', 'Amsterdam\'da sonbahar', [52.3618, 4.8961], 0.18, PH('Tears Of Steel Bridge'), '', 'Bir kanal köprüsünün yanındasın. Amsterdam\'da yüzden fazla kanal, binden fazla köprü var. Kıyıda bağlı duran teknelerin bazıları evdir: içinde insanlar yaşar.'],
  ['cinque', 'Cinque Terre', [44.0988, 9.7378], 0.48, PH('Vignaioli'), '', 'İtalya\'nın deniz kıyısında, dik yamaca kurulmuş renkli bir köy. Aşağıda küçük bir balıkçı limanı var. Bu kıyıdaki beş köye birden "beş toprak" anlamına gelen Cinque Terre denir.'],
  ['karoo', 'Güney Afrika\'da gece', [-29.6823, 17.9492], 0.62, PH('Rogland Clear Night'), '', 'Kent ışıklarından uzak, kayalık bir çöl gecesi. Kemer gibi uzanan ışık gökadamız Samanyolu. Milyarlarca uzak yıldızın ışığı birleşip böyle görünür. Ortasındaki koyu yerler, ışığı kesen toz bulutları.'],
].map(([k, ad, yer, on, hak, don, metin]) => ({ id: 'ft:' + k, k, ad, la: yer?.[0], lo: yer?.[1], on, hak, don, metin }));

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// uK: yarım piksel içeride kal ki parçalar arasında çizgi görünmesin
const FS = 'uniform sampler2D uDoku; uniform float uAc; uniform vec2 uK; varying vec2 vUv; void main(){ vec2 u=clamp(vec2(vUv.x,1.-vUv.y),uK,1.-uK); gl_FragColor=vec4(texture2D(uDoku,u,-.25).rgb,uAc); }';
const TAM = Math.PI * 2;
/** Fotoğraf foto/<k>/ içinde: on.webp bütünün küçüğü (hemen görünür), 0-31.webp keskin parçalar. Parçalar baktığın yönden başlayarak iner. */
export class Foto {
  /** bakis(): başın baktığı yön (dünya ekseninde) */
  constructor(dokuYap, bicim, bakis, renderer) {
    this.r = renderer; this.katman = new Katman(renderer); this.ag = new THREE.Group(); this.dokuYap = dokuYap; this.bicim = bicim; this.bakis = bakis; this.kok = new THREE.Group(); this.kok.visible = false; this.kok.scale.x = -1; /* küreye içeriden bakılır: ayna görüntüsü olmasın */ this.acik = null; this.no = 0; this.hazir = this.hata = false; this.gelen = []; this.kalan = new Set(); this.isci = [];
    const ag = (g, sira) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, uniforms: { uDoku: { value: null }, uAc: { value: 1 }, uK: { value: new THREE.Vector2() } }, vertexShader: VS, fragmentShader: FS })); m.renderOrder = sira; m.visible = false; this.ag.add(m); return m; }; this.kok.add(this.ag);
    this.on = ag(new THREE.SphereGeometry(41, 64, 32), 4);
    this.parca = Array.from({ length: SUT * SAT }, (_, i) => ag(new THREE.SphereGeometry(40, 12, 12, ((i % SUT) / SUT) * TAM, TAM / SUT, (Math.floor(i / SUT) / SAT) * Math.PI, Math.PI / SAT), 4.1));
  }
  ac(f, yon) {
    this.kapat(); this.acik = f; this.yonelt(yon); const no = ++this.no; this.hazir = this.hata = false; this.kalan = new Set(this.parca.keys()); this.kez = new Map(); this.sonra = []; this.katman.eksik = false;
    const kok = new URL(`../foto/${f.k}/`, import.meta.url).href, say = (navigator.hardwareConcurrency ?? 4) > 4 ? 3 : 2;
    this.isci = Array.from({ length: say }, (_, s) => {
      const w = new Worker(new URL('./foto-isci.js', import.meta.url), { type: 'module' }), ver = (i) => { if (i === null) { w.terminate(); this.isci = this.isci.filter((q) => q !== w); } else w.postMessage(f.is ? { no, i, birlesik: f.is(i), bicim: this.bicim } : { no, i, url: kok + (i < 0 ? 'on' : i) + '.webp', bicim: this.bicim }); };
      w.onmessage = ({ data }) => {
        if (no !== this.no) return;
        if (data.hata) { const k = (this.kez.get(data.i) ?? 0) + 1; this.kez.set(data.i, k); if (k % 3) { setTimeout(() => { if (no === this.no) ver(data.i); }, 700 * k); return; } if (data.i < 0) { this.hata = true; this.isciBirak(); return; } if (k < 9) this.sonra.push(data.i); else this.katman.eksik = true; }   // üç denemede inmeyen parça sona kalır; üç turda da inmezse bulanık kalır
        else this.gelen.push(data);
        ver(this.sonraki() ?? this.sonra.shift() ?? null);
      };
      w.onerror = () => { if (no === this.no && !this.hazir) { this.hata = true; this.isciBirak(); } }; ver(s ? this.sonraki() : -1); return w;
    });
  }
  /** kalanlardan bakılan yöne en yakın parça */
  sonraki() {
    const b = this.bakis(), u = ((this.kok.rotation.y + Math.atan2(b.x, -b.z)) / TAM + 0.75) * TAM, e = Math.asin(Math.max(-1, Math.min(1, b.y))); let en = null, iyi = -2;
    for (const i of this.kalan) { const a = ((i % SUT) + 0.5) / SUT * TAM, d = (0.5 - (Math.floor(i / SUT) + 0.5) / SAT) * Math.PI, c = Math.sin(e) * Math.sin(d) + Math.cos(e) * Math.cos(d) * Math.cos(a - u); if (c > iyi) { iyi = c; en = i; } }
    if (en !== null) this.kalan.delete(en); return en;
  }
  /** Her karede: en çok bir parça ekran kartına geçer (kare takılmasın), yeni gelenler yumuşakça belirir. */
  adim(dt, bekle, oda) {
    this.katmanAdim(!oda); if (!this.acik || (bekle && this.hazir)) return; const v = this.gelen.shift();
    if (v) { const t = this.dokuYap(v), m = v.i < 0 ? this.on : this.parca[v.i], u = m.material.uniforms; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.userData.en = v.mips[0].width; this.r.initTexture(t);   // görüş dışındaki parça da şimdiden ekran kartına: katmana kopyalanacak, dönünce de takılmaz
      u.uDoku.value = t; u.uK.value.set(0.5 / v.mips[0].width, 0.5 / v.mips[0].height); u.uAc.value = v.i < 0 || !this.hazir ? 1 : 0; m.visible = true; if (v.i < 0) this.hazir = true; }
    let tam = 0; for (const p of this.parca) if (p.visible) { const a = p.material.uniforms.uAc; a.value = Math.min(1, a.value + dt * 3); if (a.value === 1) tam++; }
    if (tam === this.parca.length) { this.on.visible = false; if (this.isci.length) this.isciBirak(); this.tamam = true; }
  }
  /** Gözlükte: fotoğraf bütünüyle keskinleşince ayrı katmana geçer (katman.js), parçalar yedekte durur. */
  katmanAdim(goster) {
    const k = this.katman; if (k.l && !katmanAcik()) k.kapat();
    if (!k.l && this.tamam && goster && katmanAcik() && katmanVar(this.r)) { const d = this.parca.map((p) => p.material.uniforms.uDoku.value); if (!k.ac(d, SUT, SAT, SUT * Math.max(...d.map((t) => t.userData.en)))) this.tamam = false; }   // kutup satırlarının parçaları daha dar
   
    k.adim(this.kok.rotation.y, this.kok.position, goster); this.ag.visible = !k.gorunur;
  }
  /** iki küre üst üsteyken (sokakta bir fotoğraftan öbürüne) hangisi üstte çizilsin */
  sira(n) { this.on.renderOrder = 4 + n * 0.2; for (const p of this.parca) p.renderOrder = 4.1 + n * 0.2; }
  isciBirak() { for (const w of this.isci) w.terminate(); this.isci = []; }
  /** baktığın yönde fotoğrafın f.on kesri dursun */
  yonelt(yon) { this.kok.rotation.y = (this.acik.on - 0.75) * TAM - Math.atan2(yon.x, -yon.z); }
  kapat() { this.tamam = false; this.katman.kapat(); this.ag.visible = true; this.no++; this.isciBirak(); this.gelen = []; this.kalan.clear(); this.acik = null; for (const p of [this.on, ...this.parca]) { p.visible = false; const u = p.material.uniforms.uDoku; u.value?.dispose(); u.value = null; } }
}
