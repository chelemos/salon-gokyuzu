// Salonda Gökyüzü: oturum, girdi ve akış.
// Gözlükte: tetik / parmak birleştirme = seç ya da tut; kavrama = tut; sağ çubuk yukarı-aşağı = Satürn'ün boyu,
// sol çubuk sağa-sola = zaman, çubuk yukarı = uzaya çık; ☰ (sol menü tuşu), Y ya da B = panel açılır, kapanır; panel düğmesiz bir yerinden tutulup taşınır. Gezi kiplerinin tuşları gezi.js'te. Satürn'ü iki elle tutunca büyür, küçülür.
import * as THREE from 'three';
import { Gok, yonAdi } from './gok.js';
import { Sahne, ortak, yazi, UZAK } from './sahne.js';
import { Saturn } from './saturn.js';
import { Panel } from './panel.js';
import { Gezi } from './gezi.js';
import { Zaman } from './zaman.js';
import { Netlik } from './netlik.js';
import { ortuAyarla, katmanSifirla } from './katman.js';
import { hikaye, KARSILAMA, anlat, sesAcik, sesAyarla, sus } from './anlatim.js';

const $ = (s) => document.querySelector(s);
const SAAT = 3600e3, YUKARI = new THREE.Vector3(0, 1, 0);
const gok = new Gok();
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0, 0);
document.body.prepend(renderer.domElement);
const sahne3 = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(70, 1, 0.03, 200);
kamera.position.set(0, 1.6, 0.6);

const saturn = new Saturn(), panel = new Panel(), isinci = new THREE.Raycaster();
sahne3.add(saturn, panel);
let S, xrKip = null, secili = null, kuzey = 0, kuzeyKip = false, bakis = 0, tavanBulundu = false, tavanAra = 0;
let hedefKayma = 0, hedefAcik = 0, hedefOda = 0, hedefYaricap = 0, sonHesap = -9, sonPanel = -9, zaman = 0, zamanAkiyor = false, kaydi = false, karsilandi = false;
const bas = new THREE.Vector3(), basYon = new THREE.Vector3();

// ---- gözlüksüz görünüm ve düz VR için basit oda
const oda = new THREE.Group();
{
  const g = 2.8, H = 2.6, d = new THREE.MeshBasicMaterial({ color: '#2b2f3b', side: THREE.DoubleSide });
  const yuzey = (w, h, r, p, c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), d.clone()); m.material.color.set(c);
    m.rotation.set(...r); m.position.set(...p); oda.add(m);
  };
  yuzey(g * 2, g * 2, [-Math.PI / 2, 0, 0], [0, 0, 0], '#3a2f28'); yuzey(g * 2, g * 2, [Math.PI / 2, 0, 0], [0, H, 0], '#4a4e5c');
  // tavan, açıklığın olduğu yerde kesilir
  oda.children[1].material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: ortak,
    vertexShader: 'varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: 'uniform vec3 uMerkez; uniform float uYaricap; varying vec3 vP; void main(){ if(distance(vP.xz,uMerkez.xz)<uYaricap) discard; gl_FragColor=vec4(.29,.306,.36,1.); }' });
  yuzey(g * 2, H, [0, 0, 0], [0, H / 2, -g], '#3b4050'); yuzey(g * 2, H, [0, Math.PI, 0], [0, H / 2, g], '#3b4050');
  yuzey(g * 2, H, [0, Math.PI / 2, 0], [-g, H / 2, 0], '#343847'); yuzey(g * 2, H, [0, -Math.PI / 2, 0], [g, H / 2, 0], '#343847');
}
sahne3.add(oda);

// ---- panel içeriği
/** yıldız ya da takımyıldızın panel yazısı */
function gokYaziMetni(h) {
  let metin = hikaye(h.id) ?? ''; if (h.tur !== 'yildiz') return metin || `Latince adı ${h.k.la}.`;
  // hikâye uzaklığı zaten söylüyorsa yinelenmez; katalog değeri iki anlamlı basamağa yuvarlanır
  const s = h.s, iy = s[4], mesafe = iy > 1 && iy < 5000 && !metin.includes('ışık yılı') ? Number(iy.toPrecision(2)).toLocaleString('tr-TR') : '';
  metin = (metin ? metin + ' ' : '') + `${gok.takimAd.get(s[5])?.ad ?? ''} takımyıldızında${mesafe ? `, yaklaşık ${mesafe} ışık yılı uzakta` : ''}.`;
  return mesafe ? metin + ` Gördüğün ışık oradan yaklaşık ${mesafe} yıl önce yola çıktı.` : metin;
}
function durum() {
  if (gezi?.panelde) return gezi.durum(); if (zy?.acik && !kuzeyKip) return { ...zy.durum() };
  const kip = kuzeyKip ? null : secili;
  const t = gok.tarih.toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  let baslik = 'Salonda Gökyüzü', metin = KARSILAMA, alt = `${gok.yer.ad} · ${t}`;
  if (kuzeyKip) {
    baslik = 'Kuzeyi ayarla';
    metin = 'Gözlükte pusula yok. Telefonunun pusulasıyla kuzeyi bul, ışını o yöne doğru tut ve tetiğe bas (elle kullanıyorsan parmaklarını birleştir). Gökyüzü odanda doğru yöne döner.';
  } else if (kip) {
    baslik = kip.ad; metin = hikaye(kip.id) ?? '';
    if (kip.tur === 'gezegen') {
      const c = gok.cisim.get(kip.gid);
      alt += c.alt > 0 ? ` · ${yonAdi(c.az)}, ufuktan ${Math.round(c.alt)}° yukarıda` : ' · şu an ufkun altında';
      metin += ` Şu anki uzaklığı: ${uzaklik(c.uzaklik)}.`;
    } else metin = gokYaziMetni(kip);
  }
  const sat = saturn.hal === 'burada' || saturn.hal === 'geliyor';
  if (xrKip && !kuzeyKip && !kip) metin += ' Yönlerin odana tam oturması için "Kuzeyi ayarla"ya bas.';
  if (gezi?.haber) metin = gezi.haber + ' ' + metin;
  const d = kuzeyKip ? [{ id: 'vazgec', ad: 'Vazgeç' }] : [
    { id: 'uzay', ad: 'Uzaya çık', secili: true }, { id: 'dunya', ad: 'Dünya\'da gez', secili: true }, { id: 'iss', ad: 'Uzay istasyonu', secili: true },
    { id: 'saturn', ad: sat ? 'Satürn gitsin' : 'Satürn\'ü çağır', secili: sat },
    { id: 'gok', ad: ['Bütün gök', 'Oda kaybolsun', 'Yalnız tavan'][bakis] },
    { id: 'takim', ad: 'Çizgiler', secili: S.takimMalz.uniforms.uHepsi.value > 0 },
    { id: 'ses', ad: sesAcik() ? 'Sesi kapat' : 'Sesi aç' },
    { id: 'geri', ad: '1 saat geri' }, { id: 'ileri', ad: '1 saat ileri' }, { id: 'simdi', ad: 'Şimdi', secili: hedefKayma === 0 }, { id: 'zaman', ad: 'Doğduğun gece, tutulmalar', secili: true },
    { id: 'ara', ad: 'Yer, gezegen ara' },
    ...(xrKip ? [{ id: 'kuzey', ad: 'Kuzeyi ayarla' }] : []),
    ...(xrKip === 'immersive-ar' && !tavanBulundu && bakis === 0 ? [{ id: 'alcalt', ad: 'Tavan alçalsın' }, { id: 'yukselt', ad: 'Tavan yükselsin' }] : []),
  ];
  return { baslik, alt, metin, dugmeler: d, kaynak: (xrKip && netlik.yazi()) || undefined };
}
const uzaklik = (km) => (km < 1e6 ? `${(Math.round(km / 100) * 100).toLocaleString('tr-TR')} kilometre` : km < 1e9 ? `${Math.round(km / 1e6)} milyon kilometre` : `${(km / 1e9).toFixed(2).replace(".", ",")} milyar kilometre`);
let sonYazi = '', araniyor = false;
function yenile() {
  const d = durum(), k = JSON.stringify(d) + !!xrKip; $('#pad').hidden = !!xrKip || !gezi?.gezide || gezi.yer === 'foto'; $('#ara').hidden = !araniyor && (!!xrKip || (gezi?.yer !== 'dunya' && gezi?.menu !== 'arama')); $('#oneri').hidden = !!xrKip || gezi?.menu !== 'arama'; if (k === sonYazi) return; sonYazi = k;
  if (xrKip) { panel.goster(d); return; }
  const p = $('#panel'); p.hidden = false;
  p.querySelector('h2').textContent = d.baslik; p.querySelector('small').textContent = d.alt; p.querySelector('p').textContent = d.metin; const fo = $('#foto'); if (fo.dataset.u !== (d.foto ?? '')) { fo.dataset.u = d.foto ?? ''; fo.hidden = true; if (d.foto) fo.src = d.foto; else fo.removeAttribute('src'); } $('#kaynak').textContent = d.kaynak ?? ''; $('#kaynak').hidden = !d.kaynak;
  // arama önerileri kutunun altında (telefonda klavye alttaki paneli örter), öbür listeler panelde
  const dizi = (kap, l) => { while (kap.children.length > l.length) kap.lastChild.remove(); l.forEach((b, i) => { let e = kap.children[i]; if (!e) { e = kap.appendChild(document.createElement('button')); e.type = 'button'; for (const t of ['i', 'b', 'small', 'em']) e.appendChild(document.createElement(t)); } const [h, a, s, u] = e.children; h.textContent = b.harf ?? ''; h.hidden = !b.harf; h.style.background = b.renk ?? '#2f7bff'; a.textContent = b.ad; s.textContent = b.alt ?? ''; u.textContent = b.sag ?? ''; e.className = b.secili ? 'secili' : ''; e.onclick = () => bas_(b.id); }); };
  dizi($('#oneri'), d.klavye ? d.liste : []); dizi($('#liste'), d.klavye ? [] : d.liste ?? []);
  // odak kaybolmasın diye düğmeler yerinde güncellenir
  const kap = $('#dugmeler');
  while (kap.children.length > d.dugmeler.length) kap.lastChild.remove();
  d.dugmeler.forEach((b, i) => {
    const e = kap.children[i] ?? kap.appendChild(document.createElement('button'));
    e.textContent = b.ad; e.className = b.secili ? 'secili' : ''; e.onclick = () => bas_(b.id);
  });
}

