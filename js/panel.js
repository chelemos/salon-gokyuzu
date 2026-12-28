// Gözlükteki panel: başlık, yazı ve düğmeler tuvale çizilir. Aynı durum gözlüksüz görünümde HTML olarak gösterilir.
import * as THREE from 'three';
const G = 1200, Y = 860, EN = 0.72;
const YT = 'system-ui, "Segoe UI", Roboto, sans-serif';

export class Panel extends THREE.Mesh {
  constructor() {
    const c = document.createElement('canvas'); c.width = G; c.height = Y;
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    super(new THREE.PlaneGeometry(EN, (EN * Y) / G), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
    this.x = c.getContext('2d'); this.t = t; this.kutular = []; this.ustunde = null; this.durum = null; this.tutamak = 0;   // 0 boşta, 1 üstünde, 2 tutuluyor
    this.renderOrder = 15;   // gökten sonra, Satürn'den önce: halkası panelin önündeyken doğru örtsün
    this.visible = false;
  }
  /** Tuval yüklemesi pahalı: yalnız görünürken ve değişince çizilir. */
  goster(d) { this.durum = d; if (!this.visible) return; const k = JSON.stringify(d); if (k !== this.son) { this.son = k; this.ciz(); } }
  ac(a) { this.visible = a; this.son = ''; if (a && this.durum) this.goster(this.durum); }
  tut(n) { if (n !== this.tutamak) { this.tutamak = n; this.ciz(); } }
  ciz() {
    const { x, durum: d } = this; if (!d) return;
    x.clearRect(0, 0, G, Y);
    x.fillStyle = 'rgba(10,16,34,.93)'; x.beginPath(); x.roundRect(4, 4, G - 8, Y - 8, 48); x.fill();
    x.strokeStyle = 'rgba(140,175,255,.35)'; x.lineWidth = 3; x.stroke();
    // tutamak: buradan (ya da düğme olmayan her yerden) tutup taşınır
    x.fillStyle = ['rgba(159,182,232,.5)', '#9fc0ff', '#ffce7a'][this.tutamak]; x.beginPath(); x.roundRect(G / 2 - 130, 20, 260, 16, 8); x.fill();
    x.textBaseline = 'alphabetic'; x.textAlign = 'left';
    x.fillStyle = '#ffe2a8'; x.font = `700 62px ${YT}`; x.fillText(d.baslik, 56, 96);
    // alt satır (hak satırları uzun olabilir) kesilmez: önce küçülür, sonra bölünür
    let ab = 34, as; do { ab -= 2; x.font = `500 ${ab}px ${YT}`; as = this.sar(d.alt ?? '', G - 112); } while (as.length > (ab > 26 ? 1 : 2) && ab > 18);
    x.fillStyle = '#9fb6e8'; as.forEach((s, i) => x.fillText(s, 56, 146 + i * ab * 1.25)); const ek = Math.max(0, as.length - 1) * ab * 1.25;
    x.fillStyle = '#eef3ff';
    const sutun = 4, gen = (G - 56 * 2 - 18 * (sutun - 1)) / sutun, satir = Math.ceil(d.dugmeler.length / sutun), yuk = satir > 3 ? 80 : 92;
    const ust = Y - 48 - satir * yuk - (satir - 1) * 18;
    // kaynak ve hak satırı: düğmelerin hemen üstünde, küçük
    let ka = 0; if (d.kaynak) { x.font = `400 19px ${YT}`; x.fillStyle = '#8c9fc9'; const s = this.sar(d.kaynak, G - 112); ka = s.length * 24 + 14; s.forEach((q, i) => x.fillText(q, 56, ust - ka + 14 + i * 24)); x.fillStyle = '#eef3ff'; }
    // fotoğraf varsa sağda durur, yazı solunda akar
    let en = G - 112; const r = d.foto && this.resimAl(d.foto); if (r) { const by = ust - 186 - ek - ka, o = r.width / r.height, bw = Math.min(430, by * o), w = bw, h = bw / o; x.save(); x.beginPath(); x.roundRect(G - 56 - w, 172 + ek, w, h, 20); x.clip(); x.drawImage(r, G - 56 - w, 172 + ek, w, h); x.restore(); en -= w + 34; }
    // yazı sığana kadar küçülür
    let boy = 38, sat;
    do { boy -= 2; x.font = `400 ${boy}px ${YT}`; sat = this.sar(d.metin, en); }
    while (sat.length * boy * 1.36 > ust - 190 - ek - ka && boy > 20);
    sat.forEach((s, i) => x.fillText(s, 56, 200 + ek + i * boy * 1.36));
    this.kutular = d.dugmeler.map((b, i) => {
      const k = { b, x: 56 + (i % sutun) * (gen + 18), y: ust + Math.floor(i / sutun) * (yuk + 18), g: gen, h: yuk };
      const u = this.ustunde === b.id;
      x.fillStyle = u ? '#5b86f0' : b.secili ? '#8a5a1e' : '#22315c';
      x.beginPath(); x.roundRect(k.x, k.y, k.g, k.h, 24); x.fill(); if (b.renk) { x.strokeStyle = b.renk; x.lineWidth = 3; x.stroke(); }
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      let f = 33; do { x.font = `600 ${f--}px ${YT}`; } while (x.measureText(b.ad).width > gen - 20);
      x.fillText(b.ad, k.x + gen / 2, k.y + yuk / 2 + 2);
      return k;
    });
    this.t.needsUpdate = true;
  }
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
  uzerinde(id) { if (id !== this.ustunde) { this.ustunde = id; this.ciz(); } }
}
