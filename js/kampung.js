'use strict';
// ============================================================
//  CYBERWORLD - kampung.js
//  Kampung Open Source (region 6): gambar bangunan & hiasan, tata letak di tepi danau, warga dan dialognya,
//  Bengkel Bersama, Warung Cache, misi sampingan, warga & hewan yang berjalan, dan lagu tema.
//  Dimuat sebelum game.js: isi fungsinya baru memakai G, W, NPC_TALK, dst. saat dipanggil.
// ============================================================

// ---------------- GAMBAR ----------------
const KAM_RP = {
  krem: ['#54403c', '#a58c74', '#d9c49c', '#f0e0bc', '#fff8e4'], bata: ['#34161e', '#74322e', '#a34d3c', '#c46f56', '#e6a284'],
  jerami: ['#5a3c14', '#8f6a26', '#c4983c', '#e6c364', '#fbe7a0'], toska: ramp5('#2f8f86'), terakota: ramp5('#c4583a'), plum: ramp5('#a34a6e'),
  kunyit: ramp5('#d09a34'), lumbung: ramp5('#a83a34'), kain: ['#7a86a0', '#a8b8cc', '#d8e4ec', '#f4f4f4', '#ffffff'],
};
const KAM_FONT = { A: '757555', B: '656556', C: '744447', D: '655556', E: '746447', G: '745557', I: '722227', K: '556655', L: '444447', M: '577555', N: '9ddbb9', O: '755557', P: '757444', R: '757655', S: '747117', U: '555557', W: '555775', T: '722222' }; // 3x6 (N: 4x6), tiap digit = bit satu baris
function kamTeks(A, x, y, s, col) { for (const h of s) { const f = KAM_FONT[h], w = h === 'N' ? 4 : 3; if (f) for (let j = 0; j < 6; j++) for (let i = 0; i < w; i++) if (parseInt(f[j], 16) >> (w - 1 - i) & 1) A.p(x + i, y + j, 1, 1, col); x += h === ' ' ? 2 : w + 1; } }
const kamCabang = (A, x, y, col, tepi) => { // lambang kampung: cabang git (tiga commit)
  A.p(x + 1, y + 2, 1, 8, tepi); A.ln(x + 2, y + 7, x + 6, y + 4, tepi); for (const [a, b] of [[0, 0], [0, 9], [6, 2]]) { A.p(x + a, y + b, 3, 3, col); A.p(x + a, y + b, 1, 1, C.w); }
};
// atap trapesium bergenteng: tepi atas (y0, a0..a1), tepi bawah (y1, b0..b1)
function kamAtap(A, y0, y1, a0, a1, b0, b1, rp, o = {}) {
  const s = o.s || 5; A.poly([[b0, y1], [a0, y0], [a1, y0], [b1, y1]], rp, o);
  for (let y = y0 + 3, k = 0; y < y1 - 1; y += s, k++) {
    const t = (y - y0) / (y1 - y0), l = Math.ceil(a0 + (b0 - a0) * t), r = Math.floor(a1 + (b1 - a1) * t);
    for (let x = l; x < r; x++) {
      if (o.jerami) { if ((x + k) % 3 === 0) A.on(x, y - 2, 1, 3, (x + k * 2) % 4 ? rp[1] : rp[4]); continue; }
      const q = (x + k * 3) % 6; A.on(x, y + (q ? 1 : 0), 1, 1, q ? rp[1] : rp[4]); if (!q) A.on(x, y + 2, 1, 3, rp[1]);
    }
  }
  A.on(b0, y1 - 2, b1 - b0, 1, rp[4]); A.on(b0, y1 - 1, b1 - b0, 1, rp[0]);
}
function kamJendela(A, x, y, w, h, o = {}) { // kilau #fff7d0 dicari cuaca.js untuk lampu malam
  A.box(x, y, w, h, o.rp || PLANK); A.p(x + 1, y + 1, w - 2, h - 2, '#ffb85a'); A.p(x + 1, y + 1, w - 2, (h - 2) >> 1, C.y); A.p(x + 2, y + 2, 2, 2, '#fff7d0');
  const K = (o.rp || PLANK)[1]; A.p(x + (w >> 1), y + 1, 1, h - 2, K); if (h > 8) A.p(x + 1, y + (h >> 1), w - 2, 1, K);
  if (o.bunga) { A.p(x - 1, y + h, w + 2, 2, PLANK[2]); A.p(x - 1, y + h + 1, w + 2, 1, PLANK[1]); for (let i = 0; i < w; i += 2) A.p(x + i, y + h - 2 + (i % 4 ? 1 : 0), 2, 2, i % 4 ? o.bunga : LEAF[0][3]); }
}
function kamPintu(A, x, y, w, h, rp = PLANK) {
  A.box(x - 2, y - 2, w + 4, h + 2, PLANK); A.box(x, y, w, h, rp, { lum: -.08 }); for (let i = 3; i < w - 1; i += 4) A.on(x + i, y + 1, 1, h - 1, rp[1]); A.p(x + w - 3, y + (h >> 1), 1, 2, C.y);
}
const kamPapanDinding = (A, x, y, w, h, rp, s = 5) => { A.box(x, y, w, h, rp); for (let j = y + s - 1; j < y + h; j += s) { A.on(x, j, w, 1, rp[1]); A.on(x, j + 1, w, 1, rp[3]); } };
function kamBata(A, x, y, w, h, rp = KAM_RP.bata) { A.box(x, y, w, h, rp); for (let j = 0; j * 4 < h; j++) { A.on(x, y + j * 4 + 3, w, 1, rp[1]); for (let i = j % 2 * 4; i < w; i += 8) A.on(x + i, y + j * 4, 1, 3, rp[1]); } for (let i = 0; i < w * h / 90; i++) A.on(x + hash2(i, w, 5) * (w - 3), y + (hash2(i, h, 6) * h / 4 | 0) * 4, 3, 2, hash2(i, 3, 7) < .5 ? rp[3] : rp[1]); }
const kamDaunan = (c, clumps, rp, seed, dots) => c.getContext('2d').drawImage(foliage(c.width, c.height, clumps, rp, seed, dots), 0, 0);

// ---- rumah warga: empat bentuk ----
function kamRumahSegitiga(rf) { // pondok kayu dengan atap curam sampai ke tanah
  const rp = ramp5(rf), isi = (y, d = 0) => { const t = (y - 13) / 60; return [32 - 25 * t + d, 32 + 25 * t - d]; };
  return art(68, 84, A => {
    A.box(48, 20, 8, 26, STONE); A.box(47, 17, 10, 5, STONE);
    A.box(8, 74, 52, 7, STONE); for (let x = 12; x < 58; x += 7) A.on(x, 75, 1, 5, STONE[1]);
    A.poly([[34, 12], [58, 75], [10, 75]], RP.wood); for (let y = 22; y < 75; y += 5) { A.on(12, y, 44, 1, RP.wood[1]); A.on(12, y + 1, 44, 1, RP.wood[3]); }
    A.ell(34, 34, 5.5, 5.5, PLANK); A.ell(34, 34, 4, 4, ['#ffb85a', '#ffb85a', C.y, C.y, C.y], { sep: false }); A.p(32, 32, 2, 2, '#fff7d0'); A.p(34, 31, 1, 7, PLANK[1]); A.p(31, 34, 7, 1, PLANK[1]);
    A.box(21, 46, 26, 3, PLANK); for (let x = 22; x < 46; x += 4) A.p(x, 42, 1, 4, PLANK[3]); A.p(21, 41, 26, 1, PLANK[4]); // balkon
    kamPintu(A, 28, 55, 11, 20, ramp5(mix(rf, '#ffffff', .1)));
    kamJendela(A, 17, 58, 8, 9, { bunga: '#ff8fb0' }); kamJendela(A, 43, 58, 8, 9, { bunga: '#ffd060' });
    A.poly([[34, 1], [34, 14], [10, 78], [1, 74]], rp, { lum: .06 }); A.poly([[34, 1], [34, 14], [58, 78], [67, 74]], rp, { lum: -.06 });
    for (let k = 0; k < 13; k++) { const y = 12 + k * 5, d = (y - 1) * .44; for (let i = 1; i < 10; i++) { A.on(34 - d + i - 1, y + (i >> 1), 1, 1, i % 4 === 1 ? rp[4] : rp[1]); A.on(34 + d - i, y + (i >> 1), 1, 1, i % 4 === 1 ? rp[3] : rp[1]); } }
    A.p(33, 0, 3, 4, PLANK[3]); A.p(33, 0, 1, 4, PLANK[4]);
  });
}
function kamRumahBata(rf, tirai) { // rumah bata dua lantai dengan muka bertangga
  const T0 = KAM_RP.krem, c = art(64, 96, A => {
    A.box(44, 8, 7, 18, STONE); A.box(43, 6, 9, 3, STONE);
    for (const [x, y, w] of [[27, 4, 10], [21, 11, 22], [15, 18, 34], [9, 25, 46]]) { kamBata(A, x, y, w, 14); A.box(x - 1, y - 2, w + 2, 3, T0); }
    kamBata(A, 9, 30, 46, 58); A.box(7, 56, 50, 4, T0); A.box(7, 87, 50, 7, STONE); for (let x = 10; x < 56; x += 7) A.on(x, 88, 1, 5, STONE[1]);
    A.ell(32, 17, 5, 5, T0); A.ell(32, 17, 3.4, 3.4, ['#ffb85a', '#ffb85a', C.y, C.y, C.y], { sep: false }); A.p(30, 15, 2, 2, '#fff7d0');
    for (const x of [14, 38]) { A.box(x - 1, 32, 14, 3, T0); kamJendela(A, x, 35, 12, 14, { rp: T0, bunga: tirai }); A.p(x + 1, 36, 2, 9, tirai); A.p(x + 9, 36, 2, 9, tirai); }
    kamPintu(A, 14, 68, 12, 20, ramp5(rf)); kamJendela(A, 33, 68, 18, 13, { rp: PLANK }); for (let i = 0; i < 5; i++) A.p(35 + i * 3, 77, 2, 3, [C.r, C.b, C.g, C.y, C.vio][i]);
    for (let i = 0; i < 12; i++) { const k = i * 4; A.box(9 + k, 61, 4, 6, i % 2 ? KAM_RP.kain : ramp5(rf), { sep: false }); A.p(9 + k, 67, 4, 1, i % 2 ? '#a8b8cc' : mix(rf, '#120a20', .35)); A.p(10 + k, 68, 2, 1, i % 2 ? '#a8b8cc' : mix(rf, '#120a20', .35)); } // tenda bergaris
  });
  kamDaunan(c, [[8, 80, 5, 9], [7, 66, 4, 9], [9, 52, 4, 8], [12, 41, 3, 5]], LEAF[1], 311, [5, '#ff8fb0', '#ffe0e6']); return c; // tanaman rambat
}
function kamRumahJoglo(rf) { // joglo: atap bertingkat lebar, serambi bertiang
  const rp = ramp5(rf);
  return art(90, 76, A => {
    A.box(4, 69, 82, 6, STONE); for (let x = 9; x < 84; x += 8) A.on(x, 70, 1, 4, STONE[1]);
    kamPapanDinding(A, 13, 38, 64, 31, RP.wood, 6); A.on(13, 38, 64, 6, RP.wood[0]);
    kamPintu(A, 38, 49, 14, 20, ramp5('#7a4a2a')); A.on(45, 50, 1, 19, '#24140c'); A.p(43, 59, 1, 2, C.y); A.p(47, 59, 1, 2, C.y);
    kamJendela(A, 20, 49, 11, 12); kamJendela(A, 59, 49, 11, 12);
    kamAtap(A, 22, 44, 27, 63, 1, 89, rp); kamAtap(A, 5, 24, 36, 54, 25, 65, rp);
    A.box(34, 3, 22, 4, rp); for (const s of [-1, 1]) { A.poly([[45 + s * 9, 6], [45 + s * 15, 0], [45 + s * 12, 7]], KAM_RP.kunyit); } A.box(42, 0, 6, 5, KAM_RP.kunyit); // hiasan bubungan
    for (const x of [6, 27, 59, 80]) { A.box(x, 44, 4, 26, PLANK); A.p(x - 1, 44, 6, 2, PLANK[3]); A.box(x - 1, 67, 6, 4, STONE); }
    for (const x of [10, 63]) { A.p(x, 61, 17, 1, PLANK[3]); A.p(x, 62, 17, 1, PLANK[1]); for (let i = 1; i < 17; i += 4) A.p(x + i, 62, 1, 6, PLANK[2]); }
    A.p(45, 45, 1, 2, IRON[1]); A.p(44, 47, 3, 1, C.y);
  });
}
function kamRumahBukit() { // rumah di dalam bukit rumput, pintunya bundar
  const c = art(82, 66, A => {
    A.box(56, 4, 9, 16, STONE); A.box(55, 2, 11, 4, STONE);
    A.ell(41, 42, 39, 36, LEAF[0], { clip: (x, y) => y < 61 });
    for (let i = 0; i < 150; i++) { const x = 4 + hash2(i, 1, 21) * 74, y = 10 + hash2(i, 2, 21) * 48; A.on(x, y, 1, 2, LEAF[0][hash2(i, 3, 21) < .5 ? 1 : 3]); A.on(x + 1, y + 1, 2, 1, LEAF[0][hash2(i, 4, 21) < .5 ? 2 : 3]); }
    for (let i = 0; i < 16; i++) { const x = 9 + hash2(i, 5, 21) * 62, y = 13 + hash2(i, 6, 21) * 20; A.on(x, y, 2, 2, ['#ff8fb0', '#ffd060', C.w][i % 3]); }
    A.ell(41, 44, 23, 22, STONE, { clip: (x, y) => y < 62 }); A.ell(41, 45, 19.5, 19, KAM_RP.krem, { clip: (x, y) => y < 62 });
    for (let k = 0; k < 13; k++) { const a = Math.PI * (1 + k / 12); A.on(41 + Math.cos(a) * 21, 44 + Math.sin(a) * 20, 1, 2, STONE[1]); }
    A.ell(41, 49, 12, 13, PLANK, { clip: (x, y) => y < 62 }); A.ell(41, 49.5, 10, 11, KAM_RP.toska, { clip: (x, y) => y < 62 }); for (const x of [35, 41, 46]) A.on(x, 40, 1, 21, KAM_RP.toska[1]); A.p(45, 50, 2, 2, C.y); A.p(38, 43, 6, 4, '#ffb85a'); A.p(38, 43, 2, 2, '#fff7d0'); A.p(41, 43, 1, 4, KAM_RP.toska[0]);
    for (const x of [11, 71]) { A.ell(x, 48, 7, 7, STONE); A.ell(x, 48, 4.8, 4.8, ['#ffb85a', '#ffb85a', C.y, C.y, C.y], { sep: PLANK[1] }); A.p(x - 3, 45, 2, 2, '#fff7d0'); A.p(x, 43, 1, 10, PLANK[1]); A.p(x - 5, 48, 10, 1, PLANK[1]); }
    A.box(3, 60, 76, 5, STONE); for (let x = 7; x < 78; x += 6) A.on(x, 61, 1, 3, STONE[1]); A.box(29, 60, 24, 5, KAM_RP.krem);
  });
  kamDaunan(c, [[23, 60, 5, 4], [59, 60, 5, 4]], LEAF[1], 77, [4, '#ff8fb0', '#ffe0e6']); return c;
}
function kamRumahPanggung() { // rumah panggung nelayan di tepi danau
  const J = KAM_RP.jerami;
  return art(76, 92, A => {
    A.p(13, 64, 50, 24, '#1d1a26'); for (const x of [11, 26, 45, 60]) { A.box(x, 60, 5, 30, BARK); }
    A.ln(16, 86, 26, 66, BARK[1]); A.ln(50, 66, 60, 86, BARK[1]); A.box(15, 76, 11, 12, PLANK); A.box(16, 70, 8, 7, ['#2a4a5a', '#3a7a8a', '#58a8b0', '#8ad0d0', '#d0f4f0']); // peti & keranjang ikan
    kamPapanDinding(A, 11, 34, 54, 27, PLANK); A.on(11, 38, 54, 4, PLANK[0]);
    kamPintu(A, 32, 43, 12, 18, RP.wood); kamJendela(A, 16, 45, 11, 10, { bunga: '#ffd060' }); kamJendela(A, 49, 45, 11, 10, { bunga: '#ff8fb0' });
    A.box(6, 60, 64, 5, PLANK); for (let x = 8; x < 70; x += 6) A.on(x, 61, 1, 3, PLANK[1]);
    kamAtap(A, 7, 40, 20, 56, 1, 75, J, { jerami: true, s: 4 }); A.box(17, 4, 42, 5, J); for (let x = 19; x < 58; x += 5) A.p(x, 4, 1, 5, J[1]); A.ln(18, 6, 12, 1, PLANK[3]); A.ln(57, 6, 63, 1, PLANK[3]);
    A.box(31, 62, 3, 28, PLANK); A.box(42, 62, 3, 28, PLANK); for (let y = 66; y < 90; y += 5) { A.p(33, y, 10, 2, PLANK[4]); A.p(33, y + 2, 10, 1, PLANK[1]); } // tangga
    for (let i = 0; i < 4; i++) { A.p(66, 40 + i * 6, 1, 6, '#d8e4ec'); A.ell(66.5, 44 + i * 6, 2, 2, i % 2 ? KAM_RP.kain : ramp5(C.r)); } // pelampung
    for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2 === 0) A.on(48 + i * 1.3, 66 + j * 2, 1, 1, '#a8b8cc'); // jaring
  });
}

