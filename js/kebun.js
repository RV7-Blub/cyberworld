'use strict';
// ============================================================
//  CYBERWORLD - kebun.js
//  Bertani di wilayah rumah pemain: cangkul, biji, pengairan (gembor, sumur, sprinkler),
//  pupuk, dan panen. Alat & biji dijual Mandor Make di tab TANI.
//  Dimuat setelah rumah.js dan sebelum game.js: isi fungsinya baru memakai G, W, ITEMS, dst. saat dipanggil.
// ============================================================

// ---------------- DATA ----------------
// t = lama tumbuh (detik waktu main, selama tanahnya basah). hp / cpu = efek saat dimakan.
const CROPS = {
  'Kentang Chip': { icon: 'c_kentang', seed: 'Biji Kentang', sIcon: 's_kentang', t: 180, n: [2, 3], price: 12, seedPrice: 15, hp: 15, cpu: 0, col: '#d3a56f', desc: 'Kentang yang tumbuh sudah berbentuk chip. Sayangnya bukan chip silikon.' },
  'Tomat Token': { icon: 'c_tomat', seed: 'Biji Tomat', sIcon: 's_tomat', t: 300, n: [2, 4], price: 18, seedPrice: 25, hp: 35, cpu: 0, col: C.r, desc: 'Tomat merah segar. Token-nya tidak pernah kedaluwarsa, tomatnya iya.' },
  'Cabai Overclock': { icon: 'c_cabai', seed: 'Biji Cabai', sIcon: 's_cabai', t: 420, n: [2, 4], price: 26, seedPrice: 40, hp: 0, cpu: 35, col: C.o, desc: 'Pedasnya menaikkan clock speed. Siapkan pendingin.' },
  'Padi Paket': { icon: 'c_padi', seed: 'Biji Padi', sIcon: 's_padi', t: 240, n: [3, 4], price: 9, seedPrice: 18, hp: 5, cpu: 0, col: '#f0c850', desc: 'Tiap bulirnya satu paket data. Bisa dimakan mentah, tapi untuk apa?' },
  'Wortel Vektor': { icon: 'c_wortel', seed: 'Biji Wortel', sIcon: 's_wortel', t: 240, n: [2, 3], price: 15, seedPrice: 22, hp: 10, cpu: 15, col: '#f08030', desc: 'Punya panjang dan arah. Baik untuk mata, apalagi yang menatap layar semalaman.' },
  'Jagung Kernel': { icon: 'c_jagung', seed: 'Biji Jagung', sIcon: 's_jagung', t: 600, n: [3, 4], price: 38, seedPrice: 70, hp: 40, cpu: 40, col: C.y, desc: 'Satu tongkol berisi ratusan kernel, semuanya stabil.' },
};
const CROP_SEED = Object.fromEntries(Object.entries(CROPS).map(([n, c]) => [c.seed, n]));
const PUPUK = {
  'Kompos': { icon: 'f_kompos', price: 20, rate: 1.5, mul: 1, col: C.lbr, desc: 'Pupuk dari daun kering dan log lama yang sudah dirotasi.\nTanaman di petak itu tumbuh 1,5x lebih cepat sampai dipanen.' },
  'Pupuk NPK': { icon: 'f_npk', price: 60, rate: 1, mul: 2, col: C.c, desc: 'Nitrogen, Fosfor, Kalium. Bukan NPM, jadi tanpa node_modules.\nHasil panen di petak itu 2x lipat.' },
};
const ZONE = 6; // luas wilayah kebun: petak ke segala arah dari rumah
const POND_MAX = 12, POND_ROCK = 5, POND_R = 2; // kolam: jumlah petak maksimal, Batu per petak, jangkauan air
const WET = 120, CAN_MAX = 10, REACH = 40; // lama basah (detik), isi gembor, jangkauan alat (pixel)
const minTxt = s => s < 60 ? `${Math.max(1, Math.ceil(s))} dtk` : `${Math.ceil(s / 60)} mnt`;

const FARM_GEAR = {
  'Cangkul': { icon: 'hoe', type: 'alat', cpu: 2, cd: .4, kind: 'farm', job: 'hoe' },
  'Gembor': { icon: 'can', type: 'alat', cpu: 0, cd: .35, kind: 'farm', job: 'water' },
  'Sekop': { icon: 'shovel', type: 'alat', cpu: 3, cd: .4, kind: 'farm', job: 'dig', once: true },
  'Sprinkler': { icon: 'sprinkler', type: 'alat', cpu: 0, cd: .4, kind: 'farm', job: 'sprinkler', stack: true },
};
Object.assign(MAT_ITEMS, {
  'Cangkul': { icon: 'hoe', type: 'Alat tani · item hotbar', desc: 'Menggemburkan tanah di wilayah rumahmu supaya bisa ditanami.\nDipakai ke sprinkler untuk mengambilnya lagi. Dijual Mandor Make.' },
  'Gembor': { icon: 'can', type: 'Alat tani · item hotbar', desc: `Menyiram petak kebun. Sekali siram basah ${WET / 60} menit, isinya cukup untuk ${CAN_MAX} siraman.\nIsi ulang di sumur rumahmu, kolam, air mancur desa, atau tepi sungai.` },
  'Sekop': { icon: 'shovel', type: 'Alat tani · item hotbar', desc: `Menggali kolam kecil, ${POND_ROCK} Batu per petak untuk tepinya, maksimal ${POND_MAX} petak.\nPetak kebun dalam jarak ${POND_R} blok dari air selalu basah. Pakai ke kolam untuk menimbunnya lagi (batunya kembali).` },
  'Sprinkler': { icon: 'sprinkler', type: 'Alat tani · item hotbar', desc: 'Menyiram otomatis 8 petak di sekelilingnya, terus-menerus, dan tidak menghalangi jalan.\nTaruh di petak kosong di wilayah rumahmu. Ambil lagi dengan Cangkul.' },
});
for (const n in CROPS) {
  const c = CROPS[n], eff = [c.hp && `${c.hp} Integrity`, c.cpu && `${c.cpu} CPU`].filter(Boolean).join(' dan ');
  FARM_GEAR[c.seed] = { icon: c.sIcon, type: 'alat', cpu: 0, cd: .25, kind: 'farm', job: 'seed', stack: true };
  MAT_ITEMS[c.seed] = { icon: c.sIcon, type: 'Biji · item hotbar', desc: `Tanam di petak yang sudah dicangkul, lalu siram.\nPanen ${n} dalam ${c.t / 60} menit kalau tanahnya selalu basah.` };
  MAT_ITEMS[n] = { icon: c.icon, type: 'Hasil panen', act: 'Makan', desc: `${c.desc}\nMemulihkan ${eff}. Bisa dijual ke Mandor Make.`, use: () => eatCrop(n) };
}
for (const n in PUPUK) {
  FARM_GEAR[n] = { icon: PUPUK[n].icon, type: 'alat', cpu: 0, cd: .3, kind: 'farm', job: 'fert', stack: true };
  MAT_ITEMS[n] = { icon: PUPUK[n].icon, type: 'Pupuk · item hotbar', desc: PUPUK[n].desc + '\nSatu petak hanya bisa memakai satu jenis pupuk sampai dipanen.' };
}
MANDOR_SHOP.farm = [
  { item: 'Cangkul', price: 120, cur: 'alk' }, { item: 'Gembor', price: 120, cur: 'alk' }, { item: 'Sekop', price: 150, cur: 'alk' },
  ...Object.values(CROPS).map(c => ({ item: c.seed, price: c.seedPrice, cur: 'alk' })),
  ...Object.keys(PUPUK).map(n => ({ item: n, price: PUPUK[n].price, cur: 'alk' })),
  { item: 'Sprinkler', price: 300, cur: 'alk' },
];
MANDOR_SHOP.sell.push(...Object.keys(CROPS).map(n => ({ item: n, price: CROPS[n].price, cur: 'alk' })));

