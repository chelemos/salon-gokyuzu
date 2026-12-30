# Kaynaklar ve lisanslar

İletişim, hata bildirimi / contact: https://github.com/chelemos/salon-gokyuzu/issues

| Ne | Kaynak | Lisans | Uygulamadaki dosya |
|---|---|---|---|
| Hesap motoru | Astronomy Engine, Don Cross — github.com/cosinekitty/astronomy | MIT (telif notu dosyanın başında) | `js/astronomy.browser.min.js` |
| Yıldızlar | HYG Database v4.1, astronexus — github.com/astronexus/HYG-Database | CC BY-SA 4.0 | `veri/yildizlar.json`, `veri/sonuk.bin` (türetilmiş; **CC BY-SA 4.0**) |
| Takımyıldız çizgileri, ad konumları, Samanyolu | d3-celestial, Olaf Frohn — github.com/ofrohn/d3-celestial | BSD-3 (tam metin: `uygulama/veri/d3-celestial-LICENSE.txt`) | `veri/takimyildizlar.json`, `samanyolu.json` |
| Messier cisimleri | OpenNGC, Mattia Verga — github.com/mattiaverga/OpenNGC | CC BY-SA 4.0 | `veri/derin.json` (türetilmiş; **CC BY-SA 4.0**) |
| Merkür, Venüs, Dünya, Mars yüzeyleri | Solar System Scope, Wikimedia Commons üzerinden — [solarsystemscope.com/textures](https://www.solarsystemscope.com/textures/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); küçültüldü, WebP | `gezegen/merkur*`, `venus*`, `dunya*`, `mars*` (Merkür, Dünya, Mars 8192 piksel) |
| Uranüs, Neptün | Solar System Scope — aynı adres | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | `gezegen/uranus.webp`, `neptun.webp` |
| Ay yüzeyi | NASA's Scientific Visualization Studio, [CGI Moon Kit](https://svs.gsfc.nasa.gov/4720) (LRO: LROC, LOLA) | telifsiz, kaynak gösterilerek | `gezegen/ay*` |
| Jüpiter yüzeyi | NASA / JPL-Caltech / SSI / Southwest Research Institute / Malin Space Science Systems / Italian Space Agency (ASI) / Italian National Institute for Astrophysics (INAF) / JIRAM / Björn Jónsson — [planetary.org](https://www.planetary.org/space-images/merged-cassini-and-juno) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/); küçültüldü, tonu değiştirildi | `gezegen/jupiter*` |
| Satürn'ün halkaları | Renk: NASA/JPL/Space Science Institute, Cassini ([PIA11142](https://photojournal.jpl.nasa.gov/catalog/PIA11142), [PIA08389](https://photojournal.jpl.nasa.gov/catalog/PIA08389)). Saydamlık: Cassini UVIS yıldız örtmesi ölçümü, NASA PDS Ring-Moon Systems Node | telifsiz, kaynak gösterilerek | `gezegen/halka.bin` (yarıçapa oturtuldu) |
| Satürn'ün küresi | Li, Liming (2023), Cassini ISS Global Maps of Jupiter and Saturn Bundle, NASA PDS, [doi.org/10.17189/rkkb-6y30](https://doi.org/10.17189/rkkb-6y30) | telifsiz, kaynak gösterilerek | `gezegen/saturn*` (halkanın örttüğü kuşak ve kutuplar çevredeki renkle tamamlandı, kuşaklar belirginleştirildi) |
| Güneş | Courtesy of NASA/SDO and the AIA, EVE, and HMI science teams; NASA's Scientific Visualization Studio ([30362](https://svs.gsfc.nasa.gov/30362)) | telifsiz, kaynak gösterilerek | `gezegen/gunes*` (morötesi, 304 Å; kutuplar yumuşatıldı) |
| Yüzey kabartmaları | Ay: LOLA, NASA/GSFC (CGI Moon Kit). Mars: MOLA, NASA/MGS, PDS Geosciences Node. Merkür: MESSENGER, NASA/JHUAPL/Carnegie, USGS Astrogeology. Charon: New Horizons, NASA/JHUAPL/SwRI/LPI, USGS Astrogeology | telifsiz, kaynak gösterilerek | `gezegen/*-egim.webp` (yükseklikten eğim hesaplandı) |
| Hubble ve Webb görüntüleri | ESA/Hubble (esahubble.org) ve ESA/Webb (esawebb.org); her görüntünün hak satırı panelde ve `js/derin.js`'te yazar | CC BY 4.0 (en çok 4096 piksele küçültüldü) | `derin/` |
| İstasyon, Hubble, Webb ve Voyager modelleri | NASA 3D Resources | NASA görsel kullanım kuralları (telifsiz; NASA onayı anlamına gelmez) | `model/*.glb` (istasyon, Webb ve Voyager sadeleştirildi) |
| Samanyolu görüntüsü | NASA/Goddard Space Flight Center Scientific Visualization Studio, Deep Star Maps 2020. Gaia DR2: ESA/Gaia/DPAC | NASA görsel kullanım kuralları | `gezegen/samanyolu.webp`, `gezegen/samanyolu-8k/` (tonu değiştirildi) |
| Uydu ve cüce gezegen yüzeyleri (İo, Europa, Ganymede, Kallisto, Enceladus, Titan, Triton, Plüton, Charon) | USGS Astrogeology Science Center haritaları; görüntüler NASA/JPL (Voyager, Galileo, Cassini), NASA/JHUAPL/SwRI (New Horizons); Triton: NASA/JPL-Caltech/LPI PIA18668 | telifsiz, kaynak gösterilerek | `gezegen/io*`, `europa*`, `ganymede*`, `callisto*`, `enceladus*`, `titan*`, `triton*`, `pluto*`, `charon*` (renklendirildi; görüntüsü olmayan bölgeler çevredeki tonla tamamlandı) |
| glTF yükleyici | three.js r187 | MIT | `lib/loaders`, `lib/utils` |

360° fotoğraflar (`foto/`; 39 tane, genişlikleri en az 4096, çoğunun 8192 piksel; küçültülüp WebP yapıldı):

| Fotoğraf | Kaynak | Lisans |
|---|---|---|
| Kolezyum, San Pietro, San Marco, Venedik'te gün batımı, Mutianyu, Xiequ Yuan, Shanghai Bund, Bellapais, Whale Skeleton, Hall Of Finfish, Hall Of Mammals, Kourion Ancient Amphitheater, Castel St Angelo Roof, Table Mountain 1, Ninomaru Teien, Leadenhall Market, Tears Of Steel Bridge, Vignaioli, Rogland Clear Night | [Poly Haven](https://polyhaven.com) (adıyla aranır) | CC0 |
| Paranal'da gece | M. Cabral/ESO — [eso.org](https://www.eso.org/public/images/ESO_Paranal_360_Marcio_Cabral_Chile_09-CC/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); aydınlatıldı |
| Dev teleskobun içi | ESO — eso.org | CC BY 4.0 |
| La Silla'da gece | ESO/B. Tafreshi (twanight.org) — [eso.org](https://www.eso.org/public/images/nik9850p1-cc-extended/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); yolun altı tamamlandı, aydınlatıldı |
| Notre-Dame | gadl (Flickr) — [Commons](https://commons.wikimedia.org/wiki/File:Panorama_Notre-Dame_de_Paris.jpg) | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/); küçültülmüş hâli de aynı lisansla |
| Arles amfitiyatrosu | Esby — [Commons](https://commons.wikimedia.org/wiki/File:Les_ar%C3%A8nes_d%27Arles.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); küçültülmüş hâli de aynı lisansla |
| Teide | Gjacquenot — [Commons](https://commons.wikimedia.org/wiki/File:El_Teide_Tenerife_Photosphere.jpg) | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); küçültülmüş hâli de aynı lisansla |
| Gullfoss | G. Edward Johnson — [Commons](https://commons.wikimedia.org/wiki/File:Gullfoss_Waterfall_Iceland_360_degree_panorama_2026-02-06_09-25-21_1.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Strokkur | G. Edward Johnson — [Commons](https://commons.wikimedia.org/wiki/File:Strokkur_Geysir_Iceland_360_degree_panorama_2026-02-06_07-59-00_1.jpg) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Paranal'da gün batımı | M. Cabral/ESO — [eso.org](https://www.eso.org/public/images/ESO_Paranal_360_Marcio_Cabral_Chile_06-CC/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Çöldeki havuzlu bahçe | M. Cabral/ESO — [eso.org](https://www.eso.org/public/images/ESO_Hotel_Paranal_360_Marcio_Cabral_Chile_02-CC/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| ALMA'nın dev çanakları | F. Char/ESO — [eso.org](https://www.eso.org/public/images/alma-01-12k-cc/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Güney Kutbu'nda gece | NOIRLab/NSF/AURA — [noirlab.edu](https://noirlab.edu/public/images/Pano3-2017Aug14-South-Pole-360-DrMichalik-CC3/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Ay tutulması gecesi | CTIO/NOIRLab/NSF/AURA/P. Horálek (Institute of Physics in Opava) — [noirlab.edu](https://noirlab.edu/public/images/iotw2512d/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Hawaii: Maunakea | International Gemini Observatory/NOIRLab/NSF/AURA/ T. Slovinský — [noirlab.edu](https://noirlab.edu/public/images/Gemini_North_360_Sunset4-CC/) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Ardanuç kanyonu, Beyazıt Meydanı, Kapalıçarşı | p20r4h08zu8 — [Panoramax](https://panoramax.fr) | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); küçültülmüş hâli de aynı lisansla; Kapalıçarşı'da bir yüz bulanıklaştırıldı |
| Mars: Jezero Krateri | NASA / JPL-Caltech / MSSS / ASU | telifsiz; göğün eksik bölümü tamamlandı |
| Ay: Apollo 12, Apollo 17 | NASA | telifsiz; ayak altı ve gök tamamlandı |

İnternetten canlı gelenler (kopyaları burada tutulmaz):

| Ne | Kaynak | Lisans |
|---|---|---|
| Yakın uydu görüntüsü | Powered by [Esri](https://www.esri.com) — World Imagery. Source: Esri, Vantor, Earthstar Geographics, and the GIS User Community | Esri kullanım koşulları; kaynak gösterilerek, ticari olmayan. Karolar kullanıcının tarayıcısından anlık istenir, sitede saklanmaz | (çevrimiçi) |
| Uzaktan uydu görüntüsü | Sentinel-2 cloudless 2020, EOX IT Services GmbH — s2maps.eu (değiştirilmiş Copernicus Sentinel verisi 2020) | **CC BY-NC-SA 4.0**, ticari olmayan |
| Yükseklik | [Mapterhorn](https://mapterhorn.com/attribution); Türkiye'de Copernicus GLO-30: produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. Yanıt vermezse Terrain Tiles (AWS Open Data; Mapzen, SRTM, GMTED, ETOPO1 ve ötekiler) | kaynağına göre, atıfla; kent içindeki bina kabarıklıkları tarayıcıda yumuşatılır |
| OpenStreetMap'te çizilmemiş binalar | [Overture Maps Foundation](https://overturemaps.org), overturemaps.org; Microsoft ML Buildings | ODbL |
| Araba, bisiklet, yaya yolu ve süresi | © OpenStreetMap katkıcıları; hesap [Valhalla](https://valhalla.github.io/valhalla/) ve [OSRM](https://project-osrm.org), [FOSSGIS](https://www.fossgis.de) sunucuları. Haritadaki yanlış: [openstreetmap.org/fixthemap](https://www.openstreetmap.org/fixthemap) | ODbL; yalnız kullanıcı isteyince, dakikada en çok 10 istek. Süreler trafiksizdir |
| Yollar, binalar, yer adları | © OpenStreetMap katkıcıları; OpenFreeMap, OpenMapTiles | ODbL / CC BY |
| Yer arama, çevrede bulma | [Photon](https://photon.komoot.io) (komoot) ve [Nominatim](https://nominatim.org); © OpenStreetMap katkıcıları | ODbL; Nominatim'e en çok saniyede bir istek |
| Sokak görünümü | [Panoramax](https://panoramax.fr) katkıcıları; her fotoğrafın çekeni ve lisansı panelde yazar | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) ya da panelde yazan açık lisans |
| Dünya'nın dünkü görüntüsü | We acknowledge the use of imagery provided by services from [NASA's Global Imagery Browse Services (GIBS)](https://www.earthdata.nasa.gov/engage/open-data-services-software/earthdata-developer-portal/gibs-api), part of NASA's Earth Science Data and Information System (ESDIS); NOAA-20 / VIIRS | serbest, kaynak gösterilerek |
| Yörünge ögeleri | CelesTrak | serbest, sık istenmez (8 saatte bir) |
| "Burası neresi?" yazıları, yakındaki yerler | Türkçe Vikipedi (tr.wikipedia.org), yazarları maddenin geçmişinde | CC BY-SA 4.0; fotoğrafın sahibi ve lisansı panelde yazar |
| Hava, saat farkı, bulutluluk | [Open-Meteo.com](https://open-meteo.com) | CC BY 4.0; ticari olmayan |

Türkçe takımyıldız adları, hikâyeler (`js/hikayeler.js`) ve uygulama kodu: Salonda Gökyüzü.
Veri dosyaları `gok-kamera` projesinden alındı (`araclar/veri_hazirla.py` orada). 3B çizim: three.js r187, MIT (`lib/three-LICENSE.txt`).
Sesli anlatım (`ses/*.mp3`): Piper ile, `tr_TR-dfki-medium` Türkçe sesinden üretildi (rhasspy/piper-voices). Sesin eğitim verisi: DFKI, github.com/marytts/dfki-ot-data, **CC BY-NC-SA 4.0**; ses dosyaları da aynı lisansla, yalnız ticari olmayan kullanım içindir.