// ---- bangunan umum ----
function kamBalai() { // balai warga: atap bertingkat, menara lonceng, serambi
  const rp = KAM_RP.toska, W0 = KAM_RP.krem;
  return art(132, 112, A => {
    A.box(2, 103, 128, 8, STONE); A.box(46, 105, 40, 7, STONE); for (let x = 7; x < 128; x += 9) A.on(x, 104, 1, 6, STONE[1]); A.on(46, 108, 40, 1, STONE[1]);
    A.box(12, 62, 108, 42, W0); A.on(12, 66, 108, 5, W0[1]); for (const x of [36, 95]) A.box(x, 66, 2, 38, PLANK); A.box(12, 94, 108, 10, RP.wood); A.on(12, 98, 108, 1, RP.wood[1]);
    A.box(50, 76, 32, 28, PLANK); for (const x of [52, 67]) { A.box(x, 79, 13, 25, ramp5('#7a4a2a')); A.box(x + 2, 82, 9, 8, ramp5('#94582f')); A.box(x + 2, 93, 9, 8, ramp5('#94582f')); } A.p(63, 90, 1, 3, C.y); A.p(68, 90, 1, 3, C.y);
    kamJendela(A, 19, 75, 13, 15, { bunga: '#ff8fb0' }); kamJendela(A, 100, 75, 13, 15, { bunga: '#ff8fb0' });
    kamAtap(A, 40, 71, 28, 104, 1, 131, rp); kamAtap(A, 19, 42, 48, 84, 28, 104, rp);
    A.box(54, 4, 24, 17, W0); A.p(58, 8, 16, 13, '#241a2c'); A.box(56, 8, 3, 13, PLANK); A.box(73, 8, 3, 13, PLANK); A.ell(66, 13, 4, 4, RP.gold); A.box(61, 15, 10, 3, RP.gold); A.p(65, 18, 2, 2, C.o); // lonceng
    A.poly([[66, -8], [82, 8], [50, 8]], rp); A.on(50, 7, 32, 1, rp[0]); A.p(65, 0, 2, 2, C.y);
    A.box(56, 47, 20, 20, PLANK); A.p(58, 49, 16, 16, '#17263a'); kamCabang(A, 61, 51, C.lg, C.c); // lambang
    for (const x of [14, 40, 88, 114]) { A.box(x, 70, 5, 34, RP.wood); A.box(x - 1, 69, 7, 3, PLANK); A.box(x - 1, 99, 7, 5, STONE); }
    for (const [x, c] of [[43, C.r], [82, C.b]]) { A.poly([[x, 73], [x + 6, 73], [x + 6, 92], [x + 3, 89], [x, 92]], ramp5(c)); A.p(x + 2, 77, 2, 6, C.y); } // panji
    A.box(53, 66, 27, 11, PLANK); A.p(55, 68, 23, 7, '#17263a'); kamTeks(A, 57, 68, 'BALAI', C.y);
  });
}
function kamPustaka() { // Perpustakaan README: atapnya buku terbuka
  const W0 = KAM_RP.krem, K = ['#8a7a6a', '#c8b898', '#ece0c4', '#fbf4e0', '#ffffff'], S0 = ramp5('#8a3a5a');
  return art(108, 100, A => {
    A.box(2, 91, 104, 8, STONE); A.box(38, 93, 32, 7, STONE); A.on(38, 96, 32, 1, STONE[1]); for (let x = 6; x < 104; x += 8) A.on(x, 92, 1, 6, STONE[1]);
    kamBata(A, 10, 44, 88, 47); A.box(10, 84, 88, 7, STONE);
    for (const x of [16, 74]) { // jendela besar dengan rak buku
      A.ell(x + 9, 60, 11, 9, W0); A.box(x - 2, 60, 22, 23, W0); A.ell(x + 9, 60, 9, 7, ['#ffb85a', '#ffb85a', C.y, C.y, C.y], { sep: false }); A.p(x, 60, 18, 21, '#ffb85a'); A.p(x, 60, 18, 8, C.y); A.p(x + 3, 57, 2, 2, '#fff7d0');
      for (const y of [72, 80]) { let k = y; for (let i = 0; i < 17; i += 2) { const h = 4 + (k * 7 + i) % 3; A.p(x + i, y - h, 2, h, [C.r, C.b, C.g, C.vio, C.o, C.dg][(k + i * 3) % 6]); } A.p(x, y, 18, 1, PLANK[1]); } A.p(x + 9, 54, 1, 28, W0[1]);
    }
    A.box(41, 57, 26, 34, W0); A.poly([[54, 48], [70, 58], [38, 58]], W0); kamPintu(A, 47, 66, 14, 25, S0); A.on(54, 67, 1, 24, S0[0]); A.p(52, 78, 1, 2, C.y); A.p(56, 78, 1, 2, C.y);
    for (const x of [39, 65]) { A.box(x, 58, 4, 33, K); A.box(x - 1, 57, 6, 3, K); A.box(x - 1, 88, 6, 3, K); }
    // atap: sampul di bawah, dua tumpuk halaman melengkung di atasnya
    A.poly([[54, 16], [106, 32], [104, 50], [54, 40], [4, 50], [2, 32]], S0);
    for (const s of [-1, 1]) {
      const X = x => 54 + s * x; A.poly([[X(0), 13], [X(14), 6], [X(34), 11], [X(49), 26], [X(48), 43], [X(30), 32], [X(14), 29], [X(0), 36]], K, { lum: s < 0 ? .1 : -.06 });
      for (let j = 0; j < 4; j++) for (let i = 6; i < 42; i++) if ((i * 7 + j * 5) % 11 > 1) A.on(X(i), 14 + j * 4 + (i > 14 ? (i - 14) * (i - 14) * .014 + (i - 14) * .06 : (14 - i) * .35), 1, 1, i < 18 && j === 0 ? C.r : '#8a94a8');
    }
    A.p(53, 13, 2, 24, K[0]); A.poly([[70, 24], [76, 27], [76, 44], [73, 41], [70, 43]], ramp5(C.r)); // pembatas buku
    A.box(38, 42, 32, 12, PLANK); A.p(40, 44, 28, 8, '#17263a'); kamTeks(A, 42, 45, 'README', C.lg);
  });
}
function kamBengkel() { // Bengkel Bersama: atap gergaji berkaca, pintu lebar terbuka, roda gigi
  const Z = ramp5('#4a6a8a'), kaca = ['#1c4a6a', '#2f7a9a', '#5ab4c8', '#9be4ec', '#f0ffff'];
  return art(112, 96, A => {
    A.box(92, 4, 8, 32, KAM_RP.bata); A.box(90, 2, 12, 4, STONE); A.on(92, 14, 8, 1, KAM_RP.bata[0]);
    A.box(2, 87, 108, 8, STONE); for (let x = 6; x < 108; x += 8) A.on(x, 88, 1, 6, STONE[1]);
    kamPapanDinding(A, 8, 40, 96, 48, PLANK, 6);
    for (const x of [4, 36, 68]) { A.poly([[x, 42], [x, 20], [x + 10, 16], [x + 38, 42]], Z); A.poly([[x + 1, 41], [x + 1, 22], [x + 9, 19], [x + 9, 41]], kaca, { sep: Z[0] }); A.p(x + 3, 24, 2, 2, '#fff7d0'); A.p(x + 1, 31, 8, 1, Z[1]); for (let k = 0; k < 6; k++) A.on(x + 14 + k * 4, 22 + k * 4, 1, 20, Z[k % 2 ? 1 : 3]); }
    A.box(2, 40, 108, 5, Z); for (let x = 6; x < 108; x += 7) A.on(x, 42, 1, 1, Z[4]);
    // bagian dalam
    A.box(12, 53, 56, 35, PLANK); A.p(15, 56, 50, 32, '#2a1c22'); A.p(15, 56, 50, 14, '#3a2a2c'); A.p(16, 57, 3, 2, '#fff7d0'); A.p(15, 86, 50, 2, '#4a3834');
    A.p(17, 60, 1, 6, C.lgr); A.p(16, 59, 3, 2, C.lgr); A.p(21, 59, 1, 7, C.lbr); A.p(20, 59, 4, 2, C.gr); A.ell(28, 62, 2.6, 2.6, RP.steel); A.p(28, 62, 1, 1, '#2a1c22'); A.p(33, 59, 2, 7, C.r); A.p(37, 59, 1, 6, C.y); A.p(36, 64, 3, 2, C.lgr); // alat di dinding
    A.box(16, 74, 26, 4, RP.wood); A.p(18, 78, 2, 9, PLANK[1]); A.p(38, 78, 2, 9, PLANK[1]); A.box(19, 69, 8, 5, IRON); A.p(20, 70, 6, 3, C.lg); A.p(30, 72, 4, 2, C.o); A.p(35, 70, 3, 4, C.c);
    A.box(46, 64, 17, 22, IRON); A.p(48, 66, 13, 12, '#0d2430'); A.p(49, 76, 11, 1, IRON[4]); A.poly([[51, 76], [54, 69], [57, 76]], ramp5(C.o)); A.p(54, 66, 1, 3, C.lgr); A.p(48, 81, 5, 1, C.lg); A.p(58, 81, 2, 2, C.r); // printer 3D
    A.box(10, 50, 60, 5, RP.gold); for (let x = 12; x < 68; x += 8) A.poly([[x, 54], [x + 4, 51], [x + 7, 51], [x + 3, 54]], ['#2a2430', '#2a2430', '#3a3440', '#3a3440', '#3a3440'], { sep: false }); // garis kuning-hitam
    kamJendela(A, 76, 66, 20, 13, { bunga: '#ffd060' });
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .2; A.box(84.5 + Math.cos(a) * 9, 51.5 + Math.sin(a) * 9, 3.6, 3.6, RP.steel); } A.ell(86, 53, 8.4, 8.4, RP.steel); A.ell(86, 53, 5.4, 5.4, ['#17263a', '#17263a', '#17263a', '#223650', '#223650']); A.p(83, 52, 2, 1, C.lg); A.p(84, 53, 1, 1, C.lg); A.p(83, 54, 2, 1, C.lg); A.p(87, 55, 3, 1, C.lg); // roda gigi berisi prompt
  });
}
function kamWarung() { // Warung Cache: meja jualan bertenda, kamar tamu di lantai atas
  const W0 = KAM_RP.krem, rp = KAM_RP.kunyit;
  return art(94, 100, A => {
    A.box(70, 8, 8, 18, STONE); A.box(69, 6, 10, 4, STONE);
    A.box(3, 92, 88, 7, STONE); for (let x = 8; x < 90; x += 8) A.on(x, 93, 1, 5, STONE[1]);
    A.box(10, 36, 74, 56, W0); A.on(10, 40, 74, 4, W0[1]); for (const x of [10, 34, 57, 81]) A.box(x, 38, 3, 54, PLANK); A.box(10, 60, 74, 3, PLANK);
    for (const x of [17, 41, 64]) kamJendela(A, x, 45, 12, 11, { bunga: x === 41 ? '#ffd060' : '#ff8fb0' });
    kamAtap(A, 11, 42, 20, 74, 1, 93, rp); A.box(18, 8, 58, 5, rp);
    A.box(37, 18, 20, 17, PLANK); kamJendela(A, 41, 22, 12, 11); A.poly([[47, 10], [61, 21], [33, 21]], rp); A.on(33, 20, 28, 1, rp[0]); // jendela atap
    A.p(13, 72, 50, 14, '#33221f'); A.p(13, 72, 50, 6, '#4a312a'); for (const y of [77]) { A.p(15, y, 46, 1, PLANK[3]); for (let i = 0; i < 9; i++) { A.p(16 + i * 5, y - 4, 3, 4, [C.r, C.lg, C.o, C.c, C.y, C.vio, C.o, C.lg, C.r][i]); A.p(16 + i * 5, y - 5, 3, 1, C.w); } } // stoples
    A.box(9, 83, 56, 9, RP.wood); A.box(8, 81, 58, 3, PLANK); for (let x = 14; x < 64; x += 7) A.on(x, 85, 1, 7, RP.wood[1]);
    A.ell(20, 79, 5, 4, IRON); A.p(15, 76, 10, 1, IRON[4]); A.p(17, 75, 6, 1, C.o); for (const x of [30, 38]) { A.ell(x, 80, 3, 2, KAM_RP.kain); A.p(x - 2, 78, 4, 1, C.o); } A.box(46, 76, 12, 5, RP.wood); for (let i = 0; i < 4; i++) A.ell(48 + i * 2.7, 76, 1.8, 1.8, ramp5(i % 2 ? C.r : C.y)); // panci, mangkuk, buah
    kamPintu(A, 70, 72, 11, 20, ramp5('#3a7a5a'));
    for (let i = 0; i < 15; i++) { const x = 7 + i * 4, m = i % 2; A.poly([[x + 1, 62], [x + 5, 62], [x + 4, 72], [x, 72]], m ? KAM_RP.kain : ramp5(C.r), { sep: false }); A.p(x, 72, 4, 1, m ? '#a8b8cc' : '#7a1c34'); A.p(x + 1, 73, 2, 1, m ? '#a8b8cc' : '#7a1c34'); }
    A.box(84, 46, 2, 14, IRON); A.box(78, 58, 14, 12, PLANK); A.p(80, 60, 10, 8, '#17263a'); A.p(81, 64, 8, 2, C.w); A.p(81, 62, 2, 2, C.lg); A.p(81, 66, 1, 1, C.lgr); A.p(88, 66, 1, 1, C.lgr); // papan gambar kasur
  });
}
function kamKincir() { // kincir angin: menara digambar sekali, bilahnya 8 frame per seperempat putaran
  const T0 = KAM_RP.krem;
  const menara = art(112, 132, A => {
    A.poly([[40, 52], [72, 52], [80, 124], [32, 124]], T0); for (let y = 58, k = 0; y < 122; y += 7, k++) for (let i = 0; i < 3; i++) A.on(38 + (i * 17 + k * 9) % 36, y, 5, 1, T0[1]);
    A.poly([[34, 104], [78, 104], [80, 124], [32, 124]], STONE); for (let y = 108, k = 0; y < 124; y += 5, k++) { A.on(32, y, 48, 1, STONE[1]); for (let x = 36 + k % 2 * 5; x < 80; x += 10) A.on(x, y - 4, 1, 4, STONE[1]); }
    A.box(28, 123, 56, 8, STONE); for (let x = 33; x < 82; x += 8) A.on(x, 124, 1, 6, STONE[1]);
    kamPintu(A, 50, 104, 13, 20, ramp5('#3a7a5a')); kamJendela(A, 50, 80, 12, 12, { bunga: '#ff8fb0' });
    A.box(32, 96, 48, 4, PLANK); for (let x = 33; x < 80; x += 5) A.p(x, 90, 1, 6, PLANK[3]); A.p(32, 89, 48, 1, PLANK[4]); // balkon keliling
    A.poly([[38, 54], [44, 36], [68, 36], [74, 54]], KAM_RP.terakota); for (let y = 40; y < 53; y += 4) for (let x = 38; x < 74; x++) A.on(x, y + (x % 5 ? 1 : 0), 1, 1, KAM_RP.terakota[x % 5 ? 1 : 4]); A.box(43, 33, 26, 4, KAM_RP.terakota);
  });
  return [0, 1, 2, 3, 4, 5, 6, 7].map(f => { const bilah = art(112, 104, A => {
    for (let k = 0; k < 4; k++) { // rangka kayu dan layar kain
      const a = f / 8 * Math.PI / 2 + k * Math.PI / 2 + .2, c = Math.cos(a), s = Math.sin(a), P = (r, w) => [56 + c * r - s * w, 48 + s * r + c * w];
      A.poly([P(14, 1), P(46, 1), P(46, 12), P(14, 9)], k % 2 ? KAM_RP.kain : [KAM_RP.kain[0], KAM_RP.kain[1], '#ecd8c0', '#fbf0dc', '#ffffff'], { sep: '#3a3040' });
      for (const r of [20, 27, 34, 41]) A.ln(...P(r, 1), ...P(r, 10), PLANK[2]); A.ln(...P(14, 5.5), ...P(46, 6.5), PLANK[2]);
      A.limb([P(3, 0), P(47, 0)], 1.5, 1.2, PLANK);
    }
    A.ell(56, 48, 5, 5, IRON); A.p(55, 46, 2, 2, C.y);
  }), c = mkCanvas(112, 132), g = c.getContext('2d'); g.drawImage(menara, 0, 0); g.drawImage(bilah, 0, 0); return c; });
}
function kamLumbung() { // lumbung merah berlantai jerami, dengan silo
  const rp = KAM_RP.lumbung, W0 = KAM_RP.kain, R0 = ramp5('#5a5470');
  return art(98, 92, A => {
    A.box(74, 24, 20, 62, RP.steel); A.ell(84, 24, 10, 9, RP.steel, { clip: (x, y) => y < 26 }); for (let y = 32; y < 84; y += 8) A.on(74, y, 20, 1, RP.steel[1]); for (let y = 28; y < 84; y += 3) A.p(79, y, 4, 1, IRON[1]); A.p(78, 26, 1, 58, IRON[1]); A.p(83, 26, 1, 58, IRON[1]); A.p(83, 14, 2, 3, C.r); // silo
    A.box(3, 84, 92, 7, STONE); for (let x = 7; x < 94; x += 8) A.on(x, 85, 1, 5, STONE[1]);
    A.poly([[12, 85], [12, 40], [20, 22], [42, 9], [64, 22], [72, 40], [72, 85]], rp); for (let x = 16; x < 72; x += 5) A.on(x, 12, 1, 73, rp[1]);
    A.box(31, 26, 22, 18, W0); A.p(33, 28, 18, 14, '#2a1a1c'); for (let i = 0; i < 9; i++) { A.p(33 + i * 2, 36 - (i * 5) % 4, 2, 6 + (i * 5) % 4, KAM_RP.jerami[1 + i % 4]); } A.box(40, 17, 4, 10, PLANK); A.p(35, 29, 2, 2, '#fff7d0'); // loteng jerami
    A.box(22, 52, 40, 33, W0); for (const x of [24, 43]) { A.box(x, 54, 17, 31, rp); A.ln(x + 1, 55, x + 15, 83, W0[3]); A.ln(x + 2, 55, x + 16, 83, W0[2]); A.ln(x + 15, 55, x + 1, 83, W0[3]); A.ln(x + 16, 55, x + 2, 83, W0[2]); A.p(x, 68, 17, 2, W0[3]); }
    for (const [a, b, l] of [[[42, 5], [17, 19], .1], [[17, 19], [6, 43], .02], [[42, 5], [67, 19], -.08], [[67, 19], [78, 43], -.16]]) A.limb([a, b], 3.4, 3.4, R0, { lum: l }); A.ell(42, 5, 3, 3, R0);
    A.p(41, 0, 2, 5, IRON[3]); A.p(37, 1, 10, 1, IRON[4]); A.p(46, 0, 2, 3, C.r);
  });
}

