# Kaynaklar ve lisanslar

| Ne | Kaynak | Lisans | Uygulamadaki dosya |
|---|---|---|---|
| Hesap motoru | Astronomy Engine, Don Cross — github.com/cosinekitty/astronomy | MIT (telif notu dosyanın başında) | `js/astronomy.browser.min.js` |
| Yıldızlar | HYG Database v4.1, astronexus — github.com/astronexus/HYG-Database | CC BY-SA 4.0 | `veri/yildizlar.json` (türetilmiş; **CC BY-SA 4.0**) |
| Takımyıldız çizgileri, ad konumları, Samanyolu | d3-celestial, Olaf Frohn — github.com/ofrohn/d3-celestial | BSD-3 (tam metin: `uygulama/veri/d3-celestial-LICENSE.txt`) | `veri/takimyildizlar.json`, `samanyolu.json` |
| Messier cisimleri | OpenNGC, Mattia Verga — github.com/mattiaverga/OpenNGC | CC BY-SA 4.0 | `veri/derin.json` (türetilmiş; **CC BY-SA 4.0**) |
| Gezegen yüzeyleri | Solar System Scope, Wikimedia Commons üzerinden — solarsystemscope.com/textures | CC BY 4.0 (küçültüldü, WebP) | `gezegen/*.webp` |
| Hubble ve Webb görüntüleri | ESA/Hubble (esahubble.org) ve ESA/Webb (esawebb.org); her görüntünün hak satırı panelde ve `js/derin.js`'te yazar | CC BY 4.0 (küçültüldü) | `derin/*.webp` |
| İstasyon ve Hubble modelleri | NASA 3D Resources | NASA görsel kullanım kuralları (telifsiz; NASA onayı anlamına gelmez) | `model/*.glb` (istasyon sadeleştirildi) |
| glTF yükleyici | three.js r187 | MIT | `lib/loaders`, `lib/utils` |

İnternetten canlı gelenler (kopyaları burada tutulmaz):

| Ne | Kaynak | Lisans |
|---|---|---|
| Yakın uydu görüntüsü | Powered by [Esri](https://www.esri.com) — World Imagery. Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community | Esri kullanım koşulları; kaynak gösterilerek, ticari olmayan. Karolar kullanıcının tarayıcısından anlık istenir, sitede saklanmaz | (çevrimiçi) |
| Uzaktan uydu görüntüsü | Sentinel-2 cloudless 2020, EOX IT Services GmbH — s2maps.eu (değiştirilmiş Copernicus Sentinel verisi 2020) | **CC BY-NC-SA 4.0**, ticari olmayan |
| Yükseklik | Terrain Tiles (AWS Open Data; Mapzen, SRTM, GMTED, ETOPO1 ve ötekiler) | kaynağına göre, atıfla |
| Yollar, binalar, yer adları | © OpenStreetMap katkıcıları; OpenFreeMap, OpenMapTiles | ODbL / CC BY |
| Yer arama | Nominatim, OpenStreetMap | ODbL; en çok saniyede bir istek |
| Yörünge ögeleri | CelesTrak | serbest, sık istenmez (8 saatte bir) |

Türkçe takımyıldız adları, hikâyeler (`js/hikayeler.js`) ve uygulama kodu: Salonda Gökyüzü.
Veri dosyaları `gok-kamera` projesinden alındı (`araclar/veri_hazirla.py` orada). 3B çizim: three.js r187, MIT (`lib/three-LICENSE.txt`).
Sesli anlatım (`ses/*.mp3`): Piper ile, `tr_TR-dfki-medium` Türkçe sesinden üretildi (rhasspy/piper-voices). Sesin eğitim verisi: DFKI, github.com/marytts/dfki-ot-data, **CC BY-NC-SA 4.0**; ses dosyaları da aynı lisansla, yalnız ticari olmayan kullanım içindir.
