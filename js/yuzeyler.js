// Ay ve Mars: görüntü katmanları, yükseklik kaynakları, gezilecek yerler.
const TREK = (g, k, u = 'jpg') => (z, x, y) => `https://trek.nasa.gov/tiles/${g}/EQ/${k}/1.0.0/default/default028mm/${z}/${y}/${x}.${u}`;
export const CISIM = {
  Moon: { ad: 'Ay', R: 1737400, cekim: 1.62, zemin: 'ay', zEn: 20, enUst: 6e6, tas: 1, tasRenk: [1.5, 1.5, 1.49], gunAz: 95, gunYk: 22, katman: [
    { k: 'kag', u: TREK('Moon', 'Kaguya_TCortho_Mosaic_Global_4096ppd', 'png'), z0: 9, z1: 10 },
    { k: 'wac', u: TREK('Moon', 'LRO_WAC_Mosaic_Global_303ppd_v02'), z0: 7, z1: 8, delik: false } ] },
  Mars: { ad: 'Mars', R: 3396190, cekim: 3.71, zemin: 'mars', zEn: 21, enUst: 1.1e7, tas: 1.4, tasRenk: [1.02, 1.02, 1.08], gunAz: 230, gunYk: 42, katman: [
    { k: 'ctx', u: (z, x, y) => `https://astro.arcgis.com/arcgis/rest/services/OnMars/CTX1/MapServer/tile/${z}/${y}/${x}`, tam: true, z0: 6, z1: 12, kz: 2.2 } ] },
};
CISIM.Moon.ilk = { la: 8, lo: 12, h: 1.4e6 }; CISIM.Mars.ilk = { la: -6, lo: -72, h: 2.6e6 };
Object.assign(CISIM.Moon, {
  metin: 'Ay\'ın gerçek yüzeyi: tepeler ve kraterler lazerle ölçülmüş, görüntüler uydulardan. Yerde yürü, zıpla, gösterdiğin yere git. Ayağının dibindeki küçük taşlar ve çukurlar temsilidir.',
  metinE: 'Ay\'ın gerçek yüzeyi: tepeler ve kraterler lazerle ölçülmüş, görüntüler uydulardan. Sürükleyerek bak, dokunduğun yere git. Yakındaki küçük taşlar ve çukurlar temsilidir.',
  kaynak: 'Görüntü: NASA/GSFC/Arizona State University (LROC), JAXA/SELENE (Kaguya), NASA Moon Trek, USGS · Yükseklik: LOLA, Kaguya, LROC NAC' });
Object.assign(CISIM.Mars, {
  metin: 'Mars\'ın gerçek yüzeyi: dağlar ve kanyonlar uydulardan ölçülmüş, görüntüler de uydulardan. Yerde yürü, zıpla, gösterdiğin yere git. Ayağının dibindeki küçük taşlar ve kum dalgaları temsilidir.',
  metinE: 'Mars\'ın gerçek yüzeyi: dağlar ve kanyonlar uydulardan ölçülmüş, görüntüler de uydulardan. Sürükleyerek bak, dokunduğun yere git. Yakındaki küçük taşlar ve kum dalgaları temsilidir.',
  kaynak: 'Görüntü: NASA/JPL-Caltech/University of Arizona (HiRISE), NASA/JPL/MSSS/The Murray Lab (CTX), USGS (Viking) · Yükseklik: MOLA, ESA/DLR/FU Berlin (HRSC), HiRISE, CTX' });
