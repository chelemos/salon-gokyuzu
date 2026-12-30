// 360 derece fotoğrafı (XREquirectLayer), paneli ve teleskop görüntüsünü (XRQuadLayer) gözlüğün birleştiricisine ayrı katman olarak verir. Olağan yolda görüntü önce göz resmine
// çizilir, sonra mercek düzeltmesiyle bir daha örneklenir ve bulanıklaşır; katman ekrana doğrudan, tek örneklemeyle gelir.
// Parçalar (foto.js) her zamanki gibi iner ve görünür; hepsi tamamlanınca tek karede katmana kopyalanır. Olmazsa hiçbir şey değişmez.
import * as THREE from 'three';
const KOPYA_VS = '#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.); }';
// uK: parçanın yeri ve boyu; uS: küçülterek kopyalarken dört komşu örneğin aralığı (aynı boyda 0: piksel piksel kopya)
// uB: dokunun kullanılan bölümü (çarpan, kayma); uL: okunacak küçültme basamağı
const KOPYA_FS = '#version 300 es\nprecision highp float; precision highp sampler2D; uniform sampler2D uD; uniform vec4 uK,uB; uniform float uS,uL; out vec4 o; vec3 q(vec2 p){ vec2 h=.5/vec2(textureSize(uD,0)); return textureLod(uD,clamp(p/uK.zw*uB.xy+uB.zw,h,1.-h),uL).rgb; } void main(){ vec2 p=gl_FragCoord.xy-uK.xy; o=vec4((q(p+vec2(uS,uS))+q(p+vec2(-uS,uS))+q(p+vec2(uS,-uS))+q(p-uS))*.25,1.); }';
const ENCOK = 8192;
let kapali = false; try { kapali = localStorage.getItem('sg-katman') === '0'; } catch { /* gizli sekme */ }
let hatali = false;   // bir kez hata verdiyse o oturumda bir daha denenmez
const liste = [];     // açık katmanlar; sira: alttan üste (0 fotoğraf, 1 teleskop görüntüsü, 2 panel)
export const katmanVar = (renderer) => { const s = renderer.xr.getSession(); return !!s && !hatali && typeof XRWebGLBinding !== 'undefined' && 'createEquirectLayer' in XRWebGLBinding.prototype && !!s.renderState.layers?.length; };   // 'layers' izni yoksa updateRenderState hata verir, eski yola dönülür
export const katmanAcik = () => !kapali;
export function katmanAyarla(a) { kapali = !a; if (a) levhaOnay(''); try { localStorage.setItem('sg-katman', a ? '1' : '0'); } catch { /* gizli sekme */ } }
/** three'nin kendi katmanı hep en üstte kalır: panel, eller, oklar ve karartma onun içinde */
function uygula(renderer) { const s = renderer.xr.getSession(), t = renderer.xr.getBaseLayer?.(); if (s && t) s.updateRenderState({ layers: [...liste.filter((k) => k.oturum === s).sort((a, b) => a.sira - b.sira).map((k) => k.l), t], ...(ortuVar() ? { passthroughFullyObscured: ortulu } : {}) }); }
// Uzay, Dünya ve fotoğraf odayı bütünüyle örter. Bunu söyleyince gözlük kamera görüntüsünü o sırada kapatabilir; kamera açıkken ekran kartı kısık çalışıyor, artan güç netliğe gider (netlik.js).
let ortulu = false; const ortuVar = () => typeof XRRenderState !== 'undefined' && 'passthroughFullyObscured' in XRRenderState.prototype;
export function ortuAyarla(r, a) { a = a && !kapali; if (a === ortulu || !ortuVar() || (a && !katmanVar(r))) return;   // kapatma isteği katman hata verdikten sonra da gider: oda siyah kalmasın
  ortulu = a; try { uygula(r); } catch { ortulu = false; } }
