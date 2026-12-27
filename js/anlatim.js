// Panel yazısı ve ses. Ses dosyaları araclar/ses_uret.py ile bu yazılardan üretilir (ses/<kimlik>.mp3).
const OZEL = {
  'gz:Saturn': 'Güneş\'e uzaklıkta altıncı gezegen. Halkaları buz ve kaya parçalarından oluşur: genişlikleri yüz binlerce kilometreyi bulur, ama ana halkaların kalınlığı çoğu yerde yalnızca on metre kadardır. Ortalama yoğunluğu suyunkinden düşüktür. Kuzey kutbunda altıgen biçimli dev bir fırtına döner. En büyük uydusu Titan\'ın kalın bir atmosferi vardır.',
  'gz:Earth': 'Evimiz. Bildiğimiz, üzerinde yaşam olan tek yer. Gördüğün gündüz ve gece yüzü şu anki gerçek durumu gösteriyor; karanlık yüzdeki ışıklar kentler. Atmosfer, gezegenin boyuna göre ince bir kabuk gibidir. "Dünya\'ya in" düğmesiyle yüzeyine inebilirsin.',
  'uy:io': 'Jüpiter\'in büyük uydularının en içteki. Güneş Sistemi\'nde yanardağ etkinliği en yoğun olan yer: yüzlerce etkin yanardağı var.',
  'uy:europa': 'Yüzeyi buzla kaplı. Buzun altında, Dünya\'dakinden daha çok su barındıran tuzlu bir okyanus olduğu düşünülüyor.',
  'uy:ganymede': 'Güneş Sistemi\'nin en büyük uydusu; Merkür\'den bile büyük. Kendi manyetik alanı olduğu bilinen tek uydu.',
  'uy:callisto': 'Yüzeyi krater dolu ve çok yaşlı: milyarlarca yıldır neredeyse hiç değişmemiş.',
};
/** Kiplerin ve araçların yazıları (ses kimlikleri: uzay, dunya, iss, hubble). */
export const METIN = {
  uzay: 'Bir gezegeni ışınla gösterip tetiğe bas: oraya uçarsın. Sol çubuk baktığın yöne uçurur, sağ çubuk yükseltip alçaltır ve seni döndürür. Gezegenlerin yönleri, eğiklikleri ve dönüşleri şu anki gerçek hâlleri; uzaklıkları ve boyları gezilebilsin diye sıkıştırıldı.',
  dunya: 'Gerçek uydu görüntüsü ve dağ yükseklikleri. Gösterdiğin yere tetikle gidersin. Alçalınca binalar belirir, yere inince her şey gerçek boyunda olur.',
  uzayE: 'Bir gezegene dokun: oraya uçarsın. Sürükleyerek çevrene bak, düğmelerle uç. Gezegenlerin yönleri, eğiklikleri ve dönüşleri şu anki gerçek hâlleri; uzaklıkları ve boyları gezilebilsin diye sıkıştırıldı.',
  dunyaE: 'Gerçek uydu görüntüsü ve dağ yükseklikleri. Dokunduğun yere gidersin. Alçalınca binalar belirir, yere inince her şey gerçek boyunda olur.',
  iss: 'Uluslararası Uzay İstasyonu, bir futbol sahası büyüklüğünde. Yaklaşık 400 kilometre yukarıda, Dünya\'nın çevresini bir buçuk saatte bir dolanıyor. 2000 yılından beri içinde hep insan var. Altındaki Dünya, istasyonun şu an gerçekten üstünde olduğu yer.',
  hubble: 'Hubble Uzay Teleskobu, 1990\'da uzay mekiğiyle fırlatıldı. Boyu yaklaşık 13 metre, aynasının çapı 2,4 metre. Atmosferin üstünde olduğu için yıldızların ışığı titremeden ulaşıyor. Çektiği görüntüleri "Bulutsular" düğmesinden açabilirsin.',
};
export const KARSILAMA = 'Tavanın açıldı. Gördüğün yıldızlar, şu an başının üstünde olan gerçek yıldızlar; gündüz de oradalar, yalnızca Güneş ışığı onları gizler. Bir yıldızı, gezegeni ya da takımyıldızı ışınla göster ve seç: sana ne olduğunu anlatayım. Satürn\'ü yanına çağırıp eline de alabilirsin. Uzaya çıkmak için çubuğu yukarı it ya da panelden "Uzaya çık"a bas.';

export function hikaye(id) { return OZEL[id] ?? window.DG.hikaye[id]?.b ?? null; }

let ses = null, acik = true;
export const sesAcik = () => acik;
export function sesAyarla(a) { acik = a; if (!a) sus(); }
export function sus() { ses?.pause(); ses = null; }
export function anlat(id) {
  if (!id) return; sus(); if (!acik) return;
  const s = new Audio('ses/' + id.replace(':', '-') + '.mp3'); ses = s;
  s.play().catch(() => { /* bu cisim için ses yok: yazısı panelde */ });
}
