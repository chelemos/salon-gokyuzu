// Gözlükteki panel: başlık, yazı ve düğmeler tuvale çizilir. Aynı durum gözlüksüz görünümde HTML olarak gösterilir.
import * as THREE from 'three';
import { keskin } from './netlik.js';
import { Levha, levhaOnay, levhaOnayli, tuvaldenYaz } from './katman.js';
const G = 1200, Y = 860, EN = 0.72;
const YT = 'system-ui, "Segoe UI", Roboto, sans-serif';
/** gözlükteki Türkçe klavye; her satır eşit genişlikte tuşlara bölünür. Uzun adlar: [kimlik, yazı, pay] */
const KLAVYE = ['1234567890', 'qwertyuıopğü', 'asdfghjklşi', 'zxcvbnmöç.,', [['kapat', 'Kapat', 1.6], ['sistem', 'Sesle yaz', 1.9], ['bosluk', 'Boşluk', 3.4], ['sil', '⌫ Sil', 1.6], ['ara', 'Ara', 1.9]]];

export class Panel extends THREE.Mesh {
  constructor() {
    const c = document.createElement('canvas'); c.width = G; c.height = Y;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    super(new THREE.PlaneGeometry(EN, (EN * Y) / G), keskin(new THREE.MeshBasicMaterial({ map: t, transparent: true })));
    this.x = c.getContext('2d'); this.t = t; this.kutular = []; this.ustunde = null; this.durum = null; this.tutamak = 0;   // 0 boşta, 1 üstünde, 2 tutuluyor
    this.renderOrder = 15;   // gökten sonra, Satürn'den önce: halkası panelin önündeyken doğru örtsün
    this.visible = false;
    // tuş ve liste vurgusu ayrı bir yaprak: ışın gezinirken koca tuval her tuşta yeniden yüklenmesin
    const v = document.createElement('canvas'); v.width = 128; v.height = 64; const vx = v.getContext('2d'); vx.fillStyle = '#fff'; vx.beginPath(); vx.roundRect(1, 1, 126, 62, 14); vx.fill(); this.vurgu = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(v), color: '#7fa8ff', transparent: true, opacity: 0.38, depthWrite: false })); this.vurgu.renderOrder = 15.1; this.vurgu.visible = false; this.add(this.vurgu);
    // yazı ayrı katmandan gelirken (katman.js) göz resminde panelin yeri oyulur; ince çerçeve burada çizilir, iki resmin birleştiği yeri örter
    const s = new THREE.Shape(), w = G / 2 - 3, h = Y / 2 - 3, r = 49; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.absarc(w - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2); s.lineTo(-w + r, h); s.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -h + r); s.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
    this.delik = new THREE.Mesh(new THREE.ShapeGeometry(s, 10), new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, uniforms: { uB: { value: new THREE.Vector3(w, h, r) } }, vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'uniform vec3 uB; varying vec2 vP; void main(){ vec2 q=abs(vP)-uB.xy+uB.z; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uB.z, w=fwidth(d), k=smoothstep(-8.-w,-8.,d); vec3 c=mix(vec3(.039,.063,.133),vec3(.218,.281,.436),smoothstep(-3.-w,-3.,d)); gl_FragColor=vec4(c*k,k); }' }));
    this.delik.scale.setScalar(EN / G); this.delik.renderOrder = 15; this.delik.visible = false; this.delik.raycast = () => {}; this.add(this.delik); this.surum = 0; this.levha = null; this.acis = []; this.bekleyis = 0; this.vaz = false;
  }
  yeni() { this.surum++; this.t.needsUpdate = true; }
  /** Gözlükte her karede: olabiliyorsa yazı ayrı katmandan gelir, daha keskin okunur. Bu yol her gözlükte sınanamadı: ilk kez açıldığında 25 saniye
      hiçbir düğmeye basılmazsa (panel görünmüyor olabilir) eski yola dönülür; art arda dört kez aç-kapa yapılırsa da öyle. */
  katmanAdim(r, dt, bas, oda) {   // oda: gerçek oda görünüyor (halkanın dışındasın), panel onun önünü kapatmasın. uzak: yazı ekrandan sık, kademesiz katman kıpırdar
    const u = this.getWorldPosition(this._v ??= new THREE.Vector3()).distanceTo(bas); this.uzak = u > (this.uzak ? 1.7 : 1.9);
    const k = (this.levha ??= new Levha(r, 2, 'text-optimized')); k.adim(this.visible && !this.vaz && !oda && !this.uzak, this, EN, (EN * Y) / G, G, Y, this.surum, (s) => tuvaldenYaz(r, s, this.x.canvas));
    const g = k.gorunur; if (g !== this.delik.visible) { this.delik.visible = g; this.material.visible = !g; }
    if (g && !levhaOnayli() && (this.bekleyis += dt) > 25) this.vaz = true;
  }
  /** oturum başı */
  oturum() { this.vaz = false; this.bekleyis = 0; this.acis = []; }
  /** panelin bir düğmesine basıldı: demek ki görünüyor */
  basildi() { this.acis = []; if (this.delik.visible) levhaOnay('1'); }
  /** Tuval yüklemesi pahalı: yalnız görünürken ve değişince çizilir. */
  goster(d) { this.durum = d; if (!this.visible) return; const k = JSON.stringify(d); if (k !== this.son) { this.son = k; this.ciz(); } }
  ac(a) { if (a && !this.visible && this.levha?.l) { const t = performance.now(); this.acis = [...this.acis.filter((q) => t - q < 12000), t]; if (this.acis.length > 3) { this.vaz = true; levhaOnay('0'); } } this.visible = a; this.son = ''; if (a && this.durum) this.goster(this.durum); }
  tut(n) { if (n !== this.tutamak) { this.tutamak = n; this.ciz(); } }
  ciz() {
    const { x, durum: d } = this; if (!d) return;
    x.clearRect(0, 0, G, Y);
    x.fillStyle = 'rgb(10,16,34)'; x.beginPath(); x.roundRect(4, 4, G - 8, Y - 8, 48); x.fill();
    x.strokeStyle = 'rgba(140,175,255,.35)'; x.lineWidth = 3; x.stroke();
    // tutamak: buradan (ya da düğme olmayan her yerden) tutup taşınır
    x.fillStyle = ['rgba(159,182,232,.5)', '#9fc0ff', '#ffce7a'][this.tutamak]; x.beginPath(); x.roundRect(G / 2 - 130, 20, 260, 16, 8); x.fill();
    x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    if (d.klavye) { this.klavyeCiz(d); return; }
    x.fillStyle = '#ffe2a8'; let bb = 64; do { bb -= 2; x.font = `700 ${bb}px ${YT}`; } while (x.measureText(d.baslik).width > G - 112 && bb > 36); x.fillText(d.baslik, 56, 96);
    // alt satır (hak satırları uzun olabilir) kesilmez: önce küçülür, sonra bölünür
    let ab = 34, as; do { ab -= 2; x.font = `500 ${ab}px ${YT}`; as = this.sar(d.alt ?? '', G - 112); } while (as.length > (ab > 26 ? 1 : 2) && ab > 18);
    x.fillStyle = '#9fb6e8'; as.forEach((s, i) => x.fillText(s, 56, 146 + i * ab * 1.25)); const ek = Math.max(0, as.length - 1) * ab * 1.25;
    x.fillStyle = '#eef3ff';
    const sutun = d.dugmeler.length > 20 ? 5 : 4, gen = (G - 56 * 2 - 18 * (sutun - 1)) / sutun, satir = Math.ceil(d.dugmeler.length / sutun), yuk = satir > 3 ? 80 : 92;
    const ust = Y - 48 - satir * yuk - (satir - 1) * 18;
    // kaynak ve hak satırı: düğmelerin hemen üstünde, küçük
    let ka = 0; if (d.kaynak) { x.font = `400 19px ${YT}`; x.fillStyle = '#8c9fc9'; const s = this.sar(d.kaynak, G - 112); ka = s.length * 24 + 14; s.forEach((q, i) => x.fillText(q, 56, ust - ka + 14 + i * 24)); x.fillStyle = '#eef3ff'; }
    // fotoğraf varsa sağda durur, yazı solunda akar
    let en = G - 112; const r = d.foto && this.resimAl(d.foto); if (r) { const by = ust - 186 - ek - ka, o = r.width / r.height, bw = Math.min(430, by * o), w = bw, h = bw / o; x.save(); x.beginPath(); x.roundRect(G - 56 - w, 172 + ek, w, h, 20); x.clip(); x.drawImage(r, G - 56 - w, 172 + ek, w, h); x.restore(); en -= w + 34; }
    // yazı sığana kadar küçülür
    const L = d.liste ?? [], sut = d.tekSutun ? 1 : 2, ls = Math.ceil(L.length / sut), listeYuk = L.length ? ls * 70 + 10 : 0;
    let boy = L.length ? 32 : 38, sat;
    do { boy -= 2; x.font = `400 ${boy}px ${YT}`; sat = this.sar(d.metin, en); }
    while (sat.length * boy * 1.36 > ust - 190 - ek - ka - listeYuk && boy > 20);
    sat.forEach((s, i) => x.fillText(s, 56, 200 + ek + i * boy * 1.36));
    const satirlar = this.listeCiz(L, sut, ust - ka - listeYuk);
    this.kutular = d.dugmeler.map((b, i) => {
      const k = { b, x: 56 + (i % sutun) * (gen + 18), y: ust + Math.floor(i / sutun) * (yuk + 18), g: gen, h: yuk };
      const u = this.ustunde === b.id;
      x.fillStyle = u ? '#5b86f0' : b.secili ? '#8a5a1e' : '#22315c';
      x.beginPath(); x.roundRect(k.x, k.y, k.g, k.h, 24); x.fill(); if (b.renk) { x.strokeStyle = b.renk; x.lineWidth = 3; x.stroke(); }
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let f = 33; do { x.font = `600 ${f--}px ${YT}`; } while (x.measureText(b.ad).width > gen - 20);
      x.fillText(b.ad, k.x + gen / 2, k.y + yuk / 2 + 2);
      return k;
    }).concat(satirlar);
    this.vurguKoy(); this.yeni();
  }
  /** Liste satırları: ad, altında ayrıntı, sağda uzaklık; harf varsa haritadaki işaretiyle aynı yuvarlak */
  listeCiz(l, sut, y0) {
    const x = this.x, gen = (G - 112 - (sut - 1) * 14) / sut; x.textBaseline = 'alphabetic';
    const s = l.map((b, i) => {
      const k = { b, x: 56 + (i % sut) * (gen + 14), y: y0 + Math.floor(i / sut) * 70, g: gen, h: 64, sade: true }; x.fillStyle = b.secili ? '#5a3f1c' : '#1a2648'; x.beginPath(); x.roundRect(k.x, k.y, k.g, k.h, 16); x.fill();
      let sol = k.x + 18; if (b.harf) { x.fillStyle = b.renk ?? '#2f7bff'; x.beginPath(); x.arc(k.x + 36, k.y + 32, 22, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `800 25px ${YT}`; x.textAlign = 'center'; x.fillText(b.harf, k.x + 36, k.y + 41, 38); sol = k.x + 70; }
      let sag = k.x + k.g - 16; if (b.sag) { x.textAlign = 'right'; x.font = `600 23px ${YT}`; x.fillStyle = '#9fc0ff'; x.fillText(b.sag, sag, k.y + 40); sag -= x.measureText(b.sag).width + 14; }
      x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = `600 27px ${YT}`; x.fillText(this.kirp(b.ad, sag - sol), sol, k.y + (b.alt ? 29 : 41)); if (b.alt) { x.fillStyle = '#9fb6e8'; x.font = `400 20px ${YT}`; x.fillText(this.kirp(b.alt, sag - sol), sol, k.y + 54); } return k;
    }); return s;
  }
  kirp(m, en) { const x = this.x; if (x.measureText(m).width <= en) return m; let a = 0, b = m.length; while (b - a > 1) { const o = (a + b) >> 1; if (x.measureText(m.slice(0, o) + '…').width <= en) a = o; else b = o; } return m.slice(0, a).trimEnd() + '…'; }
  klavyeCiz(d) {
    const x = this.x, yz = d.klavye.yazi; x.fillStyle = '#060b1a'; x.beginPath(); x.roundRect(56, 52, G - 112, 76, 20); x.fill(); x.strokeStyle = '#4a67b5'; x.lineWidth = 3; x.stroke();
    x.textBaseline = 'middle'; x.font = `500 38px ${YT}`; let g = yz; while (g && x.measureText(g).width > G - 190) g = g.slice(1); x.fillStyle = yz ? '#fff' : '#7f92c0'; x.fillText(yz ? g : d.klavye.bos, 80, 92); if (yz) { x.fillStyle = '#ffce7a'; x.fillRect(84 + x.measureText(g).width, 68, 4, 48); }
    x.textBaseline = 'alphabetic'; x.fillStyle = '#9fb6e8'; x.font = `400 24px ${YT}`; x.fillText(this.kirp(d.metin, G - 112), 56, 164);
    this.kutular = this.listeCiz((d.liste ?? []).slice(0, 8), 2, 174);
    let y = Y - 400; for (const s of KLAVYE) {
      const l = typeof s === 'string' ? [...s].map((h) => [h, h, 1]) : s, top = l.reduce((t, q) => t + q[2], 0), bir = (G - 112 - (l.length - 1) * 8) / top; let px = 56; x.textBaseline = 'middle'; x.textAlign = 'center';
      for (const [id, ad, pay] of l) { const k = { b: { id: 'tus:' + id, ad }, x: px, y, g: bir * pay, h: 68, sade: true }; x.fillStyle = id === 'ara' ? '#8a5a1e' : id.length > 1 ? '#2b3f78' : '#22315c'; x.beginPath(); x.roundRect(k.x, k.y, k.g, k.h, 14); x.fill(); x.fillStyle = '#fff'; x.font = `600 ${id.length > 1 ? 30 : 38}px ${YT}`; x.fillText(ad, k.x + k.g / 2, k.y + 36); this.kutular.push(k); px += k.g + 8; }
      y += 76;
    }
    x.textAlign = 'left'; this.vurguKoy(); this.yeni();
  }
  vurguKoy() { const k = this.ustunde && this.kutular.find((q) => q.sade && q.b.id === this.ustunde), v = this.vurgu; v.visible = !!k; if (k) { v.position.set(((k.x + k.g / 2) / G - 0.5) * EN, (0.5 - (k.y + k.h / 2) / Y) * ((EN * Y) / G), 0.0015); v.scale.set((k.g / G) * EN, (k.h / G) * EN, 1); } }
  sar(m, en) {
    if (m.includes('\n')) return m.split('\n').flatMap((q) => this.sar(q, en));
    const c = []; let s = '';
    for (const k of m.split(' ')) { if (this.x.measureText(s + ' ' + k).width > en && s) { c.push(s); s = k; } else s = s ? s + ' ' + k : k; }
    if (s) c.push(s); return c;
  }
  /** Vikipedi fotoğrafı: gelince panel yeniden çizilir, yalnız sonuncusu bellekte durur */
  resimAl(url) {
    if (this.resim?.url === url) return this.resim.g; this.resim?.g?.close?.(); const k = (this.resim = { url, g: null });
    fetch(url, { signal: AbortSignal.timeout(12000) }).then((c) => (c.ok ? c.blob() : Promise.reject(c.status))).then((b) => createImageBitmap(b)).then((g) => { if (this.resim !== k) { g.close(); return; } k.g = g; if (this.visible && this.durum?.foto === url) this.ciz(); }).catch(() => {});
    return null;
  }
  /** raycast sonucundan düğme */
  dugme(uv) {
    const px = uv.x * G, py = (1 - uv.y) * Y;
    return this.kutular.find((k) => px >= k.x && px <= k.x + k.g && py >= k.y && py <= k.y + k.h)?.b ?? null;
  }
  uzerinde(id) { if (id === this.ustunde) return; const eski = this.ustunde, buyuk = (i) => i && this.kutular.some((k) => !k.sade && k.b.id === i); this.ustunde = id; if (buyuk(eski) || buyuk(id)) this.ciz(); else this.vurguKoy(); }
}