// ---- pohon Fork & hiasan ----
const KAM_BUNGA = ['#5a2440', '#8f3f62', '#cc6a90', '#f29ab8', '#ffd8e4'], KAM_EMAS = ['#5a3418', '#96601e', '#cf9630', '#f0c452', '#fff0a0'];
function kamPohonFork() { // batangnya bercabang seperti git graph: main di tengah, dua cabang fitur, satu sudah di-merge
  const c = mkCanvas(148, 156), g = c.getContext('2d');
  g.drawImage(foliage(148, 156, [[74, 50, 42, 30], [40, 66, 27, 17], [110, 64, 27, 17]], LEAF[1], 501), 0, 0);
  g.drawImage(art(148, 156, A => {
    A.ell(74, 145, 36, 10, STONE); A.ell(74, 142, 36, 9.5, STONE); A.ell(74, 141, 31, 7, LEAF[0]); for (let x = 42; x < 108; x += 9) A.on(x, 150 - Math.abs(x - 74) * .12, 1, 4, STONE[1]);
    const L = (p, a, b) => A.limb(p, a, b, BARK, { sep: false });
    L([[74, 138], [58, 146]], 4, 1.4); L([[74, 138], [92, 146]], 4, 1.4); L([[74, 138], [76, 149]], 3.5, 1.4);
    L([[72, 104], [54, 90], [40, 74], [30, 58]], 5, 2); L([[76, 92], [94, 80], [108, 64], [116, 50]], 4.6, 2); L([[108, 64], [104, 46], [88, 34], [76, 26]], 2.6, 1.8);
    L([[74, 142], [73, 118], [75, 92], [72, 62], [74, 24]], 9.5, 2.8);
    for (const [x, y, h] of [[68, 108, 14], [77, 116, 12], [72, 126, 10], [79, 98, 8], [71, 84, 9]]) A.on(x, y, 1, h, BARK[1]); A.on(68, 120, 1, 14, BARK[4]); A.on(70, 96, 1, 10, BARK[4]);
    const T1 = (p, col) => { for (let i = 0; i < p.length - 1; i++) A.ln(...p[i], ...p[i + 1], col); }; // jalur commit
    T1([[74, 130], [74, 92], [72, 62], [74, 28]], '#4a9a5c'); T1([[74, 108], [54, 91], [40, 75], [30, 58]], '#b05a80'); T1([[75, 96], [94, 80], [108, 64], [104, 47], [88, 35], [74, 28]], '#3a8a9a');
    const N = (x, y, col) => { A.ell(x, y, 3.6, 3.6, [mix(col, '#101020', .6), mix(col, '#101020', .3), col, col, '#ffffff'], { lum: .1, sep: '#14101f' }); A.p(x - 1, y - 1, 1, 1, C.w); };
    for (const [x, y] of [[74, 130], [74, 112], [75, 92], [72, 70], [73, 48]]) N(x, y, C.lg); for (const [x, y] of [[58, 94], [41, 76]]) N(x, y, '#ff8fb0'); for (const [x, y] of [[94, 80], [108, 64], [100, 43]]) N(x, y, C.c);
  }), 0, 0);
  g.drawImage(foliage(148, 156, [[74, 14, 25, 13], [56, 26, 16, 11], [92, 24, 16, 11], [74, 30, 13, 8]], LEAF[0], 502, [6, '#ffe08a', '#ffffff']), 0, 0);
  g.drawImage(foliage(148, 156, [[22, 58, 20, 15], [36, 46, 15, 11], [15, 72, 12, 9], [34, 64, 11, 8]], KAM_BUNGA, 503, [9, '#fff0f4', '#ffffff']), 0, 0);
  g.drawImage(foliage(148, 156, [[126, 54, 19, 14], [116, 42, 14, 11], [134, 68, 11, 9], [116, 60, 9, 7]], KAM_EMAS, 504, [8, '#e0584e', '#ffc08a']), 0, 0);
  return c;
}
function kamKanban() { // papan kanban raksasa: TODO, DOING, DONE
  return art(92, 62, A => {
    for (const x of [8, 78]) { A.box(x, 10, 6, 50, PLANK); A.box(x - 2, 56, 10, 5, STONE); }
    A.box(3, 9, 86, 44, PLANK); A.p(6, 12, 80, 38, '#e8dcc0'); A.p(6, 12, 80, 1, '#b8a888'); for (const x of [32, 59]) A.p(x, 12, 1, 38, '#a8987c');
    for (const [x, s, k] of [[11, 'TODO', C.r], [35, 'DOING', C.o], [64, 'DONE', C.g]]) { A.p(x === 11 ? 6 : x === 35 ? 33 : 60, 12, 26, 9, mix(k, '#e8dcc0', .15)); kamTeks(A, x, 14, s, C.w); }
    const K = [[8, 23, C.y], [17, 24, '#ff8fb0'], [25, 23, C.c], [8, 32, C.lg], [17, 33, C.y], [8, 41, '#ff8fb0'], [24, 32, C.o], [35, 23, C.y], [45, 25, C.c], [36, 33, '#ff8fb0'], [62, 23, C.lg], [71, 24, C.lg], [79, 23, C.y], [62, 32, C.c], [71, 33, C.lg], [79, 32, C.lg], [63, 41, C.lg], [72, 42, '#ff8fb0']];
    for (const [x, y, k] of K) { A.p(x, y, 6, 7, k); A.p(x, y + 6, 6, 1, mix(k, '#201020', .35)); A.p(x + 1, y + 2, 4, 1, mix(k, '#201020', .5)); A.p(x + 1, y + 4, 3, 1, mix(k, '#201020', .5)); A.p(x + 2, y, 1, 1, C.r); }
    kamAtap(A, 1, 11, 12, 80, 0, 92, KAM_RP.toska, { s: 4 });
  });
}
const kamPlang = () => art(88, 54, A => { // papan nama di jalan masuk
  for (const x of [10, 72]) { A.box(x, 8, 6, 44, PLANK); A.box(x - 2, 48, 10, 5, STONE); } A.box(4, 14, 80, 26, PLANK); A.p(7, 17, 74, 20, '#1d3a34'); A.p(7, 17, 74, 1, '#2f5a4c');
  kamCabang(A, 11, 21, C.lg, C.c); kamTeks(A, 32, 19, 'KAMPUNG', C.y); kamTeks(A, 25, 29, 'OPEN SOURCE', C.lg); kamAtap(A, 3, 15, 13, 75, 1, 87, KAM_RP.terakota, { s: 4 });
});
function kamHiasan() {
  const W0 = KAM_RP.kain, O = SPR.obj, kain = (A, x, y, w, h, rp, s) => { A.poly([[x, y], [x + w, y], [x + w + s, y + h], [x + s, y + h]], rp); };
  O.kam_fork = [kamPohonFork()]; O.kam_kanban = [kamKanban()]; O.kam_plang = [kamPlang()];
  O.kam_sumur = [art(42, 50, A => {
    A.ell(21, 41, 17, 8, STONE); A.ell(21, 35, 17, 7, STONE); A.ell(21, 34, 13, 5, ['#0a1428', '#12305a', '#1c4a86', '#2a6fb5', C.c]); for (let x = 7; x < 37; x += 6) A.on(x, 41, 1, 5, STONE[1]);
    for (const x of [4, 34]) A.box(x, 14, 4, 24, PLANK); A.box(4, 18, 34, 3, BARK); A.p(20, 21, 1, 7, KAM_RP.jerami[3]); A.box(17, 26, 8, 7, RP.wood); A.on(17, 28, 8, 1, IRON[3]); kamAtap(A, 2, 16, 13, 29, 0, 42, KAM_RP.terakota, { s: 4 });
  })];
  O.kam_gerobak = [art(50, 38, A => {
    A.ln(2, 24, 10, 22, PLANK[2]); A.ln(2, 25, 10, 23, PLANK[1]); A.box(8, 17, 38, 11, RP.wood); A.on(8, 22, 38, 1, RP.wood[1]);
    for (let i = 0; i < 16; i++) { const k = i % 4; A.ell(12 + (i % 8) * 4.2, 15 - (i > 7 ? 4 : 0) + k % 2, 2.8, 2.8, ramp5(['#e0584e', '#f0a040', '#8ac04a', '#e0584e'][(i / 2 | 0) % 4])); }
    for (const x of [16, 38]) { A.ell(x, 30, 6.5, 6.5, PLANK); A.ell(x, 30, 4, 4, ['#1a1216', '#1a1216', '#241a1e', '#241a1e', '#241a1e'], { sep: false }); A.p(x - 5, 30, 11, 1, PLANK[3]); A.p(x, 25, 1, 11, PLANK[3]); A.p(x - 1, 29, 2, 2, IRON[3]); }
  })];
  O.kam_bangku = [art(36, 22, A => { for (const x of [4, 28]) A.box(x, 14, 4, 7, IRON); A.box(1, 3, 34, 4, PLANK); A.box(1, 8, 34, 3, PLANK); A.box(0, 12, 36, 4, PLANK); for (const x of [4, 29]) A.p(x, 3, 2, 9, IRON[2]); })];
  O.kam_meja = [art(42, 32, A => { for (const x of [2, 32]) { A.box(x, 20, 8, 3, RP.wood); A.box(x + 1, 22, 2, 7, PLANK); A.box(x + 5, 22, 2, 7, PLANK); } A.box(18, 18, 6, 11, PLANK); A.box(14, 28, 14, 3, PLANK); A.ell(21, 15, 15, 6, PLANK); A.ell(21, 13.5, 15, 5.5, RP.wood); A.ell(15, 12, 3, 1.8, W0); A.p(14, 11, 3, 1, C.o); A.p(24, 9, 3, 4, C.r); A.p(24, 9, 3, 1, C.w); A.p(20, 5, 2, 7, C.lg); A.p(19, 4, 4, 3, '#ff8fb0'); })];
  O.kam_jemuran = [0, 1, 2, 3].map(f => { const s = [0, 1, 2, 1][f]; return art(58, 40, A => {
    for (const x of [3, 51]) { A.box(x, 5, 3, 33, PLANK); A.box(x - 2, 7, 7, 2, PLANK); } A.ln(5, 9, 28, 12, W0[2]); A.ln(28, 12, 53, 9, W0[2]);
    kain(A, 8, 10, 11, 17, ramp5('#4a8ad0'), s); A.on(8 + s, 21, 11, 2, C.w); kain(A, 21, 12, 9, 11, ramp5('#e0708a'), s); kain(A, 19, 12, 3, 5, ramp5('#e0708a'), 0); kain(A, 29, 12, 3, 5, ramp5('#e0708a'), 0); kain(A, 34, 12, 5, 9, W0, s); kain(A, 41, 11, 9, 15, ramp5('#e0b040'), s); A.on(41 + s, 16, 9, 1, C.r); A.on(41 + s, 20, 9, 1, C.r);
  }); });
  O.kam_perahu = [0, 1, 2, 3].map(f => { const b = [0, 1, 1, 0][f]; return art(62, 42, A => {
    for (const [x, y, w] of [[4, 38, 9 + f], [44 - f, 39, 12], [20, 40, 18]]) A.p(x, y, w, 1, '#a8e4f4');
    A.poly([[2, 21 + b], [60, 21 + b], [51, 37 + b], [11, 37 + b]], RP.wood); A.on(4, 27 + b, 54, 1, RP.wood[1]); A.on(7, 32 + b, 48, 1, RP.wood[1]); A.box(1, 19 + b, 60, 4, ramp5('#d0583e')); A.p(8, 23 + b, 46, 2, '#2c1810'); A.box(16, 21 + b, 5, 3, PLANK); A.box(40, 21 + b, 5, 3, PLANK);
    A.limb([[24, 24 + b], [50, 6 + b]], 1, 1, PLANK); A.ell(51.5, 5 + b, 3, 4, PLANK, { rot: .9 }); A.ell(31, 20 + b, 5, 3, ['#3a5a5a', '#5a8a84', '#8ab8a8', '#b8d8c8', '#e8f8ec']); A.p(29, 18 + b, 4, 1, '#ffb090'); kamCabang(A, 9, 24 + b, C.w, C.w);
  }); });
  O.kam_tiang = [art(16, 62, A => { A.box(4, 55, 8, 6, STONE); A.box(6, 8, 4, 48, PLANK); A.p(7, 9, 1, 46, PLANK[4]); A.box(2, 10, 12, 3, PLANK); A.ell(8, 5, 3.4, 3.8, [C.o, C.o, C.y, '#fff0b0', '#ffffff']); })];
  O.kam_lebah = [art(24, 32, A => { for (const x of [4, 17]) A.box(x, 24, 3, 7, PLANK); A.box(2, 22, 20, 3, PLANK); for (const [y, r] of [[19, 9], [14, 8.4], [9, 6.6], [5, 4]]) A.ell(12, y, r, 3.6, RP.gold); A.ell(12, 18, 2.6, 2.4, ['#2a1a14', '#2a1a14', '#2a1a14', '#3a241c', '#3a241c']); })];
  O.kam_jerami = [art(30, 26, A => { A.limb([[9, 14], [21, 14]], 9.5, 9.5, KAM_RP.jerami); A.ell(21, 14, 8, 9.5, KAM_RP.jerami); for (const r of [6.5, 4, 1.5]) for (let k = 0; k < 24; k++) A.on(21 + Math.cos(k / 3.8) * r * .85, 14 + Math.sin(k / 3.8) * r, 1, 1, KAM_RP.jerami[1]); for (const x of [6, 11]) A.on(x, 4, 1, 20, KAM_RP.bata[2]); })];
  O.kam_sawah = [art(34, 48, A => { A.box(15, 24, 4, 23, PLANK); A.box(2, 21, 30, 3, PLANK); A.poly([[9, 19], [25, 19], [26, 36], [8, 36]], ramp5('#a34a4a')); for (const y of [23, 29]) A.on(8, y, 18, 1, C.y); A.poly([[1, 19], [9, 19], [9, 26], [2, 26]], ramp5('#a34a4a')); A.poly([[25, 19], [33, 19], [32, 26], [25, 26]], ramp5('#a34a4a')); for (const x of [0, 31]) for (let i = 0; i < 3; i++) A.p(x + i, 22 + i % 2, 1, 5, KAM_RP.jerami[3]); A.box(11, 7, 12, 11, IRON); A.p(13, 9, 8, 7, '#0d2418'); A.p(14, 11, 2, 2, C.lg); A.p(18, 11, 2, 2, C.lg); A.p(15, 14, 4, 1, C.lg); A.ell(17, 7, 11, 2.2, KAM_RP.jerami); A.ell(17, 4, 6, 4, KAM_RP.jerami, { clip: (x, y) => y < 7 }); A.on(11, 5, 12, 1, C.r); })]; // kepala monitor tua
  O.kam_rakbuku = [art(24, 40, A => { A.box(10, 24, 4, 15, PLANK); A.box(3, 9, 18, 16, ramp5('#3a7a9a')); A.p(5, 12, 14, 11, '#2a1c22'); for (let i = 0; i < 6; i++) A.p(6 + i * 2, 15 + i % 3, 2, 8 - i % 3, [C.r, C.y, C.g, C.o, C.vio, C.c][i]); A.poly([[12, 1], [23, 10], [1, 10]], KAM_RP.terakota); A.p(3, 23, 18, 1, PLANK[3]); })];
  O.kam_kayu = [art(38, 28, A => { for (const [y, n, o] of [[22, 4, 0], [14, 3, 4.5], [6, 2, 9]]) for (let i = 0; i < n; i++) { const x = 6 + o + i * 9; A.ell(x, y, 5, 4.6, BARK); A.ell(x, y, 3.4, 3, PLANK, { sep: false, lum: .15 }); A.p(x - 1, y - 1, 2, 1, PLANK[1]); } })];
  O.kam_tong = [art(24, 30, A => { A.box(3, 7, 18, 22, ramp5('#4a7a3a')); for (const y of [12, 18, 24]) A.on(3, y, 18, 1, '#24441f'); A.box(2, 4, 20, 5, ramp5('#5f944a')); A.ell(8, 4, 4, 2.6, LEAF[3]); A.ell(15, 3.4, 4, 2.6, LEAF[0]); A.p(9, 15, 6, 6, C.w); A.p(10, 16, 4, 4, C.g); A.p(11, 17, 2, 2, C.w); })];
  O.kam_filamen = [art(30, 26, A => { A.box(1, 17, 28, 8, PLANK); A.on(1, 20, 28, 1, PLANK[1]); for (const [x, c] of [[7, C.o], [15, C.c], [23, C.lg]]) { A.ell(x, 11, 5, 6, ramp5(c)); A.ell(x, 11, 2, 2.4, ['#14101f', '#14101f', '#241c30', '#241c30', '#241c30'], { sep: false }); } })];
  // hiasan yang bisa dilewati
  SPR.deco.kam_tani = Object.values(SPR.crop).flatMap(F => [F[3], F[4]]);
  SPR.deco.kam_bedeng = [spr(16, 16, R => { R(0, 0, 16, 16, '#7a4c34'); for (const y of [2, 7, 12]) { R(0, y, 16, 3, '#5c3626'); R(0, y - 1, 16, 1, '#96603f'); } R(3, 4, 2, 1, '#432418'); R(10, 9, 2, 1, '#432418'); }, null)]; DECO_FLAT.add('kam_bedeng');
}

