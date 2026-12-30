// Gezi: salondan çıkıp uzayda uçmak, yörüngedeki istasyonun çevresinde dolaşmak, Dünya'ya inmek. Kipler arası geçiş, panel ve girdi.
import * as THREE from 'three';
import { Uzay, CISIM, UYDU, ARACLAR, eksenler } from './uzay.js';
import { Dunya, KAYNAK, enBoy } from './dunya.js';
import { Istasyon, ARAC } from './istasyon.js';
import { Derin, DERIN } from './derin.js';
import { Konfor, ElGorunumu } from './konfor.js';
import { YER, KAT, TUR, IL, yerBul } from './yerler.js';
import { Foto, FOTO, FKAT, FKONU } from './foto.js';
import { Oklar, SOKAK_YER, SOKAK_KAYNAK, enYakin, komsular, duzeltme, duzelt, yonu } from './sokak.js';
import { katmanVar, katmanAcik, katmanAyarla } from './katman.js';
import * as Bilgi from './bilgi.js';
import { saat } from './toplu.js';
import { ulkeAt } from './ulusal.js';
import { Rota, KIP, ROTA_KAYNAK, TOPLU_KAYNAK, topluYazi, sureYaz, sureKisa, kmYaz, kusUcusu, googleBag, ARKA } from './rota.js';
import { Pinler, FotoPin, Olcum, olcuYaz, alanYaz } from './cizim.js';
import * as Yer from './yerbul.js';
const { ARA_KAYNAK } = Yer;
/** kendi listemizde olan yer, haritadan gelen aynı adlı kaydıyla iki kez görünmesin */
const birlestir = (ic, l) => [...ic, ...l.filter((q) => !ic.some((w) => w.la !== undefined && Yer.sade(w.ad) === Yer.sade(q.ad) && kusUcusu(w, q) < 1500))];
import { ortak } from './sahne.js';
import { YuzeyKip, yuzYer, fotoYeri } from './yuzey-kip.js';
import { YERLER, YTUR } from './yuzey-yerler.js';
import { hikaye, METIN, SAYI, BILIYOR, sesBitti } from './anlatim.js';
const A = window.Astronomy, YUKARI = new THREE.Vector3(0, 1, 0), BOL = (a, n) => a.slice(0, n), GERI = { id: 'ana', ad: 'Geri' };
// uzayda bir de kendi başına gezen tur; dünya turları yerler.js'te
/** Yakından bakınca panelin altında yazan görüntü kaynağı */
const GORUNTU = {
  Sun: 'Görüntü: NASA/SDO ve AIA, EVE, HMI ekipleri. Gözün göremediği morötesi ışıkla (304 Å) çekildi.', Mercury: 'Kabartma: NASA MESSENGER ölçümleri', Moon: 'Görüntü ve kabartma: NASA LRO (LROC, LOLA) ölçümleri', Mars: 'Kabartma: NASA MGS/MOLA ölçümleri',
  Jupiter: 'Görüntü: NASA/JPL-Caltech/SSI/SwRI/MSSS/ASI/INAF/JIRAM/Björn Jónsson (CC BY 3.0)', Saturn: 'Halkalar ve renkler: NASA/JPL/Space Science Institute, Cassini uzay aracı. Halkaların ince çizgileri gerçek ölçüm.', Pluto: 'Görüntü: NASA/JHUAPL/SwRI, New Horizons', charon: 'Görüntü ve kabartma: NASA/JHUAPL/SwRI, New Horizons',
  io: 'Görüntü: NASA/JPL/USGS, Galileo ve Voyager', europa: 'Görüntü: NASA/JPL/USGS, Galileo ve Voyager', ganymede: 'Görüntü: NASA/JPL/USGS, Galileo ve Voyager', callisto: 'Görüntü: NASA/JPL/USGS, Galileo ve Voyager', enceladus: 'Görüntü: NASA/JPL/SSI, Cassini', titan: 'Titan\'ın puslu havası yüzeyi örter; yüzeyini ancak radar görebilir.', triton: 'Görüntü: NASA/JPL/USGS, Voyager 2 (1989)',
  Uranus: 'Uranüs\'e bir tek Voyager 2 uğradı (1986). Gözle böyle düz görünür.', Neptune: 'Neptün\'e bir tek Voyager 2 uğradı (1989). Renk ve desen yaklaşık.',
};
const TURLAR = [{ k: 'gunes', ad: 'Güneş Sistemi turu', uzay: true, d: ['Sun', 'Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Jupiter', 'europa', 'Saturn', 'titan', 'Uranus', 'Neptune', 'Pluto', 'voyager'] }, ...YTUR, ...TUR, ...FKONU];
const FTUR = Object.entries(FKAT).map(([k, ad]) => ({ k: 'f' + k, ad: `360° ${ad} turu`, foto: true, d: FOTO.filter((q) => q.kat === k).map((q) => q.k) }));
const sayi = (n) => Math.round(n).toLocaleString('tr-TR');
const sure = (s) => (s < 90 ? `${s.toFixed(1).replace('.', ',')} saniye` : s < 5400 ? `${Math.round(s / 60)} dakika` : `${Math.floor(s / 3600)} saat ${Math.round((s % 3600) / 60)} dakika`);
const metre = (m) => (m < 1000 ? `${sayi(m)} m` : m < 20000 ? `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km` : `${sayi(m / 1000)} km`);

export class Gezi {
  /** b: ana.js'in verdiği bağlam (sahne3, kamera, renderer, gok, eller, anlat, sus, yenile, sesAcik, ...) */
  constructor(b) {
    this.b = b; this.yer = 'salon'; this.menu = 'ana'; this.sayfa = 0; this.secili = null; this.haber = ''; this.kartSure = 0; this.kart = true; this.akis = 0; this.yildizM = new THREE.Matrix4(); this.cizgi = true;
    this.konfor = new Konfor(b.sahne3); this.gorunum = b.eller.map((e) => new ElGorunumu(e, b.sahne3)); this.istek = new THREE.Vector3(); this.pad = {}; this.zaman = 0; this.istNo = this.araNo = this.bilNo = 0; this.kat = 'tr'; this.tur = null; this.bil = null; this.hv = null;
    b.renderer.domElement.addEventListener('webglcontextrestored', () => { this.dunya?.tazele(); this.yuz?.tazele(); this.uzay?.tazele(); this.derin?.kapat(); b.S?.tazele(b.renderer); const f = this.yer === 'foto' && this.foto?.acik; if (f) { if (f.sokak) f.bak = this.sokakAz(); this.gecisSil(); this.foto.kapat(); this.fotoyaGit(f); } });
  }
  /** ağır parçalar ilk çıkışta kurulur */
  kur() {
    if (this.uzay) return; const b = this.b;
    this.uzay = new Uzay(b.renderer); this.dunya = new Dunya(); this.ist = new Istasyon(); this.derin = new Derin(b.renderer);
    this.rota = new Rota(this.dunya, b.sahne3); this.rota.takip = () => !b.xr; this.olc = new Olcum(this.dunya, b.sahne3); this.bulPin = new Pinler(this.dunya, b.sahne3); this.fotoPin = new FotoPin(this.dunya, b.sahne3, FOTO); b.sahne3.add(this.uzay.kok, this.dunya.kok, this.dunya.hava, this.dunya.adG, this.ist.kok, this.ist.isik, this.derin.tablo); b.S.yildizG.add(this.derin.kok);
    this.uzay.hesapla(b.gok.tarih); this.uzay.yukle(); this.derin.yukle().catch(() => {});
  }
  get gezide() { return this.yer !== 'salon'; }
  /** Sahne görüşü bütünüyle kaplıyor mu: kamera görüntüsüne gerek yok (katman.js ortuAyarla). Halkanın kenarına yaklaşınca ya da salona dönerken kamera önceden açılsın. */
  ortulu(bas) { const k = this.konfor, u = Math.hypot(bas.x - k.merkez.x, bas.z - k.merkez.z); return (this.ortu = this.gezide && !this.cikiyor && !k.oda.visible && u < (this.ortu ? 0.5 : 0.35)); }
  /** sayfalı listelerde sayfa düğmeleri; tek sayfaysa yok */
  sayfali(l, n = 12) { const s = Math.max(1, Math.ceil(l.length / n)); this.sayfa = (this.sayfa + s) % s; return { l: l.slice(this.sayfa * n, this.sayfa * n + n), alt: s > 1 ? `Sayfa ${this.sayfa + 1} / ${s}` : '', d: s > 1 ? [{ id: 'sayfa-', ad: '‹ Önceki' }, { id: 'sayfa+', ad: 'Sonraki ›' }] : [] }; }