function bas_(id) {
  if (gezi.panelde) { gezi.bas_(id); if (gezi.menu !== 'arama') $('#ara input').value = ''; return; }
  if (zy.acik && zy.bas_(id)) { yenile(); return; }
  if (id === 'ara') { gezi.aramaAc(); return; }
  if (id === 'uzay' || id === 'dunya' || id === 'zaman') gezi.vazgec(); else if (!gezi.haber.includes('hazırlanıyor')) gezi.haber = '';
  if (id === 'uzay') cik(); else if (id === 'dunya') gezi.dunyayaIn(); else if (id === 'iss') { gezi.istasyona('iss'); }
  else if (id === 'saturn') saturn.hal === 'burada' || saturn.hal === 'geliyor' ? gonder() : cagir();
  else if (id === 'gok') bakisAyarla((bakis + 1) % 3);
  else if (id === 'takim') { const u = S.takimMalz.uniforms.uHepsi; u.value = u.value > 0 ? 0 : 0.34; }
  else if (id === 'ses') sesAyarla(!sesAcik());
  else if (id === 'geri') hedefKayma -= SAAT;
  else if (id === 'ileri') hedefKayma += SAAT;
  else if (id === 'simdi') hedefKayma = 0; else if (id === 'zaman' && !zy.acik) { secili = null; cikis = 0; S.takimMalz.uniforms.uSecili.value = -1; zy.ac(); anlat('zt:zaman'); }
  else if (id === 'kuzey') kuzeyKip = true;
  else if (id === 'vazgec') kuzeyKip = false;
  else if (id === 'alcalt' || id === 'yukselt') ortak.uMerkez.value.y = THREE.MathUtils.clamp(ortak.uMerkez.value.y + (id === 'alcalt' ? -0.05 : 0.05), 2, 5);
  yenile();
}
/** Oda yavaşça kaybolur, sonra uzaya geçilir. */
let cikis = 0;
function cik() { if (cikis || gezi.gezide) return; cikis = zaman + 2; bakisAyarla(2); if (saturn.hal !== 'yok') gonder(); gezi.kur(); }
/** gezi.js kip değiştirince: salona ait şeyler gizlenir ya da geri gelir */
/** Gözlükte keskinlik: Dünya'da çizilecek şey çok, kare başına süre uzasın (72 Hz) ve kenarlar biraz kabalaşsın; öbür yerlerde her şey tam keskin. */
function xrAyar(yer) {
  const s = renderer.xr.getSession(); if (!s) return; netlik.yerDegisti(yer); const agir = yer === 'dunya' || yer === 'yuzey', hz = agir ? 72 : 90; renderer.xr.setFoveation(agir ? 0.3 : 0);
  if (s.supportedFrameRates?.includes(hz) && s.frameRate !== hz) s.updateTargetFrameRate(hz).catch(() => {});
}
function kipDegisti(yer) {
  const salon = yer === 'salon'; zy.kapat(); cikis = 0; xrAyar(yer); for (const e of eller) { e.tutuyor = false; e.neyle = ''; e.ucuyor = 0; }
  saturn.hal = 'yok'; saturn.visible = false; etiket.visible = false; secili = null; kuzeyKip = salon && kuzeyLazim; S.takimMalz.uniforms.uSecili.value = -1; S.takimMalz.uniforms.uHepsi.value = 0.34; for (const y of S.takimAdlari) y.visible = true;
  if (!salon) hedefKayma = gok.kayma = 0;   // geziler hep şu anı gösterir
  oda.visible = salon && xrKip !== 'immersive-ar'; bakisAyarla(0); ortak.uAcik.value = ortak.uOda.value = 0;
  if (salon && xrKip) { const f = v1.copy(basYon).setY(0).normalize(); ortak.uMerkez.value.x = bas.x + f.x * 0.7; ortak.uMerkez.value.z = bas.z + f.z * 0.7; ortak.uYaricap.value = 0.1; }
  if (kuzeyKip && xrKip && !panel.visible) panelAc(true);   // kuzey sorusu panelde yazar
  if (!xrKip) { yaw = 0; pitch = salon ? 0.75 : 0; bakUygula(); kamera.fov = 70; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld(true); basYon.set(0, 0, -1).applyQuaternion(kamera.quaternion); }
}
function bakisAyarla(b) { bakis = b; hedefAcik = b ? 1 : 0; hedefOda = b === 2 ? 1 : 0; }
function sec(h) {
  if (zy.acik) { if (zy.menu === 'tarih') { zy.isaretSil(); zy.secim = h; anlat(h.id); yenile(); } return; }
  secili = h;
  S.takimMalz.uniforms.uSecili.value = h.tur === 'takim' ? h.k.ti : -1;
  if (h.tur === 'gezegen' && h.gid === 'Saturn' && saturn.hal === 'yok') cagir();
  else anlat(h.id);
  yenile();
}