function eatCrop(n) {
  const c = CROPS[n];
  if (!(c.hp && G.hp < maxHP()) && !(c.cpu && G.cpu < maxCPU())) { toast(c.hp && c.cpu ? 'Integrity dan CPU sudah penuh' : c.hp ? 'Integrity sudah penuh' : 'CPU sudah penuh'); return false; }
  if (c.hp) { G.hp = Math.min(maxHP(), G.hp + c.hp); floatText(G.p.x, G.p.y - 34, `+${c.hp}`, C.lg); }
  if (c.cpu) { G.cpu = Math.min(maxCPU(), G.cpu + c.cpu); floatText(G.p.x, G.p.y - 46, `+${c.cpu} CPU`, C.c); }
  return true;
}

// ---------------- GAMBAR ----------------
function farmSprites() {
  const I = SPR.item, L = LEAF[0], handle = R => { for (let i = 0; i < 10; i++) { R(2 + i, 12 - i, 2, 2, C.br); R(2 + i, 12 - i, 1, 1, C.lbr); } };
  I.hoe = spr(16, 16, R => { handle(R); R(6, 1, 7, 2, C.lgr); R(5, 2, 3, 4, C.lgr); R(6, 1, 6, 1, C.w); R(5, 5, 3, 1, C.w); R(11, 2, 2, 2, C.gr); });
  I.shovel = spr(16, 16, R => { handle(R); R(10, 1, 4, 5, C.lgr); R(9, 2, 5, 3, C.lgr); R(11, 0, 4, 3, C.lgr); R(10, 1, 3, 1, C.w); R(9, 2, 1, 2, C.w); R(13, 3, 1, 3, C.gr); R(11, 5, 2, 1, C.gr); });
  I.hammer = spr(16, 16, R => { handle(R); R(8, 0, 4, 3, C.lgr); R(10, 2, 4, 3, C.lgr); R(12, 4, 3, 3, C.gr); R(8, 0, 3, 1, C.w); });
  I.can = spr(16, 16, R => { R(4, 6, 8, 8, C.b); R(4, 6, 8, 1, C.c); R(4, 7, 2, 6, C.lb); R(10, 7, 2, 7, C.db); R(12, 9, 2, 2, C.b); R(13, 7, 2, 3, C.b); R(13, 5, 3, 2, C.lgr); R(5, 2, 6, 1, C.lgr); R(4, 3, 1, 3, C.lgr); R(11, 3, 1, 3, C.lgr); });
  I.sprinkler = spr(16, 16, R => { R(7, 6, 2, 7, C.lgr); R(4, 12, 8, 2, C.gr); R(3, 4, 10, 2, C.b); R(3, 4, 10, 1, C.lb); R(7, 2, 2, 2, C.y); R(1, 2, 1, 1, C.c); R(14, 2, 1, 1, C.c); R(2, 7, 1, 2, C.c); R(13, 7, 1, 2, C.c); });
  I.f_kompos = spr(16, 16, R => { R(3, 5, 10, 9, C.br); R(3, 5, 10, 1, C.lbr); R(4, 3, 8, 2, C.dbr); R(5, 2, 3, 2, L[3]); R(9, 1, 2, 3, L[4]); R(6, 8, 4, 3, L[3]); R(7, 7, 2, 5, L[4]); });
  I.f_npk = spr(16, 16, R => { R(3, 3, 10, 11, C.w); R(3, 3, 10, 2, C.lb); R(11, 5, 2, 9, C.lgr); R(4, 8, 2, 4, C.lg); R(7, 8, 2, 4, C.o); R(10, 8, 2, 4, C.vio); R(4, 2, 8, 1, C.lgr); });
  I.c_kentang = art(16, 16, A => { const K = ramp5('#c4925a'); A.ell(10, 7, 5, 4, K, { rot: .5 }); A.ell(6.5, 10, 5.5, 4, K, { rot: -.2 }); A.p(5, 8, 4, 4, '#e0a92e'); A.p(5, 8, 3, 1, '#fff0a8'); A.p(6, 9, 2, 2, '#7a5316'); for (const [x, y] of [[4, 9], [9, 9], [4, 11], [9, 11]]) A.p(x, y, 1, 1, '#ffd866'); A.on(12, 5, 1, 1, K[0]); A.on(9, 5, 1, 1, K[1]); });
  I.c_tomat = art(16, 16, A => { A.ell(8, 9.5, 6.5, 5.5, ramp5('#d8353c')); A.on(4, 7, 2, 2, '#ffc4b4'); A.on(6, 6, 1, 1, '#ffc4b4'); A.p(8, 2, 1, 3, L[1]); for (const [x, y, w] of [[5, 5, 7], [3, 6, 2], [12, 6, 2], [7, 6, 3], [8, 7, 1]]) A.p(x, y, w, 1, L[3]); A.p(6, 4, 5, 1, L[4]); });
  I.c_cabai = art(16, 16, A => { A.limb([[10, 4], [10, 8], [7, 12], [2, 13]], 2.9, .7, ramp5('#e03a2c')); A.on(9, 5, 1, 4, '#ffc49a'); A.on(3, 13, 2, 1, C.o); A.ell(10, 3.6, 3, 1.5, ramp5(L[3])); A.limb([[10, 3], [12, 1]], .9, .8, ramp5(L[2])); });
  I.c_jagung = art(16, 16, A => { const J = ramp5('#f0b52c'); A.ell(8, 6.5, 3.6, 5.8, J); for (let y = 2; y < 12; y += 2) for (let x = 5; x < 12; x += 2) A.on(x, y, 1, 1, J[1]); A.on(6, 3, 1, 5, '#fff3b0'); A.poly([[3, 6], [8, 14], [7, 15], [4, 13]], ramp5(L[3])); A.poly([[13, 6], [8, 14], [9, 15], [12, 13]], ramp5(L[2])); A.p(7, 1, 1, 1, '#a5562e'); A.p(9, 0, 1, 1, '#a5562e'); });
  for (const n in CROPS) { const c = CROPS[n]; I[c.sIcon] = spr(16, 16, R => { R(3, 4, 10, 10, '#c9ab7c'); R(4, 2, 8, 2, '#a5835a'); R(3, 4, 10, 1, '#ecd8ae'); R(11, 5, 2, 9, '#a5835a'); R(5, 7, 6, 5, c.col); R(5, 7, 6, 1, C.w); R(7, 9, 1, 2, C.dbr); R(9, 8, 1, 2, C.dbr); }); }

  // ---- tanaman: 5 tahap (tunas, muda, besar, berbunga, siap panen). Kanvas 30x44, tanah di y = 41 ----
  const GY = 41, QX = .74, QY = .72;
  // rancangan digambar besar lalu dirapatkan ke pangkalnya, supaya tanaman di petak bersebelahan tidak saling menutupi
  const plant = fn => art(30, 44, A => {
    const X = x => 15 + (x - 15) * QX, Y = y => GY - (GY - y) * QY;
    fn({ ell: (x, y, a, b, rp, o) => A.ell(X(x), Y(y), a * .8, b * .84, rp, o), limb: (P, a, b, rp) => A.limb(P.map(([x, y]) => [X(x), Y(y)]), a * .84, Math.max(.5, b * .84), rp), poly: (P, rp) => A.poly(P.map(([x, y]) => [X(x), Y(y)]), rp),
      box: (x, y, w, h, rp) => A.box(Math.round(X(x)), Y(y), w, h * QY, rp), p: (x, y, w, h, c) => A.p(X(x), Y(y), w, h, c), on: (x, y, w, h, c) => A.on(X(x), Y(y), w, h, c), ln: (a, b, c, d, k) => A.ln(X(a), Y(b), X(c), Y(d), k) });
  });
  const leaf = (A, x, y, deg, len, w, rp) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); A.ell(x + c * len / 2, y + s * len / 2, len / 2, w, rp, { rot: a }); for (let i = 1; i < len - 1; i += 2) A.on(x + c * i, y + s * i, 1, 1, rp[1]); };
  // semak: baris daun dari atas ke bawah, daun terbawah paling depan
  const bushy = (A, rp, o) => { for (let r = o.rows - 1; r >= 0; r--) { const y = o.y - r * o.gap, half = o.half * (1 - r / (o.rows + .6) * .7), n = Math.max(2, Math.round(half / 2.1)); for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : (i / (n - 1) * 2 - 1) * (r % 2 ? .82 : 1); leaf(A, 15 + t * half * .55, y + Math.abs(t) * 1.5, -90 + t * o.fan, o.len, o.w, rp); } } };
  const kentang = s => plant(A => {
    const D = ramp5('#3c8f4c'), V = ramp5('#7a5a78'), K = ramp5('#c4925a');
    if (!s) { A.limb([[15, GY], [15, 37]], 1.3, 1, V); leaf(A, 15, 38, -155, 6, 2.2, D); leaf(A, 15, 38, -25, 6, 2.2, D); leaf(A, 15, 38, -90, 5, 2, D); return; }
    for (const d of [-4, 0, 4]) A.limb([[15 + d * .3, GY], [15 + d, GY - 5 - s * 2]], 1.1, .8, V);
    bushy(A, D, [0, { rows: 2, y: 38, gap: 4, half: 7, fan: 68, len: 6, w: 2.3 }, { rows: 3, y: 38, gap: 4, half: 10, fan: 72, len: 7, w: 2.6 }, { rows: 4, y: 38, gap: 3.8, half: 11, fan: 74, len: 7, w: 2.7 }, { rows: 4, y: 37, gap: 3.8, half: 11.5, fan: 76, len: 7, w: 2.7 }][s]);
    if (s === 3) for (const [x, y] of [[9, 22], [15, 18], [21, 23]]) { A.p(x, y, 2, 2, '#a884c8'); A.p(x, y, 1, 1, '#e4d0f4'); }
    if (s === 4) {
      for (const [x, y] of [[8, 22], [15, 17], [22, 22], [13, 26]]) { A.p(x - 2, y, 5, 1, '#e9dcf6'); A.p(x, y - 2, 1, 5, '#e9dcf6'); A.p(x - 1, y - 1, 3, 3, '#ffffff'); A.p(x - 2, y + 1, 1, 1, '#a884c8'); A.p(x + 2, y + 1, 1, 1, '#a884c8'); A.p(x, y, 1, 1, '#f5b731'); }
      for (const [x, y, r] of [[22, 39, .3], [7, 39, -.3], [14.5, 40.2, 0]]) { A.ell(x, y, 4, 2.9, K, { rot: r }); A.on(x - 1, y, 1, 1, K[1]); A.on(x + 2, y + 1, 1, 1, K[1]); A.on(x - 2, y - 2, 2, 1, K[4]); }
    }
  });
  const tomat = s => plant(A => {
    const D = ramp5('#4f9e3a'), H = [0, 13, 22, 30, 31][s];
    if (!s) { A.limb([[15, GY], [15, 35]], 1, .8, D); leaf(A, 15, 36, -165, 6, 1.6, D); leaf(A, 15, 36, -15, 6, 1.6, D); leaf(A, 15, 35, -65, 4, 1.4, D); return; }
    A.box(14, GY - H - 4, 2, H + 4, PLANK); A.on(14, GY - H - 4, 2, 1, PLANK[4]);
    A.limb([[12, GY], [17, GY - H * .3], [13, GY - H * .62], [16, GY - H]], 1.2, .8, D);
    const n = [0, 3, 5, 7, 7][s];
    for (let i = n - 1; i >= 0; i--) { const y = GY - 4 - i * (H - 4) / n, k = i / n; for (const d of i % 2 ? [-1, 1] : [1, -1]) { const L0 = 11 - k * 5.5; leaf(A, 15, y, d < 0 ? 196 - k * 30 : -16 + k * 30 * -1, L0, 2.2, D); leaf(A, 15 + d * L0 * .55, y - 1, d < 0 ? 232 : -52, 4.5, 1.6, D); leaf(A, 15 + d * L0 * .55, y + 1, d < 0 ? 140 : 40, 4.5, 1.6, D); } }
    A.p(13, GY - (H * .62 | 0), 4, 1, '#e8d9b0'); if (s > 2) A.p(13, GY - (H * .3 | 0), 4, 1, '#e8d9b0');
    const fruit = (x, y, r, c) => { A.ell(x, y, r, r * .94, ramp5(c)); A.on(x - r * .55, y - r * .6, 1, 1, '#fff0e4'); A.p(x - 1, y - r - .4, 3, 1, D[3]); A.p(x, y - r - 1, 1, 1, D[1]); };
    if (s === 2) for (const [x, y] of [[8, 25], [21, 28], [18, 20]]) { A.p(x - 1, y, 3, 1, C.y); A.p(x, y - 1, 1, 3, C.y); A.p(x, y, 1, 1, C.o); }
    if (s === 3) for (const [x, y, r, c] of [[9, 21, 2.3, '#8fc04a'], [21, 25, 2.6, '#8fc04a'], [10, 32, 2.8, '#d8a03a'], [20, 34, 2.4, '#8fc04a']]) fruit(x, y, r, c);
    if (s === 4) for (const [x, y, r, c] of [[18, 16, 2.4, '#e8623a'], [9, 20, 2.9, '#d8353c'], [21, 24, 3.1, '#d8353c'], [24, 28, 2.6, '#e8623a'], [8, 30, 3.3, '#d8353c'], [12, 33, 2.8, '#d8353c'], [20, 35, 3.2, '#d8353c']]) fruit(x, y, r, c);
  });
  const cabai = s => plant(A => {
    const D = ramp5('#2f8a56'), top = [0, 31, 25, 21, 20][s];
    if (!s) { A.limb([[15, GY], [15, 34]], .9, .8, D); leaf(A, 15, 35, -140, 7, 1.5, D); leaf(A, 15, 35, -40, 7, 1.5, D); return; }
    A.limb([[15, GY], [15, top + 8]], 1.5, 1.1, RP.wood); for (const d of [-1, 1]) A.limb([[15, top + 11], [15 + d * (2 + s * 1.3), top + 4]], 1, .7, RP.wood);
    bushy(A, D, [0, { rows: 2, y: 35, gap: 4, half: 6, fan: 96, len: 7, w: 1.6 }, { rows: 3, y: 32, gap: 4, half: 10, fan: 104, len: 8, w: 1.8 }, { rows: 4, y: 31, gap: 3.8, half: 12, fan: 108, len: 8.5, w: 1.9 }, { rows: 4, y: 30, gap: 3.8, half: 12, fan: 108, len: 8.5, w: 1.9 }][s]);
    const chili = (x, y, c, d) => { A.limb([[x, y], [x + d * .2, y + 4], [x + d * 1.4, y + 7], [x + d * 3.4, y + 8.5]], 1.35, .5, ramp5(c)); A.on(x - 1, y + 1, 1, 3, '#ffd9b0'); A.p(x - 1, y - 2, 3, 1, D[3]); A.p(x, y - 3, 1, 1, D[1]); };
    if (s === 3) { for (const [x, y] of [[8, 23], [16, 19], [22, 25]]) { A.p(x - 1, y, 3, 1, C.w); A.p(x, y - 1, 1, 3, C.w); A.p(x, y, 1, 1, C.y); } chili(11, 28, '#7cbc48', -1); chili(20, 29, '#7cbc48', 1); }
    if (s === 4) for (const [x, y, c, d] of [[16, 20, '#e85a24', 1], [8, 23, '#e03a2c', -1], [22, 23, '#e03a2c', 1], [12, 28, '#e03a2c', -1], [18, 29, '#d42a2a', 1], [6, 31, '#e85a24', -1], [24, 31, '#e03a2c', 1]]) chili(x, y, c, d);
  });
  const jagung = s => plant(A => {
    const D = ramp5('#5fa53c'), H = [0, 14, 25, 34, 35][s], top = GY - H;
    if (!s) { for (const [x, y] of [[11, 33], [15, 31], [20, 34]]) A.limb([[15, GY], [(15 + x) / 2, 36], [x, y]], 1.5, .5, D); return; }
    const arch = (y, d, len) => { A.limb([[15, y], [15 + d * len * .45, y - len * .5], [15 + d * len * .85, y - len * .25], [15 + d * len, y + len * .3]], 1.9, .5, D); for (let i = 2; i < len * .8; i++) { const u = i / len; A.on(15 + d * i, y - Math.sin(Math.min(1, u * 1.4) * 1.9) * len * .5, 1, 1, D[4]); } };
    const back = [0, 1, 2, 3, 3][s]; for (let i = back - 1; i >= 0; i--) arch(GY - 9 - i * 8, i % 2 ? 1 : -1, 12 - i);
    A.limb([[15, GY], [15, top + 2]], 1.9, 1.1, D); for (let y = GY - 6; y > top + 3; y -= 6) A.on(13, y, 4, 1, D[1]);
    for (let i = back - 1; i >= 0; i--) arch(GY - 5 - i * 8, i % 2 ? -1 : 1, 12 - i);
    if (s === 1) { A.limb([[15, top + 4], [13, top - 2]], 1.2, .5, D); A.limb([[15, top + 4], [18, top - 1]], 1.2, .5, D); }
    if (s === 2) { A.limb([[15, top + 4], [12, top - 3]], 1.4, .5, D); A.limb([[15, top + 4], [18, top - 4]], 1.4, .5, D); }
    if (s > 2) { const G0 = ramp5('#d9b04a'); for (const [x, y] of [[9, 4], [12, 1], [15, 0], [18, 1], [21, 4]]) { A.ln(15, top + 3, x, top - 5 + y, G0[2]); A.p(x, top - 5 + y, 1, 2, G0[3]); } }
    const cob = (x, y, d, ripe) => {
      const J = ramp5('#f0b52c'), rp = ramp5('#8dbf4a');
      if (ripe) { A.ell(x, y, 4.2, 8, J, { rot: d * .28 }); for (let j = -5; j < 5; j += 2) for (let i = -2; i < 3; i += 2) A.on(x + i + d * -j * .25, y + j, 1, 1, J[1]); A.on(x - 1 - d * -1, y - 4, 1, 4, '#fff3b0'); }
      else A.ell(x, y, 2.6, 5.4, rp, { rot: d * .28 });
      A.poly([[x - 4, y + 1], [x - 1, y + 7], [x + 2, y + 7]], rp); A.poly([[x + 4, y + 1], [x + 1, y + 7], [x - 2, y + 7]], D);
      const hx = x + d * 1.6, hy = y - 6; for (const [a, b] of [[0, -2], [d * 2, -1]]) A.p(hx + a, hy + b, 1, 2, ripe ? '#a5562e' : '#e8c08a');
    };
    if (s === 3) { cob(19, 24, 1, false); cob(11, 28, -1, false); }
    if (s === 4) { cob(20, 21, 1, true); cob(10, 27, -1, true); }
  });
  SPR.crop = {}; for (const [n, f] of [['Kentang Chip', kentang], ['Tomat Token', tomat], ['Cabai Overclock', cabai], ['Jagung Kernel', jagung]]) SPR.crop[n] = [0, 1, 2, 3, 4].map(f);
  SPR.sprk = art(16, 18, A => { A.box(3, 13, 10, 4, IRON); A.box(7, 6, 3, 9, STONE); A.box(2, 3, 13, 4, ramp5(C.b)); A.p(7, 1, 3, 2, C.y); });
  SPR.obj.well = [art(30, 38, A => {
    A.box(4, 10, 3, 18, PLANK); A.box(23, 10, 3, 18, PLANK); A.ln(7, 17, 23, 17, PLANK[3]); A.p(15, 18, 1, 5, '#d3a56f');
    A.ell(15, 30, 12.5, 7, STONE); A.ell(15, 26, 12.5, 5, STONE); A.ell(15, 26, 9, 3, ['#1a3a78', '#1f4f94', '#2a6fb5', C.lb, C.c]);
    for (let x = 5; x < 26; x += 6) A.on(x, 30, 1, 4, STONE[1]);
    A.box(13, 21, 5, 4, RP.wood); A.poly([[1, 13], [8, 3], [22, 3], [29, 13]], ramp5('#d0603c')); A.on(2, 12, 27, 1, '#5a2418');
  })];
}

