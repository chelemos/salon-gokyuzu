// Gezi'nin Ay ve Mars bölümü: yüzeye iniş, yerler arası geçiş, panel, zıplama, günün vakti. gezi.js bunları kendi yöntemlerine ekler.
import { izPlan } from './yuzey-iz.js';
import * as THREE from 'three';
import { Yuzey } from './yuzey.js';
import { CISIM as YC } from './yuzeyler.js';
import { YERLER, YKAT } from './yuzey-yerler.js';
import { nokta, enBoy } from './dunya.js';
import { eksenler } from './uzay.js';
import { ortak } from './sahne.js';
import { FOTO } from './foto.js';
const A = window.Astronomy, D = Math.PI / 180, _v = new THREE.Vector3(), _m = new THREE.Matrix4(), GERI = { id: 'ana', ad: 'Geri' };
const sayi = (n) => Math.round(n).toLocaleString('tr-TR'), metre = (m) => (m < 1000 ? `${sayi(m)} m` : m < 20000 ? `${(m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km` : `${sayi(m / 1000)} km`);
const koord = (la, lo) => `${Math.abs(la).toFixed(2).replace('.', ',')}° ${la < 0 ? 'güney' : 'kuzey'}, ${Math.abs(lo).toFixed(2).replace('.', ',')}° ${lo < 0 ? 'batı' : 'doğu'}`;
/** "Ay'a in", "Mars'a in" deyince ilk varılan yer */
const ILK = { Moon: 'a17', Mars: 'per' };
const VAKIT = { Moon: { gun: 'Gündüz', batim: 'Alçak güneş', gece: 'Gece, Dünya ışığı', simdi: 'Şu anki gerçek ışık' }, Mars: { gun: 'Gündüz', batim: 'Mavi gün batımı', gece: 'Gece', simdi: 'Şu anki gerçek ışık' } }, SIRA = ['gun', 'batim', 'gece', 'simdi'];
/** iki nokta arası (m) */
const arasi = (R, a, b) => Math.acos(THREE.MathUtils.clamp(nokta(a.la, a.lo).reduce((s, q, i) => s + q * nokta(b.la, b.lo)[i], 0), -1, 1)) * R;
export const yuzYer = (k) => YERLER.find((q) => q.k === k);
/** 360° fotoğrafın çekildiği yer (yalnız Ay ve Mars) */
export const fotoYeri = (k) => YERLER.find((q) => q.foto?.includes(k));
export const YuzeyKip = {
  yuzKur() { if (this.yuz) return; const b = this.b, Y = (this.yuz = new Yuzey()); Y.kur(b.renderer); b.sahne3.add(Y.kok, Y.adG, Y.gokG, Y.isik); },
  yuzDoku(g) {
    const Y = this.yuz; if (!Y.kure && this.kureYolda !== g) { this.kureYolda = g; this.uzay.doku(g === 'Moon' ? 'ay' : 'mars').then((t) => { if (Y.g === g) Y.kureKoy(t); else { t.dispose(); t.image?.close?.(); } }, () => {}).finally(() => { if (this.kureYolda === g) this.kureYolda = null; }); }
    if (g === 'Moon' && !this.dunyaDoku) { this.dunyaDoku = true; for (const [k, u] of [['dunya', 'uDoku'], ['dunya-bulut', 'uBulut']]) this.uzay.doku(k).then((t) => { Y.dunyaM.material.uniforms[u].value = t; }, () => { this.dunyaDoku = false; }); }
  },
  /** g: Moon | Mars; y: yer (yuzeyler.js) ya da { la, lo, h }. Başka kipten gelinirse geçiş, aynı cisimdeyse kararıp varış. */
  yuzeyeIn(g, y, bitti) {
    const b = this.b; this.kur(); this.yuzKur(); const Y = this.yuz; y ??= yuzYer(ILK[g]); if (y.geri && y.h === undefined) { const a = (y.az ?? 0) * D, d = y.geri / YC[g].R / D; y = { ...y, la: y.la - d * Math.cos(a), lo: y.lo - (d * Math.sin(a)) / Math.cos(y.la * D) }; } const h = y.h ?? 1.65;
    const koy = () => { Y.sec(g); this.yuzDoku(g); this.yuzGok(true); Y.yerler = YERLER.filter((q) => q.g === g); Y.yerIsik = y; Y.vakit = y.vakit ?? 'gun'; Y.varis(y.la, y.lo, h); this.yuzYerS = y.k ? yuzYer(y.k) : null; this.yuzEsyaS = null; Y.koy(y.la, y.lo, h, { bas: b.bas, yon: b.basYon, az: y.az ?? 0, ileride: y.ileride ?? (h > 60 && !!y.ad) }); Y.esyaKoy(y.esya ?? []); Y.izKoy(g === 'Moon' ? izPlan(y) : []); if (y.k) b.anlat('yz:' + y.k); }, son = () => { Y.hedefN = null; if (!Y.paket) { this.turBitir?.(); this.haberSon = `${YC[g].ad} verisi gelmedi, internet bağlantını denetle.`; this.uzayaCik(g); return; } bitti?.(); b.yenile(); };
    const tut = { yazi: y.ad ?? YC[g].ad, bekle: (s) => Y.hazirMi(s), enAz: 0.6, enCok: 18, bitti: son };   // yavaş bağlantıda da çevre kaba karolarla (dev basamaklarla) açılmasın
    if (this.yer === 'yuzey') { this.konfor.karart(() => { this.menu = 'ana'; this.haber = ''; b.sus(); koy(); }, tut); return; }
    this.gec('yuzey', koy, tut);
  },
  /** dönülecek yer: seçilen yerin bilgileri, şimdiki nokta ve yükseklikle */
  yuzKaldi() { const Y = this.yuz, q = this.yuzBurasi() ?? {}; return { ...q, g: Y.g, la: Y.la, lo: Y.lo, h: Math.max(1.65, Y.h), ileride: false, vakit: Y.vakit }; },
  /** gökteki yönler: Güneş, Dünya ve yıldızlar; şu anki gerçek yerlerinde */
  yuzGok(zorla) {
    const Y = this.yuz; if (!zorla && this.zaman - (this.yuzGokT ?? -9) < 5) return; this.yuzGokT = this.zaman; const t = A.MakeTime(this.b.gok.tarih), g = Y.g, E = eksenler(g, t), T = (this.yuzE = E.clone().transpose()), h = A.HelioVector(g, t), v = (x, y, z) => { _v.set(x, y, z).normalize().applyMatrix4(T); return [_v.x, _v.y, _v.z]; };
    const e = A.HelioVector('Earth', t), dx = e.x - h.x, dy = e.y - h.y, dz = e.z - h.z, uz = Math.hypot(dx, dy, dz) * A.KM_PER_AU; Y.gokVer(v(-h.x, -h.y, -h.z), v(dx, dy, dz), (2 * Math.asin(6371 / uz)) / D); this.yuzD = eksenler('Earth', t);
  },
  yuzeyAdim(dt, s) {
    const b = this.b, Y = this.yuz; this.yuzGok(); Y.guncelle(dt, b.bas, s.yon, s, s.hizli, b.basYon); const { r, y, f } = Y.B;
    this.yildizM.set(r[0], r[1], r[2], 0, y[0], y[1], y[2], 0, -f[0], -f[1], -f[2], 0, 0, 0, 0, 1).multiply(this.yuzE);
    if (Y.g === 'Moon') Y.dunyaM.quaternion.setFromRotationMatrix(_m.multiplyMatrices(this.yildizM, this.yuzD));
    const gu = Y.gunOda.y, gun = THREE.MathUtils.smoothstep(gu, -0.12, 0.02) * (1 - THREE.MathUtils.smoothstep(Y.h, 3e4, 4e5)); ortak.uYildiz.value = Y.g === 'Moon' ? 1 - 0.72 * gun : 1 - gun * 0.96;
    if (Y.indi && this.zaman && Y.indi !== this.yuzIndi) { this.yuzIndi = Y.indi; for (const e of b.eller) b.titret(e, 0.45, 40); }
    if (Y.h > YC[Y.g].enUst * 0.8 && s.dik > 0.5) { this.uzakT = (this.uzakT ?? 0) + dt; if (this.uzakT > 0.6) { this.uzakT = 0; this.uzayaCik(Y.g); } } else this.uzakT = 0;
    const e = Y.yakinEsya?.u < 12 ? Y.yakinEsya : null, S = this.yuzEsyaS; if (S && (S.u > Math.max(60, S.u0 * 1.5) || (e && e !== S && e !== this.yuzYakin))) { this.yuzEsyaS = null; b.yenile(); }   // adına basılan araçtan uzaklaşınca bilgisi kalkar
    if (e !== this.yuzYakin) { this.yuzYakin = e; b.yenile(); }
  },
  /** seçilen yerden çok uzaklaşınca adı yazmasın */
  yuzBurasi() { const q = this.yuzYerS, Y = this.yuz; return q && Y.la !== undefined && arasi(Y.R, q, Y) < Math.max(4000, q.gen ?? 0, Math.min(Y.h * 4, 3e5)) ? q : null; },
  yuzeyDurum(uyari, ortakD, turD, turA, keskinD) {
    const Y = this.yuz, g = Y.g, C = YC[g], b = this.b, x = b.xr, ay = g === 'Moon', l = YERLER.filter((q) => q.g === g);
    if (this.menu === 'yzler') return { baslik: ay ? 'Ay\'da nereye?' : 'Mars\'ta nereye?', alt: `${l.length} yer`, metin: uyari + 'Bir yer seç: ekran bir an kararır, orada açılır.', dugmeler: [...Object.entries(YKAT).filter(([k]) => l.some((q) => q.kat === k)).map(([k, ad]) => ({ id: 'yzk:' + k, ad })), GERI] };
    if (this.menu === 'yzkat') { const p = this.sayfali(l.filter((q) => q.kat === this.yzKat).map((q) => ({ id: 'yz:' + q.k, ad: q.ad, secili: this.yuzYerS === q }))); return { baslik: YKAT[this.yzKat], alt: p.alt, metin: uyari + 'Birini seç.', dugmeler: [...p.l, ...p.d, { id: 'yzler', ad: 'Geri' }] }; }
    const q = this.yuzBurasi(), e = this.yuzEsyaS ?? this.yuzYakin, ag = Y.hataSay > 6 ? 'Görüntü gelmiyor, internet bağlantını denetle. ' : '', yerde = Y.h < 4;
    const metin = e?.metin ?? q?.metin ?? (x ? C.metin : C.metinE), alt = [turA, q && e ? q.ad : '', koord(Y.la ?? 0, Y.lo ?? 0), yerde ? '' : `yerden ${metre(Y.h)}`].filter(Boolean).join(' · ');
    return { baslik: e?.ad ?? q?.ad ?? C.ad, alt, metin: uyari + ag + metin, kaynak: C.kaynak, dugmeler: T(turD, [{ id: 'yzler', ad: 'Yerler', secili: true }, ...(yerde ? [{ id: 'yzzip', ad: 'Zıpla', secili: true }] : []), { id: 'yzin', ad: Y.h > 30 ? 'Yere in' : 'Havalan' }, { id: 'yzust', ad: 'Yukarı çık' }, ...(Y.h < 2e5 ? [{ id: 'yzyor', ad: 'Yörüngeden bak' }] : []), { id: 'yzvakit', ad: `Işık: ${VAKIT[g][Y.vakit]}` }, ...(q?.foto ?? []).map((k) => ({ id: 'ft:' + k, ad: q.foto.length > 1 ? `360° fotoğraf: ${(FOTO.find((w) => w.k === k)?.ad ?? '').split(': ').pop()}` : 'Buranın 360° fotoğrafı', secili: true })), { id: 'yzad', ad: 'Adlar', secili: Y.adAcik }, { id: 'yzobur', ad: ay ? 'Mars\'a in' : 'Ay\'a in' }, { id: 'yzuzay', ad: 'Uzaya dön' }, ...keskinD]).concat(ortakD) };
  },
  yuzeyBas(k, v, id) {
    const Y = this.yuz, b = this.b;
    if (k === 'yz') { const q = yuzYer(v); if (q) this.yuzeyeIn(q.g, q); } else if (id === 'yzler') { this.menu = 'yzler'; this.sayfa = 0; } else if (k === 'yzk') { this.menu = 'yzkat'; this.yzKat = v; this.sayfa = 0; }
    else if (k === 'yzgit') this.yuzeyeIn(v, yuzYer(ILK[v])); else if (id === 'yzobur') { const g = Y.g === 'Moon' ? 'Mars' : 'Moon'; this.yuzeyeIn(g, yuzYer(ILK[g])); } else if (id === 'yzyor') this.yuzeyeIn(Y.g, { ...YC[Y.g].ilk, la: Y.la, lo: Y.lo, vakit: Y.vakit }); else if (id === 'yzuzay') this.uzayaCik(Y.g);
    else if (id === 'yzzip') Y.zipla(); else if (id === 'yzad') Y.adAcik = !Y.adAcik;
    else if (id === 'yzin') Y.git(Y.la, Y.lo, Y.h > 30 ? 1.65 : 120, b.bas, b.basYon); else if (id === 'yzust') Y.git(Y.la, Y.lo, Math.min(3e6, Math.max(300, Y.h * 6)), b.bas, b.basYon);
    else if (id === 'yzvakit') { Y.vakit = SIRA[(SIRA.indexOf(Y.vakit) + 1) % 4]; this.yuzGok(true); }
    else return false; return true;
  },
  yuzeyHedef(o, d) {
    const Y = this.yuz, a = Y.adBul(o, d); if (a) return { tur: 'yuzad', ad: a.ad, oge: a }; if (!Y.B) return null; const y = Y.yon(d), C = Y.C, r = Y.R + Y.zeminY, k = C[0] * y[0] + C[1] * y[1] + C[2] * y[2], c = C[0] ** 2 + C[1] ** 2 + C[2] ** 2 - r * r, q = k * k - c; if (q < 0) return null;
    const t = -k - Math.sqrt(q); if (t < 0) return null; const [la, lo] = enBoy(C.map((w, i) => w + y[i] * t)); return { tur: 'yer', la, lo, u: t, ad: metre(t) };
  },
  yuzeySec(h, o, d) {
    const Y = this.yuz, b = this.b; if (h.tur === 'yuzad') { const a = h.oge; if (a.tur === 'yer') { const q = yuzYer(a.k); if (q) this.yuzeyeIn(q.g, q); } else { this.yuzEsyaS = a.q; a.q.u0 = a.q.u ?? 0; if (a.q.metin) b.anlat('ye:' + a.q.k); b.yenile(); } return; }
    this.yuzEsyaS = null; const q = Y.isabet(o, d) ?? h, y = Y.h < 40 ? 1.65 : Math.max(40, Math.min(Y.h * 0.35, q.u * 0.35)); if (q.u > 15000 && q.u > Y.h * 6) this.yuzeyeIn(Y.g, { la: q.la, lo: q.lo, h: Math.max(y, 400), ileride: true, vakit: Y.vakit }); else Y.git(q.la, q.lo, y, b.bas, b.basYon);
  },
  yuzeyKartlar() { return { sol: [['Çubuk ↑ ↓', 'baktığın yöne yürü, uç'], ['Çubuk ← →', 'yana kay'], ['Tetik', 'gösterdiğin yere git'], ['X', 'kısa: zıpla · basılı: hızlan'], ['☰ ya da Y', 'panel aç, kapat']], sag: [['Çubuk', '↑ ↓ yüksel, alçal · ← → dön'], ['Tetik', 'gösterdiğin yere git'], ['Kavrama', 'gösterdiğin yöne uç'], ['A', 'kısa: zıpla · basılı: hızlan'], ['B', 'panel aç, kapat']], el: [['Kısa birleştir', 'gösterdiğin yere git'], ['Birleşik tut', 'gösterdiğin yöne uç']] }; },
};
const T = (tur, l) => (tur.length ? tur : l);