// ---- Satürn'ün gelişi, gidişi, tutulması
const yol = { t: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), s0: 0.01, s1: 0.13 };
function gokNoktasi(v) {
  const y = S.yonu(S.cisimler.get('Saturn')), M = ortak.uMerkez.value;
  if (y.y > 0.05 && bakis > 0) return v.copy(bas).addScaledVector(y, 30);
  // tavan kipinde açıklıktan içeri süzülür
  return v.set(M.x, M.y + 5, M.z);
}
function cagir() {
  gokNoktasi(yol.a);
  const ileri = basYon.clone().setY(0); if (ileri.lengthSq() < 0.01) ileri.set(0, 0, -1); ileri.normalize();
  const sag = ileri.clone().cross(YUKARI);
  yol.b.copy(bas).addScaledVector(ileri, xrKip ? 0.95 : 1.15).addScaledVector(sag, xrKip ? 0.12 : innerHeight < 480 ? 0.4 : innerWidth > 900 ? 0.2 : 0).setY(bas.y - (xrKip ? 0.12 : innerWidth < innerHeight ? -0.22 : 0.02));
  yol.s0 = 0.012; yol.s1 = !xrKip && innerWidth < 500 ? 0.1 : 0.13; yol.t = 0;
  saturn.isik.copy(ileri).multiplyScalar(-0.75).addScaledVector(YUKARI, 0.5).addScaledVector(sag, 0.75).normalize();
  saturn.rotation.set(0.32, 0, -0.2); saturn.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(YUKARI, Math.atan2(-ileri.x, -ileri.z)));
  saturn.hiz.set(0, 0, 0); saturn.hal = 'geliyor'; saturn.visible = true;
  secili = S.cisimler.get('Saturn'); S.takimMalz.uniforms.uSecili.value = -1;
  anlat('gz:Saturn'); yenile();
}
function gonder() {
  for (const e of eller) e.tutuyor = false;
  yol.a.copy(saturn.position); gokNoktasi(yol.b); yol.s0 = saturn.scale.x; yol.s1 = 0.012; yol.t = 0; saturn.hal = 'gidiyor';
  sus(); yenile();
}
const yumusak = (t) => t * t * (3 - 2 * t);
const tut = { rel: new THREE.Matrix4(), v0: new THREE.Vector3(), q0: new THREE.Quaternion(), d0: 1, s0: 1, fark: new THREE.Vector3(), once: new THREE.Vector3() };
function tutusKur() {
  const t = eller.filter((e) => e.tutuyor);
  saturn.updateMatrixWorld(true);
  if (t.length === 1) tut.rel.copy(t[0].c.matrixWorld).invert().multiply(saturn.matrixWorld);
  if (t.length === 2) {
    tut.v0.copy(t[1].yer).sub(t[0].yer); tut.d0 = Math.max(tut.v0.length(), 0.03); tut.v0.normalize();
    tut.s0 = saturn.scale.x; tut.q0.copy(saturn.quaternion);
    tut.fark.copy(saturn.position).sub(t[0].yer.clone().add(t[1].yer).multiplyScalar(0.5));
  }
}
const mm = new THREE.Matrix4(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), q1 = new THREE.Quaternion();
const boySinir = (s) => THREE.MathUtils.clamp(s, 0.03, 1.2);
function saturnAdim(dt) {
  if (saturn.hal === 'yok') return;
  if (saturn.hal === 'geliyor' || saturn.hal === 'gidiyor') {
    yol.t = Math.min(1, yol.t + dt / 2.6);
    const k = yumusak(yol.t);
    saturn.position.lerpVectors(yol.a, yol.b, saturn.hal === 'geliyor' ? 1 - (1 - k) ** 2 : k * k);
    saturn.scale.setScalar(yol.s0 + (yol.s1 - yol.s0) * k);
    if (yol.t >= 1) { if (saturn.hal === 'geliyor') saturn.hal = 'burada'; else { saturn.hal = 'yok'; saturn.visible = false; } yenile(); }
  } else {
    const t = eller.filter((e) => e.tutuyor);
    if (t.length) {
      tut.once.copy(saturn.position);
      if (t.length === 1) {
        const s = saturn.scale.x;
        mm.copy(t[0].c.matrixWorld).multiply(tut.rel).decompose(saturn.position, saturn.quaternion, v1);
        saturn.scale.setScalar(s);
      } else {
        v1.copy(t[1].yer).sub(t[0].yer); const d = v1.length(); v1.normalize();
        saturn.scale.setScalar(boySinir((tut.s0 * d) / tut.d0));
        saturn.quaternion.copy(q1.setFromUnitVectors(tut.v0, v1)).multiply(tut.q0);
        saturn.position.copy(t[0].yer).add(t[1].yer).multiplyScalar(0.5).add(v2.copy(tut.fark).multiplyScalar(saturn.scale.x / tut.s0));
      }
      if (dt > 0) saturn.hiz.lerp(v1.copy(saturn.position).sub(tut.once).divideScalar(dt), 0.35).clampLength(0, 2.5);
    } else {
      // bırakınca uzaydaki gibi süzülür, yavaşlayıp durur
      saturn.position.addScaledVector(saturn.hiz, dt); saturn.hiz.multiplyScalar(Math.exp(-2.2 * dt));
    }
  }
  saturn.guncelle(dt);
}

