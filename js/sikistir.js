// Görüntüyü ekran kartının doğrudan okuduğu biçime sıkıştırır (piksel başına yarım bayt; ham hâli dört bayt).
// Küçültülmüş kademeler de burada hazırlanır: çizim sırasında ne açma ne küçültme işi kalır, gözlükte kare takılmaz.
// etc: Quest, Android, iPad (ETC1 blokları ETC2 olarak da geçerli) · dxt: masaüstü ekran kartları
const TABLO = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];

const KUCUK = Int32Array.from(TABLO, (t) => t[0]), BUYUK = Int32Array.from(TABLO, (t) => t[1]);

/** px: RGBA, en x boy. 4x4 blokları sırayla f(blok, no) ile dolaşır; kenarda son piksel yinelenir. */
function bloklar(px, en, boy, f) {
  const b = new Uint8Array(48), bx = Math.max(1, (en + 3) >> 2), by = Math.max(1, (boy + 3) >> 2); let no = 0;
  for (let y = 0; y < by; y++) for (let x = 0; x < bx; x++) {
    for (let j = 0, k = 0; j < 4; j++) { const s = Math.min(boy - 1, y * 4 + j) * en; for (let i = 0; i < 4; i++) { const q = (s + Math.min(en - 1, x * 4 + i)) * 4; b[k++] = px[q]; b[k++] = px[q + 1]; b[k++] = px[q + 2]; } }
    f(b, no++);
  }
  return no;
}
const blokSay = (en, boy) => Math.max(1, (en + 3) >> 2) * Math.max(1, (boy + 3) >> 2);
// her alt bloğun pikselleri: [yan yana sol, sağ], [üst, alt]
const ALT = [[[], []], [[], []]]; for (let i = 0; i < 16; i++) { ALT[0][(i & 3) >> 1].push(i); ALT[1][i >> 3].push(i); }
const SIRA = Array.from({ length: 16 }, (_, i) => (i & 3) * 4 + (i >> 2));   // piksel dizini sütun sütun ilerler

