// İspanya ve Fransa'nın kendi hava fotoğrafı: Esri'nin oradaki uydu görüntüsünden daha keskin, gölgeleri açık. Yalnız yakında (16. basamaktan sonra) kullanılır;
// kapsamadığı ya da ayrıntısız verdiği yerde Esri sürer. Türkiye'de buna denk, açık bir kaynak yok; orada Esri zaten 0,3-0,5 m.
const ES = 'https://www.ign.es/wmts/pnoa-ma?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=OI.OrthoimageCoverage&STYLE=default&FORMAT=image/jpeg&TILEMATRIXSET=GoogleMapsCompatible';
const FR = 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM';
// kaba sınırlar [enlem, boylam]: boşuna istek gitmesin diye. Sınırın dışını asıl karonun kendisi belli eder (isci.js)
const ULKE = [
  { k: 'es', u: ES, hak: 'İspanya\'da yakın görüntü: PNOA\'dan türetildi, CC BY 4.0 scne.es (renk uyarlandı)', s: [[[43.9, -9.4], [43.9, -1.75], [43.35, -1.75], [43.0, -1.3], [42.85, -0.6], [42.68, 0.1], [42.86, 0.7], [42.6, 1.4], [42.42, 1.75], [42.38, 2.6], [42.45, 3.35], [41, 2.6], [39.3, 0.1], [38.7, 0.35], [36.5, -2], [36, -5.2], [36, -6.6], [37.1, -7.42], [38.1, -7.1], [38.9, -7.05], [39.65, -7.5], [39.67, -7], [40.4, -6.8], [41, -6.9], [41.6, -6.25], [41.95, -6.6], [41.85, -8.1], [41.9, -9.1]], [[40.2, 1.1], [40.2, 4.4], [38.6, 4.4], [38.6, 1.1]], [[29.5, -18.3], [29.5, -13.3], [27.5, -13.3], [27.5, -18.3]]] },
  { k: 'fr', u: FR, hak: 'Fransa\'da yakın görüntü: © IGN, Géoplateforme, Licence Ouverte (renk uyarlandı)', s: [[[51.1, 1.7], [51.1, 2.55], [50.3, 4.1], [49.55, 5.8], [49.2, 6.7], [48.98, 8.2], [47.6, 7.55], [46.6, 6.4], [46.25, 6.1], [45.95, 7], [45.1, 6.75], [44.2, 7], [43.8, 7.55], [43, 7.3], [42.4, 3.3], [42.45, 1.95], [42.75, 0.6], [42.95, -0.7], [43.4, -1.85], [46, -2.6], [47.2, -3.6], [48, -5.3], [48.9, -4.6], [49.8, -2.1]], [[43.05, 8.5], [43.05, 9.6], [41.3, 9.6], [41.3, 8.5]]] },
];
const icinde = (s, la, lo) => { let i = false; for (let a = 0, b = s.length - 1; a < s.length; b = a++) { const [p, q] = s[a], [r, t] = s[b]; if ((p > la) !== (r > la) && lo < ((t - q) * (la - p)) / (r - p) + q) i = !i; } return i; };
/** bu noktada kullanılacak ulusal kaynak: { k, u, hak } ya da undefined */
export const ulkeAt = (la, lo) => (lo > 10 || lo < -19 || la > 52 || la < 27 ? undefined : ULKE.find((q) => q.s.some((s) => icinde(s, la, lo))));
export const ulkeKaro = (q) => (z, x, y) => `${q.u}&TILEMATRIX=${z}&TILEROW=${y}&TILECOL=${x}`;