// ---- eller ve kumandalar
const eller = [0, 1].map((i) => {
  const c = renderer.xr.getController(i), g = renderer.xr.getControllerGrip(i), h = renderer.xr.getHand(i);
  const cizgi = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0022, 1, 8, 1, true).translate(0, 0.5, 0).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: '#bcd4ff', transparent: true, opacity: 0.6, depthWrite: false }));
  cizgi.renderOrder = 40; c.add(cizgi);
  const nokta = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, depthTest: false }));
  nokta.renderOrder = 41; nokta.visible = false;
  sahne3.add(c, g, h, nokta);
  const e = { i, c, g, h, cizgi, nokta, kaynak: null, tutuyor: false, neyle: '', yer: new THREE.Vector3(), o: new THREE.Vector3(), d: new THREE.Vector3(), hedef: null, tuslar: [] };
  c.addEventListener('connected', (o) => { e.kaynak = o.data; if (o.data.hand && xrKip && basla && !panel.visible) panelAc(true); });   // elde panel tuşu yok
  c.addEventListener('disconnected', () => { e.kaynak = null; birak(e); panelBirak(e); });
  c.addEventListener('selectstart', () => { elYeri(e); if (!e.tutuyor && !e.panelde) tikla(e); });
  c.addEventListener('selectend', () => { if (e.ucuyor) { const kisa = gezi.zaman < e.ucuyor; e.ucuyor = 0; if (kisa) gezi.tikla(e.ilk); } if (e.neyle === 'tetik') birak(e); if (e.panelde === 'tetik') panelBirak(e); });
  c.addEventListener('squeezestart', () => { elYeri(e); if (e.tutuyor || e.panelde) return; if (panelOnde(e)) panelTut(e, 'kavrama'); else if (!gezi.gezide && saturnUstunde(e)) yakala(e, 'kavrama'); else if (panelYaninda(e)) panelTut(e, 'kavrama'); });
  c.addEventListener('squeezeend', () => { if (e.neyle === 'kavrama') birak(e); if (e.panelde === 'kavrama') panelBirak(e); });
  return e;
});
function titret(e, k, ms) { e.kaynak?.gamepad?.hapticActuators?.[0]?.pulse?.(k, ms)?.catch?.(() => {}); }
function yakala(e, neyle) { if (saturn.hal === 'geliyor') { saturn.hal = 'burada'; yenile(); } e.tutuyor = true; e.neyle = neyle; saturn.hiz.set(0, 0, 0); tutusKur(); titret(e, 0.5, 40); }
function birak(e) { if (!e.tutuyor) return; e.tutuyor = false; e.neyle = ''; tutusKur(); }
function elYeri(e) {
  e.c.updateWorldMatrix(true, false);
  e.o.setFromMatrixPosition(e.c.matrixWorld); e.d.set(0, 0, -1).transformDirection(e.c.matrixWorld);
  const p = e.kaynak?.hand && e.h.joints?.['index-finger-tip'];
  if (p && p.visible) p.getWorldPosition(e.yer); else if (e.g.visible) e.g.getWorldPosition(e.yer); else e.yer.copy(e.o);
}
function saturnUstunde(e) {
  // yanına gelirken de yakalanabilir
  if (saturn.hal !== 'burada' && !(saturn.hal === 'geliyor' && yol.t > 0.4)) return false;
  const r = saturn.scale.x;
  return e.yer.distanceTo(saturn.position) < r * 2.35 + 0.05 || isinUzak(e.o, e.d) < r * 1.7 + 0.02;
}
function isinUzak(o, d) {
  const t = v1.copy(saturn.position).sub(o).dot(d);
  return t < 0 ? Infinity : v2.copy(o).addScaledVector(d, t).distanceTo(saturn.position);
}
function panelIsabet(o, d) {
  if (!panel.visible) return null;
  isinci.set(o, d); panel.updateMatrixWorld();
  return isinci.intersectObject(panel, false)[0] ?? null;
}
/** ışın panele değiyor ve önünde Satürn yok */
function panelOnde(e) {
  const p = panelIsabet(e.o, e.d);
  return p && !(saturn.hal === 'burada' && saturn.position.distanceTo(e.o) < p.distance && isinUzak(e.o, e.d) < saturn.scale.x) ? p : null;
}
function tikla(e) {
  const p = panelOnde(e);
  if (p) {
    const b = panel.dugme(p.uv); if (!b) panelTut(e, 'tetik'); else if (!gezi.konfor.karanlik) { titret(e, 0.4, 25); panel.basildi(); bas_(b.id); } return;
  }
  if (gezi.gezide) {
    // elde: kısa birleştirme seçer, birleşik tutmak gösterilen yöne uçurur
    if (e.kaynak?.hand) { e.ucuyor = gezi.zaman + 0.32; e.ilk = { o: e.o.clone(), d: e.d.clone(), kaynak: e.kaynak }; } else gezi.tikla(e);
    return;
  }
  if (kuzeyKip) {
    if (Math.hypot(e.d.x, e.d.z) > 0.2) { kuzey = Math.atan2(-e.d.x, -e.d.z); kuzeyKip = kuzeyLazim = false; titret(e, 0.6, 60); yenile(); }
    return;
  }
  if (saturnUstunde(e)) { yakala(e, 'tetik'); return; }
  const h = S.bul(bas, e.d); if (h && (!zy.acik || zy.menu === 'tarih')) { titret(e, 0.4, 25); sec(h); }
}

// göğe tutulan ışının ucundaki ad
const etiket = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false }));
etiket.renderOrder = 42; etiket.visible = false; sahne3.add(etiket);
let etiketAd = '', yukariT = 0;
function etiketKoy(h, yon) {
  etiket.visible = !!h; if (!h) return;
  if (etiketAd !== h.ad) {
    etiketAd = h.ad; const y = yazi(h.ad, { renk: '#ffe2a8', kalin: 700 });
    etiket.material.map?.dispose(); etiket.material.map = y.doku; etiket.material.needsUpdate = true; etiket.userData.oran = y.oran;
  }
  const b = UZAK * 0.045;
  S.kaydir(etiket.position, yon ?? S.yonu(h), 2.9).multiplyScalar(UZAK * 0.9).add(bas);
  etiket.scale.set(b * etiket.userData.oran, b, 1); etiket.lookAt(bas);
}

