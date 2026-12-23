'use strict';
// ============================================================
//  CYBERWORLD - kerajaan.js
//  Kerajaan Cipher (region 5): kota kerajaan di dalam tembok KER, istana dan Ruang Takhta, penghuni,
//  Kantor Sandi (puzzle kriptografi), penginapan, misi, musik, dan ladang di luar tembok.
//  Dimuat sebelum game.js: semua yang memakai G dijalankan belakangan lewat EXT.
// ============================================================

// ---------------- JENIS TANAH ----------------
// Didaftarkan di sini supaya nomor tile yang lama tidak bergeser. d = padat, f = dinding bermuka depan di peta mini
const KER_UBIN = [['KJALAN', '#a3a9bc', 'j'], ['KBATU', '#838ba0', 'j'], ['KMARMER', '#cfcfda', 'j'], ['KTANGGA', '#bdbccb', 'j'], ['KPASIR', '#c6a677', 'j'], ['KTEMBOK', '#6b748f', 'df'], ['KTERAS', '#9b98ad', 'df'], ['KSEMAK', '#256b3f', 'd'], ['KPAGAR', '#dcd8dd', 'd'], ['KLADANG', '#8a6238', '']];
for (const [n, col, sf] of KER_UBIN) {
  const id = Math.max(...Object.values(T)) + 1; T[n] = id;
  MINI_COL[id] = col; MINI_LO[id] = mShade(col, -.18); MINI_HI[id] = mShade(col, .14); MINI_FACE[id] = mShade(col, .3);
  if (sf.includes('d')) SOLID_T.add(id); if (sf.includes('f')) WALL_F[id] = n; if (sf.includes('j')) MPATHS.add(id);
}

// ---------------- KANVAS PIXEL UNTUK BANGUNAN ----------------
// Sama seperti art() (cahaya dari kiri atas, ramp 5 warna, garis pemisah), tapi tiap bagian hanya memeriksa kotaknya sendiri
// supaya sprite selebar istana tetap cepat dibuat. K.isi(fn) memberi tekstur pada bagian yang terakhir digambar.
const KER_WARNA = new Map();
const kerW = c => { let v = KER_WARNA.get(c); if (v === undefined) KER_WARNA.set(c, v = abgr(c)); return v; };
const KER_P = {
  batu: ['#3a3a58', '#74778f', '#a8acba', '#d0d0cf', '#f1ecdf'], gading: ['#45426a', '#8a87a6', '#c0bdcc', '#e8e3dc', '#fffdf2'], tembok: ['#262941', '#4e5571', '#767f98', '#9ea7b8', '#ced4da'],
  biru: ['#0e1846', '#1d3788', '#2d5cc0', '#4e8fe8', '#a8deff'], merah: ['#3a0f22', '#6e2036', '#a63a48', '#d4625a', '#ffb596'], teal: ['#0a2c3a', '#165562', '#24867f', '#4cb89a', '#b4f0c8'], ungu: ['#221240', '#432a72', '#6a48a4', '#9874cc', '#d8bcf4'], jingga: ['#4a1e14', '#8a3f20', '#c46a30', '#e89a4c', '#ffdc9a'], abu: ['#1a2036', '#343e5a', '#536182', '#7c8da8', '#b8c8d6'],
  emas: RP.gold, kayu: PLANK, kaca: ['#0c2348', '#1a4a8a', '#2f86c8', '#6fc8ee', '#e2fbff'],
};
function kerArt(w, h, fn, ol = '#14101f') {
  const px = new Uint32Array(w * h), mk = new Uint8Array(w * h); let B = [0, 0, 0, 0];
  const K = {
    w, h,
    part(x0, y0, x1, y1, inside, lum, rp, o = {}) {
      for (let y = B[1]; y < B[3]; y++) mk.fill(0, y * w + B[0], y * w + B[2]);
      x0 = Math.max(0, Math.floor(x0)); y0 = Math.max(0, Math.floor(y0)); x1 = Math.min(w, Math.ceil(x1)); y1 = Math.min(h, Math.ceil(y1)); B = [x0, y0, x1, y1]; if (x1 <= x0 || y1 <= y0) return;
      const pal = rp.map(kerW), n = pal.length, sep = o.sep === false ? 0 : o.sep ? kerW(o.sep) : pal[0], at = (x, y) => x >= x0 && y >= y0 && x < x1 && y < y1 && mk[y * w + x];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (inside(x + .5, y + .5)) mk[y * w + x] = 1;
      if (sep) for (let y = Math.max(0, y0 - 1); y < Math.min(h, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x < Math.min(w, x1 + 1); x++) { const i = y * w + x; if (px[i] && !at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) px[i] = sep; }
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        if (!mk[y * w + x]) continue;
        let L = lum(x + .5, y + .5) + (o.lum || 0); if (!at(x, y + 1) || !at(x + 1, y)) L -= .16; if (!at(x, y - 1)) L += .12;
        px[y * w + x] = pal[Math.max(0, Math.min(n - 1, Math.floor(L * n)))];
      }
    },
    poly(pts, rp, o) {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), x1 = Math.max(...xs), y1 = Math.max(...ys), W0 = x1 - x0 || 1, H0 = y1 - y0 || 1;
      K.part(x0, y0, x1, y1, (x, y) => { let q = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) q = !q; } return q; }, (x, y) => .82 - (x - x0) / W0 * .3 - (y - y0) / H0 * .4, rp, o);
    },
    box(x, y, ww, hh, rp, o) { K.part(x, y, x + ww, y + hh, () => true, (a, b) => .74 - (a - x) / ww * .26 - (b - y) / hh * .22, rp, o); },
    ell(cx, cy, rx, ry, rp, o = {}) { K.part(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!o.clip || o.clip(x, y)), (x, y) => { const a = (x - cx) / Math.max(1, rx), b = (y - cy) / Math.max(1, ry); return .54 - a * .24 - b * .34; }, rp, o); },
    limb(pts, r, rp, o) { const near = (x, y) => { let q = null; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], dx = c - a, dy = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1))), u = x - a - dx * t, v = y - b - dy * t, e = Math.hypot(u, v) / r; if (!q || e < q[0]) q = [e, u / r, v / r]; } return q; }, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      K.part(Math.min(...xs) - r, Math.min(...ys) - r, Math.max(...xs) + r, Math.max(...ys) + r, (x, y) => near(x, y)[0] <= 1, (x, y) => { const q = near(x, y); return .54 - q[1] * .22 - q[2] * .3; }, rp, o); },
    silinder(cx, y, ww, hh, rp, o) { const r = ww / 2; K.part(cx - r, y, cx + r, y + hh, () => true, a => .82 - Math.abs((a - cx) / r + .4) * .46, rp, o); },
    // atap kerucut, sedikit melengkung seperti topi penyihir
    kerucut(cx, y, ww, hh, rp) {
      const r = ww / 2, lebar = v => { const t = (v - y + hh) / hh; return Math.max(.8, r * (t * .72 + t ** 3 * .28)); };
      K.part(cx - r, y - hh, cx + r, y + 2, (a, b) => Math.abs(a - cx) <= lebar(Math.min(b, y)) && b <= y + 2 - ((a - cx) / r) ** 2 * 2, (a, b) => .8 - Math.abs((a - cx) / lebar(Math.min(b, y)) + .4) * .5, rp);
      K.isi((a, b, i) => { const v = b + (((a - cx) / r) ** 2 * 3 | 0), k = Math.floor((v - y) / 5), q = ((a + k * 3) % 6 + 6) % 6; return ((v - y) % 5 + 5) % 5 === 0 ? kerW(q ? rp[1] : rp[a < cx ? 4 : 3]) : q === 0 && ((v - y) % 5 + 5) % 5 < 3 ? kerW(rp[1]) : 0; });
      K.p(cx - 1, y - hh - 5, 2, 6, KER_P.emas[3]); K.p(cx - 1, y - hh - 5, 1, 2, KER_P.emas[4]); K.p(cx - 2, y - hh - 3, 4, 2, KER_P.emas[3]);
    },
    p(x, y, ww, hh, col) { const c = kerW(col); x = Math.round(x); y = Math.round(y); for (let j = Math.max(0, y); j < Math.min(h, y + hh); j++) for (let i = Math.max(0, x); i < Math.min(w, x + ww); i++) px[j * w + i] = c; },
    on(x, y, ww, hh, col) { const c = kerW(col); x = Math.round(x); y = Math.round(y); for (let j = Math.max(0, y); j < Math.min(h, y + hh); j++) for (let i = Math.max(0, x); i < Math.min(w, x + ww); i++) if (px[j * w + i]) px[j * w + i] = c; },
    ln(x0, y0, x1, y1, col) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) K.p(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, col); },
    isi(f) { for (let y = B[1]; y < B[3]; y++) for (let x = B[0]; x < B[2]; x++) { const i = y * w + x; if (mk[i]) { const c = f(x, y, i); if (c) px[i] = c; } } },
    lubang(inside, x0, y0, x1, y1) { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (inside(x + .5, y + .5)) px[y * w + x] = 0; },
    bata(rp, s = 6, l = 12) { // susunan batu pada bagian terakhir
      const m = kerW(mix(rp[1], rp[2], .35)), hi = kerW(rp[3]), lo = kerW(mix(rp[1], rp[2], .65)), y0 = B[1];
      K.isi((x, y) => { const k = (y - y0) / s | 0, q = x + k % 2 * (l >> 1), r = (y - y0) % s; if (r === s - 1 || q % l === 0) return m; const v = hash2(q / l | 0, k, 811); return v < .13 ? lo : v > .88 && r < s - 2 ? hi : 0; });
    },
    genteng(rp, s = 5) { const y0 = B[1] + 2; K.isi((x, y) => { const k = Math.floor((y - y0) / s), r = ((y - y0) % s + s) % s, q = ((x + k * 3) % 6 + 6) % 6; return r === 0 ? kerW(q ? rp[1] : rp[4]) : q === 0 && r < 4 ? kerW(rp[1]) : 0; }); },
    // jendela lengkung menyala; kilau #fff7d0 dipakai cuaca.js untuk cahaya malam
    jendela(x, y, ww, hh, o = {}) {
      const r = ww / 2, F = o.bingkai || KER_P.gading, a = (px, py, m) => py >= y + r ? px >= x + m && px <= x + ww - m && py <= y + hh - m : Math.hypot(px - x - r, py - y - r) <= r - m;
      K.part(x - 2, y - 2, x + ww + 2, y + hh + 1, (p, q) => a(p, q, -1.6), () => .7, F);
      K.part(x, y, x + ww, y + hh, (p, q) => a(p, q, .2), (p, q) => .95 - (q - y) / hh * .7, o.mati ? KER_P.kaca : ['#8a3f20', '#c8662c', '#ffa44c', '#ffcd75', '#ffe39c'], { sep: false });
      if (o.patri) K.isi((p, q) => { const k = ((p - x) / 3 | 0) + ((q - y) / 4 | 0) * 2; return (p - x) % 3 === 2 || (q - y) % 4 === 3 ? kerW('#2a2440') : kerW(['#e0506a', '#4e8fe8', '#ffcd75', '#4cc89a', '#a878e0'][k % 5]); });
      else { if (ww > 5) K.on(x + r - .5, y, 1, hh, mix(PLANK[1], '#2a1c30', .3)); K.on(x, y + Math.round(hh * .55), ww, 1, mix(PLANK[1], '#2a1c30', .3)); }
      if (!o.mati && !o.redup) K.p(x + 1, y + Math.round(r * .8), 2, 2, '#fff7d0');
      K.p(x - 2, y + hh, ww + 4, 2, F[3]); K.p(x - 2, y + hh + 1, ww + 4, 1, F[1]);
    },
    pintu(x, y, ww, hh, o = {}) { // pintu kayu lengkung berengsel besi
      const r = ww / 2, F = o.bingkai || KER_P.gading, W0 = o.kayu || PLANK, a = (px, py, m) => py >= y + r ? px >= x - m && px <= x + ww + m && py <= y + hh : Math.hypot(px - x - r, py - y - r) <= r + m;
      K.part(x - 3, y - 3, x + ww + 3, y + hh, (p, q) => a(p, q, 2.6), () => .72, F);
      K.part(x, y, x + ww, y + hh, (p, q) => a(p, q, 0), (p, q) => .62 - (q - y) / hh * .2, W0);
      K.isi(p => (p - x) % 4 === 3 ? kerW(W0[1]) : 0); K.on(x, y + hh * .4, ww, 1, IRON[1]); K.on(x, y + hh * .78, ww, 1, IRON[1]); if (o.dua) { K.on(x + r - .5, y, 1, hh, W0[0]); K.p(x + r - 3, y + hh * .58, 1, 3, C.y); K.p(x + r + 2, y + hh * .58, 1, 3, C.y); } else K.p(x + ww - 4, y + hh * .58, 2, 2, C.y);
    },
    gerigi(x, y, ww, rp, s = 5) { for (let i = 0; i + s <= ww + 1; i += s * 2 - 1) { K.box(x + i, y - s, s, s + 1, rp); K.p(x + i + 1, y - s + 1, s - 2, 1, rp[4]); } },
    panji(x, y, ww, hh, rp, kunci = true) { // panji gantung bertepi emas dengan lambang kunci
      K.poly([[x, y], [x + ww, y], [x + ww, y + hh - 3], [x + ww / 2, y + hh + 2], [x, y + hh - 3]], rp); K.on(x, y, 1, hh - 3, KER_P.emas[2]); K.on(x + ww - 1, y, 1, hh - 3, KER_P.emas[1]); K.p(x - 1, y - 1, ww + 2, 2, KER_P.emas[2]);
      if (kunci) { const c = Math.round(x + ww / 2) - 1, v = y + 4; K.p(c - 1, v, 4, 3, KER_P.emas[3]); K.p(c, v + 1, 2, 1, rp[1]); K.p(c, v + 3, 2, Math.max(4, hh - 14), KER_P.emas[3]); K.p(c + 2, v + Math.max(4, hh - 14), 1, 2, KER_P.emas[3]); }
    },
    menara(cx, y, base, ww, atap, rp, rf, o = {}) { // menara bundar: badan, cincin, atap kerucut, jendela
      K.silinder(cx, y, ww, base - y, rp); K.bata(rp, 6, 10); K.silinder(cx, base - 8, ww + 4, 8, STONE); K.silinder(cx, y, ww + 6, 6, rp, { lum: .05 }); K.on(cx - ww / 2 - 3, y + 5, ww + 6, 1, rp[1]); K.on(cx - ww / 2, y + 7, ww, 2, rp[1]);
      K.kerucut(cx, y + 1, ww + 12, atap, rf); if (o.cincin !== false) { K.on(cx - ww / 2 - 5, y, ww + 10, 1, KER_P.emas[3]); }
      for (const [jy, jw, jh, op] of o.jendela || []) K.jendela(cx - jw / 2, jy, jw, jh, op);
      if (o.panji) K.panji(cx - o.panji[1] / 2, o.panji[0], o.panji[1], o.panji[2], rf);
    },
  };
  fn(K);
  const c = mkCanvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), q = new Uint32Array(im.data.buffer), k = kerW(ol); q.set(px);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!px[i] && ((x && px[i - 1]) || (x < w - 1 && px[i + 1]) || (y && px[i - w]) || (y < h - 1 && px[i + w]))) q[i] = k; }
  g.putImageData(im, 0, 0); return c;
}

