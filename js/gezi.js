// Gezi: salondan çıkıp uzayda uçmak, yörüngedeki istasyonun çevresinde dolaşmak, Dünya'ya inmek. Kipler arası geçiş, panel ve girdi.
import * as THREE from 'three';
import { Uzay, CISIM, eksenler } from './uzay.js';
import { Dunya, KAYNAK, enBoy } from './dunya.js';
import { Istasyon, ARAC } from './istasyon.js';
import { Derin, DERIN } from './derin.js';
import { Konfor, ElGorunumu } from './konfor.js';
import { GEZ, IL } from './yerler.js';
import { ortak } from './sahne.js';
import { hikaye, METIN } from './anlatim.js';
const A = window.Astronomy, YUKARI = new THREE.Vector3(0, 1, 0), BOL = (a, n) => a.slice(0, n);
const sayi = (n) => Math.round(n).toLocaleString('tr-TR');
const metre = (m) => (m < 1000 ? `${sayi(m)} m` : m < 20000 ? `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km` : `${sayi(m / 1000)} km`);

export class Gezi {
  /** b: ana.js'in verdiği bağlam (sahne3, kamera, renderer, gok, eller, anlat, sus, yenile, sesAcik, ...) */
  constructor(b) {
    this.b = b; this.yer = 'salon'; this.menu = 'ana'; this.sayfa = 0; this.secili = null; this.haber = ''; this.kartSure = 0; this.kart = true; this.akis = 0; this.yildizM = new THREE.Matrix4(); this.cizgi = true;
    this.konfor = new Konfor(b.sahne3); this.gorunum = b.eller.map((e) => new ElGorunumu(e, b.sahne3)); this.istek = new THREE.Vector3(); this.pad = {}; this.zaman = 0; this.istNo = this.araNo = 0;
    b.renderer.domElement.addEventListener('webglcontextrestored', () => this.dunya?.tazele());
  }
  /** ağır parçalar ilk çıkışta kurulur */
  kur() {
    if (this.uzay) return; const b = this.b;
    this.uzay = new Uzay(b.renderer); this.dunya = new Dunya(); this.ist = new Istasyon(); this.derin = new Derin(b.renderer);
    b.sahne3.add(this.uzay.kok, this.dunya.kok, this.dunya.hava, this.dunya.adG, this.ist.kok, this.ist.isik, this.derin.tablo); b.S.yildizG.add(this.derin.kok);
    this.uzay.hesapla(b.gok.tarih); this.uzay.yukle(); this.derin.yukle().catch(() => {});
  }
  get gezide() { return this.yer !== 'salon'; }

