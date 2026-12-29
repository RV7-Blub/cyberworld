'use strict';
// ============================================================
//  CYBERWORLD - cerita.js
//  Cerita boss wilayah: data boss, sprite, sarang di peta, 6 warga korban, Pecahan Commit,
//  misi utama w1-w6, misi sampingan, dan Easter egg.
//  Dimuat sebelum game.js: isi fungsinya baru memakai G, W, NPC_TALK, dst. saat dipanggil.
//  Pertarungan boss-nya ada di js/boswilayah.js.
// ============================================================

// ---------------- DATA BOSS WILAYAH ----------------
Object.assign(MON, {
  spambaron: { name: 'Baron Spam', spd: 24, sz: 32, mini: true, wil: true, weak: 'ping', hpm: 8.5, dm: 1, atks: ['slam', 'spread', 'hujanspam', 'hujanspam'], minion: 'slime' },
  rajatiruan: { name: 'Raja Tiruan', spd: 34, sz: 32, mini: true, wil: true, weak: 'Pedang Byte', hpm: 9, dm: 1.05, atks: ['kembar', 'spread', 'dash', 'ring'], minion: 'trojan' },
  keylogger: { name: 'Laba-laba Keylogger', spd: 32, sz: 32, mini: true, wil: true, weak: 'Bom Logika', hpm: 9.5, dm: 1.1, atks: ['jaring', 'rekam', 'rekam', 'dash', 'jaring'], minion: 'bug' },
  buaya: { name: 'Buaya DROP TABLE', spd: 28, sz: 32, mini: true, wil: true, weak: 'Panah Paket', hpm: 10, dm: 1.2, atks: ['selam', 'selam', 'droptable', 'dash'], minion: 'frog' },
  sitengah: { name: 'Si Tengah', spd: 30, sz: 32, mini: true, wil: true, weak: 'Pedang Byte', hpm: 10, dm: 1.2, atks: ['cermin', 'spread', 'cables', 'blink', 'ring'], minion: 'shade' },
  jenderal: { name: 'Jenderal Botnet', spd: 24, sz: 32, mini: true, wil: true, weak: 'Bom Logika', hpm: 10, dm: 1.25, atks: ['gelombang', 'ddos', 'spread', 'ddos', 'dash'], minion: 'bug' },
  kembaran: { name: 'Raja Tiruan', spd: 34, sz: 16, kembar: true, weak: null, hpm: 9, dm: .5 }, // tiruan milik Raja Tiruan: pecah sekali pukul
});
const WIL_W = 20, WIL_H = 12; // ukuran sarang dalam petak
// sarang = pilihan pojok kiri atas; yang kedua dipakai kalau rumah pemain sudah berdiri di yang pertama
const WIL = {
  spambaron: { misi: 'w1', lv: 8, sarang: [[64, 60], [63, 76]], hash: '3f9a1c0', pesan: 'tambah surat selamat datang', isi: 'send_mail(semua_warga, jumlah=999999)' },
  rajatiruan: { misi: 'w2', lv: 13, sarang: [[8, 148]], hash: '7b20e4d', pesan: 'rapikan nama paket', isi: 'rename("asli", "palsu")' },
  keylogger: { misi: 'w3', lv: 16, sarang: [[41, 27]], hash: 'a81f33e', pesan: 'catat statistik ketikan', isi: 'kirim(ketikan, ke="???")' },
  buaya: { misi: 'w4', lv: 21, sarang: [[156, 15]], hash: 'c05d9b2', pesan: 'bersihkan tabel lama', isi: 'DROP TABLE warga;' },
  sitengah: { misi: 'w5', lv: 25, sarang: [[67, 141]], hash: 'e6614fa', pesan: 'percepat pengiriman surat', isi: 'surat = ubah(cegat(surat))' },
  jenderal: { misi: 'w6', lv: 28, sarang: [[95, 32], [60, 40]], hash: 'f00dcab', pesan: 'latihan beban server', isi: 'serang("Localhost Village", 1000000)' },
};
const WIL_ID = Object.keys(WIL), WIL_N = WIL_ID.length;
const pecahanN = () => WIL_ID.filter(k => G.flags['pc_' + k]).length;
const wilTengah = k => { const [x, y] = WIL[k].at || WIL[k].sarang[0]; return [(x + WIL_W / 2) * TS, (y + WIL_H / 2) * TS + 12]; };
function pecahanBaca() {
  const L = WIL_ID.filter(k => G.flags['pc_' + k]).map(k => { const q = WIL[k]; return { who: 'Pecahan Commit', text: `commit ${q.hash}\nAuthor: ${G.flags.bobDown ? 'bob' : '█████ (sobek)'}\n"${q.pesan}"\n+ ${q.isi}` }; });
  L.push({ who: 'Pecahan Commit', text: G.flags.bobDown ? 'Sekarang semua sobekannya terbaca. Pelakunya selalu orang yang sama: bob.' : pecahanN() < WIL_N ? `${pecahanN()} dari ${WIL_N} pecahan. Nama pengirimnya sobek di semuanya.` : 'Keenam pecahan menyatu dan bergetar ke arah utara, ke Ruang Root.\nNama pengirimnya tetap sobek.' });
  dialog(L);
}
Object.assign(MAT_ITEMS, {
  'Pecahan Commit': { icon: 'pecahan', type: 'Key item', act: 'Baca', desc: 'Potongan riwayat perubahan dunia, disimpan boss tiap wilayah. Isinya kode jahat, tapi nama pengirimnya sobek. Enam pecahan membuka portal Ruang Root. Tiap pecahan juga jadi fragmen yang bisa ditempel ke armor yang dipakai [F].', use: () => { closeInv(); pecahanBaca(); return false; } },
});