// ---------------- SPRITE BANGUNAN ----------------
// rumah warga: 5 bentuk batu beratap runcing, 5 warna atap
function kerRumah(b, rf) {
  const P = KER_P, W0 = P.batu, half = (K, x0, x1, y, yt) => { // dinding setengah kayu
    K.box(x0, yt, x1 - x0, y - yt, ['#6a5a60', '#b09c90', '#dccab0', '#f0e2c8', '#fff6e2']); for (const x of [x0, (x0 + x1 >> 1) - 1, x1 - 3]) K.on(x, yt, 3, y - yt, PLANK[1]); K.on(x0, yt, x1 - x0, 2, PLANK[1]); K.on(x0, y - 3, x1 - x0, 3, PLANK[1]); K.on(x0, yt, x1 - x0, 1, PLANK[3]);
  }, kaki = (K, x, y, ww) => { K.box(x, y, ww, 6, STONE); for (let i = 5; i < ww; i += 8) K.on(x + i, y + 1, 1, 5, STONE[1]); }, bunga = (K, x, y, ww) => { K.box(x, y, ww, 3, PLANK); for (let i = 0; i < ww; i += 2) K.p(x + i, y - 2 + (i % 4 ? 1 : 0), 2, 2, i % 4 ? '#ff8fb0' : LEAF[0][3]); };
  const cerobong = (K, x, y, hh) => { K.box(x, y, 8, hh, STONE); K.box(x - 1, y - 2, 10, 4, STONE); };
  if (b === 0) return kerArt(62, 88, K => { // pelana runcing menghadap depan
    cerobong(K, 45, 20, 26); K.box(9, 44, 44, 40, W0); K.bata(W0, 7, 14); K.poly([[31, 4], [59, 48], [3, 48]], rf); K.genteng(rf); K.poly([[31, 17], [50, 48], [12, 48]], ['#6a5a60', '#b09c90', '#dccab0', '#f0e2c8', '#fff6e2']);
    K.ln(31, 18, 31, 47, PLANK[1]); K.ln(32, 18, 32, 47, PLANK[1]); K.on(18, 38, 27, 2, PLANK[1]); K.box(10, 47, 42, 3, PLANK); K.ln(31, 4, 3, 48, rf[4]); K.ln(31, 3, 59, 47, rf[0]); K.jendela(27, 27, 9, 11); K.on(9, 50, 44, 2, W0[1]);
    K.pintu(25, 60, 12, 22); K.jendela(12, 58, 8, 13); K.jendela(43, 58, 8, 13); bunga(K, 10, 73, 12); bunga(K, 41, 73, 12); kaki(K, 7, 80, 48); K.box(22, 82, 18, 4, STONE);
  });
  if (b === 1) return kerArt(66, 86, K => { // atap memanjang curam dengan dua loteng
    cerobong(K, 12, 8, 20); K.box(8, 46, 50, 36, W0); K.bata(W0, 7, 14); K.poly([[1, 51], [12, 13], [54, 13], [65, 51]], rf); K.genteng(rf); K.box(10, 10, 46, 4, rf); K.on(2, 50, 62, 2, rf[0]); K.on(8, 52, 50, 3, W0[0]);
    for (const x of [16, 38]) { K.box(x, 28, 13, 16, W0); K.poly([[x - 3, 31], [x + 6.5, 19], [x + 16, 31]], rf); K.jendela(x + 3, 32, 7, 10); }
    K.pintu(27, 58, 12, 22); K.jendela(12, 58, 9, 12); K.jendela(46, 58, 9, 12); bunga(K, 10, 72, 13); bunga(K, 44, 72, 13); kaki(K, 6, 79, 54); K.box(24, 81, 18, 4, STONE);
  });
  if (b === 2) return kerArt(68, 98, K => { // bermenara bundar di sisi kiri
    K.box(22, 50, 38, 44, W0); K.bata(W0, 7, 14); K.poly([[18, 55], [28, 24], [56, 24], [66, 55]], rf); K.genteng(rf); K.box(27, 21, 30, 4, rf); K.on(19, 54, 46, 2, rf[0]); K.on(22, 56, 38, 3, W0[0]); cerobong(K, 50, 12, 18);
    K.menara(17, 38, 94, 22, 30, W0, rf, { jendela: [[50, 6, 10], [70, 6, 10]] });
    K.jendela(37, 31, 9, 12); K.pintu(38, 70, 12, 22); K.jendela(30, 66, 5, 11); K.jendela(53, 66, 5, 11); kaki(K, 27, 90, 34); K.box(35, 92, 18, 4, STONE);
  });
  if (b === 3) return kerArt(56, 98, K => { // rumah tinggi bertangga (stepped gable)
    cerobong(K, 40, 16, 22); K.poly([[6, 44], [14, 22], [42, 22], [50, 44]], rf); K.genteng(rf); K.box(8, 38, 40, 56, W0); K.bata(W0, 7, 14);
    for (let i = 0; i < 5; i++) K.box(8 + i * 4, 34 - i * 6, 40 - i * 8, 7, W0, { sep: i ? false : undefined }); for (let i = 0; i < 5; i++) { K.on(8 + i * 4, 33 - i * 6, 40 - i * 8, 2, rf[3]); K.on(8 + i * 4, 35 - i * 6, 4, 1, rf[1]); K.on(44 - i * 4, 35 - i * 6, 4, 1, rf[1]); }
    K.jendela(24, 20, 8, 12); for (const x of [13, 25, 36]) K.jendela(x, 44, 7, 13); K.on(8, 62, 40, 2, W0[1]); K.on(8, 61, 40, 1, W0[4]); K.pintu(22, 71, 12, 21); K.jendela(12, 70, 6, 12); K.jendela(38, 70, 6, 12); K.poly([[18, 70], [38, 70], [42, 66], [14, 66]], rf); kaki(K, 6, 90, 44); K.box(19, 92, 18, 4, STONE);
  });
  return kerArt(72, 88, K => { // huruf L: badan samping setengah kayu + pelana depan di kanan
    cerobong(K, 14, 16, 18); K.box(6, 62, 36, 22, W0); K.bata(W0, 7, 14); half(K, 6, 42, 62, 48); K.poly([[0, 52], [9, 22], [48, 22], [48, 52]], rf); K.genteng(rf); K.box(8, 19, 42, 4, rf); K.on(1, 51, 46, 2, rf[0]);
    K.box(38, 46, 28, 38, W0); K.bata(W0, 7, 14); K.poly([[52, 8], [71, 52], [33, 52]], rf); K.genteng(rf); K.poly([[52, 22], [64, 52], [40, 52]], W0); K.ln(52, 8, 33, 52, rf[4]); K.jendela(48, 36, 8, 12); K.on(38, 54, 28, 2, W0[1]);
    K.pintu(46, 62, 12, 20); K.jendela(10, 65, 8, 11); K.jendela(25, 65, 8, 11); bunga(K, 8, 78, 12); bunga(K, 23, 78, 12); kaki(K, 4, 81, 64); K.box(43, 82, 18, 4, STONE);
  });
}
const kerPapan = (K, x, y, fn) => { K.p(x - 1, y, 14, 2, IRON[1]); K.p(x + 1, y + 2, 1, 2, IRON[3]); K.p(x + 10, y + 2, 1, 2, IRON[3]); K.box(x, y + 4, 12, 10, PLANK); fn(x, y + 4); }; // papan nama gantung
function kerIstana() { // 320 x 230, bagian tengah tidak lebih tinggi dari 192 supaya gapura utara tidak tertutup
  const P = KER_P, G0 = P.gading, B0 = P.biru, E = P.emas;
  return kerArt(320, 230, K => {
    // lapis belakang: menara tinggi, bangunan induk, menara lentera
    for (const cx of [86, 234]) K.menara(cx, 48, 170, 30, 38, G0, B0, { jendela: [[60, 7, 14], [84, 7, 14]], panji: [104, 12, 30] });
    K.box(102, 88, 116, 70, G0); K.bata(G0, 7, 14); K.poly([[96, 92], [116, 62], [204, 62], [224, 92]], B0); K.genteng(B0); K.box(114, 59, 92, 4, B0); K.on(97, 91, 126, 1, E[3]); for (let x = 118; x < 204; x += 8) K.p(x, 56, 2, 4, E[3]);
    K.menara(160, 58, 100, 26, 22, G0, B0, { jendela: [[66, 7, 12], [66, 7, 12]] });
    // sayap kiri dan kanan
    for (const x of [34, 194]) {
      K.box(x, 122, 92, 98, G0); K.bata(G0, 7, 14); K.poly([[x - 6, 126], [x + 10, 94], [x + 82, 94], [x + 98, 126]], B0); K.genteng(B0); K.box(x + 8, 91, 76, 4, B0); K.on(x - 5, 125, 102, 1, E[3]); K.on(x, 127, 92, 3, G0[1]);
      for (const d of [24, 54]) { K.box(x + d, 104, 14, 16, G0); K.poly([[x + d - 3, 107], [x + d + 7, 94], [x + d + 17, 107]], B0); K.p(x + d + 6, 91, 2, 4, E[3]); K.jendela(x + d + 3, 107, 8, 11); }
      for (const d of [12, 30, 52, 70]) { K.jendela(x + d, 135, 9, 20, { redup: d % 4 === 0 }); K.jendela(x + d, 174, 9, 26, { patri: d === 30 || d === 52, redup: d === 12 || d === 70 }); } K.box(x - 1, 162, 94, 4, G0, { lum: .1 }); K.on(x, 166, 92, 1, G0[1]);
      for (const d of [5, 23, 43, 63, 83]) { K.box(x + d, 130, 4, 88, G0, { lum: .12 }); K.p(x + d - 1, 130, 6, 2, E[2]); }
    }
    // badan depan tengah dengan pelana besar dan jendela mawar
    K.box(112, 112, 96, 108, G0); K.bata(G0, 7, 14); K.poly([[160, 62], [218, 118], [102, 118]], B0); K.genteng(B0); K.poly([[160, 74], [204, 118], [116, 118]], G0); for (let i = 0; i < 2; i++) { K.ln(160, 62 + i, 102, 118 + i, E[3 - i]); K.ln(160, 62 + i, 218, 118 + i, E[2 - i]); } K.box(108, 117, 104, 5, G0, { lum: .1 }); K.on(109, 121, 102, 1, E[2]);
    K.ell(160, 100, 14, 14, E); K.ell(160, 100, 11.5, 11.5, P.kaca, { sep: false }); K.isi((x, y) => { const a = Math.atan2(y - 99.5, x - 159.5), d = Math.hypot(x - 159.5, y - 99.5), k = Math.floor((a / Math.PI + 1) * 4) + (d > 6.5 ? 3 : 0); return d < 2.6 ? kerW('#fff7d0') : Math.abs(((a / Math.PI + 1) * 4) % 1 - .5) > .42 || Math.abs(d - 6.5) < .6 ? kerW('#2a2440') : kerW(['#e0506a', '#4e8fe8', '#ffcd75', '#4cc89a', '#a878e0', '#ff9a6a'][k % 6]); });
    for (const cx of [108, 212]) K.menara(cx, 112, 222, 20, 32, G0, B0, { jendela: [[124, 6, 12, { redup: 1 }], [152, 6, 12], [180, 6, 14, { redup: 1 }]] });
    for (const x of [124, 184]) { K.jendela(x, 130, 12, 32, { patri: 1 }); K.jendela(x, 176, 12, 30, { patri: 1 }); K.p(x + 1, 134, 2, 2, '#fff7d0'); }
    K.jendela(152, 128, 16, 26, { patri: 1 }); K.p(154, 133, 2, 2, '#fff7d0'); K.box(140, 156, 40, 4, G0, { lum: .15 }); for (let x = 141; x < 180; x += 4) K.box(x, 149, 2, 8, G0, { lum: .1 }); K.box(139, 147, 42, 3, G0, { lum: .2 }); K.on(140, 160, 40, 2, G0[1]); // balkon
    // gerbang utama bertiang
    for (const x of [136, 176]) { K.silinder(x + 4, 166, 8, 54, G0); K.p(x - 1, 164, 10, 3, E[3]); K.p(x - 1, 166, 10, 1, E[1]); K.box(x - 2, 216, 12, 6, G0); }
    K.pintu(146, 168, 28, 52, { bingkai: E, kayu: ['#101a44', '#1d2f70', '#2c4a9c', '#4470c8', '#86b0f0'], dua: 1 }); for (const y of [184, 196, 208]) for (const x of [150, 156, 162, 168]) K.p(x, y, 2, 2, E[3]);
    // menara depan di kedua sudut
    for (const cx of [25, 295]) K.menara(cx, 82, 224, 40, 50, G0, B0, { jendela: [[94, 9, 18], [126, 9, 18]], panji: [152, 18, 42] });
    // alas dan tangga
    K.box(4, 220, 312, 10, STONE); for (let x = 12; x < 314; x += 14) K.on(x, 221, 1, 9, STONE[1]); K.on(5, 220, 310, 1, STONE[4]); for (let i = 0; i < 4; i++) K.box(138 - i * 3, 217 + i * 3, 44 + i * 6, 4, G0, { lum: .1 }); K.p(152, 217, 16, 13, '#7a2434'); K.p(153, 217, 14, 13, '#b8404c'); for (let i = 0; i < 4; i++) K.p(152, 219 + i * 3, 16, 1, '#7a2434'); K.p(152, 217, 1, 13, E[3]); K.p(167, 217, 1, 13, E[3]);
  });
}
function kerGerbang() { // 216 x 160, lorong tengah selebar 5 petak berlubang
  const P = KER_P, W0 = P.tembok, B0 = P.biru, E = P.emas;
  return kerArt(216, 168, K => {
    K.box(52, 52, 112, 114, W0); K.bata(W0, 7, 14); K.poly([[48, 54], [64, 26], [152, 26], [168, 54]], B0); K.genteng(B0); K.box(62, 23, 92, 4, B0); K.on(49, 53, 118, 1, E[3]); K.box(48, 56, 120, 7, W0, { lum: .1 }); K.gerigi(50, 58, 118, W0, 6);
    const a = (x, y, r) => y >= 114 ? Math.abs(x - 108) <= r : Math.hypot(x - 108, (y - 114) * 1.05) <= r;
    K.part(60, 62, 156, 166, (x, y) => a(x, y, 45), () => .7, P.gading); K.isi((x, y) => { const k = Math.atan2(y - 114, x - 108); return y > 114 ? (y % 9 === 0 ? kerW(P.gading[1]) : 0) : Math.abs((k * 5.2 % 1 + 1) % 1) < .12 ? kerW(P.gading[1]) : 0; });
    K.part(66, 68, 150, 166, (x, y) => a(x, y, 40), () => .1, W0); K.lubang((x, y) => a(x, y, 40) && !(x < 74 && a(x, y, 40)) && y > 80, 66, 68, 150, 168); for (let x = 75; x < 148; x += 8) { K.p(x, 72, 2, 15, IRON[2]); K.p(x, 87, 2, 3, IRON[4]); } K.p(70, 80, 76, 2, IRON[2]); // jeruji terangkat
    K.ell(108, 66, 9, 9, E); K.ell(108, 66, 6.5, 6.5, B0, { sep: false }); K.p(106, 62, 4, 3, E[3]); K.p(107, 63, 2, 1, B0[1]); K.p(107, 65, 2, 6, E[3]); K.p(109, 69, 2, 1, E[3]);
    for (const x of [78, 128]) K.jendela(x, 36, 8, 12);
    for (const cx of [32, 184]) { K.silinder(cx, 58, 56, 108, W0); K.bata(W0, 7, 12); K.silinder(cx, 156, 60, 10, STONE); K.silinder(cx, 52, 64, 9, W0, { lum: .06 }); K.gerigi(cx - 31, 53, 62, W0, 6); K.kerucut(cx, 50, 60, 40, B0); K.on(cx - 29, 49, 58, 1, E[3]); K.jendela(cx - 4, 68, 9, 17, { bingkai: P.gading }); K.panji(cx - 11, 94, 22, 48, B0); for (const s of [-22, 18]) { K.p(cx + s, 104, 3, 16, W0[0]); K.p(cx + s, 104, 1, 16, '#0d0f1c'); } }
  });
}
function kerMenaraTembok(besar) {
  const P = KER_P, W0 = P.tembok, w = besar ? 72 : 56, h = besar ? 138 : 112, r = besar ? 52 : 40;
  return kerArt(w, h, K => { const cx = w / 2, y = besar ? 56 : 46; K.silinder(cx, y, r, h - y - 2, W0); K.bata(W0, 7, 12); K.silinder(cx, h - 11, r + 4, 9, STONE); K.silinder(cx, y - 2, r + 8, 9, W0, { lum: .06 }); K.on(cx - r / 2, y + 7, r, 2, W0[1]); K.gerigi(cx - r / 2 - 3, y - 1, r + 6, W0, 5); K.kerucut(cx, y - 4, r + 6, besar ? 42 : 34, P.biru); K.on(cx - r / 2 - 2, y - 5, r + 4, 1, P.emas[3]); K.jendela(cx - 4, y + 14, 8, 15); if (besar) K.panji(cx - 8, y + 36, 16, 32, P.biru); else K.p(cx - 1, y + 38, 2, 12, '#0d0f1c'); });
}
function kerBalai(rf, jenis) { // balai kota (menara jam) & Kantor Sertifikat (segel): 128 x 138
  const P = KER_P, W0 = P.gading, E = P.emas;
  return kerArt(128, 142, K => {
    K.box(50, 34, 28, 40, W0); K.bata(W0, 6, 12); K.kerucut(64, 34, 40, 28, rf); K.on(45, 33, 38, 1, E[3]);
    K.box(10, 74, 108, 64, W0); K.bata(W0, 7, 14); K.poly([[3, 80], [20, 48], [108, 48], [125, 80]], rf); K.genteng(rf); K.box(18, 45, 92, 4, rf); K.on(4, 79, 120, 1, E[3]); K.on(10, 82, 108, 3, W0[1]); K.box(50, 40, 28, 34, W0); K.bata(W0, 6, 12);
    K.ell(64, 56, 9.5, 9.5, E); K.ell(64, 56, 7.5, 7.5, ['#a8a0a8', '#d8d0c8', '#f4eee0', '#ffffff', '#ffffff'], { sep: false }); if (jenis) { K.p(60, 56, 2, 2, '#2f8a5a'); K.p(62, 58, 2, 2, '#2f8a5a'); K.p(64, 56, 2, 2, '#2f8a5a'); K.p(66, 53, 2, 3, '#2f8a5a'); } else { K.p(63, 51, 2, 6, C.k); K.p(64, 56, 5, 2, C.k); for (const [a, b] of [[63, 49], [70, 55], [63, 62], [57, 55]]) K.p(a, b, 1, 1, C.k); }
    K.poly([[64, 66], [94, 90], [34, 90]], rf); K.poly([[64, 73], [84, 90], [44, 90]], W0); K.ln(64, 66, 34, 90, E[3]); K.ln(64, 66, 94, 90, E[2]); K.box(34, 89, 60, 5, W0, { lum: .12 }); K.ell(64, 83, 4, 4, E);
    for (const x of [38, 51, 73, 86]) { K.silinder(x + 2, 94, 5, 40, W0, { lum: .08 }); K.p(x - 1, 93, 7, 2, E[2]); } K.pintu(57, 103, 14, 31, { dua: 1, kayu: jenis ? P.kayu : P.kayu });
    for (const x of [15, 26, 95, 106]) { K.jendela(x, 88, 7, 14, { redup: x === 26 || x === 95 }); K.jendela(x, 113, 7, 15); }
    K.box(6, 132, 116, 8, STONE); for (let i = 0; i < 3; i++) K.box(42 - i * 3, 131 + i * 3, 44 + i * 6, 4, W0, { lum: .1 }); K.panji(20, 104, 0, 0, rf, false);
  });
}
function kerKatedral() { // 136 x 196
  const P = KER_P, W0 = P.gading, B0 = P.abu, E = P.emas;
  return kerArt(136, 196, K => {
    K.box(30, 82, 76, 100, W0); K.poly([[24, 90], [44, 56], [92, 56], [112, 90]], B0); K.genteng(B0); K.box(42, 53, 52, 4, B0); K.kerucut(68, 56, 22, 44, B0); // menara lentera di tengah atap
    for (const x of [8, 104]) { K.box(x, 64, 24, 126, W0); K.bata(W0, 7, 12); K.box(x - 2, 60, 28, 6, W0, { lum: .12 }); for (const d of [0, 20]) K.box(x + d - 1, 50, 5, 11, W0); K.poly([[x + 12, 8], [x + 25, 61], [x - 1, 61]], B0); K.genteng(B0); K.p(x + 11, 1, 2, 9, E[3]); K.p(x + 9, 4, 6, 2, E[3]); K.jendela(x + 7, 72, 10, 24); K.on(x, 102, 24, 2, W0[1]); K.jendela(x + 7, 110, 10, 26, { patri: 1 }); K.on(x, 144, 24, 2, W0[1]); K.jendela(x + 7, 152, 10, 24, { redup: 1 }); }
    K.box(32, 96, 72, 94, W0); K.bata(W0, 7, 14); K.poly([[68, 60], [106, 100], [30, 100]], B0); K.genteng(B0); K.poly([[68, 72], [96, 100], [40, 100]], W0); K.ln(68, 60, 30, 100, E[3]); K.ln(68, 60, 106, 100, E[2]);
    K.ell(68, 118, 19, 19, W0, { lum: .1 }); K.ell(68, 118, 16, 16, P.kaca, { sep: false }); K.isi((x, y) => { const a = Math.atan2(y - 117.5, x - 67.5), d = Math.hypot(x - 67.5, y - 117.5), u = (a / Math.PI + 1) * 6; return d < 3.4 ? kerW('#fff7d0') : Math.abs(u % 1 - .5) > .43 || Math.abs(d - 9) < .7 ? kerW('#2a2440') : kerW(['#4e8fe8', '#e0506a', '#ffcd75', '#4cc89a', '#a878e0'][(Math.floor(u) + (d > 9 ? 2 : 0)) % 5]); });
    K.box(34, 138, 68, 4, W0, { lum: .12 }); for (const x of [40, 86]) K.jendela(x, 148, 10, 26, { patri: 1 }); K.poly([[68, 138], [86, 160], [50, 160]], W0, { lum: .1 }); K.ln(68, 138, 50, 160, E[3]); K.ln(68, 138, 86, 160, E[2]); K.pintu(58, 152, 20, 36, { dua: 1 });
    K.box(4, 184, 128, 10, STONE); for (let i = 0; i < 3; i++) K.box(50 - i * 3, 185 + i * 3, 36 + i * 6, 4, W0, { lum: .1 });
  });
}
function kerAkademi() { // Akademi dengan Menara Kriptografi: 250 x 214
  const P = KER_P, W0 = P.batu, B0 = P.ungu, E = P.emas;
  return kerArt(250, 214, K => {
    for (const x of [8, 156]) { K.box(x, 122, 86, 86, W0); K.bata(W0, 7, 14); K.poly([[x - 6, 128], [x + 10, 98], [x + 76, 98], [x + 92, 128]], B0); K.genteng(B0); K.box(x + 8, 95, 70, 4, B0); K.on(x - 5, 127, 96, 1, E[3]); K.on(x, 130, 86, 3, W0[1]); for (const d of [8, 28, 48, 68]) { K.jendela(x + d, 138, 10, 18, { redup: d === 28 || d === 48 }); K.jendela(x + d, 172, 10, 22); K.box(x + d - 5, 132, 4, 74, W0, { lum: .1 }); } K.box(x - 1, 162, 88, 4, W0, { lum: .1 }); K.box(x + 34, 106, 14, 18, W0); K.poly([[x + 31, 109], [x + 41, 95], [x + 51, 109]], B0); K.jendela(x + 37, 110, 8, 11); }
    // menara: badan berlambang angka, balkon, kubah teropong
    K.poly([[96, 208], [100, 78], [150, 78], [154, 208]], W0); K.bata(W0, 7, 14); K.box(92, 140, 66, 6, W0, { lum: .12 }); K.on(93, 145, 64, 1, E[2]); K.box(94, 74, 62, 7, W0, { lum: .12 }); K.gerigi(95, 75, 60, W0, 5); K.on(95, 80, 60, 1, E[3]);
    K.silinder(125, 48, 44, 26, W0); K.ell(125, 48, 25, 25, ['#0a2c3a', '#165562', '#24867f', '#4cb89a', '#b4f0c8'], { clip: (x, y) => y < 49 }); K.isi((x, y) => (x - 125) % 9 === 0 ? kerW('#165562') : 0); K.on(100, 47, 50, 2, E[3]); K.limb([[131, 34], [150, 16]], 4.4, E); K.ell(151, 15, 4.6, 4.6, P.kaca); K.p(149, 12, 2, 2, C.w); K.p(124, 19, 2, 6, E[3]);
    for (const x of [106, 121, 136]) K.jendela(x, 54, 8, 14, { redup: x === 121 });
    K.ell(125, 110, 17, 17, E); K.ell(125, 110, 14.5, 14.5, ['#1a1034', '#2c1c58', '#43307c', '#5c469c', '#8068c0'], { sep: false }); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; K.p(124.5 + Math.cos(a) * 11.5, 109.5 + Math.sin(a) * 11.5, 2, 2, i % 3 ? E[3] : C.w); } K.ell(125, 110, 7.5, 7.5, E); K.p(121, 107, 3, 5, '#5c3410'); K.p(126, 107, 3, 1, '#5c3410'); K.p(126, 109, 3, 1, '#5c3410'); K.p(126, 111, 3, 1, '#5c3410'); // cakram sandi
    K.pintu(115, 168, 20, 38, { dua: 1, bingkai: P.gading }); for (const x of [100, 143]) K.panji(x, 152, 11, 32, B0); K.jendela(120, 150, 10, 12); K.box(4, 202, 242, 10, STONE); for (let i = 0; i < 3; i++) K.box(107 - i * 3, 203 + i * 3, 36 + i * 6, 4, P.gading);
  });
}
function kerBarak() { // 152 x 96
  const P = KER_P, W0 = P.tembok, R0 = P.merah;
  return kerArt(156, 100, K => { K.box(8, 50, 140, 46, W0); K.bata(W0, 7, 14); K.poly([[1, 56], [14, 22], [142, 22], [155, 56]], R0); K.genteng(R0); K.box(12, 19, 132, 4, R0); K.on(2, 55, 152, 2, R0[0]); K.on(8, 57, 140, 3, W0[0]);
    for (const x of [28, 114]) { K.box(x, 32, 15, 18, W0); K.poly([[x - 3, 36], [x + 7.5, 22], [x + 18, 36]], R0); K.jendela(x + 4, 37, 7, 11); }
    K.box(62, 14, 32, 82, W0); K.bata(W0, 7, 12); K.box(59, 12, 38, 6, W0, { lum: .1 }); K.gerigi(60, 13, 37, W0, 5); K.jendela(74, 24, 8, 14); K.pintu(70, 66, 16, 28, { dua: 1 }); K.poly([[72, 44], [84, 44], [84, 54], [78, 60], [72, 54]], P.emas); K.poly([[74, 46], [82, 46], [82, 53], [78, 57], [74, 53]], R0); K.p(77, 47, 2, 8, P.emas[3]); // perisai
    for (const x of [15, 31, 47, 101, 117, 133]) K.jendela(x, 66, 7, 14, { redup: x === 31 || x === 117 }); K.box(6, 90, 144, 7, STONE); K.panji(52, 62, 9, 24, R0, false); K.panji(95, 62, 9, 24, R0, false); });
}
function kerToko(j, rf) { // 0 penginapan, 1 pandai besi, 2 gilda dagang, 3 kandang kuda, 4 toko roti: 92 x 104
  const P = KER_P, W0 = j === 1 || j === 3 ? P.tembok : P.batu, cr = ['#6a5a60', '#b09c90', '#dccab0', '#f0e2c8', '#fff6e2'];
  return kerArt(92, 104, K => {
    K.box(66, 10, 9, 26, STONE); K.box(65, 8, 11, 4, STONE); K.box(8, 68, 76, 32, W0); K.bata(W0, 7, 14);
    K.box(6, 46, 80, 24, cr); for (let x = 6; x < 86; x += 13) K.on(x, 46, 3, 24, PLANK[1]); K.on(6, 46, 80, 2, PLANK[1]); K.on(6, 67, 80, 3, PLANK[1]); K.on(6, 67, 80, 1, PLANK[3]); for (let x = 9; x < 84; x += 26) K.ln(x, 66, x + 9, 48, PLANK[1]);
    K.poly([[0, 52], [13, 18], [79, 18], [92, 52]], rf); K.genteng(rf); K.box(11, 15, 70, 4, rf); K.on(1, 51, 90, 2, rf[0]); K.box(38, 28, 16, 20, cr); K.poly([[34, 32], [46, 16], [58, 32]], rf); K.jendela(42, 34, 8, 12);
    for (const x of [12, 25, 60, 73]) K.jendela(x, 54, 7, 10, { redup: x === 25 });
    if (j === 1) { K.p(12, 74, 26, 22, '#1a1016'); K.box(10, 72, 30, 3, PLANK); K.p(16, 84, 14, 12, STONE[1]); K.p(18, 82, 10, 8, C.r); K.p(19, 80, 8, 8, C.o); K.p(21, 79, 4, 6, C.y); K.box(30, 90, 9, 3, IRON); K.box(32, 92, 5, 5, IRON); K.pintu(58, 76, 13, 22); }
    else if (j === 3) { for (const x of [11, 34, 57]) { K.p(x, 74, 20, 23, '#1c121a'); K.box(x - 1, 72, 22, 3, PLANK); K.box(x, 85, 20, 12, PLANK); K.ln(x + 1, 86, x + 18, 95, PLANK[1]); } K.ell(21, 82, 5, 4.4, ramp5('#9a6a44')); K.p(17, 77, 2, 3, '#6a4428'); K.p(19, 81, 1, 1, C.k); K.ell(68, 82, 5, 4.4, ramp5('#e0d8d0')); K.p(64, 77, 2, 3, '#a8a0a0'); K.p(66, 81, 1, 1, C.k); }
    else { K.pintu(39, 74, 14, 24); K.jendela(14, 75, 13, 14); K.jendela(65, 75, 13, 14); K.poly([[33, 74], [59, 74], [63, 69], [29, 69]], rf); }
    K.box(5, 96, 82, 6, STONE);
    if (j !== 3) kerPapan(K, 78, 54, (x, y) => { if (j === 0) { K.p(x + 2, y + 5, 8, 3, C.w); K.p(x + 2, y + 3, 2, 3, C.lb); K.p(x + 2, y + 8, 8, 1, PLANK[0]); } else if (j === 1) { K.p(x + 3, y + 2, 6, 3, C.lgr); K.p(x + 5, y + 5, 2, 4, PLANK[0]); } else if (j === 4) { K.p(x + 3, y + 3, 6, 5, '#c88848'); K.p(x + 4, y + 2, 4, 7, '#e0a868'); K.p(x + 5, y + 4, 1, 1, '#5a3418'); K.p(x + 7, y + 6, 1, 1, '#5a3418'); } else { K.p(x + 4, y + 2, 4, 6, C.y); K.p(x + 3, y + 3, 6, 4, C.y); K.p(x + 5, y + 3, 1, 4, '#8a5a1c'); } });
  });
}
const KER_TENDA = [['#c8404c', '#f4ead8'], ['#2d5cc0', '#f4ead8'], ['#2f8a5a', '#f4ead8'], ['#e0a038', '#f4ead8'], ['#7a48b0', '#f4ead8']];
function kerKios(v) { // kios bertenda belang: 56 x 54, 5 macam dagangan
  const [a, b] = KER_TENDA[v], A0 = ramp5(a), B0 = ramp5(b);
  return kerArt(56, 54, K => {
    for (const x of [4, 49]) K.box(x, 16, 3, 36, PLANK); K.p(7, 24, 42, 12, '#2a1c2c'); K.box(3, 35, 50, 16, PLANK); for (let x = 9; x < 52; x += 8) K.on(x, 38, 1, 13, PLANK[1]); K.box(1, 32, 54, 5, PLANK);
    const G0 = [(x) => { K.ell(x + 3, 30, 3, 3, ramp5(['#e05848', '#f0b040', '#78b850'][x / 9 % 3 | 0])); }, x => { K.box(x, 25, 6, 8, ramp5(['#b0483c', '#3c6ab0', '#4a9a6a'][x / 9 % 3 | 0])); K.p(x + 1, 27, 4, 1, C.y); }, x => { K.box(x + 1, 26, 4, 7, ramp5(['#5ac8b0', '#c070d8', '#f08858'][x / 9 % 3 | 0])); K.p(x + 2, 24, 2, 2, PLANK[2]); }, x => { K.ell(x + 3, 30, 4, 3, ramp5('#c88848')); K.p(x + 2, 28, 1, 2, '#f0c888'); }, x => { K.p(x + 2, 24, 2, 9, C.y); K.p(x + 1, 24, 4, 3, C.y); K.p(x + 2, 25, 2, 1, PLANK[0]); K.p(x + 4, 30, 1, 2, C.y); }][v];
    for (let x = 5; x < 48; x += 9) G0(x);
    for (let i = 0; i < 7; i++) { const c = i % 2 ? B0 : A0, x = i * 8; K.poly([[4 + i * 48 / 7, 4], [4 + (i + 1) * 48 / 7, 4], [x + 8, 20], [x, 20]], c, { sep: false }); K.ell(x + 4, 20, 4, 4, c, { sep: false }); } K.box(4, 2, 48, 3, PLANK); K.on(0, 18, 56, 1, A0[0]);
  });
}
function kerKincir(f) { // kincir angin di ladang: 84 x 108, 4 frame baling-baling
  return kerArt(88, 112, K => {
    K.poly([[26, 108], [31, 46], [57, 46], [62, 108]], KER_P.gading); K.bata(KER_P.gading, 7, 14); K.poly([[25, 48], [44, 22], [63, 48]], KER_P.merah); K.genteng(KER_P.merah); K.pintu(37, 86, 13, 21); K.jendela(40, 60, 8, 12); K.box(23, 104, 42, 6, STONE);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + f * Math.PI / 8 + .2, c = Math.cos(a), s = Math.sin(a), q = (u, v) => [44 + c * u - s * v, 42 + s * u + c * v]; K.poly([q(8, 1), q(39, 1), q(39, 10), q(12, 9)], ['#a08c78', '#d0bfa4', '#eee2c8', '#fff6e0', '#ffffff']); for (let u = 14; u < 38; u += 6) K.ln(...q(u, 1), ...q(u, 9), PLANK[2]); K.limb([q(0, 0), q(40, 0)], 1.3, PLANK); }
    K.ell(44, 42, 4, 4, IRON); K.p(43, 40, 2, 2, C.y);
  });
}