// ---- warga & hewan ----
const kamOrang = (o, hias) => person(o).map((c, i) => { if (hias) hias((x, y, w, h, k) => { const g = c.getContext('2d'); g.fillStyle = k; g.fillRect(x, y + FRAMES[i].bob, w, h); }); return c; });
const KAM_COMMIT = { coat: ramp5('#e0b040'), pants: ramp5('#3a5a8a'), hair: ramp5('#4a2c22'), scarf: ramp5('#d0583e'), boot: RP.wood, belt: C.r };
function kamWarga() {
  const F = SPR.npcF, hijab = c => { const r = ramp5(c); return { hair: r, long: true, scarf: r, brow: '#3a2430' }; };
  F.kam_lisensi = kamOrang({ coat: ramp5('#3f7a5a'), robe: true, trim: C.y, bald: RP.steel, beard: ['#7a86a0', '#a8b8cc', '#d8e4ec', '#f4f4f4', '#ffffff'], brow: '#e8f0f4', skin: '#d09a70' }, R => { R(1, 19, 6, 8, C.k); R(2, 20, 4, 6, '#f0e8d4'); R(3, 21, 2, 1, C.r); R(3, 23, 2, 1, C.gr); }); // membawa naskah lisensi
  F.kam_fork = kamOrang({ coat: ramp5('#4a4a7a'), pants: ramp5('#2a2c44'), hair: ramp5('#e0608a'), long: true, belt: C.c, boot: ramp5('#e8e8f0'), cape: ramp5('#38a878'), eye: '#2a7a6a' }, R => { R(9, 18, 1, 3, C.c); R(14, 18, 1, 2, C.c); R(4, 9, 1, 4, C.k); R(19, 9, 1, 4, C.k); R(4, 10, 1, 2, C.lg); R(19, 10, 1, 2, C.lg); });
  F.kam_repro = kamOrang({ coat: ramp5('#c86a4a'), pants: ramp5('#4a3a3a'), ...hijab('#5a9ac8'), glasses: true, boot: RP.wood }, R => { R(17, 17, 6, 8, C.k); R(18, 18, 4, 6, C.y); R(19, 19, 2, 1, C.dbr); R(19, 21, 2, 1, C.dbr); });
  F.kam_docy = kamOrang({ coat: ramp5('#7a5a9a'), pants: ramp5('#3a3448'), hair: ramp5('#c8783c'), glasses: true, belt: C.dbr, scarf: ramp5('#e8dcc0'), skin: '#f0c8a0' }, R => { R(2, 18, 7, 8, C.k); R(3, 19, 5, 6, C.r); R(3, 24, 5, 1, C.w); R(4, 21, 3, 1, C.y); });
  F.kam_patch = kamOrang({ coat: ramp5('#4a6a8a'), pants: ramp5('#5c4432'), hair: ramp5('#2a2430'), band: '#d0583e', mustache: '#2a2430', skin: '#b87a4c', glove: ramp5(C.o), belt: C.dbr, boot: RP.wood }, R => { R(8, 18, 8, 7, '#8a5a3a'); R(8, 18, 8, 1, '#b07a4a'); R(10, 21, 4, 2, '#5c3a24'); });
  F.kam_cache = kamOrang({ coat: ramp5('#a83a5a'), pants: ramp5('#5a3a4a'), hair: ramp5('#3a2430'), hat: ramp5('#f0ece0'), belt: C.w, skin: '#d8a070' }, R => { R(8, 18, 8, 8, '#d8e4ec'); R(9, 17, 6, 8, '#f4f4f4'); R(10, 21, 4, 2, C.o); });
  F.kam_depen = kamOrang({ coat: ramp5('#6a7a3a'), pants: ramp5('#4a4454'), hair: ramp5('#6a4a2a'), hat: ramp5('#c4983c'), beard: ramp5('#6a4a2a'), boot: RP.wood, belt: C.dbr }, R => { R(1, 18, 7, 8, C.k); R(2, 19, 5, 6, C.lbr); R(2, 21, 5, 1, C.dbr); R(4, 19, 1, 6, C.dbr); });
  F.kam_semver = kamOrang({ coat: ramp5('#d8d0c0'), pants: ramp5('#6a5a4a'), hair: RP.steel, mustache: '#d8e4ec', tophat: ramp5('#4a6a5a'), scarf: ramp5('#3a8a7a'), boot: RP.wood, brow: '#a8b8cc' });
  F.kam_pull = kamOrang({ coat: ramp5('#3a7a9a'), pants: ramp5('#c8b088'), hair: ramp5('#2a2430'), hat: ramp5('#d8b860'), skin: '#b87a4c', boot: ramp5('#7a5a3a') }, R => { for (let i = 0; i < 9; i++) R(20 - i * 2, 20 - i * 2, 2, 2, C.lbr); });
  for (const k in F) if (k.startsWith('kam_')) SPR.npc[k] = F[k][0];
  // Commit: bocah yang lari keliling kampung, punya arah hadap lengkap
  const J = SPR.kamCommit = {}; for (const d of ['down', 'up', 'side']) J[d] = FRAMES.map((_, i) => human(d, i, KAM_COMMIT)); J.right = J.side; J.left = J.side.map(flipH); F.kam_commit = J.down; SPR.npc.kam_commit = J.down[0];
  const hewan = fn => { const r = [0, 1, 2, 3].map(fn); return { right: r, left: r.map(flipH) }; }, sw = f => [0, 1.4, 0, -1.4][f];
  const KC = ['#4a2418', '#8a4a24', '#d08038', '#f0b060', '#ffe0a8'], AY = ['#7a6a70', '#b8a8a8', '#e8e0d8', '#f8f4ec', '#ffffff'];
  SPR.kamKucing = hewan(f => art(26, 20, A => { // 4 frame jalan
    A.limb([[6, 11], [3, 7], [4 + (f & 1), 2]], 1.5, 1.2, KC); for (const [x, s] of [[8, 1], [15, -1]]) A.limb([[x, 13], [x + sw(f) * s, 18]], 1.4, 1.2, KC, { lum: -.2 }); A.ell(11, 11, 7, 3.8, KC); for (const [x, s] of [[9, -1], [16, 1]]) A.limb([[x, 13], [x + sw(f) * s, 18]], 1.4, 1.2, KC);
    A.on(8, 8, 1, 4, KC[1]); A.on(11, 8, 1, 4, KC[1]); A.poly([[15, 5], [16, 1], [19, 4]], KC); A.poly([[20, 4], [23, 1], [23, 6]], KC); A.ell(19, 7, 4.6, 4, KC); A.p(18, 6, 1, 2, C.k); A.p(22, 6, 1, 2, C.k); A.p(20, 8, 2, 1, '#ff9a9a'); A.p(19, 10, 3, 1, KC[4]);
  }));
  SPR.kamKucingTidur = art(24, 14, A => { A.ell(12, 8, 9, 5, KC); A.on(9, 4, 1, 4, KC[1]); A.on(12, 4, 1, 4, KC[1]); A.poly([[15, 5], [16, 2], [18, 5]], KC); A.ell(17, 8, 4, 3.4, KC); A.p(15, 8, 2, 1, C.k); A.p(18, 8, 2, 1, C.k); A.limb([[5, 11], [13, 12]], 1.4, 1.2, KC); });
  SPR.kamAyam = hewan(f => art(18, 18, A => { const p = f === 3 ? 2 : 0; for (const [x, s] of [[7, 1], [10, -1]]) A.p(x + Math.round(sw(f) * s * .7), 13, 1, 4, C.o); A.poly([[1, 4], [6, 7], [5, 11], [2, 9]], AY); A.ell(8, 10, 5, 4, AY); A.ell(8, 10, 3, 2, AY, { lum: -.14 }); A.ell(12, 6 + p, 2.8, 3, AY); A.p(11, 2 + p, 3, 2, C.r); A.p(15, 6 + p, 2, 1, C.o); A.p(13, 5 + p, 1, 1, C.k); A.p(13, 8 + p, 1, 2, C.r); }));
  const HB = ['#123a30', '#1f6a4a', '#38a060', '#70d088', '#c8ffd0'];
  SPR.kamBebek = hewan(f => art(22, 18, A => { A.p(2, 15, 6 + f, 1, '#a8e4f4'); A.p(13 - (f & 1), 16, 6, 1, '#a8e4f4'); A.ell(9, 11, 7, 4, ['#4a3a34', '#8a7460', '#c0aa8c', '#e0d0b4', '#fff4e0']); A.ell(8, 10.5, 4, 2.2, ['#4a3a34', '#6a5648', '#94806a', '#b8a488', '#e0d0b4']); A.ell(15, 6, 3.2, 3.2, HB); A.p(13, 9, 4, 1, C.w); A.p(18, 6, 3, 2, C.y); A.p(16, 5, 1, 1, C.k); }));
}
function kampungSprites() {
  const O = SPR.obj;
  O.kam_rumah = [kamRumahSegitiga('#3a8f80'), kamRumahSegitiga('#b8506a'), kamRumahBata('#3b6bd0', '#ff8fb0'), kamRumahBata('#3a9a5c', '#ffd060'), kamRumahJoglo('#c4583a'), kamRumahJoglo('#7a5aa8'), kamRumahBukit(), kamRumahPanggung()];
  O.kam_balai = [kamBalai()]; O.kam_pustaka = [kamPustaka()]; O.kam_bengkel = [kamBengkel()]; O.kam_warung = [kamWarung()]; O.kam_lumbung = [kamLumbung()];
  O.kam_kincir = kamKincir();
  kamHiasan(); kamWarga(); kamMini(); kamLampionSiap();
}

