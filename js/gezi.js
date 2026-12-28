// Gezi: salondan çıkıp uzayda uçmak, yörüngedeki istasyonun çevresinde dolaşmak, Dünya'ya inmek. Kipler arası geçiş, panel ve girdi.
import * as THREE from 'three';
import { Uzay, CISIM, UYDU, ARACLAR, eksenler } from './uzay.js';
import { Dunya, KAYNAK, enBoy } from './dunya.js';
import { Istasyon, ARAC } from './istasyon.js';
import { Derin, DERIN } from './derin.js';
import { Konfor, ElGorunumu } from './konfor.js';
import { YER, KAT, TUR, IL, yerBul } from './yerler.js';
import { Foto, FOTO } from './foto.js';
import * as Bilgi from './bilgi.js';
import { ortak } from './sahne.js';
import { hikaye, METIN, SAYI, BILIYOR, sesBitti } from './anlatim.js';
const A = window.Astronomy, YUKARI = new THREE.Vector3(0, 1, 0), BOL = (a, n) => a.slice(0, n), GERI = { id: 'ana', ad: 'Geri' };
// uzayda bir de kendi başına gezen tur; dünya turları yerler.js'te
const TURLAR = [{ k: 'gunes', ad: 'Güneş Sistemi turu', uzay: true, d: ['Sun', 'Mercury', 'Venus', 'Earth', 'Moon', 'Mars', 'Jupiter', 'europa', 'Saturn', 'titan', 'Uranus', 'Neptune', 'Pluto', 'voyager'] }, ...TUR];
const sayi = (n) => Math.round(n).toLocaleString('tr-TR');
const sure = (s) => (s < 90 ? `${s.toFixed(1).replace('.', ',')} saniye` : s < 5400 ? `${Math.round(s / 60)} dakika` : `${Math.floor(s / 3600)} saat ${Math.round((s % 3600) / 60)} dakika`);
const metre = (m) => (m < 1000 ? `${sayi(m)} m` : m < 20000 ? `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km` : `${sayi(m / 1000)} km`);

export class Gezi {
  /** b: ana.js'in verdiği bağlam (sahne3, kamera, renderer, gok, eller, anlat, sus, yenile, sesAcik, ...) */
  constructor(b) {
    this.b = b; this.yer = 'salon'; this.menu = 'ana'; this.sayfa = 0; this.secili = null; this.haber = ''; this.kartSure = 0; this.kart = true; this.akis = 0; this.yildizM = new THREE.Matrix4(); this.cizgi = true;
    this.konfor = new Konfor(b.sahne3); this.gorunum = b.eller.map((e) => new ElGorunumu(e, b.sahne3)); this.istek = new THREE.Vector3(); this.pad = {}; this.zaman = 0; this.istNo = this.araNo = this.bilNo = 0; this.kat = 'tr'; this.tur = null; this.bil = null; this.hv = null;
    b.renderer.domElement.addEventListener('webglcontextrestored', () => { this.dunya?.tazele(); const f = this.yer === 'foto' && this.foto?.acik; if (f) { this.foto.kapat(); this.fotoyaGit(f); } });
  }
  /** ağır parçalar ilk çıkışta kurulur */
  kur() {
    if (this.uzay) return; const b = this.b;
    this.uzay = new Uzay(b.renderer); this.dunya = new Dunya(); this.ist = new Istasyon(); this.derin = new Derin(b.renderer);
    b.sahne3.add(this.uzay.kok, this.dunya.kok, this.dunya.hava, this.dunya.adG, this.ist.kok, this.ist.isik, this.derin.tablo); b.S.yildizG.add(this.derin.kok);
    this.uzay.hesapla(b.gok.tarih); this.uzay.yukle(); this.derin.yukle().catch(() => {});
  }
  get gezide() { return this.yer !== 'salon'; }
  /** sayfalı listelerde sayfa düğmeleri; tek sayfaysa yok */
  sayfali(l, n = 12) { const s = Math.max(1, Math.ceil(l.length / n)); this.sayfa = (this.sayfa + s) % s; return { l: l.slice(this.sayfa * n, this.sayfa * n + n), alt: s > 1 ? `Sayfa ${this.sayfa + 1} / ${s}` : '', d: s > 1 ? [{ id: 'sayfa-', ad: '‹ Önceki' }, { id: 'sayfa+', ad: 'Sonraki ›' }] : [] }; }