  // ---- kip değişimi
  gec(yer, fn) {
    this.istNo++; this.araNo++;   // yoldaki istasyon modeli ya da arama artık bizi başka yere çekmesin
    this.konfor.karart(() => {
      const b = this.b; this.yer = yer; this.dunya.oto = null; this.dunya.hiz = [0, 0, 0]; this.menu = 'ana'; this.secili = null; this.haber = ''; this.derin.kapat(); b.sus();
      ortak.uUzay.value = +(yer !== 'salon'); this.uzay.kok.visible = yer === 'uzay'; if (yer !== 'uzay') this.uzay.hafifle(); this.ist.kok.visible = this.ist.isik.visible = yer === 'istasyon'; this.derin.kok.visible = yer === 'uzay' || yer === 'istasyon';
      const d = yer === 'dunya' || yer === 'istasyon'; if (d !== this.dunya.kok.visible) this.dunya.ac(d); this.dunya.duz = yer === 'istasyon'; this.dunya.H0 = yer === 'istasyon' ? 400 : 20; this.dunya.yorunge = yer === 'istasyon';
      this.konfor.ortala(b.bas); this.kartSure = 40; b.kipDegisti(yer); b.kamera.near = yer === 'dunya' ? 0.08 : yer === 'salon' ? 0.03 : 0.05; b.kamera.far = yer === 'dunya' ? 150000 : yer === 'salon' ? 200 : 9000; b.kamera.updateProjectionMatrix();
      fn?.(); b.yenile();
    });
  }
  /** ilk denemede gelmeyen görüntüler her girişte yeniden istenir */
  tamamla() { this.uzay.yukle(); this.derin.yukle().catch(() => {}); }
  uzayaCik(id = 'Earth') { this.kur(); this.tamamla(); this.gec('uzay', () => { this.uzay.hesapla(this.b.gok.tarih); this.uzay.basla(this.b.bas, this.b.basYon, id); this.b.anlat(this.gordu || !this.b.xr ? '' : 'uzay'); this.gordu = true; }); }
  salona() { this.gec('salon'); }
  dunyayaIn(la, lo, h = 6e6) {
    this.kur(); const y = this.b.gok.yer; la ??= y.enlem; lo ??= y.boylam;
    this.gec('dunya', async () => { this.dunya.kur(this.b.renderer); this.geceDoku(); this.dunya.koy(la, lo, h, { bas: this.b.bas, yon: this.b.basYon }); if (!this.dunya.kure) this.kureKur(); this.b.anlat(this.dunyaGordu || !this.b.xr ? '' : 'dunya'); this.dunyaGordu = true; });
  }
  geceDoku() { this.gece ??= this.uzay.doku('dunya-gece').then((t) => { this.dunya.geceKoy(t); }, () => { this.gece = null; }); }
  kureKur() {
    // karolar gelene kadar ve kutuplarda alttaki küre görünür
    this.uzay.doku('dunya').then((t) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(6371000 * 0.9965, 128, 80), new THREE.MeshBasicMaterial({ transparent: true, map: t })); m.material.color.setScalar(1.22); m.material.toneMapped = false; t.colorSpace = THREE.SRGBColorSpace; m.renderOrder = 11; m.frustumCulled = false; this.dunya.kok.add(m); this.dunya.kure = m;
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
    if (this.menu === 'yerler' || this.menu === 'iller') {
      const l = this.menu === 'yerler' ? GEZ : IL, n = 12, s = Math.ceil(l.length / n); this.sayfa = (this.sayfa + s) % s;
      return { baslik: this.menu === 'yerler' ? 'Nereye gidelim?' : 'Hangi il?', alt: `Sayfa ${this.sayfa + 1} / ${s}`, metin: uyari + 'Bir yer seç: oraya uçarsın. Gösterdiğin bir noktaya gitmek için ışını yere tutup tetiğe de basabilirsin.', dugmeler: [...BOL(l.slice(this.sayfa * n), n).map((q, i) => ({ id: 'yer:' + (this.sayfa * n + i), ad: q[0] })), { id: 'sayfa-', ad: '‹ Önceki' }, { id: 'sayfa+', ad: 'Sonraki ›' }, { id: this.menu === 'yerler' ? 'iller' : 'yerler', ad: this.menu === 'yerler' ? '81 il' : 'Ünlü yerler' }, { id: 'ana', ad: 'Geri' }] };
    }
    if (this.menu === 'derin') {
      const n = 12, s = Math.ceil(DERIN.length / n); this.sayfa = (this.sayfa + s) % s; const a = this.derin.acik;
      return { baslik: a ? a.ad : 'Hubble ve Webb', alt: a ? `Görüntü: ${a.kim} · Credit: ${a.hak} · CC BY 4.0` : `${DERIN.length} görüntü · sayfa ${this.sayfa + 1} / ${s}`, metin: uyari + (a ? a.metin : 'Bir görüntü seç, önünde açılsın. Hepsi gökyüzünde gerçek yerlerinde de duruyor: mavi halkalı küçük resimler.'), dugmeler: [...BOL(DERIN.slice(this.sayfa * n), n).map((q) => ({ id: 'dr:' + q.k, ad: q.ad, secili: a === q })), { id: 'sayfa+', ad: 'Diğerleri' }, ...(a ? [{ id: 'tablokapat', ad: 'Görüntüyü kapat' }] : []), { id: 'ana', ad: 'Geri' }] };
    }
    if (y === 'uzay') {
      const s = this.secili, y2 = s && s.tur !== 'gezegen' ? b.yazi(s) : null, u = this.uzay.yakin?.o; let baslik = 'Uzaydasın', alt = u ? `En yakın: ${u.ad}` : '', metin = b.xr ? METIN.uzay : METIN.uzayE;
      if (s) { baslik = s.ad; metin = y2 ?? hikaye(s.id) ?? ''; const c = b.gok.cisim.get(s.gid); if (c && s.gid !== 'Earth') alt = `Dünya'dan şu an ${b.uzaklik(c.uzaklik)}`; else if (s.tur === 'yildiz' || s.tur === 'takim') alt = s.tur === 'yildiz' ? 'Yıldız' : 'Takımyıldız'; }
      return { baslik, alt, metin: uyari + metin, dugmeler: [...CISIM.map((c) => ({ id: 'git:' + c.id, ad: c.ad, secili: s?.gid === c.id })), { id: 'in', ad: 'Dünya\'ya in' }, { id: 'iss', ad: 'İstasyon' }, { id: 'hubble', ad: 'Hubble' }, { id: 'derin', ad: 'Bulutsular' }, { id: 'cizgi', ad: 'Çizgiler', secili: this.cizgi }, ...ortakD] };
    }
    if (y === 'istasyon') {
      const k = this.ist.id, [la, lo] = enBoy(this.dunya.C), s = this.secili;
      return { baslik: s ? s.ad : ARAC[k].ad, alt: s ? (s.tur === 'yildiz' ? 'Yıldız' : 'Takımyıldız') : `Altındaki yer: ${koord(la, lo)} · yükseklik ${metre(this.dunya.boy)} · hız saatte ${sayi(Math.round(((this.ist.surat ?? 0) * 3.6) / 100) * 100)} km`, metin: uyari + (this.ist.yaklasik ? 'Güncel yörünge alınamadı, yer yaklaşık. ' : '') + (s ? b.yazi(s) : METIN[k]), kaynak: KAYNAK, dugmeler: [{ id: k === 'iss' ? 'hubble' : 'iss', ad: k === 'iss' ? 'Hubble\'a git' : 'İstasyona git' }, { id: 'altin', ad: 'Aşağıya in' }, { id: 'uzayadon', ad: 'Uzaya dön' }, { id: 'derin', ad: 'Bulutsular' }, { id: 'gercek', ad: 'Gerçek ışık', secili: this.dunya.gercek }, ...ortakD] };
    }
    const d = this.dunya, ag = d.hataSay > 6 ? 'Harita gelmiyor, internet bağlantını denetle. ' : '';
    return { baslik: d.yakinAd && d.h < 60000 ? d.yakinAd : 'Dünya', alt: `${koord(d.la ?? 0, d.lo ?? 0)} · yerden ${metre(d.h)}`, metin: uyari + ag + (b.xr ? METIN.dunya : METIN.dunyaE), kaynak: KAYNAK, dugmeler: [{ id: 'yerler', ad: 'Yerler' }, { id: 'iller', ad: '81 il' }, { id: 'ara', ad: 'Yer ara' }, { id: 'evim', ad: 'Bulunduğum yer' }, { id: 'yerein', ad: d.h > 30 ? 'Yere in' : 'Havalan' }, { id: 'kusbakisi', ad: 'Yukarı çık' }, { id: 'adlar', ad: 'Yer adları', secili: d.adAcik }, { id: 'gercek', ad: 'Gerçek ışık', secili: d.gercek }, { id: 'iss', ad: 'İstasyon' }, { id: 'uzayadon', ad: 'Uzaya dön' }, ...ortakD] };
  }
  /** yoldaki istasyon modeli ya da arama sonucu artık geçersiz */
  vazgec() { this.istNo++; this.araNo++; this.haber = ''; }
  bas_(id) {
    const b = this.b, d = this.dunya, [k, v] = id.split(':'); 
    // yalnız başka yere götüren düğmeler yoldaki istasyonu ve aramayı iptal eder; ses, çizgi gibi olanlar "hazırlanıyor" yazısına da dokunmaz
    if (['yer', 'yerein', 'kusbakisi', 'evim', 'ara'].includes(k)) this.vazgec(); else if (!/hazırlanıyor|aranıyor/.test(this.haber)) this.haber = '';
    if (this.yer === 'istasyon' && this.secili) { this.secili = null; b.S.takimMalz.uniforms.uSecili.value = -1; }
    if (k === 'git') this.uzayaGit(v);
    else if (k === 'yer') { const [, la, lo, h] = (this.menu === 'iller' ? IL : GEZ)[+v]; this.haber = ''; d.git(la, lo, h ?? 2500, b.bas, b.basYon); this.menu = 'ana'; }
    else if (k === 'dr') { const q = DERIN.find((w) => w.k === v); this.goster(q); }
    else if (id === 'tablokapat') { this.derin.kapat(); b.sus(); }
    else if (id === 'yerler' || id === 'iller' || id === 'derin') { this.menu = id; this.sayfa = 0; }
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
  uzayaGit(id) { this.vazgec(); const b = this.b, o = this.uzay.cisim.get(id) ?? this.uzay.uydular.find((q) => q.k === id); this.derin.kapat(); this.menu = 'ana'; this.secili = { id: o.id ? 'gz:' + id : 'uy:' + id, gid: id, ad: o.ad, tur: 'gezegen' }; this.uzay.git(id, b.bas, b.basYon, (f) => this.konfor.karart(f)); b.anlat(this.secili.id); b.yenile(); }
  goster(q) { this.derin.goster(q, this.b.bas, this.b.basYon).then(() => this.b.yenile()); if (this.menu !== 'derin') { this.menu = 'derin'; this.sayfa = Math.floor(q.i / 12); } this.b.anlat(q.id); this.b.yenile(); }
  evim() {
    const b = this.b; if (!navigator.geolocation) { this.haber = 'Konum alınamıyor.'; return; } this.haber = 'Konum aranıyor…';
    navigator.geolocation.getCurrentPosition((p) => { this.haber = ''; if (this.yer === 'dunya') this.dunya.git(p.coords.latitude, p.coords.longitude, 450, b.bas, b.basYon); b.yenile(); }, () => { this.haber = 'Konum alınamadı.'; b.yenile(); }, { timeout: 12000, maximumAge: 3600e3 });
  }
  /** Yazılan yeri OpenStreetMap'te bulur (yalnız kullanıcı aradığında bir istek). */
  async ara(m) {
    m = m.trim(); if (!m) return; const no = ++this.araNo; this.haber = `"${m}" aranıyor…`; this.b.yenile();
    try {
      const c = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=tr&q=' + encodeURIComponent(m), { signal: AbortSignal.timeout(12000) }), [r] = await c.json(); if (no !== this.araNo || this.yer !== 'dunya') return; if (!r) { this.haber = `"${m}" bulunamadı.`; this.b.yenile(); return; }
      const [g, k] = r.boundingbox ? [+r.boundingbox[0], +r.boundingbox[1]] : [0, 0], h = THREE.MathUtils.clamp((k - g) * 111000 * 0.7, 350, 2.5e6), la = +r.lat, lo = +r.lon; this.haber = '';
      this.dunya.git(la, lo, h, this.b.bas, this.b.basYon);
    } catch { if (no !== this.araNo) return; this.haber = 'Arama yapılamadı, internet bağlantını denetle.'; } this.b.yenile();
  }

  kartlar() {
    if (this.yer === 'salon') return { sol: [['Çubuk ↑', 'uzaya çık'], ['Çubuk ← →', 'zamanı akıt'], ['Tetik', 'seç'], ['Kavrama', 'tut'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ↑', this.b.saturnVar() ? 'Satürn büyüsün' : 'uzaya çık'], ['Tetik', 'seç'], ['Kavrama', 'tut'], ['B', 'panel aç, kapat']], el: [['Parmak birleştir', 'seç, tut'], ['Panelde', '"Uzaya çık"']] };
    const git = this.yer === 'uzay' ? 'seç, oraya git' : this.yer === 'dunya' ? 'gösterdiğin yere git' : 'seç';
    return { sol: [['Çubuk ↑ ↓', 'baktığın yöne uç'], ['Çubuk ← →', 'yana kay'], ['Tetik', git], ['X', 'basılı tut: hızlan'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk ↑ ↓', 'yüksel, alçal'], ['Çubuk ← →', 'dön'], ['Tetik', git], ['Kavrama', 'gösterdiğin yöne uç'], ['A · B', 'hızlan · panel aç']], el: [['Kısa birleştir', git], ['Birleşik tut', 'gösterdiğin yöne uç']] };
  }

  // ---- girdi
  /** tetik / parmak birleştirme (panel dışında). */
  tikla(e) {
    const b = this.b; if (this.derin.acik && this.tabloda(e.o, e.d)) { this.derin.kapat(); b.sus(); b.yenile(); return; }
    const h = this.hedef(e.o, e.d); if (h) { b.titret(e, 0.4, 25); this.sec(h, e.o, e.d); } else if (e.kaynak?.hand) { e.ucuyor = this.zaman + 0.25; }
  }
  tabloda(o, d) { this.isin ??= new THREE.Raycaster(); this.isin.set(o, d); return this.derin.tablo.visible && this.isin.intersectObject(this.derin.tablo, false).length > 0; }
  hedef(o, d) {
    const b = this.b; if (this.derin.acik && this.tabloda(o, d)) return null;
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
    if (h.uzay) { this.uzayaGit(h.gid); return; }
    if (h.tur === 'yer') { this.vazgec(); const D = this.dunya; D.git(h.la, h.lo, D.h < 40 ? 2 : Math.max(40, Math.min(D.h * 0.35, h.u * 0.35)), b.bas, b.basYon); return; }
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
  don(aci) { const b = this.b; if (this.yer === 'uzay') { if (!this.uzay.oto) this.uzay.don(b.bas, -aci); } else if (this.yer === 'dunya') { if (!this.dunya.oto) this.dunya.don(b.bas, aci); } else if (this.yer === 'istasyon') this.ist.don(b.bas, -aci); }

  // ---- her kare; salonda da çalışır (kartlar, karartma)
  adim(dt, kafa) {
    const b = this.b, tarih = b.gok.tarih; this.zaman += dt;
    if (this.gezide) {
      const s = this.oku(dt), v = this.istek.copy(s.yon).multiplyScalar(s.ileri), sag = _v.copy(b.basYon).setY(0).normalize().cross(YUKARI); v.addScaledVector(sag, s.yan); v.y += s.dik; v.multiplyScalar(s.hizli);
      if (this.konfor.disarida) { v.set(0, 0, 0); s.ileri = s.yan = s.dik = 0; }
      if (this.yer === 'uzay') {
        if (this.zaman - this.uzay.sonHesap > 2) { this.uzay.sonHesap = this.zaman; if (!this.uzay.oto) this.uzay.hesapla(tarih); }
        this.uzay.cizgi = this.cizgi; this.uzay.guncelle(dt, b.bas, b.basYon, v, (f) => this.konfor.karart(f)); this.yildizM.copy(this.uzay.yildizM);
      } else {
        if (this.yer === 'istasyon') this.ist.guncelle(dt, b.bas, v, this.dunya, tarih);
        if (this.zaman - (this.gunT ?? -9) > 5) { this.gunT = this.zaman; this.dunyaE = eksenler('Earth', A.MakeTime(tarih)); this.dunyaE4 = this.dunyaE.clone().transpose(); const e = A.GeoVector('Sun', tarih, true), g = _v.set(e.x, e.y, e.z).normalize().applyMatrix4(this.dunyaE4); this.dunya.gunduzYon = [g.x, g.y, g.z]; }
        this.dunya.guncelle(dt, b.bas, s.yon, s, s.hizli, b.basYon); if (this.yer === 'istasyon') this.ist.isikla(this.dunya);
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
    const di = this.konfor.disarida; this.konfor.adim(dt, kafa, b.bas, b.xr, b.ar, this.gezide); if (di !== this.konfor.disarida) b.yenile();
  }
  /** görünüm yeniden ortalandı: aynı yerde kal */
  yenidenOrtala() { const b = this.b; this.konfor.ortala(b.bas); for (const q of [this.uzay, this.ist]) q?.A.copy(b.bas); this.dunya?.A.copy(b.bas); }
  bitir() { this.istNo++; this.araNo++; this.haber = ''; if (!this.uzay) return; if (this.gezide) { this.dunya.ac(false); this.uzay.hafifle(); this.uzay.kok.visible = this.ist.kok.visible = this.ist.isik.visible = this.derin.kok.visible = false; this.derin.kapat(); ortak.uUzay.value = 0; this.yer = 'salon'; this.menu = 'ana'; const k = this.b.kamera; k.near = 0.03; k.far = 200; k.updateProjectionMatrix(); this.b.kipDegisti('salon'); } this.konfor.is = null; this.konfor.t = 0; }
}
const koord = (la, lo) => `${Math.abs(la).toFixed(2).replace('.', ',')}° ${la < 0 ? 'güney' : 'kuzey'}, ${Math.abs(lo).toFixed(2).replace('.', ',')}° ${lo < 0 ? 'batı' : 'doğu'}`, _v = new THREE.Vector3();