// ---------------- SPRITE BENDA ----------------
function kerFontana(f) { // air mancur Dua Kunci: emas = privat, perak = publik
  const W1 = ['#1a3a78', '#2a6fb5', C.lb, C.c, '#e6fdff'], G0 = KER_P.gading, E = KER_P.emas;
  const kunci = (K, x, y, s, rp) => { K.limb([[x, y], [x - s * 17, y - 34]], 2.4, rp); K.limb([[x - s * 13, y - 26], [x - s * 7, y - 29]], 1.8, rp); K.limb([[x - s * 15.4, y - 31], [x - s * 9.4, y - 34]], 1.8, rp); K.ell(x + s * 2, y + 4, 7, 7, rp); K.ell(x + s * 2, y + 4, 3, 3, [G0[0], G0[0], G0[1], G0[1], G0[1]], { sep: false }); };
  return kerArt(108, 126, K => {
    K.ell(54, 102, 52, 22, G0); K.ell(54, 98, 52, 22, G0, { lum: .06 }); K.ell(54, 98, 46.5, 18, W1, { lum: -.14 }); for (let i = 0; i < 22; i++) { const a = i * .57 + f * .39, r = .55 + (i % 3) * .17; K.on(54 + Math.cos(a) * 44 * r, 99 + Math.sin(a) * 16 * r, 4, 1, i % 2 ? W1[4] : W1[3]); }
    for (let i = 0; i < 9; i++) { const x = 8 + i * 11.5, y = 102 + Math.sqrt(Math.max(0, 1 - ((x - 54) / 52) ** 2)) * 17; K.on(x, y, 2, 6, G0[1]); }
    K.silinder(54, 74, 20, 26, G0); K.ell(54, 74, 26, 9.5, G0, { lum: .06 }); K.ell(54, 72.6, 22, 6.6, W1); K.silinder(54, 58, 12, 14, G0); K.ell(54, 59, 11, 4.4, E);
    kunci(K, 64, 44, 1, ['#3a4560', '#7886a4', '#b4c2d4', '#dfe8f0', '#ffffff']); kunci(K, 44, 44, -1, E);
    for (const s of [-1, 1]) for (const k of [0, 1]) for (let i = 0; i < 10; i++) { const t = (i + f / 4) / 10; K.p(54 + s * (22 + k * 5 + t * (6 + k * 7)), 74 + t * t * 24 - Math.sin(t * 3.1) * 5, 1, 2, (i + f) % 2 ? W1[4] : W1[3]); }
    for (let i = 0; i < 6; i++) { const t = (i + f / 4) / 6; for (const s of [-1, 1]) K.p(54 + s * (10 + t * 6), 60 + t * t * 13, 1, 2, W1[4]); }
  });
}
function kerPatung(v) { // patung ksatria pertama di atas alas batu
  const S0 = ['#2c3550', '#5a688a', '#8d9db8', '#bccada', '#eef4f8'], G0 = KER_P.gading;
  return kerArt(34, 66, K => {
    K.box(3, 48, 28, 16, G0); K.box(1, 45, 32, 5, G0, { lum: .1 }); K.box(1, 60, 32, 5, STONE); K.p(12, 53, 10, 4, KER_P.emas[2]); K.p(13, 54, 8, 1, KER_P.emas[4]);
    K.poly([[8, 26], [26, 26], [29, 46], [5, 46]], S0, { lum: -.2 }); K.box(11, 34, 5, 12, S0); K.box(18, 34, 5, 12, S0); K.poly([[9, 20], [25, 20], [23, 36], [11, 36]], S0); K.ell(17, 13, 6, 7, S0); K.on(12, 12, 10, 2, S0[0]); K.on(16, 8, 2, 9, S0[4]);
    if (v) { K.poly([[4, 22], [12, 22], [12, 32], [8, 37], [4, 32]], S0); K.on(7, 25, 2, 8, KER_P.emas[3]); K.limb([[27, 4], [27, 45]], 1, S0); K.poly([[27, 0], [30, 6], [24, 6]], S0); } else { K.limb([[9, 22], [14, 30]], 2, S0); K.limb([[25, 22], [20, 30]], 2, S0); K.box(15.5, 28, 3, 18, S0); K.box(11, 30, 12, 2, KER_P.emas); }
  });
}
function kerBenda() {
  const P = KER_P, E = P.emas, G0 = P.gading, O = SPR.obj, KY = RP.wood, api = (K, x, y, f, k = 1) => { const u = [0, 2, -1, 1][f]; K.poly([[x - 5 * k, y], [x - 6 * k, y - 6 * k], [x - 2 * k + u * .4, y - 9 * k], [x + u, y - 15 * k], [x + 3 * k, y - 8 * k], [x + 6 * k, y - 6 * k], [x + 5 * k, y]], ['#a02c1c', C.r, C.o, '#ffa84c', C.y], { sep: '#5a1820' }); K.poly([[x - 3 * k, y], [x - 2 * k + u * .3, y - 5 * k], [x + u * .6, y - 9 * k], [x + 3 * k, y - 4 * k], [x + 3 * k, y]], [C.o, C.y, C.y, '#fff0b0', '#ffffff'], { sep: false }); };
  O.kerfontana = [0, 1, 2, 3].map(kerFontana); O.kerpatung = [kerPatung(0), kerPatung(1)];
  O.kerlampu = [kerArt(26, 54, K => { K.box(8, 48, 10, 5, STONE); K.box(10, 44, 6, 5, IRON); K.box(12, 14, 3, 31, IRON); K.on(12, 26, 3, 2, E[2]); K.limb([[4, 14], [7, 10], [13, 11], [19, 10], [22, 14]], 1.1, IRON); for (const x of [1, 18]) { K.box(x, 15, 7, 9, ['#b06a28', C.o, C.y, '#fff0b0', '#ffffff']); K.p(x + 3, 15, 1, 9, IRON[1]); K.poly([[x - 1, 16], [x + 3.5, 12], [x + 8, 16]], IRON); K.p(x + 1, 24, 5, 1, IRON[1]); } K.ell(13.5, 7, 3, 3, E); K.p(13, 2, 1, 3, E[3]); })];
  const topi = (w, h, fn) => { const p = kerArt(w, h, K => { K.poly([[w / 2 - 6, h - 11], [w / 2 + 6, h - 11], [w / 2 + 5, h - 1], [w / 2 - 5, h - 1]], G0); K.box(w / 2 - 7, h - 13, 14, 4, G0, { lum: .1 }); K.p(w / 2 - 1, h - 18, 2, 6, BARK[2]); }); p.getContext('2d').drawImage(fn, 0, 0); return p; };
  O.kertopiari = [ // tanaman hias berbentuk geometris
    topi(24, 50, foliage(24, 50, [[12, 31, 8.5, 6], [12, 26, 7.5, 6], [12, 20, 6, 6], [12, 14, 4.5, 6], [12, 8, 3, 5]], LEAF[1], 601)),
    topi(24, 44, foliage(24, 44, [[12, 24, 9, 8], [12, 10, 6, 6]], LEAF[0], 602, [6, '#ff8fb0', '#fff0f4'])),
    topi(24, 40, foliage(24, 40, [[12, 17, 10, 10.5]], LEAF[2], 603, [8, '#ffe08a', '#ffffff']))];
  O.kercemara = [0, 1].map(v => { const t = art(30, 76, A => { A.limb([[15, 74], [15, 58]], 2.6, 2.2, BARK); }), d = foliage(30, 76, [[15, 58, 10, 9], [15, 48, 9.5, 9], [15, 38, 8, 9], [15, 28, 6.5, 9], [15, 18, 5, 9], [15, 9, 3, 7]], LEAF[v ? 2 : 1], 610 + v); t.getContext('2d').drawImage(d, 0, 0); return t; }); // cemara kerajaan
  O.kerkuncipublik = [kerArt(58, 62, K => { K.box(4, 50, 50, 11, STONE); K.box(8, 14, 42, 38, G0); K.poly([[6, 16], [29, 2], [52, 16]], P.biru); K.ln(6, 16, 29, 2, E[3]); K.ln(29, 2, 52, 16, E[2]); K.box(12, 19, 34, 28, ['#0c1a3c', '#122452', '#1a3068', '#223c80', '#2c4c98']); K.ell(20, 27, 4.6, 4.6, STONE.map((c, i) => ['#3a4560', '#7886a4', '#b4c2d4', '#dfe8f0', '#ffffff'][i]), { sep: false }); K.p(19, 26, 2, 2, '#122452'); K.p(24, 26, 16, 2, '#dfe8f0'); K.p(35, 28, 2, 3, '#dfe8f0'); K.p(39, 28, 2, 4, '#dfe8f0'); for (let i = 0; i < 3; i++) for (let x = 15; x < 43; x += 4) if (hash2(x, i, 5) < .8) K.p(x, 36 + i * 3, 3, 1, i % 2 ? C.c : '#86a8e8'); K.p(8, 50, 42, 1, E[2]); })];
  O.kergapura = [kerArt(104, 72, K => { for (const x of [6, 86]) { K.silinder(x + 6, 22, 11, 46, G0); K.box(x - 2, 64, 16, 7, STONE); K.p(x - 1, 21, 14, 3, E[2]); } K.poly([[0, 26], [14, 4], [90, 4], [104, 26]], P.biru); K.genteng(P.biru); K.box(12, 1, 80, 4, P.biru); K.on(1, 25, 102, 2, E[3]); K.on(1, 27, 102, 1, E[1]); K.box(38, 7, 28, 16, G0); K.ell(52, 15, 6, 6, E); K.p(50, 13, 4, 3, P.biru[1]); K.p(51, 16, 2, 4, P.biru[1]); for (let x = 20; x < 86; x += 8) K.p(x, 28, 4, 3, x % 16 ? P.biru[2] : E[2]); })]; // gapura karpet di utara istana
  // barak
  O.kerboneka = [kerArt(28, 40, K => { K.box(12, 18, 4, 20, PLANK); K.box(7, 36, 14, 3, PLANK); K.limb([[4, 18], [24, 18]], 2, PLANK); K.poly([[8, 14], [20, 14], [19, 29], [9, 29]], ['#5a3c14', '#8f6a26', '#c4983c', '#e6c364', '#fbe7a0']); K.ell(14, 8, 5.4, 6, ['#5a3c14', '#8f6a26', '#c4983c', '#e6c364', '#fbe7a0']); K.p(11, 7, 2, 2, C.k); K.p(15, 7, 2, 2, C.k); K.p(12, 11, 4, 1, C.r); K.p(9, 20, 10, 1, C.br); K.p(12, 17, 4, 4, C.r); })];
  O.kersasaran = [kerArt(28, 36, K => { K.limb([[6, 34], [12, 12]], 1.4, PLANK); K.limb([[22, 34], [16, 12]], 1.4, PLANK); for (const [r, c] of [[12, '#f0e8dc'], [9, '#c8404c'], [6, '#f0e8dc'], [3, '#c8404c']]) K.ell(14, 14, r, r, ramp5(c), { sep: r === 12 ? undefined : false }); K.p(13, 13, 2, 2, C.y); K.limb([[17, 11], [25, 5]], .7, PLANK); K.p(24, 3, 3, 3, C.w); })];
  O.kerrak = [kerArt(44, 38, K => { K.box(3, 20, 38, 3, PLANK); K.box(3, 32, 38, 3, PLANK); for (const x of [3, 38]) K.box(x, 14, 3, 23, PLANK); for (const [x, k] of [[9, 0], [16, 1], [23, 0], [30, 1]]) { if (k) { K.box(x, 6, 2, 28, PLANK); K.poly([[x + 1, 0], [x + 4, 7], [x - 2, 7]], RP.steel); } else { K.box(x, 5, 3, 18, RP.steel); K.box(x - 2, 22, 7, 2, E); K.box(x, 24, 3, 6, KY); } } })];
  O.kerbarang = [ // 0 tumpukan peti, 1 tong, 2 karung, 3 jerami
    kerArt(34, 36, K => { for (const [x, y] of [[1, 18], [17, 18], [9, 2]]) { K.box(x, y, 16, 16, PLANK); K.on(x + 2, y + 2, 12, 1, PLANK[4]); K.ln(x + 2, y + 3, x + 13, y + 13, PLANK[1]); K.on(x, y + 7, 16, 1, PLANK[1]); } }),
    kerArt(34, 32, K => { for (const [x, y] of [[8, 6], [24, 8]]) { K.silinder(x + 1, y, 14, 22, PLANK); K.on(x - 6, y + 5, 14, 2, IRON[2]); K.on(x - 6, y + 15, 14, 2, IRON[2]); K.ell(x + 1, y + 1, 7, 2.6, PLANK, { lum: .1 }); } }),
    kerArt(34, 26, K => { for (const [x, y] of [[9, 16], [24, 17], [16, 9]]) { K.ell(x, y, 8, 7.5, ['#5a4630', '#8a6f4c', '#b8986c', '#d8bc90', '#f4e2bc']); K.p(x - 2, y - 8, 4, 3, '#8a6f4c'); K.on(x - 3, y, 5, 1, '#8a6f4c'); } }),
    kerArt(36, 28, K => { K.ell(18, 17, 16, 9.5, ['#5a3c14', '#8f6a26', '#c4983c', '#e6c364', '#fbe7a0']); K.isi((x, y) => (x * 3 + y * 5) % 7 === 0 ? kerW('#8f6a26') : (x + y * 3) % 11 === 0 ? kerW('#fbe7a0') : 0); K.on(9, 10, 2, 16, '#6a4a1c'); K.on(25, 10, 2, 16, '#6a4a1c'); })];
  O.kersumur = [kerArt(42, 54, K => { for (const x of [5, 34]) K.box(x, 14, 3, 30, PLANK); K.poly([[0, 20], [10, 4], [32, 4], [42, 20]], P.biru); K.genteng(P.biru); K.box(8, 24, 26, 2, KY); K.p(20, 26, 1, 8, '#d3a56f'); K.box(17, 32, 7, 6, KY); K.ell(21, 43, 17, 9, STONE); K.ell(21, 40, 17, 8, STONE, { lum: .08 }); K.ell(21, 40, 12, 5, ['#0c2348', '#1a4a8a', '#2a6fb5', C.lb, C.c]); for (const x of [8, 15, 23, 31]) K.on(x, 45, 1, 5, STONE[1]); })];
  O.kerjemuran = [0, 1].map(v => kerArt(50, 36, K => { for (const x of [2, 45]) K.box(x, 4, 3, 31, PLANK); K.ln(3, 7, 24, 9, '#e8e0d0'); K.ln(24, 9, 46, 7, '#e8e0d0'); (v ? [['#c8404c', 8, 9, 10], ['#f4f0e8', 19, 8, 14], ['#4e8fe8', 30, 11, 9]] : [['#f4f0e8', 7, 12, 13], ['#e0a038', 22, 7, 10], ['#4cb89a', 32, 9, 12]]).forEach(([c, x, ww, hh]) => { K.box(x, 9, ww, hh, ramp5(c)); K.p(x + 1, 7, 1, 3, PLANK[3]); K.p(x + ww - 2, 7, 1, 3, PLANK[3]); }); }));
  O.kerbangku = [kerArt(34, 20, K => { K.box(3, 2, 28, 5, PLANK); K.box(1, 9, 32, 4, PLANK); for (const x of [3, 28]) K.box(x, 5, 3, 14, IRON); })];
  O.kergerobak = [kerArt(48, 36, K => { K.box(5, 12, 34, 13, PLANK); for (let x = 11; x < 39; x += 7) K.on(x, 13, 1, 11, PLANK[1]); K.box(3, 10, 38, 4, PLANK); K.limb([[39, 18], [47, 24]], 1.2, PLANK); for (let i = 0; i < 4; i++) K.ell(10 + i * 8, 8, 5, 5, ramp5(['#e0884c', '#78a850', '#d8b048', '#c85a4c'][i])); K.ell(14, 27, 7.5, 7.5, KY); K.ell(14, 27, 5, 5, [C.k, C.k, '#3a2a2c', '#3a2a2c', '#3a2a2c'], { sep: false }); K.ln(14, 21, 14, 33, KY[3]); K.ln(8, 27, 20, 27, KY[3]); K.p(13, 26, 3, 3, KY[4]); })];
  O.kertiang = [P.biru, P.merah].map(rp => kerArt(26, 84, K => { K.box(8, 77, 10, 6, STONE); K.box(12, 6, 2, 72, IRON); K.ell(13, 5, 3, 3, E); K.box(3, 11, 20, 2, IRON); K.panji(4, 13, 18, 40, rp); }));
  O.kerrambu = [kerArt(30, 44, K => { K.box(13, 8, 4, 35, PLANK); K.poly([[2, 8], [22, 8], [27, 12.5], [22, 17], [2, 17]], PLANK); K.poly([[28, 20], [8, 20], [3, 24.5], [8, 29], [28, 29]], PLANK); K.on(5, 12, 14, 1, PLANK[0]); K.on(10, 24, 14, 1, PLANK[0]); K.ell(15, 5, 3.4, 3.4, E); })];
  O.kerobor = [0, 1, 2, 3].map(f => kerArt(22, 48, K => { K.box(5, 43, 12, 4, G0); K.box(9, 24, 4, 20, E); K.poly([[3, 19], [19, 19], [15, 27], [7, 27]], E); K.on(4, 20, 14, 1, E[4]); api(K, 11, 19, f); }));
  O.kerkincir = [0, 1, 2, 3].map(kerKincir);
  // ---- Ruang Takhta ----
  O.kerpilar = [kerArt(34, 94, K => { K.silinder(17, 14, 20, 68, G0); for (let x = 9; x < 27; x += 4) K.on(x, 16, 1, 64, G0[1]); K.box(2, 80, 30, 6, G0, { lum: .1 }); K.box(0, 85, 34, 8, G0); K.box(2, 6, 30, 8, G0, { lum: .1 }); K.box(0, 0, 34, 7, G0, { lum: .1 }); K.p(3, 12, 28, 2, E[2]); K.p(3, 80, 28, 2, E[2]); K.panji(10, 24, 14, 32, P.biru); })];
  O.kertakhta = [kerArt(72, 100, K => { K.poly([[8, 92], [10, 26], [22, 12], [36, 4], [50, 12], [62, 26], [64, 92]], E); K.poly([[14, 90], [16, 30], [26, 19], [36, 13], [46, 19], [56, 30], [58, 90]], P.biru); for (let y = 30; y < 70; y += 8) for (let x = 20 + (y / 8 | 0) % 2 * 5; x < 54; x += 10) K.on(x, y, 2, 2, P.biru[4]); K.ell(36, 13, 7, 7, E); K.ell(36, 13, 4, 4, P.kaca, { sep: false }); K.p(34, 11, 2, 2, C.w); for (const x of [8, 60]) { K.p(x, 14, 4, 12, E[2]); K.ell(x + 2, 13, 4, 4, E); } K.box(16, 66, 40, 12, P.merah); K.box(14, 76, 44, 16, E); K.box(20, 80, 32, 10, P.biru); for (const x of [6, 54]) { K.box(x, 58, 12, 34, E); K.ell(x + 6, 58, 7, 5, E, { lum: .12 }); } K.box(2, 91, 68, 8, G0); })];
  O.kermeja = [kerArt(46, 38, K => { K.box(4, 18, 38, 18, PLANK); K.box(1, 14, 44, 6, PLANK); K.p(6, 20, 34, 12, P.biru[1]); K.on(6, 31, 34, 1, E[3]); K.box(8, 8, 14, 8, ['#8a7a60', '#c8b48c', '#ead9b0', '#f8ecca', '#fffaf0']); K.p(10, 10, 9, 1, '#6a5a48'); K.p(10, 12, 7, 1, '#6a5a48'); K.p(18, 13, 3, 3, C.r); K.box(27, 5, 4, 10, ['#a89880', '#d8c8a8', '#f4ead0', '#ffffff', '#ffffff']); K.p(28, 1, 2, 4, C.y); K.p(28, 0, 1, 2, C.o); K.ell(38, 11, 4, 4, ['#12507a', '#2a8ac8', '#41a6f6', '#73eff7', '#ffffff']); })];
  // bendera kecil di puncak menara, 4 frame
  SPR.kerbendera = [P.biru, P.merah].map(rp => [0, 1, 2, 3].map(f => spr(22, 18, (R) => { R(1, 1, 1, 16, E[2]); for (let i = 0; i < 17; i++) { const d = Math.round(Math.sin(i * .5 - f * 1.57) * (1 + i * .08)), t = Math.max(3, 9 - (i > 11 ? i - 11 : 0)); R(2 + i, 3 + d + (i > 11 ? (i - 11) / 2 | 0 : 0), 1, t, rp[i % 6 < 3 ? 3 : 2]); if (i > 3 && i < 9) R(2 + i, 6 + d, 1, 2, E[3]); } })));
}