// ---------------- PETAK KEBUN ----------------
// G.home.farm: { 'x,y': { c: tanaman, g: 0..1, wet: basah sampai (playT), at: terakhir dihitung, f: pupuk, s: sprinkler } }
const plots = () => G.home.farm || (G.home.farm = {});
const plotAt = (x, y) => plots()[x + ',' + y];
const ponds = () => G.home.pond || (G.home.pond = {}); // { 'x,y': petak asal }, dikembalikan saat ditimbun
const inZone = (x, y) => HOME.x != null && x >= HOME.x - ZONE && x <= HOME.x + 2 + ZONE && y >= HOME.y - ZONE && y <= HOME.y + 1 + ZONE;
const plotRipe = q => !!q && !!q.c && q.g >= 1;
const isWet = q => q.wet > G.playT;
const farmHeld = () => { const n = G.hot[G.sel]; return n && FARM_GEAR[n] && FARM_GEAR[n].kind === 'farm' && FARM_GEAR[n].job !== 'pancing' && G.inv[n] > 0 ? n : null; };

// '' = petak boleh dicangkul
function landTill(x, y, B) {
  if (!(G.home.lv > 0)) return 'Kamu belum punya rumah';
  if (W !== OW || !inZone(x, y)) return 'Di luar wilayah rumahmu';
  if (x >= HOME.x && x < HOME.x + 3 && y >= HOME.y && y < HOME.y + 2) return 'Terkena rumahmu';
  if (x === HOME.x + 1 && y === HOME.y + 2) return 'Ini jalan masuk rumahmu';
  if (x < 2 || y < 2 || x > OW.w - 3 || y > OW.h - 3) return 'Di luar batas dunia';
  const i = oat(x, y), t = OW.tile[i], o = OW.objects.find(o => o.x === x && o.y === y && HARV[o.type] && !isCut(o));
  if (o) return HARV[o.type].by === 'chop' ? 'Tebang pohonnya dulu' : 'Tambang batunya dulu';
  if (x === STALL.x && y === STALL.y) return 'Tempat Mandor Make';
  if (B.has(i)) return B.get(i);
  if (ponds()[x + ',' + y]) return 'Ini kolam';
  if ((OW.decoAt.get(i) || []).some(d => d.k === 'lamp')) return 'Terkena lampu desa';
  if (t === T.STREAM || t === T.BRIDGE || t === T.SWATER) return 'Terkena sungai';
  if (!inYard(x, y) && (OW.pathM[i] || !LAND_T.has(t))) return 'Terkena jalan';
  return OW.solid[i] ? 'Terhalang' : '';
}
// petak yang dituju: di bawah kursor, atau di depan karakter kalau kursor di luar jangkauan
function farmTarget() {
  const p = G.p, ox = p.x, oy = p.y - 3; let tx, ty;
  if (mouse.on) {
    [tx, ty] = mouseWorld(); const d = Math.hypot(tx - ox, ty - oy);
    if (d > REACH) { tx = ox + (tx - ox) / d * 20; ty = oy + (ty - oy) / d * 20; }
  } else { tx = ox + DIRV[p.dir][0] * 16; ty = oy + DIRV[p.dir][1] * 16; }
  return [Math.floor(tx / TS), Math.floor(ty / TS)];
}
function nearWater() {
  const p = G.p, x = Math.floor(p.x / TS), y = Math.floor((p.y - 2) / TS);
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { if (!inb(x + i, y + j)) continue; const t = OW.tile[oat(x + i, y + j)]; if (t === T.STREAM || t === T.SWATER) return true; }
  return OW.objects.some(o => (o.type === 'fountain' || o.type === 'well') && Math.hypot((o.x + o.fw / 2) * TS - p.x, (o.y + o.fh / 2) * TS - p.y) < 22 + o.fw * 8);
}
const canLeft = () => G.home.can == null ? CAN_MAX : G.home.can;
function canFill() {
  if (!(G.inv['Gembor'] > 0)) return toast('Butuh Gembor', 'Dijual Mandor Make di tab TANI.', 1800);
  if (canLeft() >= CAN_MAX) return toast('Gembor sudah penuh', '', 1200);
  G.home.can = CAN_MAX; buildHotbar(); floatText(G.p.x, G.p.y - 36, 'GEMBOR PENUH', C.c); bits(G.p.x, G.p.y - 8, [C.c, C.lb], 10, 12); beep(420, .12, 'triangle', .05); setTimeout(() => beep(640, .12, 'triangle', .04), 90);
}