// ---------------- SPRITE ----------------
function spambaron(f) { // slime raksasa bertopi tinggi, perutnya penuh surat
  const q = ph4(f), G5 = ['#14503c', '#1f8a4c', '#4cc864', '#a7f070', '#e8ffc0'];
  return art(48, 48, A => {
    const top = 15 + q * 1.8, rx = 19 + q * 1.2;
    A.ell(24, 42, rx + 2.4, 4.4, G5, { lum: -.2, clip: (x, y) => y < 46 });
    A.part((x, y) => { const a = (x - 24) / rx, b = (y - 44) / (44 - top); return y < 45.4 && a * a * (1 - .15 * b) + b * b <= 1; }, (x, y) => .66 - (x - 24) / rx * .24 - (y - top) / 30 * .36, G5);
    A.ell(5 - q, 26 - q * 3, 2.4, 2.8, G5); A.ell(43 + q, 22 + q * 3, 2, 2.2, G5);
    for (const [x, y, r] of [[10, 34, 0], [29, 35, 1], [19, 38, 0], [35, 29, 1]]) { A.box(x, y - q * .5, 9, 6, ['#7a8cac', '#a8b8cc', '#dce6f0', '#eef4f8', '#ffffff']); A.ln(x, y - q * .5, x + 4, y + 3, '#7a8cac'); A.ln(x + 8, y - q * .5, x + 4, y + 3, '#7a8cac'); A.p(x + 4, y + 2, 1, 2, r ? C.r : C.o); }
    const y = Math.round(top);
    for (const x of [15, 27]) { A.p(x, y + 8, 6, 6, C.w); A.p(x + 2, y + 10, 4, 4, C.k); A.p(x + 3, y + 10, 1, 2, C.r); A.p(x, y + 7, 6, 1, G5[0]); }
    A.limb([[26, y + 6], [34, y + 6], [35, y + 14], [27, y + 15], [26, y + 7]], .8, .8, RP.gold); A.ln(34, y + 14, 38, y + 22, C.y); // kacamata sebelah
    A.poly([[15, y + 17], [24, y + 15], [33, y + 17], [37, y + 14], [30, y + 20], [24, y + 18], [18, y + 20], [11, y + 14]], ['#1a0c1c', '#3a1c2c', '#5c3a24', '#8a5a3a', '#b8824e']); // kumis
    A.ell(24, y + 3, 13, 2.8, ['#120c20', '#2a1c40', '#4a3068', '#6a4890', '#a080c8']); A.box(16, y - 12, 16, 14, ['#120c20', '#2a1c40', '#4a3068', '#6a4890', '#a080c8']); A.on(16, y - 2, 16, 3, C.r); A.p(22, y - 3, 4, 4, C.y); A.p(23, y - 2, 2, 2, C.w);
  }, '#0c2a24');
}
const tiruanSpr = palsu => f => { // raja bertopeng: separuh asli, separuh cermin. Permata mahkota merah = asli, biru = tiruan
  const a = ph4(f), y = f % 2, M = ['#1a4258', '#2a7c98', '#5cc0d8', '#a8f0f8', '#ffffff'], P5 = ramp5('#7a2c64'), J = palsu ? C.c : C.r;
  return art(48, 48, A => {
    A.poly([[14, 15 + y], [24, 14 + y], [24, 45], [16 + a, 43], [10 + a, 46], [5 + a, 42]], P5); A.poly([[24, 14 + y], [34, 15 + y], [43 + a, 42], [37 + a, 46], [31 + a, 43], [24, 45]], M);
    for (let i = 0; i < 5; i++) A.ln(28 + i * 2, 20 + i * 4, 33 + i * 2, 16 + i * 4 + y, M[4]); A.on(7, 40, 17, 2, C.y); A.on(24, 40, 18, 2, M[1]);
    A.limb([[13, 19 + y], [7, 28 + a]], 3.4, 2.6, P5); A.limb([[35, 19 + y], [41, 28 - a]], 3.4, 2.6, M); A.ell(6.4, 30 + a, 2.6, 2.4, RP.skin); A.ell(41.6, 30 - a, 2.6, 2.4, M);
    A.ell(24, 17 + y, 9, 3.4, ['#8a9ab4', '#c8d4e0', '#f4f4f4', '#ffffff', '#ffffff']); for (const x of [17, 22, 27, 31]) A.p(x, 17 + y, 1, 2, C.k); // kerah bulu
    A.ell(24, 10 + y, 7, 7, ['#8a7a9a', '#c8c0d8', '#ece8f4', '#ffffff', '#ffffff']); A.p(24, 4 + y, 7, 13, M[3]); A.ln(24, 3 + y, 24, 16 + y, C.k); // topeng
    A.p(18, 9 + y, 4, 2, C.k); A.p(26, 9 + y, 4, 2, C.k); A.p(19, 9 + y, 1, 1, J); A.p(28, 9 + y, 1, 1, J); A.ln(20, 13 + y, 23, 14 + y, C.k); A.ln(25, 14 + y, 28, 13 + y, C.k);
    crown(A, 24, 5 + y, 7, 4); A.p(23, 1 + y, 2, 3, J); A.p(17, 2 + y, 2, 2, J); A.p(30, 2 + y, 2, 2, J);
    A.ell(6, 24 + a, 4.4, 5.4, RP.gold); A.ell(6, 24 + a, 3, 4, M); A.ln(5, 26 + a, 8, 21 + a, C.w); // cermin tangan
  });
};
function keylogger(f) { // laba-laba dengan perut keyboard
  const D5 = ['#0e0f1c', '#22263e', '#3a4466', '#5f7396', '#a8c0d4'], a = ph4(f) * 2, b = pc4(f) * 2;
  return art(48, 48, A => {
    for (const [k, q, dy] of [[0, a, 0], [1, b, 4], [2, -a, 8], [3, -b, 12]]) for (const s of [-1, 1]) A.limb([[24 + s * 8, 24 + dy * .7], [24 + s * (17 + k % 2), 12 + dy * 1.4 + q * s * .4], [24 + s * 21.6, 30 + dy + q * s]], 1.9, .9, D5);
    A.ell(24, 21, 14, 12, D5); A.poly([[13, 14], [35, 14], [37, 28], [11, 28]], ['#1a1c2c', '#262b44', '#333c57', '#434d78', '#566c86']);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const nyala = (i * 3 + j * 5 + f * 4) % 11 === 0; A.p(13 + i * 4, 15 + j * 3, 3, 2, nyala ? C.lg : '#c8d4e0'); A.p(13 + i * 4, 16 + j * 3, 3, 1, nyala ? C.g : '#8a9ab4'); }
    A.p(16, 27, 16, 1, '#c8d4e0');
    A.ell(24, 34, 8.4, 6.8, D5); for (const [x, y, s] of [[18, 32, 3], [27, 32, 3], [22, 30, 2], [25, 30, 2], [16, 36, 1], [31, 36, 1]]) { A.p(x, y, s, s, C.r); A.p(x, y, 1, 1, C.y); }
    for (const s of [-1, 1]) A.limb([[24 + s * 3, 39], [24 + s * 4, 43 + f % 2], [24 + s * 2, 45]], 1.4, .6, ['#5c1c10', '#a8401c', '#ef7d57', '#ffb860', '#fff4c8']);
  }, '#07070f');
}
function buaya(f) { // buaya bersisik tabel
  const G5 = ['#16301c', '#28542c', '#3f7a3c', '#74a850', '#c4e088'], a = ph4(f) * 1.6, j = f % 2 * 2;
  return art(48, 48, A => {
    A.limb([[12, 32], [5, 28 + a], [2, 20 + a]], 5, 1.4, G5); for (const [x, y] of [[8, 25 + a], [4, 20 + a]]) A.poly([[x - 2, y], [x, y - 4], [x + 2, y]], G5);
    for (const [x, k] of [[13, a], [27, -a]]) { A.limb([[x, 36], [x - 1 + k, 42]], 3.2, 2.6, G5, { lum: -.1 }); A.poly([[x - 4 + k, 42], [x + 4 + k, 42], [x + 5 + k, 45.4], [x - 5 + k, 45.4]], G5); }
    A.ell(20, 32, 13.4, 8.6, G5); A.ell(21, 37, 10.6, 4, ['#7a7848', '#b0a868', '#dcd498', '#f0ecc0', '#ffffff'], { sep: false });
    for (const x of [10, 15, 20, 25]) A.poly([[x - 2.4, 26], [x, 20], [x + 2.4, 26]], G5);
    A.p(10, 27, 20, 9, '#dce6f0'); A.p(10, 27, 20, 2, C.b); for (let i = 0; i < 5; i++) A.p(10 + i * 5 - (i ? 1 : 0), 27, 1, 9, C.k); for (const y of [29, 32, 35]) A.p(10, y, 20, 1, C.gr); for (const [x, y] of [[12, 30], [17, 33], [22, 30], [26, 33]]) A.p(x, y, 2, 1, C.r); // tabel di punggung
    A.poly([[27, 34], [44, 35 + j], [46, 38 + j], [44, 41 + j], [28, 41]], G5, { lum: -.06 }); A.poly([[29, 32], [45, 31], [45, 36], [29, 37]], ['#3a0c1c', '#7a1c34', '#b13e53', '#b13e53', '#ea6a5e'], { sep: false });
    A.ell(30, 28, 7, 6.6, G5); A.poly([[29, 24], [44, 25 - j], [47, 28 - j], [46, 31 - j], [29, 33]], G5);
    for (let i = 0; i < 6; i++) { A.poly([[31 + i * 2.6, 31.6 - j], [33 + i * 2.6, 31.6 - j], [32 + i * 2.6, 35 - j]], ['#ffffff', '#ffffff', '#ffffff', '#ffffff', '#ffffff'], { sep: false }); A.p(32 + i * 2.4, 34 + j, 1, 2, C.w); }
    A.ell(30, 22.6, 3.6, 3.6, G5); A.p(29, 21, 4, 3, C.y); A.p(31, 21, 1, 3, C.k); A.p(27, 19, 6, 1, G5[0]); A.p(44, 25 - j, 2, 1, G5[0]);
  }, '#0a1a10');
}
function sitengah(f) { // pencegat berkerudung dengan dua telepon dan kabel di kiri kanan
  const K5 = ['#0c1420', '#182840', '#2c4468', '#486c98', '#88b8dc'], a = ph4(f), y = f % 2;
  return art(48, 48, A => {
    A.poly([[15, 16 + y], [33, 16 + y], [39 + a, 43], [33 + a, 46], [28 + a, 42], [24 + a, 46], [19 + a, 42], [14 + a, 46], [9 + a, 43]], K5);
    A.on(23, 18 + y, 2, 26, C.c); A.on(8, 40, 33, 1, C.c); for (const x of [16, 31]) A.ln(x, 24 + y, x + (x - 24) * .4 + a, 40, K5[1]);
    for (const s of [-1, 1]) {
      const X = 24 + s * 17, Y = 21 + a * s;
      A.limb([[24 + s * 8, 20 + y], [24 + s * 13, 27 + a * s], [X, Y + 4]], 3, 2, K5);
      A.box(X - 4, Y - 9, 8, 13, ['#2a1c10', '#8a5a1c', '#e0a838', '#ffcd75', '#fff4c8']); A.p(X - 3, Y - 8, 6, 9, s < 0 ? '#1f5a3a' : '#5a1c2c'); A.p(X - 2, Y - 6, 4, 1, s < 0 ? C.lg : C.r); A.p(X - 2, Y - 4, 3, 1, s < 0 ? C.lg : C.r); A.p(X - 2, Y - 2, 4, 1, s < 0 ? C.lg : C.r); // isi pesan kiri tidak sama dengan kanan
      A.limb([[X, Y - 10], [24 + s * 13, 4 + y], [24 + s * 6, 8 + y]], .8, .8, RP.steel);
    }
    A.ell(24, 11.6 + y, 9.4, 9.4, K5); A.poly([[20, 4 + y], [24, y], [28, 4 + y]], K5, { sep: false }); A.ell(24, 13.4 + y, 6.4, 6.2, ['#04060c', '#04060c', '#080c18', '#0c1424', '#0c1424'], { sep: K5[4] });
    A.p(18, 12 + y, 5, 2, C.lg); A.p(25, 12 + y, 5, 2, C.r); A.p(19, 12 + y, 1, 1, C.w); A.p(26, 12 + y, 1, 1, C.w); A.ln(21, 17 + y, 27, 17 + y, C.c);
  });
}
function jenderal(f) { // kumbang jenderal: topi komando, medali, antena
  const B5 = ['#141a2e', '#2c3854', '#4c5f80', '#8098b4', '#d4e4f0'], H5 = ['#1c2414', '#364424', '#566c38', '#86a050', '#c8dc90'], a = ph4(f) * 1.8, y = f % 2;
  return art(48, 48, A => {
    for (const [dy, q] of [[0, a], [6, -a], [12, a]]) for (const s of [-1, 1]) A.limb([[24 + s * 10, 25 + dy], [24 + s * 18, 22 + dy + q * s], [24 + s * 21, 31 + dy + q]], 2, 1, B5);
    A.ell(24, 32 + y, 14.4, 12.6, H5); A.ln(24, 21 + y, 24, 44, H5[0]); for (const [x, yy] of [[15, 28], [32, 30], [18, 38], [30, 40]]) A.ell(x, yy + y, 2.4, 2, ['#1c2414', '#1c2414', '#364424', '#364424', '#566c38'], { sep: false });
    A.poly([[12, 22 + y], [36, 22 + y], [33, 30 + y], [15, 30 + y]], ramp5('#7a2234')); A.on(12, 22 + y, 24, 1, C.y);
    for (const [x, c] of [[16, C.y], [20, C.c], [28, C.lg], [32, C.y]]) { A.p(x, 24 + y, 2, 2, C.r); A.p(x, 26 + y, 2, 2, c); }
    A.ell(24, 15 + y, 9, 7.4, B5); for (const x of [17, 26]) { A.p(x, 14 + y, 5, 4, C.o); A.p(x + 1, 14 + y, 2, 2, C.y); A.p(x + 2, 15 + y, 2, 2, C.k); } A.ln(16, 12 + y, 22, 14 + y, B5[0]); A.ln(32, 12 + y, 26, 14 + y, B5[0]);
    for (const s of [-1, 1]) A.limb([[24 + s * 3, 21 + y], [24 + s * 5, 24 + y + f % 2]], 1.3, .7, RP.gold);
    A.poly([[13, 10 + y], [35, 10 + y], [33, 3 + y], [24, 1 + y], [15, 3 + y]], ramp5('#4a5a2c')); A.on(13, 8 + y, 23, 2, C.k); A.poly([[14, 10 + y], [34, 10 + y], [31, 13 + y], [17, 13 + y]], ['#0a0a14', '#14162a', '#262b44', '#333c57', '#566c86']); A.p(22, 3 + y, 4, 4, C.y); A.p(23, 4 + y, 2, 2, C.r);
    for (const s of [-1, 1]) { A.ln(24 + s * 9, 6 + y, 24 + s * 13, 1, B5[3]); A.p(24 + s * 13 - 1, 0, 3, 2, f % 2 ? C.r : C.y); }
  }, '#0c1008');
}
function ceritaSprites() {
  const mk = fn => { const a = [0, 1, 2, 3].map(fn); return { r: a, l: a.map(flipH) }; };
  const L = { spambaron: mk(spambaron), rajatiruan: mk(tiruanSpr(false)), kembaran: mk(tiruanSpr(true)), keylogger: mk(keylogger), buaya: mk(buaya), sitengah: mk(sitengah), jenderal: mk(jenderal) };
  for (const k in L) { SPR.mon[k] = L[k]; SPR.monW[k] = { r: L[k].r.map(whiteOf), l: L[k].l.map(whiteOf) }; }
  Object.assign(SPR.npcF, {
    cr_pos: person({ coat: ramp5('#d06a34'), pants: ramp5(C.db), hair: ramp5('#8a92a4'), hat: ramp5('#b13e53'), mustache: '#c8d0dc', boot: RP.wood, belt: C.dbr }),
    cr_mirror: person({ coat: ramp5('#4cb8c8'), pants: RP.pants, hair: ramp5('#e0688a'), long: true, scarf: ramp5('#f4f4f4'), glasses: true, belt: C.y }),
    cr_tambang: person({ coat: ramp5(C.br), pants: ramp5(C.dgr), hair: ramp5(C.dbr), hat: ramp5(C.y), glove: ramp5(C.gr), boot: RP.wood, mustache: C.dbr }),
    cr_tabel: person({ coat: ramp5('#3c7a58'), pants: RP.pants, hair: ramp5('#6b4a8a'), long: true, scarf: ramp5('#6b4a8a'), brow: '#3a2430', belt: C.lg }),
    cr_kurir: person({ coat: ramp5(C.b), pants: ramp5(C.dgr), hair: ramp5('#e8b050'), scarf: ramp5(C.y), cape: ramp5(C.o), boot: RP.wood }),
    cr_dimas: person({ coat: ramp5('#2c3a5c'), pants: RP.pants, hair: ramp5('#2a2030'), scarf: ramp5('#3a6a4a'), staff: true, belt: C.y }),
  });
  for (const k in SPR.npcF) if (k.startsWith('cr_')) SPR.npc[k] = SPR.npcF[k][0];
  SPR.item.pecahan = spr(16, 16, R => { // kertas log sobek
    R(3, 1, 9, 13, '#e8dcc0'); R(3, 1, 9, 1, C.w); R(11, 2, 1, 11, '#b8a888'); R(12, 3, 1, 2, '#e8dcc0'); R(12, 8, 1, 3, '#e8dcc0'); R(3, 14, 3, 1, '#e8dcc0'); R(8, 14, 2, 1, '#e8dcc0');
    R(5, 3, 5, 1, C.vio); R(5, 5, 2, 1, C.gr); R(7, 5, 4, 2, '#6a5a48'); R(5, 8, 5, 1, C.g); R(5, 10, 4, 1, C.g); R(5, 12, 5, 1, C.r);
  });
  const nisan = v => spr(20, 24, R => { // makam fitur
    R(4, 3, 12, 18, '#7f8a99'); R(5, 1, 10, 2, '#7f8a99'); R(4, 3, 2, 18, '#aab5c4'); R(5, 1, 9, 1, '#d3dae2'); R(14, 4, 2, 17, '#566073'); R(2, 20, 16, 3, '#5c4a3a'); R(3, 20, 14, 1, '#7a6650');
    R(7, 6, 6, 1, C.dgr); R(7, 9, 6, 1, C.dgr); R(7, 12, 4, 1, C.dgr); if (v === 1) { R(6, 17, 2, 3, C.g); R(5, 16, 2, 2, C.r); } if (v === 2) { R(5, 18, 5, 2, C.g); R(4, 14, 1, 4, C.g); }
  });
  Object.assign(SPR.obj, {
    cr_nisan: [0, 1, 2].map(nisan),
    cr_prasasti: [spr(24, 30, R => { R(3, 3, 18, 24, '#43365c'); R(5, 1, 14, 2, '#43365c'); R(3, 3, 3, 24, '#6a5890'); R(5, 1, 13, 1, C.lvio); R(18, 4, 3, 23, '#2e2440'); R(1, 26, 22, 3, '#2e2440'); for (const [y, w] of [[7, 10], [11, 8], [15, 10], [19, 6]]) for (let i = 0; i < w; i += 2) R(7 + i, y, 1, 2, C.c); })],
    cr_tua: [spr(24, 28, R => { R(2, 2, 20, 16, '#b8a888'); R(2, 2, 20, 2, '#e8dcc0'); R(20, 4, 2, 14, '#8a7a60'); R(5, 5, 14, 10, '#0c1a10'); R(6, 7, 7, 1, C.o); R(6, 9, 4, 1, C.o); R(11, 9, 2, 2, C.y); R(5, 18, 14, 3, '#8a7a60'); R(1, 21, 22, 5, '#b8a888'); R(2, 22, 20, 1, '#e8dcc0'); for (let i = 0; i < 9; i++) R(3 + i * 2, 24, 1, 1, '#5c4a3a'); R(16, 16, 2, 1, C.r); })],
    cr_meja: [spr(48, 30, R => { R(1, 14, 46, 5, '#8a5a3a'); R(1, 14, 46, 1, '#b8824e'); R(3, 19, 4, 10, '#5c3a24'); R(41, 19, 4, 10, '#5c3a24'); for (const x of [6, 25]) { R(x, 1, 17, 11, C.k); R(x + 1, 2, 15, 9, '#12203a'); R(x + 7, 12, 3, 2, C.gr); } for (let i = 0; i < 4; i++) { R(8, 3 + i * 2, 4 + (i * 5) % 8, 1, [C.lg, C.c, C.y, C.lvio][i]); R(27, 3 + i * 2, 3 + (i * 7) % 9, 1, [C.c, C.o, C.lg, C.y][i]); } R(18, 16, 12, 2, C.lgr); R(33, 13, 4, 4, C.w); R(34, 12, 2, 1, '#8a5a3a'); })],
    cr_papan: [spr(48, 34, R => { R(1, 1, 46, 26, C.gr); R(3, 3, 42, 22, C.w); R(6, 6, 14, 1, C.b); R(6, 9, 10, 1, C.b); for (const [x, y, c] of [[24, 6, C.y], [32, 6, C.lg], [24, 14, '#f2a0b8'], [32, 14, C.c]]) R(x, y, 7, 6, c); R(6, 14, 14, 8, '#dce6f0'); R(8, 20, 2, 2, C.r); R(11, 18, 2, 4, C.o); R(14, 16, 2, 6, C.g); R(8, 27, 3, 6, C.gr); R(37, 27, 3, 6, C.gr); })],
    cr_kasur: [spr(34, 24, R => { R(1, 6, 32, 16, '#5c3a24'); R(2, 5, 30, 14, '#f4f4f4'); R(12, 5, 20, 14, C.b); R(12, 5, 20, 2, C.lb); R(3, 7, 8, 8, '#dce6f0'); R(16, 10, 3, 3, C.y); R(24, 13, 3, 3, C.y); })],
    cr_server: [0, 1, 2, 3].map(f => spr(20, 38, R => { R(1, 1, 18, 35, C.dgr); R(1, 1, 18, 1, C.gr); for (let i = 0; i < 6; i++) { R(3, 4 + i * 5, 14, 4, '#1a1c2c'); R(5, 6 + i * 5, 5, 1, C.gr); R(12, 5 + i * 5, 2, 2, (i + f) % 3 ? C.lg : C.g); R(15, 5 + i * 5, 1, 2, (i * 2 + f) % 4 ? C.c : C.o); } })),
  });
  // kucing Sudo Sensei: kucing kampung yang diwarnai ulang jadi abu-abu ungu
  const ku = SPR.kamKucing.right[0], c = mkCanvas(ku.width, ku.height), g = c.getContext('2d'); g.drawImage(ku, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(80,64,140,.6)'; g.fillRect(0, 0, c.width, c.height); SPR.crKucing = c;
}

// ---------------- LETAK DI PETA ----------------
// Dipasang setelah dunia selesai dibuat (seperti homeSetup), jadi posisi monster, box, dan dungeon lama tidak bergeser.
const CR_AT = {}; // nama -> [x, y] petak
const CR_LUBANG = { cr_pos: [98, 109], cr_mirror: [43, 184], cr_tambang: [29, 54], cr_tabel: [153, 64], cr_kurir: [126, 155], cr_dimas: [87, 97] };
const CR_NAMA = { cr_pos: 'Pak Pos Paket', cr_mirror: 'Mbak Mirror', cr_tambang: 'Kang Tambang', cr_tabel: 'Bu Tabel', cr_kurir: 'Kurir Kilat', cr_dimas: 'Dimas' };
const CR_TITIK = { // tempat yang bisa didatangi: barang misi sampingan
  barang0: [150, 40], barang1: [164, 48], barang2: [150, 78], barang3: [164, 92], topi0: [72, 52], kucing0: [101, 101], kucing1: [79, 125], kucing2: [90, 128],
};
const CR_BENDA = { nisan0: ['cr_nisan', 30, 122, 0], nisan1: ['cr_nisan', 33, 122, 1], nisan2: ['cr_nisan', 36, 122, 2], prasasti: ['cr_prasasti', 24, 44, 0], tua: ['cr_tua', 122, 96, 0] };
function ceritaPasang(w) {
  const at = (x, y) => y * w.w + x, AIR = new Set([T.SWATER, T.CWALL, T.CWALL2, T.STREAM]), alas = [T.GRASS_V, T.GRASS_P, T.CFLOOR, T.MUD, T.METAL, T.GRASS_P, T.GRASS_P];
  // sarang boss: pohon, batu, kristal, dan air di dalamnya dibersihkan supaya cukup lega untuk bertarung
  for (const k in WIL) for (const [x0, y0] of WIL[k].sarang) {
    const isi = (x, y) => x >= x0 && x < x0 + WIL_W && y >= y0 && y < y0 + WIL_H;
    w.objects = w.objects.filter(o => { if (!['tree', 'rock', 'deadtree', 'crystal'].includes(o.type) || !isi(o.x, o.y)) return true; w.solid[at(o.x, o.y)] = 0; w.occ[at(o.x, o.y)] = 0; return false; });
    for (let y = y0; y < y0 + WIL_H; y++) for (let x = x0; x < x0 + WIL_W; x++) { const i = at(x, y); if (AIR.has(w.tile[i]) && !w.pathM[i]) { w.tile[i] = alas[w.reg[i]]; w.solid[i] = 0; } }
    w.decos = w.decos.filter(d => !isi(d.tx, d.ty) || !['log', 'fence', 'crate'].includes(d.k));
  }
  const reach = w.reach, q = [at(VIL.x, VIL.y + 3)]; reach.fill(0); reach[q[0]] = 1;
  for (let h = 0; h < q.length; h++) for (const d of [1, -1, w.w, -w.w]) { const j = q[h] + d; if (j >= 0 && j < reach.length && !reach[j] && !w.solid[j]) { reach[j] = 1; q.push(j); } }
  const ada = [...w.npcs, ...w.signs, ...w.kiosks, ...w.doors, ...w.boxes, ...w.dungeons], sarang = (x, y) => WIL_ID.some(k => WIL[k].sarang.some(([a, b]) => x >= a - 1 && x <= a + WIL_W && y >= b - 1 && y <= b + WIL_H));
  // petak kosong terdekat yang tidak menutup jalan: semua tetangganya harus bisa diinjak
  const cari = (X, Y, benda) => {
    for (let r = 0; r < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = X + dx, y = Y + dy; if (x < 3 || y < 3 || x > w.w - 4 || y > w.h - 4 || w.pathM[at(x, y)] || sarang(x, y) || ada.some(n => Math.abs(n.x - x) < 2 && Math.abs(n.y - y) < 2)) continue;
      let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1; i++) { const p = at(x + i, y + j); if (w.solid[p] || !reach[p]) { ok = false; break; } }
      if (ok) { ada.push({ x, y }); if (benda) { w.solid[at(x, y)] = 1; w.occ[at(x, y)] = 1; w.decos = w.decos.filter(d => d.tx !== x || d.ty !== y); } return [x, y]; }
    }
    return [X, Y];
  };
  for (const id in CR_LUBANG) { const [x, y] = CR_AT[id] = cari(...CR_LUBANG[id], true); w.npcs.push({ id, name: CR_NAMA[id], x, y, face: 'down' }); }
  for (const k in CR_BENDA) { const [type, X, Y, v] = CR_BENDA[k], [x, y] = CR_AT[k] = cari(X, Y, true); w.objects.push({ type, x, y, fw: 1, fh: 1, v }); }
  for (const k in CR_TITIK) CR_AT[k] = cari(...CR_TITIK[k], false);
  w.decoAt = decoIndex(w.decos);
}
const crPx = k => [CR_AT[k][0] * TS + 8, CR_AT[k][1] * TS + 12];