// ---------------- PETA MINI & LAMPION ----------------
function kamMini() {
  const rumah = (w, a, b, dinding, atap) => { // w = lebar, a / b = baris atap / dinding
    const R = []; for (let y = 0; y < a; y++) { const m = Math.round((a - 1 - y) * .7); R.push('.'.repeat(m) + (y === 0 ? 'h' : y % 2 ? 'r' : 'd').repeat(w - m * 2) + '.'.repeat(m)); }
    const q = w >> 1; for (let y = 0; y < b; y++) { const L = [...'w'.repeat(w)]; L[0] = L[w - 1] = '.'; if (y === 1) L[2] = L[w - 3] = 'y'; if (y) L[q] = L[q - 1] = 'b'; R.push(L.join('')); }
    return [0, 2 - (a + b) / 4, R, { h: mShade(atap, .35), r: atap, d: mShade(atap, -.3), w: dinding, y: C.y, b: C.dbr }];
  }, geser = (q, x = 0) => [x, Math.round(q[1] * 4), q[2], q[3]];
  const RM = [['#3a8f80', C.br], ['#b8506a', C.br], ['#c46f56', '#a34d3c'], ['#c46f56', '#a34d3c'], ['#c4583a', C.br], ['#7a5aa8', C.br], ['#5cb84f', C.lgr], ['#e6c364', C.br]];
  const M = MINI_OBJ, k = { k: C.k, b: C.dbr, l: C.lbr, w: C.w, y: C.y, g: C.lg, c: C.c, r: C.r, s: C.lgr, o: C.o, p: '#f29ab8', e: '#f0c452', h: '#36924e', H: '#66ba58' };
  M.kam_rumah = o => geser(rumah(o.fw * 4, 6, 4, RM[o.v][1], RM[o.v][0]));
  M.kam_balai = geser(rumah(28, 9, 5, '#f0e0bc', '#2f8f86')); M.kam_pustaka = geser(rumah(20, 7, 5, '#a34d3c', '#ece0c4')); M.kam_bengkel = geser(rumah(24, 5, 5, C.br, '#4a6a8a'));
  M.kam_warung = geser(rumah(20, 6, 5, '#f0e0bc', '#d09a34')); M.kam_lumbung = geser(rumah(16, 6, 5, '#a83a34', '#5a5470'));
  M.kam_kincir = [0, -8, ['w.....w.....', '.w...w......', '..w.w.......', '...k........', '..w.w.......', '.w.d.w......', 'w..d..w.....'].map(r => r + '').concat(['...www......', '..wwwww.....', '..wwwww.....', '..wwbww.....', '..ssbss.....']).map(r => '..' + r.slice(0, 10)), { ...k, d: '#c4583a', w: '#f4f0e4' }];
  M.kam_fork = [-1, -7, ['....HHHHHH....', '...HHhhhhHH...', '..HhhhhhhhhH..', '.pppHhhhhHeee.', 'ppppphhhheeeee', 'ppppphbhheeeee', '.pppb.bb.beee.', '...bb.bb.bb...', '....bbbbbb....', '.....bbbb.....', '......bb......', '......bb......', '..ssssbbssss..', '..shhhhhhhhs..', '...ssssssss...'], k];
  M.kam_kanban = [0, -3, ['.cccccccccccccccccc.', 'cccccccccccccccccccc', 'lwrwrwlwowwwlwgwgwwl', 'lwywwwlwwowwlwgwgwwl', 'lwwwrwlwwwwwlwwgwwwl', 'llllllllllllllllllll', '..bb............bb..'], k];
  M.kam_plang = [0, -2, ['.oooooooooooooo.', 'oooooooooooooooo', 'lggggggggggggggl', 'llllllllllllllll', '..bb........bb..'], k];
  M.kam_sumur = [1, -1, ['.oooo.', 'oooooo', 'b.cc.b', 'sccccs', '.ssss.'], k]; M.kam_perahu = [0, 0, ['rrrrrrrr', '.llllll.', '..bbbb..'], k]; M.kam_gerobak = [0, 0, ['.rryyhh.', 'llllllll', '.k....k.'], k];
  M.kam_tiang = [1, -1, ['yy', 'yy', 'b.', 'b.', 'b.']]; M.kam_tiang[3] = k; M.kam_bangku = M.kam_meja = [0, 1, ['.llllll.', '.b....b.'], k]; M.kam_jerami = [0, 0, ['.ee.', 'eeee', 'leel'], k]; M.kam_jemuran = [0, 0, ['b.cccrrwwy.b', 'b.cccrr..y.b', 'b..........b'], k];
}
// tiang lampion mengelilingi alun-alun; talinya digambar sekali lalu ditempel setinggi kepala
const KAM_TIANG = [[27, 178], [28, 185], [36, 185], [38, 182], [37, 176], [29, 175]], KAM_LAMPION = [];
function kamLampionSiap() {
  const T0 = 52, W0 = ['#d0583e', '#e0a838', '#38a878', '#4a8ad0', '#c05a90'];
  KAM_TIANG.forEach(([ax, ay], i) => {
    const [bx, by] = KAM_TIANG[(i + 1) % KAM_TIANG.length], x0 = ax * TS + 8, y0 = (ay + 1) * TS - T0, x1 = bx * TS + 8, y1 = (by + 1) * TS - T0, l = Math.min(x0, x1) - 6, t = Math.min(y0, y1) - 2, w = Math.abs(x1 - x0) + 12, h = Math.abs(y1 - y0) + 34, d = Math.hypot(x1 - x0, y1 - y0), lampu = [];
    const at = k => [x0 + (x1 - x0) * k - l, y0 + (y1 - y0) * k - t + Math.sin(k * Math.PI) * 6], n = Math.max(2, Math.round(d / 22));
    const img = art(Math.ceil(w), Math.ceil(h), A => {
      for (let q = 0; q <= d; q++) { const [x, y] = at(q / d); A.p(x, y, 1, 1, '#3a2a30'); }
      for (let q = 0; q < n; q++) { const [x, y] = at((q + .5) / n), c = W0[(q + i) % 5]; A.p(x, y + 1, 1, 2, '#3a2a30'); A.ell(x + .5, y + 7, 4, 4.4, [mix(c, '#200818', .4), c, mix(c, C.y, .35), mix(c, C.y, .7), '#fff7d0'], { lum: .06 }); A.p(x - 1, y + 2, 3, 1, C.dbr); A.p(x - 1, y + 11, 3, 1, C.dbr); lampu.push([l + x, t + y + 7]); }
    });
    KAM_LAMPION.push({ img, x: l, y: t, dasar: Math.max(ay, by) * TS + 15, lampu });
  });
}