  // ---- kip değişimi
  gec(yer, fn, tut) {
    this.istNo++; this.araNo++; this.bilNo++;   // yoldaki istasyon modeli ya da arama artık bizi başka yere çekmesin
    this.konfor.karart(() => {
      const b = this.b; this.yer = yer; this.dunya.oto = this.dunya.hedefN = null; this.dunya.hiz = [0, 0, 0]; this.menu = 'ana'; this.secili = null; this.haber = this.haberSon ?? ''; this.haberSon = null; this.derin.kapat(); b.sus(); this.foto?.kapat(); if (this.foto) this.foto.kok.visible = yer === 'foto'; b.S.kok.visible = yer !== 'foto'; if (yer !== 'dunya') this.yerAd = null;
      ortak.uUzay.value = +(yer !== 'salon'); this.uzay.kok.visible = yer === 'uzay'; if (yer !== 'uzay') this.uzay.hafifle(); this.ist.kok.visible = this.ist.isik.visible = yer === 'istasyon'; this.derin.kok.visible = yer === 'uzay' || yer === 'istasyon';
      const d = yer === 'dunya' || yer === 'istasyon'; if (d !== this.dunya.kok.visible) this.dunya.ac(d); this.dunya.duz = yer === 'istasyon'; this.dunya.H0 = yer === 'istasyon' ? 400 : 20; this.dunya.yorunge = yer === 'istasyon';
      this.konfor.ortala(b.bas); this.kartSure = 40; b.kipDegisti(yer); b.kamera.near = yer === 'dunya' ? 0.08 : yer === 'salon' ? 0.03 : 0.05; b.kamera.far = yer === 'dunya' ? 150000 : yer === 'salon' ? 200 : 9000; b.kamera.updateProjectionMatrix();
      fn?.(); b.yenile();
    }, tut);
  }
  /** ilk denemede gelmeyen görüntüler her girişte yeniden istenir */
  tamamla() { this.uzay.yukle(); this.derin.yukle().catch(() => {}); }
  uzayaCik(id = 'Earth') { this.kur(); this.tamamla(); this.gec('uzay', () => { this.uzay.hesapla(this.b.gok.tarih); this.uzay.basla(this.b.bas, this.b.basYon, id); this.b.anlat(this.gordu || !this.b.xr ? '' : 'uzay'); this.gordu = true; }); }
  salona() { this.gec('salon'); }
  /** Listedeki bir yere git: dünyadaysan kararıp var, başka kipteysen önce Dünya'ya geç. */
  yereGit(y, bitti) {
    const { la, lo, h = 2500, ad, id } = y, b = this.b, varinca = () => { this.havaBak(la, lo); bitti?.(); };
    if (this.yer === 'dunya') { this.var_(la, lo, h, ad, { yer: y, bitti: varinca }); b.sus(); if (id) b.anlat(id); return; }
    this.kur(); this.dunya.kur(b.renderer);
    this.gec('dunya', () => { this.geceDoku(); if (!this.dunya.kure) this.kureKur(); this.dunya.varis(la, lo, h); this.dunya.koy(la, lo, h, { bas: b.bas, yon: b.basYon, ileride: true }); this.havaSil(); this.yerAd = { ad, la, lo, h, yer: y }; this.dunyaGordu = true; if (id) b.anlat(id); }, { yazi: ad, bekle: () => this.dunya.hazir, enAz: 0.6, enCok: 6, bitti: () => { this.dunya.hedefN = null; varinca(); b.yenile(); } });
  }
  /** 360 derece fotoğraf: baş hep ortada, yalnız dönülür. */
  fotoyaGit(f) {
    const b = this.b; this.kur(); this.dunya.kur(b.renderer); if (!this.foto) { this.foto = new Foto((d) => this.dunya.doku(d), this.dunya.bicim); b.sahne3.add(this.foto.kok); }
    if (this.yer !== 'foto') this.fotoDon = this.yer === 'dunya' ? { y: 'dunya', la: this.dunya.la, lo: this.dunya.lo, h: this.dunya.h, ad: this.yerAd } : { y: 'uzay', id: this.secili?.gid ?? 'Earth' };
    this.gec('foto', () => { this.foto.ac(f); this.foto.yonelt(b.basYon); b.anlat(f.id); }, { yazi: f.ad, bekle: () => this.foto.hazir || this.foto.hata, enAz: 0.5, enCok: 20, bitti: () => { if (this.foto.hata) { this.haberSon = 'Fotoğraf yüklenemedi, internet bağlantını denetle.'; this.fotodanDon(); } } });
  }
  fotodanDon() {
    const d = this.fotoDon ?? { y: 'uzay', id: 'Earth' };
    if (d.y === 'uzay') { this.uzayaCik(d.id); return; }
    this.gec('dunya', () => { this.dunya.varis(d.la, d.lo, d.h); this.dunya.koy(d.la, d.lo, d.h, { bas: this.b.bas, yon: this.b.basYon }); this.yerAd = d.ad; }, { yazi: '', bekle: () => this.dunya.hazir, enAz: 0.3, enCok: 5, bitti: () => { this.dunya.hedefN = null; } });
  }
  dunyayaIn(la, lo, h = 6e6) {
    this.kur(); const y = this.b.gok.yer; la ??= y.enlem; lo ??= y.boylam;
    this.gec('dunya', async () => { this.dunya.kur(this.b.renderer); this.geceDoku(); this.dunya.koy(la, lo, h, { bas: this.b.bas, yon: this.b.basYon }); if (!this.dunya.kure) this.kureKur(); this.b.anlat(this.dunyaGordu || !this.b.xr ? '' : 'dunya'); this.dunyaGordu = true; });
  }
  /** Seçilen yere kararıp varılır: akan görüntü yormasın. Yer hazır olunca (en çok 5 sn) açılır. */
  var_(la, lo, h, ad = '', { az = 0, bitti, yer } = {}) {
    const b = this.b, d = this.dunya; d.varis(la, lo, h); this.bilNo++; this.yerAd = ad ? { ad, la, lo, h, yer } : null; if (this.menu === 'bilgi' || this.menu === 'yakin') this.menu = 'ana'; b.sus(); this.havaSil();
    this.konfor.karart(() => { if (this.yer === 'dunya') d.koy(la, lo, h, { bas: b.bas, yon: b.basYon, ileride: true, az }); }, { yazi: ad, bekle: () => this.yer !== 'dunya' || d.hazir, enAz: 0.6, enCok: 5, bitti: () => { d.hedefN = null; bitti?.(); b.yenile(); } });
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
    const b = this.b, y = this.yer, ortakD = [...(b.xr ? [{ id: 'tuslar', ad: this.kart ? 'Tuşları gizle' : 'Tuşlar', secili: this.kart }] : []), { id: 'ses', ad: b.sesAcik() ? 'Sesi kapat' : 'Sesi aç' }, { id: 'salon', ad: 'Salona dön' }];
    const uyari = this.konfor.disarida ? 'Başladığın yerden uzaklaştın, odan görünüyor. Halkanın içine dön. ' : this.haber ? this.haber + ' ' : '';
    const T = this.tur, secT = 'Bir yer seç: ekran bir an kararır, oranın üstünde açılır. Kaydırarak gitmek istersen çubuklarla uçabilirsin.';
    if (this.menu === 'yerler') return { baslik: 'Nereye gidelim?', alt: `${YER.length} yer, 81 il, ${FOTO.length} fotoğraf, ${TURLAR.length} tur`, metin: uyari + secT, dugmeler: [...Object.entries(KAT).map(([k, ad]) => ({ id: 'kat:' + k, ad })), { id: 'iller', ad: '81 il' }, { id: 'fotolar', ad: '360° fotoğraflar' }, { id: 'turlar', ad: 'Turlar' }, GERI] };
    if (this.menu === 'kat' || this.menu === 'iller') {
      const il = this.menu === 'iller', p = this.sayfali(il ? IL.map((q, i) => ({ id: 'il:' + i, ad: q[0] })) : YER.filter((q) => q.kat === this.kat).map((q) => ({ id: 'yer:' + q.k, ad: q.ad })));
      return { baslik: il ? 'Hangi il?' : KAT[this.kat], alt: p.alt, metin: uyari + secT, dugmeler: [...p.l, ...p.d, { id: 'yerler', ad: 'Geri' }] };
    }
    if (this.menu === 'fotolar') { const p = this.sayfali(FOTO.map((q) => ({ id: 'ft:' + q.k, ad: q.ad, secili: this.foto?.acik === q }))); return { baslik: '360° fotoğraflar', alt: p.alt, metin: uyari + 'Gerçek yerlerde çekilmiş fotoğraflar: içine gir, başını çevirip her yana bak. Ay\'da, Mars\'ta ve dünyanın ünlü yerlerinde.', dugmeler: [...p.l, ...p.d, GERI] }; }
    if (this.menu === 'turlar') return { baslik: 'Turlar', alt: '', metin: uyari + 'Bir tur seç, arkana yaslan: seni sırayla dolaştırır ve her yeri anlatır. İstediğin an durdurup kendin gezebilirsin.', dugmeler: [...TURLAR.map((q) => ({ id: 'tur:' + q.k, ad: q.ad })), GERI] };
    if (this.menu === 'yakin') { const l = this.yakin; return { baslik: 'Yakındaki yerler', alt: l?.length ? 'Vikipedi\'de maddesi olan yerler, en önemlileri önce' : '', metin: uyari + (!l ? 'Aranıyor…' : l === 'yok' ? 'Liste gelmedi. İnternet bağlantını denetle ya da biraz sonra yeniden dene.' : l.length ? 'Seçtiğin yere gidersin; "Burası neresi?" ile hikâyesini okursun.' : 'Yakında maddesi olan bir yer bulunamadı. Bir kente ya da ünlü bir yere yaklaşıp yeniden dene.'), dugmeler: [...(Array.isArray(l) ? l.map((q, i) => ({ id: 'yk:' + i, ad: q.ad.replace(/, .*/, '') })) : []), { id: 'bilgi', ad: 'Burası neresi?' }, GERI] }; }
    if (this.menu === 'bilgi') {
      const q = this.bil, s = q?.sayfalar?.[q.s] ?? ''; return { baslik: q?.ad ?? 'Burası neresi?', alt: [q?.sayfalar?.length > 1 ? `Sayfa ${q.s + 1} / ${q.sayfalar.length}` : '', this.havaYaz()].filter(Boolean).join(' · '), metin: uyari + (q?.hal ?? s), foto: q?.foto?.url,
        kaynak: q?.sayfalar ? `Yazı: Vikipedi, CC BY-SA 4.0${q.foto ? ` · Fotoğraf: ${q.foto.hak}` : ''}` : undefined, dugmeler: [...(q?.sayfalar?.length > 1 ? [{ id: 'bilsayfa', ad: q.s + 1 < q.sayfalar.length ? 'Devamı ›' : 'Başa dön' }] : []), { id: 'yakin', ad: 'Yakındakiler' }, GERI, ...ortakD] };
    }
    if (y === 'foto') { const f = this.foto.acik; return { baslik: f?.ad ?? '360° fotoğraf', alt: f ? `Fotoğraf: ${f.hak}` : '', metin: uyari + (f?.metin ?? ''), dugmeler: [{ id: 'fotodon', ad: 'Fotoğraftan çık' }, { id: 'fotosonra', ad: 'Sıradaki fotoğraf' }, { id: 'fotolar', ad: 'Bütün fotoğraflar' }, ...(f?.la !== undefined ? [{ id: 'fotoyer', ad: 'Yukarıdan bak' }] : []), ...ortakD] }; }
    const turD = T ? [{ id: 'turonce', ad: '‹ Önceki' }, { id: 'tursonra', ad: 'Sonraki ›' }, { id: 'turdur', ad: T.bekle ? 'Tura devam' : 'Turda bekle', secili: true }, { id: 'turbitir', ad: 'Turu bitir' }] : [], turA = T ? `${T.q.ad} ${T.i + 1} / ${T.q.d.length}` : '';
    if (this.menu === 'derin') {
      const n = 12, s = Math.ceil(DERIN.length / n); this.sayfa = (this.sayfa + s) % s; const a = this.derin.acik;
      return { baslik: a ? a.ad : 'Hubble ve Webb', alt: a ? `Görüntü: ${a.kim} · Credit: ${a.hak} · CC BY 4.0` : `${DERIN.length} görüntü · sayfa ${this.sayfa + 1} / ${s}`, metin: uyari + (a ? a.metin : 'Bir görüntü seç, önünde açılsın. Hepsi gökyüzünde gerçek yerlerinde de duruyor: mavi halkalı küçük resimler.'), dugmeler: [...BOL(DERIN.slice(this.sayfa * n), n).map((q) => ({ id: 'dr:' + q.k, ad: q.ad, secili: a === q })), { id: 'sayfa+', ad: 'Diğerleri' }, ...(a ? [{ id: 'tablokapat', ad: 'Görüntüyü kapat' }] : []), { id: 'ana', ad: 'Geri' }] };
    }
    if (y === 'uzay' && this.menu === 'uydu') { const l = ['Pluto', ...UYDU.map((q) => q.k), 'iss', 'hubble', ...ARACLAR.map((q) => q.k)], ad = (k) => (k === 'iss' ? 'Uzay istasyonu' : k === 'hubble' ? 'Hubble' : k === 'Pluto' ? 'Plüton' : [...UYDU, ...ARACLAR].find((q) => q.k === k).ad); return { baslik: 'Uydular ve uzay araçları', alt: '', metin: uyari + 'Yüzeyler uzay araçlarının gerçek görüntülerinden. Uyduların boyları birbirine göre doğru.', dugmeler: [...l.map((k) => ({ id: k === 'iss' || k === 'hubble' ? k : 'git:' + k, ad: ad(k), secili: this.secili?.gid === k })), GERI] }; }
    if (y === 'uzay' && this.menu === 'sayi' && SAYI[this.secili?.gid]) { const g = this.secili.gid, c = b.gok.cisim.get(g), L = c && g !== 'Earth' ? [['Şu an Dünya\'ya uzaklığı', b.uzaklik(c.uzaklik)], ['Işığının bize gelmesi', sure(c.uzaklik / 299792.458)]] : []; return { baslik: `${this.secili.ad}: sayılarla`, alt: '', metin: uyari + [...SAYI[g], ...L].map((q) => q.join(': ')).join('\n'), dugmeler: [{ id: 'biliyor', ad: 'Biliyor musun?' }, GERI, ...ortakD] }; }
    if (y === 'uzay' && this.menu === 'biliyor' && BILIYOR[this.secili?.gid]) return { baslik: `${this.secili.ad}: biliyor musun?`, alt: '', metin: uyari + BILIYOR[this.secili.gid], dugmeler: [{ id: 'sayi', ad: 'Sayılarla' }, GERI, ...ortakD] };
    if (y === 'uzay') {
      const s = this.secili, y2 = s && s.tur !== 'gezegen' ? b.yazi(s) : null, u = this.uzay.yakin?.o; let baslik = 'Uzaydasın', alt = turA || (u ? `En yakın: ${u.ad}` : ''), metin = b.xr ? METIN.uzay : METIN.uzayE;
      if (s) { baslik = s.ad; metin = y2 ?? hikaye(s.id) ?? ''; const c = b.gok.cisim.get(s.gid); if (c && s.gid !== 'Earth' && !T) alt = `Dünya'dan şu an ${b.uzaklik(c.uzaklik)}`; else if (s.tur === 'yildiz' || s.tur === 'takim') alt = s.tur === 'yildiz' ? 'Yıldız' : 'Takımyıldız'; }
      return { baslik, alt, metin: uyari + metin, dugmeler: T ? [...turD, ...(SAYI[s?.gid] ? [{ id: 'sayi', ad: 'Sayılarla' }] : []), ...ortakD] : [...CISIM.filter((c) => c.id !== 'Pluto').map((c) => ({ id: 'git:' + c.id, ad: c.ad, secili: s?.gid === c.id })), { id: 'uydu', ad: 'Uydular, araçlar' }, { id: 'in', ad: 'Dünya\'ya in' }, { id: 'derin', ad: 'Bulutsular' }, { id: 'fotolar', ad: '360° fotoğraflar' }, { id: 'turlar', ad: 'Turlar' }, ...(SAYI[s?.gid] ? [{ id: 'sayi', ad: 'Sayılarla' }] : []), { id: 'cizgi', ad: 'Çizgiler', secili: this.cizgi }, ...ortakD] };
    }
    if (y === 'istasyon') {
      const k = this.ist.id, [la, lo] = enBoy(this.dunya.C), s = this.secili;
      return { baslik: s ? s.ad : ARAC[k].ad, alt: s ? (s.tur === 'yildiz' ? 'Yıldız' : 'Takımyıldız') : `Altındaki yer: ${koord(la, lo)} · yükseklik ${metre(this.dunya.boy)} · hız saatte ${sayi(Math.round(((this.ist.surat ?? 0) * 3.6) / 100) * 100)} km`, metin: uyari + (this.ist.yaklasik ? 'Güncel yörünge alınamadı, yer yaklaşık. ' : '') + (s ? b.yazi(s) : METIN[k]), kaynak: KAYNAK, dugmeler: [{ id: k === 'iss' ? 'hubble' : 'iss', ad: k === 'iss' ? 'Hubble\'a git' : 'İstasyona git' }, { id: 'altin', ad: 'Aşağıya in' }, { id: 'uzayadon', ad: 'Uzaya dön' }, { id: 'derin', ad: 'Bulutsular' }, { id: 'gercek', ad: 'Gerçek ışık', secili: this.dunya.gercek }, ...ortakD] };
    }
    const d = this.dunya, ag = d.hataSay > 6 ? 'Harita gelmiyor, internet bağlantını denetle. ' : '';
    const bur = this.burasi(), yz = bur && this.yerAd.yer?.metin, hv = d.h < 80000 ? this.havaYaz() : '';
    return { baslik: bur || (d.yakinAd && d.h < 60000 ? d.yakinAd : 'Dünya'), alt: [turA, hv || koord(d.la ?? 0, d.lo ?? 0), `yerden ${metre(d.h)}`].filter(Boolean).join(' · '), metin: uyari + ag + (yz || (b.xr ? METIN.dunya : METIN.dunyaE)), kaynak: hv ? KAYNAK + ' · Hava: Open-Meteo.com' : KAYNAK, dugmeler: T ? [...turD, { id: 'bilgi', ad: 'Burası neresi?' }, ...ortakD] : [{ id: 'yerler', ad: 'Yerler ve turlar', secili: true }, { id: 'iller', ad: '81 il' }, { id: 'ara', ad: 'Yer ara' }, { id: 'bilgi', ad: 'Burası neresi?' }, { id: 'yakin', ad: 'Yakındakiler' }, { id: 'fotolar', ad: '360° fotoğraflar' }, { id: 'evim', ad: 'Bulunduğum yer' }, { id: 'yerein', ad: d.h > 30 ? 'Yere in' : 'Havalan' }, { id: 'kusbakisi', ad: 'Yukarı çık' }, { id: 'adlar', ad: 'Yer adları', secili: d.adAcik }, { id: 'gercek', ad: 'Gerçek ışık', secili: d.gercek }, { id: 'iss', ad: 'İstasyon' }, { id: 'uzayadon', ad: 'Uzaya dön' }, ...ortakD] };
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
    const no = ++this.bilNo, q = this.bakilan(), b = this.b; this.menu = 'bilgi'; this.bil = { ad: q.ad, hal: 'Aranıyor…', s: 0 }; b.yenile();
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
  turBasla(k) { this.tur = { q: TURLAR.find((q) => q.k === k), i: -1, bekle: false }; this.turGit(1); }
  turGit(yon) {
    const T = this.tur; if (!T) return; T.i += yon; if (T.i < 0) T.i = 0; T.vardi = 0; T.bekle = false; this.menu = 'ana';
    if (T.i >= T.q.d.length) { this.turBitir(); this.haber = `${T.q.ad} bitti.`; this.b.yenile(); return; }
    const k = T.q.d[T.i], i = T.i, varinca = () => { if (this.tur === T && T.i === i) T.vardi = this.zaman; };
    if (T.q.uzay) { if (this.yer !== 'uzay') { this.kur(); this.tamamla(); this.gec('uzay', () => { this.uzay.hesapla(this.b.gok.tarih); this.uzay.basla(this.b.bas, this.b.basYon, k); this.gordu = true; this.secG(k); varinca(); }); } else { this.uzayaGit(k); T.yolda = true; } }
    else this.yereGit(yerBul(k), varinca);
    T.oku = 4 + (T.q.uzay ? (hikaye((this.uzay?.cisim.get(k) ? 'gz:' : 'uy:') + k) ?? '') : yerBul(k).metin).length / 15;
  }
  turBitir() { this.tur = null; }
  turAdim(oynadi) {
    const T = this.tur; if (!T) return; if (oynadi && !T.bekle && T.vardi) { T.bekle = true; this.b.yenile(); }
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
    if (['yer', 'il', 'yk', 'ft', 'tur', 'yerein', 'kusbakisi', 'evim', 'ara'].includes(k)) this.vazgec(); else if (!/hazırlanıyor|aranıyor/.test(this.haber)) this.haber = '';
    if (this.yer === 'istasyon' && this.secili) { this.secili = null; b.S.takimMalz.uniforms.uSecili.value = -1; }
    if (this.tur && ['git', 'yer', 'il', 'yk', 'ft', 'yerein', 'kusbakisi', 'evim', 'ara', 'in', 'altin', 'iss', 'hubble', 'uzayadon', 'salon'].includes(k)) this.turBitir();
    if (k === 'git') this.uzayaGit(v);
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
    else if (id === 'fotosonra') this.fotoyaGit(FOTO[(FOTO.indexOf(this.foto.acik) + 1) % FOTO.length]);
    else if (id === 'fotoyer') { const f = this.foto.acik; this.yereGit({ ad: f.ad, la: f.la, lo: f.lo, h: 700 }); }
    else if (id === 'bilgi') this.bilgiAc(); else if (id === 'yakin') this.yakinAc();
    else if (id === 'bilsayfa') this.bil.s = (this.bil.s + 1) % this.bil.sayfalar.length;
    else if (id === 'sayi') { this.menu = 'sayi'; if (b.sesAcik()) b.sus(); } else if (id === 'biliyor') { this.menu = 'biliyor'; b.anlat('bm:' + this.secili.gid); }
    else if (k === 'dr') { const q = DERIN.find((w) => w.k === v); this.goster(q); }
    else if (id === 'tablokapat') { this.derin.kapat(); b.sus(); }
    else if (['yerler', 'iller', 'derin', 'fotolar', 'turlar', 'uydu'].includes(id)) { this.menu = id; this.sayfa = 0; }
    else if (id === 'ana') { this.menu = 'ana'; this.derin.kapat(); }
    else if (id === 'sayfa+') this.sayfa++; else if (id === 'sayfa-') this.sayfa--;
    else if (id === 'salon') this.salona();
    else if (id === 'uzayadon') this.uzayaCik('Earth');
    else if (id === 'in') this.dunyayaIn();
    else if (id === 'altin') { const [la, lo] = enBoy(d.C); this.dunyayaIn(la, lo, 3e5); }
    else if (id === 'iss' || id === 'hubble') this.istasyona(id);
    else if (id === 'cizgi') this.cizgi = !this.cizgi;
    else if (id === 'tuslar') { this.kart = !this.kart; this.kartSure = this.kart ? 1e9 : 0; }
    else if (id === 'ses') b.sesDegis();
    else if (id === 'gercek') { d.gercek = !d.gercek; this.gunT = -9; }
    else if (id === 'adlar') d.adAcik = !d.adAcik;
    else if (id === 'yerein') d.git(d.la, d.lo, d.h > 30 ? 2 : 350, b.bas, b.basYon);
    else if (id === 'kusbakisi') d.git(d.la, d.lo, Math.min(1.2e7, Math.max(400, d.h * 6)), b.bas, b.basYon);
    else if (id === 'evim') this.evim();
    else if (id === 'ara') b.araAc();
    b.yenile();
  }
  /** gezegeni, uyduyu ya da aracı seçili yap ve anlat */
  secG(id) { const o = this.uzay.cisim.get(id) ?? this.uzay.uydular.find((q) => q.k === id); this.derin.kapat(); this.menu = 'ana'; this.secili = { id: o.id ? 'gz:' + id : 'uy:' + id, gid: id, ad: o.ad, tur: 'gezegen' }; this.b.anlat(this.secili.id); this.b.yenile(); }
  uzayaGit(id) { this.vazgec(); const b = this.b; this.uzay.git(id, b.bas, b.basYon, (f) => this.konfor.karart(f)); this.secG(id); }
  goster(q) { this.derin.goster(q, this.b.bas, this.b.basYon).then(() => this.b.yenile()); if (this.menu !== 'derin') { this.menu = 'derin'; this.sayfa = Math.floor(q.i / 12); } this.b.anlat(q.id); this.b.yenile(); }
  evim() {
    const b = this.b; if (!navigator.geolocation) { this.haber = 'Konum alınamıyor.'; return; } this.haber = 'Konum aranıyor…'; const no = ++this.araNo;   // bu arada başka yere gidildiyse geç gelen konum çekmesin
    navigator.geolocation.getCurrentPosition((p) => { if (no !== this.araNo) return; this.haber = ''; if (this.yer === 'dunya') this.yereGit({ ad: 'Bulunduğun yer', la: p.coords.latitude, lo: p.coords.longitude, h: 450 }); b.yenile(); }, () => { if (no !== this.araNo) return; this.haber = 'Konum alınamadı.'; b.yenile(); }, { timeout: 12000, maximumAge: 3600e3 });
  }
  /** Yazılan yeri OpenStreetMap'te bulur (yalnız kullanıcı aradığında bir istek). */
  async ara(m) {
    m = m.trim(); if (!m) return; const no = ++this.araNo; this.haber = `"${m}" aranıyor…`; this.b.yenile();
    try {
      const c = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=tr&q=' + encodeURIComponent(m), { signal: AbortSignal.timeout(12000) }), [r] = await c.json(); if (no !== this.araNo || this.yer !== 'dunya') return; if (!r) { this.haber = `"${m}" bulunamadı.`; this.b.yenile(); return; }
      const [g, k] = r.boundingbox ? [+r.boundingbox[0], +r.boundingbox[1]] : [0, 0], h = THREE.MathUtils.clamp((k - g) * 111000 * 0.7, 350, 2.5e6), la = +r.lat, lo = +r.lon; this.haber = ''; if (this.tur) this.turBitir();
      this.yereGit({ ad: (r.name || r.display_name?.split(',')[0] || m).slice(0, 40), la, lo, h });
    } catch { if (no !== this.araNo) return; this.haber = 'Arama yapılamadı, internet bağlantını denetle.'; } this.b.yenile();
  }

  kartlar() {
    if (this.yer === 'salon') return { sol: [['Çubuk ↑', 'uzaya çık'], ['Çubuk ← →', 'zamanı akıt'], ['Tetik', 'seç'], ['Kavrama', 'tut'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ↑', this.b.saturnVar() ? 'Satürn büyüsün' : 'uzaya çık'], ['Tetik', 'seç'], ['Kavrama', 'tut'], ['B', 'panel aç, kapat']], el: [['Parmak birleştir', 'seç, tut'], ['Panelde', '"Uzaya çık"']] };
    if (this.yer === 'foto') return { sol: [['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ← →', 'dön'], ['B', 'panel aç, kapat']], el: [['Başını çevir', 'her yana bak']] };
    const git = this.yer === 'uzay' ? 'seç, oraya git' : this.yer === 'dunya' ? 'gösterdiğin yere git' : 'seç';
    return { sol: [['Çubuk ↑ ↓', 'baktığın yöne uç'], ['Çubuk ← →', 'yana kay'], ['Tetik', git], ['X', 'basılı tut: hızlan'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ↑ ↓', 'yüksel, alçal'], ['Çubuk ← →', 'dön'], ['Tetik', git], ['Kavrama', 'gösterdiğin yöne uç'], ['A · B', 'hızlan · panel aç']], el: [['Kısa birleştir', git], ['Birleşik tut', 'gösterdiğin yöne uç']] };
  }

  // ---- girdi
  /** tetik / parmak birleştirme (panel dışında). */
  tikla(e) {
    if (this.konfor.karanlik) return;   // görünmeyene basılmasın
    const b = this.b; if (this.derin.acik && this.tabloda(e.o, e.d)) { this.derin.kapat(); b.sus(); b.yenile(); return; }
    const h = this.hedef(e.o, e.d); if (h) { b.titret(e, 0.4, 25); this.sec(h, e.o, e.d); } else if (e.kaynak?.hand) { e.ucuyor = this.zaman + 0.25; }
  }
  tabloda(o, d) { this.isin ??= new THREE.Raycaster(); this.isin.set(o, d); return this.derin.tablo.visible && this.isin.intersectObject(this.derin.tablo, false).length > 0; }
  hedef(o, d) {
    const b = this.b; if (this.yer === 'foto') return null; if (this.derin.acik && this.tabloda(o, d)) return null;
    if (this.yer === 'uzay') { const h = this.uzay.bul(o, d); if (h) return h; }
    if (this.yer === 'uzay' || this.yer === 'istasyon') { if (this.yer === 'istasyon' && this.yereCarp(o, d)) return null; return this.derin.bul(d, b.S.yildizG.matrixWorld) ?? b.S.bul(b.bas, d); }
    const p = this.yereCarp(o, d); return p && { tur: 'yer', ...p, ad: metre(p.u) };
  }
  /** Işın Dünya'ya değiyor mu? (küre, zemin yüksekliğinde) */
  yereCarp(o, d) {
    const D = this.dunya; if (!D.B) return null; const y = D.yon(d), C = D.C, r = 6371000 + Math.max(0, D.zeminY), k = C[0] * y[0] + C[1] * y[1] + C[2] * y[2], c = C[0] ** 2 + C[1] ** 2 + C[2] ** 2 - r * r, q = k * k - c; if (q < 0) return null;
    const t = -k - Math.sqrt(q); if (t < 0) return null; const [la, lo] = enBoy(C.map((w, i) => w + y[i] * t)); return { la, lo, u: t };
  }
  sec(h) {
    const b = this.b;
    if (h.tur === 'derin') { this.goster(h); return; }
    if (this.tur) this.turBitir();
    if (h.uzay) { this.uzayaGit(h.gid); return; }
    if (h.tur === 'yer') { this.vazgec(); const D = this.dunya, y = D.h < 40 ? 2 : Math.max(40, Math.min(D.h * 0.35, h.u * 0.35)); if (h.u > 15000 && h.u > D.h * 6) this.var_(h.la, h.lo, Math.max(y, 400), D.adBul(h.la, h.lo, h.u * 0.06)); else D.git(h.la, h.lo, y, b.bas, b.basYon); return; }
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
      if (gp.buttons[4]?.pressed) s.hizli = 3;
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
  /** aci > 0: sola dön */
  don(aci) { const b = this.b; if (this.yer === 'uzay') { if (!this.uzay.oto) this.uzay.don(b.bas, -aci); } else if (this.yer === 'dunya') { if (!this.dunya.oto) this.dunya.don(b.bas, aci); } else if (this.yer === 'istasyon') this.ist.don(b.bas, -aci); else if (this.yer === 'foto') this.foto.kok.rotation.y -= aci; }

  // ---- her kare; salonda da çalışır (kartlar, karartma)
  adim(dt, kafa) {
    const b = this.b, tarih = b.gok.tarih; this.zaman += dt;
    if (this.gezide) {
      const s = this.oku(dt), v = this.istek.copy(s.yon).multiplyScalar(s.ileri), sag = _v.copy(b.basYon).setY(0).normalize().cross(YUKARI); v.addScaledVector(sag, s.yan); v.y += s.dik; v.multiplyScalar(s.hizli);
      if (this.konfor.disarida || this.konfor.tut) { v.set(0, 0, 0); s.ileri = s.yan = s.dik = 0; }
      this.turAdim(v.lengthSq() > 0.02);
      if (this.yer === 'foto') this.foto.kok.position.copy(b.bas);
      else if (this.yer === 'uzay') {
        if (this.zaman - this.uzay.sonHesap > 2) { this.uzay.sonHesap = this.zaman; if (!this.uzay.oto) this.uzay.hesapla(tarih); }
        this.uzay.cizgi = this.cizgi; this.uzay.guncelle(dt, b.bas, b.basYon, v, (f) => { if (!this.konfor.karanlik) this.konfor.karart(f); }); this.yildizM.copy(this.uzay.yildizM);
      } else {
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
      for (const y of b.S.takimAdlari) y.visible = this.yer !== 'dunya' && this.cizgi;
      this.derin.adim(dt); b.S.takimMalz.uniforms.uHepsi.value = this.yer === 'dunya' ? 0 : this.cizgi ? 0.16 : 0;
    }
    this.kartSure -= dt; const kart = b.xr && this.kart && this.kartSure > 0;
    for (const g of this.gorunum) g.adim(b.bas, kart ? this.kartlar() : null, this.gezide);
    if (this.kart && this.kartSure <= 0 && this.kartSure + dt > 0) { this.kart = false; b.yenile(); }
    if (this.dunya) this.dunya.gizli = !!this.konfor.tut && this.konfor.t >= 1;
    const di = this.konfor.disarida; this.konfor.adim(dt, kafa, b.bas, b.xr, b.ar, this.gezide); if (di !== this.konfor.disarida) b.yenile();
  }
  /** görünüm yeniden ortalandı: aynı yerde kal */
  yenidenOrtala() { const b = this.b; this.konfor.ortala(b.bas); for (const q of [this.uzay, this.ist]) q?.A.copy(b.bas); this.dunya?.A.copy(b.bas); }
  bitir() { this.istNo++; this.araNo++; this.bilNo++; this.haber = ''; this.tur = this.yerAd = null; this.foto?.kapat(); if (this.foto) this.foto.kok.visible = false; this.b.S.kok.visible = true; if (!this.uzay) return; if (this.gezide) { this.dunya.ac(false); this.uzay.hafifle(); this.uzay.kok.visible = this.ist.kok.visible = this.ist.isik.visible = this.derin.kok.visible = false; this.derin.kapat(); ortak.uUzay.value = 0; this.yer = 'salon'; this.menu = 'ana'; const k = this.b.kamera; k.near = 0.03; k.far = 200; k.updateProjectionMatrix(); this.b.kipDegisti('salon'); } this.konfor.is = this.konfor.tut = null; this.konfor.t = 0; }
}
const koord = (la, lo) => `${Math.abs(la).toFixed(2).replace('.', ',')}° ${la < 0 ? 'güney' : 'kuzey'}, ${Math.abs(lo).toFixed(2).replace('.', ',')}° ${lo < 0 ? 'batı' : 'doğu'}`, _v = new THREE.Vector3();

