// Gök hesabı. Dünya: x doğu, y yukarı, -z kuzey (gökyüzü grubu ayrıca "kuzey" açısıyla odaya oturtulur).
// Hesap motoru Astronomy Engine (MIT). Yıldızlar J2000'de durur, yalnız grubun matrisi döner; böylece zaman akıcı kayar.
import * as THREE from 'three';
const A = window.Astronomy;
const D = Math.PI / 180;

export const GEZEGENLER = [
  { id: 'Sun', ad: 'Güneş', renk: '#ffd84a', boy: 5 },
  { id: 'Moon', ad: 'Ay', renk: '#f4f1e6', boy: 3 },
  { id: 'Mercury', ad: 'Merkür', renk: '#d8c6b2', boy: 1.0 },
  { id: 'Venus', ad: 'Venüs', renk: '#fff6d8', boy: 1.7 },
  { id: 'Mars', ad: 'Mars', renk: '#ff7a4d', boy: 1.3 },
  { id: 'Jupiter', ad: 'Jüpiter', renk: '#f2d6b0', boy: 1.6 },
  { id: 'Saturn', ad: 'Satürn', renk: '#ecd9a0', boy: 1.5 },
  { id: 'Uranus', ad: 'Uranüs', renk: '#a9e6ef', boy: 0.8 },
  { id: 'Neptune', ad: 'Neptün', renk: '#7fa2ff', boy: 0.8 },
];

export function birim(ra, dec) {
  const c = Math.cos(dec * D);
  return new THREE.Vector3(c * Math.cos(ra * D), c * Math.sin(ra * D), Math.sin(dec * D));
}

export class Gok {
  constructor() {
    this.yer = { enlem: 39.93, boylam: 32.86, ad: 'Ankara' };
    this.kayma = 0;           // gösterilen zaman - gerçek zaman (ms)
    this.matris = new THREE.Matrix4();   // J2000 -> dünya (kuzey düzeltmesiz)
    this.cisim = new Map();
  }
  get tarih() { return new Date(Date.now() + this.kayma); }

  async yukle() {
    const al = async (ad) => {
      const c = await fetch('veri/' + ad + '.json');
      if (!c.ok) throw new Error(ad + ' yüklenemedi');
      return c.json();
    };
    const [y, t, s, d] = await Promise.all(['yildizlar', 'takimyildizlar', 'samanyolu', 'derin'].map(al));
    this.yildiz = y.y; this.takim = t; this.samanyolu = s; this.derin = d;
    t.find((k) => k.id === 'Ser').la = 'Serpens';   // veride yalnız kuyruk yarısının adı var
    this.takimAd = new Map(t.map((k) => [k.id, k]));
  }

  hesapla() {
    const tarih = this.tarih, t = A.MakeTime(tarih);
    const o = new A.Observer(this.yer.enlem, this.yer.boylam, 0);
    const r = A.Rotation_EQJ_HOR(t, o);
    // motorun yatay çerçevesi: x kuzey, y batı, z tepe -> dünya (doğu, yukarı, -kuzey) = (-y, z, -x)
    const s = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => A.RotateVector(r, new A.Vector(e[0], e[1], e[2], t)));
    this.matris.set(
      -s[0].y, -s[1].y, -s[2].y, 0,
      s[0].z, s[1].z, s[2].z, 0,
      -s[0].x, -s[1].x, -s[2].x, 0,
      0, 0, 0, 1);
    for (const g of GEZEGENLER) {
      const eq = A.Equator(g.id, t, o, true, true);
      const h = A.Horizon(t, o, eq.ra, eq.dec, 'normal');
      const c = Math.cos(h.altitude * D);
      let k = this.cisim.get(g.id);
      if (!k) this.cisim.set(g.id, (k = { ...g, yon: new THREE.Vector3() }));
      k.az = h.azimuth; k.alt = h.altitude; k.uzaklik = eq.dist * 149597870.7;
      k.yon.set(c * Math.sin(h.azimuth * D), Math.sin(h.altitude * D), -c * Math.cos(h.azimuth * D));
    }
  }

  /** Dünya yönü (kuzey düzeltmesiz) -> takımyıldız kısaltması (IAU sınırları). */
  takimBul(yon) {
    const v = yon.clone().applyMatrix4(this.matris.clone().invert());
    const ra = ((Math.atan2(v.y, v.x) / D + 360) % 360) / 15;
    return A.Constellation(ra, Math.asin(THREE.MathUtils.clamp(v.z, -1, 1)) / D).symbol;
  }

  /** Satürn'ün o günkü halka eğikliği (derece): Dünya'dan bakışla. */
  halkaEgimi() { return A.Illumination('Saturn', A.MakeTime(this.tarih)).ring_tilt; }

  dogusBatis(id) {
    const o = new A.Observer(this.yer.enlem, this.yer.boylam, 0), t = A.MakeTime(this.tarih);
    const d = A.SearchRiseSet(id, o, +1, t, 1.1), b = A.SearchRiseSet(id, o, -1, t, 1.1);
    return { dogus: d?.date, batis: b?.date };
  }
}

export const yonAdi = (az) => ['kuzey', 'kuzeydoğu', 'doğu', 'güneydoğu', 'güney', 'güneybatı', 'batı', 'kuzeybatı'][Math.round(az / 45) % 8];