// ---------------- DIALOG WARGA ----------------
// [sebelum boss-nya kalah, sesudah boss-nya kalah, sesudah tamat]: masing-masing bergiliran
const CR_OBROL = {
  cr_pos: ['spambaron', [
    ['Permisi, permisi! Surat, surat, iklan, iklan, iklan... Aduh. Tasku berat, padahal isinya cuma 3 surat sungguhan.', 'Sisanya "PELANGSING ROUTER 100% ASLI". Router siapa yang gemuk?'],
    ['Tiap pagi aku memilah 4.000 kertas. Kemarin surat cinta Mandor Make terselip di brosur obat kuat. Dia marah. Penerimanya juga.']],
    [['Tasku ringan! Aku bisa lari! Lihat! ...Sebentar, pinggangku.', 'Sekarang semua surat lewat saringan dulu. Pengirimnya diperiksa, dan yang mengaku bank tapi alamatnya aneh langsung ditahan.']],
    [['Ada surat untukmu, ROOT. Dari seluruh desa. Isinya "terima kasih", 41 kali. Ini bukan spam, aku sudah cek.']]],
  cr_mirror: ['rajatiruan', [
    ['Selamat datang di Toko Mirror! Semua barang ASLI. Kecuali yang palsu. Masalahnya, aku tidak tahu lagi yang mana.', 'Setiap pagi satu barangku tertukar. Bentuknya sama persis, tapi kalau dipakai, dia diam-diam mengirim daftar belanjaanmu ke orang lain.'],
    ['Kemarin aku menemukan diriku sendiri sedang menjaga toko. Kami berdebat siapa yang asli. Aku menang karena dia tidak tahu utang Mang Pull.']],
    [['Tokoku asli semua lagi! Tiap barang sekarang kupasangi segel bertanda tangan. Sama persis itu mudah, tanda tangannya yang susah.']],
    [['Jadi "Author" di utara itu juga tiruan? Harusnya dia belanja di sini dulu. Segelnya sepuluh ALK.']]],
  cr_tambang: ['keylogger', [
    ['Ssst! Jangan ketik apa-apa. Dia mendengar. Tik, tik, tik... setiap tombol yang kami tekan dicatat.', 'Lima penambang sudah kehilangan akun. Password-nya panjang, unik, bagus. Percuma, karena yang dicuri itu ketikannya.'],
    ['Teman-temanku sekarang bicara pakai isyarat tangan. Kemarin aku salah isyarat dan memesan 40 porsi soto.']],
    [['Guanya sunyi. Sunyi yang enak. Kami mengetik lagi, keras-keras, sambil bernyanyi.', 'Semua password diganti dari alat yang bersih, dan kami memakai kunci keamanan fisik. Laba-laba tidak bisa mencatat sidik jari di batu.']],
    [['Pencatat ketikan itu titipan Bob, ya? Pantas laporannya dikirim ke utara. Semoga dia menikmati 3.000 halaman pesanan soto.']]],
  cr_tabel: ['buaya', [
    ['Hati-hati di papan. Kemarin di sini ada rumah. Kemarinnya lagi ada dua.', 'Buaya itu berteriak "DROP TABLE!", lalu hap. Rumah, perabot, dan catatan kelahiran anakku ikut tertelan. Secara administratif, aku sekarang tidak punya anak.'],
    ['Suamiku menulis nama di buku warga. Besoknya bukunya hilang. Sekarang dia menulis di dinding. Besoknya dindingnya hilang.']],
    [['Rawa ini tenang lagi. Rumah-rumah kami pulihkan dari cadangan. Anakku resmi ada lagi, dan langsung minta uang jajan.', 'Dan sekarang tidak sembarang orang boleh menghapus. Yang membaca hanya bisa membaca.']],
    [['Satu orang memberi buaya itu izin menghapus apa saja. Satu orang! Di rumahku, membuang sendok saja harus rapat.']]],
  cr_kurir: ['sitengah', [
    ['Cepat, cepat, cepat! Aku kurir tercepat di selatan! Tapi suratku selalu sampai... berbeda.', 'Kutulis "kirim gandum", yang dibaca "kirim emas". Ada yang berdiri di tengah jalan. Kedua pihak mengira sedang bicara langsung.'],
    ['Pacarku minta putus lewat surat. Lalu dia bilang tidak pernah menulis itu. Aku tidak tahu harus percaya yang mana. Aku suka yang kedua.']],
    [['Suratku sampai utuh! Sekarang semuanya bersegel dan sidik jari kuncinya dicocokkan dulu di awal.', 'Pacarku tidak jadi memutuskanku. Kali ini suratnya kuverifikasi dua kali.']],
    [['Kukira pencegat itu hebat. Ternyata dia cuma berdiri di jalan yang tidak dijaga siapa pun. Itu bagian yang paling menakutkan.']]],
  cr_dimas: ['jenderal', [
    ['Siapa di sana? Oh, kamu. Aku Dimas, penjaga malam. Siang juga berjaga, karena belum ada yang menggantikanku sejak rilis.', 'Lihat ke utara. Titik-titik oranye itu bukan bintang. Itu mata.'],
    ['Setiap malam bug-nya bertambah dan barisannya makin rapi. Hewan liar tidak berbaris. Ada yang memberi perintah.']],
    [['Malam ini aku mendengar jangkrik. Jangkrik sungguhan! Aku sampai mencatatnya di log.', 'Kalau kamu senggang di malam hari, ronda bersamaku. Kopinya pahit, tapi obrolannya lumayan.']],
    [['Shift-ku berakhir tepat saat kamu menang. Tapi aku tetap di sini. Ternyata aku memang suka malam.']]],
};
function crObrol(id) {
  const [bos, a, b, c] = CR_OBROL[id], L = G.flags.bobDown ? [...c, ...b] : G.flags['pc_' + bos] ? b : a, k = G.flags['n_' + id] || 0; G.flags['n_' + id] = k + 1;
  dialog(L[k % L.length].map(text => ({ who: CR_NAMA[id], text })));
}