function ellerAdim(dt) {
  let ust = null, tutar = 0, ad = null, adYon = null, zamanHiz = 0, yukari = false;
  for (const e of eller) {
    if (!e.kaynak || !e.c.visible) { e.nokta.visible = false; continue; }
    elYeri(e);
    let boy = 0.35, renk = 0.35; const p = panelIsabet(e.o, e.d);
    e.nokta.visible = false;
    if (p) {
      boy = p.distance; const b = e.panelde ? null : panel.dugme(p.uv); if (b) ust = b.id; else tutar = Math.max(tutar, 1);
      e.nokta.visible = true; e.nokta.position.copy(p.point); e.nokta.scale.setScalar(0.005); renk = 0.8;
    } else if (saturnUstunde(e)) { boy = Math.max(0.05, e.o.distanceTo(saturn.position) - saturn.scale.x); renk = 0.9; }
    else if (gezi.gezide) {
      const h = gezi.hedef(e.o, e.d); boy = 3; renk = e.kaynak.hand ? 0.15 : 0.3;
      if (h) { renk = 0.75; if (h.tur !== 'yer') { ad = h; adYon = e.d; } e.nokta.visible = !e.ucuyor; const u = h.tur === 'yer' ? THREE.MathUtils.clamp(h.u * (gezi.yer === 'yuzey' ? gezi.yuz : gezi.dunya).s, 0.5, 50) : 50; e.nokta.position.copy(e.o).addScaledVector(e.d, u); e.nokta.scale.setScalar(u * 0.0045); }
    } else if (!kuzeyKip) {
      const h = S.bul(bas, e.d);
      if (h) { ad = h; boy = 4; renk = 0.7; e.nokta.visible = true; e.nokta.position.copy(bas).addScaledVector(e.d, UZAK * 0.9); e.nokta.scale.setScalar(UZAK * 0.0035); }
    } else { boy = 4; renk = 0.9; }
    if (e.kaynak.hand && !p && !ad && !kuzeyKip) renk = 0.12;
    e.cizgi.scale.z = boy; e.cizgi.material.opacity = renk; e.cizgi.visible = !e.tutuyor;
    const gp = e.kaynak.gamepad;
    // 5: Y / B. Soldaki üç çizgili menü tuşu Quest 3'te 12 (7-11 parmak algılayıcıları: tuşa basmadan da değişir), 8 tuş bildiren Quest 2'de 7
    const mn = e.kaynak.handedness === 'left' ? (gp?.buttons.length >= 13 ? 12 : gp?.buttons.length === 8 ? 7 : -1) : -1;
    const pt = !!gp && !e.kaynak.hand && !!(gp.buttons[5]?.pressed || gp.buttons[mn]?.pressed);
    if (pt && !e.tuslar[5]) { titret(e, 0.4, 25); panelAc(); } e.tuslar[5] = pt;
    if (e.panelde) { tutar = 2; panelTasi(e, dt); }
    else if (gp && !e.kaynak.hand && !gezi.gezide) {
      const cx = gp.axes[2] ?? 0, cy = gp.axes[3] ?? 0;
      if (e.kaynak.handedness === 'left' && Math.abs(cx) > 0.25 && Math.abs(cx) > Math.abs(cy)) zamanHiz += cx;
      if (cy < -0.7 && !kuzeyKip && (e.kaynak.handedness === 'left' || saturn.hal === 'yok')) yukari = true;
      if (e.kaynak.handedness === 'right' && Math.abs(cy) > 0.25 && saturn.hal === 'burada') {
        saturn.scale.setScalar(boySinir(saturn.scale.x * Math.exp(-cy * dt * 1.3))); if (eller.every((q) => q.tutuyor)) tutusKur();
      }
    }
  }
  yukariT = yukari ? yukariT + dt : 0; if (yukariT > 0.45) { yukariT = -9; cik(); }
  zamanAkiyor = zamanHiz !== 0;
  if (zamanHiz && zy.acik) zy.kaydir(zamanHiz * dt); else if (zamanHiz) { gok.kayma += zamanHiz * dt * 1.6 * SAAT; hedefKayma = gok.kayma || 1; }
  panel.uzerinde(ust); if (panel.visible) panel.tut(tutar); etiketKoy(ad, adYon);
}

/** Panel bırakıldığı yerde durur, kendiliğinden gelmez. Yeri başa göre (sağ, yukarı, ileri) saklanır; açılınca oraya konur. */
const panelYeri = new THREE.Vector3(-0.46, -0.3, 0.95);
function panelEksen() { const f = v1.copy(basYon).setY(0); if (f.lengthSq() < 1e-4) f.set(0, 0, -1); return [f.normalize(), v2.set(-f.z, 0, f.x)]; }
function panelHedef(o) {
  const [f, s] = panelEksen(); o.copy(bas).addScaledVector(f, panelYeri.z).addScaledVector(s, panelYeri.x); o.y += panelYeri.y; return o;
}
function panelYerlestir() { panelHedef(panel.position); panel.lookAt(bas); }
/** Tuş: kapalıysa açar, açıksa kapatır; açık ama arkada kaldıysa önüne getirir. */
function panelAc(ac) {
  if (ac === undefined) {
    // yalnız yatay yöne bakılır: tavana bakarken de tuş paneli kapatır
    const yerinde = panel.visible && panelHedef(v3).distanceTo(panel.position) < 0.4, [f] = panelEksen();
    ac = !(panel.visible && (yerinde || v3.copy(panel.position).sub(bas).setY(0).angleTo(f) < 1));
  } for (const e of eller) panelBirak(e);
  if (ac) { panelYerlestir(); panel.ac(true); yenile(); } else if (!kuzeyKip) panel.ac(false);
}
/** el panelin içinde ya da çok yakınında mı (ışınsız, uzanıp tutmak için) */
function panelYaninda(e) { if (!panel.visible) return false; panel.updateMatrixWorld(); const p = panel.worldToLocal(v1.copy(e.yer)); return Math.abs(p.x) < 0.4 && Math.abs(p.y) < 0.3 && Math.abs(p.z) < 0.1; }
function panelTut(e, neyle) { for (const q of eller) panelBirak(q); e.panelde = neyle; e.kilit = true; e.panelNokta = e.c.worldToLocal(panel.position.clone()); titret(e, 0.4, 30); }
function panelTasi(e, dt) {
  // çubuk ileri-geri: uzaklaştır, yaklaştır
  const cy = e.kaynak.hand ? 0 : e.kaynak.gamepad?.axes[3] ?? 0, n = e.panelNokta; if (Math.abs(cy) > 0.2) n.setLength(THREE.MathUtils.clamp(n.length() * Math.exp(-cy * dt * 1.6), 0.25, 3));
  panel.position.copy(n).applyMatrix4(e.c.matrixWorld);
}
function panelBirak(e) {
  if (!e.panelde) return; e.panelde = '';
  const [f, s] = panelEksen(), d = v3.copy(panel.position).sub(bas); panelYeri.set(d.dot(s), d.y, d.dot(f));
  // arkaya ya da iyice yana bırakıldıysa orada kalır, ama bir sonraki açılışta görünür yere gelir
  if (panelYeri.z < 0.25 || Math.abs(panelYeri.x) > panelYeri.z * 1.2) panelYeri.set(-0.46, -0.3, 0.95);
}

/** Oda taraması yapılmışsa tavanın gerçek yüksekliği. */
function tavanBul(kare) {
  if (tavanBulundu || zaman < tavanAra || !kare?.detectedPlanes) return;
  tavanAra = zaman + 0.5;
  for (const p of kare.detectedPlanes) {
    if (p.semanticLabel !== 'ceiling') continue;
    const o = kare.getPose(p.planeSpace, renderer.xr.getReferenceSpace()); if (!o) continue;
    const y = o.transform.position.y;
    if (y > 1.9 && y < 6) { ortak.uMerkez.value.y = y - 0.01; tavanBulundu = true; yenile(); return; }
  }
}