// ---------------- TATA LETAK ----------------
const KAM_ASAP = []; // posisi cerobong berasap (pixel)
const kamDalam = (x, y) => Math.hypot((x - 31) / 26, (y - 183.5) / 30); // < 1 = di dalam kampung (petak)
function kampungBangun(S) {
  const { tile, solid, pathM, occ } = S, P = T.PATH_V, D = T.DIRT, B = T.BOARD, air = (x, y) => tile[idx(x, y)] === T.STREAM;
  // 1) medan: rumput terawat, danau di barat, dan sungai kecil yang keluar dari danau
  for (let y = 152; y <= 217; y++) for (let x = 2; x <= 57; x++) if (kamDalam(x, y) + (vnoise(x * .3, y * .3, 821) - .5) * .12 < 1 && !pathM[idx(x, y)]) S.ubin(x, y, T.GRASS_V);
  for (let y = 172; y <= 197; y++) for (let x = 4; x <= 19; x++) if (Math.hypot((x - 11) / 8.3, (y - 184.5) / 11) + (vnoise(x * .28, y * .28, 811) - .5) * .3 < 1) S.ubin(x, y, T.STREAM);
  for (let x = 14; x <= 52; x++) { const y = 196 + Math.round(Math.sin(x * .24) * 1.2); S.ubin(x, y, T.STREAM); S.ubin(x, y + 1, T.STREAM); }
  for (let y = 196; y <= 217; y++) { const x = 52 + Math.round(Math.sin(y * .33) * 1.3); S.ubin(x, y, T.STREAM); S.ubin(x + 1, y, T.STREAM); }
  // 2) jalan: masuk dari timur, dua jalan samping, gang utara, gang selatan, dan jalan ke ladang lewat jembatan
  S.jalan(KAM.mx, KAM.my, 43, 178, D); S.kotak(37, 177, 43, 179, D, true); S.jalan(18, 164, 49, 164, D, .9, 1); S.jalan(23, 164, 23, 191, D, 1.3, 2.6); S.jalan(42, 164, 42, 191, D, 1.2, .4); S.jalan(22, 191, 49, 191, D, .8, 0);
  S.kotak(31, 185, 33, 191, D, true); for (const x0 of [31, 47]) for (let y = 192; y <= 207; y++) for (let x = x0; x < x0 + 3; x++) S.ubin(x, y, air(x, y) ? T.BRIDGE : D, true); S.jalan(13, 207, 50, 207, D, .8, 2);
  for (let y = 180; y <= 183; y++) for (let x = 20; x <= 26; x++) if (y > 180 || x > 21) S.ubin(x, y, D, true);
  for (let y = 174; y <= 187; y++) for (let x = 24; x <= 40; x++) { const d = Math.hypot((x - 32) / 7.2, (y - 180.5) / 5.9); if (d < 1) S.ubin(x, y, d < .72 ? T.PLAZA : P, true); }
  S.kotak(29, 171, 35, 171, P, true); S.kotak(31, 172, 33, 175, P, true); S.kotak(31, 162, 36, 162, P, true); S.kotak(20, 172, 23, 173, D, true);
  // dermaga dan teras rumah panggung
  S.kotak(9, 181, 19, 182, B, true); S.kotak(7, 180, 10, 183, B, true); S.kotak(10, 172, 19, 173, B, true);
  // 3) bangunan. pintu = petak di depan pintu, isi = teks saat diketuk
  const gedung = (type, x, y, fw, v, pintu, teks, o = {}) => {
    const { bayang = [fw * 9 + 2, 8, -3], pudar = [44, fw * 8, 36], ...lain } = o, q = S.taruh(type, x, y, fw, 2, v, { kaca: true, luas: 150, bayang, pudar, ...lain });
    if (pintu != null) { S.doors.push({ x: x + pintu, y: y + 1, house: q, k: v, kam: teks, label: o.label }); for (const a of [Math.floor(x + pintu), Math.ceil(x + pintu)]) for (let j = y + 2; j < y + 5 && !pathM[idx(a, j)]; j++) S.ubin(a, j, P, true); } return q; // jalan setapak dari pintu sampai jalan terdekat
  };
  const asap = (q, dx, dy) => KAM_ASAP.push([(q.x + q.fw / 2) * TS + dx, (q.y + 2) * TS - dy]);
  asap(gedung('kam_rumah', 19, 160, 3, 0, 1, ['Rumah Warga', 'Di keset kakinya tertulis: "git pull dulu sebelum masuk".']), 18, 66);
  gedung('kam_rumah', 25, 160, 3, 2, 0, ['Rumah Warga', 'Dari jendela atas terdengar: "Jangan push langsung ke main, Nak! Pakai branch!"'], { pudar: [48, 24, 42] });
  gedung('kam_pustaka', 31, 160, 5, 0, 2, 'pustaka', { label: 'Masuk', pudar: [50, 42, 40] });
  gedung('kam_rumah', 39, 160, 4, 6, 1.5, ['Rumah Bukit', 'Pintunya bundar, bukitnya bernapas pelan. Ada tulisan: "Atap ini open source. Silakan menanam, asal jangan injak bunganya."'], { pudar: [32, 34, 28] });
  gedung('kam_rumah', 46, 160, 3, 1, 1, ['Rumah Warga', 'Ada stiker di pintu: "Works on my machine". Di bawahnya, tulisan tangan: "Kalau begitu kita kirim mesinmu ke pengguna."']);
  gedung('kam_balai', 29, 169, 7, 0, 3, ['Balai Warga', 'Papan pengumuman di balik pintu:\n1. Semua usulan ditulis di issue, bukan digosipkan.\n2. Kritik kodenya, bukan orangnya.\n3. Rapat hari ini batal, semua sudah sepakat lewat komentar.'], { label: 'Baca', bayang: [66, 9, -3], pudar: [52, 56, 44] });
  asap(gedung('kam_bengkel', 46, 172, 6, 0, 1.5, 'bengkel', { label: 'Bengkel', bayang: [56, 8, -3], pudar: [44, 48, 34] }), 40, 98);
  gedung('kam_rumah', 13, 170, 3, 7, 1, ['Rumah Panggung', 'Tidak ada orang. Ada catatan: "Sedang memancing di dermaga. Kalau penting, kirim issue. Kalau tidak penting, kirim ikan."'], { pudar: [52, 28, 38] });
  gedung('kam_rumah', 26, 187, 3, 3, 0, ['Rumah Warga', 'Ada kucing mengintip dari jendela, dengan tatapan reviewer senior: "Changes requested."'], { pudar: [48, 24, 42] });
  asap(gedung('kam_warung', 35, 187, 5, 0, 4, 'warung', { label: 'Masuk', bayang: [47, 8, -3], pudar: [48, 40, 38] }), 27, 96);
  gedung('kam_rumah', 45, 187, 4, 4, 1.5, ['Rumah Joglo', 'Tiangnya diukir nama semua kontributor, urut sejak commit pertama. Yang memperbaiki salah ketik pun ada.'], { pudar: [36, 38, 32] });
  gedung('kam_kincir', 25, 203, 3, 0, 1, ['Kincir Angin', 'Di dalamnya batu giling berputar: krek, krek, krek. Ada label: "Build otomatis. Setiap angin lewat, semua tes dijalankan ulang."'], { anim: 9, bayang: [30, 8, -3], pudar: [64, 26, 56] });
  gedung('kam_lumbung', 35, 203, 4, 0, 1, ['Lumbung Dependency', 'Rak kayunya berlabel nama paket, versi, dan checksum. Di pintu ada tulisan: "Ambil yang perlu saja. Setiap peti tambahan adalah peti yang harus dijaga."'], { bayang: [46, 8, -3], pudar: [42, 38, 34] });
  gedung('kam_rumah', 41, 203, 4, 5, 1.5, ['Rumah Joglo', 'Di teras ada secangkir kopi dan kertas: "Aku maintainer yang sedang libur. Dunia tidak runtuh. Balasannya hari Senin."'], { pudar: [36, 38, 32] });
  // 4) alun-alun
  S.taruh('kam_fork', 31, 180, 3, 2, 0, { luas: 170, bayang: [38, 11, -7], pudar: [100, 62, 44], light: 'green', lh: 78 });
  S.taruh('kam_kanban', 36, 173, 5, 1, 0, { luas: 100, bayang: [42, 5, -2], pudar: [34, 42, 18] }); S.signs.push({ x: 38, y: 173, text: 'PAPAN KANBAN KAMPUNG\nTODO: cat ulang jembatan. DOING: sup Mpok Cache. DONE: 214 kartu, termasuk "beli papan yang lebih besar".' });
  S.kiosk(26, 175, 'Kampung Open Source');
  KAM_TIANG.forEach(([x, y]) => S.taruh('kam_tiang', x, y, 1, 1, 0, { bayang: [7, 3, -2], light: 'yel', lh: 56 }));
  const taruh = (k, x, y, fw = 1, o = {}) => S.taruh('kam_' + k, x, y, fw, 1, 0, { bayang: [fw * 8 + 2, 4, -2], ...o });
  taruh('bangku', 27, 176, 2); taruh('bangku', 25, 179, 2);
  // 5) jalan masuk, gang utara, dan sekitar rumah
  taruh('plang', 53, 173, 4, { luas: 80, pudar: [30, 40, 16] }); S.signs.push({ x: 54.5, y: 173, text: 'KAMPUNG OPEN SOURCE\nPenduduk: siapa saja yang berkontribusi. Ambil yang kamu butuhkan, bagikan perbaikanmu, dan hormati lisensinya.' });
  taruh('jemuran', 22, 161, 3, { anim: 3 }); taruh('jemuran', 17, 170, 3, { anim: 3 }); taruh('rakbuku', 37, 162); taruh('kayu', 50, 161, 2); taruh('filamen', 53, 170, 2); taruh('tong', 44, 173);
  taruh('sumur', 46, 182, 2, { pudar: [26, 18, 18] }); taruh('bangku', 49, 183, 2); taruh('gerobak', 29, 188, 2); taruh('meja', 35, 194, 2); taruh('meja', 39, 194, 2); taruh('rakbuku', 20, 178); taruh('bangku', 19, 185, 2);
  S.taruh('kam_perahu', 11, 185, 2, 1, 0, { anim: 2 }); S.taruh('kam_perahu', 16, 178, 2, 1, 0, { anim: 2 });
  // 6) ladang bersama: bedeng tiap tanaman, orang-orangan sawah, sarang lebah, dan kebun buah
  for (const y of [200, 201, 203, 204]) for (let x = 14; x <= 21; x++) if (x !== 18) { S.ubin(x, y, T.GRASS_V); S.hias('kam_bedeng', x, y, 0, 0, 1); S.hias('kam_tani', x, y, ((x < 18 ? 0 : 1) + (y < 202 ? 0 : 2)) * 2 + (hash2(x, y, 31) < .55 ? 1 : 0), 0, -3); }
  S.kotak(18, 199, 18, 205, D, true); taruh('sawah', 13, 202); taruh('tong', 22, 202); for (let x = 13; x <= 23; x++) if (x !== 18) { S.hias('fence', x, 198); if (x !== 22 && x !== 23) S.hias('fence', x, 205); }
  for (let x = 14; x <= 48; x++) if (x < 29 || x > 34) S.hias('fence', x, 210);
  taruh('lebah', 24, 212); taruh('lebah', 27, 213); taruh('jerami', 40, 205); taruh('jerami', 34, 211, 1); taruh('jerami', 35, 212, 1); taruh('gerobak', 29, 211, 2); taruh('bangku', 31, 214, 2);
  for (const [x, y, v] of [[17, 214, 3], [21, 215, 0], [38, 214, 3], [42, 215, 0], [46, 214, 3]]) S.taruh('tree', x, y, 1, 1, v);
  // 7) warga
  for (const [id, n, x, y] of [['lisensi', 'Mbah Lisensi', 28, 173], ['fork', 'Kak Fork', 29, 181], ['repro', 'Teh Repro', 40, 175], ['docy', 'Bu Docy', 36, 162], ['patch', 'Kang Patch', 49, 174], ['cache', 'Mpok Cache', 38, 189], ['depen', 'Bang Depen', 38, 205], ['semver', 'Pak Semver', 28, 205], ['pull', 'Mang Pull', 8, 180]]) S.npc('kam_' + id, n, x, y);
  // 8) lampu, pagar, dan pot
  for (const [x, y] of [[21, 166], [28, 166], [37, 166], [45, 166], [27, 171], [37, 171], [21, 187], [40, 187], [44, 193], [30, 193], [34, 199], [46, 199], [50, 180], [45, 180], [24, 205], [33, 205], [20, 180], [12, 206], [50, 194]]) if (!occ[idx(x, y)] && !pathM[idx(x, y)] && !solid[idx(x, y)]) S.hias('lamp', x, y);
  for (const o of S.objects) if (o.kaca && o.type === 'kam_rumah' && o.v !== 7) { S.hias('pot', o.x + (o.v === 2 || o.v === 3 ? 1 : 0), o.y + 2, o.v % 3, -4); S.hias('pot', o.x + o.fw - 1, o.y + 2, (o.v + 1) % 3, 4); }
  for (const [x, y] of [[28, 161], [29, 161], [44, 161], [30, 189], [44, 189], [49, 189], [39, 205], [45, 205]]) if (!occ[idx(x, y)] && !pathM[idx(x, y)]) S.hias('fence', x, y);
  for (const [x, y, k, v] of [[45, 174, 'crate', 0], [52, 174, 'crate', 1], [34, 205, 'crate', 0], [9, 183, 'crate', 1], [18, 172, 'crate', 0], [40, 189, 'pot', 1], [35, 189, 'pot', 0], [29, 171, 'pot', 0], [35, 171, 'pot', 2]]) S.hias(k, x, y, v, 0, -2);
  // 9) taman: pohon hanya di tempat yang tajuknya tidak menutupi jalan atau bangunan, lalu semak dan bunga
  S.kunci(4, 155, 50, 217);
  const penting = [...S.doors, ...S.npcs, ...S.signs, ...S.kiosks].filter(q => q.y >= 150), ada = new Set(S.decos.filter(d => d.ty >= 150 && d.tx < 62).map(d => idx(d.tx, d.ty))), pohon = S.objects.filter(o => o.type === 'tree' && o.y > 150).map(o => [o.x, o.y]);
  const dekat = (x, y, r, f) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (f(idx(x + i, y + j))) return true; return false; };
  for (let y = 156; y <= 216; y++) for (let x = 4; x <= 50; x++) {
    const i = idx(x, y); if (occ[i] || solid[i] || pathM[i] || ada.has(i) || hash2(x, y, 73) > .5 || pohon.some(q => Math.abs(q[0] - x) < 3 && Math.abs(q[1] - y) < 3)) continue;
    let ok = true; for (let j = -4; j <= 1 && ok; j++) for (let k = -2; k <= 2; k++) { const n = idx(x + k, y + j); if (pathM[n] || (occ[n] && j > -4) || (ada.has(n) && j > -3 && Math.abs(k) < 2)) { ok = false; break; } }
    if (ok) { S.taruh('tree', x, y, 1, 1, hash2(x, y, 72) * 4 | 0); pohon.push([x, y]); }
  }
  for (let y = 156; y <= 216; y++) for (let x = 3; x <= 50; x++) {
    const i = idx(x, y), h = hash2(x, y, 61), p = hash2(x, y, 63), ox = Math.round((hash2(x, y, 81) - .5) * 8), oy = -Math.round(hash2(x, y, 82) * 6);
    if (air(x, y)) { if (!occ[i] && x < 19 && h < .13 && !dekat(x, y, 1, n => tile[n] !== T.STREAM)) S.hias('lily', x, y, p * 3 | 0, ox, oy); continue; }
    if (occ[i] || solid[i] || ada.has(i) || tile[i] === B || tile[i] === T.BRIDGE) continue;
    if (pathM[i]) { if (tile[i] !== T.PLAZA && h < .05) S.hias('pebble', x, y, 0, ox, oy); continue; }
    if (penting.some(q => Math.abs(q.x - x) <= 1 && y - q.y >= 0 && y - q.y <= 2)) continue;
    if (h < .42 && [1, -1, MW, -MW].some(d => tile[i + d] === T.STREAM)) { S.hias('reed', x, y, p * 2 | 0, ox, 0); continue; }
    const dinding = occ[i - MW] || occ[i - 1] || occ[i + 1];
    if (h < (dinding ? .3 : .11)) S.hias(p < .4 ? 'bush' : 'bushf', x, y, (p * 97 | 0) % 3, ox, oy); else if (h < .4) S.hias(p < .5 ? 'flower' : 'tall', x, y, (p * 89 | 0) % 3, ox, oy);
  }
  // 10) pinggiran di luar kampung: malware Lv 6-14 dan Locked Box
  for (const [t, x, y, lv] of [['slime', 12, 146, 6], ['worm', 20, 147, 7], ['trojan', 29, 145, 9], ['worm', 38, 147, 8], ['bug', 47, 146, 10], ['trojan', 54, 150, 10], ['slime', 7, 151, 7], ['trojan', 59, 199, 12], ['bug', 60, 207, 13], ['worm', 58, 213, 12], ['bug', 61, 190, 14], ['worm', 33, 146, 8]]) S.mon(t, x, y, lv);
  S.box(1001, 24, 145, 'password', 7); S.box(1002, 58, 204, 'port', 10); S.box(1003, 42, 144, 'hash', 12);
}

// ---------------- WARGA & HEWAN YANG BERJALAN ----------------
// Tidak punya tabrakan (sama seperti Mandor Make yang sedang bekerja), jadi tidak bisa mengurung pemain. Rutenya selalu lewat petak kosong.
const KAM_RUTE = {
  commit: [[25, 182], [23, 182], [23, 164], [42, 164], [42, 178], [38, 179], [35, 183], [32, 184], [32, 191], [23, 191], [23, 182]],
  kucing: [[32, 191], [34, 191], [42, 191], [42, 180], [36, 180], [35, 184], [32, 185]],
  ayam: [[33, 207], [37, 206], [42, 207], [47, 208], [40, 208]], ayam2: [[20, 207], [25, 206], [30, 208], [24, 208]],
};
const KAM_JALAN = Object.keys(KAM_RUTE).map((k, i) => { const R = KAM_RUTE[k]; return { k, R, i: 1, x: R[0][0] * TS + 8, y: R[0][1] * TS + 10, dir: 'right', diam: i, t: i * 2, gerak: false, sp: [46, 26, 15, 17][i] }; });
const kamSini = () => W === OW && G.p.x < 78 * TS && G.p.y > 140 * TS;
const kamKe = (q, p) => { const dx = p.x - q.x, dy = p.y - q.y; q.dir = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 'left' : 'right' : dy < 0 ? 'up' : 'down'; };
function kamJalan(dt) {
  for (const q of KAM_JALAN) {
    q.t += dt; q.gerak = false; const orang = q.k === 'commit', pd = Math.hypot(G.p.x - q.x, G.p.y - q.y);
    if (q.diam > 0) { q.diam -= dt; continue; }
    if (orang && pd < 20 && !(q.lepas > q.t)) { kamKe(q, G.p); if ((q.sapa = (q.sapa || 0) + dt) > 6) { q.lepas = q.t + 5; q.sapa = 0; } continue; } // berhenti menyapa, paling lama 6 detik
    const [tx, ty] = q.R[q.i], X = tx * TS + 8, Y = ty * TS + 10, dx = X - q.x, dy = Y - q.y, d = Math.hypot(dx, dy), s = q.sp * (!orang && G.p.moving && pd < 26 ? 2 : 1) * dt; // hewan mempercepat langkah kalau didekati
    if (d <= s) { q.x = X; q.y = Y; q.i = (q.i + 1) % q.R.length; q.diam = orang ? (Math.random() < .3 ? 1.5 : 0) : q.k === 'kucing' ? 3 + Math.random() * 7 : .8 + Math.random() * 3; continue; }
    q.x += dx / d * s; q.y += dy / d * s; q.gerak = true; if (orang) kamKe(q, { x: X, y: Y }); else if (Math.abs(dx) > 1) q.dir = dx < 0 ? 'left' : 'right';
  }
}
const KAM_BICARA = [['commit', 'Bicara'], ['kucing', 'Elus']].map(([k, label]) => { const q = KAM_JALAN.find(q => q.k === k); return { kind: 'npc', ref: { id: 'kam_' + k, name: k }, get x() { return q.x; }, get y() { return q.y; }, label }; });
EXT.on('update', dt => {
  if (W !== OW) return;
  if (!INTER.includes(KAM_BICARA[0])) INTER.push(...KAM_BICARA); // daftar interaksi disusun ulang setiap kali pindah dunia
  if (!kamSini() || G.mode !== 'play') return;
  kamJalan(dt);
  for (const m of W.mons) if (!m.dead && m.y > 150 * TS && m.x < 64 * TS) { // malware tidak bisa masuk ke dalam kampung
    const a = m.x / TS - 31, b = m.y / TS - 183.5, d = kamDalam(m.x / TS, m.y / TS); if (d >= .97) continue;
    const l = Math.hypot(a, b) || 1; tryMove(m, a / l * 70 * dt, 0, hitM); tryMove(m, 0, b / l * 70 * dt, hitM); m.wx = a / l; m.wy = b / l; m.t = 1.5;
  }
});
EXT.on('lapis', (L, b, cx, cy, lights) => { // digambar bersama objek dunia, urut kedalaman
  if (!kamSini()) return;
  const layar = (x, y, m = 40) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + VH + m;
  for (const q of KAM_JALAN) {
    if (!layar(q.x, q.y)) continue;
    const S0 = q.k === 'commit' ? SPR.kamCommit[q.dir] : q.k === 'kucing' ? SPR.kamKucing[q.dir] || SPR.kamKucing.right : SPR.kamAyam[q.dir] || SPR.kamAyam.right;
    const img = q.k === 'commit' ? S0[q.gerak ? FR_WALK + Math.floor(q.t * 8) % 4 : Math.floor(q.t * 1.6) % 2] : q.k === 'kucing' && !q.gerak && q.diam > 2 ? SPR.kamKucingTidur : S0[q.gerak ? Math.floor(q.t * 8) % 4 : q.k === 'kucing' ? 0 : Math.floor(q.t * 3) % 4 === 3 ? 3 : 0];
    const x = Math.round(q.x - cx), y = Math.round(q.y - cy); L.push({ y: q.y, f: () => { shadow(x, y, q.k === 'commit' ? 14 : 10); b.drawImage(img, x - (img.width >> 1), y - img.height + 2); } });
  }
  for (let i = 0; i < 3; i++) { // bebek berenang berputar di danau
    const a = G.t * .22 + i * .5, x = (i < 2 ? 11.5 : 12) * TS + Math.cos(a) * (i < 2 ? 54 : 40), y = (i < 2 ? 178 : 190.5) * TS + Math.sin(a) * 14 + i * 5; if (!layar(x, y)) continue;
    const img = SPR.kamBebek[Math.sin(a) > 0 ? 'left' : 'right'][Math.floor(G.t * 3 + i) & 3]; L.push({ y, f: () => b.drawImage(img, Math.round(x - 11 - cx), Math.round(y - 14 - cy)) });
  }
  for (const q of KAM_LAMPION) { // tali lampion setinggi kepala
    if (!layar(q.x + q.img.width / 2, q.dasar - 40, 130)) continue;
    L.push({ y: q.dasar, f: () => b.drawImage(q.img, q.x - cx, q.y - cy) }); q.lampu.forEach((p, i) => { if (i % 2 === 0) lights.push([p[0], p[1], 'yel']); });
  }
  if (layar(32.5 * TS, 175 * TS, 100)) for (const [dx, dy, k] of [[0, 26, 'green'], [0, 64, 'green'], [-33, 80, 'red'], [34, 92, 'cyan']]) lights.push([32.5 * TS + dx, 182 * TS - dy, k]); // titik commit di Pohon Fork menyala
  for (const [x, y] of KAM_ASAP) if (layar(x, y, 60)) L.push({ y: y + 110, f: () => { // asap cerobong: fungsi waktu, tanpa partikel
    b.fillStyle = '#e8e4ec'; for (let i = 0; i < 5; i++) { const k = (G.t * .22 + i / 5 + x * .01) % 1, r = 2 + Math.round(k * 4); b.globalAlpha = .5 * (1 - k); const X = Math.round(x + k * 13 + Math.sin(k * 7 + i) * 2 - cx), Y = Math.round(y - k * 30 - cy); b.fillRect(X - r, Y - r + 1, r * 2, r * 2 - 2); b.fillRect(X - r + 1, Y - r, r * 2 - 2, r * 2); } b.globalAlpha = 1; } });
});