// ---------------- PENGHUNI ----------------
const KER_ZIRAH = { id: 'enc', d: '#3a4668', m: '#7488ac', l: '#b0c4dc', h: '#ffffff', v: '#73eff7', a: '#ffcd75', a2: '#b07820' }, KER_JUBAH = ['#0e1846', '#1d3788', '#2d5cc0', '#4e8fe8', '#a8deff'];
const kerOrang = (o, extra) => person(o).map((c, i) => { if (extra) { const g = c.getContext('2d'); extra((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y + FRAMES[i].bob, w, h); }, i); } return c; });
const kerZirah = (pal = {}, cape = KER_JUBAH) => { const Z = { ...KER_ZIRAH, ...pal, cape }; return { helm: Z, body: Z, legs: Z }; };
function kerOrangSprites() {
  const E = KER_P.emas, F = SPR.npcF, mahkota = (R, y = 0) => { R(5, 2 + y, 14, 1, '#14101f'); R(6, 3 + y, 12, 3, E[2]); R(6, 5 + y, 12, 1, E[1]); for (const x of [6, 9, 11, 14, 17]) { R(x, 1 + y, 1, 2, E[3]); } R(11, 0 + y, 2, 3, E[4]); R(8, 4 + y, 1, 1, C.r); R(11, 4 + y, 2, 1, C.c); R(15, 4 + y, 1, 1, C.r); };
  const tombak = R => { R(20, 2, 3, 28, '#14101f'); R(21, 4, 1, 25, PLANK[3]); R(20, 0, 3, 5, '#14101f'); R(21, 0, 1, 5, '#e8f0f8'); R(20, 5, 3, 1, C.r); };
  Object.assign(F, {
    kerratu: kerOrang({ coat: ramp5('#3a55b8'), trim: C.y, robe: true, hair: ramp5('#d8c0e8'), long: true, cape: ramp5('#a83c6a'), skin: '#e8b48c', eye: '#5a2a8a' }, R => { mahkota(R); R(9, 17, 6, 1, C.y); R(11, 18, 2, 2, C.c); R(3, 21, 3, 2, C.y); R(4, 23, 1, 5, C.y); R(5, 26, 1, 1, C.y); }),
    kerpatih: kerOrang({ coat: ramp5('#4a2a6a'), trim: C.c, robe: true, bald: RP.steel, beard: ['#6a5a70', '#9a8aa0', '#c8b8c8', '#ece0e8', '#ffffff'], monocle: true }, R => { R(17, 19, 5, 6, '#14101f'); R(18, 20, 3, 4, '#f4ead0'); R(18, 21, 2, 1, '#8a6a4a'); }),
    kerpengawal: kerOrang(kerZirah({ v: '#ffcd75' }, ramp5('#a83c4a')), tombak),
    kergerbang1: kerOrang(kerZirah(), tombak), kergerbang2: kerOrang(kerZirah({ v: '#a7f070' }), tombak),
    kerkapten: kerOrang({ ...kerZirah({}, ramp5('#b13e53')), helm: null, hair: ramp5('#c8542c'), long: true, skin: '#d8a078', brow: '#8a3418' }, R => { R(14, 12, 1, 3, '#a05a48'); }),
    kerprof: kerOrang({ coat: ramp5('#6a48a4'), trim: '#ffffff', robe: true, hair: ramp5('#d8dce4'), glasses: true, mustache: '#e8ecf0' }, R => { R(4, 4, 16, 2, '#14101f'); R(5, 2, 14, 2, '#2c1c58'); R(4, 3, 16, 1, '#43307c'); R(19, 4, 1, 5, C.y); }),
    kermurid: kerOrang({ coat: ramp5('#8068c0'), pants: ramp5('#2c3354'), hair: ramp5('#2a2030'), scarf: ramp5('#ffcd75'), skin: '#c88a5c', boot: RP.wood }, R => { R(2, 19, 5, 5, '#14101f'); R(3, 20, 3, 3, C.r); }),
    kernotaris: kerOrang({ coat: ramp5('#2f6a5a'), trim: C.y, robe: true, hair: ramp5('#5c3a24'), glasses: true, hat: ramp5('#1f4a42') }, R => { R(17, 20, 5, 4, '#14101f'); R(18, 21, 3, 2, C.r); }),
    kercaesar: kerOrang({ coat: ramp5('#e8e0d0'), pants: ramp5('#8a5a3a'), hair: ramp5('#6a3a2a'), long: true, skin: '#e0a880', scarf: ramp5('#c8404c'), belt: C.r }, R => { for (const x of [5, 7, 9, 14, 16, 18]) R(x, 5 + (x % 3), 2, 1, x % 2 ? C.g : C.lg); }),
    kerpandai: kerOrang({ coat: ramp5('#5a4a48'), pants: ramp5('#3a3040'), bald: ramp5('#4a2a20'), beard: ramp5('#8a4a2a'), skin: '#b87850', glove: ramp5('#6a4028'), boot: RP.wood }, R => { R(8, 17, 8, 8, '#7a4a2c'); R(9, 18, 6, 1, '#a06a40'); R(20, 17, 3, 4, '#6a7f9c'); R(21, 21, 1, 4, PLANK[2]); }),
    kerinap: kerOrang({ coat: ramp5('#b8506a'), trim: '#ffffff', robe: true, hair: ramp5('#a8a0b0'), skin: '#f0c4a0' }, R => { R(9, 1, 6, 4, '#8a8294'); R(10, 1, 3, 1, '#d8d0e0'); R(8, 19, 8, 8, '#f4f0e8'); R(3, 20, 2, 3, C.y); }),
    kerramal: kerOrang({ coat: ramp5('#1f4a8a'), trim: C.lvio, robe: true, hair: ramp5('#1c1430'), long: true, band: '#9d65d8', eye: '#7a3fb8', skin: '#b87c5c' }, R => { R(17, 18, 6, 6, '#14101f'); R(18, 19, 4, 4, C.vio); R(18, 19, 2, 1, C.lvio); R(19, 20, 1, 1, C.w); }),
    kersuster: kerOrang({ coat: ramp5('#e4e0ea'), trim: '#4e8fe8', robe: true, hair: ramp5('#e4e0ea'), long: true, skin: '#e8b890' }, R => { R(8, 6, 8, 1, '#4e8fe8'); R(11, 18, 2, 5, C.y); R(10, 19, 4, 1, C.y); }),
  });
  for (const k in F) if (k.startsWith('ker')) SPR.npc[k] = F[k][0];
  // penjaga patroli punya tiga arah
  const Z = kerZirah(), P = SPR.kerjaga = {}; for (const d of ['down', 'up', 'side']) P[d] = FRAMES.slice(0, 6).map((_, f) => human(d, f, Z)); P.right = P.side; P.left = P.side.map(flipH);
}

function kerajaanSprites() {
  const O = SPR.obj, R0 = ['biru', 'merah', 'teal', 'ungu', 'jingga', 'abu'].map(k => KER_P[k]);
  O.kerumah = []; for (let b = 0; b < 5; b++) for (let k = 0; k < 3; k++) O.kerumah.push(kerRumah(b, R0[(b + k * 2) % 6])); // v = bentuk * 3 + warna
  O.keristana = [kerIstana()]; O.kergerbang = [kerGerbang()]; O.kermenara = [kerMenaraTembok(false), kerMenaraTembok(true)];
  O.kerbalai = [kerBalai(KER_P.merah, 0), kerBalai(KER_P.teal, 1)]; O.kerkatedral = [kerKatedral()]; O.kerakademi = [kerAkademi()]; O.kerbarak = [kerBarak()];
  O.kertoko = [kerToko(0, KER_P.jingga), kerToko(1, KER_P.abu), kerToko(2, KER_P.ungu), kerToko(3, KER_P.merah), kerToko(4, KER_P.teal)]; O.kerkios = [0, 1, 2, 3, 4].map(kerKios);
  kerBenda(); kerOrangSprites();
  const daun = (s, col, tip) => spr(14, 17, R => { const r = rng(s); for (let i = 0; i < 5; i++) { const x = 1 + i * 3, y = 2 + (r() * 4 | 0); R(x, y + 4, 1, 12 - y, col); R(x, y, 1, 5, tip); R(x + 1, y + 1, 1, 3, mix(tip, '#6a4010', .3)); } }, null);
  SPR.deco.kergandum = [daun(1, '#8f8a30', '#f0c860'), daun(2, '#a09038', '#e8b84c')];
}

// ---------------- UBIN & GAMBAR TANAH ----------------
function kerajaanUbin(mk) { // tekstur 64x64 per jenis tanah, dipanggil buildRigid() di world.js
  const lempeng = (w, h, cs, d, l) => (R, r) => { for (let y = 0, k = 0; y < 64; y += h, k++) for (let x = -w; x < 64; x += w) { const o = k % 2 * (w >> 1), c = cs[r() * cs.length | 0]; R(x + o, y, w, h, d); R(x + o, y, w - 1, h - 1, c); R(x + o, y, w - 1, 1, l); R(x + o, y, 1, h - 1, l); if (r() < .3) R(x + o + 2 + r() * (w - 6), y + 2 + r() * (h - 5), 2, 1, d); } };
  const teras = mk(905, lempeng(16, 8, ['#b7b4c6', '#c3c0cf', '#aeabc0'], '#7d7a96', '#dcd8e0'));
  const marmer = mk(903, (R, r) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const a = (x + y) % 2, X = x * 16, Y = y * 16; R(X, Y, 16, 16, a ? '#b4b9cc' : '#bdb9c8'); R(X, Y, 15, 15, a ? '#d6dae4' : '#eae5e0'); R(X + 1, Y + 1, 14, 14, a ? '#c9cedc' : '#dcd6d6'); for (let i = 0; i < 3; i++) R(X + 2 + r() * 10, Y + 2 + r() * 11, 3, 1, a ? '#bcc3d5' : '#cfc9cd'); R(X, Y, 1, 1, '#c89a40'); } });
  return {
    [T.KJALAN]: mk(901, lempeng(16, 16, ['#a7abbd', '#b0b4c4', '#9fa4b8', '#abb0c0'], '#727990', '#c9ccd6')), [T.KMARMER]: marmer, [T.KPAGAR]: marmer, [T.KTERAS]: teras, [T.KTEMBOK]: mk(906, lempeng(16, 8, ['#5f6884', '#687290', '#59617c'], '#3f4660', '#7f8aa6')),
    [T.KBATU]: mk(902, (R, r) => { R(0, 0, 64, 64, '#565d76'); for (let y = 0, k = 0; y < 64; y += 8, k++) for (let x = -8; x < 64; x += 8) { const o = k % 2 * 4, c = ['#7e869c', '#868ea4', '#767e95', '#8d95a9'][r() * 4 | 0]; R(x + o + 1, y, 6, 7, c); R(x + o, y + 1, 8, 5, c); R(x + o + 1, y, 6, 1, '#a4abbc'); R(x + o, y + 1, 1, 4, '#989fb2'); R(x + o + 1, y + 6, 6, 1, '#646c84'); R(x + o + 7, y, 1, 8, '#565d76'); } }),
    [T.KTANGGA]: mk(904, R => { for (let y = 0; y < 64; y += 8) { R(0, y, 64, 8, '#cfcbd4'); R(0, y, 64, 2, '#f4f0ea'); R(0, y + 5, 64, 3, '#8f8ba6'); R(0, y + 5, 64, 1, '#aaa6ba'); } }),
    [T.KPASIR]: mk(907, (R, r) => { R(0, 0, 64, 64, '#c4a474'); for (let i = 0; i < 26; i++) R(r() * 58, r() * 62, 4 + r() * 6, 2, i % 2 ? '#b99868' : '#cfb084'); for (let i = 0; i < 40; i++) R(r() * 64, r() * 64, 1, 1, i % 2 ? '#a08050' : '#e2c89c'); }),
    [T.KLADANG]: mk(908, (R, r) => { for (let y = 0; y < 64; y += 8) { R(0, y, 64, 8, '#7a5434'); R(0, y, 64, 2, '#9a7048'); R(0, y + 5, 64, 3, '#5a3c26'); for (let i = 0; i < 7; i++) R(r() * 62, y + 2 + r() * 2, 2, 1, '#b08858'); } }),
    [T.KSEMAK]: mk(909, (R, r) => { R(0, 0, 64, 64, LEAF[1][2]); for (let i = 0; i < 210; i++) { const x = r() * 62, y = r() * 62, k = r(); R(x, y, 3, 2, k < .4 ? LEAF[1][1] : k < .8 ? LEAF[1][3] : LEAF[0][2]); if (k > .7) R(x, y, 1, 1, LEAF[1][4]); } }),
  };
}
const KER_LANTAI = new Set([T.KJALAN, T.KBATU, T.KMARMER, T.KTANGGA, T.KPASIR]);
const KER_BAYANG = []; // bayangan bangunan & benda: [jenis, x, y, w, h] dalam pixel
function kerajaanTanah(c, ec, W) { // detail di atas ubin dasar, dipanggil bakeOver() sebelum bayangan benda
  const at = (x, y) => W.tile[idx(x, y)], R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); }, KT = T.KTEMBOK, G0 = KER_P.gading, W0 = KER_P.tembok, E = KER_P.emas;
  // hiasan jalan raya, alun-alun, dan karpet
  const ax = KER.gx * TS + 8;
  for (let y = 151 * TS; y < 184 * TS; y += 16) if (y < 168 * TS || y >= 181 * TS) { for (const s of [-1, 1]) { R(ax + s * 37 - 2, y, 4, 16, '#6f7ba6'); R(ax + s * 37 - 1, y, 2, 16, '#8fa0d0'); R(ax + s * 37 - 1, y + 7, 2, 2, E[3]); } if (y / 16 % 3 === 0) for (let i = 0; i < 6; i++) { R(ax - i, y + 2 + i, i * 2 + 1, 1, '#7f8cba'); R(ax - i, y + 14 - i, i * 2 + 1, 1, '#7f8cba'); } }
  { const px = ax, py = 174 * TS + 12, r2 = 104; // cakram sandi raksasa di lantai alun-alun
    for (let y = -r2; y <= r2; y++) for (let x = -r2; x <= r2; x++) {
      const d = Math.hypot(x, y); if (d > r2 || d < 34) continue; const a = (Math.atan2(y, x) / Math.PI + 1) * 13, q = a % 1; let col = null;
      if (d > r2 - 2 || Math.abs(d - 82) < 1 || Math.abs(d - 60) < 1) col = '#6d6a8c'; else if (d > r2 - 5) col = E[2]; else if (d > 82) col = Math.abs(q - .5) > .5 - 1.1 / (d * .24) ? '#6d6a8c' : (a | 0) % 2 ? '#c6d0e4' : '#e4dfdc'; else if (d > 60) col = Math.abs(q - .5) > .5 - 1.1 / (d * .24) ? '#4a5a94' : (a | 0) % 2 ? '#5f7cc0' : '#7f9ad4'; else if (d > 57) col = E[2]; else continue;
      R(px + x, py + y, 1, 1, col);
    }
    c.font = '8px monospace'; const huruf = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; // huruf 3x5 digambar sendiri supaya tetap pixel
    const F3 = { A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101110011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111' };
    for (let i = 0; i < 26; i++) for (const [rr, k, col] of [[92, 0, '#4a4768'], [71, 3, '#fff4c8']]) { const a = (i + .5) / 13 * Math.PI - Math.PI, x0 = Math.round(px + Math.cos(a) * rr) - 1, y0 = Math.round(py + Math.sin(a) * rr) - 2, h = F3[huruf[(i + k) % 26]]; for (let j = 0; j < 15; j++) if (h[j] === '1') R(x0 + j % 3, y0 + (j / 3 | 0), 1, 1, col); } }
  for (const [y0, y1] of [[180 * TS + 8, 186 * TS], [198 * TS, 206 * TS]]) { R(ax - 18, y0, 36, y1 - y0, '#5a1830'); R(ax - 17, y0, 34, y1 - y0, '#a8344a'); for (const s of [-14, 13]) R(ax + s, y0, 1, y1 - y0, E[3]); for (let y = y0; y < y1; y += 8) { R(ax - 1, y + 2, 2, 4, '#d4625a'); R(ax - 3, y + 3, 6, 2, '#d4625a'); } for (let y = Math.ceil(y0 / 8) * 8; y < y1; y += 8) { const t = at(KER.gx, y >> 4); if (t === T.KTANGGA) { R(ax - 17, y + 5, 34, 3, '#7a2038'); R(ax - 17, y, 34, 1, '#d4625a'); } } }

  for (let y = 142; y < 218; y++) for (let x = 68; x < 178; x++) {
    const t = at(x, y), X = x * TS, Y = y * TS, n = at(x, y - 1), s = at(x, y + 1), w = at(x - 1, y), e = at(x + 1, y);
    if (t === T.STREAM) { // parit: tepi batu tegak lurus menutup tepi alami
      if (x < 77 || y < 155) continue; const B = (cx, a, b, ww, hh) => { cx.fillStyle = W0[1]; cx.fillRect(a, b, ww, hh); cx.fillStyle = W0[3]; ww > hh ? cx.fillRect(a, b, ww, 2) : cx.fillRect(a, b, 2, hh); cx.fillStyle = W0[0]; if (ww > hh) { cx.fillRect(a, b + hh - 1, ww, 1); cx.fillRect(a + 7, b, 1, hh); } else { cx.fillRect(a + ww - 1, b, 1, hh); cx.fillRect(a, b + 7, ww, 1); } };
      for (const cx of [c, ec]) { if (n !== T.STREAM) { B(cx, X, Y - 3, 16, 6); cx.fillStyle = W0[0]; cx.fillRect(X, Y + 3, 16, 4); cx.fillStyle = 'rgba(8,10,40,.35)'; cx.fillRect(X, Y + 7, 16, 3); } if (s !== T.STREAM) B(cx, X, Y + 13, 16, 6); if (w !== T.STREAM) B(cx, X - 3, Y, 6, 16); if (e !== T.STREAM) B(cx, X + 13, Y, 6, 16); }
    } else if (t === KT) {
      let d = 0; while (d < 3 && at(x, y + d + 1) === KT) d++;
      if (d < 2 && s !== undefined) { // muka tembok 2 petak
        for (let k = 0; k < 2; k++) for (let i = -1; i < 2; i++) { const o = (y * 2 + k) % 2 * 8, v = hash2(x + i, y * 2 + k, 41); c.save(); c.beginPath(); c.rect(X, Y, 16, 16); c.clip(); R(X + i * 16 + o, Y + k * 8, 16, 8, W0[1]); R(X + i * 16 + o, Y + k * 8, 15, 7, v < .2 ? W0[3] : v < .5 ? '#6b748d' : W0[2]); R(X + i * 16 + o, Y + k * 8, 15, 1, W0[3]); c.restore(); }
        if (d === 1) { R(X, Y, 16, 4, 'rgba(20,20,50,.45)'); } else { R(X, Y + 11, 16, 5, STONE[1]); R(X, Y + 11, 16, 1, STONE[3]); R(X + (x % 2 ? 4 : 12), Y + 11, 1, 5, STONE[0]); R(X, Y + 16, 16, 5, 'rgba(10,10,36,.3)'); }
      } else { // jalur di atas tembok dengan gerigi di tepinya
        R(X, Y, 16, 16, (x + y) % 2 ? '#7d879f' : '#76809a'); R(X, Y + 15, 16, 1, '#5f6880'); R(X + 15, Y, 1, 16, '#5f6880');
        const g = (a, b, ww, hh) => { R(a, b, ww, hh, W0[0]); R(a, b, ww, hh - 1, W0[2]); R(a, b, ww, 2, W0[4]); }, luar = (a, b) => at(a, b) !== KT;
        if (luar(x, y - 1)) { g(X, Y - 3, 6, 9); g(X + 9, Y - 3, 6, 9); } if (d === 2) { g(X, Y + 10, 6, 9); g(X + 9, Y + 10, 6, 9); }
        if (luar(x - 1, y)) { R(X, Y, 4, 16, W0[0]); g(X - 1, Y, 6, 6); g(X - 1, Y + 9, 6, 6); } if (luar(x + 1, y)) { R(X + 12, Y, 4, 16, W0[0]); g(X + 11, Y, 6, 6); g(X + 11, Y + 9, 6, 6); if (at(x + 1, y) !== T.STREAM) R(X + 17, Y, 5, 16, 'rgba(10,10,36,.3)'); }
      }
    } else if (t === T.KSEMAK) { const H = t;
      if (s !== H) { R(X, Y + 9, 16, 7, LEAF[1][0]); for (let i = 0; i < 6; i++) R(X + hash2(x, y, i) * 14, Y + 10 + hash2(y, x, i) * 5, 2, 1, LEAF[1][1]); R(X, Y + 16, 16, 4, 'rgba(10,10,36,.28)'); } if (n !== H) { R(X, Y - 2, 16, 3, LEAF[1][3]); for (let i = 0; i < 4; i++) R(X + i * 4 + hash2(x, y, 50 + i) * 3, Y - 2, 2, 1, LEAF[1][4]); } if (w !== H) R(X, Y - (n !== H ? 2 : 0), 2, 16, LEAF[1][3]); if (e !== H) { R(X + 14, Y, 2, 16, LEAF[1][0]); }
    } else if (t === T.KPAGAR) { const H = v => v === T.KPAGAR, mendatar = H(w) || H(e);
      R(X, Y + 13, 16, 3, 'rgba(10,10,36,.28)');
      if (mendatar) { R(X, Y + 1, 16, 5, G0[1]); R(X, Y + 1, 16, 4, G0[3]); R(X, Y + 1, 16, 1, G0[4]); for (const i of [2, 7, 12]) { R(X + i, Y + 6, 3, 6, G0[2]); R(X + i, Y + 6, 1, 6, G0[4]); R(X + i + 2, Y + 6, 1, 6, G0[1]); } R(X, Y + 11, 16, 3, G0[2]); R(X, Y + 13, 16, 1, G0[0]); }
      if (!H(w) || !H(e) || !mendatar || x % 5 === 1) { R(X + 3, Y - 4, 10, 18, G0[0]); R(X + 4, Y - 3, 8, 16, G0[2]); R(X + 4, Y - 3, 3, 16, G0[4]); R(X + 2, Y - 6, 12, 4, G0[3]); R(X + 2, Y - 6, 12, 1, G0[4]); R(X + 6, Y - 9, 4, 3, E[3]); }
    } else if (t === T.KTERAS) { // muka teras istana
      if (n !== t) { R(X, Y, 16, 4, G0[3]); R(X, Y, 16, 1, G0[4]); R(X, Y + 4, 16, 2, 'rgba(20,16,50,.4)'); } if (s !== t) { R(X, Y + 12, 16, 4, STONE[2]); R(X, Y + 12, 16, 1, STONE[4]); R(X, Y + 16, 16, 5, 'rgba(10,10,36,.3)'); }
      if (x % 5 === 1) { R(X + 3, Y, 10, 16, G0[2]); R(X + 3, Y, 2, 16, G0[4]); R(X + 11, Y, 2, 16, G0[1]); } else if (hash2(x, y, 91) < .5) for (let i = 0; i < 9; i++) R(X + hash2(x, i, 92) * 14, Y + hash2(y, i, 93) * 13, 3, 2, LEAF[1][1 + i % 3]); // tanaman rambat
      if (w === T.KTANGGA) R(X, Y - 2, 4, 18, G0[3]); if (e === T.KTANGGA) R(X + 12, Y - 2, 4, 18, G0[3]);
    } else if (KER_LANTAI.has(t)) { // bibir jalan di tepi rumput
      const L = v => v === T.GRASS_V || v === T.GRASS_P || v === T.TALL || v === T.FLOWER; if (t === T.KTANGGA) continue; const hi = t === T.KPASIR ? '#8a5a3a' : '#c3c8d4', lo = t === T.KPASIR ? '#5c3a24' : '#535a72';
      if (L(n)) { R(X, Y, 16, 3, hi); R(X, Y + 3, 16, 1, lo); } if (L(s)) { R(X, Y + 13, 16, 2, hi); R(X, Y + 15, 16, 1, lo); } if (L(w)) { R(X, Y, 3, 16, hi); R(X + 3, Y, 1, 16, lo); } if (L(e)) { R(X + 12, Y, 3, 16, hi); R(X + 15, Y, 1, 16, lo); }
    } else if (t === T.KLADANG) { if (n !== t) R(X, Y, 16, 2, '#b88c5c'); if (s !== t) R(X, Y + 14, 16, 2, '#4a301e'); }
  }
  for (const [k, x, y, w, h] of KER_BAYANG) if (k) { c.fillStyle = 'rgba(10,10,36,.28)'; c.fillRect(x + 6, y - 4, w, 9); c.fillRect(x + 8, y + 5, w - 6, 2); for (let i = 0; i < 5; i++) c.fillRect(x + w, y - h + i * 4, 10 - i, h - 4 - i * 4 > 0 ? 4 : 0); } else pxEllipse(c, x, y, w, h, 'rgba(10,10,36,.26)');
}

