// Panel yazısı ve ses. Ses dosyaları araclar/ses_uret.py ile bu yazılardan üretilir (ses/<kimlik>.mp3).
const OZEL = {
  'gz:Saturn': 'Güneş\'e uzaklıkta altıncı gezegen. Halkaları buz ve kaya parçalarından oluşur: genişlikleri yüz binlerce kilometreyi bulur, ama ana halkaların kalınlığı çoğu yerde yalnızca on metre kadardır. Ortalama yoğunluğu suyunkinden düşüktür. Kuzey kutbunda altıgen biçimli dev bir fırtına döner. En büyük uydusu Titan\'ın kalın bir atmosferi vardır.',
};
export const KARSILAMA = 'Tavanın açıldı. Gördüğün yıldızlar, şu an başının üstünde olan gerçek yıldızlar; gündüz de oradalar, yalnızca Güneş ışığı onları gizler. Bir yıldızı, gezegeni ya da takımyıldızı ışınla göster ve seç: sana ne olduğunu anlatayım. Satürn\'ü yanına çağırıp eline de alabilirsin.';

export function hikaye(id) { return OZEL[id] ?? window.DG.hikaye[id]?.b ?? null; }

let ses = null, acik = true;
export const sesAcik = () => acik;
export function sesAyarla(a) { acik = a; if (!a) sus(); }
export function sus() { ses?.pause(); ses = null; }
export function anlat(id) {
  sus(); if (!acik) return;
  const s = new Audio('ses/' + id.replace(':', '-') + '.mp3'); ses = s;
  s.play().catch(() => { /* bu cisim için ses yok: yazısı panelde */ });
}