const _t = new Float64Array(12), _f = new Int32Array(8);
let _tablo = 0;
/** alt bloğun parlaklık farklarına en uygun tablo; dönen değer hata, seçilen tablo _tablo'da */
function tabloSec(b, alt, r, g, bl) {
  let ust = 0; for (let k = 0; k < 8; k++) { const i = alt[k] * 3, d = b[i] - r + b[i + 1] - g + b[i + 2] - bl; _f[k] = (d < 0 ? -d : d) / 3; if (_f[k] > ust) ust = _f[k]; }
  // en büyük farka yakın üç tablo yeter; hepsini denemek iki kat zaman alıp gözle görülür bir şey katmıyor
  let en = Infinity, t = 0; while (t < 7 && BUYUK[t] < ust * 0.62) t++;
  for (const son = Math.min(8, t + 3); t < son; t++) {
    const a = KUCUK[t], c = BUYUK[t]; let h = 0;
    for (let k = 0; k < 8; k++) { const p = _f[k] - a, q = _f[k] - c, u = p * p, v = q * q; h += u < v ? u : v; }
    if (h < en) { en = h; _tablo = t; }
  }
  return en;
}
export function etc(px, en, boy) {
  const o = new Uint8Array(blokSay(en, boy) * 8), c = [0, 0, 0, 0, 0, 0], kod = [0, 0, 0, 0, 0, 0];
  bloklar(px, en, boy, (b, no) => {
    // hangi bölünmede iki yarı kendi içinde daha düzgün?
    let don = 0, iyi = -1;
    for (let d = 0; d < 2; d++) { let s = 0; for (let y = 0; y < 2; y++) { const a = ALT[d][y]; let r = 0, g = 0, bl = 0; for (let k = 0; k < 8; k++) { const i = a[k] * 3; r += b[i]; g += b[i + 1]; bl += b[i + 2]; } const q = (d * 2 + y) * 3; _t[q] = r / 8; _t[q + 1] = g / 8; _t[q + 2] = bl / 8; s += r * r + g * g + bl * bl; } if (s > iyi) { iyi = s; don = d; } }
    const m = don * 6; let fark = true;
    for (let i = 0; i < 3; i++) { kod[i] = Math.round((_t[m + i] * 31) / 255); kod[i + 3] = Math.round((_t[m + i + 3] * 31) / 255); const d = kod[i + 3] - kod[i]; if (d < -4 || d > 3) fark = false; }
    const w = no * 8;
    if (fark) for (let i = 0; i < 3; i++) { o[w + i] = (kod[i] << 3) | ((kod[i + 3] - kod[i]) & 7); c[i] = (kod[i] << 3) | (kod[i] >> 2); c[i + 3] = (kod[i + 3] << 3) | (kod[i + 3] >> 2); }
    else for (let i = 0; i < 3; i++) { const p = Math.round((_t[m + i] * 15) / 255), q = Math.round((_t[m + i + 3] * 15) / 255); o[w + i] = (p << 4) | q; c[i] = p * 17; c[i + 3] = q * 17; }
    let ust = 0, alt = 0, bas = (fark ? 2 : 0) | don;
    for (let y = 0; y < 2; y++) {
      const a = ALT[don][y], r = c[y * 3], g = c[y * 3 + 1], bl = c[y * 3 + 2]; tabloSec(b, a, r, g, bl); const [kucuk, buyuk] = TABLO[_tablo], esik = (kucuk + buyuk) / 2; bas |= _tablo << (y ? 2 : 5);
      for (let k = 0; k < 8; k++) { const i = a[k], d = (b[i * 3] - r + b[i * 3 + 1] - g + b[i * 3 + 2] - bl) / 3, s = SIRA[i]; if (d < 0) ust |= 1 << s; if ((d < 0 ? -d : d) > esik) alt |= 1 << s; }
    }
    o[w + 3] = bas; o[w + 4] = ust >> 8; o[w + 5] = ust & 255; o[w + 6] = alt >> 8; o[w + 7] = alt & 255;
  });
  return o;
}
export function dxt(px, en, boy) {
  const o = new Uint8Array(blokSay(en, boy) * 8), k565 = (r, g, b) => (Math.round((r * 31) / 255) << 11) | (Math.round((g * 63) / 255) << 5) | Math.round((b * 31) / 255);
  bloklar(px, en, boy, (b, no) => {
    let r = 0, g = 0, l = 0; for (let i = 0; i < 48; i += 3) { r += b[i]; g += b[i + 1]; l += b[i + 2]; } r /= 16; g /= 16; l /= 16;
    // renklerin en çok yayıldığı doğrultu (kuvvet yineleme), uçlar bu doğrultudaki en uzak iki renk
    let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let i = 0; i < 48; i += 3) { const p = b[i] - r, q = b[i + 1] - g, s = b[i + 2] - l; rr += p * p; rg += p * q; rb += p * s; gg += q * q; gb += q * s; bb += s * s; }
    let x = 1, y = 1, z = 1; for (let i = 0; i < 4; i++) { const p = rr * x + rg * y + rb * z, q = rg * x + gg * y + gb * z, s = rb * x + gb * y + bb * z, u = Math.max(Math.abs(p), Math.abs(q), Math.abs(s)) || 1; x = p / u; y = q / u; z = s / u; }
    let a = Infinity, c = -Infinity, ia = 0, ic = 0; for (let i = 0; i < 48; i += 3) { const d = b[i] * x + b[i + 1] * y + b[i + 2] * z; if (d < a) { a = d; ia = i; } if (d > c) { c = d; ic = i; } }
    let p = k565(b[ic], b[ic + 1], b[ic + 2]), q = k565(b[ia], b[ia + 1], b[ia + 2]), w = no * 8, dz = 0, ters = p < q; if (ters) [p, q] = [q, p];
    const ac = (v) => [((v >> 11) * 255) / 31, (((v >> 5) & 63) * 255) / 63, ((v & 31) * 255) / 31];
    if (p !== q) { const A = ac(p), B = ac(q), ex = A[0] - B[0], ey = A[1] - B[1], ez = A[2] - B[2], n = ex * ex + ey * ey + ez * ez; for (let i = 15; i >= 0; i--) { const t = ((b[i * 3] - B[0]) * ex + (b[i * 3 + 1] - B[1]) * ey + (b[i * 3 + 2] - B[2]) * ez) / n; dz = (dz * 4 + (t > 0.8333 ? 0 : t > 0.5 ? 2 : t > 0.1667 ? 3 : 1)) >>> 0; } }
    o[w] = p & 255; o[w + 1] = p >> 8; o[w + 2] = q & 255; o[w + 3] = q >> 8; o[w + 4] = dz & 255; o[w + 5] = (dz >>> 8) & 255; o[w + 6] = (dz >>> 16) & 255; o[w + 7] = dz >>> 24;
  });
  return o;
}
/** Yarı boya indirir (2x2 ortalama). */
function yari(px, en, boy) {
  const E = Math.max(1, en >> 1), B = Math.max(1, boy >> 1), o = new Uint8ClampedArray(E * B * 4), sx = en > 1 ? 4 : 0, sy = boy > 1 ? en * 4 : 0;
  for (let y = 0; y < B; y++) for (let x = 0; x < E; x++) { const q = ((boy > 1 ? y * 2 : 0) * en + (en > 1 ? x * 2 : 0)) * 4, w = (y * E + x) * 4; for (let k = 0; k < 3; k++) o[w + k] = (px[q + k] + px[q + sx + k] + px[q + sy + k] + px[q + sx + sy + k] + 2) >> 2; o[w + 3] = 255; }
  return o;
}
/** Bütün kademeler: [{ data, width, height }]. bicim 'ham' ise yalnız ilk kademe, sıkıştırmadan. */
export function kademeler(px, en, boy, bicim) {
  if (bicim === 'ham') return [{ data: new Uint8Array(px.buffer.slice(0)), width: en, height: boy }];
  const f = bicim === 'etc' ? etc : dxt, a = [];
  for (;;) { a.push({ data: f(px, en, boy), width: en, height: boy }); if (en === 1 && boy === 1) return a; px = yari(px, en, boy); en = Math.max(1, en >> 1); boy = Math.max(1, boy >> 1); }
}