// ---------------- MEMBANGUN KOTA ----------------
const KER_PINTU = [], KER_BENDERA = [], KER_RONDA = [], KER_SPOT = {}; // pintu yang bisa diperiksa, bendera berkibar, jalur patroli, titik penting
const KER_KATA_PINTU = ['Terkunci. Di keset tertulis: "Selamat datang, setelah verifikasi."', 'Ada celah surat dengan label: "Hanya menerima pesan terenkripsi. Brosur juga."', 'Dari dalam: "Password-nya apa?" ... "Salah. Dan jangan teriak, nanti kedengaran tetangga."', 'Di pintu ada dua lubang kunci. Pemiliknya serius soal 2FA.', 'Tertempel catatan: "Kunci cadangan TIDAK ada di bawah pot. Berhenti memeriksa."', 'Terdengar suara mengeja: "Alfa, tujuh, garing, x besar..." Seseorang sedang mengetik passphrase sambil bicara. Jangan ditiru.', 'Ada stiker: "Rumah ini dilindungi matematika."', 'Pintunya terbuka sedikit, lalu menutup lagi. "Maaf, sesimu sudah kedaluwarsa."', 'Gagang pintunya hangat. Bau roti. Tidak ada yang membukakan.', 'Papan kecil: "Dijual: 1 gembok, hilang kuncinya. Cocok untuk pecinta teka-teki."'];

function kerajaanBangun(S) {
  const X = KER.gx, O = SPR.obj, mir = x => 2 * X - x;
  const B = (type, x, y, fw, fh, v = 0, o = {}) => { // bangunan & benda: (x, y) = petak kiri BAWAH, fh ke atas
    const L = O[type], im = L[v % L.length], w = im.width, h = im.height, q = S.taruh(type, x, y - fh + 1, fw, fh, v, { mini: true, luas: Math.max(w / 2, h) + 10, ...o });
    if (h > 40 && !o.tetap) q.pudar = [h * .6, w * .46, h * .42]; const cx = x * TS + fw * 8, by = (y + 1) * TS; KER_BAYANG.push(w > 58 ? [1, cx - w / 2 + 4, by, w - 10, fh * 16] : [0, cx + 2, by - 2, Math.round(w * .44), 4]); return q;
  }, gedung = (type, x, y, fw, fh, v, o) => B(type, x, y, fw, fh, v, { jendela: true, ...o });
  const pintu = (x, y, teks, o) => KER_PINTU.push({ x: x * TS + 8, y: y * TS + 14, tx: x, ty: y, teks, ...o }), lampu = (x, y) => B('kerlampu', x, y, 1, 1, 0, { light: 'yel', lh: 34, tetap: true }), bendera = (px, py, by, k = 0) => KER_BENDERA.push({ x: px, y: py, by, k });
  const semak = (ax, ay, bx, by) => S.kotak(ax, ay, bx, by, T.KSEMAK), topi = (x, y, v) => B('kertopiari', x, y, 1, 1, v, { tetap: true }), cemara = (x, y, v = 0) => B('kercemara', x, y, 1, 1, v), bunga = (ax, ay, bx, by, w) => { for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) for (const o of [-4, 4]) S.hias('flower', x, y, w == null ? hash2(x, y, 7 + o) * 4 | 0 : w, o, -hash2(x, y, 9 + o) * 6 | 0); };
  KER_BAYANG.length = KER_PINTU.length = KER_BENDERA.length = KER_RONDA.length = 0;

  // 1) parit, tembok, halaman dalam. Jalan ke Kampung Open Source melewati sudut parit, jadi dibelokkan mengitarinya
  S.kotak(73, 157, 80, 164, T.GRASS_P); S.jalan(87, 152, 75, 152, T.DIRT, 0, 0); S.jalan(75, 152, 72, 164, T.DIRT, 1, 0);
  S.kunci(77, 153, 171, 216); S.kotak(77, 155, 171, 216, T.STREAM); S.kotak(KER.x0, KER.y0, KER.x1, KER.y1, T.KTEMBOK); S.kotak(KER.x0 + 2, KER.y0 + 3, KER.x1 - 2, KER.y1 - 3, T.GRASS_V);
  S.kotak(X - 2, 151, X + 2, 162, T.KJALAN, true); S.kotak(X - 5, 149, X + 5, 152, T.KJALAN, true); S.kotak(X - 1, 149, X + 1, 150, T.KJALAN, true);
  // 2) jalan
  S.kotak(82, 172, 166, 175, T.KJALAN, true); S.kotak(X - 7, 161, X + 7, 164, T.KJALAN, true); S.kotak(X - 2, 165, X + 2, 181, T.KJALAN, true); S.kotak(X - 12, 168, X + 12, 180, T.KJALAN, true);
  S.kotak(82, 166, 105, 171, T.KBATU, true); S.kotak(136, 166, 166, 171, T.KPASIR, true); S.kotak(106, 168, 108, 171, T.KBATU, true); S.kotak(134, 168, 135, 171, T.KBATU, true);
  for (const y of [181, 188, 195, 202, 209]) S.kotak(82, y, 104, y + 1, T.KBATU, true); S.kotak(82, 176, 83, 210, T.KBATU, true); S.kotak(93, 176, 95, 210, T.KBATU, true); S.kotak(90, 190, 98, 194, T.KBATU, true);
  S.kotak(138, 188, 166, 190, T.KBATU, true); S.kotak(138, 176, 139, 210, T.KBATU, true); S.kotak(148, 176, 150, 190, T.KBATU, true); S.kotak(155, 191, 156, 210, T.KBATU, true); S.kotak(165, 191, 166, 210, T.KBATU, true); for (const y of [196, 203, 209]) S.kotak(157, y, 164, y + 1, T.KBATU, true);
  // 3) teras istana dan taman kerajaan
  S.kotak(106, 184, 136, 200, T.KMARMER, true); S.kotak(X - 2, 182, X + 2, 183, T.KTANGGA, true); S.kotak(106, 201, 136, 201, T.KPAGAR); S.kotak(106, 202, 136, 203, T.KTERAS); S.kotak(X - 3, 201, X + 3, 201, T.KMARMER, true); S.kotak(X - 3, 202, X + 3, 203, T.KTANGGA, true);
  S.kotak(106, 183, X - 3, 183, T.KPAGAR); S.kotak(X + 3, 183, 136, 183, T.KPAGAR); semak(105, 183, 105, 210); semak(137, 183, 137, 210); for (const x of [105, 137]) { S.kotak(x, 188, x, 189, T.KMARMER, true); S.kotak(x, 209, x, 210, T.KBATU, true); }
  S.kotak(X - 3, 204, X + 3, 210, T.KMARMER, true); S.kotak(106, 209, 136, 210, T.KBATU, true); S.kotak(X - 3, 209, X + 3, 210, T.KMARMER, true);
  for (const s of [0, 1]) { const m = x => s ? mir(x) : x, kt = (a, b, c, d, t) => S.kotak(Math.min(m(a), m(c)), b, Math.max(m(a), m(c)), d, t); // empat bidang taman berpagar tanaman
    kt(107, 205, 116, 208, T.KSEMAK); kt(108, 206, 111, 207, T.GRASS_V); kt(113, 206, 115, 207, T.GRASS_V); for (const [a, b] of [[108, 111], [113, 115]]) bunga(Math.min(m(a), m(b)), 206, Math.max(m(a), m(b)), 207, a === 108 ? 0 : 1); cemara(m(106), 208, s);
  }
  B('kerpatung', X - 3, 207, 1, 1, 1); B('kerpatung', X + 3, 207, 1, 1, 1); for (const x of [X - 4, X + 4]) B('kerobor', x, 200, 1, 1, 0, { anim: 8, light: 'yel', lh: 34, tetap: true });

  // 4) istana: badan 19 x 12 petak, pintu depan di selatan, gapura karpet di ujung jalan raya
  gedung('keristana', 112, 197, 19, 12, 0, { tetap: true }); { const x0 = X * TS + 8 - 160, y0 = 198 * TS - 230; for (const [a, b] of [[25, 28], [295, 28], [86, 6], [234, 6], [160, 32]]) bendera(x0 + a, y0 + b, 198 * TS); }
  for (const x of [X - 3, X + 3]) S.duduk(x, 184); S.o.objects.push({ type: 'kergapura', x: X, y: 184, fw: 1, fh: 1, v: 0, mini: true, luas: 90 }); KER_BAYANG.push([0, X * TS + 8, 185 * TS - 4, 46, 5]);
  KER_SPOT.pintu = { x: X, y: 197 }; KER_SPOT.gapura = { x: X, y: 185 };
  for (const x of [107, mir(107)]) for (const y of [186, 191, 194, 198]) topi(x, y, y % 3); for (const x of [110, mir(110)]) { lampu(x, 185); lampu(x, 200); } for (const x of [109, mir(110)]) B('kerbangku', x, 193, 2, 1, 0, { tetap: true });
  S.kiosk(113, 199, 'Istana Cipher');

  // 5) gerbang, menara tembok, tiang panji
  for (const a of [115, 125]) { S.duduk(a, 158, 4, 3); } S.o.objects.push({ type: 'kergerbang', x: 115, y: 158, fw: 13, fh: 3, v: 0, mini: true, jendela: true, luas: 180, pudar: [104, 74, 40] }); { const x0 = X * TS + 8 - 108, y0 = 161 * TS - 168; for (const a of [32, 184]) bendera(x0 + a, y0 + 5, 161 * TS); }
  const mt = (x, y, v) => { B('kermenara', x, y, 3, 2, v, { jendela: true, tetap: true }); if (v) bendera(x * TS + 24, (y + 1) * TS - 133, (y + 1) * TS); };
  for (const x of [79, 167]) { mt(x, 160, 1); mt(x, 213, 1); for (const y of [174, 187, 200]) mt(x, y, 0); } for (const x of [93, 106, 134, 148]) mt(x, 160, 0); for (const x of [93, 107, 133, 146]) { mt(x, 213, 0); delete S.o.objects[S.o.objects.length - 1].tetap; S.o.objects[S.o.objects.length - 1].pudar = [72, 26, 44]; }
  for (const x of [X - 5, X + 5]) { B('kertiang', x, 152, 1, 1, 0); B('kertiang', x, 167, 1, 1, 0, { tetap: true }); lampu(x, 150); } for (const x of [X - 4, X + 4]) for (const y of [166, 182]) cemara(x, y); for (const x of [X - 7, X + 7]) cemara(x, 166, 1);
  S.kiosk(X - 6, 163, 'Gerbang Kerajaan'); S.papan(X + 6, 163, 'KERAJAAN CIPHER\nBarat: Pasar, Penginapan, Permukiman.\nTimur: Barak, Katedral, Akademi, Taman Labirin.\nSelatan: Istana. Ikuti jalan raya.'); S.papan(X + 8, 151, 'GERBANG KERAJAAN CIPHER\nSiapkan identitas dan faktor kedua.\nTombak dititipkan kecuali kamu penjaga.');

  // 6) alun-alun
  B('kerfontana', X - 3, 176, 7, 4, 0, { anim: 7, light: 'cyan', lh: 50 }); for (const [x, y, v] of [[115, 170, 0], [127, 170, 0], [111, 179, 1], [131, 179, 1]]) B('kerpatung', x, y, 1, 1, v, { tetap: true });
  B('kerkuncipublik', X - 8, 179, 3, 1, 0, { tetap: true }); B('kerkuncipublik', X + 6, 179, 3, 1, 0, { tetap: true }); for (const [x, y] of [[X - 4, 170], [X + 4, 170], [X - 4, 179], [X + 4, 179], [109, 174], [133, 174]]) lampu(x, y); for (const [x, y] of [[112, 170], [129, 170]]) B('kerbangku', x, y, 2, 1, 0, { tetap: true });
  KER_PINTU.push({ x: (X - 6) * TS - 8 + 0, y: 179 * TS + 14, tx: X - 7, ty: 179, label: 'Baca', fn: () => kerPrasasti(0) }, { x: (X + 7) * TS + 8, y: 179 * TS + 14, tx: X + 7, ty: 179, label: 'Baca', fn: () => kerPrasasti(1) });
  gedung('kerbalai', 107, 167, 7, 7, 0); pintu(110, 167, 'Balai Kota. Jam buka 08:00-08:01. "Datanglah dengan formulir, sidik jari, dan kesabaran."'); gedung('kerbalai', 129, 167, 7, 7, 1); pintu(132, 167, 'Kantor Sertifikat. Antrean hari ini: 1 naga, 3 router, dan seseorang yang mengaku bernama "localhost".');
  for (const s of [0, 1]) { const m = x => s ? mir(x) : x; for (const x of [107, 110, 113, 116]) topi(m(x), 182, x % 3); semak(Math.min(m(106), m(108)), 176, Math.max(m(106), m(108)), 176); semak(Math.min(m(106), m(108)), 180, Math.max(m(106), m(108)), 180); bunga(Math.min(m(106), m(108)), 177, Math.max(m(106), m(108)), 179, s ? 1 : 0); S.duduk(m(107), 178); S.taruh('tree', m(107), 178, 1, 1, s ? 0 : 3); }

  // 7) pasar
  for (const [x, v, t] of [[83, 0, null], [90, 2, 'Gilda Dagang. "Semua transaksi ditandatangani. Mau menyangkal belanjaanmu? Tidak bisa. Itu namanya nirsangkal."'], [97, 4, 'Toko Roti Cookie. "Cookie kami HttpOnly, Secure, dan baru diangkat dari oven."']]) { gedung('kertoko', x, 165, 5, 5, v); if (t) pintu(x + 2, 165, t); else KER_PINTU.push({ x: (x + 2) * TS + 8, y: 165 * TS + 14, tx: x + 2, ty: 165, label: 'Menginap', fn: () => kerInap() }); }
  for (let i = 0; i < 5; i++) for (const [y, k] of [[168, 0], [171, 2]]) { const v = (i + k) % 5; B('kerkios', 83 + i * 5, y, 3, 1, v, k === 0 && i % 2 === 0 || k && i % 2 ? { light: 'yel', lh: 30 } : {}); KER_PINTU.push({ x: (84 + i * 5) * TS + 8, y: y * TS + 14, tx: 84 + i * 5, ty: y, label: 'Lihat', fn: () => kerLihatKios(v) }); }
  B('kerbarang', 88, 165, 2, 1, 0, { tetap: true }); B('kerbarang', 95, 165, 2, 1, 1, { tetap: true }); B('kerbarang', 103, 165, 2, 1, 2, { tetap: true }); cemara(82, 164, 1); B('kergerobak', 102, 163, 3, 1, 0, { tetap: true }); lampu(82, 170); lampu(106, 171); S.taruh('tree', 105, 162, 1, 1, 0);

  // 8) barak, bengkel, kandang, dan lapangan latihan
  gedung('kerbarak', 136, 165, 9, 5, 0); pintu(140, 165, 'Barak Ksatria Barat. Dari dalam terdengar: "Siapa di sana?" "Aku." "Aku siapa?" "Ksatria Kedua." "Buktikan."'); gedung('kerbarak', 158, 165, 9, 5, 0); pintu(162, 165, 'Barak Ksatria Timur. Kunci ganda. Penghuninya masih mencari kunci keduanya.');
  gedung('kertoko', 146, 165, 5, 5, 1); gedung('kertoko', 152, 165, 5, 5, 3); pintu(154, 165, 'Kandang Trojan... maksudnya kandang kuda. Setiap kuda diperiksa isinya sebelum masuk. Belajar dari sejarah.');
  for (const x of [138, 141, 144]) B('kerboneka', x, 169, 1, 1, 0, { tetap: true }); for (const x of [157, 160, 163]) B('kersasaran', x, 168, 1, 1, 0, { tetap: true }); B('kerrak', 147, 167, 2, 1, 0, { tetap: true }); B('kerrak', 153, 167, 2, 1, 0, { tetap: true }); B('kerbarang', 165, 167, 2, 1, 3, { tetap: true }); B('kerbarang', 136, 167, 2, 1, 0, { tetap: true }); for (const x of [146, 156]) B('kertiang', x, 171, 1, 1, 1);

  // 9) katedral dan akademi
  gedung('kerkatedral', 140, 187, 7, 8); pintu(143, 187, 'Katedral Checksum. Tertulis di atas pintu: "Berubah satu bit, berubah segalanya."'); gedung('kerakademi', 151, 187, 15, 8); KER_PINTU.push({ x: 158 * TS + 8, y: 187 * TS + 14, tx: 158, ty: 187, label: 'Kantor Sandi', fn: () => kerSandiMenu() });
  for (const x of [139, 148, 156, 160]) lampu(x, x < 150 ? 191 : 188); for (const x of [153, 163]) topi(x, 188, 0); for (const x of [142, 145, 153, 163]) cemara(x, 179, x % 2);

  // 10) permukiman: 18 rumah di barat daya, 6 rumah bangsawan di tenggara
  let k = 0; const KIRI = [84, 90, 96, 102], rumah = (x, y, i) => { const b = [0, 2, 4, 1, 3][(i * 3 + (i / 4 | 0)) % 5], v = b * 3 + (i * 2 + (i / 3 | 0)) % 3, dx = [0, 0, 1, 0, 1][b]; gedung('kerumah', x, y, 3, 2, v); pintu(x + 1 + dx, y, KER_KATA_PINTU[k % KER_KATA_PINTU.length]); S.hias('pot', x + (dx ? 0 : 0), y + 1, k % 3, -5); if (!dx) S.hias('pot', x + 2, y + 1, (k + 1) % 3, 5); k++; };
  [180, 187, 194, 201, 208].forEach((y, j) => KIRI.forEach((x, i) => { if (j === 2 && (i === 1 || i === 2)) return; rumah(x, y, j * 4 + i); }));
  [195, 202, 208].forEach((y, j) => [157, 162].forEach((x, i) => rumah(x, y, 23 + j * 2 + i)));
  for (const y of [178, 185, 199, 206]) for (const x of [88, 100]) { const h = hash2(x, y, 5); if (h < .35) B('kerjemuran', x - 1, y + 2, 3, 1, h < .18 ? 0 : 1, { tetap: true }); else S.taruh('tree', x, y + 1, 1, 1, h * 4 | 0); bunga(x - 1, y - 1, x + 1, y - 1); }
  B('kersumur', 93, 192, 3, 1, 0, { tetap: true }); for (const [x, y] of [[90, 190], [98, 190]]) cemara(x, y); B('kerbangku', 90, 194, 2, 1, 0, { tetap: true }); B('kerbangku', 97, 194, 2, 1, 0, { tetap: true }); for (const [x, y] of [[92, 180], [96, 183], [92, 187], [92, 197], [96, 201], [92, 206], [89, 175], [100, 175]]) if (y !== 175) lampu(x === 92 ? 92 : 96, y === 183 ? 184 : y === 180 ? 178 : y === 187 ? 185 : y === 197 ? 198 : y === 201 ? 199 : 206);
  for (const y of [193, 200, 206]) topi(160, y, y % 3); lampu(160, 198); lampu(164, 191); B('kerbarang', 160, 205, 2, 1, 1, { tetap: true });

  // 11) Taman Labirin: pagar tanaman bertingkat, celah berselang-seling, jalur selebar 2 petak
  S.kotak(140, 192, 154, 210, T.KBATU, true); const ring = (a, b, c, d, bolong) => { semak(a, b, c, b); semak(a, d, c, d); semak(a, b, a, d); semak(c, b, c, d); for (const [p, q, r, s] of bolong) S.kotak(p, q, r, s, T.KBATU, true); };
  ring(140, 192, 154, 210, [[146, 192, 148, 192], [140, 200, 140, 202], [154, 200, 154, 202]]); ring(143, 195, 151, 207, [[146, 207, 148, 207], [146, 195, 148, 195]]); S.kotak(146, 199, 148, 203, T.GRASS_V); bunga(146, 199, 148, 203, 2); S.duduk(147, 201); B('kerpatung', 147, 201, 1, 1, 0); for (const [x, y] of [[144, 196], [150, 196], [144, 206], [150, 206]]) topi(x, y, 1); for (const x of [141, 153]) lampu(x, 193);
  for (const x of [84, 91, 98, 145, 153, 160]) S.hias('bushf', x, 176, x % 3);

  // 12) penghuni
  const N = (id, nama, x, y) => S.npc(id, nama, x, y); N('kergerbang1', 'Sir Otentik', X - 3, 162); N('kergerbang2', 'Sir Otorisasi', X + 3, 162); N('kernotaris', 'Notaris Rantai', X + 12, 169); N('kerkapten', 'Kapten Verifa', 150, 169); N('kerprof', 'Profesor Salt', 156, 189); N('kermurid', 'Vigen', 161, 189);
  N('kercaesar', 'Bu Caesar', 86, 168); N('kerpandai', 'Pandai Besi Bcrypt', 149, 166); N('kerinap', 'Nyonya Nonce', 87, 166); N('kerramal', 'Peramal Qubita', 145, 201); N('kersuster', 'Suster Checksum', 141, 188);
  KER_RONDA.push({ jalur: [[X - 14, 173], [84, 173], [84, 174], [X - 14, 174]] }, { jalur: [[X + 14, 174], [164, 174], [164, 173], [X + 14, 173]] }, { jalur: [[108, 199], [108, 187]] }, { jalur: [[134, 187], [134, 199]] }, { jalur: [[94, 178], [94, 189]] }, { jalur: [[139, 192], [139, 208]] });
  for (const q of KER_RONDA) { Object.assign(q, { x: q.jalur[0][0] * TS + 8, y: q.jalur[0][1] * TS + 10, i: 1, arah: 'down', jalan: false, t: 0, jeda: 0 }); }

  // 13) ladang di luar tembok: kincir, gandum, rumah petani, malware, dan Locked Box
  const ladang = (ax, ay, bx, by) => { S.kunci(ax - 1, ay - 1, bx + 1, by + 1); S.kotak(ax, ay, bx, by, T.KLADANG); for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) for (const o of [-4, 4]) S.hias('kergandum', x, y, hash2(x, y, o + 20) * 2 | 0, o, -(hash2(x, y, o + 30) * 5 | 0)); };
  ladang(130, 143, 138, 146); ladang(130, 149, 138, 152); ladang(150, 143, 159, 146); ladang(105, 143, 114, 146); S.kunci(140, 142, 148, 153); gedung('kerkincir', 142, 147, 3, 2, 0, { anim: 3 }); gedung('kerumah', 146, 151, 3, 2, 1); pintu(147, 151, 'Rumah petani. "Kami menanam gandum, bukan bug. Bug-nya datang sendiri."'); B('kerbarang', 140, 151, 2, 1, 3, { tetap: true }); B('kerbarang', 143, 150, 2, 1, 2, { tetap: true });
  S.jalan(X + 6, 150, 128, 148, T.DIRT, 0, 0); S.jalan(128, 148, 148, 148, T.DIRT, 0, 0); S.jalan(148, 148, 172, 150, T.DIRT, 1, 1);
  for (const [t, x, y, lv] of [['worm', 160, 150, 10], ['slime', 164, 144, 11], ['bug', 169, 147, 13], ['worm', 173, 152, 12], ['slime', 100, 143, 10], ['bug', 174, 166, 15], ['frog', 174, 178, 17], ['shade', 174, 192, 18], ['frog', 175, 206, 20], ['worm', 73, 169, 12], ['bug', 72, 174, 14], ['frog', 73, 186, 16], ['shade', 72, 198, 18], ['bug', 73, 210, 20]]) S.mon(t, x, y, lv);
  S.box(2000, 171, 144, 'port', 12); S.box(2001, 174, 185, 'password', 16); S.box(2002, 74, 180, 'hash', 17); S.box(2003, 74, 205, 'db', 20);
}

