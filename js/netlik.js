// Gözlükte netlik: çizim alanı oturum açılırken bir kez büyük ayrılır, sonra her karede ne kadarının kullanılacağı seçilir.
// Quest 3'te 1,0 ölçek ortada derecede 13 piksel verir; 1,3 = 17, 1,5 = 20, 1,7 = 22,5 (ekranın gösterebildiği yaklaşık 25).
// Dünya'da yük ağırdır: 1,3'ün eşiyle başlar, öbür yerlerde 1,5'le. Hiçbir şey yüklenmiyorken kare kaçmıyorsa yavaşça 1,7'ye doğru artar,
// kaçarsa iner ve o oturumda oraya bir daha çıkmaz. En alttayken bile kaçıyorsa ayrılan alan büyük gelmiş demektir: sonraki oturum küçüğüyle açılır.
import * as THREE from 'three';
const BOYLAR = [1.7, 1.5, 1.3], ESKI = 1.3, ILK = 1.5, KAYIT = 'sg-cizim5';
const GUN = Math.floor(Date.now() / 864e5), yaz = () => { try { localStorage.setItem(KAYIT, `${sira}/${GUN}`); } catch { /* gizli sekme */ } };
let sira = 0; try { const [s, g] = (localStorage.getItem(KAYIT) ?? '').split('/').map(Number); sira = Math.min(BOYLAR.length - 1, Math.max(0, s || 0)); if (sira && !(GUN - g < 7)) { sira--; yaz(); } } catch { /* gizli sekme */ }   // bir hafta sonra bir boy büyüğü yeniden denenir
const destek = () => typeof XRView !== 'undefined' && 'requestViewportScale' in XRView.prototype;
/** Yazı levhaları: küçülürken bir alt boya düşüp bulanıklaşmasın diye doku yarım basamak keskininden okunur */
export function keskin(m, k = -0.5) {
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )', `texture2D( map, vMapUv, ${k.toFixed(2)} )`)); };
  m.customProgramCacheKey = () => 'keskin' + k; return m;
}
/** Karanlık renk geçişlerinde 8 bitin basamakları görünmesin: bir basamaklık, göze görünmeyen kum (gölgelendiricide renge eklenir) */
export const KUM = '(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.';
export class Netlik {
  constructor(xr) { this.xr = xr; this.olc = 1; this.yer = ''; this.tavan = {}; }
  /** setSession'dan önce */
  hazirla() { this.ayri = destek(); this.xr.setFramebufferScaleFactor(this.ayri ? BOYLAR[sira] : ESKI); this.tavan = {}; this.agir = 0; this.kucuk = false; this.sifirla(); }
  sifirla() { this.t0 = -1; this.n = 0; this.iyi = 0; }
  boyut() { const l = this.xr.getBaseLayer?.(), w = l?.textureWidth ?? l?.framebufferWidth, h = l?.textureHeight ?? l?.framebufferHeight; return w ? [w > h * 1.5 ? w / 2 : w, h] : null; }
  /** gerçekten ayrılan ölçek: gözlük istenenden azını vermiş olabilir. Quest 3'te 1,0 = 1760 satır. */
  ayrilan() { const h = this.boyut()?.[1] ?? 0; return h > 1700 && h < 3400 ? h / 1760 : BOYLAR[sira]; }
  /** 0.4.0'ın netliği (1,3): bunun altına hiç inilmez */
  enaz() { return Math.min(1, ESKI / this.ayrilan()); }
  temel() { return this.yer === 'dunya' || this.yer === 'yuzey' ? this.enaz() : Math.min(1, ILK / this.ayrilan()); }
  yerDegisti(yer) {
    this.yer = yer; this.olc = Math.min(this.temel(), this.tavan[yer] ?? 1); this.sifirla(); const l = this.xr.getBaseLayer?.();
    // görüntüyü ekrana taşırken keskinleştirme (Quest Browser 31.2'den beri); yalnız çizilecek şeyin az olduğu yerlerde
    try { if (l && 'quality' in l) l.quality = yer === 'foto' || yer === 'uzay' || yer === 'istasyon' ? 'graphics-optimized' : 'default'; } catch { /* olmazsa eskisi gibi */ }
  }
  /** her karede; mesgul: karo iniyor ya da uçuluyor (kaçan kare o yüzden olabilir) */
  adim(kare, ms, mesgul) {
    if (!this.ayri || !kare) return; const p = kare.getViewerPose(this.xr.getReferenceSpace()); if (p) for (const v of p.views) v.requestViewportScale?.(this.olc);
    if (mesgul) this.mesT = ms;
    const hz = this.xr.getSession()?.frameRate || 72; if (this.t0 < 0) { this.t0 = ms; this.n = 0; return; } this.n++; const s = (ms - this.t0) / 1000; if (s < 1.5) return;
    const oran = this.n / s / hz; this.t0 = ms; this.n = 0; if (s > 3) return;   // gözlük çıkarılmış ya da sayfa durmuş
    const yakinda = ms - (this.mesT ?? -1e9) < 3000;   // yükleme pencerenin ortasında bittiyse kaçan kareler yine onundur
    if (oran > 0.93) this.agir = 0;   // yalnız art arda süren yük sayılır
    if (oran < 0.93 && (!yakinda || this.olc > this.temel())) { this.iyi = 0; this.olc = Math.max(this.enaz(), this.olc - 0.07); if (!yakinda) { this.tavan[this.yer] = this.olc; if (this.olc <= this.enaz() + 0.001 && oran < 0.85 && ++this.agir >= 6 && !this.kucuk) this.kucult(); } }
    else if (mesgul) { this.iyi = 0; if (this.yer === 'dunya') this.olc = Math.min(this.olc, this.temel()); }
    else if (oran > 0.985 && ++this.iyi >= 3) this.olc = Math.min(this.tavan[this.yer] ?? 1, this.olc + 0.03);
  }
  /** en küçük çizimde bile dokuz saniye kare kaçtı: alanı bir sonraki oturumda küçük ayır */
  kucult() { this.kucuk = true; if (sira < BOYLAR.length - 1) { sira++; yaz(); } }
  /** panelde yazar: gözlükte gerçekten ne ayrıldığı buradan okunur */
  yazi() { const b = this.boyut(); return b ? `Görüntü: göz başına ${b[0]} × ${b[1]} nokta, netlik %${Math.round(this.olc * 100)}` : ''; }
}