// ---------------- BENGKEL BERSAMA ----------------
// Hasilnya sengaja tidak bisa dijual di toko mana pun, jadi menukar tidak pernah menghasilkan ALK.
// Bahan bernilai jual 55-80% dari harga beli barang jadinya: untung untuk pengumpul, rugi kalau bahannya dibeli.
const KAM_RESEP = [
  { jadi: 'Patch Kit', n: 1, bahan: { 'Kayu': 4, 'Batu': 2, 'Serat': 3 } },
  { jadi: 'ransum CPU', n: 1, bahan: { 'Cabai Overclock': 1, 'Kentang Chip': 1 } },
  { jadi: 'Kompos', n: 2, bahan: { 'Serat': 8, 'Kentang Chip': 1 } },
  { jadi: 'Pupuk NPK', n: 1, bahan: { 'Bijih Besi': 1, 'Batu': 1, 'Tomat Token': 1 } },
  { jadi: 'exploit.py', n: 1, bahan: { 'wordlist.txt': 2, 'Kristal Hash': 1 } },
  { jadi: 'proxy chain', n: 1, bahan: { 'SSH key': 1, 'Kristal Hash': 1 } },
  { jadi: 'Sprinkler', n: 1, bahan: { 'Bijih Besi': 6, 'Kayu': 4, 'Kristal Hash': 2 } },
];
const kamMaks = r => Math.min(...Object.entries(r.bahan).map(([n, k]) => Math.floor((G.inv[n] || 0) / k)));
const kamIsi = (o, m = 1) => Object.entries(o).map(([n, k]) => `${k * m} ${n}`).join(' + ');
function kamTukar(r, m) { // satu-satunya tempat bahan diambil dan barang diberikan
  if (!(m > 0) || kamMaks(r) < m) return false;
  for (const n in r.bahan) G.inv[n] -= r.bahan[n] * m;
  addItem(r.jadi, r.n * m); updateHUD(); chime(); toast(`${r.jadi}${r.n * m > 1 ? ' x' + r.n * m : ''} selesai dibuat`, '-' + kamIsi(r.bahan, m), 2400);
  return true;
}
function kamBengkelMenu() {
  dialog([{ who: 'Bengkel Bersama', text: 'Bawa bahan, pulang bawa barang. Mau buat apa?', choices: [...KAM_RESEP.map(r => `${kamMaks(r) > 0 ? '✓' : '·'} ${r.jadi}${r.n > 1 ? ' x' + r.n : ''}: ${kamIsi(r.bahan)}`), 'Selesai'], choose: i => { if (KAM_RESEP[i]) kamBuat(KAM_RESEP[i]); } }]);
}
function kamBuat(r) {
  const m = kamMaks(r), punya = Object.keys(r.bahan).map(n => `${n} ${G.inv[n] || 0}/${r.bahan[n]}`).join(' · ');
  if (m < 1) return say('Kang Patch', `Bahannya belum cukup.\n${punya}`, kamBengkelMenu);
  const J = [['Buat 1', 1], ...(m > 1 ? [[`Buat ${m}`, m]] : []), ['Kembali', 0]];
  dialog([{ who: 'Bengkel Bersama', text: `${r.jadi}${r.n > 1 ? ' x' + r.n : ''}\n${punya}`, choices: J.map(q => q[0]), choose: i => { if (J[i][1]) kamTukar(r, J[i][1]); kamBengkelMenu(); } }]);
}

// ---------------- WARUNG CACHE ----------------
const kamHarga = inap => (inap ? 20 : 8) + G.lv;
function kamWarungMenu() {
  const a = kamHarga(false), b = kamHarga(true), beli = (h, fn) => {
    if (h === a && G.hp >= maxHP() && G.cpu >= maxCPU()) return say('Mpok Cache', 'Lah, situ masih segar begitu. Simpan duitnya, balik lagi kalau sudah babak belur.');
    if (!spendCoin('alk', h)) return say('Mpok Cache', `Duitnya kurang, Say. Butuh ${h} ALK. Sana cari malware dulu, yang dompetnya tebal.`);
    G.hp = maxHP(); G.cpu = maxCPU(); updateBars(); chime(); fn();
  };
  dialog([{ who: 'Warung Cache', text: `Uangmu ${fmt(G.alk)} ALK. Mau yang mana?`, choices: [`Sup Cache (${a} ALK): Integrity dan CPU pulih`, `Menginap (${b} ALK): pulih, simpan, bangun di sini`, `Bumbu Dasar x${BUMBU_N} (${BUMBU_HARGA} ALK): bahan masak`, 'Tidak jadi'], choose: i => {
    if (i === 0) beli(a, () => say('Mpok Cache', 'Nih, sup hangat. Resepnya sama dari tadi pagi, makanya cepat keluarnya. Itu gunanya cache.'));
    if (i === 2) { if (!spendCoin('alk', BUMBU_HARGA)) return say('Mpok Cache', `Bumbunya ${BUMBU_HARGA} ALK, Say. Duitnya belum cukup.`); addItem(B_, BUMBU_N); chime(); return say('Mpok Cache', 'Nih, bumbu racikan sendiri. Garamnya beda-beda tiap bungkus, biar resepnya susah ditebak orang.', kamWarungMenu); }
    if (i === 1) beli(b, () => { G.flags.cp = [38, 190]; const ok = save(); flash(); say('Warung Cache', ok ? 'Kamu tidur nyenyak di kamar atas. Integrity dan CPU penuh, progres tersimpan.\nKalau crash, kamu bangun di depan warung ini.' : 'Kamu tidur nyenyak, tapi penyimpanan browser tidak tersedia.'); });
  } }]);
}

// ---------------- PERPUSTAKAAN README ----------------
const KAM_BUKU = [
  ['README', 'README adalah halaman depan proyek: ini apa, untuk siapa, cara memasang, dan contoh memakainya. Kalau orang baru bingung di menit pertama, README-nya yang perlu diperbaiki, bukan orangnya.'],
  ['LICENSE', 'Kode yang bisa dibaca umum belum tentu boleh dipakai. Tanpa lisensi, hak ciptanya tetap penuh milik pembuatnya.\nMIT dan Apache 2.0 longgar: boleh dipakai di produk tertutup asal pemberitahuan lisensinya ikut. GPL meminta turunannya dibagikan dengan GPL juga.'],
  ['CONTRIBUTING', 'Isinya aturan main: cara menyiapkan proyek, menjalankan tes, dan mengirim pull request. Baca ini dulu sebelum menulis kode, supaya usahamu tidak terbuang.'],
  ['CHANGELOG', 'Catatan perubahan tiap versi untuk manusia: apa yang baru, diperbaiki, dan dihapus. Bukan salinan mentah riwayat commit.'],
  ['SECURITY', 'Menjelaskan ke mana celah keamanan dilaporkan secara privat. Celah jangan ditulis di issue publik sebelum ada perbaikannya, karena penyerang juga membaca issue.'],
];
const kamPustakaMenu = () => dialog([{ who: 'Perpustakaan README', text: 'Raknya rapi dan semua bukunya boleh disalin. Baca yang mana?', choices: [...KAM_BUKU.map(q => q[0]), 'Keluar'], choose: i => { if (KAM_BUKU[i]) say(KAM_BUKU[i][0], KAM_BUKU[i][1], kamPustakaMenu); } }]);
EXT.on('pintu', d => {
  if (!d.kam) return false;
  if (Array.isArray(d.kam)) say(...d.kam); else ({ pustaka: kamPustakaMenu, bengkel: kamBengkelBuka, warung: kamWarungMenu })[d.kam]();
  return true;
});
function kamBengkelBuka() {
  if (G.flags.kam_patch) return kamBengkelMenu();
  G.flags.kam_patch = 1;
  dialog([
    { who: 'Kang Patch', text: 'Wilujeng sumping di Bengkel Bersama! Alat di sini milik semua orang. Obengnya juga. Terutama obengnya, jadi tolong dikembalikan.' },
    { who: 'Kang Patch', text: 'Aturannya gampang: bawa bahan mentah, kita rakit jadi barang jadi. Lebih hemat daripada beli di toko, asal bahannya kamu cari sendiri.\nTidak ada ongkos. Bayarannya, ajari orang berikutnya.' },
  ], kamBengkelMenu);
}