/** Oturum başında: önceki oturumdan kalan katman yenisine gönderilemez, hata bayrakları da o oturumla biter */
export function katmanSifirla() { ortulu = hatali = levhaHatali = false; for (const k of [...liste]) k.birak(); }
let prog = null, progGl = null;
function program(gl) {
  if (prog && progGl === gl && gl.isProgram(prog.p)) return prog; const sh = (t, k) => { const s = gl.createShader(t); gl.shaderSource(s, k); gl.compileShader(s); return s; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, KOPYA_VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, KOPYA_FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('katman programı: ' + gl.getProgramInfoLog(p));
  progGl = gl; prog = { p }; for (const q of ['uD', 'uK', 'uS', 'uB', 'uL']) prog[q] = gl.getUniformLocation(p, q); return prog;
}
/** Katmanın dokusuna çizer. is(gl, program, x0, y0) her parçayı kendisi çizer; bitince three'nin durumu ve gözlüğün çizim hedefi geri verilir. */
function kopyala(r, s, is) {
  const gl = r.getContext(), hedef = r.getRenderTarget(); let fb = null;
  try {
    const q = program(gl); fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.colorTexture, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('çizilemiyor');
    for (const k of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(k); gl.colorMask(true, true, true, true); gl.useProgram(q.p); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindSampler(0, null); gl.uniform1i(q.uD, 0); gl.uniform1f(q.uL, 0);
    is(gl, q, s.viewport?.x ?? 0, s.viewport?.y ?? 0);
  } finally { gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (fb) gl.deleteFramebuffer(fb); r.resetState(); r.setRenderTarget(hedef); }   // resetState gözlüğün çizim hedefini de bırakır: geri bağla
}
export class Katman {
  constructor(renderer) { this.r = renderer; this.sira = 0; this.l = null; this.oturum = null; this.listede = this.cizildi = false; this.kare = 0; this.yer = new THREE.Vector3(); }
  /** Fotoğraf katmanda ve ekranda mı; o ana kadar foto.js parçaları üstte çizmeyi sürdürür (render durumu bir kare gecikmeli geçer, pay var) */
  get gorunur() { return this.listede && this.cizildi && this.kare > 3; }
  /** panelde yazar: gözlükte bu yolun gerçekten çalıştığı buradan okunur */
  get yazi() { return !this.r.xr.isPresenting ? '' : hatali || !katmanVar(this.r) ? 'Keskin çizim bu gözlükte açılamadı' : kapali ? 'Keskin çizim kapalı' : this.gorunur ? `Keskin çizim açık: ${this.is.sut * this.is.en} × ${this.is.sat * this.is.boy}` : this.eksik ? 'Fotoğrafın bir parçası inmedi, keskin çizim açılamadı' : 'Keskin çizim hazırlanıyor'; }
  /** dokular: SUT x SAT parça, üst satırdan başlar; W: fotoğrafın bütün eni. Katmanı açar; içi sonraki karelerde dolar (adim). Dönen değer: oldu mu */
  ac(dokular, sut, sat, W) {
    const r = this.r, gl = r.getContext(), kat = Math.max(1, W / ENCOK), en = Math.round(W / sut / kat), boy = Math.round(W / 2 / sat / kat);
    if (!katmanVar(r) || kapali || sut * en > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return false; this.kapat();
    try {
      const l = r.xr.getBinding().createEquirectLayer({ space: r.xr.getReferenceSpace(), viewPixelWidth: sut * en, viewPixelHeight: sat * boy, layout: 'mono', colorFormat: gl.RGBA8, mipLevels: 1, isStatic: true, radius: 0, centralHorizontalAngle: Math.PI * 2, upperVerticalAngle: Math.PI / 2, lowerVerticalAngle: -Math.PI / 2 });
      try { if ('quality' in l) l.quality = 'graphics-optimized'; } catch { /* olmazsa olağan */ }
      l.addEventListener?.('redraw', () => { this.cizildi = false; this.kare = 0; });   // içeriği kaybolduysa yeniden doldur
      this.l = l; this.is = { dokular, sut, sat, en, boy, kat }; this.oturum = r.xr.getSession(); this.aci = null; this.cizildi = this.listede = false; return true;
    } catch (e) { this.vazgec(e); return false; }
  }
  vazgec(e) { hatali = true; console.warn('fotoğraf katmanı olmadı, eski yolla sürüyor:', e.message); this.kapat(); }
  /** Parçaları katmana kopyalar. Katman bir önceki kareden beri listede olmalı; durağan katmana yalnız bir karede yazılabilir. */
  doldur() {
    const r = this.r, { dokular, sut, sat, en, boy, kat } = this.is, s = r.xr.getBinding().getSubImage(this.l, r.xr.getFrame());
    if (s.colorTextureWidth && s.colorTextureWidth < sut * en) throw new Error('küçük geldi ' + s.colorTextureWidth);
    kopyala(r, s, (gl, { uK, uS, uB }, ox, oy) => {
      gl.uniform1f(uS, kat > 1 ? 0.25 : 0); gl.uniform4f(uB, 1, -1, 0, 1);
      dokular.forEach((d, i) => { const x = ox + (i % sut) * en, y = oy + (sat - 1 - Math.floor(i / sut)) * boy; gl.bindTexture(gl.TEXTURE_2D, r.properties.get(d).__webglTexture); gl.viewport(x, y, en, boy); gl.uniform4f(uK, x, y, en, boy); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    });
  }
  /** Her karede. aci, yer: fotoğraf küresinin (foto.js kok) dönüşü ve yeri (baş; yarıçap 0 sonsuz demek ama taklit 25 m sayıyor). goster: odanın görünmesi gerekiyorsa katman çekilir. */
  adim(aci, yer, goster) {
    if (!this.l) return; if (this.r.xr.getSession() !== this.oturum) { this.birak(); return; }   // oturum bittiyse katman da bitmiştir
    try {
      if (aci !== this.aci || this.yer.distanceToSquared(yer) > 1e-4) { this.aci = aci; this.yer.copy(yer); const a = (aci + Math.PI / 2) / 2; this.l.transform = new XRRigidTransform({ x: yer.x, y: yer.y, z: yer.z }, { x: 0, y: Math.sin(a), z: 0, w: Math.cos(a) }); }
      if (goster !== this.listede) { this.listede = goster; this.kare = 0; if (goster) liste.push(this); else liste.splice(liste.indexOf(this), 1); uygula(this.r); return; }
      if (!this.listede) return; this.kare++;
      if (!this.cizildi && this.r.xr.getSession().renderState.layers.includes(this.l)) { this.doldur(); this.cizildi = true; this.kare = 0; }
    } catch (e) { this.vazgec(e); }
  }
  birak() { const i = liste.indexOf(this); if (i >= 0) liste.splice(i, 1); this.l = this.is = this.oturum = null; this.listede = this.cizildi = false; }
  kapat() { const l = this.l; if (!l) return; const canli = this.r.xr.getSession() === this.oturum, vardi = this.listede; this.birak(); if (canli && vardi) { try { uygula(this.r); } catch { /* oturum kapanıyor */ } } setTimeout(() => { try { l.destroy?.(); } catch { /* oturumla birlikte gitmiş */ } }, 200); }
}

// ---- düz levhalar
let levhaHatali = false, onay = ''; const ONAY = 'sg-levha';   // '1': panel katmandayken düğmesine basıldı, demek ki görünüyor; '0': görünmüyor, eski yol
try { onay = localStorage.getItem(ONAY) ?? ''; } catch { /* gizli sekme */ }
export const levhaOnayli = () => onay === '1';
export function levhaOnay(a) { if (a === onay) return; onay = a; try { if (a) localStorage.setItem(ONAY, a); else localStorage.removeItem(ONAY); } catch { /* gizli sekme */ } }
export const levhaVar = (r) => !kapali && !levhaHatali && onay !== '0' && katmanVar(r) && 'createQuadLayer' in XRWebGLBinding.prototype;
/** Düz bir levhayı (panel, teleskop görüntüsü) gözlük kendisi, tek örneklemeyle çizer. Levha göz resminin altında kalır: sahnedeki eşi orayı oyar
    (saydam siyah yazar), öndeki el ve ışınlar üstte kalmayı sürdürür. gorunur olana kadar sahne levhayı her zamanki gibi çizer. */
export class Levha {
  constructor(renderer, sira, kalite) { this.r = renderer; this.sira = sira; this.kalite = kalite; this.l = this.oturum = null; this.listede = this.cizildi = false; this.kare = this.dur = 0; this.gx = this.gy = this.en = this.boy = -1; this.p = new THREE.Vector3(); this.q = new THREE.Quaternion(); this.s = new THREE.Vector3(); this.p0 = new THREE.Vector3(); this.q0 = new THREE.Quaternion(); }
  get gorunur() { return this.listede && this.cizildi && this.kare > 3; }
  /** Her karede. m: sahnedeki levha; en, boy: metre; gx, gy: piksel; surum değişince ciz(yüzey) katmanı yeniden doldurur */
  adim(goster, m, en, boy, gx, gy, surum, ciz) {
    const r = this.r; if (this.l && r.xr.getSession() !== this.oturum) this.birak(); if (!goster || !levhaVar(r)) { this.cek(); return; }
    try {
      // boyu değişiyorsa (büyütme) katman kapanır, durunca yeni boyda açılır: açık katmanın boyunu değiştirmek her gözlükte çalışmıyor
      if (this.gx !== gx || this.gy !== gy || Math.abs(en - this.en) > 1e-5 || Math.abs(boy - this.boy) > 1e-5) { this.gx = gx; this.gy = gy; this.en = en; this.boy = boy; this.dur = 0; this.kapat(); } else this.dur++;
      if (!this.l && this.dur < 3) return;
      m.updateWorldMatrix(true, false); m.matrixWorld.decompose(this.p, this.q, this.s); const { p, q } = this;
      if (!this.l) {
        const gl = r.getContext(), l = r.xr.getBinding().createQuadLayer({ space: r.xr.getReferenceSpace(), viewPixelWidth: gx, viewPixelHeight: gy, layout: 'mono', colorFormat: gl.RGBA8, mipLevels: 1, isStatic: false, width: en / 2, height: boy / 2 });   // belirtimde en ve boy yarım ölçüdür
        try { if ('quality' in l) l.quality = this.kalite; } catch { /* olmazsa olağan */ }
        l.addEventListener?.('redraw', () => { this.cizildi = false; this.kare = 0; }); this.l = l; this.oturum = r.xr.getSession(); this.cizildi = this.listede = false; this.p0.set(1e9, 0, 0);
      }
      const l = this.l;
      if (p.distanceToSquared(this.p0) > 1e-9 || Math.abs(q.dot(this.q0)) < 1 - 1e-9) { this.p0.copy(p); this.q0.copy(q); l.transform = new XRRigidTransform({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z, w: q.w }); }
      if (!this.listede) { this.listede = true; this.kare = 0; liste.push(this); uygula(r); return; } this.kare++;
      if ((!this.cizildi || surum !== this.surum) && r.xr.getSession().renderState.layers.includes(l)) { const s = r.xr.getBinding().getSubImage(l, r.xr.getFrame()); ciz(s); this.surum = surum; if (!this.cizildi) { this.cizildi = true; this.kare = 0; } }
    } catch (e) { levhaHatali = true; console.warn('levha katmanı olmadı, eski yolla sürüyor:', e.message); this.kapat(); }
  }
  /** listeden çıkar ama saklar: panel sık açılıp kapanır */
  cek() { if (!this.listede) return; this.listede = false; const i = liste.indexOf(this); if (i >= 0) liste.splice(i, 1); try { uygula(this.r); } catch { /* oturum kapanıyor */ } }
  birak() { const i = liste.indexOf(this); if (i >= 0) liste.splice(i, 1); this.l = this.oturum = null; this.listede = this.cizildi = false; }
  kapat() { const l = this.l; if (!l) return; this.cek(); this.birak(); setTimeout(() => { try { l.destroy?.(); } catch { /* oturumla birlikte gitmiş */ } }, 200); }
}
/** Tuvali (panel) katmana yazar */
export function tuvaldenYaz(r, s, tuval) {
  const gl = r.getContext(), hedef = r.getRenderTarget();
  try { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.colorTexture); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, s.viewport?.x ?? 0, s.viewport?.y ?? 0, gl.RGBA, gl.UNSIGNED_BYTE, tuval); }
  finally { r.resetState(); r.setRenderTarget(hedef); }
}
/** Dokunun (sol üst köşeden pay.x, pay.y kadarı kullanılıyor) kat kere küçüğünü katmana yazar */
export function dokudanYaz(r, s, doku, pay, gx, gy, kat) {
  kopyala(r, s, (gl, { uK, uS, uB }, x, y) => { gl.uniform1f(uS, kat > 1 ? 0.25 : 0); gl.uniform4f(uB, pay.x, pay.y, 0, 1 - pay.y); gl.bindTexture(gl.TEXTURE_2D, r.properties.get(doku).__webglTexture); gl.viewport(x, y, gx, gy); gl.uniform4f(uK, x, y, gx, gy); gl.drawArrays(gl.TRIANGLES, 0, 3); });
}