// alasan alat tidak bisa dipakai di petak (x, y), '' = bisa
function farmBlock(n, x, y, B) {
  const J = FARM_GEAR[n].job, q = plotAt(x, y);
  if (J === 'dig') {
    if (W === OW && ponds()[x + ',' + y]) return '';
    if (q ? q.s || q.c : false) return q.s ? 'Ambil dulu sprinklernya' : 'Sudah ada tanamannya';
    const why = q ? '' : landTill(x, y, B); if (why) return why;
    if (inYard(x, y)) return 'Terlalu dekat rumah';
    if (Object.keys(ponds()).length >= POND_MAX) return `Kolam sudah ${POND_MAX} petak`;
    return (G.inv['Batu'] || 0) < POND_ROCK ? `Butuh ${POND_ROCK} Batu` : '';
  }
  if (J === 'hoe') return q ? (q.s ? '' : q.c ? 'Sudah ada tanamannya' : 'Sudah dicangkul') : landTill(x, y, B);
  if (J === 'sprinkler') return q ? (q.s ? 'Sudah ada sprinkler' : q.c ? 'Sudah ada tanamannya' : '') : landTill(x, y, B);
  if (!q || W !== OW) return W === OW && inZone(x, y) && G.home.lv > 0 ? 'Cangkul dulu tanahnya' : landTill(x, y, B) || 'Cangkul dulu tanahnya';
  if (q.s) return 'Ada sprinkler di sini';
  if (J === 'seed') return q.c ? 'Sudah ada tanamannya' : '';
  if (J === 'fert') return q.f ? `Sudah memakai ${q.f}` : plotRipe(q) ? 'Sudah siap panen' : '';
  return q.wet - G.playT > WET / 2 ? 'Tanahnya masih basah' : canLeft() < 1 ? 'Gembor kosong' : '';
}
function farmUse(n, s) {
  if (s.job === 'pancing') return pcgPakai(); // mancing.js
  const p = G.p, [x, y] = farmTarget(), X = x * TS + 8, Y = y * TS + 8, now = G.playT;
  G.cds[n] = s.cd;
  const why = farmBlock(n, x, y, landBlocks());
  if (s.job === 'water' && why && W === OW && canLeft() < CAN_MAX && nearWater()) return canFill();
  if (why) {
    G.cds[n] = .6; if (farmUse.why !== why || G.press || G.t - farmUse.at > 3) { toast(why, why === 'Terlalu dekat rumah' ? 'Halaman rumah harus tetap bisa dilewati.' : why === 'Gembor kosong' ? 'Isi di sumur, kolam, air mancur, atau tepi sungai.' : why === 'Kamu belum punya rumah' ? 'Pesan dulu ke Mandor Make di tab BANGUN.' : why === 'Di luar wilayah rumahmu' ? `Bertani hanya bisa sampai ${ZONE} petak dari rumah.` : '', 1500); beep(140, .07); }
    farmUse.why = why; farmUse.at = G.t; return;
  }
  if (s.job === 'dig') { const no = ponds()[x + ',' + y] == null && pondBlock(x, y); if (no) { toast(no, no === 'Menutup jalan' ? 'Rumahmu atau kamu jadi tidak bisa ke desa.' : '', 1800); beep(140, .07); return; } }
  const dx = X - p.x, dy = Y - p.y + 3, l = Math.hypot(dx, dy) || 1; p.aim = [dx / l, dy / l]; faceAim(dx, dy); p.use = { n, t: 0, dur: USE_DUR.farm }; G.cpu -= s.cpu;
  let q = plotAt(x, y);
  if (s.job === 'dig') pondToggle(x, y);
  else if (s.job === 'hoe') {
    if (q) { delete q.s; addItem('Sprinkler'); floatText(X, Y - 14, '+1 Sprinkler', C.c); beep(500, .06); }
    else { plotNew(x, y); burst(X, Y, ['#6e4630', '#86583c', '#9c6c4a'], 9, 35); beep(150, .07, 'triangle', .06); }
  } else if (s.job === 'sprinkler') { if (!q) q = plotNew(x, y); q.s = 1; delete q.f; G.inv[n]--; beep(660, .08, 'triangle', .05); updFarm(1); }
  else if (s.job === 'seed') { Object.assign(q, { c: CROP_SEED[n], g: 0, at: now }); G.inv[n]--; bits(X, Y, [CROPS[q.c].col, C.lg], 6, 8); beep(520, .05, 'triangle', .04); }
  else if (s.job === 'fert') { plotGrow(q); q.f = n; G.inv[n]--; bits(X, Y, [PUPUK[n].col, C.lg], 10, 10); floatText(X, Y - 14, n === 'Kompos' ? 'TUMBUH 1,5x' : 'PANEN 2x', PUPUK[n].col); beep(700, .06, 'triangle', .04); }
  else { plotGrow(q); q.wet = now + WET; G.home.can = canLeft() - 1; for (let i = 0; i < 10; i++) addPart({ x: X + (Math.random() - .5) * 12, y: Y - 14 - Math.random() * 6, vx: (Math.random() - .5) * 14, vy: 10, g: 210, fl: Y + (Math.random() - .5) * 8, life: .5, col: i % 2 ? C.c : C.lb, s: 1 }); beep(900, .06, 'triangle', .025); }
  buildHotbar();
}
// alasan petak tidak bisa digali: sedang ditempati, atau memutus jalan rumah / pemain ke desa
function pondBlock(x, y) {
  const X = x * TS + 8, Y = y * TS + 8, on = e => e && Math.abs(e.x - X) < 14 && e.y > Y - 11 && e.y < Y + 13;
  if (on(G.p) || on(JF) || on(TK) || on(VK) || OW.mons.some(m => !m.dead && on(m))) return 'Ada yang berdiri di situ';
  const i = oat(x, y), must = [oat(HOME.x + 1, HOME.y + 2), oat(Math.floor(G.p.x / TS), Math.floor((G.p.y - 1) / TS)), ...OW.doors.map(d => oat(d.x, d.y + 1))], w = G.home.well;
  const near = S0 => !w || [1, -1, OW.w, -OW.w].some(d => S0[oat(w[0], w[1]) + d]), a = landReach(); OW.solid[i] = 1; const b = landReach(); OW.solid[i] = 0;
  return must.some(k => a[k] && !b[k]) || (near(a) && !near(b)) ? 'Menutup jalan' : '';
}
function pondToggle(x, y) {
  const k = x + ',' + y, i = oat(x, y), X = x * TS + 8, Y = y * TS + 8, K = ponds();
  if (K[k] != null) { OW.tile[i] = K[k]; OW.solid[i] = 0; delete K[k]; addItem('Batu', POND_ROCK); floatText(X, Y - 14, `+${POND_ROCK} Batu`, C.lgr); burst(X, Y, SOIL_DRY.slice(2), 12, 35); beep(130, .1, 'triangle', .06); }
  else { delete plots()[k]; G.inv['Batu'] -= POND_ROCK; pondClaim(x, y); burst(X, Y, [C.lb, C.c, C.w, SOIL_DRY[3]], 18, 45); beep(260, .12, 'triangle', .05); setTimeout(() => beep(520, .1, 'triangle', .04), 80); }
  miniPatch(OW, x, y); updFarm(1);
}
function pondClaim(x, y) { const i = oat(x, y); plotClaim(x, y); ponds()[x + ',' + y] = OW.tile[i]; OW.tile[i] = T.STREAM; OW.solid[i] = 1; }
const nearPond = (x, y) => { for (let j = -POND_R; j <= POND_R; j++) for (let i = -POND_R; i <= POND_R; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= OW.w || Y >= OW.h) continue; const t = OW.tile[oat(X, Y)]; if (t === T.STREAM || t === T.SWATER) return true; } return false; }; // kolam maupun sungai
function plotNew(x, y) {
  const q = plots()[x + ',' + y] = { g: 0, wet: 0, at: G.playT }; plotClaim(x, y); return q;
}
// petak kebun mengosongkan tempatnya: rumput & sisa tebangan hilang, pohon di situ tidak tumbuh lagi
function plotClaim(x, y) {
  OW.occ[oat(x, y)] = 1;
  for (const o of OW.objects.filter(o => o.x === x && o.y === y && LAND_CLEAR.has(o.type))) landRemove(o, true);
  if (OW.decos.some(d => d.tx === x && d.ty === y)) { OW.decos = OW.decos.filter(d => d.tx !== x || d.ty !== y); OW.decoAt = decoIndex(OW.decos); }
}
// tumbuh hanya selama tanahnya basah; tanah kering menghentikan pertumbuhan, tidak mematikan
function plotGrow(q) {
  const now = G.playT, dt = Math.max(0, Math.min(now, q.wet) - q.at);
  if (q.c && q.g < 1) q.g = Math.min(1, q.g + dt * (q.f ? PUPUK[q.f].rate : 1) / CROPS[q.c].t);
  q.at = now;
}
function updFarm(dt) {
  if (!(G.home.lv > 0) || (updFarm.t = (updFarm.t || 0) + dt) < .25) return; updFarm.t = 0;
  const F = plots();
  for (const k in F) if (F[k].s) { const [x, y] = k.split(',').map(Number); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = F[`${x + i},${y + j}`]; if (q && !q.s && q.wet < G.playT + 2) { plotGrow(q); q.wet = G.playT + 5; } } }
  for (const k in F) { const q = F[k]; if (!q.s && q.wet < G.playT + 2) { const [x, y] = k.split(',').map(Number); if (nearPond(x, y)) { plotGrow(q); q.wet = G.playT + 5; } } plotGrow(q); }
}
function nearRipe() { // petak siap panen terdekat dari karakter
  let best = null, bd = 26; const F = plots();
  for (const k in F) if (plotRipe(F[k])) { const [x, y] = k.split(',').map(Number), d = Math.hypot(x * TS + 8 - G.p.x, y * TS + 10 - G.p.y); if (d < bd) { bd = d; best = [x, y]; } }
  return best;
}
function harvestCrop() {
  const at = nearRipe(); if (!at) return;
  const [x, y] = at, q = plotAt(x, y), n = q.c, c = CROPS[n], k = (c.n[0] + (Math.random() * (c.n[1] - c.n[0] + 1) | 0)) * (q.f ? PUPUK[q.f].mul : 1), X = x * TS + 8, Y = y * TS + 8;
  EXT.emit('panen', n, k); addItem(n, k); floatText(X, Y - 20, `+${k} ${n}`, c.col); burst(X, Y - 6, [c.col, LEAF[0][3], LEAF[0][4]], 14, 45); beep(660, .06); setTimeout(() => beep(880, .08), 70);
  q.c = null; q.g = 0; delete q.f; // tanahnya tetap gembur
}