// ---------------- DIALOG WARGA ----------------
// [nama, sapaan pertama, lalu obrolan bergiliran]. Tiap obrolan berisi satu atau beberapa kotak dialog.
const KAM_OBROL = {
  lisensi: ['Mbah Lisensi', ['Selamat datang di Kampung Open Source, Le. Aku kepala kampung sekaligus penjaga naskah lisensi. Rambutku habis dipakai membaca syarat dan ketentuan.', 'Di sini semua resep, alat, dan kode dibagikan. Tapi "terbuka" bukan berarti "tanpa aturan". Aturannya ditulis di LICENSE.'], [
    ['Kode tanpa lisensi itu bukan milik umum. Kebalikannya: hak ciptanya tetap di pembuatnya, dan orang lain tidak punya izin memakainya. Makanya pasang LICENSE sejak hari pertama.'],
    ['MIT itu seperti meminjamkan panci: silakan dipakai, dijual lagi, asal catatan nama dan lisensinya ikut. Kalau pancinya bocor, jangan salahkan aku.', 'GPL seperti resep turun-temurun: kalau kamu membagikan masakan turunannya, resepnya wajib ikut dibagikan dengan aturan yang sama. Namanya copyleft.'],
    ['Apache 2.0 mirip MIT, tapi ada tambahan soal paten: kontributor ikut memberi izin atas paten yang tercakup di kodenya. Pengacaraku suka sekali bagian itu.'],
    ['Free software itu "bebas", bukan sekadar "gratis". Boleh dijual kok. Yang dijaga adalah kebebasan untuk memakai, mempelajari, mengubah, dan membagikannya.'],
  ]],
  fork: ['Kak Fork', ['Hai! Lihat pohon di belakangku? Namanya Fork. Batang hijau itu main, dahan pink dan emas itu cabang fitur. Titik-titiknya commit.', 'Dahan emasnya sudah di-merge, makanya menyambung lagi ke batang. Yang pink masih menunggu review. Sejak musim semi tahun lalu.'], [
    ['Mau mengubah proyek orang tanpa akses tulis? FORK dulu, artinya salin ke akunmu. Buat branch, commit, lalu kirim PULL REQUEST ke proyek asalnya. Mereka yang memutuskan mau menggabungkannya.'],
    ['PR yang enak direview itu kecil dan fokus. Satu PR, satu tujuan. Aku pernah menerima PR "perbaiki typo" berisi 4.000 baris. Typo-nya masih ada.'],
    ['Code review bukan ujian. Reviewer mencari bug, celah keamanan, dan hal yang membingungkan. Komentari kodenya, jangan orangnya, dan jelaskan alasannya.'],
    ['Sebelum mengirim PR, ambil dulu perubahan terbaru dari upstream. Konflik lebih gampang dibereskan sekarang daripada nanti. Berlaku juga untuk pacaran.'],
  ]],
  repro: ['Teh Repro', ['Halo! Aku yang menjaga kartu di papan kanban ini. Tiap bug dapat kartu. Kartu paling tua umurnya lebih tua dari adikku.', 'Kalau menemukan bug, lapor ke aku. Tapi jangan cuma bilang "rusak". Aku menangis kalau baca "rusak".'], [
    ['Laporan bug yang baik punya empat hal: langkah untuk mengulanginya, hasil yang kamu harapkan, hasil yang terjadi, dan versi serta lingkungannya. Bonus kalau ada pesan error lengkap.'],
    ['Cari dulu, siapa tahu bug-nya sudah dilaporkan. Tujuh laporan yang sama tidak membuat bug-nya takut.'],
    ['Khusus celah keamanan, jangan ditulis di papan umum. Laporkan diam-diam lewat kontak di SECURITY.md, beri waktu untuk menambal, baru diumumkan bersama. Itu RESPONSIBLE DISCLOSURE.'],
    ['Contoh minimal itu hadiah terindah: potongan kode terkecil yang masih memunculkan bug. Sering kali saat membuatnya, kamu malah menemukan penyebabnya sendiri.'],
  ]],
  docy: ['Bu Docy', ['Ssst... oh, tidak apa-apa, di sini boleh ribut asal bertanya. Aku Docy, pustakawan README.', 'Atapnya memang buku. Arsiteknya kusuruh "read the manual", dia salah tangkap.'], [
    ['Dokumentasi menjawab "bagaimana" dan "kenapa". Kodenya sendiri cuma bisa menjawab "apa". Komentar terbaik menjelaskan alasan, bukan mengulang barisnya.'],
    ['Tulis README seolah pembacanya belum pernah mendengar proyekmu, karena memang belum. Contoh yang bisa langsung disalin lebih berharga daripada tiga paragraf pujian.'],
    ['Dokumentasi yang basi lebih berbahaya daripada yang tidak ada: orang mempercayainya. Ubah kodenya, ubah juga dokumennya, di PR yang sama.'],
    ['Kontribusi pertama tidak harus kode. Memperbaiki petunjuk yang bikin kamu tersesat kemarin itu berharga, karena besok kamu sudah lupa rasanya tersesat.'],
  ]],
  cache: ['Mpok Cache', ['Eh, ada tamu! Masuk, masuk. Ini Warung Cache. Sup-nya cepat keluar, soalnya sudah kusiapkan duluan. Itu namanya cache.', 'Di atas ada kamar juga. Kasurnya empuk, colokannya banyak.'], null],
  depen: ['Bang Depen', ['Hati-hati melangkah. Gudang ini isinya dependency satu kampung. Satu peti ditarik, tiga rumah roboh.', 'Aku yang memeriksa semua barang masuk. Dulu aku percaya semua orang. Dulu.'], [
    ['Kodemu cuma 100 baris, tapi membawa 300 paket orang lain. Kalau satu saja disusupi, kamu ikut kena. Itu serangan SUPPLY CHAIN.'],
    ['Pakai LOCKFILE: ia mencatat versi persis dan checksum tiap paket. Jadi yang terpasang besok sama dengan yang kamu uji hari ini, dan isi yang diganti diam-diam ketahuan.'],
    ['TYPOSQUATTING: penyerang memasang paket bernama mirip, menunggu orang salah ketik. Baca nama paket pelan-pelan. Aku pernah hampir memasang "reqeusts".'],
    ['Dependency yang tidak diperbarui menyimpan celah lama yang sudah diketahui umum. Tapi jangan asal naik versi juga: baca changelog-nya, jalankan tesnya, baru pasang.'],
  ]],
  semver: ['Pak Semver', ['Selamat datang di Kincir Angin versi 1.4.2. Bilahnya empat, seperti biasa. Kalau jadi lima, itu perubahan besar.', 'Kincir ini menjalankan tes tiap kali angin lewat. Berisik, tapi aku tidur nyenyak.'], [
    ['Versi semantik itu tiga angka: MAJOR.MINOR.PATCH. PATCH naik untuk perbaikan bug, MINOR untuk fitur baru yang tidak merusak pemakaian lama, MAJOR kalau ada yang tidak lagi kompatibel.'],
    ['Naikkan MINOR, PATCH kembali ke nol. Naikkan MAJOR, dua-duanya kembali ke nol. Jadi setelah 1.4.2 bisa 1.4.3, 1.5.0, atau 2.0.0. Bukan 1.4.2-final-beneran.'],
    ['Versi 0.x artinya masih tahap awal: apa pun boleh berubah kapan saja. Rumahku versi 0.9 selama sebelas tahun.'],
    ['Versi yang sudah dirilis tidak boleh diam-diam diganti isinya. Salah? Rilis versi baru. Orang lain sudah bergantung pada yang lama.'],
  ]],
  pull: ['Mang Pull', ['Ssst, ikannya lagi antre. Namaku Pull. Tiap pagi aku ke danau ini lalu menarik yang terbaru.', 'Kalau tidak ditarik tiap hari, ketinggalan. Ikannya maksudku. Kodenya juga.'], [
    ['Hari ini dapat dua ikan dan satu merge conflict. Dua-duanya licin.'],
    ['Bedanya fetch dan pull? Fetch cuma mengintip apa yang baru di danau. Pull mengambilnya dan langsung mencampurnya ke ember kita. Kalau ragu, fetch dulu.'],
    ['Kalau ada yang menawarkan ikan gratis lewat pesan dengan tautan aneh, itu bukan aku. Itu phishing. Aku fishing.'],
    ['Bebek-bebek itu punya nama: Rubber, Ducky, dan Debug. Ceritakan masalahmu ke mereka pelan-pelan. Biasanya ketemu jawabannya sebelum mereka berkedip.'],
  ]],
  commit: ['Commit', ['Halo Kak! Aku Commit! Aku keliling kampung sepuluh kali sehari. Kecil-kecil tapi sering, kata Kak Fork itu bagus!'], [
    ['Pesan commit-ku hari ini: "perbaiki lutut yang lecet". Kemarin cuma "asdf". Kak Fork marah.'],
    ['Aku pernah tidak sengaja meng-commit password Ibu. Dihapus pun masih ada di riwayat! Jadi password-nya harus GANTI, bukan cuma dihapus.'],
    ['Kucing itu namanya Titik Koma. Kalau dia hilang, seluruh kampung error dan tidak ada yang tahu kenapa.'],
  ]],
};
function kamObrol(id, lanjut) {
  const [who, awal, giliran] = KAM_OBROL[id], n = G.flags['kam_' + id] || 0, kotak = L => L.map(text => ({ who, text })); G.flags['kam_' + id] = n + 1;
  dialog(kotak(n === 0 ? awal : giliran ? giliran[(n - 1) % giliran.length] : ['Mau makan atau mau tidur?']), lanjut);
}
EXT.on('data misi', () => { // dipanggil misi.js sebelum datanya diolah; NPC_TALK dan MISI sudah ada
  for (const id in KAM_OBROL) NPC_TALK['kam_' + id] = () => kamObrol(id, id === 'cache' ? kamWarungMenu : id === 'pull' ? pcgPull : null);
  NPC_TALK.kam_patch = kamBengkelBuka;
  NPC_TALK.kam_kucing = () => { const q = KAM_JALAN.find(q => q.k === 'kucing'); q.diam = 4; burst(q.x, q.y - 12, ['#ff8fb0', '#ffd8e4'], 8, 22); say('Titik Koma', ['Meong; (Dia menutup kalimatnya dengan benar.)', 'Prrr... Dia menggosokkan kepala ke kakimu. Review disetujui.', 'Titik Koma menatap keyboard-mu dengan niat yang jelas.'][(G.flags.kam_kucing = (G.flags.kam_kucing || 0) + 1) % 3]); };
  Object.assign(MISI_NPC, {
    kam_fork: { nama: 'Kak Fork', fungsi: 'Ngobrol', sapa: 'Hai! Mau berkontribusi hari ini?' }, kam_repro: { nama: 'Teh Repro', fungsi: 'Ngobrol', sapa: 'Bawa kartu baru, atau mau mengambil kartu?' },
    kam_depen: { nama: 'Bang Depen', fungsi: 'Ngobrol', sapa: 'Sebentar, checksum dulu. Oke, kamu asli. Ada apa?' }, kam_semver: { nama: 'Pak Semver', fungsi: 'Ngobrol', sapa: 'Angin sedang bagus. Ada perlu apa?' },
    kam_lisensi: { nama: 'Mbah Lisensi', fungsi: 'Ngobrol', sapa: 'Ada yang mau ditanyakan, Le?' }, kam_docy: { nama: 'Bu Docy', fungsi: 'Ngobrol', sapa: 'Mencari halaman berapa?' },
    kam_cache: { nama: 'Mpok Cache', fungsi: 'Warung', sapa: 'Mau makan atau mau curhat?' }, kam_patch: { nama: 'Kang Patch', fungsi: 'Bengkel Bersama', sapa: 'Mau merakit apa?' },
  });
  Object.assign(MISI, {
    kam1: {
      nama: 'Pull Request Pertama', dari: 'kam_fork', lv: 6, hadiah: { exp: 100, alk: 130, item: { 'Patch Kit': 1 } },
      ringkas: 'Kak Fork mengajakmu berkontribusi ke kampung: baca aturannya, pahami lisensinya, lalu sumbang kayu untuk bangku baru.',
      tujuan: [
        { t: 'bicara', npc: 'kam_docy', txt: 'Tanya Bu Docy soal CONTRIBUTING', teks: ['Mau berkontribusi? Bagus, dan kamu bertanya dulu. Itu sudah lebih baik dari separuh internet.', 'Isi CONTRIBUTING kampung: buat branch sendiri, perubahan kecil saja, jalankan tesnya, lalu jelaskan APA dan KENAPA di pull request. Untuk soal izin, tanya Mbah Lisensi di balai.'] },
        { t: 'bicara', npc: 'kam_lisensi', txt: 'Pelajari lisensinya dari Mbah Lisensi', teks: ['Pola bangku kampung berlisensi GPL, Le. Sebelum kamu mengubahnya, Mbah mau dengar dulu pemahamanmu.'],
          kuis: { tanya: 'Program berlisensi GPL kamu ubah, lalu hasilnya kamu bagikan ke orang lain. Apa kewajibanmu?', pilih: ['Tidak ada, kan gratis', 'Menyediakan kode sumbernya di bawah GPL juga', 'Membayar pembuat aslinya'], benar: 1, salah: 'Kurang tepat. GPL tidak menagih uang, tapi ada syarat saat turunannya dibagikan. Ingat: copyleft.', tepat: 'Tepat! Saat dibagikan, kode sumbernya ikut tersedia dengan lisensi yang sama. Kalau cuma dipakai sendiri, GPL tidak mewajibkan apa-apa.' } },
        { t: 'serah', item: 'Kayu', n: 6, txt: 'Serahkan Kayu' }],
      mulai: ['Kamu kelihatan seperti orang yang memperbaiki barang, bukan cuma mengeluh. Mau coba pull request pertamamu?', 'Bangku alun-alun kurang satu. Baca CONTRIBUTING di Bu Docy, pahami lisensinya di Mbah Lisensi, lalu bawakan 6 Kayu ke sini.'],
      jalan: 'Bu Docy di perpustakaan atap buku, Mbah Lisensi di depan balai. Kayunya bisa ditebang di luar kampung.',
      tamat: ['Kecil, fokus, dan ada penjelasannya. LGTM! Artinya "looks good to me", bukan "lempar golok ke tembok".', 'Merged! Namamu sekarang ada di daftar kontributor. Tepat di bawah kucing.'],
    },
    kam2: {
      nama: 'Judulnya: "Rusak!!!"', dari: 'kam_repro', lv: 9, hadiah: { exp: 140, alk: 200, item: { 'ransum CPU': 2 } },
      ringkas: 'Laporan bug di papan kanban tidak bisa ditindaklanjuti, dan malware di pinggiran membuat warga takut memeriksanya. Bantu Teh Repro.',
      tujuan: [{ t: 'kalah', r: 6, n: 6, txt: 'Kalahkan malware di pinggiran kampung' },
        { t: 'bicara', npc: 'kam_patch', txt: 'Pilih laporan yang benar bersama Kang Patch', teks: ['Ada tiga laporan soal mesin pompa sumur. Aku cuma sempat mengerjakan satu, jadi pilihkan yang bisa langsung kukerjakan.'],
          kuis: { tanya: 'Laporan mana yang paling membantu memperbaiki bug?', pilih: ['"POMPA RUSAK!!! TOLONG CEPAT!!!"', '"Pompa v2.1: nyalakan, tunggu 5 menit, lalu berhenti. Harusnya terus jalan. Muncul: E42"', '"Pompanya aneh dari kemarin, coba dicek semuanya"'], benar: 1, salah: 'Hmm, dari situ aku tidak tahu harus mulai dari mana. Cari yang bisa kuulangi sendiri di meja kerja.', tepat: 'Nah! Ada versi, langkah, hasil yang diharapkan, hasil yang terjadi, dan kode errornya. Lima menit juga beres ini. Sampaikan ke Teh Repro.' } }],
      mulai: ['Lihat kartu ini: judulnya "Rusak!!!", isinya "tolong". Rusak apanya? Kapan? Di versi berapa? Aku sampai bermimpi tanda seru.', 'Warga takut memeriksa sendiri karena malware berkeliaran di pinggiran. Bereskan 6 ekor, lalu bantu Kang Patch memilih laporan yang benar-benar bisa dikerjakan.'],
      jalan: 'Malware-nya ada di utara dan timur, di luar kampung. Kang Patch di bengkel dekat jalan masuk.',
      tamat: ['Pompanya jalan lagi! Bug yang bisa diulang itu bug yang sudah setengah beres.', 'Mulai sekarang formulirnya kuberi kolom wajib. Kolom tanda seru kuhapus.'],
    },
    kam3: {
      nama: 'Paket Mirip Nama', dari: 'kam_depen', lv: 12, hadiah: { exp: 185, alk: 300, item: { 'exploit.py': 1 } },
      ringkas: 'Ada peti dengan nama hampir sama masuk ke dapur Mpok Cache. Telusuri asalnya dan bereskan Trojan yang membawanya.',
      tujuan: [{ t: 'bicara', npc: 'kam_cache', txt: 'Periksa kiriman di Warung Cache', teks: ['Paket? Oh, yang kemarin itu. Namanya "warung-utlis". Murah, kirimannya cepat, terus kompornya mulai minta password.'],
          kuis: { tanya: 'Yang asli bernama "warung-utils". Apa langkah yang paling tepat?', pilih: ['Biarkan, yang penting kompornya nyala', 'Pasang ulang paket yang sama sampai normal', 'Hapus, pasang yang asli dengan versi terkunci, lalu ganti password yang sempat diketik'], benar: 2, salah: 'Waduh, kompornya malah minta nomor PIN. Kayaknya bukan itu deh.', tepat: 'Iya juga ya. Paketnya dibuang, yang asli dikunci versinya, dan password yang sudah kuketik dianggap bocor. Makasih, Say!' } },
        { t: 'kalah', jenis: ['trojan'], r: 6, n: 3, txt: 'Kalahkan Trojan Horse di pinggiran' }],
      mulai: ['Ada yang tidak beres. Di catatan barang masuk ada "warung-utlis". Yang kami pakai selama ini "warung-utils". Lihat bedanya? Hurufnya tertukar.', 'Itu typosquatting. Sekali terpasang, isinya jalan dengan izin yang sama seperti program kita. Periksa Warung Cache, lalu bereskan 3 Trojan yang mengantar peti-peti itu di pinggiran.'],
      jalan: 'Warung Cache di selatan alun-alun. Trojan-nya berkeliaran di luar kampung, sisi utara dan timur.',
      tamat: ['Bersih. Semua peti sudah kucocokkan checksum-nya, satu per satu. Pinggangku juga perlu di-patch.', 'Ini dari peti sitaan. Isinya sudah kubaca baris demi baris, dan kamu juga sebaiknya begitu.'],
    },
    kam4: {
      nama: 'Rilis 2.0.0', dari: 'kam_semver', lv: 17, hadiah: { exp: 250, alk: 450, item: { 'Pupuk NPK': 2 } },
      ringkas: 'Pak Semver menyiapkan kincir versi baru. Sepakati nomor versinya dengan Kak Fork dan bawakan bahan layarnya.',
      tujuan: [{ t: 'bicara', npc: 'kam_fork', txt: 'Sepakati nomor versi dengan Kak Fork', teks: ['Kincirnya mau dirilis? Aku sudah baca daftar perubahannya. Tuas lama dicabut, padahal tiga rumah masih memakainya.'],
          kuis: { tanya: 'Versi sekarang 1.4.2. Fungsi yang masih dipakai orang dihapus. Versi berikutnya?', pilih: ['1.4.3', '1.5.0', '2.0.0'], benar: 2, salah: 'Kalau itu, orang mengira aman untuk langsung naik versi, lalu rumahnya gelap. Perubahan yang tidak kompatibel menaikkan angka yang mana?', tepat: 'Setuju, 2.0.0. Perubahan yang merusak pemakaian lama menaikkan MAJOR, dan sisanya kembali ke nol. Kutulis juga panduan pindahnya.' } },
        { t: 'serah', item: 'Serat', n: 10, txt: 'Serahkan Serat' }, { t: 'serah', item: 'Kristal Hash', n: 3, txt: 'Serahkan Kristal Hash' }],
      mulai: ['Kincir ini mau kurombak. Layar baru, poros kristal, dan tuas lama kucabut. Tapi aku ragu nomor versinya.', 'Tanya pendapat Kak Fork di bawah pohon. Lalu bawakan 10 Serat untuk layar dan 3 Kristal Hash untuk porosnya. Kristalnya ada di Hash Caverns.'],
      jalan: '10 Serat, 3 Kristal Hash, dan satu nomor versi yang jujur.',
      tamat: ['Kincir Angin 2.0.0 resmi rilis! Changelog-nya tiga halaman, pestanya tiga menit.', 'Ini pupuk sisa gilingan. Kompatibel dengan semua tanaman versi 1.x ke atas.'],
    },
  });
});

// ---------------- LAGU TEMA ----------------
EXT.on('start', () => { // musik.js dimuat belakangan
  if (typeof MUS_LAGU === 'undefined' || MUS_LAGU.kampung) return;
  MUS_DRUM.kampung = { k: 'x.....x.x.......', s: '....x..x....x...', h: 'x.xxx.xxx.xxx.xx' };
  const L = MUS_LAGU.kampung = { bpm: 104, kunci: 65, skala: 'mayor', duti: .25, bas: 'R.5.O.5.', arp: '0.213.210.213.21', drum: 'kampung', gema: .2, pad: .8, ayun: .18, urut: 'ABACAB', bagian: {
    A: { akor: '1 5 6 4 1 5 4 1', nada: '5 - 3 5 6 - 5 -|7 - 5 - 2 - - .|8 - 6 8 10 - 8 -|6 - - 5 4 - - .|5 - 3 5 8 - 9 10|9 - 7 - 5 - - .|6 5 4 - 6 - 8 -|5 - 3 - 1 - - .' },
    B: { akor: '4 1 5 6 4 1 2 5', nada: '6 - 8 - 11 - 10 8|10 - 8 - 5 - - -|9 - 7 9 12 - 11 9|10 - 8 - 6 - - .|6 - 8 - 11 - 10 8|10 - 12 - 10 - 8 -|9 - 8 6 4 - 6 8|9 - - 8 7 - - .' },
    C: { akor: '6 3 4 1 6 3 4 5', nada: '8 - - 6 8 - 10 -|7 - - 5 3 - - -|6 - - 4 6 - 8 -|5 - - - 3 - - .|8 - - 6 8 - 10 -|12 - - 10 7 - - -|11 - 10 - 8 - 6 -|9 - - - 7 - - .', drum: 'sepi' } } };
  for (const B of Object.values(L.bagian)) { B.bar = B.nada.split('|').map(b => b.trim().split(/\s+/)); B.ak = B.akor.split(' '); }
});