// ---------------- MISI ----------------
const wilTujuan = (k, txt) => ({ t: 'flag', f: 'pc_' + k, txt, di: () => wilSiap(k) ? wilTengah(k) : null });
// boss muncul di sarangnya kalau semua tujuan sebelum boss di misinya sudah selesai, atau dia sudah pernah dikalahkan
function wilSiap(k) {
  if (G.flags['pc_' + k]) return true;
  const id = WIL[k].misi; if (typeof MISI_S === 'undefined' || !MISI_S.aktif[id]) return false;
  const L = misiTujuan(id); return L.every((o, i) => i === L.length - 1 || misiProg(id, i, o) >= misiMaks(o));
}
// titik barang: selesai diambil dicatat di MISI_S.aktif[id].k, jadi ikut tersimpan
const CR_TEMU = {
  barang: { misi: 'cr_tabel2', i: 0, label: 'Ambil', n: 4, img: () => SPR.obj.barrel[0], kata: ['Akta kelahiran, sedikit basah. Baris namanya masih terbaca.', 'Teko warisan. Di dalamnya ada katak kecil yang tidak mau pindah.', 'Buku warga jilid 2. Bekas gigitan buayanya rapi sekali, tepat di garis kolom.', 'Sendok keluarga Bu Tabel. Ada notulen rapatnya diikat di gagang.'] },
  topi: { misi: 'cr_john', i: 2, label: 'Periksa', n: 1, img: () => SPR.obj.barrel[0], kata: ['Sebuah peti tua berlabel "J.T.R.". Isinya topi tinggi yang sudah pudar, dan secarik kertas: "Password-nya kuganti jadi nama kita. Kamu pasti bisa menebaknya."'] },
  kucing: { misi: 'cr_kucing', i: 0, label: 'Panggil', n: 3, urut: true, img: () => SPR.crKucing, kata: ['Kucing itu menatapmu, menguap, lalu kabur ke arah barat daya desa.', 'Dia membiarkanmu mendekat... lalu lari lagi. Kali ini ke selatan, dekat gerbang.', 'Dia duduk manis dan mengeong. Kalungnya bertuliskan: "Backup. Kalau hilang, kembalikan ke Sudo Sensei."'] },
};
function crTemuSisa(k) { // indeks titik yang masih bisa diambil sekarang
  const q = CR_TEMU[k], a = typeof MISI_S !== 'undefined' && MISI_S.aktif[q.misi]; if (!a) return [];
  if (misiTujuan(q.misi).slice(0, q.i).some((o, i) => misiProg(q.misi, i, o) < misiMaks(o))) return [];
  const s = [...Array(q.n).keys()].filter(i => !a.k.includes(k + i)); return q.urut ? s.slice(0, 1) : s;
}
function crTemuAmbil(k, i) {
  const q = CR_TEMU[k], a = MISI_S.aktif[q.misi]; if (!a || a.k.includes(k + i)) return;
  a.k.push(k + i); a.p[q.i] = a.k.filter(s => s.startsWith(k)).length; const [x, y] = crPx(k + i); burst(x, y - 8, [C.y, C.w, C.lgr], 14, 45); chime(); misiSegar.t = 0;
  say(k === 'kucing' ? 'Backup si Kucing' : 'Kamu menemukan sesuatu', q.kata[i], () => buildInter()); buildInter();
}
const crTemuDi = k => () => { const s = crTemuSisa(k); return s.length ? misiDekat(s, i => crPx(k + i)) : null; };