// ---- döngü
let once = 0, basla = false;
function kareCiz(ms, kare) {
  const dt = Math.min(0.05, (ms - once) / 1000 || 0); once = ms; zaman += dt;
  if (!S) return;
  const xr = renderer.xr.isPresenting;
  if (xr) { netlik.adim(kare, ms, !!gezi?.mesgul); renderer.xr.updateCamera(kamera); }
  kamera.updateMatrixWorld(true);
  bas.setFromMatrixPosition(kamera.matrixWorld); basYon.set(0, 0, -1).transformDirection(kamera.matrixWorld);
  if (xr && !basla && bas.lengthSq() > 0.01 && gezi.gezide) { basla = true; gezi.yenidenOrtala(); panelYerlestir(); }
  if (xr && !basla && bas.lengthSq() > 0.01) {
    // ilk karede: açıklık başın biraz önünde, panel yanda; bakılan yön geçici olarak güney sayılır (akşam gezegenleri orada)
    basla = true; const f = v1.copy(basYon).setY(0).normalize();
    ortak.uMerkez.value.set(bas.x + f.x * 0.7, Math.max(ortak.uMerkez.value.y, bas.y + 0.5), bas.z + f.z * 0.7);
    kuzey = Math.atan2(f.x, f.z); panelYerlestir(); panel.ac(true); hedefYaricap = 1.35;
    if (surecek) { const k = surecek; surecek = null; karsilandi = true; gezi.devamEt(k); }
    if (!karsilandi) { karsilandi = true; gezi.kart = true; gezi.kartSure = 45; anlat('karsilama'); }
    if (saturn.hal === 'burada' || saturn.hal === 'geliyor') { for (const e of eller) birak(e); cagir(); sus(); }
  }
  if (!xr) zamanAkiyor = false;
  if (cikis && zaman > cikis) { cikis = 0; gezi.uzayaCik(); }
  if (xr) { if (!gezi.gezide) tavanBul(kare); ellerAdim(dt); if (panel.visible) panel.lookAt(bas); panel.katmanAdim(renderer, dt, bas, gezi.konfor.oda.visible); ortuAyarla(renderer, gezi.ortulu(bas)); }
  const k = 1 - Math.exp(-2.2 * dt), u = ortak;
  const olay = zy.adim(dt); if (olay) gok.kayma = hedefKayma;
  const fark = hedefKayma - gok.kayma;
  if (Math.abs(fark) > 500) gok.kayma += fark * (1 - Math.exp(-3 * dt)); else gok.kayma = hedefKayma;
  const kayiyor = Math.abs(fark) > 500 || zamanAkiyor || olay;
  if (kayiyor || zaman - sonHesap > 1) { gok.hesapla(); sonHesap = zaman; } zy.ciz();
  // panel tuvali pahalı: zaman kayarken saniyede en çok 4 kez
  if (zaman - sonPanel > (olay ? 0.5 : kayiyor ? 0.25 : 1) || (kaydi && !kayiyor)) { sonPanel = zaman; yenile(); }
  kaydi = kayiyor;
  u.uYaricap.value += (hedefYaricap - u.uYaricap.value) * (1 - Math.exp(-1.1 * dt));
  u.uAcik.value += THREE.MathUtils.clamp(hedefAcik - u.uAcik.value, -dt / 2.2, dt / 2.2);
  u.uOda.value += (hedefOda - u.uOda.value) * k; u.uZaman.value = zaman;
  const cam = xr ? renderer.xr.getCamera().cameras[0] : kamera;
  const h = xr ? (renderer.xr.getBaseLayer()?.framebufferHeight ?? renderer.xr.getBaseLayer()?.textureHeight ?? 1700) : renderer.domElement.height;
  if (cam) u.uNokta.value = (h * cam.projectionMatrix.elements[5]) / 2;
  gezi.adim(dt, kamera.matrixWorld);
  S.guncelle(bas, kuzey, gezi.gezide ? gezi.yildizM : null); saturnAdim(dt);
  renderer.render(sahne3, kamera);
}

// ---- gözlüksüz görünüm: sürükleyerek bak, dokunarak seç
let yaw = 0, pitch = 0.75; const parmak = new Map(); let suruk = 0, cimdik = 0, satTut = false;
function bakUygula() { kamera.rotation.set(pitch, yaw, 0, 'YXZ'); }
const isin = (e) => { const p = new THREE.Vector3((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2, 0.5).unproject(kamera); return p.sub(kamera.position).normalize(); };
const tuval = renderer.domElement;
tuval.addEventListener('pointerdown', (e) => {
  $('#etiket').hidden = $('#google').hidden = true; tuval.setPointerCapture(e.pointerId); parmak.set(e.pointerId, [e.clientX, e.clientY]); if (parmak.size === 1) suruk = 0;
  satTut = saturn.hal === 'burada' && isinUzak(kamera.position, isin(e)) < saturn.scale.x * 1.8;
});
tuval.addEventListener('pointermove', (e) => {
  const o = parmak.get(e.pointerId);
  if (!o) {
    if (gezi?.gezide) { const h = gezi.hedef(kamera.position, isin(e)), t = $('#etiket'); t.hidden = !h || h.tur === 'yer'; if (!t.hidden) { t.textContent = h.ad; t.style.left = e.clientX + 'px'; t.style.top = e.clientY + 'px'; } return; }
    const h = S && !(saturn.hal === 'burada' && isinUzak(kamera.position, isin(e)) < saturn.scale.x * 1.8) && S.bul(kamera.position, isin(e)); const t = $('#etiket');
    t.hidden = !h; if (h) { t.textContent = h.ad; t.style.left = e.clientX + 'px'; t.style.top = e.clientY + 'px'; } return;
  }
  const dx = e.clientX - o[0], dy = e.clientY - o[1]; suruk += Math.abs(dx) + Math.abs(dy);
  parmak.set(e.pointerId, [e.clientX, e.clientY]);
  if (parmak.size === 2) {
    const [a, b] = [...parmak.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (cimdik) yakinlas(d / cimdik); cimdik = d; return;
  }
  if (satTut) {
    saturn.quaternion.premultiply(q1.setFromAxisAngle(YUKARI, dx * 0.008)).premultiply(q1.setFromAxisAngle(v1.set(1, 0, 0).applyQuaternion(kamera.quaternion), dy * 0.008));
    return;
  }
  const o2 = (kamera.fov * Math.PI) / 180 / innerHeight;
  yaw += dx * o2; pitch = THREE.MathUtils.clamp(pitch + dy * o2, -1.5, 1.5); bakUygula();
});
const kalk = (e) => {
  const tek = parmak.size === 1; parmak.delete(e.pointerId); cimdik = 0;
  if (e.type === 'pointerup' && tek && suruk < 8 && !satTut && S && gezi.gezide) gezi.tikla({ o: kamera.position.clone(), d: isin(e) });
  else if (e.type === 'pointerup' && tek && suruk < 8 && !satTut && S) { const h = S.bul(kamera.position, isin(e)); if (h) sec(h); }
};
tuval.addEventListener('pointerleave', () => { $('#etiket').hidden = true; });
tuval.addEventListener('pointerup', kalk); tuval.addEventListener('pointercancel', kalk);
function yakinlas(k) {
  if (gezi?.gezide) { const y = k > 1 ? 'ileri' : 'geri'; gezi.pad.ileri = gezi.pad.geri = 0; gezi.pad[y] = 1; clearTimeout(yakinlas.t); yakinlas.t = setTimeout(() => { gezi.pad[y] = 0; }, 160); }
  else if (saturn.hal === 'burada') saturn.scale.setScalar(THREE.MathUtils.clamp(saturn.scale.x * k, 0.05, 0.4));
  else { kamera.fov = THREE.MathUtils.clamp(kamera.fov / k, 25, 85); kamera.updateProjectionMatrix(); }
}
tuval.addEventListener('wheel', (e) => { e.preventDefault(); yakinlas(Math.exp(-e.deltaY * 0.001)); }, { passive: false });
function boyutla() { if (renderer.xr.isPresenting) return; renderer.setSize(innerWidth, innerHeight, false); kamera.aspect = innerWidth / innerHeight; kamera.updateProjectionMatrix(); }
addEventListener('resize', boyutla);
// uçuş düğmeleri ve klavye (gözlüksüz)
for (const b of document.querySelectorAll('#pad button')) {
  const k = b.dataset.yon, ver = (d) => { if (k === 'solaDon' || k === 'sagaDon') { if (d) { yaw += k === 'solaDon' ? 0.35 : -0.35; bakUygula(); } } else gezi.pad[k] = d; };
  b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); ver(1); }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, () => ver(0));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}