// ---------------- SUMUR ----------------
// Muncul sendiri di wilayah rumah setelah rumah pertama jadi. Tempatnya dicari di luar halaman supaya tidak menghalangi jalan.
function wellPlace() {
  if (OW.objects.some(o => o.type === 'well') || !(G.home.lv > 0)) return;
  const B = landBlocks(), hit = (x, y) => W === OW && [G.p, JF, TK].some(e => e && Math.abs(e.x - x * TS - 8) < 15 && Math.abs(e.y - y * TS - 8) < 15);
  let at = G.home.well;
  if (!at) {
    const ok = (x, y) => !plotAt(x, y) && !landTill2(x, y, B) && !hit(x, y), cand = [];
    for (let y = HOME.y - 3; y <= HOME.y + 4; y++) for (let x = HOME.x - 3; x <= HOME.x + 5; x++) if (ok(x, y)) {
      let open = 0; for (const d of [1, -1, OW.w, -OW.w]) if (!OW.solid[oat(x, y) + d]) open++;
      cand.push([x, y, Math.hypot(x - HOME.x - 4.5, y - HOME.y - .5) + (4 - open) * 2 + (inYard(x, y) ? 20 : 0)]);
    }
    if (!cand.length) return;
    at = G.home.well = cand.sort((a, b) => a[2] - b[2])[0].slice(0, 2);
  }
  const [x, y] = at; plotClaim(x, y); OW.solid[oat(x, y)] = 1;
  pxEllipse(OW.ground.getContext('2d'), x * TS + 10, (y + 1) * TS - 1, 15, 5, 'rgba(10,10,36,.26)');
  OW.objects.push({ type: 'well', x, y, fw: 1, fh: 1, v: 0 }); miniPatch(OW, x, y); if (W === OW) buildInter();
}
// seperti landTill, tapi tidak bergantung pada dunia yang sedang aktif (sumur bisa dipasang saat memuat save)
function landTill2(x, y, B) {
  const i = oat(x, y), t = OW.tile[i];
  return x < 2 || y < 2 || x > OW.w - 3 || y > OW.h - 3 || OW.solid[i] || B.has(i) || (x === HOME.x + 1 && y >= HOME.y + 2) || (x === STALL.x && y === STALL.y) || (!inYard(x, y) && (OW.pathM[i] || !LAND_T.has(t)))
    || OW.objects.some(o => o.x === x && o.y === y);
}
function farmLoad() {
  if (!(G.home.lv > 0)) return;
  const F = plots();
  for (const k in F) { const [x, y] = k.split(',').map(Number); if (F[k].c && !CROPS[F[k].c]) F[k].c = null; plotClaim(x, y); }
  for (const k of Object.keys(ponds())) pondClaim(...k.split(',').map(Number));
  wellPlace();
}
function farmInter() {
  if (!(G.home.lv > 0)) return;
  let at = null; // dihitung sekali per pengecekan: x dibaca lebih dulu dari y
  INTER.push({ kind: 'crop', get x() { at = nearRipe(); return at ? at[0] * TS + 8 : 1e9; }, get y() { return at ? at[1] * TS + 8 : 1e9; }, label: 'Panen', r: 28 });
  const w = OW.objects.find(o => o.type === 'well'); if (w) INTER.push({ kind: 'well', x: w.x * TS + 8, y: w.y * TS + 12, label: 'Isi gembor', r: 26 });
}

