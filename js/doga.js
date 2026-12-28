// Doğa: bulut ve dalga gürültüsü (tek doku) ile yakındaki 3B ağaçlar. Ağaçların yeri ve rengi uydu görüntüsünden gelir (isci.js 'agac').
import * as THREE from 'three';
/** 256x256, kenarları birbirini tutan doku. R: bulut (düzgün dağılımlı), G: ince bulut, B-A: dalga eğimi */
export function gurultu() {
  const N = 256, h = (x, y, t) => { const s = Math.sin(x * 127.1 + y * 311.7 + t * 74.7) * 43758.5453; return s - Math.floor(s); };
  const deg = (u, v, p, t) => { const x = u * p, y = v * p, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), q = (m, n) => h((i + m) % p, (j + n) % p, t); return (q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b; };
  const fbm = (u, v, p, n, t) => { let s = 0, a = 0.5, w = 0; for (let k = 0; k < n; k++) { s += a * deg(u, v, p << k, t + k); w += a; a *= 0.52; } return s / w; };
  const A = new Float32Array(N * N), B = new Float32Array(N * N), S = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N, k = j * N + i, w = fbm(u, v, 4, 3, 9) * 0.35;   // hafif bükme: yuvarlak öbekler
    A[k] = fbm((u + w) % 1, (v + w * 0.6) % 1, 5, 6, 1); B[k] = fbm(u, v, 16, 4, 20); S[k] = Math.abs(deg(u, v, 26, 40) - 0.5) * -0.9 + deg(u, v, 53, 41) * 0.35;
  }
  // bulut kanalı sıralamaya göre 0-1'e yayılır: eşik = kapalılık oranı olur
  const sira = Float32Array.from(A).sort(), yer = (q) => { let a = 0, b = sira.length; while (a < b) { const m = (a + b) >> 1; if (sira[m] < q) a = m + 1; else b = m; } return a / sira.length; };
  const p = new Uint8Array(N * N * 4), kis = (q) => Math.max(0, Math.min(255, q));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, dx = S[j * N + ((i + 1) % N)] - S[j * N + ((i + N - 1) % N)], dy = S[((j + 1) % N) * N + i] - S[((j + N - 1) % N) * N + i]; p.set([yer(A[k]) * 255, kis(B[k] * 255), kis(128 + dx * 420), kis(128 + dy * 420)], k * 4); }
  const t = new THREE.DataTexture(p, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const VS = `uniform float uMenzil,uBuyu; attribute vec3 aYer; attribute vec4 aRenk; attribute vec2 aBoy; varying vec3 vC,vN,vP; varying float vY,vU,vK;
  void main(){ float y=position.y, tac=step(.0,normal.y+2.); float tip=aRenk.a; vec3 u=normalize(uUst2);
    vec3 e=normalize(cross(vec3(0.,1.,0.),u)), n=cross(u,e); float ac=aBoy.y*6.2831853, ca=cos(ac), sa=sin(ac);
    vec3 q=position; float kk=1.-uGovde(position); 
    // taç: 0 yuvarlak, 1 çam gibi sivri
    float t=clamp((q.y-.22)/.78,0.,1.); vec2 r=q.xz*mix(1.,(1.-t)*1.75+.05,tip*kk); r=vec2(r.x*ca-r.y*sa,r.x*sa+r.y*ca)*mix(.62,.40,tip);
    float uz=length(aYer+uKay), b=aBoy.x*uBuyu*(1.-smoothstep(uMenzil*.8,uMenzil,uz)); vec3 p=aYer+(e*r.x+n*r.y+u*q.y)*b;
    vec3 nn=normal; vec2 nr=vec2(nn.x*ca-nn.z*sa,nn.x*sa+nn.z*ca); vN=normalize(e*nr.x+n*nr.y+u*(nn.y+tip*.35)); vP=q*3.; vK=kk; vY=t;
    vC=aRenk.rgb; vec4 g=modelViewMatrix*vec4(p,1.); vU=length(g.xyz); gl_Position=projectionMatrix*g; }`;
/** ISIK: dunya.js'teki ortak gün ışığı ve pus kodu, ortakU: tek biçimli değişkenler */
export class Agaclar {
  constructor(kok, isik, ortakU, olcekU) {
    this.u = { ...ortakU, uUst2: { value: new THREE.Vector3(0, 1, 0) }, uKay: { value: new THREE.Vector3() }, uMenzil: { value: 500 }, uBuyu: { value: 0 }, uOlcek: olcekU };
    const fs = (yakin) => `${isik} varying vec3 vC,vN,vP; varying float vY,vU,vK; uniform float uOlcek; uniform sampler2D uDoku; uniform vec3 uUst2;
      void main(){ vec3 n=normalize(vN); float g=gunduz(uUst2); float l=.5+.62*max(dot(n,uGun),0.)+.14*dot(n,uUst2); l*=mix(.55,1.12,vY); vec3 c=ton(vC);
        ${yakin ? `float y=texture2D(uDoku,vP.xy*.5+vP.z*.31).g, y2=texture2D(uDoku,vP.zy*1.4+vP.x*.2).g; if(vK>.5){ if(y*.55+y2*.45>.62&&vU*uOlcek<60.) discard; l*=.55+.9*y2; }` : ''}
        c=mix(vec3(.24,.18,.13),c*1.05,vK)*l*(g*mix(1.,uIsikV,uGercek)+.06+(1.-g)*.06); gl_FragColor=vec4(pusla(c,vU,g),1.); }`;
    this.uzak = this.agKur(this.sekil(0), 6000, fs(false)); this.yakin = this.agKur(this.sekil(1), 420, fs(true)); kok.add(this.uzak, this.yakin); this.tum = new Map(); this.merkez = null; this.sayi = 0; this.degisti = false;
  }
  /** gövde + taç; gövde köşeleri normal.w yerine ayrı öznitelikle ayrılır */
  sekil(k) {
    const t = new THREE.IcosahedronGeometry(1, k), p = t.attributes.position, P = [], Nn = [], g = [];
    for (let i = 0; i < p.count; i++) { let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; const b = k ? 1 + 0.16 * Math.sin(x * 7 + y * 3) * Math.cos(z * 6 - y * 4) : 1; Nn.push(x, y, z); P.push(x * b * 0.5, 0.61 + y * b * 0.39, z * b * 0.5); g.push(0); }
    const n = k ? 5 : 3; for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832, c = ((i + 1) / n) * 6.2832, q = 0.055, [x0, z0, x1, z1] = [Math.cos(a) * q, Math.sin(a) * q, Math.cos(c) * q, Math.sin(c) * q]; P.push(x0, -0.25, z0, x0, 0.35, z0, x1, 0.35, z1, x0, -0.25, z0, x1, 0.35, z1, x1, -0.25, z1); for (let j = 0; j < 6; j++) { Nn.push(Math.cos((a + c) / 2), 0, Math.sin((a + c) / 2)); g.push(1); } }
    const o = new THREE.InstancedBufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); o.setAttribute('govde', new THREE.Float32BufferAttribute(g, 1)); return o;
  }
  agKur(g, n, fs) {
    g.setAttribute('aYer', new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aRenk', new THREE.InstancedBufferAttribute(new Uint8Array(n * 4), 4, true)); g.setAttribute('aBoy', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = 0;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, blending: THREE.NoBlending, uniforms: this.u, vertexShader: 'uniform vec3 uUst2,uKay; attribute float govde; float uGovde(vec3 p){ return govde; }\n' + VS, fragmentShader: fs })); m.renderOrder = 12; m.frustumCulled = false; m.visible = false; return m;
  }
  /** v: {n, konum, renk, boy, merkez}: işçiden gelen bir karonun ağaçları */
  ekle(k, v) { this.tum.set(k, v); this.degisti = true; }
  sil(k) { if (this.tum.delete(k)) this.degisti = true; }
  temizle() { this.tum.clear(); this.uzak.visible = this.yakin.visible = false; this.degisti = true; this.sayi = 0; }
  /** Yakındakileri çizim dizilerine yerleştirir; C: oyuncunun ECEF konumu */
  diz(C, menzil, cok) {
    this.degisti = false; this.merkez = C.slice(); const l = [], m2 = menzil * menzil;
    for (const v of this.tum.values()) { const d = [v.merkez[0] - C[0], v.merkez[1] - C[1], v.merkez[2] - C[2]], p = v.konum; for (let i = 0; i < v.n; i++) { const x = p[i * 3] + d[0], y = p[i * 3 + 1] + d[1], z = p[i * 3 + 2] + d[2], u = x * x + y * y + z * z; if (u < m2) l.push([u, x, y, z, v, i]); } }
    l.sort((a, b) => a[0] - b[0]); const yaz = (o, a) => { const g = o.geometry, { aYer, aRenk, aBoy } = g.attributes; a.forEach(([, x, y, z, v, i], k) => { aYer.array[k * 3] = x; aYer.array[k * 3 + 1] = y; aYer.array[k * 3 + 2] = z; for (let j = 0; j < 4; j++) aRenk.array[k * 4 + j] = v.renk[i * 4 + j]; aBoy.array[k * 2] = v.boy[i * 2]; aBoy.array[k * 2 + 1] = v.boy[i * 2 + 1]; }); for (const q of [aYer, aRenk, aBoy]) { q.clearUpdateRanges(); q.addUpdateRange(0, a.length * q.itemSize); q.needsUpdate = true; } g.instanceCount = a.length; o.visible = a.length > 0; };
    let y = 0; while (y < l.length && y < 420 && l[y][0] < 95 * 95) y++; yaz(this.yakin, l.slice(0, y)); yaz(this.uzak, l.slice(y, Math.min(cok, y + 6000))); this.sayi = Math.min(l.length, cok);
    // sığmayan olduysa çember, sığan son ağacın uzaklığına çekilir
    this.sinir = l.length > cok ? Math.sqrt(l[cok - 1][0]) : menzil;
  }
}
