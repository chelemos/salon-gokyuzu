// 360 derece fotoğrafı gözlüğün birleştiricisine ayrı bir katman (XREquirectLayer) olarak verir. Olağan yolda fotoğraf önce göz resmine
// çizilir, sonra mercek düzeltmesiyle bir daha örneklenir ve bulanıklaşır; katman ekrana doğrudan, tek örneklemeyle gelir.
// Parçalar (foto.js) her zamanki gibi iner ve görünür; hepsi tamamlanınca tek karede katmana kopyalanır. Olmazsa hiçbir şey değişmez.
import * as THREE from 'three';
const KOPYA_VS = '#version 300 es\nvoid main(){ gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.); }';
// uK: parçanın yeri ve boyu; uS: küçülterek kopyalarken dört komşu örneğin aralığı (aynı boyda 0: piksel piksel kopya)
const KOPYA_FS = '#version 300 es\nprecision highp float; precision highp sampler2D; uniform sampler2D uD; uniform vec4 uK; uniform float uS; out vec4 o; vec3 q(vec2 p){ vec2 h=.5/vec2(textureSize(uD,0)); p/=uK.zw; return textureLod(uD,clamp(vec2(p.x,1.-p.y),h,1.-h),0.).rgb; } void main(){ vec2 p=gl_FragCoord.xy-uK.xy; o=vec4((q(p+vec2(uS,uS))+q(p+vec2(-uS,uS))+q(p+vec2(uS,-uS))+q(p-uS))*.25,1.); }';
const ENCOK = 8192;
let kapali = false; try { kapali = localStorage.getItem('sg-katman') === '0'; } catch { /* gizli sekme */ }
let hatali = false;   // bir kez hata verdiyse o oturumda bir daha denenmez
const liste = [];     // açık katmanlar, alttan üste
export const katmanVar = (renderer) => { const s = renderer.xr.getSession(); return !!s && !hatali && typeof XRWebGLBinding !== 'undefined' && 'createEquirectLayer' in XRWebGLBinding.prototype && !!s.renderState.layers?.length; };   // 'layers' izni yoksa updateRenderState hata verir, eski yola dönülür
export const katmanAcik = () => !kapali;
export function katmanAyarla(a) { kapali = !a; try { localStorage.setItem('sg-katman', a ? '1' : '0'); } catch { /* gizli sekme */ } }
/** three'nin kendi katmanı hep en üstte kalır: panel, eller, oklar ve karartma onun içinde */
function uygula(renderer) { const s = renderer.xr.getSession(), t = renderer.xr.getBaseLayer?.(); if (s && t) s.updateRenderState({ layers: [...liste.map((k) => k.l), t] }); }
let prog = null, progGl = null;
function program(gl) {
  if (prog && progGl === gl && gl.isProgram(prog.p)) return prog; const sh = (t, k) => { const s = gl.createShader(t); gl.shaderSource(s, k); gl.compileShader(s); return s; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, KOPYA_VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, KOPYA_FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('katman programı: ' + gl.getProgramInfoLog(p));
  progGl = gl; return (prog = { p, uD: gl.getUniformLocation(p, 'uD'), uK: gl.getUniformLocation(p, 'uK'), uS: gl.getUniformLocation(p, 'uS') });
}
export class Katman {
  constructor(renderer) { this.r = renderer; this.l = null; this.oturum = null; this.listede = this.cizildi = false; this.kare = 0; this.yer = new THREE.Vector3(); }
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
    const r = this.r, gl = r.getContext(), hedef = r.getRenderTarget(), { dokular, sut, sat, en, boy, kat } = this.is; let fb = null;
    const s = r.xr.getBinding().getSubImage(this.l, r.xr.getFrame());
    try {
      if (s.colorTextureWidth && s.colorTextureWidth < sut * en) throw new Error('küçük geldi ' + s.colorTextureWidth); const { p, uD, uK, uS } = program(gl);
      fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.colorTexture, 0);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('çizilemiyor');
      for (const q of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST]) gl.disable(q); gl.colorMask(true, true, true, true); gl.useProgram(p); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0); gl.bindSampler(0, null); gl.uniform1i(uD, 0); gl.uniform1f(uS, kat > 1 ? 0.25 : 0);
      const ox = s.viewport?.x ?? 0, oy = s.viewport?.y ?? 0;
      dokular.forEach((d, i) => { const x = ox + (i % sut) * en, y = oy + (sat - 1 - Math.floor(i / sut)) * boy; gl.bindTexture(gl.TEXTURE_2D, r.properties.get(d).__webglTexture); gl.viewport(x, y, en, boy); gl.uniform4f(uK, x, y, en, boy); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    } finally { gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (fb) gl.deleteFramebuffer(fb); r.resetState(); r.setRenderTarget(hedef); }   // resetState gözlüğün çizim hedefini de bırakır: geri bağla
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
