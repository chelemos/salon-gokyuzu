// Panel yazısı ve ses. Ses dosyaları araclar/ses_uret.py ile bu yazılardan üretilir (ses/<kimlik>.mp3).
const OZEL = {
  'zt:zaman': 'İstediğin günün göğüne git. Doğduğun geceyi seçersen o gece başının üstünde hangi yıldızların ve gezegenlerin olduğunu, Ay\'ın hangi evrede olduğunu görürsün; ışığı o günlerde yola çıkıp bugün gelen bir yıldız da buluruz. Tutulmalarda ise o güne ve o yere gidip Güneş\'in ya da Ay\'ın kararmasını baştan sona izlersin.',
  'zt:gunes0': 'Ay, Güneş\'in önüne geçmeye başlıyor. Güneş, Ay\'dan yaklaşık 400 kat büyük ama yaklaşık 400 kat da uzak; bu yüzden gökyüzünde neredeyse aynı boyda görünürler. Burada rahatça bakabilirsin. Gerçek bir tutulmada ise özel tutulma gözlüğü olmadan Güneş\'e asla bakılmaz.',
  'zt:gunes1': 'Tam tutulma. Ay, Güneş\'i bütünüyle örttü ve taç katmanı göründü: milyonlarca kilometreye uzanan, sıcaklığı bir milyon dereceyi aşan incecik bir gaz. Gündüz vakti hava karardı, gezegenler ve parlak yıldızlar çıktı; ufuk çepeçevre gün batımı renginde. Kenardaki pembe çıkıntılar, Güneş\'ten yükselen dev gaz kemerleri.',
  'zt:gunes2': 'Güneş, Ay\'ın kenarından yeniden parladı. Işığın tek noktadan fışkırdığı bu ana elmas yüzük denir. Ay\'ın gölgesi yeryüzünde bir yolcu uçağından çok daha hızlı ilerler; bu yüzden tam tutulma aynı yerde en çok yedi buçuk dakika sürebilir.',
  'zt:parcali': 'Buradan bakınca Ay, Güneş\'i bütünüyle örtmüyor; geride parlak bir parça kalıyor. Böyle bir günde ağaç yapraklarının arasından yere düşen ışık benekleri de küçük birer hilal olur. Hava biraz kararır, ama yıldızlar görünmez.',
  'zt:ay0': 'Dünya, Güneş ile Ay\'ın arasına girdi ve gölgesi Ay\'ın üstüne düşmeye başladı. Gölgenin kenarı yuvarlak: eski Yunan düşünürü Aristoteles, Dünya\'nın yuvarlak olduğuna bunu kanıt göstermişti. Ay tutulmasına çıplak gözle bakmak güvenlidir.',
  'zt:ay1': 'Ay bütünüyle Dünya\'nın gölgesinde, ama kapkara değil: bakır kırmızısı. Çünkü Dünya\'nın atmosferinden süzülen kırmızı ışık gölgenin içine doğru kıvrılıyor. Ay\'ı boyayan, o anda dünyadaki bütün gün doğumlarının ve gün batımlarının ışığı.',
  'zt:ay2': 'Ay gölgeden çıkıyor ve kenarından yeniden aydınlanıyor. Tam Güneş tutulması yalnızca dar bir şeritten görülür; Ay tutulması ise o sırada Ay\'ın ufkun üstünde olduğu her yerden izlenir ve saatlerce sürer.',
  'gz:Saturn': 'Güneş\'e uzaklıkta altıncı gezegen. Halkaları buz ve kaya parçalarından oluşur: genişlikleri yüz binlerce kilometreyi bulur, ama ana halkaların kalınlığı çoğu yerde yalnızca on metre kadardır. Ortalama yoğunluğu suyunkinden düşüktür. Kuzey kutbunda altıgen biçimli dev bir fırtına döner. En büyük uydusu Titan\'ın kalın bir atmosferi vardır.',
  'gz:Earth': 'Evimiz. Bildiğimiz, üzerinde yaşam olan tek yer. Gördüğün gündüz ve gece yüzü şu anki gerçek durumu gösteriyor; karanlık yüzdeki ışıklar kentler. Atmosfer, gezegenin boyuna göre ince bir kabuk gibidir. "Dünya\'ya in" düğmesiyle yüzeyine inebilirsin.',
  'uy:io': 'Jüpiter\'in büyük uydularının en içteki. Güneş Sistemi\'nde yanardağ etkinliği en yoğun olan yer: yüzlerce etkin yanardağı var.',
  'uy:europa': 'Yüzeyi buzla kaplı. Buzun altında, Dünya\'dakinden daha çok su barındıran tuzlu bir okyanus olduğu düşünülüyor.',
  'uy:ganymede': 'Güneş Sistemi\'nin en büyük uydusu; Merkür\'den bile büyük. Kendi manyetik alanı olduğu bilinen tek uydu.',
  'uy:callisto': 'Yüzeyi krater dolu ve çok yaşlı: milyarlarca yıldır neredeyse hiç değişmemiş.',
  'uy:titan': 'Satürn\'ün en büyük uydusu; Merkür\'den bile büyük. Kalın, turuncu bir atmosferi var. Çok soğuk olduğu için yüzeyinde su değil sıvı metan akar: yağmuru, ırmakları ve gölleri metandandır. 2005\'te Huygens adlı araç yüzeyine indi.',
  'uy:enceladus': 'Yalnızca 500 kilometre çapında, bembeyaz bir buz topu. Buzunun altında tuzlu bir okyanus var. Güney kutbundaki çatlaklardan uzaya su buharı ve buz fışkırır; Cassini uzay aracı bu bulutun içinden geçti.',
  'uy:triton': 'Neptün\'ün en büyük uydusu ve gezegeninin dönüşüne ters yönde dolanan tek büyük uydu. Büyük olasılıkla Neptün\'ün sonradan yakaladığı bir cüce gezegen. Voyager 2 yalnız bir bölümünü görüntüledi; kalanı burada düz bir renkle tamamlandı.',
  'uy:charon': 'Plüton\'un en büyük uydusu; çapı onunkinin yarısı kadar. Kuzey kutbundaki kızıl leke, Plüton\'dan kaçan gazlardan oluştu. Güneyinin büyük bölümü henüz görüntülenmedi; burada düz bir renkle tamamlandı.',
  'gz:Pluto': 'Güneş\'ten çok uzakta, donmuş bir cüce gezegen. Ay\'dan bile küçük. En büyük uydusu Charon ile birbirlerine hep aynı yüzlerini gösterirler. Açık renkli büyük düzlük azot buzuyla kaplı. Güneş\'in çevresindeki bir turu 248 yıl sürer.',
  'uy:webb': 'James Webb Uzay Teleskobu, Aralık 2021\'de fırlatıldı. 6,5 metrelik aynası altın kaplı 18 parçadan oluşur. Dünya\'dan yaklaşık 1,5 milyon kilometre uzakta, tenis kortu büyüklüğünde bir güneşliğin gölgesinde çalışır. Gözümüzün görmediği kızılötesi ışığı görür.',
  'uy:voyager': 'Voyager 1, 1977\'de fırlatıldı ve insan yapısı en uzak araç oldu: Güneş\'ten 25 milyar kilometreden daha uzakta. Radyo sinyalinin bize ulaşması yaklaşık bir gün sürüyor. Üstünde, onu bulabilecek birilerine Dünya\'yı anlatan altın kaplı bir plak taşıyor.',
};
/** İkinci hikâyeler: "Biliyor musun?" (ses kimliği bm:<cisim>) */
export const BILIYOR = {
  Sun: 'Güneş Sistemi\'ndeki bütün maddenin yüzde 99,8\'i Güneş\'tedir. Merkezinde her saniye yaklaşık 600 milyon ton hidrojen helyuma dönüşür; bu sırada kaybolan küçücük kütle, ışık ve ısı olur. Yaklaşık beş milyar yıl daha böyle parlayacak.',
  Mercury: 'Merkür\'de gündüz kurşunu eritecek kadar sıcaktır, gece eksi 170 dereceye düşer; çünkü ısıyı tutacak havası yoktur. Buna karşın kutuplarındaki hiç Güneş almayan kraterlerin içinde su buzu var. İçi soğudukça da yavaş yavaş küçülüyor.',
  Venus: 'Venüs\'e Dünya\'nın ikizi denir, çünkü boyları neredeyse aynı. Ama havası o kadar ağırdır ki yüzeyinde durmak, denizin 900 metre altında olmak gibidir. Bulutları sülfürik asitten. Güneş orada batıdan doğar. Yüzeyine inen uzay araçları en çok iki saat kadar dayanabildi.',
  Earth: 'Dünya, Güneş\'in çevresinde saatte yaklaşık 107.000 kilometre hızla yol alır; sen de onunla birlikte. Yüzeyinin yüzde 71\'i suyla kaplı. Demir çekirdeğinin oluşturduğu manyetik alan, Güneş\'ten gelen parçacıkları saptırır; kutup ışıkları da bu sırada oluşur.',
  Moon: 'Ay, Dünya\'dan her yıl yaklaşık 3,8 santimetre uzaklaşıyor. Bu, astronotların bıraktığı aynalara lazer tutularak ölçüldü. Rüzgâr olmadığı için ayak izleri hâlâ orada duruyor. Çekimi Dünya\'nınkinin altıda biri kadar: orada çok daha yükseğe zıplayabilirdin.',
  Mars: 'Mars\'ın kızıl rengi paslanmış demirden gelir. Gökyüzü gündüz pembemsi, gün batımında ise mavidir. Kurumuş ırmak yatakları, çok eskiden üstünde su aktığını gösteriyor. Ingenuity adlı küçük helikopter 2021\'de orada uçtu: başka bir gezegendeki ilk motorlu uçuş.',
  Jupiter: 'Jüpiter, öteki bütün gezegenlerin toplamından iki buçuk kat ağırdır. On saatten kısa sürede döner; bu yüzden ortası şişkin, kutupları basıktır. Üstünde basılacak katı bir yer yoktur: derine indikçe gaz sıvılaşır. Çevresinde ince, soluk halkaları da vardır.',
  Saturn: 'Cassini uzay aracı on üç yıl boyunca Satürn\'ün çevresinde dolandı; görevi bitince, 2017\'de bilerek atmosferine dalıp yandı. Halkaların arasındaki bazı boşlukları küçük uydular açar. Satürn\'ün 270\'ten fazla bilinen uydusu var: gezegenler arasında en çok.',
  Uranus: 'Uranüs yan yattığı için kutuplarında 42 yıl gündüz, 42 yıl gece olur. Mavimsi yeşil rengini, kırmızı ışığı soğuran metan gazı verir. İnce, koyu renkli halkaları vardır. Yanına bugüne kadar yalnız bir uzay aracı gitti: 1986\'da Voyager 2.',
  Neptune: 'Güneş Sistemi\'nin en hızlı rüzgârları Neptün\'de eser: saatte 2.000 kilometreye yaklaşır. Güneş\'ten o kadar uzaktır ki 1846\'da keşfedildikten sonraki ilk turunu ancak 2011\'de tamamladı. Orada öğle vakti, bizdeki alaca karanlık gibi loştur. Yanından yalnız Voyager 2 geçti, 1989\'da.',
  Pluto: 'Plüton 2006\'ya kadar dokuzuncu gezegen sayılıyordu; bugün cüce gezegen. New Horizons uzay aracı dokuz buçuk yıl yol aldı ve 2015\'te yanından geçti. Yüzeyinde kalp biçiminde, dev bir buz düzlüğü gördü.',
};
/** Sayılar sayfası: [başlık, değer]; ağırlık, Dünya'da 30 kilo gelen birinin orada tartıda göreceği değer */
export const SAYI = {
  Sun: [['Çapı', '1.392.700 km, Dünya\'nın 109 katı'], ['Kütlesi', 'Dünya\'nın 333.000 katı'], ['Yüzey sıcaklığı', 'yaklaşık 5.500 °C'], ['Merkez sıcaklığı', 'yaklaşık 15 milyon °C'], ['Yaşı', 'yaklaşık 4,6 milyar yıl'], ['Işığının Dünya\'ya yolculuğu', '8 dakika 20 saniye']],
  Mercury: [['Çapı', '4.879 km, Dünya\'nın 0,38 katı'], ['Yılı', '88 gün'], ['Bir gündüz ve gecesi', '176 Dünya günü'], ['Sıcaklığı', '-170 ile 430 °C arası'], ['Uydusu', 'yok'], ['30 kilo gelen biri', 'orada 11 kilo gelir']],
  Venus: [['Çapı', '12.104 km, Dünya\'nın 0,95 katı'], ['Yılı', '225 gün'], ['Bir gündüz ve gecesi', '117 Dünya günü'], ['Sıcaklığı', 'yaklaşık 465 °C, en sıcak gezegen'], ['Uydusu', 'yok'], ['30 kilo gelen biri', 'orada 27 kilo gelir']],
  Earth: [['Çapı', '12.756 km (ekvatorda)'], ['Yılı', '365,25 gün'], ['Günü', '24 saat'], ['Ortalama sıcaklığı', 'yaklaşık 15 °C'], ['Uydusu', '1: Ay'], ['Hızı', 'Güneş çevresinde saatte 107.000 km']],
  Moon: [['Çapı', '3.475 km, Dünya\'nın 0,27 katı'], ['Dünya çevresindeki turu', '27,3 gün'], ['Bir gündüz ve gecesi', '29,5 Dünya günü'], ['Sıcaklığı', '-170 ile 120 °C arası'], ['Ortalama uzaklığı', '384.400 km'], ['30 kilo gelen biri', 'orada 5 kilo gelir']],
  Mars: [['Çapı', '6.779 km, Dünya\'nın 0,53 katı'], ['Yılı', '687 gün'], ['Günü', '24 saat 40 dakika'], ['Ortalama sıcaklığı', 'yaklaşık -60 °C'], ['Uydusu', '2: Phobos ve Deimos'], ['30 kilo gelen biri', 'orada 11 kilo gelir']],
  Jupiter: [['Çapı', '142.984 km, Dünya\'nın 11 katı'], ['Yılı', '11,9 Dünya yılı'], ['Günü', '9 saat 56 dakika'], ['Bulut tepesi sıcaklığı', 'yaklaşık -110 °C'], ['Uydusu', 'bilinen 95\'ten fazla'], ['30 kilo gelen biri', 'orada 71 kilo gelir']],
  Saturn: [['Çapı', '120.536 km, Dünya\'nın 9,4 katı'], ['Yılı', 'yaklaşık 29,5 Dünya yılı'], ['Günü', 'yaklaşık 10 saat 34 dakika'], ['Bulut tepesi sıcaklığı', 'yaklaşık -140 °C'], ['Uydusu', 'bilinen 270\'ten fazla'], ['30 kilo gelen biri', 'orada 28 kilo gelir']],
  Uranus: [['Çapı', '51.118 km, Dünya\'nın 4 katı'], ['Yılı', '84 Dünya yılı'], ['Günü', '17 saat 14 dakika'], ['Bulut tepesi sıcaklığı', 'yaklaşık -195 °C'], ['Uydusu', 'bilinen en az 28'], ['30 kilo gelen biri', 'orada 27 kilo gelir']],
  Neptune: [['Çapı', '49.528 km, Dünya\'nın 3,9 katı'], ['Yılı', '165 Dünya yılı'], ['Günü', 'yaklaşık 16 saat'], ['Bulut tepesi sıcaklığı', 'yaklaşık -200 °C'], ['Uydusu', 'bilinen 16'], ['30 kilo gelen biri', 'orada 34 kilo gelir']],
  Pluto: [['Çapı', '2.377 km, Ay\'dan küçük'], ['Yılı', '248 Dünya yılı'], ['Günü', '6,4 Dünya günü'], ['Yüzey sıcaklığı', 'yaklaşık -230 °C'], ['Uydusu', '5; en büyüğü Charon'], ['30 kilo gelen biri', 'orada 2 kilo gelir']],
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

// tek ses ögesi: iPad'de Safari çalma iznini ögeye verir, ilk dokunuşta açılan izin turda ve fotoğraflarda da sürer
const cal = typeof Audio === 'undefined' ? null : new Audio(); let calan = false, sira = 0, acik = true;
if (cal) for (const o of ['pointerup', 'click']) addEventListener(o, () => { if (!calan) cal.play().catch(() => {}); }, { once: true, capture: true });
export const sesAcik = () => acik;
export function sesAyarla(a) { acik = a; if (!a) sus(); }
export function sus() { sira++; calan = false; cal.pause(); }
/** çalan anlatım bitti mi (ses kapalıysa ya da çalınamadıysa hep bitmiş sayılır) */
export const sesBitti = () => !calan || cal.ended || !!cal.error;
export function anlat(id) {
  if (!id) return; sus(); if (!acik) return;
  const n = sira; calan = true; cal.src = 'ses/' + id.replace(':', '-') + '.mp3';
  cal.play().catch(() => { if (n === sira) calan = false; /* bu cisim için ses yok: yazısı panelde */ });
}
