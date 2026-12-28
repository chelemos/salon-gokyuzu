# Kaynaklar ve lisanslar

| Ne | Kaynak | Lisans | Uygulamadaki dosya |
|---|---|---|---|
| Hesap motoru | Astronomy Engine, Don Cross — github.com/cosinekitty/astronomy | MIT (telif notu dosyanın başında) | `js/astronomy.browser.min.js` |
| Yıldızlar | HYG Database v4.1, astronexus — github.com/astronexus/HYG-Database | CC BY-SA 4.0 | `veri/yildizlar.json` (türetilmiş; **CC BY-SA 4.0**) |
| Takımyıldız çizgileri, ad konumları, Samanyolu | d3-celestial, Olaf Frohn — github.com/ofrohn/d3-celestial | BSD-3 (tam metin: `uygulama/veri/d3-celestial-LICENSE.txt`) | `veri/takimyildizlar.json`, `samanyolu.json` |
| Messier cisimleri | OpenNGC, Mattia Verga — github.com/mattiaverga/OpenNGC | CC BY-SA 4.0 | `veri/derin.json` (türetilmiş; **CC BY-SA 4.0**) |
| Gezegen yüzeyleri | Solar System Scope, Wikimedia Commons üzerinden — solarsystemscope.com/textures | CC BY 4.0 (küçültüldü, WebP) | `gezegen/*.webp` |
| Hubble ve Webb görüntüleri | ESA/Hubble (esahubble.org) ve ESA/Webb (esawebb.org); her görüntünün hak satırı panelde ve `js/derin.js`'te yazar | CC BY 4.0 (küçültüldü) | `derin/*.webp` |
| İstasyon, Hubble, Webb ve Voyager modelleri | NASA 3D Resources | NASA görsel kullanım kuralları (telifsiz; NASA onayı anlamına gelmez) | `model/*.glb` (istasyon, Webb ve Voyager sadeleştirildi) |
| Samanyolu görüntüsü | NASA/Goddard Space Flight Center Scientific Visualization Studio, Deep Star Maps 2020. Gaia DR2: ESA/Gaia/DPAC | NASA görsel kullanım kuralları | `gezegen/samanyolu.webp` (küçültüldü) |
| Uydu ve cüce gezegen yüzeyleri (İo, Europa, Ganymede, Kallisto, Enceladus, Titan, Triton, Plüton, Charon) | USGS Astrogeology Science Center haritaları; görüntüler NASA/JPL (Voyager, Galileo, Cassini), NASA/JHUAPL/SwRI (New Horizons); Triton: NASA/JPL-Caltech/LPI PIA18668 | telifsiz, kaynak gösterilerek | `gezegen/*.webp` (renklendirildi; görüntüsü olmayan bölgeler düz renkle tamamlandı) |
| glTF yükleyici | three.js r187 | MIT | `lib/loaders`, `lib/utils` |

360° fotoğraflar (`foto/*.webp`; hepsi 8192 ya da 6144 piksele küçültülüp WebP yapıldı):

| Fotoğraf | Kaynak | Lisans |
|---|---|---|
| Kolezyum, San Pietro, San Marco, Venedik'te gün batımı, Mutianyu, Xiequ Yuan, Shanghai Bund, Bellapais | [Poly Haven](https://polyhaven.com) (adıyla aranır) | CC0 |
| Paranal'da gece | M. Cabral/ESO — [eso.org](https://www.eso.org/public/images/ESO_Paranal_360_Marcio_Cabral_Chile_09-CC/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); aydınlatıldı |
| Dev teleskobun içi | ESO — eso.org | CC BY 4.0 |
| La Silla'da gece | ESO/B. Tafreshi (twanight.org) — [eso.org](https://www.eso.org/public/images/nik9850p1-cc-extended/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); yolun altı tamamlandı, aydınlatıldı |
| Notre-Dame | gadl (Flickr) — [Commons](https://commons.wikimedia.org/wiki/File:Panorama_Notre-Dame_de_Paris.jpg) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/); küçültülmüş hâli de aynı lisansla |
| Arles amfitiyatrosu | Esby — [Commons](https://commons.wikimedia.org/wiki/File:Les_ar%C3%A8nes_d%27Arles.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); küçültülmüş hâli de aynı lisansla |
| Teide | Gjacquenot — [Commons](https://commons.wikimedia.org/wiki/File:El_Teide_Tenerife_Photosphere.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); küçültülmüş hâli de aynı lisansla |
| Gullfoss | G. Edward Johnson — [Commons](https://commons.wikimedia.org/wiki/File:Gullfoss_Waterfall_Iceland_360_degree_panorama_2026-02-06_09-25-21_1.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Strokkur | G. Edward Johnson — [Commons](https://commons.wikimedia.org/wiki/File:Strokkur_Geysir_Iceland_360_degree_panorama_2026-02-06_07-59-00_1.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Mars: Jezero Krateri | NASA / JPL-Caltech / MSSS / ASU | telifsiz; göğün eksik bölümü tamamlandı |
| Ay: Apollo 12, Apollo 17 | NASA | telifsiz; ayak altı ve gök tamamlandı |

İnternetten canlı gelenler (kopyaları burada tutulmaz):

| Ne | Kaynak | Lisans |
|---|---|---|
| Yakın uydu görüntüsü | Powered by [Esri](https://www.esri.com) — World Imagery. Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community | Esri kullanım koşulları; kaynak gösterilerek, ticari olmayan. Karolar kullanıcının tarayıcısından anlık istenir, sitede saklanmaz | (çevrimiçi) |
| Uzaktan uydu görüntüsü | Sentinel-2 cloudless 2020, EOX IT Services GmbH — s2maps.eu (değiştirilmiş Copernicus Sentinel verisi 2020) | **CC BY-NC-SA 4.0**, ticari olmayan |
| Yükseklik | Terrain Tiles (AWS Open Data; Mapzen, SRTM, GMTED, ETOPO1 ve ötekiler) | kaynağına göre, atıfla |
| Yollar, binalar, yer adları | © OpenStreetMap katkıcıları; OpenFreeMap, OpenMapTiles | ODbL / CC BY |
| Yer arama | Nominatim, OpenStreetMap | ODbL; en çok saniyede bir istek |
| Yörünge ögeleri | CelesTrak | serbest, sık istenmez (8 saatte bir) |
| "Burası neresi?" yazıları, yakındaki yerler | Türkçe Vikipedi (tr.wikipedia.org), yazarları maddenin geçmişinde | CC BY-SA 4.0; fotoğrafın sahibi ve lisansı panelde yazar |
| Hava, saat farkı, bulutluluk | [Open-Meteo.com](https://open-meteo.com) | CC BY 4.0; ticari olmayan |

Türkçe takımyıldız adları, hikâyeler (`js/hikayeler.js`) ve uygulama kodu: Salonda Gökyüzü.
Veri dosyaları `gok-kamera` projesinden alındı (`araclar/veri_hazirla.py` orada). 3B çizim: three.js r187, MIT (`lib/three-LICENSE.txt`).
Sesli anlatım (`ses/*.mp3`): Piper ile, `tr_TR-dfki-medium` Türkçe sesinden üretildi (rhasspy/piper-voices). Sesin eğitim verisi: DFKI, github.com/marytts/dfki-ot-data, **CC BY-NC-SA 4.0**; ses dosyaları da aynı lisansla, yalnız ticari olmayan kullanım içindir.