// ---------------- TANAH & KOLAM ----------------
// Semua petak digambar ke satu lapisan sebesar wilayah, supaya petak bersebelahan menyatu dan tepinya tidak kotak.
// Lapisan hanya digambar ulang kalau ada petak yang berubah (dicangkul, basah/kering, ditanami, kolam).
const SOIL_DRY = ['#38231a', '#54362a', '#6e4833', '#88603f', '#a27850', '#bd9668'], SOIL_WET = ['#170f12', '#251718', '#34221d', '#443026', '#573f30', '#70543f'];
const SOIL_FUR = [4, 4, 3, 3, 2, 1, 0, 2]; // penampang alur cangkul: punggung terang, lalu parit gelap
const farmLayer = { cv: null, sig: '' };
function farmSig() {
  const F = plots(); let s = HOME.x + ',' + HOME.y;
  for (const k in F) s += `|${k}${isWet(F[k]) ? 'b' : ''}${F[k].c ? 't' : ''}${F[k].f || ''}`;
  for (const k in ponds()) s += '|k' + k;
  return s;
}
function farmBake() {
  const X0 = (HOME.x - ZONE - 1) * TS, Y0 = (HOME.y - ZONE - 1) * TS, w = (ZONE * 2 + 5) * TS, h = (ZONE * 2 + 4) * TS;
  if (!farmLayer.cv) farmLayer.cv = mkCanvas(w, h);
  const c = farmLayer.cv.getContext('2d'), F = plots(), K = ponds(); c.clearRect(0, 0, w, h);
  const im = c.createImageData(w, h), px = new Uint32Array(im.data.buffer), rgb = s => { const p = hexRGB(s); return (255 << 24 | p[2] << 16 | p[1] << 8 | p[0]) >>> 0; };
  const dry = SOIL_DRY.map(rgb), wet = SOIL_WET.map(rgb), gloss = rgb('#8a9aa6'), R = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(x - X0, y - Y0, a, b); };
  // jarak pixel ke tepi yang tidak bersambung; sudut luar membulat
  const edge = (M, tx, ty, lx, ly) => {
    const l = !M[tx - 1 + ',' + ty], r = !M[tx + 1 + ',' + ty], u = !M[tx + ',' + (ty - 1)], d = !M[tx + ',' + (ty + 1)]; let e = 99;
    if (l) e = Math.min(e, lx); if (r) e = Math.min(e, 15 - lx); if (u) e = Math.min(e, ly); if (d) e = Math.min(e, 15 - ly);
    const q = 6, ax = lx < 8 ? l && q - lx : r && lx - 15 + q, ay = ly < 8 ? u && q - ly : d && ly - 15 + q;
    if (ax > 0 && ay > 0) e = Math.min(e, q - Math.hypot(ax, ay));
    return e;
  };
  for (const k in F) {
    const [tx, ty] = k.split(',').map(Number), q = F[k];
    for (let ly = 0; ly < 16; ly++) for (let lx = 0; lx < 16; lx++) {
      const x = tx * TS + lx, y = ty * TS + ly, e = edge(F, tx, ty, lx, ly), n = vnoise(x * .3, y * .3, 811), g = hash2(x, y, 812);
      if (e < n * 2.6 - .4) continue;
      // batas basah-kering dibuat bergerigi dengan mengambil petak dari titik yang digeser
      const nq = F[Math.floor((x + (vnoise(x * .25, y * .25, 813) - .5) * 9) / TS) + ',' + Math.floor((y + (vnoise(x * .25, y * .25, 814) - .5) * 9) / TS)] || q, damp = isWet(nq);
      let i = SOIL_FUR[(y + Math.round((vnoise(x * .09, (y >> 3) * 3.7, 815) - .5) * 5) + 800) % 8] + (g < .13 ? -1 : g > .9 ? 1 : 0) + (vnoise(x * .11, y * .11, 816) > .66 ? 1 : 0);
      if (q.c) { const v = ((lx - 7.5) / 7) ** 2 + ((ly - 11) / 4) ** 2; if (v < 1) i = (ly < 10 ? 5 : ly < 12 ? 4 : 3) - (g < .2 ? 1 : 0); else if (v < 1.35 && ly > 10) i = 0; } // gundukan di pangkal tanaman
      if (!damp && !q.c && Math.abs(vnoise(x * .21, y * .21, 817) - .5) < .022) i = 0; // retakan tanah kering
      if (e < n * 2.6 + .8) i = ly > 8 && !F[tx + ',' + (ty + 1)] ? 0 : 1;
      i = Math.max(0, Math.min(5, i));
      px[(y - Y0) * w + x - X0] = damp ? (i > 3 && g > .955 ? gloss : wet[i]) : dry[i];
    }
  }
  c.putImageData(im, 0, 0);
  for (const k in F) { // bongkahan, kerikil, sisa akar, butir pupuk, dan remah di luar tepi
    const [tx, ty] = k.split(',').map(Number), q = F[k], P = isWet(q) ? SOIL_WET : SOIL_DRY, X = tx * TS, Y = ty * TS, H = s => hash2(tx, ty, s);
    for (let i = 0; i < 3; i++) { const x = X + 2 + H(820 + i) * 10 | 0, y = Y + 2 + H(830 + i) * 10 | 0, a = 2 + (H(840 + i) * 2 | 0); if (q.c && y > Y + 6 && y < Y + 14) continue; R(x, y + 2, a + 1, 1, P[0]); R(x, y, a + 1, 2, P[3]); R(x, y, a, 1, P[5]); }
    if (H(850) < .45) { const x = X + 3 + H(851) * 9 | 0, y = Y + 2 + H(852) * 3 | 0; R(x, y + 2, 3, 1, P[0]); R(x, y, 3, 2, STONE[2]); R(x, y, 2, 1, STONE[4]); }
    if (H(853) < .35) { const x = X + 2 + H(854) * 8 | 0, y = Y + 13; R(x, y, 4, 1, '#b08a62'); R(x + 3, y - 1, 2, 1, '#b08a62'); }
    if (q.f) for (const [i, j] of [[2, 5], [12, 4], [4, 14], [11, 14], [14, 9], [7, 2], [1, 10]]) { R(X + i, Y + j + 1, 2, 1, P[0]); R(X + i, Y + j, 2, 1, PUPUK[q.f].col); }
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) if (!F[tx + dx + ',' + (ty + dy)] && !K[tx + dx + ',' + (ty + dy)]) for (let i = 0; i < 3; i++) if (H(860 + i + dx * 5 + dy * 9) < .6) { const t = H(880 + i + dx * 5 + dy * 9) * 14 | 0; R(dx ? X + (dx < 0 ? -2 - i % 2 : 16 + i % 2) : X + t, dy ? Y + (dy < 0 ? -2 - i % 2 : 16 + i % 2) : Y + t, 1 + i % 2, 1, P[2]); }
  }
  // kolam: airnya digambar mesin utama (petak STREAM), di sini tepi tanah, bayangan, batu, dan teratai
  const S9 = [];
  for (const k in K) {
    const [tx, ty] = k.split(',').map(Number), X = tx * TS, Y = ty * TS, H = s => hash2(tx, ty, s), no = (dx, dy) => !K[tx + dx + ',' + (ty + dy)], open = [no(-1, 0), no(1, 0), no(0, -1), no(0, 1)];
    for (let ly = 0; ly < 16; ly++) for (let lx = 0; lx < 16; lx++) {
      const e = edge(K, tx, ty, lx, ly), n = vnoise((X + lx) * .4, (Y + ly) * .4, 870);
      if (e < 1.6 + n) R(X + lx, Y + ly, 1, 1, SOIL_WET[e < 0 ? 2 : 1]);
      else if (open[2] && ly < 7 + n * 2) R(X + lx, Y + ly, 1, 1, 'rgba(8,20,52,.45)');
      else if (e < 3.4 + n && hash2(X + lx, Y + ly, 871) < .7) R(X + lx, Y + ly, 1, 1, 'rgba(170,236,255,.55)');
    }
    for (let i = 0; i < 3; i++) { const t = 3 + i * 5 + (H(890 + i) * 2 | 0), r = 2.6 + H(894 + i); if (open[0]) S9.push([X, Y + t, r, i]); if (open[1]) S9.push([X + 16, Y + t, r, i + 1]); if (open[2]) S9.push([X + t, Y, r + .4, i + 2]); if (open[3]) S9.push([X + t, Y + 16, r + .4, i]); }
    for (const [a, b, sx, sy] of [[0, 2, 0, 0], [1, 2, 16, 0], [0, 3, 0, 16], [1, 3, 16, 16]]) if (open[a] && open[b]) S9.push([X + (sx ? 14 : 2), Y + (sy ? 14 : 2), 3.8, a + b]);
    if (H(900) < .5) { const x = X + 5 + H(901) * 5 | 0, y = Y + 8 + H(902) * 3 | 0; pxEllipse(c, x - X0, y - Y0 + 1, 4, 3, 'rgba(8,20,52,.4)'); pxEllipse(c, x - X0, y - Y0, 4, 2, LEAF[0][2]); R(x - 2, y - 2, 4, 1, LEAF[0][4]); R(x, y, 4, 1, LEAF[0][1]); if (H(903) < .6) { R(x - 2, y - 2, 3, 2, '#ff9ac0'); R(x - 1, y - 3, 1, 1, '#ffd6e6'); R(x - 1, y - 1, 1, 1, C.y); } }
  }
  for (const [x, y, r, v] of S9.sort((a, b) => a[1] - b[1])) { const a = Math.round(r), X = x - X0, Y = y - Y0; pxEllipse(c, X, Y + 1, a + 1, 3, '#1c1f2e'); pxEllipse(c, X, Y, a, 2, STONE[2 + v % 2]); R(x - a + 1, y - 2, a, 1, STONE[4]); R(x, y + 1, a - 1, 1, STONE[1]); }
}

