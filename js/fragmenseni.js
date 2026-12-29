// ============================================================
//  CYBERWORLD - fragmenseni.js
//  Tampilan armor yang ditempeli fragmen boss: palet, helm, bahu, dada, dan celana untuk tujuh boss.
//  Dimuat setelah sprites.js. human() dan helm() di sprites.js memanggil fungsi gambar yang ada di palet.
//  helm(A, side, up, y, rp, F) · pundak(A, x, y, arah, rp) · badan(A, side, up, y) · kaki(A, side, up, y, F)
// ============================================================
const FR_HITAM = ['#07060e', '#0c0a18', '#14121f', '#1c1a2c', '#2a2840'];
const FR_ES = ['#123a52', '#2a7f9c', '#5cc4dc', '#a8f0f8', '#ffffff'];
const FR_BULU = ['#6a6a8a', '#a8a8c4', '#d8d8e8', '#f4f4f8', '#ffffff'];

const FRAG_PAL = {
  spambaron: { d: '#1c6a48', m: '#38b764', l: '#7ee07a', h: '#d4ffc0', v: C.y, a: C.y, a2: C.r, cape: ramp5('#5a3a7a'),
    helm(A, side, up, y, rp) { // wajah slime, topi tinggi, kacamata sebelah
      A.ell(12, 11.6 + y, 7.4, 5.8, rp); A.p(4, 15 + y, 2, 3, this.m); A.p(18, 14 + y, 2, 3, this.d); A.p(4, 17 + y, 1, 1, this.l);
      const top = ramp5('#4a3a78'); A.box(7, 0 + y, 10, 7, top); A.on(7, 5 + y, 10, 2, C.r); A.ell(12, 7.4 + y, 9, 1.6, top);
      if (up) { A.p(9, 11 + y, 2, 1, this.h); return; }
      if (!side) { A.p(11, 5 + y, 2, 2, C.y); A.p(7, 10 + y, 3, 3, C.w); A.p(8, 11 + y, 2, 2, '#1a1026'); }
      const x = side ? 15 : 13; A.p(x, 9 + y, 5, 5, '#b07820'); A.p(x + 1, 10 + y, 3, 3, C.w); A.p(x + 2, 11 + y, 2, 2, '#1a1026'); A.p(x, 9 + y, 5, 1, C.y); A.p(x + 4, 14 + y, 1, 3, C.y);
      A.p(side ? 14 : 8, 15 + y, side ? 5 : 8, 1, '#5a3020'); A.p(side ? 13 : 7, 14 + y, 2, 1, '#5a3020'); if (!side) A.p(15, 14 + y, 2, 1, '#5a3020');
    },
    pundak(A, x, y, k, rp) { A.ell(x, y, 3, 2.4, rp, { lum: .12 }); A.p(x + k * 2, y + 2, 1, 2, this.m); A.p(x - 1, y - 1, 1, 1, this.h); },
    dada(R, x, y) { R(x - 1, y, 6, 4, '#eef4f8'); R(x - 1, y, 1, 1, '#7a8cac'); R(x + 4, y, 1, 1, '#7a8cac'); R(x, y + 1, 1, 1, '#7a8cac'); R(x + 3, y + 1, 1, 1, '#7a8cac'); R(x + 1, y + 1, 2, 2, C.r); },
    kaki(A, side, up, y) { for (const [x, h] of side ? [[10, 2], [13, 3]] : [[7, 2], [9, 3], [14, 3], [16, 2]]) { A.on(x, 23 + y, 1, h, this.l); A.on(x, 23 + y, 1, 1, this.h); } },
    ikon(R) { R(5, 0, 6, 3, '#4a3a78'); R(5, 3, 6, 1, C.r); R(3, 4, 10, 1, '#4a3a78'); R(9, 6, 4, 4, C.y); R(10, 7, 2, 2, C.w); R(11, 8, 1, 1, C.k); } },

  rajatiruan: { d: '#5a1a40', m: '#7e2c58', l: '#a8426c', h: '#e8a0b8', v: C.r, a: C.y, a2: C.c, cape: FR_ES,
    helm(A, side, up, y, rp) { // topeng dua muka: putih dan es, dengan mahkota
      if (up) { A.ell(12, 10.4 + y, 6.8, 6.6, rp); A.ell(12, 10.4 + y, 6.8, 6.6, FR_ES, { clip: x => x > 12 }); }
      else { A.ell(12, 10.8 + y, 6.8, 6.4, FR_BULU); if (side) A.ell(12, 10.8 + y, 6.8, 6.4, FR_ES, { clip: x => x < 11 }); else A.ell(12, 10.8 + y, 6.8, 6.4, FR_ES, { clip: x => x > 12 }); }
      A.poly([[5, 7.4 + y], [4.4, 1.6 + y], [8, 4 + y], [12, .4 + y], [16, 4 + y], [19.6, 1.6 + y], [19, 7.4 + y]], RP.gold); A.on(5, 6 + y, 14, 1, '#8a4a18'); for (const x of [8, 12, 16]) A.p(x - 1, 5 + y, 1, 1, x === 12 ? C.c : C.r);
      if (up) return; const e = (x, c) => { A.p(x, 10 + y, 3, 2, FR_HITAM[1]); A.p(x + 1, 10 + y, 1, 1, c); };
      if (side) e(15, C.r); else { e(7, C.r); e(14, C.b); A.p(12, 8 + y, 1, 9, '#4a4a66'); } A.p(side ? 15 : 9, 14 + y, side ? 3 : 2, 1, '#4a4a66'); if (!side) A.p(13, 14 + y, 3, 1, '#1f5a7a');
    },
    pundak(A, x, y, k, rp) { A.ell(x, y + .4, 2.9, 2.3, k > 0 ? FR_ES : rp, { lum: .1 }); A.box(x - 2.6, y - 2.4, 5.2, 1.8, FR_BULU); },
    badan(A, side, up, y) { if (side) { A.on(8, 17 + y, 3, 7, FR_ES[2]); A.on(8, 17 + y, 1, 7, FR_ES[1]); } else { A.on(12, 17 + y, 6, 4, FR_ES[2]); A.on(12, 22 + y, 6, 2, FR_ES[1]); A.on(16, 17 + y, 1, 4, FR_ES[3]); } },
    dada(R, x, y) { R(x + 1, y, 2, 1, C.w); R(x, y + 1, 4, 2, FR_ES[2]); R(x, y + 1, 2, 2, C.w); R(x + 1, y + 3, 2, 1, C.y); R(x + 3, y + 1, 1, 1, C.w); },
    kaki(A, side, up, y) { if (!side) { A.on(13, 22 + y, 5, 8, FR_ES[2]); A.on(13, 22 + y, 1, 8, FR_ES[1]); A.on(15, 23 + y, 1, 2, FR_ES[4]); A.on(13, 27, 5, 1, FR_ES[1]); } else A.on(8, 23 + y, 4, 7, FR_ES[2]); },
    ikon(R) { R(8, 3, 5, 9, FR_ES[2]); R(3, 3, 5, 9, C.w); R(4, 7, 3, 2, C.k); R(9, 7, 3, 2, C.k); R(5, 7, 1, 1, C.r); R(10, 7, 1, 1, C.b); R(3, 1, 10, 3, C.y); R(5, 1, 1, 1, C.k); R(10, 1, 1, 1, C.k); R(7, 2, 2, 1, C.c); } },

  keylogger: { d: '#1c2030', m: '#3c4460', l: '#6a7894', h: '#c4d0e0', v: C.r, a: C.lg, a2: C.o, cape: ['#0a0c16', '#161a28', '#242a3e', '#3a4460', '#8a98b4'],
    helm(A, side, up, y, rp) { // kepala laba-laba: banyak mata, taring jingga
      A.ell(12, 9.4 + y, 7.2, 7, rp); A.on(5, 6 + y, 14, 1, this.d);
      for (const [x, yy] of side ? [[7, 4], [10, 4], [7, 8], [10, 8]] : [[8, 4], [11, 3], [14, 4]]) { A.p(x, yy + y, 2, 1, '#e8eef4'); A.p(x, yy + 1 + y, 2, 1, '#8a98b4'); }
      if (up) { for (const x of [7, 10, 13, 16]) for (const yy of [8, 11]) { A.p(x, yy + y, 2, 1, x === 10 && yy === 8 ? C.lg : '#e8eef4'); A.p(x, yy + 1 + y, 2, 1, '#8a98b4'); } return; }
      const x = side ? 13 : 6, w = side ? 7 : 12; A.p(x, 8 + y, w, 6, FR_HITAM[1]);
      if (side) { A.p(14, 9 + y, 2, 2, C.r); A.p(17, 9 + y, 2, 2, C.r); A.p(16, 12 + y, 1, 1, C.o); A.p(14, 9 + y, 1, 1, '#ffb090'); } else { for (const q of [7, 15]) A.p(q, 9 + y, 2, 2, C.r); for (const q of [10, 13]) A.p(q, 9 + y, 1, 2, C.o); for (const q of [9, 14]) A.p(q, 12 + y, 1, 1, C.r); A.p(7, 9 + y, 1, 1, '#ffb090'); A.p(15, 9 + y, 1, 1, '#ffb090'); }
      const t = ramp5(C.o); if (side) A.limb([[16, 14 + y], [19.6, 15 + y], [18, 18 + y]], 1.2, .6, t); else { A.limb([[9.4, 14 + y], [8, 16 + y], [10.4, 18.4 + y]], 1.2, .6, t); A.limb([[14.6, 14 + y], [16, 16 + y], [13.6, 18.4 + y]], 1.2, .6, t); }
    },
    pundak(A, x, y, k, rp) { A.limb([[x, y], [x + k * 3.4, y - 5], [x + k * 5, y - 1]], .9, .5, RP.steel); A.limb([[x, y + 1], [x + k * 4.4, y - 1], [x + k * 5, y + 4]], .8, .5, RP.steel); A.ell(x, y, 2.4, 2, rp, { lum: .1 }); },
    dada(R, x, y) { for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) { R(x - 1 + i * 2, y + j * 2, 1, 1, i === 1 && j === 0 ? C.lg : '#e8eef4'); R(x - 1 + i * 2, y + 1 + j * 2, 1, 1, '#6a7894'); } },
    kaki(A, side, up, y) { for (const x of side ? [11, 13] : [8, 15]) { A.on(x, 23 + y, 2, 1, '#e8eef4'); A.on(x, 25 + y, 2, 1, x === 8 ? C.lg : '#e8eef4'); } },
    ikon(R) { R(4, 6, 8, 5, C.k); R(4, 7, 2, 2, C.r); R(10, 7, 2, 2, C.r); R(7, 7, 2, 1, C.o); R(5, 12, 2, 2, C.o); R(9, 12, 2, 2, C.o); R(6, 14, 1, 1, C.o); R(9, 14, 1, 1, C.o); for (const x of [4, 7, 10]) R(x, 3, 2, 1, '#e8eef4'); } },

  buaya: { d: '#1f4a2c', m: '#3a7a3c', l: '#5aa04a', h: '#b4e08a', v: C.y, a: '#e8dca0', a2: C.r, cape: ramp5('#2a5a34'),
    helm(A, side, up, y, rp) { // kepala buaya terbuka: moncong di atas, wajah di antara gigi
      const mata = (x, yy) => { A.ell(x, yy + y, 2.2, 2, rp, { lum: .1 }); if (!up) { A.p(x - 1, yy - 1 + y, 2, 2, C.y); A.p(x, yy - 1 + y, 1, 2, C.k); } };
      if (up) { A.ell(12, 9.6 + y, 7.2, 7, rp); for (const yy of [3, 7, 11]) A.poly([[10, yy + 3 + y], [12, yy - 1 + y], [14, yy + 3 + y]], ramp5(this.l)); return; }
      if (side) {
        A.ell(11, 10 + y, 6.8, 6.8, rp); A.p(12, 10 + y, 7, 5, FR_HITAM[1]); A.p(14, 11 + y, 2, 2, C.y); A.p(17, 11 + y, 1, 2, C.y);
        A.poly([[9, 5 + y], [22, 6 + y], [23, 9.4 + y], [9, 10 + y]], rp, { lum: .08 }); A.p(21, 6 + y, 1, 1, this.d); for (const x of [13, 16, 19, 22]) A.p(x, 10 + y, 1, 2, C.w);
        A.poly([[9, 15 + y], [20, 14.6 + y], [19, 17 + y], [9, 17.6 + y]], rp); for (const x of [13, 16, 18]) A.p(x, 14 + y, 1, 1, C.w); mata(11, 4); for (const [x, yy] of [[4, 6], [3, 10]]) A.poly([[x + 2, yy - 1 + y], [x - 1.6, yy + y], [x + 2, yy + 3 + y]], ramp5(this.l)); return;
      }
      A.ell(12, 10 + y, 7.4, 7.4, rp); A.p(6, 10 + y, 12, 5, FR_HITAM[1]); A.p(8, 11 + y, 2, 2, C.y); A.p(14, 11 + y, 2, 2, C.y); A.p(8, 11 + y, 1, 1, C.w); A.p(14, 11 + y, 1, 1, C.w);
      A.poly([[7, 4 + y], [17, 4 + y], [18.6, 9.6 + y], [5.4, 9.6 + y]], rp, { lum: .1 }); A.p(9, 7 + y, 1, 1, this.d); A.p(14, 7 + y, 1, 1, this.d); for (const x of [6, 9, 12, 15, 17]) A.p(x, 10 + y, 1, 2, C.w); for (const x of [7, 10, 13, 16]) A.p(x, 14 + y, 1, 1, C.w); mata(6.6, 3.6); mata(17.4, 3.6);
    },
    pundak(A, x, y, k, rp) { A.ell(x, y, 2.8, 2.2, rp, { lum: .08 }); for (const q of [-1.6, 1]) A.poly([[x + q - 1, y - 1], [x + q + k * .8, y - 4.4], [x + q + 1.4, y - 1]], ramp5('#e8dca0')); },
    badan(A, side, up, y) { if (up) return; if (side) A.on(12, 17 + y, 4, 7, '#d8cc90'); else { A.on(8, 17 + y, 8, 7, '#d8cc90'); for (const q of [19, 22]) A.on(8, q + y, 8, 1, '#b0a468'); } },
    dada(R, x, y) { R(x - 1, y, 6, 1, C.b); R(x - 1, y + 1, 6, 3, '#eef4f8'); R(x + 1, y + 1, 1, 3, '#7a8cac'); R(x + 3, y + 1, 1, 3, '#7a8cac'); R(x - 1, y + 2, 1, 1, C.r); R(x + 4, y + 3, 1, 1, C.r); },
    kaki(A, side, up, y) { if (side) { for (const x of [12, 14, 16]) A.on(x, 28, 1, 1, C.w); A.on(11, 23 + y, 2, 1, this.l); } else for (const x of [7, 9, 14, 16]) { A.on(x, 28, 1, 1, C.w); A.on(x, 23 + y, 1, 1, this.l); } },
    ikon(R) { R(2, 1, 4, 4, this.l); R(10, 1, 4, 4, this.l); R(3, 2, 2, 2, C.y); R(11, 2, 2, 2, C.y); R(4, 2, 1, 2, C.k); R(12, 2, 1, 2, C.k); R(4, 8, 8, 3, C.k); for (const x of [4, 7, 10]) { R(x, 8, 1, 2, C.w); R(x + 1, 11, 1, 1, C.w); } } },

  sitengah: { d: '#1a2c4a', m: '#2f4f7a', l: '#4f7eae', h: '#a8d4f0', v: C.c, a: C.c, a2: C.g, cape: ramp5('#223a5e'),
    helm(A, side, up, y, rp) { // tudung kurir: satu mata hijau, satu merah, dan antena penyadap
      const s = RP.steel; if (side) A.limb([[9, 4 + y], [6, .8 + y], [3, 3 + y]], .8, .5, s); else { A.limb([[7, 5 + y], [4.6, 1 + y], [2, 4 + y]], .8, .5, s); A.limb([[17, 5 + y], [19.4, 1 + y], [22, 4 + y]], .8, .5, s); }
      if (side) A.p(2, 3 + y, 2, 2, C.lg); else { A.p(1, 4 + y, 2, 2, C.lg); A.p(21, 4 + y, 2, 2, C.r); }
      A.ell(12, 9.8 + y, 7.3, 7.4, rp); A.poly([[9.4, 3.6 + y], [12, .2 + y], [14.6, 3.6 + y]], rp, { sep: false });
      if (up) { A.p(11, 3 + y, 2, 13, C.c); A.p(11, 3 + y, 1, 13, '#2a8ac8'); return; }
      const x = side ? 15.4 : 12; A.ell(x, 11 + y, side ? 4 : 5.4, 5, FR_HITAM); if (side) { A.p(15, 10 + y, 3, 2, C.lg); A.p(15, 14 + y, 3, 1, C.c); } else { A.p(8, 10 + y, 3, 2, C.lg); A.p(13, 10 + y, 3, 2, C.r); A.p(8, 10 + y, 1, 1, C.w); A.p(13, 10 + y, 1, 1, '#ffb090'); A.p(9, 14 + y, 6, 1, C.c); }
    },
    pundak(A, x, y, k) { const c = k > 0 ? C.r : C.g, q = Math.round(x) - 3; A.p(q, y - 3, 6, 7, '#b07820'); A.p(q, y - 3, 6, 1, C.y); A.p(q + 1, y - 2, 4, 5, mix(c, '#101020', .45)); A.p(q + 2, y - 1, 2, 1, k > 0 ? '#ea6a5e' : C.lg); A.p(q + 2, y + 1, 2, 1, k > 0 ? '#ea6a5e' : C.lg); },
    badan(A, side, up, y) { if (up) return; const x = side ? 14 : 11; A.on(x, 17 + y, side ? 1 : 2, 7, C.c); A.on(x, 17 + y, 1, 7, '#ffffff'); if (!side) A.on(7, 23 + y, 10, 1, C.c); },
    dada(R, x, y) { R(x + 1, y, 2, 4, C.c); R(x, y + 1, 1, 2, C.c); R(x + 3, y + 1, 1, 2, C.c); R(x + 1, y + 1, 1, 2, C.w); },
    kaki(A, side, up, y) { if (side) A.on(12, 23 + y, 1, 4, C.c); else { A.on(9, 23 + y, 1, 4, C.lg); A.on(15, 23 + y, 1, 4, C.r); } },
    ikon(R) { R(4, 5, 8, 7, C.k); R(5, 7, 2, 2, C.lg); R(9, 7, 2, 2, C.r); R(6, 10, 4, 1, C.c); R(7, 0, 2, 2, this.l); R(1, 2, 2, 2, C.lg); R(13, 2, 2, 2, C.r); } },

  jenderal: { d: '#36421c', m: '#5a6e2c', l: '#86984a', h: '#ccd88a', v: C.o, a: C.y, a2: C.r, cape: ramp5('#7a2234'),
    helm(A, side, up, y, rp) { // topi jenderal, topeng besi bermata jingga, dua antena
      const s = RP.steel; A.ell(12, 11.4 + y, 6.4, 5.8, ['#1a2030', '#2c3650', '#465470', '#6a7c98', '#a8b8cc']);
      if (side) A.limb([[8, 4 + y], [5, .8 + y]], .7, .5, s); else { A.limb([[6, 4 + y], [3.4, 1 + y]], .7, .5, s); A.limb([[18, 4 + y], [20.6, 1 + y]], .7, .5, s); A.p(20, 0 + y, 2, 2, C.y); } A.p(side ? 4 : 2, 0 + y, 2, 2, C.y);
      A.poly([[3.6, 4 + y], [8, 1.6 + y], [16, 1.6 + y], [20.4, 4 + y], [18, 7.4 + y], [6, 7.4 + y]], rp); A.on(5, 6 + y, 14, 2, this.d);
      if (up) return; A.poly(side ? [[11, 7 + y], [21.6, 7.6 + y], [20.6, 9.4 + y], [12, 9 + y]] : [[5, 7.4 + y], [19, 7.4 + y], [17, 9.6 + y], [7, 9.6 + y]], FR_HITAM, { lum: .2 });
      const b = side ? 15 : 10; A.p(b, 3 + y, 4, 4, C.y); A.p(b + 1, 4 + y, 2, 2, C.r);
      if (side) { A.p(14, 11 + y, 4, 2, C.o); A.p(16, 11 + y, 1, 2, C.y); } else { A.p(7, 11 + y, 4, 2, C.o); A.p(13, 11 + y, 4, 2, C.o); A.p(8, 11 + y, 1, 1, C.y); A.p(14, 11 + y, 1, 1, C.y); } for (const x of side ? [14, 16] : [9, 11, 13]) A.p(x, 14 + y, 1, 2, FR_HITAM[1]);
    },
    pundak(A, x, y, k, rp) { A.box(x - 2.8, y - 2, 5.6, 3, RP.gold); A.on(x - 2, y - 1, 4, 1, C.r); for (const q of [-2, 0, 2]) A.p(x + q, y + 1, 1, 2, C.y); },
    badan(A, side, up, y) { if (up) return; if (side) A.on(12, 17 + y, 4, 3, '#7a2234'); else A.on(7, 17 + y, 10, 3, '#7a2234'); },
    dada(R, x, y) { R(x - 2, y, 2, 1, C.c); R(x - 2, y + 1, 1, 1, C.y); R(x + 1, y, 2, 1, C.r); R(x + 1, y + 1, 2, 2, C.y); R(x + 4, y, 2, 1, C.lg); R(x + 4, y + 1, 1, 1, C.y); },
    kaki(A, side, up, y) { if (side) A.on(11, 23 + y, 1, 4, C.y); else { A.on(7, 22 + y, 1, 5, C.y); A.on(16, 22 + y, 1, 5, C.y); } },
    ikon(R) { R(2, 1, 12, 4, this.m); R(3, 1, 10, 1, this.l); R(3, 5, 10, 2, C.k); R(6, 2, 4, 3, C.y); R(7, 3, 2, 1, C.r); R(4, 8, 3, 2, C.o); R(9, 8, 3, 2, C.o); R(4, 7, 8, 1, '#2c3650'); } },

  bob: { d: '#2c1258', m: '#5a2ea0', l: '#8a5cd0', h: '#d8c0ff', v: C.w, a: C.y, a2: C.lvio, cape: ramp5('#5a1a48'),
    helm(A, side, up, y, rp) { // tudung raja: wajah gelap, mata menyala, mahkota tinggi
      A.ell(12, 10.4 + y, 7.4, 7, rp); A.poly([[4.4, 9 + y], [7, 9 + y], [7, 18 + y], [3.4, 17 + y]], rp); if (!side) A.poly([[17, 9 + y], [19.6, 9 + y], [20.6, 17 + y], [17, 18 + y]], rp);
      A.poly([[5, 7.6 + y], [4, 2 + y], [7.4, 4.4 + y], [9, .6 + y], [12, 3.8 + y], [15, .6 + y], [16.6, 4.4 + y], [20, 2 + y], [19, 7.6 + y]], RP.gold); A.on(5, 6 + y, 14, 1, '#8a4a18'); A.p(11, 4 + y, 2, 2, C.lvio); A.p(11, 4 + y, 1, 1, C.w);
      if (up) { A.ln(12, 9 + y, 12, 16 + y, this.d); return; }
      const x = side ? 15 : 12; A.ell(x, 12.2 + y, side ? 4 : 5, 4.4, FR_HITAM); if (side) { A.p(15, 11 + y, 3, 1, C.w); A.p(16, 12 + y, 2, 1, C.lvio); } else { A.p(8, 11 + y, 3, 1, C.w); A.p(13, 11 + y, 3, 1, C.w); A.p(9, 12 + y, 2, 1, C.lvio); A.p(13, 12 + y, 2, 1, C.lvio); }
    },
    pundak(A, x, y, k, rp) { A.poly([[x - 2.4, y + 1], [x + 2.4, y + 1], [x + k * 4.4, y - 5.4]], rp, { lum: .1 }); A.ell(x, y + .4, 2.9, 2, RP.gold); A.p(x, y, 1, 1, C.lvio); },
    badan(A, side, up, y) { if (up) return; if (side) A.on(13, 17 + y, 2, 7, C.y); else { A.on(11, 22 + y, 2, 2, C.y); A.on(6, 23 + y, 12, 1, C.y); A.on(7, 16 + y, 10, 1, '#e8e0f4'); } },
    dada(R, x, y) { R(x - 1, y + 1, 1, 1, C.y); R(x, y, 1, 1, C.y); R(x, y + 2, 1, 1, C.y); R(x + 1, y + 2, 1, 1, C.w); R(x + 2, y, 1, 2, C.w); R(x + 3, y, 1, 1, C.y); R(x + 3, y + 2, 1, 1, C.y); R(x + 4, y + 1, 1, 1, C.y); },
    kaki(A, side, up, y) { if (side) { A.on(8, 27, 9, 1, C.y); A.on(12, 23 + y, 1, 3, this.h); } else { A.on(7, 26, 4, 1, C.y); A.on(13, 26, 4, 1, C.y); A.on(9, 23 + y, 1, 2, this.h); A.on(15, 23 + y, 1, 2, this.h); } },
    ikon(R) { R(3, 1, 10, 4, C.y); R(5, 1, 1, 2, C.k); R(10, 1, 1, 2, C.k); R(7, 3, 2, 1, C.lvio); R(4, 6, 8, 6, C.k); R(5, 8, 2, 1, C.w); R(9, 8, 2, 1, C.w); } },
};
for (const k in FRAG_PAL) { const P = FRAG_PAL[k], id = 'f_' + k; P.id = id; ARMOR_PAL[id] = P; ARMOR_EMB_BIG[id] = (R, x, y) => P.dada(R, x, y); }
// ikon inventory untuk armor yang ditempeli fragmen: kunci arm_f_<boss>_<slot>
function fragIkon(k, slot) {
  const P = FRAG_PAL[k], id = `arm_f_${k}_${slot}`; if (SPR.item[id]) return id;
  const c = slot === 'helm' ? helmIcon(P) : slot === 'badan' ? bodyIcon(P, P.id) : legsIcon(P);
  if (slot === 'helm') { const g = c.getContext('2d'); P.ikon((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); }); }
  SPR.item[id] = c; return id;
}