  // ---- kip değişimi
  gec(yer, fn, tut) {
    this.istNo++; this.araNo++; this.bilNo++;   // yoldaki istasyon modeli ya da arama artık bizi başka yere çekmesin
    this.konfor.karart(() => {
      const b = this.b; this.yer = yer; this.dunya.oto = this.dunya.hedefN = null; this.dunya.hiz = [0, 0, 0]; this.rota.dur(); if (yer !== 'dunya') { if (this.rota.seciyor) this.rota.sil(); this.olc.sil(); this.olc.acik = false; this.bulPin.temizle(); this.cev = null; } this.menu = 'ana'; this.secili = null; this.haber = this.haberSon ?? ''; this.haberSon = null; this.derin.kapat(); b.sus(); this.gecisSil(); this.oklar?.temizle(); this.foto?.kapat(); if (this.foto) this.foto.kok.visible = yer === 'foto'; b.S.kok.visible = yer !== 'foto'; if (yer !== 'dunya') this.yerAd = null;
      if (this.yuz && (yer === 'yuzey') !== this.yuz.kok.visible) this.yuz.ac(yer === 'yuzey'); if (yer !== 'yuzey') ortak.uYildiz.value = 1; ortak.uUzay.value = +(yer !== 'salon'); ortak.uDerin.value = +(yer === 'uzay' || yer === 'istasyon'); if (ortak.uDerin.value) { this.b.sahne?.sonukYildiz(); this.b.sahne?.samanyolu8(this.b.renderer); } this.uzay.kok.visible = yer === 'uzay'; if (yer !== 'uzay') this.uzay.hafifle(); this.ist.kok.visible = this.ist.isik.visible = yer === 'istasyon'; this.derin.kok.visible = yer === 'uzay' || yer === 'istasyon';
      const d = yer === 'dunya' || yer === 'istasyon'; if (d !== this.dunya.kok.visible) this.dunya.ac(d); this.dunya.duz = yer === 'istasyon'; this.dunya.H0 = yer === 'istasyon' ? 400 : 20; this.dunya.yorunge = yer === 'istasyon';
      this.konfor.ortala(b.bas); this.kartSure = 40; b.kipDegisti(yer); b.kamera.near = yer === 'dunya' || yer === 'yuzey' ? 0.08 : yer === 'salon' ? 0.03 : 0.05; b.kamera.far = yer === 'dunya' || yer === 'yuzey' ? 150000 : yer === 'salon' ? 200 : 9000; b.kamera.updateProjectionMatrix();
      fn?.(); const s = this.sonra; this.sonra = null; s?.(); b.yenile();
    }, tut);
  }
  /** Dış sayfaya giderken bırakılan yer; devamEt aynı yere, aynı yöne, aynı rotayla döner (ana.js googleAc) */
  kaldigin() {
    const d = this.dunya, r = this.rota, f = this.yer === 'foto' ? this.foto.acik : null, y = this.yerAd, o = { yer: this.yer, menu: this.menu };
    if (this.yer === 'dunya') Object.assign(o, { la: d.la, lo: d.lo, h: d.h, az: this.bakisAz(), ad: y && { ad: y.ad, la: y.la, lo: y.lo, h: y.h } });
    else if (f) o.foto = f.sokak ? { la: f.la, lo: f.lo, ad: f.adYer?.ad ?? f.ad ?? '', az: this.sokakAz() } : f.id;
    if (this.yer === 'yuzey') o.yuz = this.yuzKaldi(); if (r?.a && r.b) o.rota = { a: r.a, b: r.b, kip: r.kip }; if (this.menu === 'kart' && this.kartQ) o.kart = { ad: this.kartQ.ad, tur: this.kartQ.tur, adres: this.kartQ.adres, osm: this.kartQ.osm, la: this.kartQ.la, lo: this.kartQ.lo };
    return o;
  }
  devamEt(o) {
    const b = this.b, f = typeof o.foto === 'string' && FOTO.find((q) => q.id === o.foto); if (f) { this.fotoyaGit(f); return; } if (o.yuz) { if (['Moon', 'Mars'].includes(o.yuz.g) && Number.isFinite(o.yuz.la + o.yuz.lo + o.yuz.h)) this.yuzeyeIn(o.yuz.g, o.yuz); return; }
    const la = o.la ?? o.foto?.la, lo = o.lo ?? o.foto?.lo, h = o.h ?? 300, az = o.az ?? o.foto?.az ?? 0; if (!Number.isFinite(la + lo + h)) return; this.kur(); this.dunya.kur(b.renderer);
    this.gec('dunya', () => { this.geceDoku(); if (!this.dunya.kure) this.kureKur(); this.dunya.varis(la, lo, h); this.dunya.koy(la, lo, h, { bas: b.bas, yon: b.basYon, az }); this.havaSil(); this.yerAd = o.ad ?? null; this.dunyaGordu = true; }, { yazi: 'Kaldığın yer', bekle: () => this.dunya.hazir, enAz: 0.6, enCok: 6, bitti: () => {
      this.dunya.hedefN = null; this.havaBak(la, lo); const r = o.rota; if (r) { this.rota.kip = r.kip; this.rotaNokta(r.a); this.rotaNokta(r.b); if (o.menu !== 'rota' && o.menu !== 'tarif') this.menu = 'ana'; }
      if (o.foto) { this.sokagaGir({ la, lo, ad: o.foto.ad }); return; } if (o.kart && o.menu === 'kart') this.kartAc(o.kart, false); b.yenile();
    } });
  }
  /** ilk denemede gelmeyen görüntüler her girişte yeniden istenir */
  tamamla() { this.uzay.yukle(); this.derin.yukle().catch(() => {}); }
  uzayaCik(id = 'Earth') { this.kur(); this.tamamla(); this.gec('uzay', () => { this.uzay.hesapla(this.b.gok.tarih); this.uzay.basla(this.b.bas, this.b.basYon, id); this.b.anlat(this.gordu || !this.b.xr ? '' : 'uzay'); this.gordu = true; }); }
  salona() { this.cikiyor = true; this.gec('salon', () => { this.cikiyor = false; }); }
  /** Listedeki bir yere git: dünyadaysan kararıp var, başka kipteysen önce Dünya'ya geç. */
  yereGit(y, bitti) {
    const { la, lo, h = 2500, ad, id } = y, b = this.b, varinca = () => { this.havaBak(la, lo); bitti?.(); };
    if (this.yer === 'dunya') { this.var_(la, lo, h, ad, { yer: y, bitti: varinca }); b.sus(); if (id) b.anlat(id); return; }
    this.kur(); this.dunya.kur(b.renderer);
    this.gec('dunya', () => { this.geceDoku(); if (!this.dunya.kure) this.kureKur(); this.dunya.varis(la, lo, h); this.dunya.koy(la, lo, h, { bas: b.bas, yon: b.basYon, ileride: true }); this.havaSil(); this.yerAd = { ad, la, lo, h, yer: y }; this.dunyaGordu = true; if (id) b.anlat(id); }, { yazi: ad, bekle: () => this.dunya.hazir, enAz: 0.6, enCok: 6, bitti: () => { this.dunya.hedefN = null; varinca(); b.yenile(); } });
  }
  /** 360 derece fotoğraf: baş hep ortada, yalnız dönülür. */
  fotoyaGit(f, bitti) {
    const b = this.b; this.kur(); this.dunya.kur(b.renderer); this.foto ??= this.fotoKur();
    if (this.yer !== 'foto') this.fotoDon = this.yer === 'dunya' ? { y: 'dunya', la: this.dunya.la, lo: this.dunya.lo, h: this.dunya.h, ad: this.yerAd } : this.yer === 'yuzey' ? { y: 'yuzey', o: this.yuzKaldi() } : { y: 'uzay', id: this.secili?.gid ?? 'Earth' };
    if (f.sokak && this.yer === 'dunya') this.fotoDon = { y: 'sokak', h: Math.min(this.dunya.h, 400) };
    this.gec('foto', () => { if (f.sokak) f.on = 0.5 + (f.bak - f.az - duzeltme(f.dizi)) / 360; this.foto.ac(f, b.basYon); if (f.sokak) this.sokakta(f); else b.anlat(f.id); }, { yazi: f.ad, bekle: () => this.foto.hazir || this.foto.hata, enAz: 0.5, enCok: 20, bitti: () => { if (this.foto.hata) { this.turBitir(); this.haberSon = 'Fotoğraf yüklenemedi, internet bağlantını denetle.'; this.fotodanDon(); } else bitti?.(); } });
  }
  fotoKur() { const b = this.b, f = new Foto((d) => this.dunya.doku(d), this.dunya.bicim, () => b.basYon, b.renderer); b.sahne3.add(f.kok); return f; }
  // ---- sokak görünümü: Panoramax fotoğrafları, yerdeki oklarla bir sonrakine
  /** q: { la, lo, ad } çevresindeki en yakın sokak fotoğrafına in */
  async sokagaGir(q) {
    const b = this.b, no = ++this.araNo, az = this.yer === 'dunya' && this.dunya.B ? this.bakisAz() : 0; this.haber = 'Sokak fotoğrafı aranıyor…'; b.yenile(); let f;
    try { f = await enYakin(q); } catch (e) { if (no !== this.araNo) return; console.warn('sokak', e); this.haber = 'Sokak fotoğrafları gelmedi. İnternet bağlantını denetle ya da biraz sonra yeniden dene.'; b.yenile(); return; }
    if (no !== this.araNo) return; this.haber = ''; if (!f) { this.sokakYok = q; this.menu = 'sokak'; b.yenile(); return; }
    f.ad = q.ad ?? ''; f.adYer = { la: f.la, lo: f.lo, ad: f.ad }; f.uzak = f.u > 80 ? f.u : 0; f.bak = q.ad && f.u > 12 && f.u < 1500 ? yonu(f, q) : q.yol ? f.ileri ?? az : az; this.fotoyaGit(f);
  }
  /** yeni fotoğrafa varıldı: çevresindeki fotoğraflar oklara dönüşür */
  async sokakta(f) {
    this.sokakF = f; this.oklar ??= new Oklar(this.b.sahne3); this.oklar.temizle(); f.kom = null; f.komHata = false; let l = null;
    for (let i = 0; i < 2 && !l; i++) { if (i) await new Promise((r) => setTimeout(r, 3000)); if (i && this.foto?.acik !== f) return; try { l = await komsular(f); } catch { l = null; } }
    if (this.foto?.acik !== f || this.yer !== 'foto') return; f.komHata = !l; f.kom = l ?? []; this.oklar.koy(f.kom); this.b.yenile();
  }
  /** pusulanın kuzeyi odada hangi açıda (sokaktayken) */
  sokakKuz() { const f = this.foto.acik; return (-0.25 - (f.az + duzeltme(f.dizi)) / 360) * Math.PI * 2 - this.foto.kok.rotation.y; }
  sokakAz(yon = this.b.basYon) { return ((Math.atan2(yon.x, -yon.z) - this.sokakKuz()) * 180) / Math.PI; }
  /** dünyada bakılan yönün pusula açısı (dünyanın eksenleri: y kutup, z eksi doğu; dunya.js nokta) */
  bakisAz() { const D = this.dunya, [x, z, y] = D.yon(_v.copy(this.b.basYon).setY(0)), a = D.la * 0.0174533, o = D.lo * 0.0174533; return (Math.atan2(-Math.sin(o) * x - Math.cos(o) * y, -Math.sin(a) * Math.cos(o) * x + Math.sin(a) * Math.sin(o) * y + Math.cos(a) * z) * 180) / Math.PI; }
  /** Oktan yürü: yeni fotoğraf hazır olunca eskisinin üstünde yumuşakça belirir, kararma olmaz. */
  sokakYuru(k) {
    if (!k || this.gecis || this.konfor.karanlik || !this.foto?.acik?.sokak) return; const b = this.b, f = k.q, eski = this.foto, yeni = (this.foto2 ??= this.fotoKur()); f.adYer = this.sokakF.adYer; f.ad = f.adYer && kusUcusu(f, f.adYer) < 200 ? f.adYer.ad : '';
    f.on = 0.5 + (this.sokakAz() - f.az - duzeltme(f.dizi)) / 360; eski.sira(0); yeni.sira(1); yeni.kok.visible = false; yeni.ac(f, b.basYon); this.gecis = { yeni, f, t: 0 }; this.oklar.temizle();
  }
  gecisSil() { if (!this.gecis) return; this.gecis.yeni.kapat(); this.gecis.yeni.kok.visible = false; this.gecis = null; }
  gecisAdim(dt) {
    const g = this.gecis; if (!g) return; const eski = this.foto; g.yeni.kok.position.copy(this.b.bas); g.yeni.adim(dt, true, true);
    g.sure = (g.sure ?? 0) + dt; if (g.yeni.hata || (!g.yeni.hazir && g.sure > 15)) { this.gecisSil(); this.haber = 'O fotoğraf gelmedi, başka bir ok dene.'; this.oklar.koy(eski.acik.kom ?? []); this.b.yenile(); return; } if (!g.yeni.hazir) return;
    g.t = Math.min(1, g.t + dt / 0.4); g.yeni.kok.visible = true; g.yeni.on.material.uniforms.uAc.value = g.t; if (g.t < 1) return;
    this.gecis = null; eski.kapat(); eski.kok.visible = false; this.foto = g.yeni; this.foto2 = eski; this.haber = ''; this.sokakta(g.f); this.b.yenile();
  }
  /** "Okları yola hizala": bakılan yön, dizinin bir sonraki fotoğrafının yönü sayılır; bir daha basınca öbür uç */
  sokakHizala() {
    const f = this.foto.acik, l = f?.kom ?? []; if (!l.length) return; const bak = this.sokakAz(), s = l.filter((k) => k.q.dizi === f.dizi), a = (s.find((k) => k.q.id === 'so:' + f.sira[1]) ?? s[0] ?? l[0]).y, fr = ((a - bak + 540) % 360) - 180;
    // zaten hizalıysa (ikinci basış) ters çevir
    duzelt(f.dizi, duzeltme(f.dizi) + (Math.abs(fr) < 12 ? 180 : fr)); this.haber = 'Oklar yola hizalandı. Ters geldiyse bir daha bas.';
  }
  /** 360 derece fotoğrafların işaretleri haritada: dünyadaysan bulunduğun yerin üstünden, değilsen Avrupa'dan başlar */
  fotoHarita() {
    if (this.rota?.seciyor) this.rota.sil(); this.fotoHar = true; const f = this.yer === 'foto' ? this.foto.acik : null, d = this.dunya, [la, lo] = f?.la !== undefined ? [f.la, f.lo] : this.yer === 'dunya' ? [d.la, d.lo] : [44, 18]; this.menu = 'ana'; const yazi = this.haber = this.b.xr ? 'Yeşil işaretlere ışını tutup tetiğe bas: fotoğrafın içine girersin. Yaklaştıkça yenileri açılır. ' : 'Yeşil işaretlere dokun: fotoğrafın içine girersin. Yaklaştıkça yenileri açılır. ';
    if (this.yer === 'dunya') { if (d.h < 6e5) this.var_(la, lo, 3e6, '360° fotoğraf haritası', { adsiz: true }); } else { this.haberSon = yazi; this.dunyayaIn(la, lo, 3e6); }
  }
  /** fotoğraf işaretine basıldı */
  fotoPinBas(g) { if (g.f.length === 1) { this.bas_('ft:' + g.f[0].k); return; } this.fyer = g; this.menu = 'fyer'; this.b.yenile(); }
  fotodanDon() {
    const d = this.fotoDon ?? { y: 'uzay', id: 'Earth' };
    if (d.y === 'uzay') { this.uzayaCik(d.id); return; } if (d.y === 'yuzey') { this.yuzeyeIn(d.o.g, d.o); return; }
    if (d.y === 'sokak') { const f = this.foto.acik ?? this.sokakF, az = this.foto.acik ? this.sokakAz() : f.bak; this.gec('dunya', () => { this.dunya.varis(f.la, f.lo, d.h); this.dunya.koy(f.la, f.lo, d.h, { bas: this.b.bas, yon: this.b.basYon, ileride: true, az }); this.yerAd = f.ad ? { ad: f.ad, la: f.la, lo: f.lo, h: d.h } : null; }, { yazi: '', bekle: () => this.dunya.hazir, enAz: 0.3, enCok: 5, bitti: () => { this.dunya.hedefN = null; } }); return; }
    this.gec('dunya', () => { this.dunya.varis(d.la, d.lo, d.h); this.dunya.koy(d.la, d.lo, d.h, { bas: this.b.bas, yon: this.b.basYon }); this.yerAd = d.ad; }, { yazi: '', bekle: () => this.dunya.hazir, enAz: 0.3, enCok: 5, bitti: () => { this.dunya.hedefN = null; } });
  }
  dunyayaIn(la, lo, h = 6e6) {
    this.kur(); const y = this.b.gok.yer; la ??= y.enlem; lo ??= y.boylam;
    this.gec('dunya', async () => { this.dunya.kur(this.b.renderer); this.geceDoku(); this.dunya.koy(la, lo, h, { bas: this.b.bas, yon: this.b.basYon }); if (!this.dunya.kure) this.kureKur(); this.b.anlat(this.dunyaGordu || !this.b.xr ? '' : 'dunya'); this.dunyaGordu = true; });
  }
  /** Seçilen yere kararıp varılır: akan görüntü yormasın. Yer hazır olunca (en çok 5 sn) açılır. */
  var_(la, lo, h, ad = '', { az = 0, bitti, yer, ileride = true, adsiz } = {}) {
    const b = this.b, d = this.dunya; this.rota.dur(); d.varis(la, lo, h); this.bilNo++; this.yerAd = ad && !adsiz ? { ad, la, lo, h, yer } : null; /* adsiz: yazı yer adı değil, yalnız karanlıkta görünür */ if (this.menu === 'bilgi' || this.menu === 'yakin') this.menu = 'ana'; b.sus(); this.havaSil();
    this.konfor.karart(() => { if (this.yer === 'dunya') d.koy(la, lo, h, { bas: b.bas, yon: b.basYon, ileride, az }); }, { yazi: ad, bekle: () => this.yer !== 'dunya' || d.hazir, enAz: 0.6, enCok: 5, bitti: () => { d.hedefN = null; bitti?.(); b.yenile(); } });
  }
  geceDoku() { this.gece ??= this.uzay.doku('dunya-gece').then((t) => { this.dunya.geceKoy(t); }, () => { this.gece = null; }); }
  kureKur() {
    // karolar gelene kadar ve kutuplarda alttaki küre görünür
    this.uzay.doku('dunya').then((t) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(6371000 * 0.9965, 128, 80), new THREE.MeshBasicMaterial({ transparent: true, map: t })); m.material.color.setScalar(1.22); m.material.toneMapped = false; t.colorSpace = THREE.SRGBColorSpace; m.renderOrder = 11; m.frustumCulled = false; this.dunya.ic.add(m); this.dunya.kure = m;
    }, () => {});
  }
  istasyona(id) {
    this.kur(); this.tamamla(); if (this.haber.startsWith(ARAC[id].ad)) return; const no = ++this.istNo; this.haber = `${ARAC[id].ad} hazırlanıyor…`; this.b.yenile(); this.dunya.kur(this.b.renderer); this.geceDoku(); if (!this.dunya.kure) this.kureKur();
    this.ist.yukle(id).then((v) => { if (no === this.istNo) this.gec('istasyon', () => { this.ist.tak(v); this.ist.basla(this.b.bas, this.b.basYon); this.b.anlat(id); }); }, (e) => { console.warn('istasyon', e); if (no !== this.istNo) return; this.haber = 'Model yüklenemedi. İnternet bağlantını denetle.'; this.b.yenile(); });
  }

  // ---- panel
  durum() {
    const b = this.b, y = this.yer, ortakD = [...(b.xr ? [{ id: 'tuslar', ad: this.kart ? 'Tuşları gizle' : 'Tuşlar', secili: this.kart }] : []), { id: 'ses', ad: b.sesAcik() ? 'Sesi kapat' : 'Sesi aç' }, { id: 'salon', ad: 'Salona dön' }], keskinD = b.xr && katmanVar(b.renderer) ? [{ id: 'keskin', ad: 'Keskin çizim', secili: katmanAcik() }] : [];
    const uyari = this.konfor.disarida ? 'Başladığın yerden uzaklaştın, odan görünüyor. Halkanın içine dön. ' : this.haber ? this.haber + ' ' : '';
    const bul = this.bulDurum(uyari, ortakD); if (bul) return bul;
    const T = this.tur, secT = 'Bir yer seç: ekran bir an kararır, oranın üstünde açılır. Kaydırarak gitmek istersen çubuklarla uçabilirsin.';
    if (this.menu === 'yerler') return { baslik: 'Nereye gidelim?', alt: `${YER.length} yer, 81 il, ${FOTO.length} fotoğraf, ${TURLAR.length + FTUR.length} tur`, metin: uyari + secT, dugmeler: [{ id: 'ara', ad: 'Yer ara', secili: true }, { id: 'kayitli', ad: 'Kayıtlı yerler' }, ...Object.entries(KAT).map(([k, ad]) => ({ id: 'kat:' + k, ad })), { id: 'iller', ad: '81 il' }, { id: 'fotolar', ad: '360° fotoğraflar' }, { id: 'turlar', ad: 'Turlar' }, GERI] };
    if (this.menu === 'kat' || this.menu === 'iller') {
      const il = this.menu === 'iller', p = this.sayfali(il ? IL.map((q, i) => ({ id: 'il:' + i, ad: q[0] })) : YER.filter((q) => q.kat === this.kat).map((q) => ({ id: 'yer:' + q.k, ad: q.ad })));
      return { baslik: il ? 'Hangi il?' : KAT[this.kat], alt: p.alt, metin: uyari + secT, dugmeler: [...p.l, ...p.d, { id: 'yerler', ad: 'Geri' }] };
    }
    const fotoD = (l) => l.map((q) => ({ id: 'ft:' + q.k, ad: q.ad, secili: this.foto?.acik === q }));
    if (this.menu === 'fotolar') return { baslik: '360° fotoğraflar', alt: `${FOTO.length} fotoğraf`, metin: uyari + 'Gerçek yerlerde çekilmiş fotoğraflar: içine gir, başını çevirip her yana bak. Bir bölüm seç ya da haritadaki işaretlerden birine bas.', dugmeler: [...Object.entries(FKAT).map(([k, ad]) => ({ id: 'fk:' + k, ad, secili: this.foto?.acik?.kat === k })), { id: 'fotohar', ad: 'Haritada göster', secili: true }, { id: 'fotorast', ad: 'Şaşırt beni', secili: true }, GERI] };
    if (this.menu === 'fk') { const l = FOTO.filter((q) => q.kat === this.fkat), p = this.sayfali(fotoD(l)); return { baslik: FKAT[this.fkat], alt: [`${l.length} fotoğraf`, p.alt].filter(Boolean).join(' · '), metin: uyari + 'Birini seç ya da "Hepsini gezdir"e bas: fotoğraflar sırayla açılır, her biri anlatılır.', dugmeler: [...p.l, ...p.d, { id: 'tur:f' + this.fkat, ad: 'Hepsini gezdir', secili: true }, { id: 'fotolar', ad: 'Geri' }] }; }
    if (this.menu === 'fyer') return { baslik: 'Burada çekilenler', alt: `${this.fyer.f.length} fotoğraf`, metin: uyari + 'Bu yerde birden çok fotoğraf var. Hangisine girelim?', dugmeler: [...fotoD(this.fyer.f), GERI] };
    if (this.menu === 'turlar') return { baslik: 'Turlar', alt: '', metin: uyari + 'Bir tur seç, arkana yaslan: seni sırayla dolaştırır ve her yeri anlatır. İstediğin an durdurup kendin gezebilirsin.', dugmeler: [...TURLAR.map((q) => ({ id: 'tur:' + q.k, ad: q.ad })), { id: 'fotolar', ad: '360° fotoğraf turları' }, GERI] };
    if (this.menu === 'yakin') { const l = this.yakin; return { baslik: 'Yakındaki yerler', alt: l?.length ? 'Vikipedi\'de maddesi olan yerler, en önemlileri önce' : '', metin: uyari + (!l ? 'Aranıyor…' : l === 'yok' ? 'Liste gelmedi. İnternet bağlantını denetle ya da biraz sonra yeniden dene.' : l.length ? 'Seçtiğin yere gidersin; "Burası neresi?" ile hikâyesini okursun.' : 'Yakında maddesi olan bir yer bulunamadı. Bir kente ya da ünlü bir yere yaklaşıp yeniden dene.'), dugmeler: [...(Array.isArray(l) ? l.map((q, i) => ({ id: 'yk:' + i, ad: q.ad.replace(/, .*/, '') })) : []), { id: 'bilgi', ad: 'Burası neresi?' }, GERI] }; }
    if (this.menu === 'bilgi') {
      const q = this.bil, s = q?.sayfalar?.[q.s] ?? ''; return { baslik: q?.ad ?? 'Burası neresi?', alt: [q?.sayfalar?.length > 1 ? `Sayfa ${q.s + 1} / ${q.sayfalar.length}` : '', this.havaYaz()].filter(Boolean).join(' · '), metin: uyari + (q?.hal ?? s), foto: q?.foto?.url,
        kaynak: q?.sayfalar ? `Yazı: Vikipedi, CC BY-SA 4.0${q.foto ? ` · Fotoğraf: ${q.foto.hak}` : ''}` : undefined, dugmeler: [...(q?.sayfalar?.length > 1 ? [{ id: 'bilsayfa', ad: q.s + 1 < q.sayfalar.length ? 'Devamı ›' : 'Başa dön' }] : []), { id: 'yakin', ad: 'Yakındakiler' }, GERI, ...ortakD] };
    }
    if (y === 'foto' && this.foto.acik?.sokak) {
      const f = this.foto.acik, k = f.kom, t = f.t ? new Date(f.t).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' }) : ''; if (this.menu === 'sokak') return this.sokakDurum(uyari, ortakD);
      return { baslik: f.ad ? `Sokakta: ${f.ad}` : 'Sokak görünümü', alt: [t, k?.length ? `${k.length} yöne yürünebilir` : ''].filter(Boolean).join(' · '), metin: uyari + (f.uzak ? `Seçtiğin yere en yakın fotoğraf bu: ${kmYaz(f.uzak)} uzakta. ` : '') + (!this.foto.hazir ? 'Fotoğraf iniyor…' : k === null ? 'Çevredeki fotoğraflar aranıyor…' : f.komHata ? 'Çevredeki fotoğraflar gelmedi, bu yüzden oklar yok. Biraz sonra "Yeniden dene"ye bas.' : !k?.length ? 'Yakında başka fotoğraf yok; başını çevirip çevrene bakabilirsin.' : (b.xr ? 'Yerdeki oklardan birine ışını tutup tetiğe bas ya da sol çubuğu ileri it: baktığın yöne yürürsün.' : 'Yerdeki oklardan birine dokun ya da klavyede yukarı oka bas: o yöne yürürsün.') + ' Fotoğraf birkaç saniyede keskinleşir.'), kaynak: [`Fotoğraf: ${f.hak}`, this.foto.katman.yazi].filter(Boolean).join(' · '),
        dugmeler: [...(k?.length ? [{ id: 'skileri', ad: 'İleri yürü', secili: true }] : f.komHata ? [{ id: 'sktekrar', ad: 'Yeniden dene', secili: true }] : []), { id: 'fotodon', ad: 'Haritaya dön' }, { id: 'sokaklar', ad: 'Başka sokaklar' }, ...(k?.length ? [{ id: 'skhizala', ad: 'Okları hizala' }] : []), { id: 'skgoogle', ad: 'Google\'da bak' }, ...keskinD, ...ortakD] };
    }
    const turD = T ? [{ id: 'turonce', ad: '‹ Önceki' }, { id: 'tursonra', ad: 'Sonraki ›' }, { id: 'turdur', ad: T.bekle ? 'Tura devam' : 'Turda bekle', secili: true }, { id: 'turbitir', ad: 'Turu bitir' }] : [], turA = T ? `${T.q.ad} ${T.i + 1} / ${T.q.d.length}` : '';
    if (y === 'foto') { const f = this.foto.acik; return { baslik: f?.ad ?? '360° fotoğraf', alt: [turA, f && `Fotoğraf: ${f.hak}`].filter(Boolean).join(' · '), metin: uyari + (this.foto.hazir ? '' : 'Fotoğraf iniyor… ') + (f?.metin ?? ''), kaynak: this.foto.katman.yazi, dugmeler: [...turD, { id: 'fotodon', ad: 'Fotoğraftan çık' }, ...(T ? [] : [{ id: 'fotosonra', ad: 'Sıradaki fotoğraf', secili: true }, { id: 'fotorast', ad: 'Şaşırt beni' }, { id: 'fotolar', ad: 'Bütün fotoğraflar' }]), ...(f?.la !== undefined ? [{ id: 'fotoyer', ad: 'Yukarıdan bak' }] : []), ...(fotoYeri(f?.k) ? [{ id: 'yz:' + fotoYeri(f.k).k, ad: 'Bu yere in', secili: true }] : []), ...keskinD, ...ortakD] }; }
    if (this.menu === 'derin') {
      const n = 12, s = Math.ceil(DERIN.length / n); this.sayfa = (this.sayfa + s) % s; const a = this.derin.acik;
      return { baslik: a ? a.ad : 'Hubble ve Webb', alt: a ? `Görüntü: ${a.kim} · Credit: ${a.hak} · CC BY 4.0` : `${DERIN.length} görüntü · sayfa ${this.sayfa + 1} / ${s}`, metin: uyari + (a ? a.metin : 'Bir görüntü seç, önünde açılsın. Hepsi gökyüzünde gerçek yerlerinde de duruyor: mavi halkalı küçük resimler.'), dugmeler: [...BOL(DERIN.slice(this.sayfa * n), n).map((q) => ({ id: 'dr:' + q.k, ad: q.ad, secili: a === q })), { id: 'sayfa+', ad: 'Diğerleri' }, ...(a ? [{ id: 'tablobuyut', ad: this.derin.enBuyuk ? 'Küçült' : 'Büyüt', secili: true }, { id: 'tablokapat', ad: 'Görüntüyü kapat' }] : []), { id: 'ana', ad: 'Geri' }] };
    }
    if (y === 'uzay' && this.menu === 'uydu') { const l = ['Pluto', ...UYDU.map((q) => q.k), 'iss', 'hubble', ...ARACLAR.map((q) => q.k)], ad = (k) => (k === 'iss' ? 'Uzay istasyonu' : k === 'hubble' ? 'Hubble' : k === 'Pluto' ? 'Plüton' : [...UYDU, ...ARACLAR].find((q) => q.k === k).ad); return { baslik: 'Uydular ve uzay araçları', alt: '', metin: uyari + 'Yüzeyler uzay araçlarının gerçek görüntülerinden. Uyduların boyları birbirine göre doğru.', dugmeler: [...l.map((k) => ({ id: k === 'iss' || k === 'hubble' ? k : 'git:' + k, ad: ad(k), secili: this.secili?.gid === k })), GERI] }; }
    if (y === 'uzay' && this.menu === 'sayi' && SAYI[this.secili?.gid]) { const g = this.secili.gid, c = b.gok.cisim.get(g), L = c && g !== 'Earth' ? [['Şu an Dünya\'ya uzaklığı', b.uzaklik(c.uzaklik)], ['Işığının bize gelmesi', sure(c.uzaklik / 299792.458)]] : []; return { baslik: `${this.secili.ad}: sayılarla`, alt: '', metin: uyari + [...SAYI[g], ...L].map((q) => q.join(': ')).join('\n'), dugmeler: [{ id: 'biliyor', ad: 'Biliyor musun?' }, GERI, ...ortakD] }; }
    if (y === 'uzay' && this.menu === 'biliyor' && BILIYOR[this.secili?.gid]) return { baslik: `${this.secili.ad}: biliyor musun?`, alt: '', metin: uyari + BILIYOR[this.secili.gid], dugmeler: [{ id: 'sayi', ad: 'Sayılarla' }, GERI, ...ortakD] };
    if (y === 'uzay') {
      const s = this.secili, y2 = s && s.tur !== 'gezegen' ? b.yazi(s) : null, u = this.uzay.yakin?.o; let baslik = 'Uzaydasın', alt = turA || (u ? `En yakın: ${u.ad}` : ''), metin = b.xr ? METIN.uzay : METIN.uzayE;
      if (s) { baslik = s.ad; metin = y2 ?? hikaye(s.id) ?? ''; const c = b.gok.cisim.get(s.gid); if (c && s.gid !== 'Earth' && !T) alt = `Dünya'dan şu an ${b.uzaklik(c.uzaklik)} · ışığı ${sure(c.uzaklik / 299792.458)} yolda`; else if (s.tur === 'yildiz' || s.tur === 'takim') alt = s.tur === 'yildiz' ? 'Yıldız' : 'Takımyıldız'; }
      return { baslik, alt, metin: uyari + metin, kaynak: (s ? s.gid : u?.id) === 'Earth' && this.uzay.cisim.get('Earth').bgHedef ? `Bulutlarıyla ${this.dunkuGun} günü: NASA GIBS / ESDIS, NOAA-20 uydusu VIIRS. Uydunun çekemediği kutup gecesinde eski harita görünür.` : GORUNTU[s?.gid] ?? '', dugmeler: T ? [...turD, ...(SAYI[s?.gid] ? [{ id: 'sayi', ad: 'Sayılarla' }] : []), ...ortakD] : [...CISIM.filter((c) => c.id !== 'Pluto').map((c) => ({ id: 'git:' + c.id, ad: c.ad, secili: s?.gid === c.id })), { id: 'uydu', ad: 'Uydular, araçlar' }, { id: 'in', ad: 'Dünya\'ya in' }, { id: 'yzgit:Moon', ad: 'Ay\'a in', secili: s?.gid === 'Moon' }, { id: 'yzgit:Mars', ad: 'Mars\'a in', secili: s?.gid === 'Mars' }, { id: 'derin', ad: 'Bulutsular' }, { id: 'fotolar', ad: '360° fotoğraflar' }, { id: 'turlar', ad: 'Turlar' }, ...(s?.gid === 'Moon' || s?.gid === 'Mars' ? [{ id: 'ayakbas', ad: s.gid === 'Moon' ? 'Ay\'da 360° fotoğraf' : 'Mars\'ta 360° fotoğraf' }] : []), ...(SAYI[s?.gid] ? [{ id: 'sayi', ad: 'Sayılarla' }] : []), ...((s ? s.gid : u?.id) === 'Earth' ? [{ id: 'dunku', ad: this.uzay.cisim.get('Earth').bgYol ? 'Görüntü iniyor…' : 'Dünkü görüntü', secili: !!this.uzay.cisim.get('Earth').bgHedef }] : []), { id: 'cizgi', ad: 'Çizgiler', secili: this.cizgi }, ...ortakD] };
    }
    if (y === 'istasyon') {
      const k = this.ist.id, [la, lo] = enBoy(this.dunya.C), s = this.secili;
      return { baslik: s ? s.ad : ARAC[k].ad, alt: s ? (s.tur === 'yildiz' ? 'Yıldız' : 'Takımyıldız') : `Altındaki yer: ${koord(la, lo)} · yükseklik ${metre(this.dunya.boy)} · hız saatte ${sayi(Math.round(((this.ist.surat ?? 0) * 3.6) / 100) * 100)} km`, metin: uyari + (this.ist.yaklasik ? 'Güncel yörünge alınamadı, yer yaklaşık. ' : '') + (s ? b.yazi(s) : METIN[k]), kaynak: KAYNAK, dugmeler: [{ id: k === 'iss' ? 'hubble' : 'iss', ad: k === 'iss' ? 'Hubble\'a git' : 'İstasyona git' }, { id: 'altin', ad: 'Aşağıya in' }, { id: 'uzayadon', ad: 'Uzaya dön' }, { id: 'derin', ad: 'Bulutsular' }, { id: 'gercek', ad: 'Gerçek ışık', secili: this.dunya.gercek }, ...ortakD] };
    }
    if (y === 'yuzey') return this.yuzeyDurum(uyari, ortakD, turD, turA, keskinD);
    if (this.menu === 'rota') return this.rotaDurum(uyari, ortakD);
    const d = this.dunya, ag = d.hataSay > 6 ? 'Harita gelmiyor, internet bağlantını denetle. ' : '';
    const bur = this.burasi(), yz = bur && this.yerAd.yer?.metin, hv = d.h < 80000 ? this.havaYaz() : '', yf = d.h < 30000 && d.la !== undefined ? this.fotoPin.yakin(d.la, d.lo, Math.max(3000, d.h * 1.2)) : null; this.fyerYakin = yf;   // yakında bir 360° fotoğraf varsa düğmesi çıkar
    return { baslik: bur || (d.yakinAd && d.h < 60000 ? d.yakinAd : 'Dünya'), alt: [turA, hv || koord(d.la ?? 0, d.lo ?? 0), `yerden ${metre(d.h)}`].filter(Boolean).join(' · '), metin: uyari + ag + (yz || (b.xr ? METIN.dunya : METIN.dunyaE)), kaynak: KAYNAK + (d.h < 20000 && ulkeAt(d.la ?? 0, d.lo ?? 0) ? ' · ' + ulkeAt(d.la, d.lo).hak : '') + (hv ? ' · Hava: Open-Meteo.com' : ''), dugmeler: T ? [...turD, { id: 'bilgi', ad: 'Burası neresi?' }, ...ortakD] : [{ id: 'yerler', ad: 'Yerler ve turlar', secili: true }, { id: 'rota', ad: this.rota.hal === 'b' ? 'Rota: varışı seç' : this.rota.seciyor ? 'Rota: seçiliyor' : this.rota.hal === 'var' ? 'Rotan' : 'Yol tarifi, ölçme', secili: true }, { id: 'ara', ad: 'Yer ara' }, { id: 'bilgi', ad: 'Burası neresi?' }, { id: 'cevre', ad: 'Çevrede bul' }, { id: 'sokaklar', ad: 'Sokak görünümü' }, ...(Object.keys(this.bulPin.pin).length ? [{ id: 'pinsil', ad: 'İşaretleri kaldır' }] : []), ...(yf ? [{ id: yf.f.length > 1 ? 'fyer' : 'ft:' + yf.f[0].k, ad: `360°: ${yf.f[0].ad}`, secili: true }] : []), { id: 'fotolar', ad: '360° fotoğraflar' }, ...(this.fotoHar ? [{ id: 'fotoharsil', ad: 'İşaretleri gizle' }] : []), { id: 'evim', ad: 'Bulunduğum yer' }, { id: 'yerein', ad: d.h > 30 ? 'Yere in' : 'Havalan' }, { id: 'kusbakisi', ad: 'Yukarı çık' }, { id: 'adlar', ad: 'Yer adları', secili: d.adAcik }, { id: 'gercek', ad: 'Gerçek ışık', secili: d.gercek }, { id: 'iss', ad: 'İstasyon' }, { id: 'uzayadon', ad: 'Uzaya dön' }, ...ortakD] };
  }
  /** Rota paneli: başlangıç, varış, sonuç */
  rotaDurum(uyari, ortakD) {
    const b = this.b, r = this.rota, x = b.xr, sec = [{ id: 'rtburasi', ad: this.burasi() ? 'Burası' : 'Altımdaki yer' }, { id: 'rtevim', ad: 'Bulunduğum yer' }, { id: 'rtara', ad: 'Adres ara' }], yaz = (q) => q.ad || 'seçtiğin nokta', geri = { id: 'ana', ad: 'Haritaya dön' };
    const goster = x ? 'ışını tut ve tetiğe bas' : 'üstüne dokun', uz = ' Uzaktaysa önce oraya git, sonra seç.';
    if (r.hal === 'a' && r.hedef) sec.unshift(sec.splice(1, 1)[0]);
    if (r.hal === 'a') return { baslik: 'Rota: nereden?', alt: r.hedef ? `Varış: ${r.hedef.ad}` : '1 / 2 · başlangıç', metin: uyari + `Yolun başlayacağı binayı ya da sokağı göster: ${goster}.${uz}`, dugmeler: [...sec, { id: 'yerler', ad: 'Yerler ve turlar' }, { id: 'olc', ad: 'Mesafe ölç' }, { id: 'rtsil', ad: 'Vazgeç' }, geri, ...ortakD] };
    if (r.hal === 'b') return { baslik: 'Rota: nereye?', alt: '2 / 2 · varış', metin: uyari + `Başlangıç: ${yaz(r.a)}. Şimdi gitmek istediğin yeri göster: ${goster}.${uz}`, dugmeler: [...sec, { id: 'yerler', ad: 'Yerler ve turlar' }, { id: 'rtsil', ad: 'Vazgeç' }, geri, ...ortakD] };
    const kipler = Object.entries(KIP).map(([k, q]) => { const w = r.sonuc[k]; return { id: 'rtkip:' + k, ad: w ? `${q.kisa ?? q.ad} ${sureKisa(w.l[w.i].s)}` : r.yok[k] ? `${q.ad}: yol yok` : q.ad, secili: r.kip === k }; }), son = [{ id: 'olc', ad: 'Mesafe ölç' }, { id: 'rtters', ad: 'Ters yön' }, { id: 'rtyeni', ad: 'Yeni rota' }, { id: 'rtsil', ad: 'Rotayı sil' }, geri, ...ortakD], q = r.bulunan;
    if (r.kip === 'toplu') return this.topluDurum(uyari, kipler, geri, `${yaz(r.a)} → ${yaz(r.b)}`);
    if (!q) return { baslik: r.hal === 'araniyor' ? 'Yol aranıyor…' : r.hal === 'yok' ? 'Yol bulunamadı' : 'Yol hesaplanamadı', alt: r.a && r.b ? `${yaz(r.a)} → ${yaz(r.b)}` : '', metin: uyari + (r.hal === 'araniyor' ? 'Yol ağı taranıyor.' : r.hal === 'yok' ? `Bu iki yer arasında ${KIP[r.kip].ile.toLowerCase()} gidilecek bir yol yok: arada deniz olabilir ya da seçtiğin nokta yollardan çok uzak.` : 'Yol servisi yanıt vermedi. İnternet bağlantını denetle ya da biraz sonra yeniden dene.'), kaynak: ROTA_KAYNAK, dugmeler: [...kipler, ...(r.hal === 'hata' ? [{ id: 'rtkip:' + r.kip, ad: 'Yeniden dene', secili: true }] : []), ...son] };
    const hv = this.hvYer && kusUcusu(this.hvYer, r.b) < 30000 ? this.hv : null, sa = { hour: '2-digit', minute: '2-digit' };   // varılacak yerin kendi saati biliniyorsa o
    const var_ = hv ? new Date(Date.now() + (hv.fark + q.s) * 1000).toLocaleTimeString('tr-TR', { ...sa, timeZone: 'UTC' }) : (Math.abs(r.b.lo / 15 + new Date().getTimezoneOffset() / 60) > 2.5 ? 'senin saatinle ' : '') + new Date(Date.now() + q.s * 1000).toLocaleTimeString('tr-TR', sa), g = r.gez, uzak = Math.max(q.uzakA, q.uzakB), sc = r.sonuc[r.kip], obur = sc.l.length > 1 ? sc.l[(sc.i + 1) % sc.l.length] : null, ad = g && !g.bitti ? q.tarif[r.adimAt(g.m) + 1] : null;
    const m = [ad ? `Sırada: ${ad.ne[1]}${ad.q ? ', ' + ad.q : ''}.` : '', `${yaz(r.a)} → ${yaz(r.b)}.`, q.yollar.length ? `Başlıca yollar: ${q.yollar.join(', ')}.` : '', `Kuş uçuşu ${kmYaz(kusUcusu(r.a, r.b))}.`, q.s < 64800 ? `Şimdi çıksan ${var_} dolaylarında varırsın.` : '', [q.parali && 'paralı yol', q.feribot && 'feribot'].filter(Boolean).join(' ve ').replace(/^./, (h) => 'Yolda ' + h).replace(/$/, (q.parali || q.feribot) ? ' var.' : ''), r.kip === 'araba' ? 'Süre trafiksiz hesaplanır; o anki trafik için "Google\'da aç".' : q.cikis > 4 || q.inis > 4 ? `Yol boyunca ${q.cikis} metre çıkış, ${q.inis} metre iniş var.` : '', uzak > 250 ? `Yol, seçtiğin noktadan ${kmYaz(uzak)} uzakta ${q.uzakA > q.uzakB ? 'başlıyor' : 'bitiyor'}.` : ''].filter(Boolean).join(' ');
    return { baslik: `${sureYaz(q.s)} · ${kmYaz(q.m)}`, alt: `${KIP[r.kip].ile}${g ? ` · ${kmYaz(g.m)} gidildi${r.sokakAt(g.m) ? ' · ' + r.sokakAt(g.m) : ''}` : ''}`, metin: uyari + m, kaynak: ROTA_KAYNAK, dugmeler: [{ id: 'rtizle', ad: !g ? 'Yolu izle' : g.bitti ? 'Baştan izle' : g.bekle ? 'Devam et' : 'Durdur', secili: true }, { id: 'tarif', ad: 'Adım adım tarif', secili: true }, ...kipler, ...(obur ? [{ id: 'rtbaska', ad: `Öbür yol ${sureKisa(obur.s)}` }] : []), { id: 'rtust', ad: 'Yukarıdan gör' }, { id: 'google', ad: 'Google\'da aç' }, ...son] };
  }
  /** Toplu taşıma: seçenekler listede (saatleri, hatları, süresi), seçilen haritada; Google yedek durur */
  topluDurum(uyari, kipler, geri, yol) {
    const r = this.rota, q = r.bulunan, l = r.sonuc.toplu, g = r.gez, son = [...kipler, { id: 'rtters', ad: 'Ters yön' }, { id: 'rtyeni', ad: 'Yeni rota' }, { id: 'rtsil', ad: 'Rotayı sil' }, geri], google = { id: 'google', ad: 'Google\'da aç', secili: !q && r.hal !== 'araniyor' };
    if (!q) return { baslik: { araniyor: 'Seferler aranıyor…', yok: 'Sefer bulunamadı' }[r.hal] ?? 'Sefer bilgisi gelmedi', alt: yol, metin: uyari + ({ araniyor: 'Otobüs, metro, tren ve vapur tarifelerine bakılıyor.', yok: 'Bu iki yer arasında tarifesi açık bir sefer yok. Şehrin tarifesi yayımlanmamış ya da eskimiş olabilir, duraklar da 30 dakikalık yürüyüşten uzak olabilir. Google Haritalar\'da bakabilirsin.' }[r.hal] ?? 'Sefer servisi yanıt vermedi. Biraz sonra yeniden dene ya da Google Haritalar\'da bak.'), kaynak: TOPLU_KAYNAK, dugmeler: [...(r.hal === 'araniyor' ? [] : [google]), ...(r.hal === 'hata' ? [{ id: 'rtkip:toplu', ad: 'Yeniden dene', secili: true }] : []), ...son] };
    const gecti = (w) => w.kalkis < Date.now() - 90000;
    return { baslik: `${sureYaz(q.s)} · ${saat(q.kalkis, q.tz)} – ${saat(q.varis, q.tzV)}`, alt: g ? `Toplu taşımayla · ${kmYaz(g.m)} gidildi · ${r.sokakAt(g.m)}` : yol, metin: uyari + (r.eski ? 'Yeni saatler alınamadı, eskisi duruyor. ' : '') + topluYazi(q), kaynak: TOPLU_KAYNAK, liste: l.l.map((w, i) => ({ id: 'rtsefer:' + i, ad: `${saat(w.kalkis, w.tz)} – ${saat(w.varis, w.tzV)}`, alt: w.hat.map((h) => h.ad).join(' › ') + ` · ${sureKisa(w.yuru)} yürüyüş`, sag: gecti(w) ? 'saati geçti' : sureKisa(w.s), secili: i === l.i })), dugmeler: [...(gecti(q) ? [{ id: 'rtkip:toplu', ad: 'Seferleri yenile', secili: true }] : []), { id: 'tarif', ad: 'Adım adım', secili: true }, { id: 'rtizle', ad: !g ? 'Yolu izle' : g.bitti ? 'Baştan izle' : g.bekle ? 'Devam et' : 'Durdur', secili: true }, { id: 'rtust', ad: 'Yukarıdan gör' }, google, ...son] };
  }
  /** Rota için bir nokta: ilk basışta başlangıç, ikincide varış. Üçüncü basış yeni rota başlatır. */
  rotaNokta(q, uzaktan) {
    const r = this.rota; this.araNo++; this.istNo++; if (this.tur) this.turBitir(); if (!r.seciyor) { r.sil(); r.hal = 'a'; } const son = r.hal === 'b', is = r.koy(q, () => this.b.yenile()); this.menu = 'rota'; this.haber = ''; this.adimI = 0;
    if (!son && r.hedef) { const h = r.hedef; r.hedef = null; r.uzaktan = true; this.rotaNokta(h, true); return; }
    // listeden, aramadan ya da konumdan seçilen uçlar görüş alanında olmayabilir: yol bulununca yukarıdan gösterilir
    r.uzaktan = (son && r.uzaktan) || !!uzaktan; if (son) is.then(() => { if (r.uzaktan && r.hal === 'var' && this.yer === 'dunya') this.rotaUst(); }); this.b.yenile();
  }
  /** kumandadaki kısa A / X basışı ya da seçim sürerken tetik */
  rotaIsin(o, d) {
    if (this.konfor.karanlik || this.yer !== 'dunya') return false; const h = this.dunya.isabet(o, d); if (!h || h.u > 4e5) { this.haber = this.yerYok(); this.b.yenile(); return false; }
    this.rotaNokta(h); return true;
  }
  yerYok() { return this.dunya.h > 3e5 ? 'Çok yüksektesin: önce "Yerler ve turlar"dan bir yere git ya da alçal, sonra seç.' : this.b.xr ? 'Orada yer yok: ışını yeryüzüne tut.' : 'Orada yer yok: yeryüzüne dokun.'; }
  rotaUst() { const r = this.rota, q = r.bulunan; if (!q) return; let a = 90, b = -90, c = 180, e = -180; for (let i = 0; i < q.n; i++) { a = Math.min(a, q.la[i]); b = Math.max(b, q.la[i]); c = Math.min(c, q.lo[i]); e = Math.max(e, q.lo[i]); } const la = (a + b) / 2, lo = (c + e) / 2, boy = Math.max((b - a) * 111000, (e - c) * 111000 * Math.cos(la * 0.01745)); this.var_(la, lo, Math.max(200, boy * 0.7), sureYaz(q.s) + ' · ' + kmYaz(q.m), { ileride: 1.9, adsiz: true }); this.b.bak?.(-0.42); this.menu = 'rota'; }
  rotaIzle() {
    this.b.bak?.(-0.32);
    const r = this.rota, g = r.gez; if (g && !g.bekle) { g.bekle = true; return; } if (g && !g.birakti && !g.bitti) { r.devam(); return; }
    const m = g && !g.bitti ? g.m : 0, { h } = r.olcu(), u = r.yerAt(m), [la, lo] = enBoy(u); this.var_(la, lo, h, m ? '' : 'Yola çıkıyoruz', { adsiz: true, ileride: ARKA, az: r.basYon(h, m), bitti: () => { if (this.menu !== 'rota' || !r.bulunan) return; r.basla(); r.gez.m = m; r.gez.bitince = () => this.b.yenile(); } }); this.menu = 'rota';
  }
  havaYaz() { const h = this.hv; return h ? `saat ${Bilgi.saat(h.fark)} · ${h.derece}°C${h.gok ? ', ' + h.gok : ''}` : ''; }
  /** başka yere gidildi: eski yerin havası ve saati yazmasın, yoldaki yanıtı da sayılmasın */
  havaSil() { this.hv = this.hvYer = null; this.hvNo = (this.hvNo ?? 0) + 1; }
  /** O yerin şu anki havası: panelde yazar, gökteki bulutlar da ona göre olur. */
  havaBak(la, lo) {
    const no = (this.hvNo = (this.hvNo ?? 0) + 1); this.hvYer = { la, lo, t: this.zaman };
    Bilgi.hava(la, lo).then((h) => { if (no !== this.hvNo) return; this.hv = h; this.b.yenile(); }, () => { if (no === this.hvNo) { this.hv = null; this.hvYer.t += 50; } });
  }
  /** baktığın yer: seçilip varılan yer, yoksa bakış yönünde ışının değdiği nokta */
  bakilan() { const d = this.dunya, q = this.burasi() && this.yerAd; if (q) return q; const p = this.yereCarp(this.b.bas, this.b.basYon); return p && p.u < Math.max(4000, d.h * 4) ? { la: p.la, lo: p.lo } : { la: d.la, lo: d.lo }; }
  yaricap() { return Math.min(10, Math.max(4, (this.dunya.h / 1000) * 3)); }
  async bilgiAc() {
    const no = ++this.bilNo, w = this.menu === 'kart' && this.kartQ, q = w ? { ad: w.ad, la: w.la, lo: w.lo, yer: { viki: w.ek?.viki } } : this.bakilan(), b = this.b; this.menu = 'bilgi'; this.bil = { ad: q.ad, hal: 'Aranıyor…', s: 0 }; b.yenile();
    try {
      let ad = q.yer?.viki; if (!ad) { const l = await Bilgi.cevre(q.la, q.lo, this.yaricap()); const k = (q.ad ?? this.dunya.yakinAd ?? '').toLocaleLowerCase('tr'), e = k && l.find((w) => w.ad.toLocaleLowerCase('tr').replace(/[,(].*/, '').trim() === k); ad = (e ?? l[0])?.ad; }
      const m = ad && (await Bilgi.madde(ad)); if (no !== this.bilNo) return; this.bil = m ? { ...m, s: 0 } : { ad: q.ad, hal: 'Burası için bir yazı bulunamadı. Bir kente ya da ünlü bir yere yaklaşıp yeniden dene.', s: 0 };
    } catch { if (no !== this.bilNo) return; this.bil = { ad: q.ad, hal: 'Bilgi gelmedi. İnternet bağlantını denetle ya da biraz sonra yeniden dene.', s: 0 }; }
    b.yenile();
  }
  async yakinAc() {
    const no = ++this.bilNo, q = this.bakilan(); this.menu = 'yakin'; this.yakin = null; this.b.yenile(); let l;
    try { l = (await Bilgi.cevre(q.la, q.lo, this.yaricap())).filter((w) => w.ad !== q.yer?.viki).slice(0, 14); } catch { l = 'yok'; }
    if (no === this.bilNo) { this.yakin = l; this.b.yenile(); }
  }
  // ---- turlar: her durakta anlatım bitince (ses kapalıysa okuma süresi kadar) sıradakine geçer
  turBasla(k) { this.tur = { q: [...TURLAR, ...FTUR].find((q) => q.k === k), i: -1, bekle: false }; this.turGit(1); }
  turGit(yon) {
    const T = this.tur; if (!T) return; T.i += yon; if (T.i < 0) T.i = 0; T.vardi = 0; T.bekle = T.sesle = false; this.menu = 'ana';
    if (T.i >= T.q.d.length) { this.turBitir(); this.haber = `${T.q.ad} bitti.`; this.b.yenile(); return; }
    const k = T.q.d[T.i], i = T.i, varinca = () => { if (this.tur === T && T.i === i) T.vardi = this.zaman; };
    if (T.q.uzay) { if (this.yer !== 'uzay') { this.kur(); this.tamamla(); this.gec('uzay', () => { this.uzay.hesapla(this.b.gok.tarih); this.uzay.basla(this.b.bas, this.b.basYon, k); this.gordu = true; this.secG(k); varinca(); }); } else { this.uzayaGit(k); T.yolda = true; } }
    else if (T.q.foto) this.fotoyaGit(FOTO.find((q) => q.k === k), varinca);
    else if (T.q.yuzey) { const q = yuzYer(k); this.yuzeyeIn(q.g, q, varinca); }
    else this.yereGit(yerBul(k), varinca);
    T.oku = 4 + (T.q.foto ? FOTO.find((q) => q.k === k).metin : T.q.uzay ? (hikaye((this.uzay?.cisim.get(k) ? 'gz:' : 'uy:') + k) ?? '') : (T.q.yuzey ? yuzYer(k) : yerBul(k)).metin).length / 15;
  }
  turBitir() { this.tur = null; }
  turAdim(oynadi) {
    const T = this.tur; if (!T) return; if (T.q.foto) T.vardi = this.yer === 'foto' && this.foto.hazir && this.foto.acik?.k === T.q.d[T.i] && !this.konfor.karanlik ? T.vardi || this.zaman : 0;   // yavaş bağlantıda fotoğraf gelene kadar bekler
    if (oynadi && !T.bekle && T.vardi) { T.bekle = true; this.b.yenile(); }
    if (T.yolda && !this.uzay.oto) { T.yolda = false; T.vardi = this.zaman; }
    if (T.bekle || !T.vardi || this.menu !== 'ana') return; const g = this.zaman - T.vardi;
    // ses çalarken onu bekle; ses yoksa yazıyı okuyacak kadar
    if (g > (this.b.sesAcik() && !sesBitti() ? 90 : this.b.sesAcik() && T.sesle ? 5 : T.oku)) { T.sesle = false; this.turGit(1); } else if (this.b.sesAcik() && !sesBitti()) T.sesle = true;
  }
  /** seçilip varılan yerin adı; ondan uzaklaşınca boş (yükselince bir süre durur, sınırı varış yüksekliğine göre) */
  burasi() { const q = this.yerAd, d = this.dunya; return q && d.la !== undefined && Math.hypot((d.la - q.la) * 111000, (d.lo - q.lo) * 111000 * Math.cos((q.la * Math.PI) / 180)) < Math.max(4000, Math.min(d.h * 4, Math.max(60000, (q.h ?? 2500) * 8))) ? q.ad : ''; }
  /** yoldaki istasyon modeli ya da arama sonucu artık geçersiz */
  vazgec() { this.istNo++; this.araNo++; this.bilNo++; this.haber = ''; if ((this.menu === 'bilgi' && this.bil?.hal) || (this.menu === 'yakin' && !this.yakin)) this.menu = 'ana'; }
  bas_(id) {
    const b = this.b, d = this.dunya, [k, v] = id.split(':'); 
    // yalnız başka yere götüren düğmeler yoldaki istasyonu ve aramayı iptal eder; ses, çizgi gibi olanlar "hazırlanıyor" yazısına da dokunmaz
    if (['yer', 'il', 'yk', 'ft', 'tur', 'yerein', 'kusbakisi', 'evim', 'ara', 'cv', 'cl', 'ky', 'cevre', 'sk', 'skbura', 'fotodon', 'fotorast', 'fotohar', 'ayakbas', 'rtsil', 'rtyeni', 'rtara', 'olc', 'yz', 'yzgit', 'yzobur', 'yzuzay', 'yzyor'].includes(k)) this.vazgec(); else if (!/hazırlanıyor|aranıyor/.test(this.haber)) this.haber = '';
    if (this.yer === 'istasyon' && this.secili) { this.secili = null; b.S.takimMalz.uniforms.uSecili.value = -1; }
    if (this.tur && ['git', 'yer', 'il', 'yk', 'ft', 'yerein', 'kusbakisi', 'evim', 'ara', 'cv', 'cl', 'ky', 'rota', 'olc', 'sk', 'skbura', 'in', 'altin', 'iss', 'hubble', 'uzayadon', 'salon', 'fotodon', 'fotoyer', 'fotorast', 'fotohar', 'ayakbas', 'yz', 'yzgit', 'yzobur', 'yzuzay', 'yzyor', 'yzin', 'yzust'].includes(k)) this.turBitir();
    if (this.olc && !['olc', 'olcgeri', 'olcsil', 'olcalan', 'ses', 'tuslar'].includes(k)) this.olc.acik = false;
    if (/^yz/.test(k)) this.yuzeyBas(k, v, id);
    else if (k === 'git') this.uzayaGit(v);
    else if (k === 'yer') { this.menu = 'ana'; this.yereGit(yerBul(v)); }
    else if (k === 'il') { const [ad, la, lo] = IL[+v]; this.menu = 'ana'; this.yereGit({ ad, la, lo, h: 2500, viki: `${ad} (il)` }); }
    else if (k === 'yk') { const q = this.yakin?.[+v]; if (q) { this.menu = 'ana'; this.yereGit({ ad: q.ad.replace(/, .*/, ''), la: q.la, lo: q.lo, h: 350, viki: q.ad }); } }
    else if (k === 'ft') this.fotoyaGit(FOTO.find((q) => q.k === v));
    else if (k === 'kat') { this.kat = v; this.menu = 'kat'; this.sayfa = 0; }
    else if (k === 'tur') this.turBasla(v);
    else if (id === 'turonce') this.turGit(-1); else if (id === 'tursonra') this.turGit(1);
    else if (id === 'turdur') { this.tur.bekle = !this.tur.bekle; if (!this.tur.bekle && sesBitti()) this.turGit(1); }
    else if (id === 'turbitir') this.turBitir();
    else if (id === 'fotodon') this.fotodanDon();
    else if (id === 'sokaklar') { this.sokakYok = null; this.menu = 'sokak'; } else if (k === 'sk') { this.sokakYok = null; this.menu = 'ana'; this.sokagaGir(SOKAK_YER[+v]); } else if (id === 'skbura') { this.sokakYok = null; this.menu = 'ana'; const q = this.bakilan(); this.sokagaGir({ la: q.la, lo: q.lo, ad: q.ad }); }
    else if (id === 'skileri') this.sokakYuru(this.oklar.yonde(b.basYon) ?? this.oklar.l[0]); else if (id === 'skhizala') this.sokakHizala(); else if (id === 'sktekrar') this.sokakta(this.foto.acik);
    else if (id === 'skgoogle') { const q = this.yer === 'foto' ? this.foto.acik : this.sokakYok ?? this.bakilan(); b.googleAc(`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${q.la.toFixed(6)}%2C${q.lo.toFixed(6)}`, 'Google Sokak Görünümü\'nde aç'); }
    else if (id === 'fotosonra') this.fotoyaGit(FOTO[(FOTO.indexOf(this.foto.acik) + 1) % FOTO.length]);
    else if (k === 'fk') { this.fkat = v; this.menu = 'fk'; this.sayfa = Math.max(0, Math.floor(FOTO.filter((q) => q.kat === v).indexOf(this.foto?.acik) / 12)); }
    else if (id === 'fotorast') { const g = (this.gorulen ??= new Set()); if (this.foto?.acik) g.add(this.foto.acik.k); let l = FOTO.filter((q) => !g.has(q.k)); if (!l.length) { g.clear(); l = FOTO.filter((q) => q !== this.foto?.acik); } const f = l[Math.floor(Math.random() * l.length)]; g.add(f.k); this.fotoyaGit(f); }
    else if (id === 'fyer') { this.fyer = this.fyerYakin; this.menu = 'fyer'; } else if (id === 'fotohar') this.fotoHarita(); else if (id === 'fotoharsil') this.fotoHar = false;
    else if (id === 'ayakbas') this.fotoyaGit(FOTO.find((q) => q.don === this.secili?.gid) ?? FOTO[0]);
    else if (id === 'fotoyer') { const f = this.foto.acik; this.yereGit({ ad: f.ad, la: f.la, lo: f.lo, h: 700 }); }
    else if (k === 'tus') this.tus(v);
    else if (k === 'srg') { const q = this.ar.l[+v]; if (q) this.arSec(q); } else if (k === 'snc') { const q = this.sonuc?.l?.[+v]; if (q) this.arSec(q); }
    else if (k === 'ky') { const q = Yer.kayitlar()[+v]; if (q) this.kartAc(q, true); } else if (k === 'cl') { const q = this.cev?.l?.[+v]; if (q) this.kartAc(q, true); }
    else if (k === 'cv') { this.cevreBul(v); return; } else if (k === 'kr') this.kartBas(v);
    else if (id === 'cevre') { this.cevKart = this.menu === 'kart' || (this.menu === 'cevrel' && this.cevKart); this.menu = 'cevre'; } else if (id === 'cevrel' || id === 'sonuc') this.menu = id;
    else if (id === 'cevust') { const { l, yer } = this.cev; this.var_(yer.la, yer.lo, THREE.MathUtils.clamp(l.at(-1).u * 1.1, 400, 40000), `Çevrede: ${this.cev.kat.ad}`, { ileride: 1.5, adsiz: true }); b.bak?.(-0.5); }
    else if (id === 'pinsil') { this.bulPin.temizle(); this.cev = null; this.menu = 'ana'; }
    else if (id === 'olc') { if (this.rota.seciyor) this.rota.sil(); this.menu = 'olc'; this.olc.acik = true; } else if (id === 'olcgeri') this.olc.geri(); else if (id === 'olcsil') this.olc.sil(); else if (id === 'olcalan') { this.olc.alan = !this.olc.alan; this.olc.kur(); }
    else if (id === 'tarif') this.adimaGit(this.rota.gez ? this.rota.adimAt(this.rota.gez.m) : this.adimI ?? 0); else if (k === 'ta') this.adimaGit(+v); else if (id === 'taonce') this.adimaGit(this.adimI - 1); else if (id === 'tasonra') this.adimaGit(this.adimI + 1);
    else if (id === 'rtbaska') { this.rota.baska(); this.adimI = 0; }
    else if (k === 'rtkip') { this.adimI = 0; this.rota.hesapla(() => b.yenile(), v); }
    else if (id === 'rota') { this.menu = 'rota'; if (this.rota.hal === 'bos') { this.rota.hal = 'a'; b.anlat('rota'); } }
    else if (id === 'rtyeni') { this.rota.sil(); this.rota.hal = 'a'; } else if (id === 'rtsil') { this.rota.sil(); this.menu = 'ana'; } else if (id === 'rtters') { this.adimI = 0; this.rota.ters(() => b.yenile()); }
    else if (id === 'rtizle') this.rotaIzle(); else if (id === 'rtust') this.rotaUst();
    else if (id === 'rtburasi') { const q = this.burasi() ? this.yerAd : null; this.rotaNokta(q ? { la: q.la, lo: q.lo, ad: q.ad } : { la: d.la, lo: d.lo }, true); }
    else if (id === 'rtevim') this.evim((la, lo) => this.rotaNokta({ la, lo, ad: 'Bulunduğun yer' }, true));
    else if (id === 'rtara') this.aramaAc(true); else if (id === 'google') b.googleAc(googleBag(this.rota.a, this.rota.b, this.rota.kip), this.rota.kip === 'toplu' ? 'Otobüs ve metro seçeneklerini Google Haritalar\'da aç' : undefined); else if (k === 'rtsefer') { this.rota.sec(+v); this.adimI = 0; }
    else if (id === 'bilgi') this.bilgiAc(); else if (id === 'yakin') this.yakinAc();
    else if (id === 'bilsayfa') this.bil.s = (this.bil.s + 1) % this.bil.sayfalar.length;
    else if (id === 'sayi') { this.menu = 'sayi'; if (b.sesAcik()) b.sus(); } else if (id === 'biliyor') { this.menu = 'biliyor'; b.anlat('bm:' + this.secili.gid); }
    else if (k === 'dr') { const q = DERIN.find((w) => w.k === v); this.goster(q); }
    else if (id === 'tablobuyut') this.derin.buyut();
    else if (id === 'tablokapat') { this.derin.kapat(); b.sus(); }
    else if (['kayitli', 'yerler', 'iller', 'derin', 'fotolar', 'turlar', 'uydu'].includes(id)) { this.menu = id; this.sayfa = 0; }
    else if (id === 'ana') { this.menu = 'ana'; this.derin.kapat(); }
    else if (id === 'sayfa+') this.sayfa++; else if (id === 'sayfa-') this.sayfa--;
    else if (id === 'salon') this.salona();
    else if (id === 'uzayadon') this.uzayaCik('Earth');
    else if (id === 'in') this.dunyayaIn();
    else if (id === 'altin') { const [la, lo] = enBoy(d.C); this.dunyayaIn(la, lo, 3e5); }
    else if (id === 'iss' || id === 'hubble') this.istasyona(id);
    else if (id === 'cizgi') this.cizgi = !this.cizgi;
    else if (id === 'dunku') this.uzay.dunku().then((g) => { this.dunkuGun = new Date(g + 'T12:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }); b.yenile(); }, (e) => { console.warn('dünkü görüntü', e.message); this.haber = 'Dünkü uydu görüntüsü gelmedi, biraz sonra yeniden dene.'; b.yenile(); setTimeout(() => { if (this.haber.startsWith('Dünkü')) { this.haber = ''; b.yenile(); } }, 6000); });
    else if (id === 'tuslar') { this.kart = !this.kart; this.kartSure = this.kart ? 1e9 : 0; }
    else if (id === 'ses') b.sesDegis(); else if (id === 'keskin') { katmanAyarla(!katmanAcik()); b.yenile(); }
    else if (id === 'gercek') { d.gercek = !d.gercek; this.gunT = -9; }
    else if (id === 'adlar') d.adAcik = !d.adAcik;
    else if (id === 'yerein') d.git(d.la, d.lo, d.h > 30 ? 2 : 350, b.bas, b.basYon);
    else if (id === 'kusbakisi') d.git(d.la, d.lo, Math.min(1.2e7, Math.max(400, d.h * 6)), b.bas, b.basYon);
    else if (id === 'evim') this.evim();
    else if (id === 'ara') this.aramaAc(this.ar?.rota && this.rota?.seciyor && this.menu === 'sonuc');
    b.yenile();
  }
  /** gezegeni, uyduyu ya da aracı seçili yap ve anlat */
  secG(id) { const o = this.uzay.cisim.get(id) ?? this.uzay.uydular.find((q) => q.k === id); this.derin.kapat(); this.menu = 'ana'; this.secili = { id: o.id ? 'gz:' + id : 'uy:' + id, gid: id, ad: o.ad, tur: 'gezegen' }; this.b.anlat(this.secili.id); this.b.yenile(); }
  uzayaGit(id) { this.vazgec(); const b = this.b; this.uzay.git(id, b.bas, b.basYon, (f) => this.konfor.karart(f)); this.secG(id); }
  goster(q) { this.derin.goster(q, this.b.bas, this.b.basYon).then(() => this.b.yenile()); if (this.menu !== 'derin') { this.menu = 'derin'; this.sayfa = Math.floor(q.i / 12); } this.b.anlat(q.id); this.b.yenile(); }
  evim(al) {
    const b = this.b; if (!navigator.geolocation) { this.haber = 'Konum alınamıyor.'; return; } this.haber = 'Konum aranıyor…'; const no = ++this.araNo;   // bu arada başka yere gidildiyse geç gelen konum çekmesin
    navigator.geolocation.getCurrentPosition((p) => { if (no !== this.araNo) return; this.haber = ''; this.konumum = { la: p.coords.latitude, lo: p.coords.longitude }; if (al) al(p.coords.latitude, p.coords.longitude); else if (this.yer === 'dunya') this.yereGit({ ad: 'Bulunduğun yer', la: p.coords.latitude, lo: p.coords.longitude, h: 450 }); b.yenile(); }, () => { if (no !== this.araNo) return; this.haber = 'Konum alınamadı.'; b.yenile(); }, { timeout: 12000, maximumAge: 3600e3 });
  }
  // ---- yer bulma: arama, sonuç listesi, yer kartı, çevrede arama, kayıtlı yerler
  /** panel salondayken de arama gösterir */
  get panelde() { return this.gezide || this.menu === 'arama' || this.menu === 'sonuc'; }
  buradaki() { const d = this.dunya, y = this.b.gok.yer; return this.yer === 'dunya' && d.la !== undefined ? { la: d.la, lo: d.lo } : { la: y.enlem, lo: y.boylam }; }
  /** sayfadaki kutuya doğrudan yazılınca */
  aramaBasla() { this.vazgec(); if (this.olc) this.olc.acik = false; this.ar = { yazi: '', l: [], hal: '', rota: !!this.rota?.seciyor && this.menu === 'rota', ust: this.menu === 'sonuc' || this.menu === 'olc' ? 'ana' : this.menu }; this.menu = 'arama'; }
  aramaAc(rota) { this.ar = { yazi: '', l: [], hal: '', rota: !!rota, ust: this.menu === 'arama' || this.menu === 'sonuc' ? 'ana' : this.menu }; this.menu = 'arama'; this.aramaYaz(''); if (!this.b.xr) this.b.araAc(); }
  /** uygulamanın kendi içindekiler: internetsiz ve anında; gezegenler, bulutsular ve fotoğraflar da bulunur */
  yerelBul(m) {
    const s = Yer.sade(m); if (!s) return [...Yer.kayitlar().slice(0, 6).map((q) => ({ ...q, alt: 'Kayıtlı yer', harf: '★', renk: '#c77700' })), ...Yer.sonlar().map((q) => ({ ...q, alt: q.adres || 'Son aranan' }))].slice(0, 8);
    this.dizin ??= [...YER.map((q) => ({ ad: q.ad, alt: KAT[q.kat], git: 'yer:' + q.k, la: q.la, lo: q.lo })), ...IL.map((q, i) => ({ ad: q[0], alt: 'İl', git: 'il:' + i, la: q[1], lo: q[2] })), ...CISIM.map((q) => ({ ad: q.ad, alt: 'Uzay', git: 'git:' + q.id })), ...UYDU.map((q) => ({ ad: q.ad, alt: 'Uzay: uydu', git: 'git:' + q.k })), ...ARACLAR.map((q) => ({ ad: q.ad, alt: 'Uzay aracı', git: 'git:' + q.k })), { ad: 'Uluslararası Uzay İstasyonu', alt: 'Yörüngede', git: 'iss' }, { ad: 'Hubble Teleskobu', alt: 'Yörüngede', git: 'hubble' }, ...DERIN.map((q) => ({ ad: q.ad, alt: 'Hubble ve Webb görüntüsü', git: 'dr:' + q.k })), ...YERLER.map((q) => ({ ad: q.ad, alt: q.g === 'Moon' ? 'Ay yüzeyi' : 'Mars yüzeyi', git: 'yz:' + q.k })), ...FOTO.map((q) => ({ ad: q.ad, alt: '360° fotoğraf', git: 'ft:' + q.k })), ...[...TURLAR, ...FTUR].map((q) => ({ ad: q.ad, alt: 'Tur', git: 'tur:' + q.k })), ...Yer.KATEGORI.map((q) => ({ ad: q.ad, alt: 'Çevrede bul', git: 'cv:' + q.k, harf: q.harf, renk: q.renk }))].map((q) => ({ ...q, s: Yer.sade(q.ad) }));
    return this.dizin.map((q) => [q.s === s ? 0 : q.s.startsWith(s) ? 1 : (' ' + q.s).includes(' ' + s) ? 2 : s.length > 2 && q.s.includes(s) ? 3 : 9, q]).filter(([p, q]) => p < 9 && (!this.ar.rota || q.la !== undefined)).sort((a, b) => a[0] - b[0] || a[1].s.length - b[1].s.length).slice(0, 5).map(([p, q]) => (p < 3 ? q : { ...q, gec: true }));
  }
  aramaYaz(m) {
    const a = this.ar, no = (this.onNo = (this.onNo ?? 0) + 1); clearTimeout(this.onT); a.yazi = m.slice(0, 80); a.hal = ''; const k = Yer.koordinat(m), ic = k ? [k] : this.yerelBul(m); a.l = ic; this.b.yenile(); if (k || Yer.sade(m).length < 3) return;
    this.onT = setTimeout(async () => { try { const l = await Yer.oneri(m, this.buradaki()); if (no !== this.onNo) return; const w = birlestir(ic, l); a.l = [...w.filter((q) => !q.gec), ...w.filter((q) => q.gec)].slice(0, 8); if (!a.l.length) a.hal = 'Öneri yok. "Ara" deyince bütün dünyada aranır.'; } catch { if (no !== this.onNo) return; a.hal = 'Öneriler gelmedi. İnternet bağlantını denetle ya da "Ara"ya bas.'; } this.b.yenile(); }, 420);
  }
  tus(t) {
    const a = this.ar; if (t === 'kapat') this.menu = a.ust === 'kart' ? 'kart' : a.ust ?? 'ana'; else if (t === 'ara') this.ara(a.yazi); else if (t === 'sistem') this.b.araAc();
    else this.aramaYaz(t === 'sil' ? [...a.yazi].slice(0, -1).join('') : a.yazi + (t === 'bosluk' ? ' ' : t));
  }
  /** Yazılanı bütün dünyada arar (yalnız kullanıcı "Ara" deyince bir istek) */
  async ara(m) {
    m = m.trim(); if (!m) return; clearTimeout(this.onT); this.onNo = (this.onNo ?? 0) + 1; this.ar ??= { yazi: m, l: [], hal: '', rota: false, ust: 'ana' }; this.ar.yazi = m; const no = ++this.araNo, k = Yer.koordinat(m); this.arananSil(); if (k) { this.arSec(k); return; }
    const s = (this.sonuc = { m, l: null, hal: '' }), ic = this.yerelBul(m).filter((q) => q.s === Yer.sade(m)); this.menu = 'sonuc'; this.b.yenile();
    try { let l = await Yer.ara(m).catch(() => null); if (!l?.length) { const p = await Yer.oneri(m, this.buradaki()).catch(() => null); if (!l && !p) throw new Error('arama'); l = p ?? []; } if (no !== this.araNo) return;   /* biri yanıt vermezse öbürü */ s.l = birlestir(ic, l).slice(0, 12); } catch { if (no !== this.araNo) return; s.l = ic; s.hal = 'Arama yapılamadı, internet bağlantını denetle.'; }
    if (this.menu === 'sonuc' && s.l.length === 1) this.arSec(s.l[0]); this.b.yenile();
  }
  /** yoldaki sokak ya da konum isteğinden vazgeçildi: yazısı ekranda kalmasın, ölçme de kapansın */
  arananSil() { this.istNo++; if (/aranıyor|hazırlanıyor/.test(this.haber)) this.haber = ''; if (this.olc) this.olc.acik = false; }
  /** listeden bir sonuç seçildi */
  arSec(q) {
    this.araNo++; this.arananSil();
    const rota = this.ar?.rota && this.rota?.seciyor; if (this.tur) this.turBitir();
    if (rota && q.la !== undefined) { this.ar.rota = false; if (!q.git) Yer.sonEkle(q); this.rotaNokta({ la: q.la, lo: q.lo, ad: q.ad }, true); return; }
    if (q.git) { const [k, v] = q.git.split(':'); this.menu = 'ana'; if (k === 'git' && this.yer !== 'uzay') this.uzayaCik(v); else if (k === 'dr' && this.yer !== 'uzay' && this.yer !== 'istasyon') { this.uzayaCik(); this.sonra = () => this.goster(DERIN.find((w) => w.k === v)); } else { if (k === 'cv') { this.kur(); this.cevKart = false; } this.bas_(q.git); } return; }
    Yer.sonEkle(q); this.kartAc(q, true);
  }
  kartAc(q, git) {
    this.kur(); const burada = this.yer === 'dunya', isaret = () => { if (!Object.values(this.bulPin.pin).some((m) => m.userData.oge === q)) this.bulPin.koy('sec', q, { harf: '●', renk: '#d93025', s1: q.ad.slice(0, 34), boy: 0.85, sira: 14.4, oge: q }); }; this.kartQ = q; this.kartEk = q.ek ?? null; this.menu = 'ana';
    if (git) this.yereGit({ ad: q.ad, la: q.la, lo: q.lo, h: q.h ?? 450, viki: q.ek?.viki || undefined }, () => { if (this.kartQ !== q || this.yer !== 'dunya') return; isaret(); if (this.menu === 'ana' && !burada) this.menu = 'kart'; });
    if (burada) { this.menu = 'kart'; isaret(); } this.b.yenile();
    if (q.osm && !q.ek) Yer.ayrinti(q.osm).then((e) => { if (!e) return; q.ek = e; if (e.viki && this.yerAd?.yer && this.yerAd.ad === q.ad) this.yerAd.yer.viki = e.viki; if (this.kartQ === q) { this.kartEk = e; this.b.yenile(); } }, () => {});
  }
  kartDurum(uyari, ortakD) {
    const q = this.kartQ, e = this.kartEk, hv = this.hvYer && kusUcusu(this.hvYer, q) < 30000 ? this.hv : null, s = Yer.saatOku(e?.saat, hv ? hv.fark : null), k = this.konumum, m = [e?.adres || q.adres, s && `${s.acik === true ? (s.tatil ? 'Şu an açık (bugün resmî tatil değilse). ' : 'Şu an açık. ') : s.acik === false ? 'Şu an kapalı. ' : ''}Saatleri: ${s.yazi}`, e?.tel && `Telefon: ${e.tel.split(/[;,]/)[0]}`, e?.site && `Sitesi: ${e.site.slice(0, 60)}`, k && `Bulunduğun yere kuş uçuşu ${kmYaz(kusUcusu(k, q))}`].filter(Boolean).join('\n');
    return { baslik: q.ad, alt: [q.tur, this.havaYaz()].filter(Boolean).join(' · '), metin: uyari + (m || koord(q.la, q.lo)), kaynak: ARA_KAYNAK + (s ? ' · Saatler gönüllülerce yazılır, değişmiş olabilir.' : ''), dugmeler: [{ id: 'kr:buraya', ad: 'Buraya yol tarifi', secili: true }, { id: 'kr:buradan', ad: 'Buradan yol tarifi' }, { id: 'kr:kaydet', ad: Yer.kayitliMi(q) ? 'Kaydı sil' : 'Yeri kaydet' }, { id: 'cevre', ad: 'Çevresinde bul' }, { id: 'kr:git', ad: 'Yanına git' }, { id: 'kr:sokak', ad: 'Sokaktan bak' }, { id: 'bilgi', ad: 'Burası neresi?' }, { id: 'kr:google', ad: 'Google\'da aç' }, { id: 'ara', ad: 'Yeni arama' }, ...(this.sonuc?.l?.length > 1 ? [{ id: 'sonuc', ad: 'Sonuçlar' }] : this.cev?.l?.length ? [{ id: 'cevrel', ad: 'Listeye dön' }] : []), { id: 'ana', ad: 'Haritaya dön' }, ...ortakD] };
  }
  kartBas(v) {
    const q = this.kartQ, r = this.rota; if (!q) return; if (/^bura/.test(v)) this.bulPin.sil('sec');
    if (v === 'buraya') { r.sil(); r.hal = 'a'; r.hedef = { la: q.la, lo: q.lo, ad: q.ad }; this.menu = 'rota'; } else if (v === 'buradan') { r.sil(); this.rotaNokta({ la: q.la, lo: q.lo, ad: q.ad }, true); }
    else if (v === 'kaydet') { const k = Yer.kaydet(q); this.haber = k === null ? 'Kaydedilemedi: tarayıcı bu sitede kayda izin vermiyor.' : k ? 'Kaydedildi: "Yerler ve turlar" içinde, "Kayıtlı yerler"de.' : 'Kayıt silindi.'; } else if (v === 'git') { this.vazgec(); this.kartAc(q, true); } else if (v === 'sokak') this.sokagaGir({ la: q.la, lo: q.lo, ad: q.ad }); else if (v === 'google') this.b.googleAc(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q.adres ? `${q.ad}, ${q.adres}` : `${q.la.toFixed(6)},${q.lo.toFixed(6)}`)}`, 'Bu yeri Google Haritalar\'da aç');
  }
  async cevreBul(k) {
    const kat = Yer.KATEGORI.find((q) => q.k === k), no = ++this.bilNo; if (this.yer !== 'dunya') { this.haber = 'Önce Dünya\'da bir kente git, sonra çevresinde ara.'; this.menu = 'ana'; this.b.yenile(); return; }
    if (!this.cevKart && this.dunya.h > 60000) { this.haber = 'Çok yüksektesin: önce bir kente yaklaş, sonra çevresinde ara.'; this.menu = 'ana'; this.b.yenile(); return; }
    const y = this.kartQ && this.cevKart ? this.kartQ : this.bakilan(), c = (this.cev = { kat, l: null, hal: '', yer: { la: y.la, lo: y.lo } }); this.bulPin.temizle(); this.menu = 'cevrel'; this.sonuc = null; this.b.yenile();
    try { const l = await Yer.cevrede(kat, c.yer); if (this.cev !== c) return; c.l = l; l.forEach((q, i) => this.bulPin.koy('c' + i, q, { harf: `${i + 1}`, renk: kat.renk, s1: q.ad.length > 24 ? q.ad.slice(0, 23) + '…' : q.ad, boy: 0.62, sira: 14.3 - i * 0.002, oge: q })); if (!l.length) c.hal = 'Bu çevrede haritada kayıtlı olanı yok.'; } catch (e) { if (this.cev !== c) return; console.warn(e.message); c.l = []; c.hal = 'Liste gelmedi. İnternet bağlantını denetle ya da biraz sonra yeniden dene.'; }
    this.b.yenile();
  }
  /** bulma, ölçme ve tarif panelleri; bu menülerden biri değilse null */
  bulDurum(uyari, ortakD) {
    const M = this.menu, x = this.b.xr; if (M === 'sokak') return this.sokakDurum(uyari, ortakD);
    if (M === 'arama') { const a = this.ar; return { baslik: a.rota ? 'Adres ara' : 'Nereyi arıyorsun?', alt: '', klavye: { yazi: a.yazi, bos: a.rota ? 'Adres, sokak ya da yer adı' : 'Yer, adres, gezegen, "eczane"…' }, metin: a.hal || (a.yazi ? 'Listeden seç ya da "Ara" ile bütün dünyada ara.' : a.l.length ? 'Kayıtlı ve son aradığın yerler:' : 'Yazmaya başla; öneriler burada çıkar.'), kaynak: ARA_KAYNAK, liste: a.l.map((q, i) => ({ id: 'srg:' + i, ad: q.ad, alt: q.alt ?? [q.tur, q.adres].filter(Boolean).join(' · '), harf: q.harf, renk: q.renk })), dugmeler: x ? [] : [{ id: 'tus:kapat', ad: 'Kapat' }] }; }
    if (M === 'sonuc') { const s = this.sonuc, b = this.buradaki(); return { baslik: `"${s.m}"`, alt: s.l ? `${s.l.length} sonuç` : '', metin: uyari + (s.hal || (!s.l ? 'Bütün dünyada aranıyor…' : s.l.length ? 'Gitmek istediğini seç.' : 'Bulunamadı. Başka türlü yazıp yeniden dene.')), kaynak: ARA_KAYNAK, liste: (s.l ?? []).map((q, i) => ({ id: 'snc:' + i, ad: q.ad, alt: q.alt ?? [q.tur, q.adres].filter(Boolean).join(' · '), sag: q.la !== undefined && this.yer === 'dunya' ? kmYaz(kusUcusu(b, q)) : '' })), dugmeler: [{ id: 'ara', ad: 'Yeni arama', secili: true }, { id: 'ana', ad: 'Kapat' }] }; }
    if (M === 'kayitli') { const p = this.sayfali(Yer.kayitlar().map((q, i) => ({ id: 'ky:' + i, ad: q.ad, alt: [q.tur, q.adres].filter(Boolean).join(' · '), harf: '★', renk: '#c77700' }))); return { baslik: 'Kayıtlı yerler', alt: p.alt, metin: uyari + (p.l.length ? 'Yalnız bu cihazda durur. Silmek için yeri aç, "Kaydı sil"e bas.' : 'Henüz kayıtlı yer yok. Bir yeri arayıp bul, kartında "Yeri kaydet"e bas.'), liste: p.l, dugmeler: [...p.d, { id: 'ara', ad: 'Yer ara' }, { id: 'yerler', ad: 'Geri' }] }; }
    if (M === 'kart' && this.kartQ) return this.kartDurum(uyari, ortakD);
    if (M === 'cevre') return { baslik: 'Çevrede ne bulalım?', alt: this.cevKart ? `${this.kartQ.ad} çevresinde` : 'Baktığın yerin çevresinde', metin: uyari + 'Bir tür seç: en yakındakiler numarayla haritada işaretlenir.', kaynak: ARA_KAYNAK, dugmeler: [{ id: 'yakin', ad: 'Ünlü yerler', secili: true }, ...Yer.KATEGORI.map((q) => ({ id: 'cv:' + q.k, ad: q.ad })), GERI] };
    if (M === 'cevrel') { const c = this.cev; return { baslik: `Çevrede: ${c.kat.ad}`, alt: c.l?.length ? 'Yakındakiler önce, uzaklıklar kuş uçuşu' : '', metin: uyari + (c.hal || (c.l ? `Listeden ya da haritadaki işaretten seç${x ? ' (ışını tut, tetiğe bas)' : ''}.` : 'Aranıyor…')), kaynak: ARA_KAYNAK, liste: (c.l ?? []).map((q, i) => ({ id: 'cl:' + i, ad: q.ad, alt: q.adres || q.tur, sag: kmYaz(q.u), harf: `${i + 1}`, renk: c.kat.renk })), dugmeler: [...(c.l?.length ? [{ id: 'cevust', ad: 'Hepsini gör', secili: true }] : []), { id: 'cevre', ad: 'Başka tür' }, { id: 'pinsil', ad: 'İşaretleri kaldır' }, { id: 'ana', ad: 'Haritaya dön' }] }; }
    if (M === 'olc') { const o = this.olc, n = o.l.length, f = o.fark(), kap = o.alan && n > 2; return { baslik: n > 1 ? (kap ? alanYaz(o.alanM2()) : olcuYaz(o.m)) : 'Mesafe ölç', alt: n > 1 ? (kap ? `Çevresi ${olcuYaz(o.m)} · ${n} köşe` : `Kuş uçuşu · ${n} nokta`) : 'Kuş uçuşu uzunluk ve alan', metin: uyari + (n ? `${x ? 'Işını tutup tetiğe basarak' : 'Haritaya dokunarak'} nokta eklemeyi sürdürebilirsin.` : `Ölçmeye başlayacağın yeri göster: ${x ? 'ışını tut ve tetiğe bas' : 'üstüne dokun'}. Her basış bir nokta ekler. Tarla ya da bahçe ölçmek için köşelerini sırayla işaretle, sonra "Alanı ölç"e bas.`) + (f !== null && !kap ? ` Son nokta, ilkinden ${Math.abs(f)} metre ${f < 0 ? 'aşağıda' : 'yukarıda'}.` : ''), dugmeler: [...(n ? [{ id: 'olcgeri', ad: 'Son noktayı sil' }, { id: 'olcsil', ad: 'Hepsini sil' }] : []), ...(n > 2 ? [{ id: 'olcalan', ad: o.alan ? 'Uzunluğu ölç' : 'Alanı ölç', secili: true }] : []), { id: 'ana', ad: 'Haritaya dön' }, ...ortakD] }; }
    if (M === 'tarif' && this.rota.bulunan) { const r = this.rota.bulunan, i = this.adimI ?? 0, l = r.tarif, n = x ? 6 : 8, s = Math.floor(i / n) * n; return { baslik: 'Yol tarifi', alt: `${KIP[this.rota.kip].ile} ${sureYaz(r.s)}, ${kmYaz(r.m)} · adım ${i + 1} / ${l.length}`, metin: uyari, tekSutun: true, kaynak: r.par ? TOPLU_KAYNAK : ROTA_KAYNAK, liste: l.slice(s, s + n).map((q, j) => ({ id: 'ta:' + (s + j), ad: `${q.ne[1]}${q.q ? ': ' + q.q : ''}`, harf: q.ne[0], alt: q.alt, renk: q.renk ?? KIP[this.rota.kip].renk, sag: q.sag ?? (q.m > 5 ? kmYaz(q.m) : ''), secili: s + j === i })), dugmeler: [{ id: 'taonce', ad: '‹ Önceki adım' }, { id: 'tasonra', ad: 'Sonraki adım ›', secili: true }, { id: 'rota', ad: 'Rotaya dön' }, { id: 'ana', ad: 'Haritaya dön' }] }; }
    return null;
  }
  sokakDurum(uyari, ortakD) {
    const q = this.sokakYok, foto = this.yer === 'foto'; return { baslik: q ? 'Burada sokak fotoğrafı yok' : 'Sokak görünümü', alt: 'Gerçek sokaklarda 360° fotoğraflar', metin: uyari + (q ? 'Bu yerin 3 kilometre çevresinde açık lisanslı 360° fotoğraf bulunamadı. ' : '') + 'Fotoğrafları gönüllüler ve belediyeler çekiyor; her kentte yok. Aşağıdaki yerlerde bol. Google\'ın kendi sokak görünümü yalnız Google Haritalar\'da açılır.', kaynak: SOKAK_KAYNAK,
      dugmeler: [...(q || foto ? [] : [{ id: 'skbura', ad: 'Baktığım yerde ara', secili: true }]), ...SOKAK_YER.map((w, i) => ({ id: 'sk:' + i, ad: w.ad })), ...(foto && !q ? [] : [{ id: 'skgoogle', ad: 'Google\'da bak' }]), { id: 'ana', ad: 'Geri' }] };
  }
  /** tarifin i. adımına git: dönülecek yerin arkasından, gidiş yönüne bakarak */
  adimaGit(i) { const r = this.rota, q = r.bulunan; if (!q) return; this.adimI = THREE.MathUtils.clamp(i, 0, q.tarif.length - 1); const m = q.tarif[this.adimI].bas, h = 110, [la, lo] = enBoy(r.yerAt(m)); this.var_(la, lo, h, '', { ileride: ARKA, az: r.basYon(h, Math.min(m, Math.max(0, q.top - h * 2.5))) }); this.b.bak?.(-0.32); this.menu = 'tarif'; }

  kartlar() {
    if (this.yer === 'salon') return { sol: [['Çubuk ↑', 'uzaya çık'], ['Çubuk ← →', 'zamanı akıt'], ['Tetik', 'seç'], ['Kavrama', 'tut'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ↑', this.b.saturnVar() ? 'Satürn büyüsün' : 'uzaya çık'], ['Tetik', 'seç'], ['Kavrama', 'tut'], ['B', 'panel aç, kapat']], el: [['Parmak birleştir', 'seç, tut'], ['Panelde', '"Uzaya çık"']] };
    if (this.yer === 'foto' && this.foto.acik?.sokak) return { sol: [['Çubuk ↑', 'baktığın yöne yürü'], ['Tetik', 'yerdeki oku seç'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ← →', 'dön'], ['Tetik', 'yerdeki oku seç'], ['B', 'panel aç, kapat']], el: [['Oku göster, birleştir', 'o yöne yürü']] };
    if (this.yer === 'foto') return { sol: [['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ← →', 'dön'], ['B', 'panel aç, kapat']], el: [['Başını çevir', 'her yana bak']] };
    if (this.yer === 'yuzey') return this.yuzeyKartlar();
    const git = this.yer === 'uzay' ? 'seç, oraya git' : this.yer === 'dunya' ? 'gösterdiğin yere git' : 'seç';
    if (this.yer === 'dunya') return { sol: [['Çubuk ↑ ↓', 'baktığın yöne uç'], ['Çubuk ← →', 'yana kay'], ['Tetik', this.olc?.acik ? 'ölçü noktası ekle' : this.rota?.seciyor ? 'rota noktasını seç' : git], ['X', 'kısa: rota · basılı: hızlan'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk', '↑ ↓ yüksel, alçal · ← → dön'], ['Tetik', this.olc?.acik ? 'ölçü noktası ekle' : this.rota?.seciyor ? 'rota noktasını seç' : git], ['Kavrama', 'gösterdiğin yöne uç'], ['A · kısa', 'rota noktası koy'], ['A · B', 'basılı: hızlan · B: panel']], el: [['Kısa birleştir', this.rota?.seciyor ? 'rota noktasını seç' : git], ['Birleşik tut', 'gösterdiğin yöne uç']] };
    return { sol: [['Çubuk ↑ ↓', 'baktığın yöne uç'], ['Çubuk ← →', 'yana kay'], ['Tetik', git], ['X', 'basılı tut: hızlan'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ↑ ↓', 'yüksel, alçal'], ['Çubuk ← →', 'dön'], ['Tetik', git], ['Kavrama', 'gösterdiğin yöne uç'], ['A · B', 'hızlan · panel aç']], el: [['Kısa birleştir', git], ['Birleşik tut', 'gösterdiğin yöne uç']] };
  }

  // ---- girdi
  /** tetik / parmak birleştirme (panel dışında). */
  tikla(e) {
    if (this.konfor.karanlik) return;   // görünmeyene basılmasın
    const b = this.b, pin = this.yer === 'dunya' && !this.olc.acik && this.bulPin.bul(e.o, e.d); if (pin) { b.titret(e, 0.5, 35); if (this.rota.seciyor) this.rotaNokta({ la: pin.oge.la, lo: pin.oge.lo, ad: pin.oge.ad }); else this.kartAc(pin.oge, false); return; }
    if (this.yer === 'dunya' && this.olc.acik) { const h = this.dunya.isabet(e.o, e.d); if (h && h.u < 4e6) { this.haber = ''; this.olc.koy(h); b.titret(e, 0.6, 45); } else this.haber = this.yerYok(); b.yenile(); return; }
    if (this.yer === 'dunya' && this.rota.seciyor) { if (this.rotaIsin(e.o, e.d)) b.titret(e, 0.6, 45); return; }
    const fp = this.yer === 'dunya' && this.fotoPin.bul(e.o, e.d); if (fp) { b.titret(e, 0.5, 35); this.fotoPinBas(fp.oge); return; }
    if (this.derin.acik && this.tabloda(e.o, e.d)) { this.derin.kapat(); b.sus(); b.yenile(); return; }
    const h = this.hedef(e.o, e.d); if (h?.tur === 'ok') { b.titret(e, 0.4, 25); this.sokakYuru(h.k); return; } if (h) { b.titret(e, 0.4, 25); this.sec(h, e.o, e.d); } else if (e.kaynak?.hand) { e.ucuyor = this.zaman + 0.25; }
  }
  tabloda(o, d) { this.isin ??= new THREE.Raycaster(); this.isin.set(o, d); return this.derin.tablo.visible && this.isin.intersectObject(this.derin.tablo, false).length > 0; }
  hedef(o, d) {
    const b = this.b; if (this.yer === 'foto') { const k = this.oklar?.bul(d); if (k) this.okUst = { k, t: this.zaman }; return k ? { tur: 'ok', k, ad: `${Math.round(k.q.u)} m` } : null; } if (this.derin.acik && this.tabloda(o, d)) return null;
    if (this.yer === 'yuzey') return this.yuzeyHedef(o, d);
    if (this.yer === 'uzay') { const h = this.uzay.bul(o, d); if (h) return h; }
    if (this.yer === 'uzay' || this.yer === 'istasyon') { if (this.yer === 'istasyon' && this.yereCarp(o, d)) return null; return this.derin.bul(d, b.S.yildizG.matrixWorld) ?? b.S.bul(b.bas, d); }
    const pin = this.bulPin.bul(o, d) ?? (this.olc.acik || this.rota.seciyor ? null : this.fotoPin.bul(o, d)); if (pin) return { tur: 'pin', ad: pin.oge.ad };
    const p = this.yereCarp(o, d); return p && { tur: 'yer', ...p, ad: metre(p.u) };
  }
  /** Işın Dünya'ya değiyor mu? (küre, zemin yüksekliğinde) */
  yereCarp(o, d) {
    const D = this.dunya; if (!D.B) return null; const y = D.yon(d), C = D.C, r = 6371000 + Math.max(0, D.zeminY), k = C[0] * y[0] + C[1] * y[1] + C[2] * y[2], c = C[0] ** 2 + C[1] ** 2 + C[2] ** 2 - r * r, q = k * k - c; if (q < 0) return null;
    const t = -k - Math.sqrt(q); if (t < 0) return null; const [la, lo] = enBoy(C.map((w, i) => w + y[i] * t)); return { la, lo, u: t };
  }
  sec(h, o, d) {
    const b = this.b; if (this.yer === 'yuzey') { if (this.tur) this.turBitir(); this.yuzeySec(h, o, d); return; }
    if (h.tur === 'derin') { this.goster(h); return; }
    if (this.tur) this.turBitir();
    if (h.uzay) { this.uzayaGit(h.gid); return; }
    if (h.tur === 'yer') { this.vazgec(); if (this.menu === 'fyer' || (this.menu === 'sonuc' && !this.sonuc?.l)) this.menu = 'ana'; const D = this.dunya, y = D.h < 40 ? 2 : Math.max(40, Math.min(D.h * 0.35, h.u * 0.35)); if (h.u > 15000 && h.u > D.h * 6) this.var_(h.la, h.lo, Math.max(y, 400), D.adBul(h.la, h.lo, h.u * 0.06)); else D.git(h.la, h.lo, y, b.bas, b.basYon); return; }
    this.derin.kapat(); this.menu = 'ana'; this.secili = h; b.S.takimMalz.uniforms.uSecili.value = h.tur === 'takim' ? h.k.ti : -1; b.anlat(h.id); b.yenile();
  }
  /** Kumanda çubukları ve kavrama -> {ileri, yan, dik, hizli, yon}. */
  oku(dt) {
    const b = this.b, s = { ileri: 0, yan: 0, dik: 0, hizli: 1, yon: b.basYon }, eg = (x) => (Math.abs(x) < 0.15 ? 0 : Math.sign(x) * ((Math.abs(x) - 0.15) / 0.85) ** 1.5);
    for (const e of b.eller) {
      if (!e.kaynak || !e.c.visible || e.panelde) { e.ucuyor = 0; continue; } const gp = e.kaynak.gamepad;
      // paneli bırakan el, kavramayı ve çubuğu da bırakana kadar uçurmaz
      if (e.kilit) { if (gp && !e.kaynak.hand && (gp.buttons[1]?.pressed || Math.abs(gp.axes[2] ?? 0) > 0.15 || Math.abs(gp.axes[3] ?? 0) > 0.15)) continue; e.kilit = false; }
      if (e.kaynak.hand) { if (e.ucuyor && this.zaman > e.ucuyor) { s.ileri = 1; s.yon = e.d; } continue; }
      if (!gp) continue; const x = gp.axes[2] ?? 0, y = gp.axes[3] ?? 0;
      if (gp.buttons[4]?.pressed) s.hizli = 3; this.kisaTus(e, gp, x, y);
      if (gp.buttons[1]?.pressed) { s.ileri = Math.max(s.ileri, gp.buttons[1].value || 1); s.yon = e.d; }
      if (e.kaynak.handedness === 'left') { s.ileri += -eg(y); s.yan += eg(x); }
      else {
        // aynı anda yalnız bir eksen: dönerken yanlışlıkla yükselmesin
        if (Math.abs(x) > Math.abs(y)) { if (Math.abs(x) > 0.6 && !e.dondu) { e.dondu = true; this.don(-Math.sign(x) * Math.PI / 6); b.titret(e, 0.2, 15); } } else s.dik += -eg(y);
        if (Math.abs(x) < 0.3) e.dondu = false;
      }
    }
    if (!b.xr) { const p = this.pad; s.ileri = (p.ileri ?? 0) - (p.geri ?? 0); s.yan = (p.sag ?? 0) - (p.sol ?? 0); s.dik = (p.yuksel ?? 0) - (p.alcal ?? 0); if (p.hizli) s.hizli = 3; }
    s.ileri = THREE.MathUtils.clamp(s.ileri, -1, 1); s.dik = THREE.MathUtils.clamp(s.dik, -1, 1); return s;
  }
  /** A ya da X: basılı tutmak hızlandırır (yalnız uçarken işe yarar); hiçbir şey yapmadan kısa basmak rota noktası koyar */
  kisaTus(e, gp, x, y) {
    const b = !!gp.buttons[4]?.pressed, kirli = this.b.eller.some((q) => { const g = q.kaynak?.gamepad; return !!g && (g.buttons[0]?.pressed || g.buttons[1]?.pressed || Math.abs(g.axes[2] ?? 0) > 0.2 || Math.abs(g.axes[3] ?? 0) > 0.2); });
    if (b && !e.kisaT) { e.kisaT = this.zaman; e.kisaKirli = kirli; } else if (b) e.kisaKirli ||= kirli;
    else if (e.kisaT) { const t = this.zaman - e.kisaT; e.kisaT = 0; if (this.yer === 'dunya' && !this.olc.acik && !e.kisaKirli && t < 0.6 && this.rotaIsin(e.o, e.d)) this.b.titret(e, 0.6, 45); if (this.yer === 'yuzey' && !e.kisaKirli && t < 0.6 && this.yuz.zipla()) this.b.titret(e, 0.35, 30); }
  }
  /** aci > 0: sola dön */
  don(aci) { const b = this.b; if (this.yer === 'uzay') { if (!this.uzay.oto) this.uzay.don(b.bas, -aci); } else if (this.yer === 'dunya') { if (!this.dunya.oto) this.dunya.don(b.bas, aci); } else if (this.yer === 'yuzey') { if (!this.yuz.oto) this.yuz.don(b.bas, aci); } else if (this.yer === 'istasyon') this.ist.don(b.bas, -aci); else if (this.yer === 'foto') { this.foto.kok.rotation.y -= aci; if (this.gecis) this.gecis.yeni.kok.rotation.y -= aci; } }

  // ---- her kare; salonda da çalışır (kartlar, karartma)
  /** görüntü iniyor ya da uçuluyor: kaçan kare çizim yükünden olmayabilir (netlik.js) */
  get mesgul() { return this.yer === 'yuzey' ? this.yuz.ucus > 0 || !!this.yuz.oto || Math.hypot(...this.yuz.hiz) > 1 || this.konfor.disarida : this.yer === 'dunya' ? this.dunya.ucus > 0 || !!this.dunya.oto || Math.hypot(...this.dunya.hiz) > 1 || this.konfor.disarida : this.yer === 'foto' ? this.foto.isci.length > 0 || this.foto.gelen.length > 0 || !!this.gecis : this.yer === 'uzay' ? !!this.uzay.yukleniyor || !!this.uzay.oto || !!this.derin.yukleniyor || !!this.b.S?.yukleniyor : !!this.derin?.yukleniyor || !!this.b.S?.yukleniyor; }
  adim(dt, kafa) {
    const b = this.b, tarih = b.gok.tarih; this.zaman += dt;
    if (this.gezide) {
      const s = this.oku(dt), v = this.istek.copy(s.yon).multiplyScalar(s.ileri), sag = _v.copy(b.basYon).setY(0).normalize().cross(YUKARI); v.addScaledVector(sag, s.yan); v.y += s.dik; v.multiplyScalar(s.hizli);
      if (this.konfor.disarida || this.konfor.tut) { v.set(0, 0, 0); s.ileri = s.yan = s.dik = 0; }
      this.turAdim(v.lengthSq() > 0.02);
      if (this.yer === 'foto') {
        // karanlık açıldıktan sonra gelen hata: boş kürede bekletme
        if (this.foto.hata && !this.foto.hazir && !this.konfor.karanlik) { this.turBitir(); this.haberSon = 'Fotoğraf yüklenemedi, internet bağlantını denetle.'; this.fotodanDon(); }
        this.foto.kok.position.copy(b.bas); this.foto.adim(dt, false, this.konfor.oda.visible); this.gecisAdim(dt); const so = !!this.foto.acik?.sokak; this.oklar?.adim(b.bas, so ? this.sokakKuz() : 0, this.okUst && this.zaman - this.okUst.t < 0.12 ? this.okUst.k : null, so && !this.gecis);
        // çubuk ileri: bir adım; basılı tutulursa varınca bir adım daha
        if (so && s.ileri > 0.5) { if (!this.gecis && this.oklar.l.length && this.zaman > (this.yuruT ?? 0)) { this.yuruT = this.zaman + 0.9; this.sokakYuru(this.oklar.yonde(b.basYon)); } } else this.yuruT = 0;
      }
      else if (this.yer === 'uzay') {
        if (this.zaman - this.uzay.sonHesap > 2) { this.uzay.sonHesap = this.zaman; if (!this.uzay.oto) this.uzay.hesapla(tarih); }
        this.uzay.cizgi = this.cizgi; this.uzay.guncelle(dt, b.bas, b.basYon, v, (f) => { if (!this.konfor.karanlik) this.konfor.karart(f); }); this.yildizM.copy(this.uzay.yildizM);
      } else if (this.yer === 'yuzey') this.yuzeyAdim(dt, s);
      else {
        if (this.yer === 'istasyon') this.ist.guncelle(dt, b.bas, v, this.dunya, tarih);
        if (this.zaman - (this.gunT ?? -9) > 5) { this.gunT = this.zaman; this.dunyaE = eksenler('Earth', A.MakeTime(tarih)); this.dunyaE4 = this.dunyaE.clone().transpose(); const e = A.GeoVector('Sun', tarih, true), g = _v.set(e.x, e.y, e.z).normalize().applyMatrix4(this.dunyaE4); this.dunya.gunduzYon = [g.x, g.y, g.z]; }
        this.dunya.guncelle(dt, b.bas, s.yon, s, s.hizli, b.basYon); if (this.yer === 'istasyon') this.ist.isikla(this.dunya);
        if (this.yer === 'dunya') {   // hava: yer değişince yeniden sorulur, bulutlar yavaşça ona uyar
          const D = this.dunya, q = this.hvYer; if (D.h < 60000 && !this.konfor.tut && !D.oto && (!q || (this.zaman - q.t > 5 && Math.hypot(D.la - q.la, (D.lo - q.lo) * Math.cos(D.la * 0.01745)) > 0.35) || this.zaman - q.t > 900)) this.havaBak(D.la, D.lo);
          D.bulut += ((this.hv ? 0.06 + 0.66 * this.hv.bulut : 0.35) - D.bulut) * Math.min(1, dt * 0.6);
        }
        // EQJ -> ECEF -> oda
        const { r, y, f } = this.dunya.B; this.yildizM.set(r[0], r[1], r[2], 0, y[0], y[1], y[2], 0, -f[0], -f[1], -f[2], 0, 0, 0, 0, 1).multiply(this.dunyaE4);
        if (this.yer === 'dunya' && this.dunya.boy > 1.5e7 && s.dik > 0.5) { this.uzakT = (this.uzakT ?? 0) + dt; if (this.uzakT > 0.6) { this.uzakT = 0; this.uzayaCik('Earth'); } } else this.uzakT = 0;
      }
      for (const y of b.S.takimAdlari) y.visible = this.yer !== 'dunya' && this.yer !== 'yuzey' && this.cizgi;
      this.derin.adim(dt); if (b.xr) this.derin.katmanAdim(this.konfor.oda.visible); b.S.takimMalz.uniforms.uHepsi.value = this.yer === 'dunya' || this.yer === 'yuzey' ? 0 : this.cizgi ? 0.16 : 0;
    }
    this.kartSure -= dt; const kart = b.xr && this.kart && this.kartSure > 0;
    for (const g of this.gorunum) g.adim(b.bas, kart ? this.kartlar() : null, this.gezide);
    if (this.kart && this.kartSure <= 0 && this.kartSure + dt > 0) { this.kart = false; b.yenile(); }
    if (this.rota) { const a = this.yer === 'dunya'; this.rota.adim(dt, b.bas, a); this.olc.adim(dt, b.bas, a); this.bulPin.adim(b.bas, a); this.fotoPin.adim(b.bas, a && !!this.fotoHar, dt); }
    if (this.dunya) this.dunya.gizli = !!this.konfor.tut && this.konfor.t >= 1; if (this.yuz) this.yuz.gizli = !!this.konfor.tut && this.konfor.t >= 1;
    const di = this.konfor.disarida; this.konfor.adim(dt, kafa, b.bas, b.xr, b.ar, this.gezide); if (di !== this.konfor.disarida) b.yenile();
  }
  /** görünüm yeniden ortalandı: aynı yerde kal */
  yenidenOrtala() { const b = this.b; this.konfor.ortala(b.bas); for (const q of [this.uzay, this.ist]) q?.A.copy(b.bas); this.dunya?.A.copy(b.bas); this.yuz?.A.copy(b.bas); }
  bitir() { this.gecisSil(); this.oklar?.temizle(); this.istNo++; this.araNo++; this.bilNo++; this.haber = ''; this.tur = this.yerAd = null; this.rota?.dur(); if (this.rota?.seciyor) this.rota.sil(); this.foto?.kapat(); if (this.foto) this.foto.kok.visible = false; this.b.S.kok.visible = true; this.cikiyor = this.ortu = false; if (!this.uzay) return; this.olc.acik = false; if (this.gezide) { this.dunya.ac(false); if (this.yuz?.kok.visible) this.yuz.ac(false); ortak.uYildiz.value = 1; this.uzay.hafifle(); this.uzay.kok.visible = this.ist.kok.visible = this.ist.isik.visible = this.derin.kok.visible = false; this.derin.kapat(); ortak.uUzay.value = 0; this.yer = 'salon'; this.menu = 'ana'; const k = this.b.kamera; k.near = 0.03; k.far = 200; k.updateProjectionMatrix(); this.b.kipDegisti('salon'); } this.konfor.is = this.konfor.tut = null; this.konfor.t = 0; }
}
Object.assign(Gezi.prototype, YuzeyKip);
const koord = (la, lo) => `${Math.abs(la).toFixed(2).replace('.', ',')}° ${la < 0 ? 'güney' : 'kuzey'}, ${Math.abs(lo).toFixed(2).replace('.', ',')}° ${lo < 0 ? 'batı' : 'doğu'}`, _v = new THREE.Vector3();