const TUS = { KeyW: 'ileri', ArrowUp: 'ileri', KeyS: 'geri', ArrowDown: 'geri', KeyA: 'sol', ArrowLeft: 'sol', KeyD: 'sag', ArrowRight: 'sag', KeyE: 'yuksel', KeyQ: 'alcal', ShiftLeft: 'hizli' };
for (const [t, d] of [['keydown', 1], ['keyup', 0]]) addEventListener(t, (e) => { const k = TUS[e.code]; if (k && gezi && (!d || gezi.gezide) && e.target.tagName !== 'INPUT') { gezi.pad[k] = d; if (d) e.preventDefault(); } });
addEventListener('blur', () => { if (gezi) gezi.pad = {}; });
/** Yer arama: gözlükte tarayıcının sistem klavyesi, değilse sayfadaki kutu */
function araAc() {
  const k = $('#ara input');
  if (xrKip && !renderer.xr.getSession()?.isSystemKeyboardSupported) { gezi.ar.hal = 'Sistem klavyesi açılamadı; paneldeki tuşlarla yaz.'; return; }
  // gözlükte de form açık kalmalı: gizlenirse odak ve klavye kapanır
  araniyor = true; $('#ara').hidden = false; k.value = xrKip ? gezi.ar.yazi : ''; k.focus();
}
/** Dış sayfa (Google Haritalar gibi). Gözlükte tarayıcı penceresi gezinti sürerken görünmez: yer saklanır, gezintiden çıkılır ve sayfa aynı sekmede
    kendiliğinden açılır (yeni sekme ikinci bir basış isterdi). Geri dönünce tek düğmeyle aynı yerden sürer. Açılmazsa bağlantı ortada durur. */
let gidilecek = null, donus = null; const DONUS = 'sg-don';
function googleAc(u, yazi = 'Rotanı Google Haritalar\'da aç: şu anki trafikle süre') {
  if (!xrKip) { $('#google').hidden = true; window.open(u, '_blank', 'noopener'); return; }
  try { sessionStorage.setItem(DONUS, JSON.stringify({ t: Date.now(), ...gezi.kaldigin() })); } catch { /* gizli sekme: dönüşte baştan başlar */ }
  const a = $('#google'); a.href = u; a.textContent = yazi; gidilecek = u; renderer.xr.getSession()?.end();
  setTimeout(() => { if (gidilecek === u) { gidilecek = null; disari(u); } }, 2500);   // gözlük oturumun bittiğini bildirmezse de sayfa açılsın
}
/** Sayfa açılmadıysa (bağlantıyı telefonda Haritalar uygulaması yakalamış olabilir) buradayız: dönüş düğmesi çıkar, bağlantı altında durur */
let disZaman = 0, disBekle = false; function disari(u) { disBekle = true; location.assign(u); clearTimeout(disZaman); disZaman = setTimeout(() => { if (xrKip) return; donusBak(); $('#google').hidden = false; }, 3500); }
addEventListener('pagehide', () => clearTimeout(disZaman));
$('#google').addEventListener('click', () => { clearTimeout(disZaman); donusBak(); $('#google').hidden = true; });
/** Dış sayfadan dönüldüyse gözlük düğmesi "Kaldığın yere dön" olur ve ortada durur */
function donusBak() {
  let k = null; try { k = JSON.parse(sessionStorage.getItem(DONUS) ?? 'null'); } catch { /* bozuksa yok say */ } if (k && !(Date.now() - k.t < 6 * 3600e3)) k = null;
  donus = k; document.body.classList.toggle('donus', !!k); $('#gir').textContent = k ? 'Kaldığın yere dön' : 'Gözlükle gir'; if (k) $('#google').hidden = true;
}
const donusSil = () => { clearTimeout(disZaman); donusBak(); try { sessionStorage.removeItem(DONUS); } catch { /* gizli sekme */ } const k = donus; donus = null; donusBak(); return k; };
addEventListener('pageshow', (e) => { disBekle = false; if (e.persisted) donusBak(); });
$('#ara').addEventListener('submit', (e) => { e.preventDefault(); const k = $('#ara input'); if (k.value) gezi.ara(k.value); k.value = ''; k.blur(); });
$('#ara input').addEventListener('input', (e) => { if (gezi.menu !== 'arama') { if (!e.target.value) return; gezi.ar = null; gezi.aramaBasla(); } gezi.aramaYaz(e.target.value); });
$('#ara input').addEventListener('blur', () => { const k = $('#ara input'); araniyor = false; if (xrKip) $('#ara').hidden = true; if (xrKip && k.value) { gezi.ara(k.value); k.value = ''; } });

