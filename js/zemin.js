// Yakın zemin: en keskin uydu görüntüsünde bile bir piksel 25 santimetredir. Ayağının dibindeki küçük kraterler (Ay), kum dalgaları ve taşlı toprak (Mars) burada üretilir.
// Aynı dizi hem işçide (yer yüksekliği, taşların oturduğu yer) hem ekran kartında (ışık) kullanılır; dört boyda yan yana döşenir.
export const N = 512, DONEM = 1440;   // DONEM: dört boyun ortak dönemi (m); döşemenin yeri buna göre katlanır ki ekran kartında küçük sayılarla çalışılsın
/** her boyun dönemi (m). İkinci ve sonrası çevrilidir (3-4-5 üçgeni) ki tekrar göze batmasın */
export const BOY = [1440, 96, 96 / 7, 2.4];
const rast = (t) => () => { t = (t + 0x6d2b79f5) | 0; let q = Math.imul(t ^ (t >>> 15), 1 | t); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
/** kenarları birbirini tutan gürültü, p: bir kenarda kaç hücre */
function pusur(p, no) {
  const r = rast(no * 7919 + p), a = Float32Array.from({ length: p * p }, r);
  return (u, v) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, s = f * f * (3 - 2 * f), t = g * g * (3 - 2 * g), q = (m, n) => a[(((j + n) % p) + p) % p * p + ((((i + m) % p) + p) % p)]; return (q(0, 0) * (1 - s) + q(1, 0) * s) * (1 - t) + (q(0, 1) * (1 - s) + q(1, 1) * s) * t - 0.5; };
}
const cok = (p, n, no, k = 0.5) => { const l = Array.from({ length: n }, (_, i) => pusur(p << i, no + i)); return (u, v) => { let s = 0, a = 1; for (const f of l) { s += f(u, v) * a; a *= k; } return s; }; };

