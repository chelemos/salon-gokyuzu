// Ay'daki ayak ve tekerlek izleri: rüzgâr olmadığı için hâlâ duruyorlar. izPlan (ana iş parçacığı) nereye basıldığını, izCiz (işçi) o alanın eğim haritasını çıkarır; gölgelendirici zemine işler.
const D = Math.PI / 180, R = 1737400, BOY = 26;
const git = (la, lo, m, az) => [la + (m * Math.cos(az * D)) / R / D, lo + (m * Math.sin(az * D)) / (R * D * Math.cos(la * D))];
/** Apollo yeri -> [{ la, lo, boy, ayak: [[x0, y0, x1, y1, gidiş sayısı]], kume: [[x, y, r, n]], teker: [[[x, y], ...]] }]; x doğu, y kuzey (m), orta (la, lo) */
export function izPlan(y) {
  const lm = y.esya?.find((q) => q.k === 'lm'); if (!lm) return []; const ger = y.geri ?? 15, orta = git(lm.la, lm.lo, 7, (y.az ?? 0) + 180), o = [];
  const kur = ([la, lo]) => { const m = (a, b) => [(b - lo) * D * R * Math.cos(la * D), (a - la) * D * R]; return { la, lo, boy: BOY, m, ayak: [], kume: [], teker: [], yasak: [...m(lm.la, lm.lo), 2.3] }; };
  const p = kur(orta), mer = p.m(...git(lm.la, lm.lo, 5.4, lm.az)), bas = p.m(...git(lm.la, lm.lo, ger, (y.az ?? 0) + 180)); p.kume.push([...mer, 2.6, 80], [...bas, 2.2, 22]); p.ayak.push([...mer, ...bas, 4]);
  for (let i = 0; i < 8; i++) { const a = p.m(...git(lm.la, lm.lo, 6.2, lm.az + i * 45)), b = p.m(...git(lm.la, lm.lo, 6.2, lm.az + (i + 1) * 45)); p.ayak.push([...a, ...b, i % 7 ? 1 : 2]); }
  for (const q of y.esya) { if (q === lm || q.k === 'surv' || q.k === 'rtg') continue; const h = p.m(q.la, q.lo); p.ayak.push([...mer, ...h, q.k === 'lrv' ? 1 : 2]); if (Math.hypot(...h) < 60) p.ayak.push([...bas, ...h, 1]); p.kume.push([...h, 1.7, 26]); }
  const lrv = y.esya.find((q) => q.k === 'lrv'); if (lrv) { p.teker.push([p.m(...git(lm.la, lm.lo, 9, lm.az - 40)), p.m(...git(lm.la, lm.lo, 11, lm.az - 80)), p.m(lrv.la, lrv.lo)]); }
  o.push(p);
  if (lrv) { const s = kur([lrv.la, lrv.lo]), a = lrv.az * D, v = (i, j) => [i * Math.sin(a) + j * Math.cos(a), i * Math.cos(a) - j * Math.sin(a)]; s.teker.push([v(-60, 14), v(-22, 5), v(-9, 0.6), v(1.1, 0)], [v(-40, -30), v(-14, -9), v(6, -7), v(30, -12)]); s.kume.push([...v(0.4, 1.5), 1, 26], [...v(0.4, -1.5), 1, 26], [...v(-2.4, 0), 1, 14], [...v(2.6, 0.6), 1.2, 14]); s.ayak.push([...v(0.4, 1.6), ...s.m(lm.la, lm.lo), 3], [...v(0.4, -1.6), ...v(7, -5), 1]); o.push(s); }
  return o.map(({ m, ...q }) => q);
}
/** -> RGBA: r, g eğim (doğu, kuzey), b ton */
export function izCiz({ boy, ayak, kume, teker, yasak }, n = 2048) {
  const H = new Float32Array(n * n), T = new Float32Array(n * n), s = boy / n, kis = (v, a, b) => (v < a ? a : v > b ? b : v), yum = (v) => { v = kis(v, 0, 1); return v * v * (3 - 2 * v); }; let t0 = 7919; const r = () => { t0 = (t0 + 0x6d2b79f5) | 0; let q = Math.imul(t0 ^ (t0 >>> 15), 1 | t0); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; };
  const pik = (v) => (v / boy + 0.5) * n - 0.5, kenar = (x, y) => yum((boy / 2 - Math.max(Math.abs(x), Math.abs(y))) / 1.6), yasakta = (x, y) => Math.hypot(x - yasak[0], y - yasak[1]) < yasak[2];
  /** 33 x 15 santimlik ay botu: burun ve topuk, enine dişler, kenarda kabaran toz */
  const bas = (x, y, a, sag) => {
    const w = kenar(x, y); if (w <= 0 || yasakta(x, y)) return; const c = Math.cos(a), si = Math.sin(a), R_ = 0.23, x0 = Math.max(1, Math.floor(pik(x - R_))), x1 = Math.min(n - 2, Math.ceil(pik(x + R_))), y0 = Math.max(1, Math.floor(pik(y - R_))), y1 = Math.min(n - 2, Math.ceil(pik(y + R_))), der = 0.007 + 0.006 * r();
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const X = (i + 0.5) * s - boy / 2 - x, Y = (j + 0.5) * s - boy / 2 - y, u = X * si + Y * c, v = X * c - Y * si - sag * 0.012 * Math.cos(u * 9), f = Math.max(1 - Math.hypot((u - 0.052) / 0.112, v / 0.076), 1 - Math.hypot((u + 0.102) / 0.064, v / 0.061), Math.abs(u + 0.03) < 0.09 ? 1 - Math.abs(v) / 0.057 : -9) * 0.07;
      if (f < -0.05) continue; const o = j * n + i, d = yum((f + 0.006) / 0.022) * w; H[o] = H[o] * (1 - d) + d * (-der + 0.0032 * Math.cos((u / 0.036) * 6.2832) * yum(f / 0.02)) + (1 - d) * w * 0.004 * Math.exp(-(((f + 0.014) / 0.014) ** 2)); T[o] = Math.min(1, T[o] + d * 0.55);
    }
  };
  const yuru = (x0, y0, x1, y1) => { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(x1 - x0, y1 - y0), e = (r() - 0.5) * Math.min(5, L * 0.35), e2 = (r() - 0.5) * 1.2; let q = r() * 0.5, k = 1; while (q < L) { const t = q / L, sap = Math.sin(t * Math.PI) * e + e2, x = x0 + (x1 - x0) * t + Math.cos(a) * (sap + k * 0.12), y = y0 + (y1 - y0) * t - Math.sin(a) * (sap + k * 0.12); if (Math.abs(x) < boy / 2 && Math.abs(y) < boy / 2) bas(x, y, a + Math.atan2(Math.cos(t * Math.PI) * e * Math.PI, L) + (r() - 0.5) * 0.35 + k * 0.1, k); k = -k; q += 0.42 + 0.34 * r(); } };
  /** iki tekerlek izi: 23 santim en, V biçimli dişler, 1,83 m aralık */
  const sur = (l) => {
    const p = []; for (let i = 0; i + 1 < l.length; i++) { const [a, b, c, d] = [l[Math.max(0, i - 1)], l[i], l[i + 1], l[Math.min(l.length - 1, i + 2)]], m = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / (s * 0.8)); for (let k = 0; k < m; k++) { const t = k / m, f = (w) => 0.5 * (2 * b[w] + (c[w] - a[w]) * t + (2 * a[w] - 5 * b[w] + 4 * c[w] - d[w]) * t * t + (3 * b[w] - a[w] - 3 * c[w] + d[w]) * t ** 3); p.push([f(0), f(1)]); } }
    { const e = [p[0]]; let son = p[0]; for (const q of p) { let u = Math.hypot(q[0] - son[0], q[1] - son[1]); while (u >= s * 0.8) { const t = (s * 0.8) / u; son = [son[0] + (q[0] - son[0]) * t, son[1] + (q[1] - son[1]) * t]; e.push(son); u -= s * 0.8; } } p.length = 0; for (const q of e) p.push(q); }   // eşit aralıklı
    let yol = 0; for (let i = 1; i < p.length; i++) { const dx = p[i][0] - p[i - 1][0], dy = p[i][1] - p[i - 1][1], L = Math.hypot(dx, dy) || 1; yol += L; for (const yan of [-0.915, 0.915]) for (let v = -0.17; v <= 0.17; v += s * 0.8) { const x = p[i][0] + ((yan + v) * dy) / L, y = p[i][1] - ((yan + v) * dx) / L, a = Math.round(pik(x)), b = Math.round(pik(y)); if (a < 1 || b < 1 || a > n - 2 || b > n - 2) continue; const w = kenar(x, y), d = yum((0.125 - Math.abs(v)) / 0.02) * w, o = b * n + a; H[o] = H[o] * (1 - d) + d * (-0.009 + 0.0035 * Math.sign(Math.sin(((yol + Math.abs(v) * 0.9) / 0.075) * 6.2832))) + (1 - d) * w * 0.004 * Math.exp(-(((Math.abs(v) - 0.14) / 0.016) ** 2)); T[o] = Math.max(T[o], d * 0.6); } }
  };
  for (const l of teker) sur(l); for (const [a, b, c, d, k] of ayak) for (let i = 0; i < k; i++) (i % 2 ? yuru(c, d, a, b) : yuru(a, b, c, d));
  for (const [x, y, q, k] of kume) for (let i = 0; i < k; i++) { const a = r() * 6.2832, m = q * Math.sqrt(r()), yon = r() * 6.2832; for (const g of [-1, 1]) bas(x + Math.cos(a) * m + Math.cos(yon) * 0.13 * g, y + Math.sin(a) * m - Math.sin(yon) * 0.13 * g, yon + (r() - 0.5) * 0.3 + g * 0.12, g); }
  // çok basılan yerin rengi koyulaşır: seyrek ızgarada yumuşatılmış yoğunluk
  const K = 32, m = n / K; let Y = new Float32Array(m * m); for (let j = 0; j < n; j += 2) for (let i = 0; i < n; i += 2) Y[((j / K) | 0) * m + ((i / K) | 0)] += (T[j * n + i] * 4) / (K * K);
  for (let k = 0; k < 2; k++) { const Z = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let t = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) t += Y[kis(j + b, 0, m - 1) * m + kis(i + a, 0, m - 1)]; Z[j * m + i] = t / 9; } Y = Z; }
  const P = new Uint8Array(n * n * 4).fill(128), q = 1 / (2 * s * 2.4); for (let j = 1; j < n - 1; j++) { const v = kis((j + 0.5) / K - 0.5, 0, m - 1.001), b = v | 0, t = v - b; for (let i = 1; i < n - 1; i++) { const o = j * n + i, u = kis((i + 0.5) / K - 0.5, 0, m - 1.001), a = u | 0, e = u - a, c = b * m + a, yg = (Y[c] * (1 - e) + Y[c + 1] * e) * (1 - t) + (Y[c + m] * (1 - e) + Y[c + m + 1] * e) * t; P[o * 4] = 127.5 + 255 * kis((H[o + 1] - H[o - 1]) * q, -0.5, 0.5); P[o * 4 + 1] = 127.5 + 255 * kis((H[o + n] - H[o - n]) * q, -0.5, 0.5); P[o * 4 + 2] = 128 - 127 * Math.min(0.95, T[o] * 0.3 + yg * 1.1); } }
  return P;
}