EXT.on('data misi', () => {
  for (const id in CR_OBROL) NPC_TALK[id] = () => crObrol(id);
  const sapa = { cr_pos: 'Surat, paket, atau keluhan?', cr_mirror: 'Mau lihat-lihat? Yang asli di kiri. Kayaknya.', cr_tambang: 'Bicara saja, jangan mengetik.', cr_tabel: 'Ada apa, Nak?', cr_kurir: 'Cepat, aku sedang lari di tempat!', cr_dimas: 'Semua aman. Sejauh ini.' };
  for (const id in CR_NAMA) MISI_NPC[id] = { nama: CR_NAMA[id], fungsi: 'Ngobrol', sapa: sapa[id] };
  Object.assign(MISI, {
    // ======== BOSS WILAYAH (jalur utama, urutannya bebas asal levelnya cukup) ========
    w1: {
      nama: 'Badai Surat Sampah', jenis: 'utama', dari: 'cr_pos', lv: 8, syarat: ['u4'], hadiah: { exp: 160, alk: 260, item: { 'Patch Kit': 2 } },
      ringkas: 'Surat warga tenggelam di antara jutaan spam. Pak Pos Paket yakin ada yang mengirimnya dari Packet Plains.',
      tujuan: [{ t: 'bicara', npc: 'ani', txt: 'Tanya Admin Ani cara mengenali spam', teks: ['Brosur bercap "B.S."? Alamat pengirimnya mengaku dari kantor desa. Tapi waktu kucek catatannya, kantor desa tidak pernah mengirim ini.'],
    kuis: { tanya: 'Siapa pun bisa menulis nama pengirim palsu di surat. Apa yang membantu server memastikan pengirimnya sah?', pilih: ['Nama pengirimnya terdengar resmi', 'Catatan SPF, DKIM, dan DMARC milik domain itu', 'Banyaknya tanda seru'], benar: 1, salah: 'Itu justru yang paling gampang dipalsukan. Cari yang dipasang oleh pemilik domainnya sendiri.', tepat: 'Betul. SPF mencatat server yang boleh mengirim, DKIM menandatangani suratnya, dan DMARC menentukan nasib yang gagal. Kupasang di kantor pos desa sekarang.' } },
      { t: 'kalah', jenis: ['slime'], n: 6, txt: 'Kalahkan Spam Slime pengantar brosur' }, wilTujuan('spambaron', 'Kalahkan Baron Spam di sarangnya')],
      mulai: ['Tolong! Kemarin ada surat dari anak Bu Warti di Kerajaan Cipher. Tertimbun 4.000 brosur. Baru ketemu tadi pagi, dan ulang tahunnya sudah lewat.', 'Spam itu bukan cuma mengganggu. Surat yang penting jadi tidak terbaca. Semua brosurnya bercap "B.S.", dan diantar slime.', 'Tanya Admin Ani cara mengenali pengirimnya, lalu kurangi slime pengantarnya. Bosnya pasti marah dan keluar sendiri.'],
      jalan: 'Admin Ani di utara desa, slime-nya di Packet Plains. Kalau pengantarnya habis, bosnya pasti keluar.',
      tamat: ['Baron Spam tumbang? Kotak suratku... kosong. KOSONG! Kamu tahu sudah berapa lama aku tidak melihat dasarnya?', 'Kertas sobek yang kamu temukan itu aneh. Itu potongan riwayat perubahan dunia. Ada yang SENGAJA menulis Baron Spam ke sini.', 'Nama pengirimnya sobek. Tapi siapa lagi yang bisa menulis ulang dunia, selain Sang Author? Simpan baik-baik. Pasti masih ada yang lain.'],
    },
    w2: {
      nama: 'Toko Serba Kembar', jenis: 'utama', dari: 'cr_mirror', lv: 13, syarat: ['w1'], hadiah: { exp: 220, alk: 380, item: { 'proxy chain': 1 } },
      ringkas: 'Barang di Kampung Open Source tertukar dengan tiruannya. Cari tahu siapa yang menukar, dan yang mana yang asli.',
      tujuan: [{ t: 'bicara', npc: 'kam_depen', txt: 'Minta Bang Depen memeriksa barang tiruan', teks: ['Coba lihat... Bentuknya sama, namanya sama, beratnya sama. Tapi checksum-nya beda. Ini bukan barang yang dibuat pembuatnya.'],
        kuis: { tanya: 'Checksum di toko cocok dengan barang palsunya, karena penipu mengganti dua-duanya. Pemeriksaan apa yang masih bisa dipercaya?', pilih: ['Tanda tangan digital pembuat aslinya', 'Checksum yang tertempel di kotaknya', 'Warna kotaknya'], benar: 0, salah: 'Itu bisa ikut dipalsukan penipunya. Apa yang TIDAK bisa dia buat tanpa kunci pembuatnya?', tepat: 'Betul. Checksum bisa diganti siapa saja, tanda tangan butuh kunci privat pembuatnya. Bilang ke Mbak Mirror.' } },
      { t: 'kalah', r: 6, n: 6, txt: 'Kalahkan malware di pinggiran kampung' }, wilTujuan('rajatiruan', 'Kalahkan Raja Tiruan di utara kampung')],
      mulai: ['Kamu asli, kan? Coba cubit pipimu. Oke, asli.', 'Barang-barangku ditukar dengan kembarannya! Teko, sapu, sampai kasir. KASIRKU, Mas atau Mbak! Tiga hari aku digaji oleh diriku sendiri.', 'Bawa contoh barangnya ke Bang Depen di gudang, lalu bersihkan pinggiran kampung. Tukang tirunya bersembunyi di utara.'],
      jalan: 'Bang Depen di gudang selatan kampung. Raja Tiruan di pinggiran utara. Ingat, permata mahkotanya merah kalau dia asli.',
      tamat: ['Dia pecah jadi serpihan cermin? Cantik juga. Kupajang satu, ya.', 'Kertas sobek itu lagi. "Rapikan nama paket", katanya. Rapi dari mana? Penulisnya jelas tahu persis cara dunia ini dibangun.'],
    },
    w3: {
      nama: 'Tik, Tik, Tik', jenis: 'utama', dari: 'cr_tambang', lv: 16, syarat: ['w1'], hadiah: { exp: 260, alk: 460, item: { 'exploit.py': 1 } },
      ringkas: 'Akun para penambang Hash Caverns dicuri satu per satu, padahal password mereka kuat. Sesuatu mencatat ketikan mereka.',
      tujuan: [{ t: 'bicara', npc: 'ani', txt: 'Tanya Admin Ani soal akun yang dicuri', teks: ['Password-nya kuat dan tidak dipakai ulang, tapi tetap bocor? Berarti bukan ditebak. Dicatat langsung saat diketik. Itu KEYLOGGER.'],
        kuis: { tanya: 'Penambang mau mengganti password yang sudah dicatat keylogger. Langkah pertama yang benar?', pilih: ['Ganti langsung di komputer yang sama', 'Ganti dari perangkat yang bersih', 'Tambah angka 1 di belakang'], benar: 1, salah: 'Password barunya nanti ikut tercatat juga. Pikirkan, di mana si pencatat itu berada?', tepat: 'Tepat. Ganti dari perangkat bersih, nyalakan verifikasi dua langkah, lalu bersihkan yang terinfeksi. Sampaikan ke para penambang.' } },
      { t: 'kalah', r: 2, n: 8, txt: 'Kalahkan malware di Hash Caverns' }, wilTujuan('keylogger', 'Kalahkan Laba-laba Keylogger')],
      mulai: ['(Dia berbisik sangat pelan.) Kamu mendengarnya? Tik. Tik. Tik. Itu bukan tetesan air.', 'Lima temanku kehilangan akunnya minggu ini. Hasil tambang setahun lenyap. Password mereka 20 huruf! Aku menyaksikan sendiri mereka mengetiknya. Ternyata bukan cuma aku yang menyaksikan.', 'Tolong tanyakan ke Admin Ani di desa. Lalu bersihkan gua ini, sampai yang di atas sana terpaksa turun.'],
      jalan: 'Admin Ani di desa. Laba-labanya bersarang di sisi timur gua. Dia menebak arah larimu, jadi jangan lari lurus.',
      tamat: ['Sunyi... Kamu dengar? Tidak ada apa-apa! Itu suara terindah yang pernah kudengar!', 'Semua catatannya dikirim ke satu alamat di utara. Jadi, siapa pun yang duduk di Kernel Citadel, dia mengenal kami semua. Sampai ke ketikan kami.'],
    },
    w4: {
      nama: 'Rumah yang Tertelan', jenis: 'utama', dari: 'cr_tabel', lv: 21, syarat: ['w1'], hadiah: { exp: 350, alk: 620, item: { 'Patch Kit': 3 } },
      ringkas: 'Seekor buaya menelan rumah dan catatan warga SQL Swamp. Setelah dia lewat, tidak ada yang ingat apa yang pernah ada di sana.',
      tujuan: [{ t: 'bicara', npc: 'sensei', txt: 'Tanya Sudo Sensei soal DROP TABLE', teks: ['DROP TABLE. Perintah itu menghapus satu tabel beserta seluruh isinya. Tidak bertanya "yakin?" lebih dulu.', 'Masalahnya bukan perintahnya. Masalahnya, kenapa seekor buaya punya IZIN untuk itu?'],
        kuis: { tanya: 'Aplikasi buku warga cuma perlu membaca dan menambah nama. Izin apa yang pantas diberikan ke akun databasenya?', pilih: ['Semua izin, supaya tidak repot', 'SELECT dan INSERT saja', 'DROP saja, untuk jaga-jaga'], benar: 1, salah: 'Kalau akunnya dibajak, si pembajak mewarisi semua izin itu. Berikan yang dibutuhkan saja.', tepat: 'Benar. Akun yang tidak punya izin menghapus tidak bisa disuruh menghapus, sekalipun dibajak. Dan simpan cadangan di luar rawa.' } },
      { t: 'kalah', jenis: ['frog'], n: 6, txt: 'Kalahkan Phish Frog pengintai buaya' }, wilTujuan('buaya', 'Kalahkan Buaya DROP TABLE')],
      mulai: ['Nak, kamu lihat rumah biru di sini? Tidak? Aku juga tidak. Tapi aku punya kuncinya, jadi pasti pernah ada.', 'Buayanya datang tiap air pasang. Dia menelan rumah, lalu buku warganya. Yang tertelan bukunya, orangnya dilupakan. Pak Kolom tetangga kami... aku cuma ingat namanya karena kutulis di tangan.', 'Sudo Sensei pasti tahu cara menghadapinya. Dan usir katak-katak itu, mereka yang memberi tahu buayanya rumah mana yang penuh.'],
      jalan: 'Sudo Sensei di desa. Buayanya di rawa utara. Kalau dia menyelam, perhatikan riak airnya, lalu menyingkir sebelum rahangnya keluar.',
      tamat: ['Rumah birunya keluar! Agak berlendir, tapi utuh. Dan Pak Kolom ada di dalamnya, sedang makan siang. Dia tidak sadar apa-apa.', 'Kertas sobek itu bilang "bersihkan tabel lama". Kami bukan tabel lama. Siapa pun yang menulisnya, dia tidak pernah datang ke sini untuk melihat.'],
    },
    w5: {
      nama: 'Orang di Tengah Jalan', jenis: 'utama', dari: 'cr_kurir', lv: 25, syarat: ['w2', 'w3', 'w4'], hadiah: { exp: 420, alk: 800, btc: 1 },
      ringkas: 'Surat antara Kerajaan Cipher dan Localhost Village sampai dengan isi yang berubah. Seseorang mencegatnya di jalan.',
      tujuan: [{ t: 'bicara', npc: 'kernotaris', txt: 'Minta Notaris Rantai memeriksa suratnya', teks: ['Surat ini dikunci dengan kunci publik yang salah! Seseorang memberi kedua pihak kuncinya sendiri, lalu membuka dan mengunci ulang semuanya di tengah jalan.', 'Namanya MAN-IN-THE-MIDDLE. Kedua pihak merasa aman, dan itulah liciknya.'],
        kuis: { tanya: 'Bagaimana dua orang memastikan tidak ada yang menyelipkan kunci palsu di tengah?', pilih: ['Memakai kunci yang lebih panjang', 'Mencocokkan sidik jari kunci lewat jalur lain, atau memakai sertifikat', 'Mengirim suratnya dua kali'], benar: 1, salah: 'Itu tidak membantu kalau kuncinya sendiri milik si pencegat. Yang perlu dipastikan itu milik SIAPA kuncinya.', tepat: 'Tepat. Kunci harus terbukti milik orang yang benar. Itulah kenapa aku ada, dan kenapa aku mahal.' } },
      { t: 'kalah', r: 5, n: 7, txt: 'Bersihkan jalan surat di luar tembok kerajaan' }, wilTujuan('sitengah', 'Kalahkan Si Tengah di jalan barat')],
      mulai: ['Stop, stop, stop! Oh, aku yang harus berhenti. Dengar: Ratu menulis "kirim bantuan untuk desa". Yang sampai: "desa tidak perlu bantuan".', 'Tiga kali! Desa mengira kerajaan tidak peduli, kerajaan mengira desa baik-baik saja. Padahal ada satu orang di tengah yang mengubah semuanya.', 'Notaris Rantai bisa membuktikannya. Setelah itu, tolong bersihkan jalannya. Aku cepat, tapi aku tidak bisa berkelahi sambil lari.'],
      jalan: 'Notaris Rantai di Kantor Sertifikat. Si Tengah menunggu di barat laut, dekat simpang jalan. Panahmu dia pantulkan kalau cerminnya menyala.',
      tamat: ['Surat pertama yang sampai utuh! Isinya: "Bantuan sudah dikirim sejak bulan lalu. Kenapa kalian diam saja?" Aku mau menangis. Cepat.', 'Jadi ada yang sengaja membuat kita saling curiga. Kalau semua orang sibuk bertengkar, tidak ada yang melihat ke utara.'],
    },
    w6: {
      nama: 'Malam Sejuta Permintaan', jenis: 'utama', dari: 'cr_dimas', lv: 28, syarat: ['w5'], hadiah: { exp: 460, alk: 950, btc: 1, item: { 'Patch Kit': 4 } },
      ringkas: 'Pasukan Botnet Bug berbaris di utara desa. Dimas, penjaga malam, yakin serangan besar akan datang.',
      tujuan: [{ t: 'bicara', npc: 'byte', txt: 'Susun pertahanan desa bersama Byte', teks: ['Sejuta permintaan per detik? Air mancur kita saja lag kalau tiga orang lewat bersamaan.'],
        kuis: { tanya: 'Banjir permintaan palsu datang dari ribuan perangkat berbeda. Pertahanan mana yang paling masuk akal?', pilih: ['Memblokir satu alamat IP', 'Membatasi laju permintaan dan menyaringnya sebelum sampai ke server', 'Mematikan desa'], benar: 1, salah: 'Kalau begitu warga sungguhan tetap tidak bisa masuk, atau penyerangnya tinggal pakai alamat lain.', tepat: 'Setuju. Rate limit, saring di depan, bagi bebannya. Bit kutugaskan menjaga tombolnya. ...Tidak, jangan Bit.' } },
      { t: 'kalah', jenis: ['bug'], n: 10, txt: 'Kurangi pasukan Botnet Bug' }, wilTujuan('jenderal', 'Kalahkan Jenderal Botnet di jalan menuju Citadel')],
      mulai: ['Aku sudah menghitungnya. Semalam 400 pasang mata. Malam ini aku berhenti menghitung di angka 9.000.', 'Itu bukan kawanan. Itu tentara. Kulkas, kamera, bel pintu warga, semuanya dibajak jadi prajurit. Dan ada satu yang memakai topi.', 'Byte paham jaringan, minta dia menyiapkan desa. Kamu kurangi pasukannya. Kalau barisannya bolong, jenderalnya akan maju sendiri.'],
      jalan: 'Byte di selatan desa. Botnet Bug ada di Hash Caverns dan SQL Swamp. Jenderalnya di jalan utara, dekat gerbang. Habisi pengawalnya dulu, baru dia bisa dilukai.',
      tamat: ['Mereka bubar. Bel pintu Mandor Make pulang sendiri dan minta maaf.', 'Itu pecahan keenam, kan? Lihat, kertas-kertasnya menyatu. Bergetar ke arah Kernel Citadel.', 'Semua yang menyakiti kita ditulis dari ruangan itu. Kalau kamu sudah siap, pergilah. Biar aku yang menjaga desa malam ini.'],
    },
    // ======== SAMPINGAN ========
    cr_pos2: {
      nama: 'Surat yang Terselip', dari: 'cr_pos', lv: 9, syarat: ['w1'], hadiah: { exp: 170, alk: 280, item: { 'ransum CPU': 2 } },
      ringkas: 'Lima surat selamat dari timbunan Baron Spam. Pinggang Pak Pos Paket belum pulih, jadi kamu yang mengantar.',
      tujuan: [
        { t: 'bicara', npc: 'proxy', txt: 'Antar surat ke Proxy', teks: ['Surat? Untukku? "Pelanggan yang terhormat, barang Anda kami kembalikan karena terlalu jujur." ...Ini pujian, kan?'] },
        { t: 'bicara', npc: 'bit', txt: 'Antar surat ke Bit', teks: ['Dari Nenek! "Jangan klik tautan dari orang tak dikenal, termasuk dari Nenek, sebelum kamu telepon Nenek." Nenek keren sekali.'] },
        { t: 'bicara', npc: 'mandor', txt: 'Antar surat ke Mandor Make', teks: ['Ini... balasan surat cintaku?! "Aku mau, asal rumahnya dibangun tanpa error." YO! Aku mulai compile sekarang!'] },
        { t: 'bicara', npc: 'kam_docy', txt: 'Antar surat ke Bu Docy', teks: ['Dari murid lamaku. "Berkat dokumentasi Ibu, saya akhirnya paham." Dua puluh tahun aku menunggu kalimat itu. Permisi, mataku kemasukan titik koma.'] },
        { t: 'bicara', npc: 'kerprof', txt: 'Antar surat ke Profesor Salt', teks: ['Dari Bu Warti untuk anaknya, mahasiswaku. "Ibu tidak marah soal ulang tahun. Pulanglah kalau sempat." Akan kusampaikan sekarang juga. Kuliahnya bisa menunggu.'] }],
      mulai: ['Dari semua sampah itu, lima surat selamat. Sudah telat berbulan-bulan, tapi surat tetap surat.', 'Pinggangku masih di-reboot. Kakimu muda. Tolong antarkan, ya?'],
      jalan: 'Proxy, Bit, dan Mandor Make di desa. Bu Docy di Kampung Open Source, Profesor Salt di Kerajaan Cipher.',
      tamat: ['Semuanya sampai? Mandor Make sampai MENARI? Aku harus lihat itu.', 'Orang bilang surat bisa diganti pesan kilat. Mungkin. Tapi tidak ada yang menyimpan pesan kilat di bawah bantal.'],
    },
    cr_mirror2: {
      nama: 'Asli atau Palsu', dari: 'cr_mirror', lv: 13, syarat: ['w2'], hadiah: { exp: 210, alk: 420, item: { 'Patch Kit': 2 } },
      ringkas: 'Sisa barang tiruan masih bercampur di toko Mbak Mirror. Bantu dia memilahnya dengan tiga pertanyaan.',
      tujuan: [
        { t: 'bicara', npc: 'cr_mirror', txt: 'Pilah tautan unduhan', teks: ['Barang pertama: brosur unduhan. Yang asli dibuat Kampung Open Source.'], kuis: { tanya: 'Alamat resminya kampung.dev. Unduhan mana yang asli?', pilih: ['kampung.dev.unduh-gratis.net', 'karnpung.dev/unduh', 'unduh.kampung.dev'], benar: 2, salah: 'Hm, waktu kubuka, tokoku minta nomor kartu. Coba baca dari belakang, dan eja pelan-pelan.', tepat: 'Yang ini berakhir di kampung.dev. Yang satu cuma menumpang di depan, yang satu lagi "rn" menyamar jadi "m". Licik!' } },
        { t: 'bicara', npc: 'cr_mirror', txt: 'Pilah surat tagihan', teks: ['Barang kedua: tiga surat, semuanya mengaku dari Notaris Rantai.'], kuis: { tanya: 'Surat mana yang paling mungkin asli?', pilih: ['"Sertifikat Anda habis bulan depan. Silakan datang ke kantor kami."', '"BALAS DALAM 10 MENIT atau toko Anda DITUTUP!"', '"Kirim password Anda untuk verifikasi."'], benar: 0, salah: 'Notarisnya tidak pernah meneriaki siapa pun. Dan dia benci password orang lain.', tepat: 'Iya. Tidak mendesak, tidak minta rahasia, dan menyuruh datang lewat jalur yang sudah kukenal.' } },
        { t: 'bicara', npc: 'cr_mirror', txt: 'Pilah pelanggan', teks: ['Terakhir... ada dua Bang Depen di depan toko. Dua-duanya mengaku asli.'], kuis: { tanya: 'Bagaimana cara memastikannya?', pilih: ['Pilih yang lebih ramah', 'Tanyakan sesuatu yang sudah disepakati berdua sebelumnya', 'Tanya nama lengkapnya'], benar: 1, salah: 'Dua-duanya bisa menjawab itu. Tiruannya bahkan lebih ramah.', tepat: 'Kutanya kata sandi kami: "reqeusts". Yang asli langsung pucat. Yang palsu bilang itu salah ketik.' } }],
      mulai: ['Raja Tiruan sudah pecah, tapi barang-barangnya masih di rakku. Mataku juling memilahnya.', 'Bantu aku tiga kali saja. Aku tunjukkan barangnya, kamu yang menentukan. Bicara lagi denganku kalau sudah siap.'],
      jalan: 'Bicara denganku untuk memilah barang berikutnya.',
      tamat: ['Selesai! Semua palsunya kubuang, dan aku tetap di sini. Berarti aku asli. LEGA SEKALI.'],
    },
    cr_john: {
      nama: 'Topi John', dari: 'john', lv: 15, syarat: ['john1', 'w1'], hadiah: { exp: 250, alk: 450, item: { 'exploit.py': 1 } },
      ringkas: 'John tidak pernah bercerita kenapa dia berdiri menunggu di alun-alun. Orang-orang lama di desa mungkin tahu.',
      tujuan: [
        { t: 'bicara', npc: 'sensei', txt: 'Tanya Sudo Sensei soal masa lalu John', teks: ['John? Dulu dia tidak sendirian. Partnernya bernama Jane. Dia yang menulis wordlist, John yang memecahkannya.', 'Waktu update kacau itu datang, Jane pergi ke utara mencari penyebabnya. Dia bilang: "Tunggu aku di alun-alun." Jadi John menunggu.'] },
        { t: 'bicara', npc: 'ani', txt: 'Minta Admin Ani membuka log lama', teks: ['Ini log terakhir Jane: menitipkan peti di Packet Plains, sebelah barat jalan utara. Setelah itu... namanya terhapus. Bukan logout. Dihapus.', 'Cari petinya. John berhak tahu isinya.'] },
        { t: 'temu', n: 1, txt: 'Temukan peti titipan Jane di Packet Plains', di: crTemuDi('topi') }],
      mulai: ['Kamu pernah bertanya kenapa aku berdiri di alun-alun? Tidak? Bagus. ...Sebenarnya, aku ingin ditanya.', 'Aku menunggu seseorang. Aku sudah lupa berapa lama, dan akhir-akhir ini aku mulai lupa wajahnya. Itu tidak wajar.', 'Tanyakan ke Sensei dan Ani. Aku... belum berani mendengar jawabannya sendiri.'],
      jalan: 'Tanya Sensei dan Ani dulu. Petinya di Packet Plains, sebelah barat jalan utara.',
      tamat: ['Topi ini... "Password-nya kuganti jadi nama kita." (Dia diam lama sekali.) j-o-h-n-d-a-n-j-a-n-e. Terbuka. Tentu saja terbuka.', 'Di dalamnya tertulis: "Kalau aku tidak kembali, jangan menunggu. Cari orang baru yang butuh bantuan, dan temani dia sampai utara."', 'Jadi selama ini aku sudah melakukannya tanpa tahu. Ayo. Kita punya janji di utara.'],
    },
    cr_tabel2: {
      nama: 'Rumah di Perut Buaya', dari: 'cr_tabel', lv: 21, syarat: ['w4'], hadiah: { exp: 320, alk: 600, item: { 'fragmen 0-day': 1 } },
      ringkas: 'Buaya itu memuntahkan barang warga ke seluruh rawa. Kumpulkan empat di antaranya untuk Bu Tabel.',
      tujuan: [{ t: 'temu', n: 4, txt: 'Kumpulkan barang warga di SQL Swamp', di: crTemuDi('barang') }],
      mulai: ['Rumah-rumah sudah kembali, tapi isinya tercecer ke mana-mana. Buaya itu tidak rapi kalau muntah.', 'Ada empat yang paling kami rindukan. Bukan yang mahal. Yang ada ceritanya.'],
      jalan: 'Empat barang tercecer di sepanjang SQL Swamp. Bentuknya tong kecil yang berkilau.',
      tamat: ['Sendok ini... rapat keluarga kami dimulai dari sendok ini. Terima kasih, Nak.', 'Buku warganya kutulis dua kali sekarang. Satu di sini, satu dititip di Kampung Open Source. Kalau ada buaya lagi, dia harus menelan dua tempat.'],
    },
    cr_kucing: {
      nama: 'Kucing Bernama Backup', dari: 'sensei', lv: 6, syarat: ['u4'], hadiah: { exp: 90, alk: 150 },
      ringkas: 'Kucing Sudo Sensei hilang. Dia punya 300 foto kucing itu, dan tidak satu pun menunjukkan arah perginya.',
      tujuan: [{ t: 'temu', n: 3, txt: 'Kejar kucing Sensei di sekitar desa' }],
      mulai: ['Gawat. Kucingku hilang. Namanya Backup. Ya, aku kehilangan Backup. Tidak, itu tidak lucu.', 'Terakhir terlihat di timur laut alun-alun. Dia suka kabur begitu didekati, jadi jangan menyerah pada kali pertama.'],
      jalan: 'Awalnya di timur laut alun-alun. Kalau dia kabur, perhatikan arah larinya.',
      tamat: ['BACKUP! Kamu pulang! Pelajaran hari ini: periksa Backup secara berkala, jangan cuma merasa punya.', 'Ini untukmu. Dan ini foto ke-301.'],
    },
    cr_dimas2: {
      nama: 'Ronda Malam', dari: 'cr_dimas', lv: 10, syarat: ['w1'], hadiah: { exp: 200, alk: 380, item: { 'ransum CPU': 3 } },
      ringkas: 'Dimas meronda sendirian sejak dunia ini dirilis. Temani dia menjaga sekitar desa selama malam hari.',
      tujuan: [{ t: 'ronda', n: 8, txt: 'Kalahkan malware di sekitar desa pada malam hari' }],
      mulai: ['Kamu masih bangun? Kebetulan. Malware lebih berani di malam hari, dan aku cuma satu orang dengan satu tongkat.', 'Kalahkan 8 malware di Localhost Village atau Packet Plains selama hari gelap. Jamnya ada di bawah minimap.'],
      jalan: 'Hanya dihitung saat malam, di desa atau Packet Plains. Kalau masih terang, urus kebunmu dulu.',
      tamat: ['Fajar. Tidak ada satu pun yang lolos ke desa.', 'Kamu tahu apa yang paling sepi dari jaga malam? Kalau kerjamu bagus, tidak ada yang pernah tahu. Terima kasih sudah tahu.'],
    },
  });
  // pemain yang sudah mengalahkan Bob mendengar penutup lain, karena pelakunya sudah diketahui
  const usai = {
    w1: ['Baron Spam tumbang? Kotak suratku KOSONG! Sudah lama sekali aku tidak melihat dasarnya.', 'Dan kertas ini... "Author: bob". Jadi selama ini dia yang mengirimiku brosur pelangsing. Dasar.'],
    w2: ['Dia pecah jadi serpihan cermin? Cantik juga. Kupajang satu, ya.', '"Author: bob". Peniru terbesar ternyata yang membuat para peniru. Masuk akal, sayangnya.'],
    w3: ['Sunyi... Kamu dengar? Tidak ada apa-apa! Itu suara terindah yang pernah kudengar!', 'Bob sudah pergi, tapi alat pencatatnya masih menyala sampai hari ini. Yang ditinggalkan orang jahat memang harus dibersihkan satu per satu.'],
    w4: ['Rumah birunya keluar! Agak berlendir, tapi utuh. Dan Pak Kolom ada di dalamnya, sedang makan siang.', 'Kata Author, akses si Bob sudah dicabut. Bagus. Tapi buayanya tetap lapar kalau tidak kamu datangi. Terima kasih, Nak.'],
    w5: ['Surat pertama yang sampai utuh! Isinya: "Bantuan sudah dikirim sejak bulan lalu. Kenapa kalian diam saja?" Aku mau menangis. Cepat.', 'Bob sudah lama pergi, dan kami masih saling curiga gara-gara dia. Mulai hari ini tidak lagi.'],
    w6: ['Mereka bubar. Bel pintu Mandor Make pulang sendiri dan minta maaf.', 'Itu pecahan terakhir, kan? Sekarang riwayat dunia ini lengkap lagi. Semua lubangnya sudah kita tahu.', 'Malam ini aku tidur, ROOT. Untuk pertama kalinya sejak rilis.'],
  };
  for (const id in usai) { const awal = MISI[id].tamat; Object.defineProperty(MISI[id], 'tamat', { get: () => G.flags.bobDown ? usai[id] : awal }); }
  MISI.u12.syarat = ['u11', ...WIL_ID.map(k => WIL[k].misi)];
});
EXT.on('kill', m => { if (W === OW && (G.night || 0) > .5) { const r = misiRegion(m); if (r === 0 || r === 1) misiHitung('ronda', () => true); } });