/** Ay: her boyda krater. Küçüğü büyüğünden çok daha fazladır (sayı, çapın karesiyle azalır); çoğu eski ve yayvan, birkaçı taze ve keskin. */
function ay(H, T) {
  const r = rast(41), l = []; const enK = 0.0065, enB = 0.15, yog = 0.062, say = Math.round(yog / (enK * enK));
  for (let i = 0; i < say; i++) { const d = enK / Math.sqrt(1 - r() * (1 - (enK / enB) ** 2)), t = r() ** 3.2; l.push([d, r(), r(), t]); }
  l.sort((a, b) => b[0] - a[0]); const zem = cok(5, 6, 3, 0.52), ton = cok(9, 5, 30, 0.6);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = i / N, v = j / N; H[j * N + i] = zem(u, v) * 0.016; T[j * N + i] = ton(u, v); }
  for (const [d, cx, cy, taze] of l) {
    const R = (d / 2) * N, yay = 2.3, n = Math.ceil(R * yay), X = cx * N, Y = cy * N, der = d * (0.035 + 0.135 * taze), kas = d * (0.006 + 0.034 * taze), us = 2 + 1.6 * taze;
    for (let q = -n; q <= n; q++) for (let p = -n; p <= n; p++) {
      const x = Math.floor(X) + p, y = Math.floor(Y) + q, t = Math.hypot(x - X, y - Y) / R; if (t > yay) continue; const o = (((y % N) + N) % N) * N + (((x % N) + N) % N);
      if (t < 1) H[o] += -der + (der + kas) * t ** us; else H[o] += kas * Math.exp(-(t - 1) * 3.4) * Math.min(1, (yay - t) * 2);
      if (taze > 0.45 && t < 2) T[o] += (taze - 0.45) * 0.9 * Math.exp(-t * t * 0.9);   // taze krater ve çevresi daha açık renkli
    }
  }
}
/** hücreli desen (kenarları birbirini tutar): [en yakın ve ikinci noktaya uzaklık farkı 0-1, hücrenin sayısı 0-1] */
function hucre(p, no) {
  const r = rast(no * 104729 + p), a = Float32Array.from({ length: p * p * 3 }, r);
  return (u, v) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y); let d1 = 9, d2 = 9, s = 0; for (let n = -1; n <= 1; n++) for (let m = -1; m <= 1; m++) { const o = ((((j + n) % p) + p) % p * p + ((((i + m) % p) + p) % p)) * 3, d = Math.hypot(i + m + a[o] - x, j + n + a[o + 1] - y); if (d < d1) { d2 = d1; d1 = d; s = a[o + 2]; } else if (d < d2) d2 = d; } return [d2 - d1, s]; };
}
const yumus = (a, b, q) => { const t = Math.min(1, Math.max(0, (q - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Mars: rüzgârın dizdiği kum dalgaları, aralarında çakıllı, düzleşmiş toprak ve yer yer açığa çıkmış kaya */
function mars(H, T) {
  const w1 = cok(3, 4, 5), w2 = cok(4, 3, 15), alan = cok(3, 3, 25), zem = cok(7, 6, 35, 0.5), kaya = cok(4, 4, 45), ton = cok(9, 5, 55, 0.6), plak = hucre(17, 65), eg = cok(9, 3, 75);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, o = j * N + i, a = Math.min(1, Math.max(0, alan(u, v) * 3.2 + 0.42)), k = kaya(u, v);
    const f = (u * 13 + v * 4 + w1(u, v) * 1.5) * 6.2831853, g = (u * 31 - v * 9 + w2(u, v) * 1.8) * 6.2831853, dal = (1 - Math.abs(Math.sin(f / 2))) ** 1.5 * 0.0052 + (1 - Math.abs(Math.sin(g / 2))) ** 1.4 * 0.0017;
    const ka = yumus(-0.02, 0.22, k) * (1 - 0.8 * a), [ar, sy] = ka > 0 ? plak(u + eg(u, v) * 0.03, v + eg(v, u) * 0.03) : [0, 0], lev = ka * yumus(0.02, 0.2, ar) * (0.0012 + 0.0034 * sy * sy);   // çatlaklarla bölünmüş kaya plakaları, aralarında kum
    H[o] = zem(u, v) * (0.009 + 0.008 * (1 - a)) + dal * a + lev; T[o] = ton(u, v) * 0.8 + (ka > 0 ? ka * (yumus(0.02, 0.2, ar) * (sy - 0.5) * 0.3 - 0.06) : 0) + (dal * a > 0.004 ? 0.10 : 0);
  }
}
const bellek = {};
/** tur: 'ay' | 'mars' -> { H: yükseklik (döneme göre), T: renk oynaması } */
export function zeminKur(tur) { return (bellek[tur] ??= (() => { const H = new Float32Array(N * N), T = new Float32Array(N * N); (tur === 'mars' ? mars : ay)(H, T); let s = 0; for (const q of H) s += q; s /= N * N; for (let i = 0; i < H.length; i++) H[i] -= s; return { H, T }; })()); }
export const EGIM_OLCEK = 1.1;   // dokuda 0-1: eğim -0,55 … 0,55
/** ekran kartı dokusu. R, G: doğuya ve kuzeye eğim; B: yükseklik; A: renk oynaması */
export function zeminDoku(tur) {
  const { H, T } = zeminKur(tur), p = new Uint8Array(N * N * 4), kis = (q) => Math.max(0, Math.min(255, Math.round(q))); let en = 0; for (const q of H) en = Math.max(en, Math.abs(q));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, dx = ((H[j * N + ((i + 1) % N)] - H[j * N + ((i + N - 1) % N)]) * N) / 2, dy = ((H[((j + 1) % N) * N + i] - H[((j + N - 1) % N) * N + i]) * N) / 2;
    p.set([kis((dx / EGIM_OLCEK + 0.5) * 255), kis((dy / EGIM_OLCEK + 0.5) * 255), kis((H[o] / en / 2 + 0.5) * 255), kis((T[o] * 0.8 + 0.5) * 255)], o * 4);
  }
  return p;
}
const ornek = (H, u, v) => { const x = (u - Math.floor(u)) * N, y = (v - Math.floor(v)) * N, i = Math.floor(x) % N, j = Math.floor(y) % N, s = x - Math.floor(x), t = y - Math.floor(y), a = (i + 1) % N, b = (j + 1) % N; return (H[j * N + i] * (1 - s) + H[j * N + a] * s) * (1 - t) + (H[b * N + i] * (1 - s) + H[b * N + a] * s) * t; };
/** (e, n) metre konumunda ek yükseklik (m); g: boyların gücü [1440 m, 96 m, 13,7 m] */
export function zeminYuk(H, e, n, g) {
  let s = 0; if (g[0] > 0) s += g[0] * BOY[0] * ornek(H, e / BOY[0], n / BOY[0]); if (g[1] > 0) s += g[1] * BOY[1] * ornek(H, e / BOY[1], n / BOY[1]);
  if (g[2] > 0) { const a = (0.6 * e - 0.8 * n) / BOY[2], b = (0.8 * e + 0.6 * n) / BOY[2]; s += g[2] * BOY[2] * ornek(H, a, b); } return s;
}
/** Görüntünün bir pikseli kaç metre: harita ne kadar kabaysa o kadar çok ayrıntı üretilir. Keskin haritada gerçek kraterler zaten görünür. */
export const guc = (pik) => { const y = (a, b) => { const t = Math.min(1, Math.max(0, (pik - a) / (b - a))); return t * t * (3 - 2 * t); }; return [y(6, 60) * 0.8, 0.2 + 0.7 * y(0.5, 6), 0.85, 0.9]; };