// ---------------- RUANG TAKHTA ----------------
// Dunia terpisah memakai jalur yang sama dengan rumah pemain (W.home terisi), dibedakan lewat W.takhta.
const KER_D = { id: 'kertakhta', x: KER.gx, y: 197, name: 'Ruang Takhta', lv: [0, 0] }; // keluar dan save selalu satu petak di bawah titik ini
const KER_DALAM = new Set(['kerratu', 'kerpatih', 'kerpengawal']); // NPC yang ada di dalam istana
function genTakhta() {
  const w0 = 48, h0 = 46, N = w0 * h0, w = 17, h = 20, rx = 15, ry = 14, at = (x, y) => y * w0 + x;
  const tile = new Uint8Array(N).fill(T.DWALL1), solid = new Uint8Array(N).fill(1), objects = [], npcs = [];
  for (let y = ry; y < ry + h; y++) for (let x = rx; x < rx + w; x++) { tile[at(x, y)] = T.KMARMER; solid[at(x, y)] = 0; }
  const put = (type, x, y, fw = 1, o = {}) => { objects.push({ type, x: rx + x, y: ry + y, fw, fh: 1, v: 0, mini: true, luas: 120, ...o }); for (let i = 0; i < fw; i++) solid[at(rx + x + i, ry + y)] = 1; };
  const npc = (id, name, x, y) => { solid[at(rx + x, ry + y)] = 1; npcs.push({ id, name, x: rx + x, y: ry + y, face: 'down' }); };
  put('kertakhta', 6, 2, 5); for (const x of [6, 10]) put('kerobor', x, 1, 1, { anim: 8, light: 'yel', lh: 36 });
  for (const y of [7, 13, 19]) for (const x of [3, 13]) put('kerpilar', x, y, 1, { pudar: [54, 16, 40] }); for (const y of [4, 10, 16]) for (const x of [0, 16]) put('kerobor', x, y, 1, { anim: 8, light: 'yel', lh: 36 });
  put('kermeja', 12, 3, 2); for (const x of [1, 15]) for (const y of [1, 18]) put('kertopiari', x, y, 1, { v: x > 9 ? 1 : 0 });
  npc('kerratu', 'Ratu Asimetri', 8, 3); npc('kerpatih', 'Patih Entropi', 11, 4); npc('kerpengawal', 'Pengawal Takhta', 5, 6); npc('kerpengawal', 'Pengawal Takhta', 11, 6);
  return { w: w0, h: h0, home: 9, takhta: true, room: { x: rx, y: ry, w, h }, theme: { region: 5, dark: .22, light: 'yel', col: '#ffd76a', sub: 'Ruang Takhta' }, door: [rx + 8, ry + h - 1],
    tile, solid, reg: new Uint8Array(N).fill(5), pathM: new Uint8Array(N), occ: new Uint8Array(N), objects, npcs, boxes: [], signs: [], kiosks: [], doors: [], mons: [], centers: [], decos: [] };
}
function bakeTakhta(w) {
  const g = mkCanvas(w.w * TS, w.h * TS), c = g.getContext('2d'), { x, y, w: rw, h: rh } = w.room, X = x * TS, Y = y * TS, PW = rw * TS, PH = rh * TS, cx = X + PW / 2, G0 = KER_P.gading, E = KER_P.emas, B0 = KER_P.biru;
  const R = (a, b, ww, hh, col) => { c.fillStyle = col; c.fillRect(Math.round(a), Math.round(b), ww, hh); };
  R(0, 0, g.width, g.height, '#0b0912'); R(X - 12, Y - 84, PW + 24, PH + 96, G0[0]); R(X - 11, Y - 83, PW + 22, PH + 94, G0[1]); R(X - 11, Y - 83, PW + 22, 2, E[3]);
  R(X, Y - 76, PW, 76, G0[2]); for (let j = 0, k = 0; j < 76; j += 8, k++) { R(X, Y - 69 + j, PW, 1, G0[1]); for (let i = k % 2 * 8; i < PW; i += 16) R(X + i, Y - 76 + j, 1, 7, G0[1]); }
  R(X, Y - 76, PW, 5, G0[3]); R(X, Y - 71, PW, 2, E[2]); R(X, Y - 10, PW, 10, B0[1]); R(X, Y - 11, PW, 1, E[3]); for (let i = 4; i < PW; i += 12) R(X + i, Y - 7, 6, 4, B0[2]);
  for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) c.drawImage(RIGID[T.KMARMER], (i & 3) * 16, (j & 3) * 16, 16, 16, X + i * 16, Y + j * 16, 16, 16);
  // kaca patri tinggi, dan bercak cahayanya di lantai
  const KC = ['#4e8fe8', '#e0506a', '#ffcd75', '#4cc89a', '#a878e0', '#6fc8ee'];
  for (const [k, wx] of [24, 66, 206, 248].entries()) {
    for (let b = 0; b < 52; b++) for (let a = 0; a < 22; a++) { const u = a - 10.5, q = b < 11 ? Math.hypot(u, b - 11) : Math.abs(u); if (q > 11) continue; const X0 = X + wx - 11 + a, Y0 = Y - 66 + b; R(X0, Y0, 1, 1, q > 9.4 || b > 49 ? E[2] : Math.abs(u) < .8 || b % 9 === 8 || Math.abs((u + b) % 11) < 1 ? '#241c3c' : mix(KC[((u > 0 ? 1 : 0) + (b / 9 | 0) * 2 + ((u + b) / 11 | 0) + k + 12) % 6], '#ffffff', b < 24 ? .28 : .08)); }
    for (let b = 0; b < 44; b++) for (let a = 0; a < 20; a++) if ((a + b) % 7 && b % 9 < 8) { c.globalAlpha = .2 * (1 - b / 60); R(X + wx - 10 + a + b * (k < 2 ? .35 : -.35), Y + 10 + b, 1, 1, KC[((a > 9 ? 1 : 0) + (b / 9 | 0) * 2 + k) % 6]); } c.globalAlpha = 1;
  }
  R(cx - 30, Y - 72, 60, 66, B0[0]); R(cx - 28, Y - 72, 56, 64, B0[1]); for (let i = -28; i < 28; i += 8) R(cx + i, Y - 72, 3, 64, B0[2]); R(cx - 30, Y - 74, 60, 3, E[3]); // tirai di belakang takhta
  // undakan takhta dan karpet panjang
  R(cx - 68, Y + 6, 136, 66, 'rgba(10,8,40,.35)'); R(cx - 66, Y, 132, 62, G0[3]); R(cx - 66, Y + 58, 132, 7, G0[1]); R(cx - 66, Y + 57, 132, 1, E[3]); R(cx - 74, Y + 65, 148, 8, G0[2]); R(cx - 74, Y + 65, 148, 1, G0[4]); R(cx - 74, Y + 71, 148, 2, G0[0]);
  R(cx - 26, Y + 40, 52, PH - 42, '#5a1830'); R(cx - 25, Y + 40, 50, PH - 43, '#a8344a'); for (const s of [-22, 21]) R(cx + s, Y + 40, 1, PH - 43, E[3]); for (let j = 48; j < PH - 10; j += 16) { for (let i = 0; i < 4; i++) { R(cx - i, Y + j + i, i * 2 + 1, 1, '#d4625a'); R(cx - i, Y + j + 7 - i, i * 2 + 1, 1, '#d4625a'); } } R(cx - 25, Y + 57, 50, 2, '#d4625a'); R(cx - 25, Y + 59, 50, 5, '#7a2038'); R(cx - 25, Y + 66, 50, 4, '#7a2038');
  R(X, Y, PW, 4, 'rgba(8,4,18,.35)'); R(X, Y, 3, PH, 'rgba(8,4,18,.2)'); const [dx, dy] = w.door; R(dx * TS - 12, dy * TS + 16, 40, 12, '#1a1420'); R(dx * TS - 10, dy * TS + 16, 36, 11, '#ffe6a8'); R(dx * TS - 6, dy * TS + 18, 28, 9, '#fffbe8');
  for (const o of w.objects) pxEllipse(c, o.x * TS + o.fw * 8 + 1, (o.y + 1) * TS - 1, Math.min(32, o.fw * 8 + 6), 4, 'rgba(8,4,18,.32)');
  w.ground = g;
}
function enterTakhta(titik) {
  KER_D.y = titik.y; const N = genTakhta(); MW = N.w; MH = N.h; bakeWorld(N); G.dun = KER_D; switchWorld(N);
  G.p.x = N.door[0] * TS + 8; G.p.y = N.door[1] * TS + 6; G.p.dir = 'up'; G.p.inv = 1; G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2; G.dark = N.theme.dark;
  banner('RUANG TAKHTA', 'Istana Cipher · tempat kunci privat dijaga', N.theme.col); $('regName').textContent = 'Ruang Takhta'; $('regName').style.color = N.theme.col; $('regLv').textContent = 'Istana Cipher';
  beep(392, .12, 'triangle', .04); setTimeout(() => beep(523, .18, 'triangle', .04), 120);
}