// ---------------- EASTER EGG ----------------
const EGG = { konami: 'Kode Lama', sensei: 'Sepuluh Kali', bebek: 'Rubber Duck', makam: 'Makam Fitur', caesar: 'Pesan Bergeser', sudo: 'Kata Ajaib', tengah: 'NPC 404', dev: 'Ruang Developer' };
const eggN = () => Object.keys(EGG).filter(k => G.flags['egg_' + k]).length;
function egg(k) {
  if (G.flags['egg_' + k]) return; G.flags['egg_' + k] = true; const n = eggN(), N = Object.keys(EGG).length;
  addCoin('alk', 100); chime(); toast(`Rahasia ditemukan: ${EGG[k]}`, `${n} dari ${N} · +100 ALK` + (n === N - 1 && k !== 'dev' ? ' · Terminal tua di Packet Plains timur berkedip...' : ''), 4500);
  if (W === OW) buildInter();
}
const eggDev = () => eggN() - (G.flags.egg_dev ? 1 : 0) >= Object.keys(EGG).length - 1;
// 1) kode Konami saat bermain
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA']; let konamiI = 0;
EXT.on('key', code => {
  if (G.mode !== 'play') { konamiI = 0; return; }
  konamiI = code === KONAMI[konamiI] ? konamiI + 1 : code !== KONAMI[0] ? 0 : konamiI === 2 ? 2 : 1;
  if (konamiI < KONAMI.length) return;
  konamiI = 0; G.hp = maxHP(); G.cpu = maxCPU(); updateBars(); G.shake = .3;
  dialog([{ who: 'SYSTEM', text: '> kode lama terdeteksi\n> menambahkan 30 nyawa... GAGAL\n> game ini tidak punya sistem nyawa' }, { who: 'SYSTEM', text: 'Tapi niatmu dihargai. Integrity dan CPU dipulihkan penuh.' }], () => egg('konami')); return true;
});
// 2) Sudo Sensei diajak bicara 10 kali berturut-turut
let eggBicara = 0;
EXT.on('npc', id => {
  if (id !== 'sensei') { eggBicara = 0; return false; }
  if (!G.flags.tutBox || misiTanda('sensei')) return false;
  if (++eggBicara < 10) return false;
  eggBicara = 0;
  dialog(['Hohoho. Ada yang bisa ku... kamu lagi.', 'Sepuluh kali. Kamu bicara denganku SEPULUH KALI. Di dunia nyata, ini namanya brute force, dan akunmu sudah kukunci dari kali kelima.', 'Baiklah, kamu menang. Rahasianya: aku sebenarnya tidak botak. Rambutku cuma belum di-render.'].map(text => ({ who: 'Sudo Sensei', text })), () => egg('sensei')); return true;
});
// 3) bebek kampung: cerita ke bebek karet
function eggBebek() {
  const jawab = ['"Kwek." (Rubber menatapmu. Tiba-tiba kamu sadar: kamu belum menyimpan file-nya.)', '"Kwek kwek." (Ducky memiringkan kepala. Kamu sadar pesan error-nya sudah menyebut nomor barisnya dari tadi.)', '"..." (Debug berkedip pelan. Kamu sadar belum makan sejak pagi. Itu bug-nya.)'];
  dialog([{ who: 'Bebek Kampung', text: 'Tiga bebek berhenti berenang dan menatapmu dengan penuh perhatian. Mau cerita apa?', choices: ['Kodeku sudah benar tapi hasilnya salah', 'Muncul error dan aku panik', 'Aku lelah'], choose: i => say(['Rubber', 'Ducky', 'Debug'][i], jawab[i], () => egg('bebek')) }]);
}
// 4) makam fitur yang tidak jadi dirilis
const EGG_MAKAM = ['MODE MULTIPLAYER\n"Lahir di papan tulis, wafat di estimasi waktu."\nDi bawahnya ada bunga dan tiket yang masih berstatus In Progress.', 'SISTEM MEMANCING\n"Semua game harus punya memancing," katanya.\nAda joran kecil tertancap di tanah. Mang Pull pernah ke sini.', 'TOMBOL "PERBAIKI SEMUA BUG"\n"Ditekan sekali. Kami tidak membicarakannya lagi."'];
function eggMakam(i) { G.flags['mk' + i] = true; say('Makam Fitur', EGG_MAKAM[i], () => { if ([0, 1, 2].every(k => G.flags['mk' + k])) egg('makam'); }); }
// 5) prasasti sandi Caesar
function eggCaesar() {
  const asli = 'KATA AJAIBNYA TOLONG', tulis = kerGeser(asli, 3);
  if (G.flags.egg_caesar) return say('Prasasti Tua', `${tulis}\nDigeser mundur 3 huruf: "${asli}".`);
  const J = [5, 3, 13].map(k => [k, kerGeser(tulis, -k)]);
  dialog([{ who: 'Prasasti Tua', text: `Hurufnya menyala biru:\n"${tulis}"\nDi kaki batu terukir tiga anak tangga.` }, { who: 'Prasasti Tua', text: 'Geser mundur berapa huruf?', choices: [...J.map(q => `Mundur ${q[0]}`), 'Biarkan'], choose: i => { if (!J[i]) return; say('Prasasti Tua', `"${J[i][1]}"` + (J[i][0] === 3 ? '\nTerbaca! Entah siapa yang perlu mendengarnya.' : '\nTidak masuk akal. Bu Caesar di kerajaan pasti tertawa.'), () => { if (J[i][0] === 3) egg('caesar'); }); } }]);
}
// 6) terminal tua yang gampang tersinggung
function eggTua() {
  if (eggDev()) return dialog([{ who: 'Terminal Tua', text: '> semua rahasia ditemukan\n> /home/developer: akses dibuka\nBaiklah. Masuk. Lepas sepatumu.', choices: ['Masuk', 'Nanti'], choose: i => { if (!i) devMasuk(); } }]);
  if (G.flags.egg_sudo) return say('Terminal Tua', `> halo lagi, orang sopan\n> rahasia ditemukan: ${eggN()}/${Object.keys(EGG).length}\n> kembali kalau tinggal satu yang tersisa`);
  const marah = ['> sudo: permintaan ditolak.\n> Kamu pikir kamu siapa? ROOT?', '> sudo sudo: menyuruh dua kali tidak membuatnya dua kali lebih sopan.\n> Kejadian ini akan dilaporkan. Ke siapa? Ke diriku sendiri. Aku kecewa.'];
  dialog([{ who: 'Terminal Tua', text: 'Layar oranye tua menyala dengan malas.\nguest@kuno:~$ _', choices: ['sudo buka', 'sudo sudo buka', 'tolong buka'], choose: i => i < 2 ? say('Terminal Tua', marah[i]) : say('Terminal Tua', '> ...\n> Empat puluh tahun. Baru kamu yang bilang "tolong".\n> (Ada bunyi klik kecil. Kursornya berkedip lebih hangat.)', () => egg('sudo')) }]);
}
// 7) tengah malam (00:00-02:00) di air mancur desa
const eggMalam = () => cuHour() < 2, EGG_HANTU = [VIL.x + 1.5, VIL.y + 1.6];
function eggHantu() {
  dialog([{ who: 'NPC_404', text: 'Halo! Namaku [undefined]. Selamat datang di [object Object].' }, { who: 'NPC_404', text: 'Aku karakter tes pertama di dunia ini. Harusnya aku dihapus sebelum rilis, tapi ada yang lupa. Jadi aku keluar saat sepi.' }, { who: 'NPC_404', text: 'Jangan bilang siapa-siapa, ya. Kalau ada yang bertanya, bilang saja: "di komputerku tidak muncul."' }], () => egg('tengah'));
}
// 8) ruang developer
const DEV_D = { id: 'crdev', x: 0, y: 0, name: 'Ruang Developer', lv: [0, 0] };
function genDev() {
  const w0 = 44, h0 = 40, N = w0 * h0, w = 13, h = 9, rx = 15, ry = 16, at = (x, y) => y * w0 + x, tile = new Uint8Array(N).fill(T.DWALL1), solid = new Uint8Array(N).fill(1), objects = [];
  for (let y = ry; y < ry + h; y++) for (let x = rx; x < rx + w; x++) { tile[at(x, y)] = T.METAL; solid[at(x, y)] = 0; }
  const put = (type, x, y, fw = 1, o = {}) => { objects.push({ type, x: rx + x, y: ry + y, fw, fh: 1, v: 0, ...o }); for (let i = 0; i < fw; i++) solid[at(rx + x + i, ry + y)] = 1; };
  put('cr_papan', 1, 0, 3); put('cr_meja', 5, 1, 3); put('cr_server', 10, 0, 1, { anim: 4, light: 'green', lh: 20 }); put('cr_server', 11, 0, 1, { anim: 4, light: 'cyan', lh: 20 }); put('cr_kasur', 0, 5, 2);
  return { w: w0, h: h0, home: 9, takhta: true, dev: true, bake: devBake, room: { x: rx, y: ry, w, h }, theme: { region: 0, dark: .18, light: 'yel', col: C.lg, sub: 'Ruang Developer' }, door: [rx + 6, ry + h - 1],
    tile, solid, reg: new Uint8Array(N), pathM: new Uint8Array(N), occ: new Uint8Array(N), objects, npcs: [], boxes: [], signs: [], kiosks: [], doors: [], mons: [], centers: [], decos: [] };
}
function devBake(w) {
  const g = mkCanvas(w.w * TS, w.h * TS), c = g.getContext('2d'), { x, y, w: rw, h: rh } = w.room, X = x * TS, Y = y * TS, PW = rw * TS, PH = rh * TS, R = (a, b, ww, hh, col) => { c.fillStyle = col; c.fillRect(a, b, ww, hh); };
  R(0, 0, g.width, g.height, '#07070d'); R(X - 8, Y - 44, PW + 16, PH + 52, '#1a1c2c'); R(X, Y - 38, PW, 38, '#333c57'); R(X, Y - 38, PW, 3, '#566c86'); R(X, Y - 5, PW, 5, '#262b44');
  for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) if ((i * 7 + j * 5) % 4) R(X + 88 + (i % 7) * 9, Y - 33 + j * 7 + (i > 6 ? 3 : 0), 3 + (i * 3 + j) % 6, 1, [C.g, C.dg, C.gr][(i + j) % 3]); // kode di dinding
  for (let j = 0; j < rh; j++) for (let i = 0; i < rw * 2; i++) R(X + i * 8, Y + j * 16, 8, 16, ['#6b4836', '#785240', '#735040', '#624232'][(i * 3 + j * 5 + (i ^ j)) % 4]);
  for (let j = 0; j <= rh * 2; j++) R(X, Y + j * 8, PW, 1, '#4e3226');
  R(X + 64, Y + 52, 84, 48, '#3b2a5c'); R(X + 66, Y + 54, 80, 44, '#5d3a8a'); R(X + 70, Y + 58, 72, 36, '#6e489e'); for (let i = 0; i < 5; i++) { R(X + 96 + i * 2, Y + 72 - i * 2, 2, 2, C.y); R(X + 96 + i * 2, Y + 72 + i * 2, 2, 2, C.y); } R(X + 112, Y + 80, 10, 2, C.y); // karpet bergambar prompt
  const [dx, dy] = w.door; R(dx * TS - 4, dy * TS + 13, 24, 10, '#ffe6a8'); w.ground = g;
}
function devMasuk() {
  DEV_D.x = CR_AT.tua[0]; DEV_D.y = CR_AT.tua[1]; const N = genDev(); MW = N.w; MH = N.h; bakeWorld(N); G.dun = DEV_D; switchWorld(N);
  G.p.x = N.door[0] * TS + 8; G.p.y = N.door[1] * TS + 6; G.p.dir = 'up'; G.p.inv = 1; G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2; G.dark = N.theme.dark;
  banner('RUANG DEVELOPER', '/home/developer · jangan sentuh kopinya', C.lg); $('regName').textContent = 'Ruang Developer'; $('regName').style.color = C.lg; $('regLv').textContent = 'Rahasia';
}
const DEV_BENDA = [
  ['cr_meja', 'Periksa', () => dialog([{ who: 'Meja Developer', text: 'Dua monitor, satu kopi dingin, 47 tab terbuka. Tab pertama: "cara keluar dari vim".' }, { who: 'Meja Developer', text: 'Di layar ada catatan:\n// TODO: tulis akhir yang bahagia\n// catatan: jangan lupa mereka bisa membaca ini' }, { who: 'Meja Developer', text: G.flags.bobDown ? 'Baris terakhir baru ditambahkan:\n// DONE. Terima kasih sudah bermain sampai ke sini.' : 'Kursornya berkedip, menunggu kalimat berikutnya.' }], () => { const b = !G.flags.egg_dev; egg('dev'); if (b) addCoin('btc', 2); })],
  ['cr_papan', 'Baca', () => say('Papan Tulis', 'RENCANA:\n1. bikin game kecil (seminggu)\n2. tambah satu fitur lagi\n3. ulangi nomor 2')],
  ['cr_kasur', 'Periksa', () => say('Kasur', 'Masih rapi. Kelihatannya jarang dipakai.')],
  ['cr_server', 'Dengar', () => say('Rak Server', 'Berdengung pelan. Ada stiker: "Dunia ada di dalam sini. Jangan dicabut untuk mengecas HP."')],
];