// ---- gözlük oturumu
async function xrBul() {
  if (new URLSearchParams(location.search).has('dene')) await window.__benzetici?.();
  if (!navigator.xr) return;
  for (const k of ['immersive-ar', 'immersive-vr']) if (await navigator.xr.isSessionSupported(k).catch(() => false)) {
    const b = $('#gir'); b.hidden = false; b.onclick = () => gir(k); donusBak(); return;
  }
}
let gezi = null, zy = null, kuzeyLazim = false, surecek = null; const netlik = new Netlik(renderer.xr);
async function gir(kip) {
  const b = $('#gir'); b.disabled = true; if (disBekle) { disBekle = false; window.stop(); }   // yavaş açılan dış sayfa, gözlüğe dönüldükten sonra oturumu kapatmasın
  try {
    const s = await navigator.xr.requestSession(kip, { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'plane-detection', 'layers'] });
    renderer.xr.setReferenceSpaceType('local-floor'); netlik.hazirla();
    zy.kapat(); gezi.bitir(); cikis = 0; xrKip = kip; oda.visible = kip === 'immersive-vr'; basla = karsilandi = false; tavanBulundu = false; bakisAyarla(0);
    ortak.uAcik.value = ortak.uOda.value = ortak.uYaricap.value = hedefYaricap = 0; ortak.uMerkez.value.set(0, 2.6, 0);
    secili = null; S.takimMalz.uniforms.uSecili.value = -1; saturn.hal = 'yok'; saturn.visible = false; etiket.visible = false;
    s.addEventListener('end', () => {
      zy.kapat();
      xrKip = null; oda.visible = true; panel.visible = etiket.visible = false; kuzeyKip = false; kuzey = 0; sus();
      for (const e of eller) { e.tutuyor = false; e.nokta.visible = false; }
      gezi.bitir(); oda.visible = true; cikis = 0; kuzeyLazim = false;
      saturn.hal = 'yok'; saturn.visible = false; kamera.position.set(0, 1.6, 0.6); kamera.scale.set(1, 1, 1); kamera.fov = 70;
      ortak.uMerkez.value.set(0, 2.6, -0.5); hedefYaricap = 1.5; bakisAyarla(0); bakUygula(); setTimeout(boyutla, 0); $('#ust').hidden = false; yenile();
      if (gidilecek) { const u = gidilecek; gidilecek = null; $('#google').hidden = false; setTimeout(() => disari(u), 60); }
    });
    $('#panel').hidden = $('#google').hidden = true; surecek = donusSil();
    await renderer.xr.setSession(s);
    katmanSifirla(); xrAyar('salon'); panel.oturum();
    // görünüm yeniden ortalanınca (Meta düğmesine uzun basış) eski yerler ve kuzey geçersizdir: yeniden kur, kuzeyi iste
    renderer.xr.getReferenceSpace()?.addEventListener('reset', () => { zy.kapat(); if (gezi.gezide) { basla = false; kuzeyLazim = true; tavanBulundu = false; return; } basla = false; tavanBulundu = false; ortak.uYaricap.value = 0; kuzeyKip = true; yenile(); });
    yenile();
  } catch (e) {
    console.error(e); xrKip = null; oda.visible = true; $('#hata').textContent = 'Gözlük görünümü açılamadı: ' + e.message; $('#hata').hidden = false;
    setTimeout(() => ($('#hata').hidden = true), 6000);
  } finally { b.disabled = false; }
}
function konumAl() {
  const b = $('#konum');
  if (!navigator.geolocation) { b.textContent = 'Konum yok: Ankara'; return; }
  b.textContent = 'Konum aranıyor…';
  navigator.geolocation.getCurrentPosition((p) => {
    const y = { enlem: p.coords.latitude, boylam: p.coords.longitude, ad: 'Bulunduğun yer' }; if (zy?.asil) zy.asil.yer = y; else gok.yer = y; sonHesap = -9; b.textContent = 'Konum: bulunduğun yer';
  }, () => { b.textContent = 'Konum alınamadı: Ankara'; }, { timeout: 12000, maximumAge: 3600e3 });
}

// ---- zaman yolculuğunun salona dokunduğu yerler (zaman.js)
let zOnce = null, zIz = null; const zSakla = () => { zOnce ??= { kuzey, bakis, yaw, pitch, fov: kamera.fov }; };
const zamanIsleri = {
  kayma: () => hedefKayma,
  /** Uzak bir güne atlarken gök çılgınca dönmez: üç günden uzağa bir karede gidilir */
  git(k) { hedefKayma = k; if (Math.abs(k - gok.kayma) > 20 * SAAT) { gok.kayma = k; sonHesap = -9; } },
  /** verilen yön (azimut, yükseklik) karşıya gelir: gözlükte gök döner, ekranda kamera */
  bak(az, alt) {
    zSakla(); zIz = [az, alt]; az *= Math.PI / 180; if (xrKip) { const f = v1.copy(basYon).setY(0).normalize(); kuzey = Math.atan2(f.x, f.z) - Math.PI + az; return; }
    kamera.fov = innerWidth < innerHeight ? 58 : 42; kamera.updateProjectionMatrix(); yaw = -az; pitch = THREE.MathUtils.clamp((alt - kamera.fov * (innerWidth < innerHeight ? 0.2 : 0.06)) * Math.PI / 180, -0.3, 1.45); bakUygula();
  },
  /** ekranda kamera Güneş'i ya da Ay'ı izler (parmakla çevrilen yön korunur); gözlükte ufuk yerinde durur, cisim kendi yolunda ilerler */
  izle(az, alt) { if (!xrKip && zIz && !parmak.size) { yaw -= THREE.MathUtils.euclideanModulo(az - zIz[0] + 180, 360) * Math.PI / 180 - Math.PI; pitch = THREE.MathUtils.clamp(pitch + (alt - zIz[1]) * Math.PI / 180, -1.5, 1.5); bakUygula(); } zIz = [az, alt]; },
  cevir(v) { if (xrKip) return; zSakla(); yaw = Math.atan2(-v.x, -v.z); pitch = THREE.MathUtils.clamp(Math.asin(v.y) - (innerWidth < innerHeight ? 0.25 : 0), -0.3, 1.45); bakUygula(); },
  oda() { zSakla(); if (saturn.hal !== 'yok') gonder(); bakisAyarla(2); },
  acGok() { zSakla(); if (!bakis) bakisAyarla(1); },
  geriBak() { if (!zOnce) return; const o = zOnce; zOnce = null; kuzey = o.kuzey; bakisAyarla(o.bakis); if (!xrKip) { yaw = o.yaw; pitch = o.pitch; kamera.fov = o.fov; kamera.updateProjectionMatrix(); bakUygula(); } },
  metin: (h) => (h.tur === 'gezegen' ? `${hikaye(h.id) ?? ''} O anki uzaklığı: ${uzaklik(gok.cisim.get(h.gid).uzaklik)}.` : gokYaziMetni(h)),
};

async function kur() {
  try {
    await gok.yukle(); gok.hesapla();
    S = new Sahne(gok); sahne3.add(S.kok, S.oda);
    setTimeout(() => S.samanyolu8(renderer), 9000); gezi = new Gezi({ sahne: S, sahne3, kamera, renderer, gok, eller, bas, basYon, anlat, sus, yenile, titret, sesAcik, yazi: gokYaziMetni, uzaklik, araAc, googleAc, kipDegisti, bak: (p) => { if (!xrKip) { yaw = 0; pitch = p; bakUygula(); kamera.updateMatrixWorld(true); basYon.set(0, 0, -1).applyQuaternion(kamera.quaternion); } }, sesDegis: () => sesAyarla(!sesAcik()), saturnVar: () => saturn.hal === 'burada',
      get S() { return S; }, get xr() { return renderer.xr.isPresenting; }, get ar() { return xrKip === 'immersive-ar'; } });
    zy = new Zaman({ gok, S, yenile, anlat, sus, ...zamanIsleri });
    ortak.uMerkez.value.set(0, 2.6, -0.5); hedefYaricap = 1.5;
    kuzey = 0; yaw = 0; bakUygula(); boyutla();
    $('#hata').hidden = true; $('#konum').onclick = konumAl; renderer.xr.enabled = true;
    yenile(); renderer.setAnimationLoop(kareCiz); await xrBul();
  } catch (e) { console.error(e); $('#hata').textContent = 'Açılamadı: ' + e.message; }
}
if (new URLSearchParams(location.search).has('dene')) window.__sg = { get gezi() { return gezi; }, get zy() { return zy; }, netlik, yol, gok, saturn, panel, ortak, kamera, eller, renderer, bas_, sec, get S() { return S; }, get bas() { return bas; }, bak(y, p) { yaw = y; pitch = p; bakUygula(); }, get kuzey() { return kuzey; }, set kuzey(k) { kuzey = k; } };
kur();
// yerel denemede eski dosya gelmesin diye yalnız yayında
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
