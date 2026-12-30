// Görüntüyü ekran kartının doğrudan okuduğu biçime sıkıştırır (piksel başına bir ya da yarım bayt; ham hâli dört bayt).
// Küçültülmüş kademeler de burada hazırlanır: çizim sırasında ne açma ne küçültme işi kalır, gözlükte kare takılmaz.
// astc: Quest 3, iPad, yeni telefonlar · bc7: masaüstü · bunlar yoksa etc (ETC1 blokları ETC2 olarak da geçerli) ya da dxt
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
// ---- Yüksek kalite (piksel başına bir bayt): her blokta iki tam renk ve aralarında 16 basamak. ETC'nin attığı renk ayrıntısı kalır, hata dörtte bire iner.
// astc: Quest 3, iPad, S23+. Tek düzen: 4x4 ağırlık, 16 basamak, uçlar RGB ve 192 basamak (17 + 46 + 64 = 127 bit) · bc7: masaüstü, 6. düzen
const AC192 = new Uint8Array(192), KAP192 = new Uint8Array(256), TERS4 = Uint8Array.from({ length: 16 }, (_, w) => ((w & 1) << 3) | ((w & 2) << 1) | ((w & 4) >> 1) | (w >> 3)), UCLU = new Uint8Array(243);
{
  for (let v = 0; v < 192; v++) { const m = v & 63, A = m & 1 ? 511 : 0, B = ((m >> 1) << 4) | (m >> 5), T = ((v >> 6) * 5 + B) ^ A; AC192[v] = (A & 128) | (T >> 2); }
  for (let c = 0; c < 256; c++) { let en = 999; for (let v = 0; v < 192; v++) { const d = Math.abs(AC192[v] - c); if (d < en) { en = d; KAP192[c] = v; } } }
  // beş üçlü basamak sekiz bitte: belirtimdeki çözümün tersi tabloda
  for (let T = 255; T >= 0; T--) {
    let C, a, b, c, d, e; if (((T >> 2) & 7) === 7) { C = ((T >> 5) << 2) | (T & 3); d = e = 2; } else { C = T & 31; if (((T >> 5) & 3) === 3) { e = 2; d = T >> 7; } else { e = T >> 7; d = (T >> 5) & 3; } }
    if ((C & 3) === 3) { c = 2; b = C >> 4; a = ((C >> 3) & 1) * 2 | ((C >> 2) & 1 & ~(C >> 3)); } else if (((C >> 2) & 3) === 3) { c = 2; b = 2; a = C & 3; } else { c = C >> 4; b = (C >> 2) & 3; a = ((C >> 1) & 1) * 2 | (C & 1 & ~(C >> 1)); }
    UCLU[a + b * 3 + c * 9 + d * 27 + e * 81] = T;
  }
}
// ac: basamak -> renk, kap: renk -> basamak, ag: ağırlıklar (64'te)
const ASTC = { ac: AC192, kap: KAP192, ag: Uint8Array.from({ length: 16 }, (_, w) => { const q = (w << 2) | (w >> 2); return q > 32 ? q + 1 : q; }) };
const BC7 = { ac: Uint8Array.from({ length: 128 }, (_, v) => v * 2 + 1), kap: Uint8Array.from({ length: 256 }, (_, c) => c >> 1), ag: Uint8Array.of(0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64) };
const _u = new Float64Array(6), _k = new Uint8Array(6), _k2 = new Uint8Array(6), _w = new Uint8Array(16), _w2 = new Uint8Array(16), _s = new Uint32Array(4);
/** Uçları basamağa oturtur, her piksele en yakın ağırlığı seçer; dönen değer hata karesi */
function ucDene(D, b, u, kod, w) {
  const { ac, kap, ag } = D; for (let i = 0; i < 6; i++) { const v = u[i]; kod[i] = kap[v <= 0 ? 0 : v >= 255 ? 255 : (v + 0.5) | 0]; }
  const r = ac[kod[0]], g = ac[kod[1]], l = ac[kod[2]], x = ac[kod[3]] - r, y = ac[kod[4]] - g, z = ac[kod[5]] - l, n = x * x + y * y + z * z, c = n ? 15 / n : 0; let h = 0;
  for (let i = 0, k = 0; i < 16; i++, k += 3) {
    const p = b[k] - r, q = b[k + 1] - g, s = b[k + 2] - l; let t = ((p * x + q * y + s * z) * c + 0.5) | 0; if (t < 0) t = 0; else if (t > 15) t = 15; w[i] = t;
    const a = ag[t] / 64, d = p - x * a, e = q - y * a, f = s - z * a; h += d * d + e * e + f * f;
  }
  return h;
}
/** Bloğa iki uç renk ve 16 ağırlık bulur; sonuç _k ve _w'de */
function uydur(D, b) {
  let r = 0, g = 0, l = 0; for (let i = 0; i < 48; i += 3) { r += b[i]; g += b[i + 1]; l += b[i + 2]; } r /= 16; g /= 16; l /= 16;
  let rr = 0, rg = 0, rb = 0, gg = 0, gb = 0, bb = 0; for (let i = 0; i < 48; i += 3) { const p = b[i] - r, q = b[i + 1] - g, s = b[i + 2] - l; rr += p * p; rg += p * q; rb += p * s; gg += q * q; gb += q * s; bb += s * s; }
  if (rr + gg + bb < 0.01) { for (let i = 0; i < 3; i++) _k[i] = _k[i + 3] = D.kap[b[i]]; _w.fill(0); return; }
  // renklerin en çok yayıldığı doğrultu (kuvvet yineleme), en çok değişen kanaldan başlar
  let x = rr, y = rg, z = rb; if (gg > rr && gg >= bb) { x = rg; y = gg; z = gb; } else if (bb > rr) { x = rb; y = gb; z = bb; }
  for (let i = 0; i < 4; i++) { const p = rr * x + rg * y + rb * z, q = rg * x + gg * y + gb * z, s = rb * x + gb * y + bb * z, u = Math.max(Math.abs(p), Math.abs(q), Math.abs(s)) || 1; x = p / u; y = q / u; z = s / u; }
  const n = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); x *= n; y *= n; z *= n;
  let a = Infinity, c = -Infinity; for (let i = 0; i < 48; i += 3) { const d = (b[i] - r) * x + (b[i + 1] - g) * y + (b[i + 2] - l) * z; if (d < a) a = d; if (d > c) c = d; }
  _u[0] = r + x * a; _u[1] = g + y * a; _u[2] = l + z * a; _u[3] = r + x * c; _u[4] = g + y * c; _u[5] = l + z * c;
  const h = ucDene(D, b, _u, _k, _w); if (h <= 24) return;
  // seçilen ağırlıklarla uçları en küçük kareler yöntemiyle yeniden bul
  let aa = 0, ab = 0, cc = 0, p0 = 0, p1 = 0, p2 = 0, q0 = 0, q1 = 0, q2 = 0;
  for (let i = 0, k = 0; i < 16; i++, k += 3) { const t = D.ag[_w[i]] / 64, s = 1 - t; aa += s * s; ab += s * t; cc += t * t; p0 += s * b[k]; p1 += s * b[k + 1]; p2 += s * b[k + 2]; q0 += t * b[k]; q1 += t * b[k + 1]; q2 += t * b[k + 2]; }
  const d = aa * cc - ab * ab; if (d <= 1e-4) return;
  _u[0] = (p0 * cc - q0 * ab) / d; _u[1] = (p1 * cc - q1 * ab) / d; _u[2] = (p2 * cc - q2 * ab) / d; _u[3] = (q0 * aa - p0 * ab) / d; _u[4] = (q1 * aa - p1 * ab) / d; _u[5] = (q2 * aa - p2 * ab) / d;
  if (ucDene(D, b, _u, _k2, _w2) < h) { _k.set(_k2); _w.set(_w2); }
}
let _bit = 0;
function koy(v, n) { const i = _bit >> 5, k = _bit & 31; _s[i] |= v << k; if (k + n > 32) _s[i + 1] |= v >>> (32 - k); _bit += n; }
function dok(o, q) { for (let i = 0; i < 4; i++) { const v = _s[i], k = q + i * 4; o[k] = v; o[k + 1] = v >>> 8; o[k + 2] = v >>> 16; o[k + 3] = v >>> 24; } }
export function astc(px, en, boy) {
  const o = new Uint8Array(blokSay(en, boy) * 16);
  bloklar(px, en, boy, (b, no) => {
    uydur(ASTC, b);
    // ikinci ucun toplamı küçük olamaz (olursa çözücü renkleri başka okur): uçları değiştir, ağırlıkları ters çevir
    const k = _k, ters = AC192[k[3]] + AC192[k[4]] + AC192[k[5]] < AC192[k[0]] + AC192[k[1]] + AC192[k[2]] ? 15 : 0, m = ters ? 3 : 0, n = 3 - m, e0 = k[m], e1 = k[n], e2 = k[m + 1], e3 = k[n + 1], e4 = k[m + 2], e5 = k[n + 2];
    const T = UCLU[(e0 >> 6) + (e1 >> 6) * 3 + (e2 >> 6) * 9 + (e3 >> 6) * 27 + (e4 >> 6) * 81], q = no * 16;
    // 0-10 düzen (0x242), 11-12 bölüm, 13-16 renk türü (8), 17-62 uçlar; ağırlıklar 127'den aşağı, bitleri ters
    _s.fill(0); _s[0] = 0x10242; _bit = 17; koy(e0 & 63, 6); koy(T & 3, 2); koy(e1 & 63, 6); koy((T >> 2) & 3, 2); koy(e2 & 63, 6); koy((T >> 4) & 1, 1); koy(e3 & 63, 6); koy((T >> 5) & 3, 2); koy(e4 & 63, 6); koy(T >> 7, 1); koy(e5 & 63, 6); koy(e5 >> 6, 2); dok(o, q);
    for (let i = 0; i < 16; i += 2) o[q + 15 - (i >> 1)] = (TERS4[_w[i] ^ ters] << 4) | TERS4[_w[i + 1] ^ ters];
  });
  return o;
}
export function bc7(px, en, boy) {
  const o = new Uint8Array(blokSay(en, boy) * 16);
  bloklar(px, en, boy, (b, no) => {
    // ilk ağırlığın üst biti yazılmaz, sıfır olmalı
    uydur(BC7, b); const ters = _w[0] > 7 ? 15 : 0, m = ters ? 3 : 0, n = 3 - m; _s.fill(0); _s[0] = 64; _bit = 7;
    for (let i = 0; i < 3; i++) { koy(_k[m + i], 7); koy(_k[n + i], 7); } koy(127, 7); koy(127, 7); koy(3, 2); koy(_w[0] ^ ters, 3); for (let i = 1; i < 16; i++) koy(_w[i] ^ ters, 4); dok(o, no * 16);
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
/** Yarı boya indirir. Düz ortalama (2x2) her kademede biraz bulandırır; komşulara eksi pay veren dörtlü süzgeç (-1 9 9 -1) uzaktaki ayrıntıyı tutar. */
function yari(px, en, boy) {
  const E = Math.max(1, en >> 1), B = Math.max(1, boy >> 1), o = new Uint8ClampedArray(E * B * 4), ara = new Int16Array(E * boy * 3);
  for (let y = 0, w = 0; y < boy; y++) for (let x = 0, s = y * en; x < E; x++) {
    const i = x * 2, a = (s + (i ? i - 1 : 0)) * 4, b = (s + i) * 4, c = (s + Math.min(en - 1, i + 1)) * 4, d = (s + Math.min(en - 1, i + 2)) * 4;
    for (let k = 0; k < 3; k++) ara[w++] = 9 * (px[b + k] + px[c + k]) - px[a + k] - px[d + k];
  }
  const S = E * 3;
  for (let y = 0, w = 0; y < B; y++) {
    const i = y * 2; let a = (i ? i - 1 : 0) * S, b = Math.min(boy - 1, i) * S, c = Math.min(boy - 1, i + 1) * S, d = Math.min(boy - 1, i + 2) * S;
    for (let x = 0; x < E; x++) { for (let k = 0; k < 3; k++) o[w++] = (9 * (ara[b++] + ara[c++]) - ara[a++] - ara[d++] + 128) >> 8; o[w++] = 255; }
  }
  return o;
}
/** Bütün kademeler: [{ data, width, height }]. bicim 'ham' ise yalnız ilk kademe, sıkıştırmadan. tek: yalnız birinci kademe. */
export function kademeler(px, en, boy, bicim, tek) {
  if (bicim === 'ham') return [{ data: new Uint8Array(px.buffer.slice(0)), width: en, height: boy }];
  const f = { astc, bc7, etc, dxt }[bicim], a = [];
  for (;;) { a.push({ data: f(px, en, boy), width: en, height: boy }); if (tek || (en === 1 && boy === 1)) return a; px = yari(px, en, boy); en = Math.max(1, en >> 1); boy = Math.max(1, boy >> 1); }
}