// ---------------- INTERAKSI & GAMBAR ----------------
EXT.on('inter', I => {
  if (W.dev) { for (const [t, label, fn] of DEV_BENDA) { const o = W.objects.find(o => o.type === t); I.push({ kind: 'cr', x: (o.x + o.fw / 2) * TS, y: o.y * TS + 14, label, r: 26, fn }); } return; }
  if (W !== OW) return;
  const A = (k, label, fn) => { const [x, y] = crPx(k); I.push({ kind: 'cr', x, y, label, fn }); };
  for (const i of [0, 1, 2]) A('nisan' + i, 'Baca', () => eggMakam(i)); A('prasasti', 'Baca', eggCaesar); A('tua', 'Periksa', eggTua);
  I.push({ kind: 'cr', get x() { return eggMalam() ? EGG_HANTU[0] * TS : -1e6; }, y: EGG_HANTU[1] * TS, label: '???', r: 26, fn: eggHantu });
  const bebek = i => { const a = G.t * .22 + i * .5; return [(i < 2 ? 11.5 : 12) * TS + Math.cos(a) * (i < 2 ? 54 : 40), (i < 2 ? 178 : 190.5) * TS + Math.sin(a) * 14 + i * 5]; }; // sama dengan gerak bebek di kampung.js
  for (const i of [0, 1, 2]) I.push({ kind: 'cr', get x() { return bebek(i)[0]; }, get y() { return bebek(i)[1]; }, label: 'Curhat', r: 52, fn: eggBebek });
  for (const k in CR_TEMU) for (const i of crTemuSisa(k)) A(k + i, CR_TEMU[k].label, () => crTemuAmbil(k, i));
});
let crSig = '';
EXT.on('update', () => { // titik barang muncul begitu misinya diterima
  if (G.mode === 'title' || W !== OW) return;
  const s = Object.keys(CR_TEMU).map(k => crTemuSisa(k).join('')).join('|'); if (s !== crSig) { crSig = s; buildInter(); }
});
EXT.on('gambar', (L, lights, b, cx, cy) => {
  if (W !== OW) return;
  const lihat = (x, y) => x > cx - 40 && x < cx + VW + 40 && y > cy - 20 && y < cy + VH + 60;
  for (const k in CR_TEMU) for (const i of crTemuSisa(k)) {
    const [x, y] = crPx(k + i); if (!lihat(x, y)) continue; const im = CR_TEMU[k].img(), hop = k === 'kucing' ? 0 : Math.round(Math.abs(Math.sin(G.t * 3)) * 2);
    L.push({ y, f: () => { shadow(x - cx, y - cy, 12); b.drawImage(im, Math.round(x - im.width / 2 - cx), Math.round(y - im.height + 2 - hop - cy)); if (Math.floor(G.t * 3) % 3 === 0) { b.fillStyle = C.w; b.fillRect(Math.round(x + 5 - cx), Math.round(y - im.height + 2 - cy), 2, 2); } } }); lights.push([x, y - 8, 'yel']);
  }
  if (eggMalam() && lihat(EGG_HANTU[0] * TS, EGG_HANTU[1] * TS)) { // karakter tes: tembus pandang dan sering glitch
    const x = Math.round(EGG_HANTU[0] * TS - cx), y = Math.round(EGG_HANTU[1] * TS - cy), im = SPR.npcF.bit[Math.floor(G.t * 1.6) % 2], g = Math.floor(G.t * 9) % 13 === 0 ? 3 : 0;
    L.push({ y: EGG_HANTU[1] * TS, f: () => { b.globalAlpha = .45 + Math.sin(G.t * 5) * .15; b.drawImage(im, 0, 0, 24, 14, x - 12 + g, y - 28, 24, 14); b.drawImage(im, 0, 14, 24, 16, x - 12 - g, y - 14, 24, 16); b.globalAlpha = 1; } }); lights.push([x + cx, y + cy - 12, 'vio']);
  }
});