// ---------------- INTERAKSI, PATROLI, DAN GAMBAR ----------------
const KER_S = { jeda: -9999, n: [0, 0, 0] }; // tersimpan: waktu hadiah Kantor Sandi terakhir, jumlah sesi selesai per tingkat
EXT.store('kerajaan', () => KER_S, d => { KER_S.jeda = d && d.jeda != null ? d.jeda : -9999; KER_S.n = d && Array.isArray(d.n) ? d.n.slice(0, 3) : [0, 0, 0]; });
EXT.on('start', cont => { if (!cont) { KER_S.jeda = -9999; KER_S.n = [0, 0, 0]; } kerMusik(); });
EXT.on('inter', I => {
  if (W !== OW) return;
  for (const q of KER_PINTU) I.push({ kind: 'kerpintu', x: q.x, y: q.y, label: q.label || 'Ketuk', fn: q.fn || (() => say('Pintu', q.teks)) });
  for (const k of ['pintu', 'gapura']) { const q = KER_SPOT[k]; I.push({ kind: 'kerpintu', x: q.x * TS + 8, y: q.y * TS + 14, label: 'Masuk istana', r: 24, fn: () => enterTakhta(k === 'pintu' ? { y: 197 } : { y: 184 }) }); }
  for (const q of KER_RONDA) I.push({ kind: 'worker', get x() { return q.x; }, get y() { return q.y; }, label: 'Bicara', r: 20, fn: () => kerSapaJaga(q) });
});
EXT.on('update', dt => { // penjaga berjalan mengikuti titik jalurnya, berhenti kalau pemain di dekatnya. Tidak padat, jadi tidak bisa mengurung
  if (W !== OW || G.mode !== 'play' || G.region !== 5) return;
  for (const q of KER_RONDA) {
    q.t += dt; q.jalan = false; if (q.jeda > 0) { q.jeda -= dt; continue; } if (Math.hypot(G.p.x - q.x, G.p.y - q.y) < 20) { kerHadap(q); continue; }
    const [tx, ty] = q.jalur[q.i], X = tx * TS + 8, Y = ty * TS + 10, dx = X - q.x, dy = Y - q.y, d = Math.hypot(dx, dy), st = 26 * dt;
    if (d <= st) { q.x = X; q.y = Y; q.i = (q.i + 1) % q.jalur.length; q.jeda = 1.2; q.arah = 'down'; continue; }
    q.x += dx / d * st; q.y += dy / d * st; q.jalan = true; q.arah = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down';
  }
});
const kerHadap = q => { const dx = G.p.x - q.x, dy = G.p.y - q.y; q.arah = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down'; };
EXT.on('gambar', (L, lights, b, cx, cy) => {
  if (W !== OW || cy + VH < 150 * TS) return;
  const lihat = (x, y, m) => x > cx - m && x < cx + VW + m && y > cy - 10 && y < cy + VH + m;
  for (const q of KER_RONDA) if (lihat(q.x, q.y, 40)) { const img = SPR.kerjaga[q.arah][q.jalan ? 2 + Math.floor(q.t * 7) % 4 : Math.floor(G.t * 1.6) % 2]; L.push({ y: q.y, f: () => { shadow(Math.round(q.x - cx), Math.round(q.y + 1 - cy), 14); b.drawImage(img, Math.round(q.x - 12 - cx), Math.round(q.y - 28 - cy)); } }); }
  for (const q of KER_BENDERA) if (q.x > cx - 24 && q.x < cx + VW + 4 && q.y > cy - 20 && q.y < cy + VH + 20) { const img = SPR.kerbendera[q.k][Math.floor(G.t * 6 + q.x) & 3]; L.push({ y: q.by + .2, f: () => b.drawImage(img, q.x - 1 - cx, q.y - 15 - cy) }); }
});
EXT.on('render', (b, cx, cy) => { // tanda misi untuk NPC di dalam istana muncul di atas kedua pintunya
  if (W !== OW || G.cine || G.mode === 'title') return; const t = ['siap', 'bicara', 'baru'].find(k => [...KER_DALAM].some(n => MISI_VW.tanda[n] === k)); if (!t) return;
  for (const k of ['pintu', 'gapura']) { const q = KER_SPOT[k], c = MISI_GBR[t]; b.drawImage(c, Math.round(q.x * TS + 8 - c.width / 2 - cx), Math.round(q.y * TS + (k === 'pintu' ? -34 : -58) - c.height + Math.sin(G.t * 4) - cy)); }
});

// penginapan
const KER_INAP = 30;
function kerInap() {
  if (G.hp >= maxHP() && G.cpu >= maxCPU()) return say('Penginapan Sekali Pakai', 'Nyonya Nonce melirik dari balik meja: "Kamu masih segar begitu. Simpan uangmu, datang lagi kalau sudah babak belur."');
  dialog([{ who: 'Penginapan Sekali Pakai', text: `Kamar nomor acak, tidak pernah dipakai dua kali.\nSemalam ${KER_INAP} ALK: Integrity dan CPU pulih penuh. Uangmu: ${fmt(G.alk)} ALK.`, choices: [`Menginap (${KER_INAP} ALK)`, 'Tidak jadi'], choose: i => {
    if (i) return; if (!spendCoin('alk', KER_INAP)) return say('Nyonya Nonce', 'Uangmu kurang, Sayang. Bangku di alun-alun gratis, tapi tidak ada selimutnya.');
    G.hp = maxHP(); G.cpu = maxCPU(); G.iris = performance.now(); updateBars(); updateHUD(); chime(); say('Penginapan Sekali Pakai', 'Kamu tidur nyenyak di kamar ' + (1000 + Math.random() * 9000 | 0) + '.\nIntegrity dan CPU pulih penuh. Nomor kamarnya langsung dicoret dari buku.');
  } }]);
}
const KER_KIOS = ['Buah segar. Label harganya: "Terima ALK. Tidak terima janji."', 'Buku bekas: "Password untuk Pemula", "Password untuk Pemula, Edisi Bocor", dan "Diary Orang Lain (terenkripsi)".', 'Botol warna-warni: Ramuan Salt, Ramuan Pepper, dan Air Biasa. Penjualnya jujur soal yang ketiga.', 'Roti cookie. Ada kartu kecil: "Dengan mengunyah, kamu menyetujui kebijakan cookie kami."', 'Kunci segala ukuran. Papannya: "Kunci publik GRATIS, ambil sesukamu. Kunci privat TIDAK DIJUAL. Kalau ada yang menawarkan, lapor penjaga."'];
const kerLihatKios = v => say('Kios Pasar', KER_KIOS[v]);
function kerPrasasti(k) {
  if (k) return dialog([{ who: 'Titah Bertanda Tangan', text: 'TITAH: "Setiap hari Kamis, semua warga wajib tersenyum satu kali."\nringkasan hash (mainan) = 65\ntanda tangan Ratu = 588' }, { who: 'Titah Bertanda Tangan', text: 'Cara memeriksa: 588^17 mod 3233 = 65. Cocok dengan ringkasannya, jadi titah ini memang dari pemegang kunci privat dan tidak diubah.\nSiapa pun bisa memeriksa, hanya Ratu yang bisa membuat.' }]);
  dialog([{ who: 'Kunci Publik Ratu Asimetri', text: 'n = 3233, e = 17\n"Pakailah untuk mengunci pesan kepadaku, atau memeriksa tanda tanganku. Salin sebanyak yang kalian mau."' }, { who: 'Kunci Publik Ratu Asimetri', text: 'Di bawahnya, huruf kecil: "Angka ini mainan untuk belajar. Kunci sungguhan panjangnya 2048 bit atau lebih. Kunci privatnya? Jangan tanya."' }]);
}

// ---------------- DIALOG ----------------
// awal = sebelum Bob kalah, tamat = sesudahnya (ditambahkan di depan). Tiap isi = daftar kalimat satu percakapan, bergiliran.
const KER_BICARA = {
  kerratu: { nama: 'Ratu Asimetri', awal: [
    ['Selamat datang di istanaku. Kunciku ada dua. Yang publik kupajang di alun-alun, yang privat tidak pernah meninggalkan ruangan ini.', 'Pesan yang dikunci dengan kunci publikku hanya bisa dibuka kunci privatku. Jadi orang asing pun bisa mengirimiku rahasia tanpa pernah bertemu.'],
    ['Tanda tangan bekerja sebaliknya. Aku menandatangani dengan kunci privat, dan siapa pun memeriksanya dengan kunci publik.', 'Kalau isi titahku diubah satu huruf saja, pemeriksaannya gagal. Itu pernah menyelamatkan kami dari "Titah Wajib Makan Brokoli".'],
    ['Enkripsi simetris memakai satu kunci yang sama untuk mengunci dan membuka. Cepat, tapi kuncinya harus dibagikan dengan aman.', 'Maka kami menggabungkannya: kunci asimetris untuk menyepakati kunci simetris, lalu datanya memakai yang simetris. HTTPS juga begitu.']],
    tamat: [['ROOT. Kabar kemenanganmu tiba lengkap dengan tanda tangan yang sah. Aku memeriksanya dua kali, lalu menari satu kali.', 'Benteng di utara sudah tenang. Tapi penjaga kunci tidak pernah pensiun, hanya memutar kuncinya.'], ['Orang itu memakai nama yang bukan miliknya, dan dunia percaya karena tidak ada yang meminta tanda tangan.', 'Sekarang semua titah di negeri ini diverifikasi. Termasuk pesanan makan siangku.']] },
  kerpatih: { nama: 'Patih Entropi', awal: [
    ['Kunci yang baik lahir dari keacakan. Aku melempar dadu untuk Ratu sejak 40 tahun lalu. Pergelangan tanganku tidak pernah pulih.', 'Kalau sumber acaknya bisa ditebak, kunci sepanjang apa pun ikut bisa ditebak.'],
    ['Passphrase dari beberapa kata yang dipilih ACAK lebih kuat dan lebih mudah diingat daripada satu kata yang diberi angka 1 di belakang.', 'Dan simpan di password manager. Jangan di bawah mahkota. Yang Mulia, saya melihat Anda.']],
    tamat: [['Setelah kekacauan di utara, saya mengganti semua kunci istana. 312 kunci. Satu di antaranya ternyata pembuka kaleng.', 'Rotasi kunci membatasi kerugian: kunci lama yang bocor tidak lagi berguna untuk pesan baru.']] },
  kerpengawal: { nama: 'Pengawal Takhta', awal: [['...'], ['Aku tidak boleh bicara saat bertugas. Ini bukan bicara. Ini log audit.'], ['Jangan menyentuh takhtanya. Setiap sentuhan dicatat, lengkap dengan waktu dan sidik jari.']], tamat: [['Hormat, ROOT. (Dia berkedip satu kali. Itu setara tepuk tangan.)']] },
  kergerbang1: { nama: 'Sir Otentik', awal: [
    ['Berhenti! Siapa kamu? Tugasku OTENTIKASI: memastikan kamu benar-benar orang yang kamu akui.', 'Password saja tidak cukup. Tunjukkan faktor kedua: sesuatu yang kamu MILIKI, misalnya kode di perangkatmu. Itu 2FA.'],
    ['Kode 2FA lewat SMS masih lebih baik daripada tidak ada, tapi nomor bisa dibajak lewat SIM swap. Aplikasi autentikator lebih baik, kunci keamanan fisik lebih baik lagi.', 'Dan kalau ada yang meneleponmu meminta kodenya, itu maling. Selalu. Bahkan kalau suaranya ramah.']],
    tamat: [['Identitas: ROOT. Faktor kedua: naga biru yang melambai dari langit. Baiklah, itu belum pernah ada di daftar, tapi kuterima.']] },
  kergerbang2: { nama: 'Sir Otorisasi', awal: [
    ['Sir Otentik memeriksa SIAPA kamu. Aku memeriksa apa yang BOLEH kamu lakukan. Itu OTORISASI. Kami sering tertukar, padahal kumis kami beda.', 'Kamu boleh jalan-jalan di kota. Kamu tidak boleh memanjat menara. Kandang kuda: baca saja, tidak boleh menulis.'],
    ['Lolos gerbang bukan berarti bebas ke mana saja. Setiap pintu di dalam tetap memeriksa izinmu sendiri-sendiri.']],
    tamat: [['Sejak kabar dari utara, semua izin lama kucabut dan kutinjau ulang. Akses yang diberikan ke teman lama juga ada masa berlakunya.']] },
  kerkapten: { nama: 'Kapten Verifa', awal: [
    ['Dulu kerajaan ini percaya semua orang di dalam tembok. Lalu seorang penyusup menyamar jadi tukang roti selama tiga tahun. Rotinya enak, sayangnya.', 'Sekarang kami memakai ZERO TRUST: jangan pernah percaya, selalu verifikasi. Setiap permintaan diperiksa, dari dalam maupun luar tembok.'],
    ['Zero trust bukan berarti curiga pada temanmu. Artinya posisi di jaringan bukan bukti. Identitas, kondisi perangkat, dan izin minimum, diperiksa tiap kali.', 'Ksatriaku menunjukkan kartu untuk mengambil garam di meja makan. Makan malam jadi agak lama.']],
    tamat: [['Kamu mengalahkan orang yang sudah berada DI DALAM benteng dan punya akses sah. Itu ancaman orang dalam, dan tembok setinggi apa pun tidak menolong.', 'Akan kumasukkan ke pelatihan. Bab satu: "Teman lama dan akses repo".']] },
  kerprof: { nama: 'Profesor Salt', awal: [
    ['HASH itu satu arah: dari password jadi sidik jari, tidak bisa dibalik. Beda dengan enkripsi, yang memang dibuat untuk dibuka lagi dengan kunci.', 'Masalahnya, dua orang dengan password sama punya hash sama. Maka kutaburi SALT: nilai acak berbeda untuk tiap akun. Tabel hash siap pakai langsung tidak berguna.'],
    ['Salt tidak perlu dirahasiakan, cukup unik. Yang dirahasiakan dan disimpan terpisah itu namanya pepper.', 'Mahasiswaku pernah menuangkan garam sungguhan ke server. Nilainya A untuk semangat, dan tagihan servernya kukirim ke orang tuanya.'],
    ['Kantor Sandi di belakangku selalu terbuka. Pintu Akademi, tiga pesan per sesi. Hadiah hanya untuk yang tidak asal tebak.']],
    tamat: [['Naskah dari utara sudah kuteliti. Tanda tangannya palsu sejak halaman pertama! Andai dulu ada yang memeriksa...', 'Dunia ini hampir runtuh karena satu langkah verifikasi yang dilewati. Itu akan jadi soal ujian.']] },
  kermurid: { nama: 'Vigen', awal: [
    ['Aku membuat sandi sendiri! Setiap huruf kugeser sebanyak kata kunci yang berulang. Profesor bilang itu sudah ada 400 tahun lebih, dan sudah dipecahkan 150 tahun lebih.', 'Namanya sandi VIGENERE. Kunci yang berulang meninggalkan pola. Kalau kuncinya acak, sepanjang pesan, dan sekali pakai, barulah tidak bisa dipecahkan: one-time pad.'],
    ['Aturan pertama Akademi: jangan membuat algoritma kripto sendiri untuk hal penting. Pakai yang sudah diserang ribuan ahli dan masih berdiri, seperti AES.', 'Aturan kedua: jangan makan di laboratorium. Aturan kedua lebih sering kulanggar.']],
    tamat: [['Kamu... kamu orangnya! Boleh minta tanda tangan? Yang digital, ya. Yang tinta gampang ditiru.']] },
  kernotaris: { nama: 'Notaris Rantai', awal: [
    ['Siapa pun bisa memajang kunci publik dan mengaku sebagai Ratu. Jadi, bagaimana kamu tahu kunci itu asli?', 'Di situlah aku bekerja. SERTIFIKAT mengikat sebuah nama dengan kunci publiknya, dan ditandatangani CA, pihak yang sudah dipercaya.'],
    ['CA akar menandatangani CA perantara, CA perantara menandatangani sertifikatmu. Itu RANTAI KEPERCAYAAN. Browsermu membawa daftar CA akar sejak lahir.', 'Peringatan "sertifikat tidak valid" bukan hiasan. Bisa jadi sertifikatnya kedaluwarsa, namanya tidak cocok, atau ada yang menyadap di tengah jalan.'],
    ['Gembok di browser berarti koneksinya terenkripsi dan namanya cocok. BUKAN berarti pemiliknya orang baik. Penipu juga bisa memasang gembok.']],
    tamat: [['Seseorang pernah hidup lama dengan nama palsu di Kernel Citadel, tanpa pernah kami minta sertifikatnya. Memalukan bagi profesi notaris.', 'Sekarang ada daftar pencabutan. Namanya di baris pertama, dicetak tebal.']] },
  kercaesar: { nama: 'Bu Caesar', awal: [
    ['Salad! Salad segar! Resepnya kusandikan: tiap huruf digeser 3. A jadi D, B jadi E. Tidak ada yang bisa membacanya!', '...Kemarin anak umur tujuh tahun membacanya sambil makan. Katanya cuma ada 25 geseran, tinggal dicoba semua. SANDI CAESAR itu untuk belajar, bukan untuk rahasia.'],
    ['Suamiku memakai substitusi acak, jadi ada 26 faktorial kemungkinan. Hebat, kan? Tetap ketahuan. Huruf yang paling sering muncul ya pasti A.', 'Itu ANALISIS FREKUENSI. Dalam bahasa Indonesia, A paling sering. Dalam rumah tangga kami, "lagi" paling sering.']],
    tamat: [['Pahlawan makan gratis! Hari ini saja. Tidak, resepnya tetap rahasia. Vhodpdw pdndq!']] },
  kerpandai: { nama: 'Pandai Besi Bcrypt', awal: [
    ['Orang bertanya kenapa aku menempa begitu lama. Karena LAMBAT itu gunanya! Untuk password, hash yang cepat justru membantu pencuri mencoba miliaran tebakan.', 'BCRYPT dan ARGON2 sengaja dibuat berat. Bagimu cuma sepersekian detik saat login. Bagi pencuri, dikali miliaran.'],
    ['Setiap naik satu cost factor di bcrypt, pekerjaannya dua kali lipat. Mesin makin cepat, jadi angkanya dinaikkan pelan-pelan.', 'Lenganku juga begitu. Setiap tahun dua kali lipat. Istriku harus terus memperbesar bajuku.']],
    tamat: [['Pedangmu yang menumbangkan si penipu di utara? Coba kulihat. Hm. Kurang iterasi, tapi hasilnya bagus.']] },
  kerinap: { nama: 'Nyonya Nonce', awal: [
    ['Selamat datang di Penginapan Sekali Pakai. NONCE artinya angka yang dipakai SEKALI. Nomor kamarku juga begitu.', 'Kalau pesan yang sama dikirim dua kali, nonce membuat yang kedua ketahuan. Jadi maling tidak bisa memutar ulang "tolong bukakan pintu" milikmu.'],
    ['Pernah ada tamu yang memakai nonce yang sama dua kali. Di sebagian sandi, itu cukup untuk membocorkan isinya. Kamar mandinya ikut bocor.', 'Mau menginap? Periksa pintunya. Murah, dan sarapannya deterministik: selalu telur.']],
    tamat: [['Kamar 0001 kunamai dengan namamu. Tentu saja langsung kucoret. Aturan tetap aturan.']] },
  kerramal: { nama: 'Peramal Qubita', awal: [
    ['Bola kristalku melihat KOMPUTER KUANTUM besar. Dengan algoritma Shor, dia memfaktorkan bilangan raksasa dan menghitung logaritma diskret. RSA dan ECC runtuh.', 'Kapan? Kabur. Mesin sekuat itu belum ada hari ini. Tapi persiapannya butuh bertahun-tahun.'],
    ['Sandi simetris seperti AES jauh lebih tahan. Algoritma Grover kira-kira memotong kekuatannya jadi separuh bit, maka AES-256 tetap nyaman.', 'Untuk pengganti RSA dan ECC sudah ada KRIPTOGRAFI PASCA-KUANTUM, misalnya ML-KEM untuk bertukar kunci dan ML-DSA untuk tanda tangan. Masalah matematikanya berbasis kisi.']],
    tamat: [['Kemenanganmu sudah kulihat di bola kristal. Sebenarnya di koran. Tapi korannya kubaca LEWAT bola kristal.', 'Musuh berikutnya tidak berwujud. Ada yang menyimpan surat terenkripsi hari ini, menunggu mesin untuk membukanya nanti.']] },
  kersuster: { nama: 'Suster Checksum', awal: [
    ['Setiap berkas yang datang dihitung hash-nya. Berubah satu bit, hash-nya berubah total. Itu cara kami menjaga INTEGRITAS.', 'Tapi hati-hati: kalau maling mengganti berkasnya DAN hash yang dipajang di sebelahnya, semuanya terlihat cocok. Karena itu hash-nya perlu ditandatangani.'],
    ['MD5 dan SHA-1 sudah pensiun. Orang bisa membuat dua berkas berbeda dengan hash yang sama. Namanya COLLISION. Kami beralih ke SHA-256.', 'Kami tetap mendoakan mereka tiap Minggu. Mereka dulu bekerja keras.']],
    tamat: [['Hash dunia ini akhirnya cocok dengan catatan aslinya, Nak. Kami membunyikan lonceng 256 kali. Tetangga mengeluh sejak lonceng ke-9.']] },
};
const KER_GILIR = {};
function kerBicara(id) {
  const q = KER_BICARA[id], L = G.flags.bobDown ? [...q.tamat, ...q.awal] : q.awal, k = (KER_GILIR[id] || 0) % L.length; KER_GILIR[id] = k + 1;
  dialog(L[k].map(text => ({ who: q.nama, text })));
}
const kerSibuk = id => ['siap', 'bicara', 'baru'].includes(misiTanda(id)) || misiJalan(id).length; // ada urusan misi: biarkan js/misi.js yang menangani
EXT.on('npc', id => { if (!KER_BICARA[id]) return false; NPC_TALK[id] = NPC_TALK[id] || (() => kerBicara(id)); if (KER_MISI_NPC[id] && kerSibuk(id)) return false; kerBicara(id); return true; });
const KER_JAGA = ['Patroli normal. Tidak ada yang mencurigakan, dan justru itu mencurigakan.', 'Rute patroliku diacak tiap minggu. Minggu ini kebetulan sama lagi. Namanya juga acak.', 'Kalau melihat pintu terbuka tanpa penjaga, jangan masuk. Itu honeypot. Aku pernah terjebak di sana dua hari.', 'Kata sandi hari ini sudah diganti. Kata sandi kemarin juga sudah diganti, untuk jaga-jaga.', 'Log patroli: 14 burung, 3 kucing, 1 penyusup. Ternyata penyusupnya kucing keempat.'];
function kerSapaJaga(q) { kerHadap(q); const k = (KER_GILIR.jaga || 0) % (KER_JAGA.length + 1); KER_GILIR.jaga = k + 1; say('Penjaga Kota', k === KER_JAGA.length ? G.flags.bobDown ? 'ROOT! Seluruh barak memasang postermu. Kumisnya digambar anak-anak, maaf.' : 'Kabarnya ada yang jadi jauh lebih kuat di utara. Kalau itu kamu, tolong jangan lari di alun-alun.' : KER_JAGA[k]); }

// ---------------- MISI KERAJAAN ----------------
// digabungkan ke MISI dan MISI_NPC oleh js/misi.js
const KER_MISI_NPC = {
  kerratu: { nama: 'Ratu Asimetri', fungsi: 'Ngobrol', sapa: 'Mendekatlah. Ada yang bisa kerajaan ini bantu?' }, kerpatih: { nama: 'Patih Entropi', fungsi: 'Ngobrol', sapa: 'Ya? Bicaralah pelan, dadunya sedang tidur.' },
  kergerbang1: { nama: 'Sir Otentik', fungsi: 'Ngobrol', sapa: 'Identitas? Oh, kamu lagi.' }, kerkapten: { nama: 'Kapten Verifa', fungsi: 'Ngobrol', sapa: 'Laporan singkat saja. Ada apa?' }, kerprof: { nama: 'Profesor Salt', fungsi: 'Ngobrol', sapa: 'Ah, murid baru! Atau murid lama. Kacamataku berembun.' },
  kernotaris: { nama: 'Notaris Rantai', fungsi: 'Ngobrol', sapa: 'Silakan ambil nomor. Nomormu satu. Silakan maju.' }, kerramal: { nama: 'Peramal Qubita', fungsi: 'Ngobrol', sapa: 'Aku sudah tahu kamu akan datang. Atau tidak datang. Sampai diamati, dua-duanya.' },
};
const kerTamat = { bila: () => !!G.flags.bobDown, bilaTxt: 'Selesaikan dulu jalur utama' };
const KER_MISI = {
  ker1: {
    nama: 'Tamu Terverifikasi', dari: 'kergerbang1', lv: 10, hadiah: { exp: 150, alk: 220, item: { 'Patch Kit': 1 } },
    ringkas: 'Sir Otentik tidak bisa membiarkan tamu tanpa sertifikat berkeliaran. Urus identitasmu di kerajaan.',
    tujuan: [{ t: 'bicara', npc: 'kernotaris', txt: 'Minta sertifikat ke Notaris Rantai', teks: ['Sertifikat tamu? Bisa. Isinya namamu, kunci publikmu, masa berlaku, dan tanda tanganku sebagai CA.', 'Sebelum kutandatangani, pastikan kamu paham apa yang kamu pegang.'],
      kuis: { tanya: 'Apa yang dibuktikan oleh sebuah sertifikat?', pilih: ['Pemiliknya orang baik', 'Kunci publik ini memang milik nama ini', 'Kunci privatnya disimpan CA'], benar: 1, tepat: 'Tepat. Mengikat nama dengan kunci publik, tidak lebih. Ini sertifikatmu, tintanya masih basah.', salah: 'Bukan. Penipu pun bisa punya sertifikat, dan kunci privat tidak pernah diserahkan ke siapa pun, termasuk CA.' } },
    { t: 'bicara', npc: 'kerkapten', txt: 'Tunjukkan ke Kapten Verifa', teks: ['Sertifikat sah, belum kedaluwarsa, tanda tangan CA cocok. Bagus.', 'Itu berlaku untuk pintu INI, hari INI. Besok kuperiksa lagi. Jangan tersinggung, ibuku pun kuperiksa.'] }],
    mulai: ['Kamu mengaku siapa? Semua orang bisa mengaku. Kemarin ada yang mengaku sebagai jembatan.', 'Temui Notaris Rantai di Kantor Sertifikat, timur alun-alun. Lalu tunjukkan sertifikatmu ke Kapten Verifa di lapangan latihan.'],
    jalan: 'Kantor Sertifikat beratap hijau di timur laut alun-alun. Kapten Verifa di lapangan latihan sebelahnya.',
    tamat: ['Nama cocok, kunci cocok, rantainya sampai ke CA akar. Selamat, kamu resmi ADA.', 'Kabar tentangmu sudah sampai ke Akademi. Profesor Salt sedang mencari orang yang tidak takut angka.'],
  },
  ker2: {
    nama: 'Garam Secukupnya', dari: 'kerprof', lv: 12, syarat: ['ker1'], hadiah: { exp: 180, alk: 260, item: { 'ransum CPU': 2 } },
    ringkas: 'Profesor Salt ingin menguji ketelitianmu di Kantor Sandi, dan malware ladang mengganggu kiriman garamnya.',
    tujuan: [{ t: 'flag', f: 'kerSandi1', npc: 'kerprof', txt: 'Selesaikan satu sesi Kantor Sandi' }, { t: 'kalah', r: 5, n: 5, txt: 'Bersihkan malware di luar tembok kerajaan' }],
    mulai: ['Garamku terlambat! Malware berkeliaran di ladang luar tembok. Dan tanpa salt, dua warga dengan password sama akan punya hash yang sama.', 'Sambil jalan, selesaikan satu sesi di Kantor Sandi. Pintunya di Akademi, persis di belakangku. Sandi kuno mengajarkan kenapa sandi modern perlu kuat.'],
    jalan: 'Kantor Sandi di pintu Akademi, dan malware ada di ladang di luar tembok kota.',
    tamat: ['Garamnya sampai dan otakmu masih utuh. Dua dari dua!', 'Ingat: salt unik untuk tiap akun, dan algoritma yang sengaja lambat. Itu saja sudah mengalahkan separuh pencuri.', 'Sekarang ada yang lebih penting. Patih Entropi menunggumu di Ruang Takhta.'],
  },
  ker3: {
    nama: 'Surat Bersegel', dari: 'kerpatih', lapor: 'kerratu', lv: 14, syarat: ['ker2'], hadiah: { exp: 200, alk: 320, item: { 'proxy chain': 1 } },
    ringkas: 'Beredar titah palsu yang menaikkan pajak gandum. Cari tahu apakah tanda tangan Ratu bisa dipalsukan.',
    tujuan: [{ t: 'bicara', npc: 'kernotaris', txt: 'Minta Notaris Rantai memeriksa titah itu', teks: ['Coba kupakai kunci publik Ratu... Tidak cocok! Ringkasan isinya beda dengan yang ditandatangani.', 'Seseorang menyalin tanda tangan dari titah lama lalu menempelkannya di sini. Tidak bisa begitu, tanda tangan digital terikat pada isi pesannya.'] },
    { t: 'bicara', npc: 'kerratu', txt: 'Laporkan ke Ratu Asimetri', teks: ['Jadi tanda tangannya ditempel dari titah lain. Licik, tapi malas.', 'Sekarang kuuji pemahamanmu, supaya rakyat tidak tertipu lagi.'],
      kuis: { tanya: 'Kunci mana yang dipakai untuk apa?', pilih: ['Publik menandatangani, privat memeriksa', 'Privat menandatangani, publik memeriksa', 'Dua-duanya boleh, sama saja'], benar: 1, tepat: 'Benar. Karena hanya aku yang memegang kunci privat, hanya aku yang bisa menandatangani. Memeriksanya boleh siapa saja.', salah: 'Pikirkan lagi. Kalau kunci publik bisa menandatangani, semua orang di alun-alun bisa menjadi ratu.' } }],
    mulai: ['Ssst. Ada titah beredar: "Pajak gandum naik 900 persen." Lengkap dengan tanda tangan Yang Mulia. Padahal Yang Mulia tidak bisa menghitung sampai 900 persen.', 'Bawa ke Notaris Rantai, lalu laporkan hasilnya langsung kepada Ratu.'],
    jalan: 'Notaris Rantai di Kantor Sertifikat. Setelah itu kembali ke sini dan bicara dengan Ratu.',
    tamat: ['Titah palsu itu sudah kutarik, dan yang asli kutandatangani ulang. Pajak gandum tetap satu karung dan satu senyuman.', 'Pemalsunya pasti punya sarang. Kapten Verifa sudah tidak sabar.'],
  },
  ker4: {
    nama: 'Jangan Percaya Siapa Pun', dari: 'kerkapten', lv: 17, syarat: ['ker3'], hadiah: { exp: 250, alk: 420, item: { 'Patch Kit': 2, 'exploit.py': 1 } },
    ringkas: 'Kapten Verifa menerapkan zero trust sampai ke ladang. Bersihkan sekelilingnya dan amankan kotak mencurigakan.',
    tujuan: [{ t: 'kalah', r: 5, n: 8, txt: 'Kalahkan malware di luar tembok kerajaan' }, { t: 'gembok', n: 1, txt: 'Buka dan periksa satu Locked Box' }],
    mulai: ['Pemalsu itu masuk dengan seragam tukang roti. Penjaga dalam tidak memeriksa karena dia "sudah di dalam". Itu kesalahan kami.', 'Zero trust: verifikasi eksplisit, akses seminimal mungkin, dan selalu anggap penyusup sudah ada di dalam. Bersihkan 8 malware di sekeliling tembok, dan periksa satu Locked Box.'],
    jalan: 'Malware berkumpul di ladang utara dan di sisi barat serta timur parit. Ada Locked Box juga di sana.',
    tamat: ['Ladang bersih, kotak aman. Isinya? Cetakan roti. Kasus ditutup.', 'Kamu kuangkat jadi Ksatria Kehormatan. Berlaku 24 jam, bisa diperpanjang, wajib verifikasi ulang.'],
  },
  ker5: {
    nama: 'Panen Sekarang, Buka Nanti', dari: 'kerratu', lv: 30, syarat: ['ker4'], ...kerTamat, hadiah: { exp: 380, alk: 900, btc: 1 },
    ringkas: 'Seseorang menimbun surat terenkripsi kerajaan. Ratu ingin tahu untuk apa, dan Peramal Qubita mungkin punya jawabannya.',
    tujuan: [{ t: 'bicara', npc: 'kerramal', txt: 'Tanya Peramal Qubita di Taman Labirin', teks: ['Surat yang dicuri tapi tidak bisa dibaca... Itu HARVEST NOW, DECRYPT LATER. Mereka menyimpannya sekarang dan menunggu komputer kuantum untuk membukanya nanti.', 'Jadi rahasia yang harus bertahan puluhan tahun sudah terancam HARI INI, walau mesinnya belum ada.'],
      kuis: { tanya: 'Mana yang paling perlu diganti lebih dulu?', pilih: ['AES-256 untuk data tersimpan', 'Pertukaran kunci RSA dan ECC', 'SHA-256 untuk checksum'], benar: 1, tepat: 'Ya. Pertukaran kunci dulu, dengan ML-KEM. Banyak yang memakainya berdampingan dengan ECC, disebut hibrida.', salah: 'Yang itu masih cukup kuat. Algoritma Shor menyerang matematika di balik RSA dan ECC.' } },
    { t: 'kalah', jenis: ['shade'], n: 5, txt: 'Kalahkan Rootkit Shade penimbun surat' }],
    mulai: ['Kurir kami disadap. Suratnya terenkripsi, jadi seharusnya tidak berguna bagi pencurinya. Tapi mereka terus menimbunnya, berpeti-peti.', 'Tanyakan ke Peramal Qubita, dan singkirkan Rootkit Shade yang mengangkutnya.'],
    jalan: 'Peramal Qubita di tengah Taman Labirin. Rootkit Shade ada di pinggir tembok dan di Hash Caverns.',
    tamat: ['Jadi musuhnya adalah waktu. Kalau begitu, kita mulai sekarang, bukan saat sudah terlambat.', 'Siapkan dirimu. Aku akan mengganti kunci yang sudah dipakai kerajaan ini selama tiga generasi.'],
  },
  ker6: {
    nama: 'Kunci Baru Kerajaan', dari: 'kerratu', lv: 30, syarat: ['ker5'], ...kerTamat, hadiah: { exp: 420, alk: 1200, btc: 2, item: { 'Patch Kit': 5 } },
    ringkas: 'Kerajaan Cipher beralih ke kriptografi pasca-kuantum. Buktikan keahlianmu di Akademi dan amankan upacaranya.',
    tujuan: [{ t: 'flag', f: 'kerSandi3', npc: 'kerprof', txt: 'Selesaikan Kantor Sandi tingkat 3' }, { t: 'boss', ulang: true, txt: 'Kalahkan satu mini boss pengganggu' }, { t: 'bicara', npc: 'kernotaris', txt: 'Daftarkan kunci baru ke Notaris Rantai', teks: ['Kunci pasca-kuantum pertama kerajaan! Sertifikat barunya sudah kutandatangani, dan yang lama masuk daftar pencabutan.', 'Ukurannya jauh lebih besar dari kunci ECC. Lemariku harus diganti. Tagihannya ke istana, ya.'] }],
    mulai: ['Mengganti kunci itu bagian mudah. Yang sulit: menemukan SEMUA tempat kunci lama dipakai. Kemampuan bertukar algoritma tanpa membongkar segalanya disebut CRYPTO AGILITY.', 'Selesaikan tingkat tertinggi Kantor Sandi, singkirkan satu mini boss yang mengintai, lalu daftarkan kunci baruku.'],
    jalan: 'Kantor Sandi tingkat 3 di Akademi, satu mini boss di dungeon mana pun, lalu Notaris Rantai.',
    tamat: ['Kunci lama sudah dihancurkan, kunci baru terpajang di alun-alun. Ukirannya terlalu panjang, jadi kami pakai huruf kecil.', 'Kamu menjaga negeri ini dari musuh yang belum lahir. Kerajaan Cipher berutang padamu, dan utang itu kutandatangani sendiri.'],
  },
};

// ---------------- MUSIK ----------------
function kerMusik() {
  if (MUS_LAGU.kerajaan) return;
  const L = {
    kerajaan: { bpm: 108, kunci: 60, skala: 'mayor', duti: .25, bas: 'R.RO5.RO', arp: '0.1.2.1.3.2.1.2.', drum: 'mars', gema: .25, pad: 1.1, urut: 'AABAC', bagian: {
      A: { akor: '1 5 6 4 1 4 5 1', nada: '5 5 5 - 8 - - 5|9 - 7 - 5 - - .|8 8 8 - 10 - - 8|11 - 10 - 8 - 6 -|5 - 8 - 10 - 12 -|13 - 12 11 10 - 8 -|9 - 9 10 9 - 7 -|8 - - - - - . .' },
      B: { akor: '6 3 4 1 4 1 2 5', nada: '10 - - 9 8 - 6 -|7 - 5 - 3 - - -|8 - - 6 4 - 6 8|10 - 8 - 5 - - -|11 - - 10 8 - 6 -|12 - 10 - 8 - - 5|6 - 8 - 9 - 11 -|9 - - - 7 8 9 -', drum: 'paruh' },
      C: { akor: '4 5 1 6 4 5 1 1', nada: '8 - 11 - 13 - 11 -|9 - 12 - 14 - 12 -|15 - - 12 10 - 8 -|13 - 12 - 10 - - -|11 11 13 - 11 - 8 -|12 12 14 - 12 - 9 -|15 - 12 - 10 12 15 -|15 - - - . . . .' } } },
    takhta: { bpm: 76, kunci: 57, skala: 'mayor', duti: .5, bas: 'R---5-O-', arp: '0.1.2.3.2.1.2.1.', drum: 'sepi', gema: .45, pad: 1.6, urut: 'AB', bagian: {
      A: { akor: '1 6 4 5 1 3 4 5', nada: '8 - - - 10 - 9 8|10 - - - 8 - - .|11 - - 10 8 - 6 -|9 - - - - - . .|12 - - - 10 - 8 -|7 - 9 - 7 - 5 -|6 - 8 - 11 - 10 8|9 - - - - - . .' },
      B: { akor: '4 1 2 6 4 1 5 1', nada: '13 - - 12 11 - 8 -|12 - - 10 8 - - -|11 - - 9 6 - 9 -|10 - - - 8 - - .|8 - 11 - 13 - 11 -|10 - 12 - 8 - - -|9 - 10 9 7 - 5 -|8 - - - - - . .' } } },
  };
  for (const q of Object.values(L)) for (const B of Object.values(q.bagian)) { B.bar = B.nada.split('|').map(b => b.trim().split(/\s+/)); B.ak = B.akor.split(' '); }
  Object.assign(MUS_LAGU, L);
}

// ---------------- KANTOR SANDI ----------------
// Satu sesi = 3 pesan acak di jendela #hack (gaya js/hacking.js). Tiap soal punya tepat satu jawaban; ans dihitung ulang oleh kerCek().
// Hadiah ALK hanya sekali tiap 10 menit waktu main, tapi latihan boleh kapan saja.
const KER_SANDI = [{ nama: 'Tingkat 1 · Juru Tulis', alk: 30, jenis: ['caesar1', 'xor', 'hash1'] }, { nama: 'Tingkat 2 · Sarjana', alk: 55, jenis: ['caesar2', 'subst', 'hash2'] }, { nama: 'Tingkat 3 · Mahaguru', alk: 90, jenis: ['vigen', 'ttd', 'xorkunci'] }], KER_JEDA = 600;
const KER_AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', kerGeser = (s, k) => [...s].map(c => { const i = KER_AZ.indexOf(c); return i < 0 ? c : KER_AZ[((i + k) % 26 + 26) % 26]; }).join('');
const KER_KAMUS = ['MAHKOTA', 'ISTANA', 'RAHASIA', 'GERBANG', 'MENARA', 'KSATRIA', 'KERAJAAN', 'PANJI', 'BENTENG', 'KUNCI', 'GEMBOK', 'JEMBATAN', 'PENJAGA', 'PERISAI', 'TOMBAK', 'KUDA', 'GANDUM', 'KASTIL', 'PARIT', 'TAKHTA', 'PEDANG', 'SURAT', 'UTUSAN', 'HARTA', 'PASAR', 'RAKYAT', 'TAMAN', 'KINCIR', 'LADANG', 'TITAH', 'CAHAYA', 'NAGA', 'RATU', 'PATIH', 'SENJA', 'FAJAR', 'BINTANG', 'SEGEL', 'PERAK', 'SANDI', 'LONCENG', 'SEJARAH', 'PUSTAKA', 'SELATAN', 'SARJANA', 'KAPTEN'];
const KER_KALIMAT = ['TEMUI AKU DI MENARA', 'KUNCI ADA DI TAMAN', 'JANGAN PERCAYA TUKANG ROTI', 'RATU MINTA SARAPAN', 'GANTI SEMUA KUNCI MALAM INI', 'KUDA ITU BERISI TROJAN', 'PENJAGA GERBANG SEDANG TIDUR', 'SEGEL SURAT ITU PALSU', 'KIRIM BANTUAN KE BENTENG', 'NAGA TERLIHAT DI LADANG', 'BUKA PARIT SAAT FAJAR', 'RAPAT DI RUANG TAKHTA'];
const kerPola = s => { const m = {}; let n = 0; return [...s].map(c => m[c] ??= n++).join(','); }, kerNilai = s => [...s].reduce((a, c) => a + KER_AZ.indexOf(c) + 1, 0), kerBit = (n, b) => n.toString(2).padStart(b, '0'), kerVig = (s, k, d = 1) => [...s].map((c, i) => kerGeser(c, d * KER_AZ.indexOf(k[i % k.length]))).join('');
const KER_KATA = [...new Set(KER_KALIMAT.flatMap(s => s.split(' ')).concat(KER_KAMUS))].filter(w => w.length > 3);
const kerMod = (b, e, n) => { let r = 1; b %= n; for (; e; e >>= 1) { if (e & 1) r = r * b % n; b = b * b % n; } return r; };
const KER_SOAL = {
  caesar1() { const k = hkRi(3, 9), s = hkPick(KER_KALIMAT); return { putar: true, judul: 'Sandi Caesar', soal: kerGeser(s, k), ans: k, teks: s, ket: `Setiap huruf digeser maju. Petunjuk: ${s[0]} ditulis sebagai ${kerGeser(s[0], k)}. Putar cakram sampai pesannya terbaca.`, why: `Geserannya ${k}. Hanya ada 25 kemungkinan, jadi sandi Caesar bisa dicoba semua dalam sekejap.` }; },
  caesar2() { const k = hkRi(1, 25), s = hkPick(KER_KALIMAT); return { putar: true, judul: 'Sandi Caesar tanpa petunjuk', soal: kerGeser(s, k), ans: k, teks: s, ket: 'Geserannya tidak diketahui. Ingat: dalam bahasa Indonesia, huruf A paling sering muncul.', why: `Geserannya ${k}. Pola bahasa tidak ikut hilang walau hurufnya digeser.` }; },
  xor() { const k = hkRi(1, 15), p = hkRi(0, 15), c = p ^ k, L = hkSome([...Array(16).keys()].filter(v => v !== p), 3); return { judul: 'XOR 4 bit', ket: `Pesan di-XOR dengan kunci. XOR: bit sama jadi 0, bit beda jadi 1. Balikkan dengan kunci yang sama.`, soal: `sandi : ${kerBit(c, 4)}\nkunci : ${kerBit(k, 4)}\npesan : ????`, opsi: shuffle([p, ...L]).map(v => ({ a: kerBit(v, 4), v })), cek: o => (o.v ^ k) === c, why: `${kerBit(c, 4)} XOR ${kerBit(k, 4)} = ${kerBit(p, 4)}. Kunci yang sama untuk mengunci dan membuka: itu ciri sandi simetris.` }; },
  xorkunci() { const k = hkRi(1, 255), p = 64 + hkRi(1, 26), c = p ^ k, L = new Set([k]); L.add(k ^ 1 << hkRi(0, 7)); L.add(k ^ 255); while (L.size < 5) L.add(hkRi(1, 254)); return { judul: 'Known-plaintext: cari kuncinya', ket: `Mata-mata tahu huruf pertama pesan aslinya "${String.fromCharCode(p)}" (${kerBit(p, 8)}). Kunci mana yang dipakai?`, soal: `sandi : ${kerBit(c, 8)}\nasli  : ${kerBit(p, 8)}\nkunci : ????????`, opsi: shuffle([...L]).map(v => ({ a: kerBit(v, 8), v })), cek: o => (p ^ o.v) === c, why: `Sandi XOR asli = kunci. Karena itu kunci XOR yang dipakai ulang langsung bocor begitu sebagian pesannya diketahui.` }; },
  subst() { for (;;) { const w = hkPick(KER_KATA), P = kerPola(w); if (new Set(w).size === w.length || w.length < 5) continue; const L = hkSome(KER_KATA.filter(v => v.length === w.length && kerPola(v) !== P), 4); if (L.length < 3) continue; const z = shuffle([...KER_AZ]), s = [...w].map(c => z[KER_AZ.indexOf(c)]).join(''); return { judul: 'Substitusi sederhana', ket: 'Tiap huruf diganti huruf lain yang selalu sama. Huruf kembar di sandi berarti huruf kembar di kata aslinya. Kata mana yang cocok polanya?', soal: s, opsi: shuffle([w, ...L]).map(v => ({ a: v, v })), cek: o => kerPola(o.v) === kerPola(s), why: `Pola huruf kembar ${s} hanya cocok dengan ${w}. Substitusi menyembunyikan huruf, bukan polanya.` }; } },
  hash1: () => kerSoalHash(4), hash2: () => kerSoalHash(5),
  vigen() { for (;;) { const w = hkPick(KER_KATA), k = hkPick(['RATU', 'NAGA', 'KODE', 'SALT', 'EMAS']), L = hkSome(KER_KATA.filter(v => v.length === w.length && v !== w), 3); if (w.length < 5 || w.length > 7 || L.length < 3) continue; const s = kerVig(w, k); return { judul: 'Sandi Vigenere', ket: `Kata kuncinya ${k}, diulang sepanjang pesan. Geser mundur tiap huruf sebanyak urutan huruf kuncinya (A=0, B=1, ... Z=25).`, soal: `sandi : ${[...s].join(' ')}\nkunci : ${[...s].map((c, i) => k[i % k.length]).join(' ')}\ngeser : ${[...s].map((c, i) => KER_AZ.indexOf(k[i % k.length])).join(' ')}`, opsi: shuffle([w, ...L]).map(v => ({ a: v, v })), cek: o => kerVig(o.v, k) === s, why: `${s} dibuka dengan ${k} menjadi ${w}. Lebih kuat dari Caesar, tapi kunci yang berulang tetap meninggalkan pola.` }; } },
  ttd() { const S0 = hkSome([2, 3, 4, 5, 6, 7, 8, 9], 4), M = hkSome(['Pajak gandum tetap', 'Libur panen 3 hari', 'Gerbang tutup pukul 9', 'Roti gratis hari Kamis', 'Kuda wajib dicuci', 'Festival lentera besok'], 4), b = hkRi(0, 3); const L = S0.map((s, i) => { const h = kerMod(s, 3, 33); return { a: M[i], b: `ringkasan ${i === b ? h : (h + hkRi(1, 12)) % 33} · tanda tangan ${s}`, s, h: 0 }; }); L.forEach(o => { o.h = +/ringkasan (\d+)/.exec(o.b)[1]; }); return { judul: 'Tanda tangan digital (RSA mainan)', ket: 'Kunci publik Ratu: n = 33, e = 3. Titah sah kalau (tanda tangan)³ mod 33 sama dengan ringkasannya. Titah mana yang asli?', soal: 'periksa: s × s × s, bagi 33, ambil sisanya', opsi: L, cek: o => kerMod(o.s, 3, 33) === o.h, why: `${S0[b]}³ = ${S0[b] ** 3}, sisa bagi 33 = ${kerMod(S0[b], 3, 33)}. Cocok. Kunci sungguhan memakai n ribuan bit supaya kunci privatnya tidak bisa dihitung.` }; },
};
function kerSoalHash(n) {
  const W0 = hkSome(KER_KATA.filter(w => w.length <= 6), n), b = hkRi(0, n - 1), ubah = kerNilai(W0[b]) + hkPick([-3, -2, -1, 1, 2, 3]);
  const L = W0.map((w, i) => ({ a: w, b: `${n === 4 ? [...w].map(c => KER_AZ.indexOf(c) + 1).join('+') + ' · ' : ''}tercatat ${i === b ? ubah : kerNilai(w)}`, w, h: i === b ? ubah : kerNilai(w) }));
  return { judul: 'Cocokkan hash', ket: 'Hash mainan: jumlahkan nilai hurufnya (A=1, B=2, ... Z=26). Satu berkas diubah penyusup. Berkas mana yang TIDAK cocok dengan catatannya?', soal: 'A1 B2 C3 D4 E5 F6 G7 H8 I9 J10 K11 L12 M13\nN14 O15 P16 Q17 R18 S19 T20 U21 V22 W23 X24 Y25 Z26', opsi: L, cek: o => kerNilai(o.w) !== o.h, why: `${W0[b]} seharusnya ${kerNilai(W0[b])}, tercatat ${ubah}. Hash sungguhan seperti SHA-256 jauh lebih sulit dikelabui daripada penjumlahan ini.` };
}
// satu-satunya penentu benar: dipakai puzzle dan tes
const kerCek = (d, i) => d.putar ? kerGeser(d.soal, -i) === d.teks : !!d.opsi[i] && d.cek(d.opsi[i]);
let KER_PZ = null;
const kerSisa = () => Math.max(0, KER_JEDA - (G.playT - KER_S.jeda));
function kerSandiMenu() {
  const buka = i => i === 0 || KER_S.n[i - 1] > 0, L = KER_SANDI.map((q, i) => [buka(i) ? `${q.nama} (${q.alk} ALK)` : `${q.nama} (selesaikan tingkat ${i})`, () => buka(i) ? kerSandiMulai(i) : say('Kantor Sandi', `Pintu itu masih terkunci. Selesaikan dulu ${KER_SANDI[i - 1].nama}.`)]); L.push(['Tidak jadi', () => { }]);
  dialog([{ who: 'Kantor Sandi', text: `Tiga pesan per sesi, paling banyak dua kali salah.\n${kerSisa() ? `Kas hadiah terisi lagi ${mmss(kerSisa())}. Latihan tetap boleh.` : 'Kas hadiah penuh.'}`, choices: L.map(q => q[0]), choose: i => L[i][1]() }]);
}
function kerSandiMulai(t) {
  KER_PZ = { t, no: 0, bad: 0, soal: shuffle(KER_SANDI[t].jenis).map(k => KER_SOAL[k]()), sel: 0, off: new Set(), msg: null, tahap: 'soal' };
  G.mode = 'hack'; G.hackDone = false; G.hackCb = null; $('hack').hidden = false; $('hack').classList.add('hk-on'); $('hkPz').hidden = false; $('hkPz').scrollTop = 0; $('htitle').textContent = 'KANTOR SANDI · Akademi Kerajaan Cipher'; beep(660, .06); kerSandiGambar();
}
function kerSandiTutup() { KER_PZ = null; $('hkPz').hidden = true; $('hkPz').innerHTML = ''; $('hack').classList.remove('hk-on'); $('hack').hidden = true; G.mode = 'play'; }
function kerSandiJawab() {
  const P = KER_PZ, d = P.soal[P.no];
  if (P.tahap === 'jelas') { P.no++; P.sel = 0; P.off.clear(); P.msg = null; P.tahap = 'soal'; if (P.no === 3) return kerSandiSelesai(); return kerSandiGambar(); }
  if (P.tahap === 'usai') return kerSandiTutup(); if (P.off.has(P.sel)) return beep(140, .08);
  if (kerCek(d, P.sel)) { P.tahap = 'jelas'; P.msg = ['ok', 'Benar! ' + d.why]; beep(900, .08); return kerSandiGambar(); }
  P.bad++; P.off.add(P.sel); beep(140, .12, 'sawtooth', .03); if (P.bad > 2) { P.tahap = 'usai'; P.msg = ['bad', `Tiga kali salah, sesi ditutup. Jawabannya: ${d.why}`]; } else P.msg = ['bad', `Belum tepat. Kesempatan salah tersisa ${2 - P.bad}.`]; kerSandiGambar();
}
function kerSandiSelesai() {
  const P = KER_PZ, q = KER_SANDI[P.t]; KER_S.n[P.t]++; G.flags.kerSandi1 = true; if (P.t) G.flags['kerSandi' + (P.t + 1)] = true; P.tahap = 'usai'; P.no = 3; let t = 'Ketiga pesan terpecahkan!';
  if (kerSisa()) t += ` Kas hadiah masih kosong, terisi lagi ${mmss(kerSisa())}.`; else { const n = Math.round(q.alk * (P.bad ? .6 : 1)); KER_S.jeda = G.playT; addCoin('alk', n); t += ` Hadiah +${n} ALK${P.bad ? '' : ' (tanpa salah)'}.`; }
  P.msg = ['ok', t]; chime(); kerSandiGambar(); if (typeof misiSegar === 'function') misiSegar();
}
function kerSandiGambar() {
  const P = KER_PZ, d = P.soal[P.no], usai = P.tahap === 'usai', soal = P.tahap === 'soal'; let h = `<div class="hk-top"><span>${KER_SANDI[P.t].nama.toUpperCase()}</span><span class="${P.bad > 1 ? 'low' : ''}">pesan ${Math.min(3, P.no + 1)}/3 · salah ${P.bad}/2</span></div>`;
  if (d) {
    h += `<div class="hk-cap b">${d.judul}</div><div class="hk-brief">${hkEsc(d.ket)}</div><div class="hk-hash" style="white-space:pre-wrap">${hkEsc(d.soal)}</div>`;
    if (d.putar) h += `<div class="hk-cap">Geser mundur ${P.sel} huruf:</div><div class="hk-pw">${hkEsc(kerGeser(d.soal, -P.sel))}</div>` + (soal ? '<div class="hk-btns"><div data-ker="kiri">◄ PUTAR</div><div data-ker="kanan">PUTAR ►</div></div>' : '');
    else h += `<div class="hk-list hk-opts" style="margin-top:8px">${d.opsi.map((o, i) => `<div class="hk-row${i === P.sel ? ' sel' : ''}${P.off.has(i) ? ' off' : ''}" data-ker="${i}"><i>${i + 1}</i><b>${hkEsc(o.a)}</b><span>${hkEsc(o.b || '')}</span></div>`).join('')}</div>`;
  }
  h += `<div class="hk-msg ${P.msg ? P.msg[0] : ''}">${P.msg ? hkEsc(P.msg[1]) : ''}</div><div class="hk-btns"><div class="hk-go cur" data-ker="go">${usai ? 'SELESAI' : soal ? 'JAWAB' : P.no === 2 ? 'LIHAT HASIL' : 'PESAN BERIKUTNYA'}</div>${usai ? '' : '<div data-ker="esc">KELUAR</div>'}</div>`;
  $('hkPz').innerHTML = h; $('hfoot').textContent = usai ? 'Enter / Esc tutup' : soal ? d.putar ? '←→ putar cakram · Enter jawab · Esc keluar' : '↑↓ / angka pilih · Enter jawab · Esc keluar' : 'Enter lanjut · Esc keluar';
}
function kerSandiAksi(a) {
  const P = KER_PZ; if (!P) return; if (a === 'esc') { beep(300, .06); return kerSandiTutup(); } if (a === 'go') return kerSandiJawab(); if (P.tahap !== 'soal') return;
  const d = P.soal[P.no], n = d.putar ? 26 : d.opsi.length; if (a === 'kiri' || a === 'kanan') P.sel = (P.sel + (a === 'kiri' ? n - 1 : 1)) % n; else if (!d.putar && +a >= 0 && +a < n) P.sel = +a; else return; beep(700, .03); kerSandiGambar();
}
EXT.on('key', code => {
  if (!KER_PZ || G.mode !== 'hack') return;
  if (code === 'Escape') kerSandiAksi('esc'); else if (['Enter', 'NumpadEnter', 'Space', 'KeyE'].includes(code)) kerSandiAksi('go');
  else { const g = /^(?:Digit|Numpad)([1-9])$/.exec(code), r = HK_ARROW[code]; if (g) kerSandiAksi(g[1] - 1); else if (r) kerSandiAksi(r === 'up' || r === 'left' ? 'kiri' : 'kanan'); }
  return true;
});
document.getElementById('hkPz').addEventListener('click', e => { const t = KER_PZ && e.target.closest('[data-ker]'); if (t) kerSandiAksi(t.dataset.ker); });