// ---------------- RENDER ----------------
const plotStage = q => q.g >= 1 ? 4 : q.g > .68 ? 3 : q.g > .38 ? 2 : q.g > .14 ? 1 : 0;
function drawFarm(L, b, cx, cy) {
  if (W !== OW || !(G.home.lv > 0)) return;
  if (Math.abs(HOME.x * TS - cx - VW / 2) > VW / 2 + 60 + ZONE * TS || Math.abs(HOME.y * TS - cy - VH / 2) > VH / 2 + 60 + ZONE * TS) return;
  const F = plots(), sig = farmSig(); if (sig !== farmLayer.sig) { farmLayer.sig = sig; farmBake(); }
  b.drawImage(farmLayer.cv, (HOME.x - ZONE - 1) * TS - cx, (HOME.y - ZONE - 1) * TS - cy);
  for (const k in F) {
    const q = F[k], [x, y] = k.split(',').map(Number), X = x * TS - cx, Y = y * TS - cy, wet = isWet(q);
    if (X < -30 || Y < -30 || X > VW + 30 || Y > VH + 45) continue;
    if (q.s) {
      L.push({ y: (y + 1) * TS - 2, f: () => b.drawImage(SPR.sprk, X, Y - 3) });
      if (G.mode === 'play' && Math.random() < .35) { const a = G.t * 5 + (Math.random() < .5 ? Math.PI : 0); addPart({ x: x * TS + 8, y: y * TS + 1, vx: Math.cos(a) * 44, vy: Math.sin(a) * 26 - 38, g: 160, fl: y * TS + 8 + Math.sin(a) * 18, life: .6, col: Math.random() < .5 ? C.c : C.lb, s: 1 }); }
    } else if (q.c) {
      const st = plotStage(q), img = SPR.crop[q.c][st], sway = st && Math.sin(G.t * 1.3 + x * .9 + y * .5) > .6 ? 1 : 0;
      L.push({ y: (y + 1) * TS - 3, f: () => {
        b.drawImage(img, 0, 0, 30, 24, X - 7 + sway, Y - 28, 30, 24); b.drawImage(img, 0, 24, 30, 20, X - 7, Y - 4, 30, 20);
        if (st === 4) { const u = Math.floor(G.t * 3 + x * 2 + y) % 6; if (u < 2) { b.fillStyle = C.w; b.fillRect(X + 2 + u * 10, Y - 8 + u * 7, 1, 3); b.fillRect(X + 1 + u * 10, Y - 7 + u * 7, 3, 1); } }
        else if (!wet) { const o = Y - [10, 16, 21, 25, 25][st] - Math.floor(G.t * 2) % 2; for (const [i, j, a, h, col] of [[7, -1, 2, 1, C.k], [6, 0, 4, 2, C.k], [5, 2, 6, 4, C.k], [6, 6, 4, 1, C.k], [7, 0, 2, 2, C.c], [6, 2, 4, 3, C.lb], [7, 5, 2, 1, C.lb], [6, 3, 1, 1, C.w]]) { b.fillStyle = col; b.fillRect(X + i, o + j, a, h); } } // haus
      } });
    }
  }
  const n = farmHeld(); if (!n || G.mode !== 'play' || G.place) return;
  b.strokeStyle = 'rgba(167,240,112,.55)'; b.lineWidth = 1; b.setLineDash([4, 4]); b.strokeRect((HOME.x - ZONE) * TS - cx + .5, (HOME.y - ZONE) * TS - cy + .5, (ZONE * 2 + 3) * TS - 1, (ZONE * 2 + 2) * TS - 1); b.setLineDash([]);
  if (!(G.t - drawFarm.bt < .5)) { drawFarm.B = landBlocks(); drawFarm.bt = G.t; }
  const [x, y] = farmTarget(); if (!inZone(x, y)) return;
  const ok = !farmBlock(n, x, y, drawFarm.B);
  if (n === 'Sekop' && ok) { b.fillStyle = 'rgba(65,166,246,.16)'; b.fillRect((x - POND_R) * TS - cx, (y - POND_R) * TS - cy, (POND_R * 2 + 1) * TS, (POND_R * 2 + 1) * TS); } // jangkauan air b.fillStyle = ok ? 'rgba(120,240,120,.35)' : 'rgba(220,50,70,.35)'; b.fillRect(x * TS - cx, y * TS - cy, TS, TS); b.strokeStyle = ok ? C.lg : C.r; b.strokeRect(x * TS - cx + .5, y * TS - cy + .5, TS - 1, TS - 1);
}
function drawFarmText(cx, cy) { // keterangan tanaman yang sedang dituju
  if (G.mode !== 'play' || G.place || W !== OW || !(G.home.lv > 0)) return;
  const [x, y] = farmTarget(), q = plotAt(x, y); if (!q || !q.c || plotRipe(q)) return;
  const X = (x * TS + 8 - cx) * S, Y = ((y + 1) * TS - cy) * S + 14, left = (1 - q.g) * CROPS[q.c].t / (q.f ? PUPUK[q.f].rate : 1);
  txt(`${q.c} ${Math.floor(q.g * 100)}%`, X, Y, C.w, 8); txt(isWet(q) ? `panen ${minTxt(left)} lagi` : 'kering, siram dulu', X, Y + 13, isWet(q) ? C.lg : C.o, 7);
}
