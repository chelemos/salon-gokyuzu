# Kaynaklar ve lisanslar

| Ne | Kaynak | Lisans | Uygulamadaki dosya |
|---|---|---|---|
| Hesap motoru | Astronomy Engine, Don Cross — github.com/cosinekitty/astronomy | MIT (telif notu dosyanın başında) | `js/astronomy.browser.min.js` |
| Yıldızlar | HYG Database v4.1, astronexus — github.com/astronexus/HYG-Database | CC BY-SA 4.0 | `veri/yildizlar.json` (türetilmiş; **CC BY-SA 4.0**) |
| Takımyıldız çizgileri, ad konumları, Samanyolu | d3-celestial, Olaf Frohn — github.com/ofrohn/d3-celestial | BSD-3 | `veri/takimyildizlar.json`, `samanyolu.json` |
| Messier cisimleri | OpenNGC, Mattia Verga — github.com/mattiaverga/OpenNGC | CC BY-SA 4.0 | `veri/derin.json` (türetilmiş; **CC BY-SA 4.0**) |

Türkçe takımyıldız adları, hikâyeler (`js/hikayeler.js`) ve uygulama kodu: Salonda Gökyüzü.
Veri dosyaları `gok-kamera` projesinden alındı (`araclar/veri_hazirla.py` orada). 3B çizim: three.js r187, MIT (`lib/three-LICENSE.txt`).
Sesli anlatım (`ses/*.mp3`): Piper ile, `tr_TR-dfki-medium` Türkçe sesinden üretildi (rhasspy/piper-voices). Sesin eğitim verisi: DFKI, github.com/marytts/dfki-ot-data, **CC BY-NC-SA 4.0**; ses dosyaları da aynı lisansla, yalnız ticari olmayan kullanım içindir.
