'use strict';
// ============================================================
//  CYBERWORLD - rumah.js
//  Material (kayu, batu, serat, bijih besi, kristal), menebang & menambang,
//  toko Mandor Make, dan rumah pemain (luar + dalam).
//  Dimuat sebelum game.js: isi fungsinya baru memakai G, W, ITEMS, dst. saat dipanggil.
// ============================================================

// ---------------- DATA ----------------
const MATS = {
  'Kayu': { icon: 'm_kayu', price: 4, desc: 'Log kayu dari pohon Packet Plains. Log sungguhan, bukan file .log.\nTebang pohon untuk mendapatkannya, paling cepat pakai Kapak.' },
  'Batu': { icon: 'm_batu', price: 6, desc: 'Bongkahan batu untuk pondasi dan dinding.\nTambang batu di Packet Plains dan Hash Caverns, paling cepat pakai Beliung.' },
  'Serat': { icon: 'm_serat', price: 2, desc: 'Serat tanaman untuk tali dan atap.\nKadang didapat saat menebas alang-alang dan rumput tinggi.' },
  'Bijih Besi': { icon: 'm_besi', price: 20, desc: 'Bijih besi untuk rangka bangunan.\nKadang muncul saat menambang batu, lebih sering di Hash Caverns.' },
  'Kristal Hash': { icon: 'm_kristal', price: 30, desc: 'Kristal yang menyimpan hash cahaya. Bahan bangunan mewah.\nTambang kristal ungu dan biru di Hash Caverns.' },
};
const MAT_ITEMS = {
  'Kapak': { icon: 'axe', type: 'Alat · item hotbar', desc: 'Kapak tukang. Menebang pohon jauh lebih cepat dari pedang.\nBisa dipakai menyerang, tapi lemah. Dijual Mandor Make.' },
  'Beliung': { icon: 'pick', type: 'Alat · item hotbar', desc: 'Beliung baja. Menambang batu dan kristal jauh lebih cepat dari pedang.\nBisa dipakai menyerang, tapi lemah. Dijual Mandor Make.' },
};
for (const n in MATS) MAT_ITEMS[n] = { icon: MATS[n].icon, type: 'Material', desc: MATS[n].desc + '\nBisa dijual ke Mandor Make.' };
// chop / mine = kekuatan ke pohon / batu & kristal. Senjata tebas lain bernilai 1.
const MAT_GEAR = {
  'Kapak': { icon: 'axe', type: 'serang', tier: 'common', cpu: 3, cd: .5, kind: 'slash', dmg: 1, rad: 24, col: C.lbr, chop: 3 },
  'Beliung': { icon: 'pick', type: 'serang', tier: 'common', cpu: 3, cd: .5, kind: 'slash', dmg: 1, rad: 24, col: C.lgr, mine: 3 },
};
const HARV = {
  tree: { hp: 6, by: 'chop', col: BARK }, deadtree: { hp: 6, by: 'chop', col: ROT },
  rock: { hp: 8, by: 'mine', col: STONE }, crystal: { hp: 8, by: 'mine', col: [C.pu, C.vio, C.lvio, C.w] },
};
const HARV_GROW = 300; // 5 menit waktu main
const HOME_BUILD = 60; // lama tukang bekerja (detik waktu main)
const HOME_LV = [null,
  { name: 'Gubuk', mat: { 'Kayu': 30, 'Batu': 15, 'Serat': 10 }, price: 500, cur: 'alk', col: C.lbr, sub: 'Kecil, hangat, dan milik sendiri.', desc: 'Pondok kayu beratap jerami. Kecil, tapi sudah punya kasur untuk memulihkan diri dan menyimpan progres.' },
  { name: 'Rumah Batu', mat: { 'Kayu': 60, 'Batu': 60, 'Bijih Besi': 15 }, price: 2000, cur: 'alk', col: C.o, sub: 'Dinding tebal, tahan brute force.', desc: 'Rumah batu dengan cerobong, rak buku, dan ruangan yang lebih luas.' },
  { name: 'Rumah Root', mat: { 'Kayu': 100, 'Batu': 120, 'Bijih Besi': 30, 'Kristal Hash': 20 }, price: 5, cur: 'btc', col: C.c, sub: 'uid=0(root). Selamat datang di rumah.', desc: 'Markas dua lantai berlampu neon, lengkap dengan antena satelit dan rak server pribadi.' },
];
const MANDOR_SHOP = {
  buy: [{ item: 'Kapak', price: 150, cur: 'alk' }, { item: 'Beliung', price: 200, cur: 'alk' }, ...Object.keys(MATS).map(n => ({ item: n, price: MATS[n].price * 4, cur: 'alk' }))],
  sell: Object.keys(MATS).map(n => ({ item: n, price: MATS[n].price, cur: 'alk' })),
  build: [1, 2, 3].map(k => ({ home: k, item: HOME_LV[k].name, icon: 'home' + k, price: HOME_LV[k].price, cur: HOME_LV[k].cur })),
};

// ---------------- GAMBAR ----------------
function homeSprites() {
  const I = SPR.item, handle = R => { for (let i = 0; i < 10; i++) { R(2 + i, 12 - i, 2, 2, C.br); R(2 + i, 12 - i, 1, 1, C.lbr); } };
  I.axe = spr(16, 16, R => { handle(R); R(9, 1, 5, 2, C.lgr); R(10, 3, 5, 3, C.lgr); R(12, 6, 3, 2, C.lgr); R(8, 2, 3, 3, C.gr); R(14, 3, 1, 5, C.w); R(11, 1, 3, 1, C.w); R(11, 6, 2, 1, C.gr); });
  I.pick = spr(16, 16, R => { handle(R); R(5, 1, 4, 2, C.lgr); R(8, 1, 4, 3, C.lgr); R(11, 3, 3, 4, C.lgr); R(13, 6, 2, 4, C.lgr); R(3, 2, 2, 1, C.w); R(5, 1, 5, 1, C.w); R(14, 9, 1, 2, C.w); R(10, 4, 2, 2, C.gr); });
  I.m_kayu = spr(16, 16, R => { for (const [x, y] of [[1, 8], [4, 3]]) { R(x, y, 10, 5, C.br); R(x, y, 10, 1, C.lbr); R(x, y + 4, 10, 1, C.dbr); R(x + 2, y + 2, 4, 1, C.dbr); R(x + 8, y, 3, 5, '#d3a56f'); R(x + 9, y + 1, 1, 3, C.br); } });
  I.m_batu = spr(16, 16, R => { R(3, 5, 9, 8, STONE[2]); R(2, 7, 12, 5, STONE[2]); R(4, 4, 6, 3, STONE[3]); R(3, 6, 4, 3, STONE[3]); R(5, 4, 3, 1, STONE[4]); R(9, 8, 4, 4, STONE[1]); R(3, 12, 10, 1, STONE[1]); R(7, 9, 1, 2, STONE[1]); });
  I.m_serat = spr(16, 16, R => { for (const [x, h, c] of [[4, 9, LEAF[0][2]], [6, 11, LEAF[0][3]], [8, 12, LEAF[0][4]], [10, 10, LEAF[0][3]], [12, 8, LEAF[0][2]]]) { R(x, 14 - h, 1, h, c); R(x + (x < 8 ? -1 : 1), 14 - h, 1, 3, c); } R(4, 9, 9, 2, '#d3a56f'); R(4, 10, 9, 1, C.br); });
  I.m_besi = spr(16, 16, R => { R(3, 5, 9, 8, STONE[1]); R(2, 7, 12, 5, STONE[1]); R(4, 4, 6, 3, STONE[2]); R(3, 12, 10, 1, STONE[0]); for (const [x, y] of [[4, 6], [9, 7], [6, 10], [11, 10]]) { R(x, y, 2, 2, C.o); R(x, y, 1, 1, C.y); } });
  I.m_kristal = spr(16, 16, R => { R(6, 2, 4, 11, C.vio); R(7, 1, 2, 1, C.lvio); R(6, 3, 1, 9, C.lvio); R(7, 3, 1, 6, C.w); R(2, 7, 3, 6, C.vio); R(2, 7, 1, 5, C.lvio); R(11, 6, 3, 7, C.pu); R(11, 6, 1, 6, C.lvio); });
  const hIcon = (roof, wall, lit) => spr(16, 16, R => { for (let i = 0; i < 6; i++) R(7 - i, 2 + i, 2 + i * 2, 1, i % 2 ? roof[0] : roof[1]); R(3, 8, 10, 6, wall); R(7, 10, 3, 4, C.dbr); R(4, 9, 2, 2, lit); R(11, 9, 1, 2, lit); });
  I.home1 = hIcon(['#c4983c', '#e6c364'], C.br, C.y); I.home2 = hIcon(['#a8482c', C.o], STONE[3], C.y); I.home3 = hIcon([C.db, C.c], IRON[2], C.c);

  SPR.npcF.mandor = person({ coat: ramp5(C.o), pants: ramp5(C.db), hair: ramp5(C.dbr), hat: ramp5(C.y), glove: ramp5(C.br), boot: RP.wood, belt: C.dbr, mustache: C.dbr });
  SPR.npc.mandor = SPR.npcF.mandor[0];

  // ---- rumah dari luar: 0 perancah, 1 gubuk, 2 rumah batu, 3 rumah root ----
  const STRAW = ['#5a3c14', '#8f6a26', '#c4983c', '#e6c364', '#fbe7a0'], NEON = ['#0e4a66', '#1f8fb8', C.c, '#b8fbff', '#ffffff'];
  const win = (A, x, y, w, h, col) => { A.box(x, y, w, h, PLANK); A.p(x + 1, y + 1, w - 2, h - 2, col); A.p(x + 2, y + 2, 2, 2, '#fff7d0'); A.p(x + (w >> 1), y + 1, 1, h - 2, PLANK[1]); };
  const door = (A, x, y, w, h) => { A.box(x - 2, y - 2, w + 4, h + 2, PLANK); A.box(x, y, w, h, RP.wood); for (let i = 3; i < w; i += 4) A.on(x + i, y + 1, 1, h - 1, RP.wood[1]); A.p(x + w - 3, y + (h >> 1), 2, 2, C.y); };
  SPR.obj.home = [
    art(70, 68, A => {
      A.box(8, 56, 54, 10, STONE); A.box(12, 34, 32, 23, PLANK); for (let y = 38; y < 56; y += 5) A.on(12, y, 32, 1, PLANK[1]);
      A.p(24, 42, 11, 15, '#1a1420'); A.box(46, 44, 12, 13, STONE);
      for (const x of [3, 23, 43, 63]) A.box(x, 4, 4, 62, PLANK);
      for (const y of [12, 30]) { A.box(1, y, 68, 4, PLANK); A.on(1, y, 68, 1, PLANK[4]); }
      A.ln(7, 30, 23, 16, PLANK[3]); A.ln(47, 16, 63, 30, PLANK[3]); A.ln(27, 30, 43, 16, PLANK[3]);
      A.box(48, 24, 7, 6, ramp5(C.o)); A.box(10, 25, 9, 5, STONE); A.box(30, 6, 12, 6, ramp5(C.y));
    }),
    art(60, 60, A => {
      A.box(9, 28, 42, 30, RP.wood); for (let y = 32; y < 57; y += 5) { A.on(9, y, 42, 1, RP.wood[1]); A.on(9, y + 1, 42, 1, RP.wood[3]); }
      A.box(7, 54, 46, 5, STONE); A.on(9, 33, 42, 3, RP.wood[0]);
      A.poly([[1, 34], [15, 8], [45, 8], [59, 34]], STRAW);
      for (let y = 11, k = 0; y < 34; y += 4, k++) for (let x = 2; x < 58; x += 3) A.on(x + k % 2, y, 1, 3, (x + k) % 2 ? STRAW[1] : STRAW[4]);
      A.box(13, 6, 34, 4, STRAW); A.on(1, 33, 58, 1, STRAW[0]);
      door(A, 25, 40, 11, 18); win(A, 40, 40, 9, 9, '#ffb85a'); A.box(11, 47, 9, 10, RP.wood); A.on(11, 50, 9, 1, IRON[2]); A.on(11, 54, 9, 1, IRON[2]);
    }),
    art(68, 74, A => {
      A.box(48, 4, 9, 20, STONE); A.box(46, 2, 13, 4, STONE);
      A.box(8, 36, 52, 36, STONE); for (let y = 41, k = 0; y < 70; y += 5, k++) { A.on(8, y, 52, 1, STONE[1]); for (let x = 10 + k % 2 * 5; x < 60; x += 10) A.on(x, y - 4, 1, 4, STONE[1]); }
      A.on(8, 41, 52, 3, STONE[0]); A.box(6, 68, 56, 5, STONE);
      const roof = ramp5('#d0603c'); A.poly([[1, 42], [13, 14], [55, 14], [67, 42]], roof);
      for (let y = 17, k = 0; y < 41; y += 5, k++) for (let x = 1; x < 67; x++) { const q = (x + k * 3) % 6; A.on(x, y + (q ? 1 : 0), 1, 1, q ? roof[1] : roof[4]); if (!q) A.on(x, y + 2, 1, 3, roof[1]); }
      A.box(11, 11, 46, 4, roof); A.on(1, 41, 66, 1, roof[0]);
      A.box(28, 21, 12, 12, PLANK); A.p(30, 23, 8, 8, '#ffb85a'); A.p(33, 23, 1, 8, PLANK[1]); A.p(30, 26, 8, 1, PLANK[1]);
      door(A, 28, 50, 12, 22); win(A, 11, 50, 12, 12, '#ffb85a'); win(A, 45, 50, 12, 12, '#ffb85a');
      for (const x of [11, 45]) { A.box(x - 1, 62, 14, 4, RP.wood); for (let i = 0; i < 12; i += 3) A.p(x + i, 60, 2, 3, i % 2 ? '#ff8fb0' : LEAF[0][3]); }
    }),
    art(70, 94, A => {
      A.box(9, 18, 52, 74, IRON); for (let y = 24, k = 0; y < 90; y += 7, k++) { A.on(9, y, 52, 1, IRON[1]); for (let x = 13 + k % 2 * 6; x < 60; x += 12) A.on(x, y - 6, 1, 6, IRON[1]); }
      A.box(5, 14, 60, 7, IRON); A.p(6, 19, 58, 1, C.c); A.box(5, 50, 60, 6, IRON); A.p(6, 54, 58, 1, C.c); A.box(6, 87, 58, 6, STONE);
      for (const x of [9, 59]) A.p(x, 22, 2, 28, NEON[1]);
      A.ell(18, 8, 7, 6, STONE); A.p(17, 7, 3, 2, C.r); A.box(17, 12, 3, 4, IRON); A.ln(50, 14, 50, 1, STONE[3]); A.ln(46, 5, 54, 5, STONE[3]); A.ln(47, 8, 53, 8, STONE[3]); A.p(50, 0, 1, 1, C.r);
      A.box(22, 26, 26, 19, IRON); A.p(24, 28, 22, 15, '#0d2418'); A.p(26, 31, 3, 1, C.lg); A.p(27, 32, 2, 1, C.lg); A.p(26, 33, 3, 1, C.lg); A.p(31, 33, 7, 1, C.lg); A.p(26, 37, 12, 1, C.g); A.p(26, 40, 8, 1, C.g);
      for (const x of [13, 50]) { A.box(x, 62, 8, 14, IRON); A.p(x + 1, 63, 6, 12, NEON[1]); A.p(x + 1, 63, 6, 4, C.c); A.p(x + 2, 64, 2, 2, C.w); }
      A.box(25, 62, 20, 30, IRON); A.p(26, 63, 18, 1, C.lg); A.box(28, 66, 14, 26, RP.cape); A.on(35, 67, 1, 25, RP.cape[0]); A.p(37, 78, 2, 3, C.y);
    }),
  ];

  // rumah tukang di pemukiman: bengkel kayu beratap oranye dengan papan nama palu
  SPR.obj.house[5] = art(64, 68, A => {
    A.box(46, 6, 8, 16, STONE); A.box(45, 4, 10, 4, STONE);
    A.box(8, 34, 48, 32, PLANK); for (let y = 39; y < 62; y += 5) { A.on(8, y, 48, 1, PLANK[1]); A.on(8, y + 1, 48, 1, PLANK[3]); }
    A.box(6, 61, 52, 6, STONE); A.on(8, 38, 48, 3, PLANK[0]);
    const roof = ramp5(C.o); A.poly([[1, 39], [12, 11], [52, 11], [63, 39]], roof);
    for (let y = 14, k = 0; y < 38; y += 5, k++) for (let x = 1; x < 63; x++) { const q = (x + k * 3) % 6; A.on(x, y + (q ? 1 : 0), 1, 1, q ? roof[1] : roof[4]); if (!q) A.on(x, y + 2, 1, 3, roof[1]); }
    A.box(11, 8, 42, 4, roof); A.on(1, 38, 62, 1, roof[0]);
    A.box(23, 20, 18, 13, RP.wood); A.p(31, 22, 2, 9, C.lbr); A.p(27, 22, 10, 3, C.lgr); A.p(27, 22, 10, 1, C.w);
    door(A, 26, 46, 12, 20); win(A, 11, 45, 10, 10, '#ffb85a'); win(A, 43, 45, 10, 10, '#ffb85a');
  });

  // ---- perabot ----
  const bed = rp => art(26, 40, A => { A.box(2, 1, 22, 9, PLANK); A.box(2, 8, 22, 29, PLANK); A.box(4, 8, 18, 27, ['#7a86a0', '#a8b8cc', '#d8e4ec', '#f4f4f4', '#ffffff']); A.box(6, 9, 14, 7, ['#94b0c2', '#c8d6e0', '#f4f4f4', '#ffffff', '#ffffff']); A.box(3, 18, 20, 17, rp); A.on(3, 18, 20, 3, rp[4]); A.box(2, 35, 22, 4, PLANK); });
  SPR.obj.h_bed = [bed(ramp5(C.g)), bed(ramp5(C.r)), bed(ramp5(C.vio))];
  SPR.obj.h_stove = [art(28, 38, A => { A.box(9, 1, 10, 16, STONE); A.box(2, 14, 24, 23, STONE); A.box(0, 12, 28, 4, STONE); A.p(7, 21, 14, 14, '#1a1016'); A.p(9, 28, 10, 7, C.r); A.p(10, 26, 7, 8, C.o); A.p(12, 25, 3, 8, C.y); A.box(7, 33, 14, 3, BARK); })];
  SPR.obj.h_table = [art(36, 28, A => { for (const x of [3, 29]) A.box(x, 16, 4, 11, PLANK); A.box(1, 11, 34, 7, PLANK); A.box(11, 1, 15, 10, IRON); A.p(13, 2, 11, 7, '#0d2418'); A.p(14, 4, 5, 1, C.lg); A.p(14, 6, 3, 1, C.lg); A.box(9, 11, 19, 3, IRON); })];
  SPR.obj.h_shelf = [art(34, 40, A => { A.box(1, 1, 32, 38, PLANK); for (const y of [4, 15, 26]) { A.p(3, y, 28, 9, PLANK[0]); let x = 4, k = y; while (x < 29) { const w = 2 + k % 2, h = 6 + k % 3; A.p(x, y + 9 - h, w, h, [C.r, C.b, C.g, C.y, C.vio, C.o][k++ % 6]); x += w + (k % 4 ? 0 : 2); } } })];
  SPR.obj.h_server = [art(24, 44, A => { A.box(1, 1, 22, 42, IRON); for (let y = 4, k = 0; y < 38; y += 6, k++) { A.p(3, y, 18, 4, '#0d0f18'); A.p(4, y + 1, 2, 1, k % 2 ? C.lg : C.c); A.p(7, y + 1, 1, 1, k % 3 ? C.lg : C.r); A.p(11, y + 1, 8, 1, IRON[2]); } })];
  SPR.obj.h_plant = [SPR.deco.pot[0], SPR.deco.pot[1]]; SPR.obj.h_lamp = [SPR.deco.lamp[0]];
}

// ---------------- MENEBANG & MENAMBANG ----------------
const harvKey = (w, o) => (w.dun ? 'd' + w.dun.id : 'o') + ':' + o.x + ',' + o.y;
const isCut = o => o.cutT != null;
// tebasan mengenai satu benda terdekat dari titik ayun
function harvestSwing(x, y, s) {
  if (W.home || W.arena) return;
  let best = null, bd = 20;
  for (const o of W.objects) {
    if (!HARV[o.type] || isCut(o)) continue;
    const d = Math.hypot(o.x * TS + 8 - x, o.y * TS + 6 - y); if (d < bd) { bd = d; best = o; }
  }
  if (!best) return;
  const o = best, H = HARV[o.type], bx = o.x * TS + 8, by = (o.y + 1) * TS;
  if (!(G.t - o.hitT < 8)) o.dmg = 0; // ditinggal 8 detik: utuh lagi
  o.dmg = (o.dmg || 0) + (s[H.by] || 1); o.hitT = G.t; o.shk = G.t + .3;
  for (let i = 0; i < 6; i++) addPart({ x: bx + (Math.random() - .5) * 10, y: by - 6 - Math.random() * 8, vx: (Math.random() - .5) * 80, vy: -20 - Math.random() * 50, g: 210, fl: by + Math.random() * 5, life: .5 + Math.random() * .4, col: H.col[1 + (Math.random() * (H.col.length - 1) | 0)], s: 2 });
  if (H.by === 'chop') beep(170, .07, 'triangle', .05); else { beep(o.type === 'crystal' ? 1500 : 900, .04, 'square', .02); beep(240, .05, 'triangle', .04); }
  if (o.dmg >= H.hp) harvestDone(o);
}
function harvestDone(o) {
  const bx = o.x * TS + 8, by = (o.y + 1) * TS, ri = (a, b) => a + (Math.random() * (b - a + 1) | 0), cave = W.dun || W.reg[idx(o.x, o.y)] === 2;
  const got = o.type === 'tree' ? { 'Kayu': ri(2, 3) } : o.type === 'deadtree' ? { 'Kayu': ri(1, 2) } : o.type === 'rock' ? { 'Batu': ri(2, 3), 'Bijih Besi': Math.random() < (cave ? .6 : .25) ? 1 : 0 } : { 'Kristal Hash': Math.random() < .3 ? 2 : 1 };
  let k = 0; for (const n in got) if (got[n]) { addItem(n, got[n]); floatText(bx, by - 26 - 10 * k++, `+${got[n]} ${n}`, C.y); }
  G.harv[harvKey(W, o)] = G.playT; cutObj(W, o, G.playT);
  o.fallT = G.t; o.fallD = G.p.x < bx ? 1 : -1;
  miniPatch(W, o.x, o.y); G.shake = Math.max(G.shake, .1); beep(90, .18, 'triangle', .06);
  if (o.type !== 'tree') burst(bx, by - 8, HARV[o.type].col.slice(1), 16, 55);
}
function cutObj(w, o, t) { o.cutT = t; o.dmg = 0; w.solid[o.y * w.w + o.x] = 0; (w.cuts = w.cuts || []).push(o); }
// pasang lagi yang sudah ditebang (dari save, atau saat masuk dungeon). Dipanggil sebelum peta mini digambar.
function applyHarv(w) {
  let n = 0;
  for (const o of w.objects) { if (!HARV[o.type] || isCut(o)) continue; const t = G.harv[harvKey(w, o)]; if (t != null && G.playT - t < HARV_GROW) { cutObj(w, o, t); n++; } }
  return n;
}
const pruneHarv = () => { for (const k in G.harv) if (G.playT - G.harv[k] >= HARV_GROW) delete G.harv[k]; return G.harv; };
function updHarv(dt) {
  if (!W.cuts || !W.cuts.length || (updHarv.t = (updHarv.t || 0) + dt) < .5) return; updHarv.t = 0;
  W.cuts = W.cuts.filter(o => {
    if (G.playT - o.cutT < HARV_GROW) return true;
    const x = o.x * TS + 8, y = o.y * TS + 8, on = e => e && Math.abs(e.x - x) < 16 && Math.abs(e.y - y) < 16; // petaknya sedang ditempati: tunggu
    if (on(G.p) || on(JF) || W.mons.some(m => !m.dead && on(m)) || W.boxes.some(b => !b.opened && b.x === o.x && b.y === o.y)) return true;
    o.cutT = null; o.fallT = null; W.solid[idx(o.x, o.y)] = 1; delete G.harv[harvKey(W, o)]; miniPatch(W, o.x, o.y);
    if (Math.hypot(x - G.p.x, y - G.p.y) < 200) burst(x, y, HARV[o.type].by === 'chop' ? LEAF[0].slice(1) : HARV[o.type].col.slice(1), 10, 30);
    return false;
  });
}
// sisa di tanah (tunggul / kerikil) + pohon yang sedang tumbang
function pushStub(L, b, o, bx, by, cx, cy) {
  const wood = HARV[o.type].by === 'chop', img = wood ? SPR.deco.stump[0] : SPR.deco.pebble[o.type === 'crystal' || W.dun ? 1 : 0];
  L.push({ y: by - (wood ? 0 : 12), f: () => b.drawImage(img, Math.round(bx - img.width / 2 - cx), Math.round(by - img.height - cy)) });
  const u = o.fallT != null ? (G.t - o.fallT) / .7 : 1; if (u >= 1 || !wood) return;
  const S0 = o.type === 'tree' ? [SPR.tree[o.v].trunk, SPR.tree[o.v].crown] : [SPR.obj.deadtree[o.v % 3]];
  L.push({ y: by + .5, f: () => { b.save(); b.globalAlpha = Math.min(1, (1 - u) * 3); b.translate(Math.round(bx - cx), Math.round(by - 4 - cy)); b.rotate(o.fallD * u * u * 1.5); for (const i of S0) b.drawImage(i, -i.width >> 1, 4 - i.height); b.restore(); } });
}
function drawHarvBars(b, cx, cy) {
  for (const o of W.objects) {
    if (!(o.dmg > 0) || isCut(o) || !(G.t - o.hitT < 2.5)) continue;
    const x = Math.round(o.x * TS - 1 - cx), y = Math.round((o.y + 1) * TS + 2 - cy), f = 1 - o.dmg / HARV[o.type].hp;
    b.fillStyle = C.k; b.fillRect(x - 1, y - 1, 20, 5); b.fillStyle = C.dgr; b.fillRect(x, y, 18, 3); b.fillStyle = C.y; b.fillRect(x, y, Math.max(1, Math.round(18 * f)), 3);
  }
}
// serat dari alang-alang & rumput tinggi
function cutFiber(d) { if ((d.k === 'reed' || d.k === 'sreed' || d.k === 'tall') && Math.random() < .35) { addItem('Serat'); floatText(d.x, d.y - 18, '+1 Serat', C.lg); } }

// ---------------- LOKASI RUMAH ----------------
// Rumah 3x2 petak + halaman 1 petak di sekelilingnya (5x4). Boleh di mana saja di Localhost Village & Packet Plains.
// G.home: { lv, x, y, job, until, clr, tk }. (x, y) = pojok kiri atas rumah, null = belum punya lokasi.
// job tukang: 'go' berangkat, 'clear' membersihkan lahan, 'build' membangun, 'back' pulang, null = di tempatnya.
const HOME = { x: null, y: null };
const STALL = { x: VIL.x - 5, y: VIL.y + 9 }; // tempat Mandor Make berjualan, di samping rumahnya (diatur homeSetup)
// pojok kiri atas rumah tukang di pemukiman. Yang kedua cadangan, kalau rumah pemain di save sudah menempati yang pertama.
const TUKANG_AT = [[VIL.x - 8, VIL.y + 7], [VIL.x + 5, VIL.y + 7]];
function tukangSpot() {
  let h = null; try { h = (JSON.parse(localStorage.getItem('cyberworld_save_v1')) || {}).home; } catch (e) { }
  if (!h || h.x == null) return TUKANG_AT[0];
  const kebun = Object.keys(h.farm || {}).map(k => k.split(',').map(Number)); if (h.well) kebun.push(h.well); for (const k in h.pond || {}) kebun.push(k.split(',').map(Number));
  return TUKANG_AT.find(([x, y]) => !(h.x - 1 <= x + 3 && h.x + 3 >= x && h.y - 1 <= y + 2 && h.y + 2 >= y) && !kebun.some(([a, b]) => a >= x && a <= x + 3 && b >= y && b <= y + 2)) || TUKANG_AT[0];
}
const oat = (x, y) => y * OW.w + x;
const homeYard = fn => { for (let y = HOME.y - 1; y <= HOME.y + 2; y++) for (let x = HOME.x - 1; x <= HOME.x + 3; x++) fn(x, y, y >= HOME.y && y < HOME.y + 2 && x >= HOME.x && x < HOME.x + 3); };
const inYard = (x, y) => HOME.x != null && x >= HOME.x - 1 && x <= HOME.x + 3 && y >= HOME.y - 1 && y <= HOME.y + 2;
const LAND_T = new Set([T.GRASS_V, T.GRASS_P, T.TALL, T.FLOWER]);
const LAND_CLEAR = new Set(['tree', 'rock']); // yang dibersihkan tukang
let TK = null; // Mandor Make saat sedang keluar bekerja

// Dipasang setelah dunia selesai dibuat, jadi posisi monster, box, dan dungeon tidak bergeser.
function homeSetup(w) {
  const [hx, hy] = tukangSpot(), at = (x, y) => y * w.w + x, near = (x, y) => x >= hx - 1 && x <= hx + 4 && y >= hy - 1 && y <= hy + 4;
  STALL.x = hx + 3; STALL.y = hy + 2;
  w.objects = w.objects.filter(o => { if (!LAND_CLEAR.has(o.type) || !near(o.x, o.y)) return true; w.solid[at(o.x, o.y)] = 0; w.occ[at(o.x, o.y)] = 0; return false; });
  w.decos = w.decos.filter(d => !near(d.tx, d.ty));
  const house = { type: 'house', x: hx, y: hy, fw: 3, fh: 2, v: 5 }; w.objects.push(house);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) w.solid[at(hx + i, hy + j)] = w.occ[at(hx + i, hy + j)] = 1;
  for (const x of [hx + 1, hx + 2]) { w.tile[at(x, hy + 2)] = T.PATH_V; w.pathM[at(x, hy + 2)] = 1; }
  w.doors.push({ x: hx + 1, y: hy + 1, house, k: 0, tukang: true });
  for (const [k, x, y] of [['log', hx + 4, hy + 1], ['stump', hx - 1, hy + 2], ['pot', hx, hy + 2]]) w.decos.push({ k, v: 0, x: x * TS + 8, y: (y + 1) * TS - 2, tx: x, ty: y, sw: 0 });
  w.decoAt = decoIndex(w.decos);
  const { x, y } = STALL, i = at(x, y);
  w.npcs.push({ id: 'mandor', name: 'Mandor Make', x, y, face: 'down' }); w.solid[i] = 1; w.occ[i] = 1;
}
// petak yang tidak boleh ditimpa rumah: Map indeks -> alasan
function landBlocks() {
  const B = new Map(), add = (x, y, why) => { if (!B.has(oat(x, y))) B.set(oat(x, y), why); }, o1 = OW.homeObj;
  for (const o of OW.objects) if (!LAND_CLEAR.has(o.type) && o !== o1) for (let j = 0; j < o.fh; j++) for (let i = 0; i < o.fw; i++) add(o.x + i, o.y + j, o.type === 'house' ? 'Terkena rumah warga' : 'Terkena bangunan');
  for (const D of OW.dungeons) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) add(D.x + i, D.y + j, 'Terkena gerbang dungeon');
  for (const b of OW.boxes) if (!(b.drop && b.opened)) add(b.x, b.y, 'Terkena Locked Box');
  for (const m of OW.mons) if (m.disguised) add(m.tx, m.ty, 'Terkena Locked Box');
  for (const k of WIL_ID) { const [x0, y0] = WIL[k].at || WIL[k].sarang[0]; for (let j = 0; j < WIL_H; j++) for (let i = 0; i < WIL_W; i++) add(x0 + i, y0 + j, 'Terkena sarang boss'); }
  for (const n of OW.npcs) if (!n.gone || n.id === 'mandor') add(n.x, n.y, 'Terkena NPC');
  for (const d of OW.decos) if (d.k === 'fence' || (d.k === 'pot' && OW.reg[oat(d.tx, d.ty)] === 0)) add(d.tx, d.ty, 'Terkena halaman warga');
  return B;
}
// petak yang bisa dicapai berjalan kaki dari tempat Mandor Make
function landReach() {
  const S0 = new Uint8Array(OW.w * OW.h), q = [oat(STALL.x, STALL.y)]; S0[q[0]] = 1;
  for (let h = 0; h < q.length; h++) for (const d of [1, -1, OW.w, -OW.w]) { const j = q[h] + d; if (j >= 0 && j < S0.length && !S0[j] && !OW.solid[j]) { S0[j] = 1; q.push(j); } }
  return S0;
}
// '' = boleh. bad diisi petak yang bermasalah (untuk warna merah)
function landCheck(hx, hy, P, bad) {
  let why = '', near = false;
  for (let y = hy - 1; y <= hy + 2; y++) for (let x = hx - 1; x <= hx + 3; x++) {
    let r = ''; const i = oat(x, y);
    if (x < 2 || y < 2 || x > OW.w - 3 || y > OW.h - 3 || OW.reg[i] > 1) r = 'Hanya di Localhost Village atau Packet Plains';
    else if (P.blocks.has(i)) r = P.blocks.get(i);
    else if (OW.tile[i] === T.STREAM || OW.tile[i] === T.BRIDGE || OW.tile[i] === T.SWATER) r = 'Terkena sungai';
    else if (OW.pathM[i] || !LAND_T.has(OW.tile[i])) r = 'Terkena jalan';
    else for (const d of [0, 1, -1, OW.w, -OW.w]) if (P.reach[i + d]) near = true;
    if (r) { why = why || r; if (bad) bad.add(i); }
  }
  return why || (near ? '' : 'Tidak bisa didatangi');
}

// ---- mode pilih lokasi: bayangan rumah mengikuti kursor ----
function placeStart(e) {
  if (W !== OW) return;
  G.place = { e, blocks: landBlocks(), reach: landReach(), x: 0, y: 0, why: '', bad: new Set() }; G.press = false; placeMove();
  toast('Pilih lokasi rumah', 'Klik kiri: pilih · klik kanan / Esc: batal. Kamu tetap bisa berjalan.', 4000);
}
function placeMove() {
  const P = G.place, [mx, my] = mouse.on ? mouseWorld() : [G.p.x + DIRV[G.p.dir][0] * 56, G.p.y + DIRV[G.p.dir][1] * 48];
  P.x = Math.floor(mx / TS) - 1; P.y = Math.floor(my / TS) - 1; P.bad.clear(); P.why = landCheck(P.x, P.y, P, P.bad);
}
function placeStop(msg) { if (!G.place) return; G.place = null; if (msg) { toast('Pemilihan lokasi dibatalkan', 'Material dan koinmu tidak dipotong.', 1800); beep(300, .06); } }
function placeKey(code) {
  if (code === 'Escape') placeStop(true); else if (code === 'KeyE' || code === 'Enter' || code === 'Space') placeConfirm();
}
function placeConfirm() {
  const P = G.place; P.blocks = landBlocks(); P.reach = landReach(); P.bad.clear(); P.why = landCheck(P.x, P.y, P, P.bad);
  if (P.why) { toast('Tidak bisa di sini', P.why, 1500); beep(140, .08); return; }
  const n = OW.objects.filter(o => LAND_CLEAR.has(o.type) && !isCut(o) && o.x >= P.x - 1 && o.x <= P.x + 3 && o.y >= P.y - 1 && o.y <= P.y + 2).length;
  dialog([{ who: 'Mandor Make', text: `Bangun ${P.e.item} di sini?\n${n ? `Ada ${n} pohon/batu yang akan kubersihkan. ` : ''}Lokasinya permanen, ya. Ongkosnya ${priceTxt(P.e.price, P.e.cur)}.`, choices: ['Bangun di sini', 'Cari tempat lain'],
    choose: i => { if (i !== 0) return; const why = homeBlock(P.e); G.place = null; if (why) return toast(why); HOME.x = G.home.x = P.x; HOME.y = G.home.y = P.y; homePay(P.e); } }]);
}
function drawPlace(b, cx, cy) {
  const P = G.place;
  if (P) {
    if (G.mode === 'play') placeMove();
    for (let y = P.y - 1; y <= P.y + 2; y++) for (let x = P.x - 1; x <= P.x + 3; x++) {
      const bad = P.bad.has(oat(x, y)) || (P.why && !P.bad.size); b.fillStyle = bad ? 'rgba(220,50,70,.5)' : P.why ? 'rgba(255,205,117,.28)' : 'rgba(120,240,120,.38)'; b.fillRect(x * TS - cx + 1, y * TS - cy + 1, TS - 2, TS - 2);
    }
    const img = SPR.obj.home[1]; b.globalAlpha = P.why ? .4 : .75; b.drawImage(img, Math.round(P.x * TS + 24 - img.width / 2 - cx), (P.y + 2) * TS - img.height - cy); b.globalAlpha = 1;
  } else if (W === OW && (G.home.job === 'go' || G.home.job === 'clear') && !G.home.lv) { // patok lokasi selama tukang di jalan
    const x = (HOME.x - 1) * TS - cx, y = (HOME.y - 1) * TS - cy; b.strokeStyle = C.y; b.lineWidth = 1; b.setLineDash([4, 3]); b.strokeRect(x + .5, y + .5, 5 * TS - 1, 4 * TS - 1); b.setLineDash([]);
    for (const [a, c] of [[0, 0], [5 * TS - 3, 0], [0, 4 * TS - 3], [5 * TS - 3, 4 * TS - 3]]) { b.fillStyle = C.k; b.fillRect(x + a - 1, y + c - 5, 5, 9); b.fillStyle = C.o; b.fillRect(x + a, y + c - 4, 3, 7); }
  }
}
function drawPlaceText(cx, cy) {
  const P = G.place; if (!P || G.mode !== 'play') return; const x = (P.x * TS + 24 - cx) * S, y = ((P.y + 3) * TS - cy) * S + 16;
  txt(P.why || 'Klik kiri: bangun di sini', x, y, P.why ? C.r : C.lg, 9); txt('Esc: batal', x, y + 16, C.lgr, 8);
}

// ---------------- MANDOR MAKE ----------------
function mandorTalk() {
  if (G.flags.metMandor) return openShop('mandor');
  dialog([
    { who: 'Mandor Make', text: 'Yo! Namaku Make. Apa pun yang mau kamu bangun, tinggal suruh aku. Asal dependensinya lengkap.' },
    { who: 'Mandor Make', text: 'Mau punya rumah? Bawa material dan ongkos tukang, lalu pilih sendiri lokasinya, di Localhost Village atau Packet Plains. Aku yang datang, membersihkan lahannya, dan membangun di situ.\nSetelah punya rumah, tanah di sekitarnya bisa kamu jadikan kebun. Alat dan bijinya ada di tab TANI.' },
    { who: 'Mandor Make', text: 'Kayu dari pohon, batu dari bongkahan batu, serat dari alang-alang. Pakai pedang bisa, tapi KAPAK dan BELIUNG jauh lebih cepat.\nMaterial sisa juga kubeli.' },
  ], () => { G.flags.metMandor = true; openShop('mandor'); });
}
function workerTalk() {
  const J = G.home.job, left = Math.max(1, Math.ceil(G.home.until - G.playT));
  TK.face = G.p.x < TK.x ? -1 : 1;
  if (J === 'back') return openShop('mandor');
  say('Mandor Make', J === 'go' ? 'Aku lagi jalan ke lokasi. Ikut saja kalau mau lihat.' : J === 'clear' ? 'Awas, minggir sedikit. Lahannya kubersihkan dulu.' : `Sabar, masih di-compile. Sekitar ${left} detik lagi. Tokoku buka lagi setelah ini selesai.`);
}
const homeBusy = () => !!G.home.job && G.home.job !== 'back';
const homeMissing = k => { const m = HOME_LV[k].mat; return Object.keys(m).filter(n => (G.inv[n] || 0) < m[n]); };
function homeBlock(e) {
  if (G.home.lv >= e.home) return 'Sudah dibangun';
  if (homeBusy()) return e.home === G.home.lv + 1 ? 'Sedang dibangun' : 'Tukang sibuk';
  if (e.home > G.home.lv + 1) return `Bangun ${HOME_LV[e.home - 1].name} dulu`;
  if (homeMissing(e.home).length) return 'Material kurang';
  return G[e.cur] < e.price ? 'Saldo kurang' : '';
}
// Gubuk: pilih lokasi dulu, bayar setelah dikonfirmasi. Upgrade: langsung di lokasi yang sama.
function homeBuy(e) { closeShop(); if (HOME.x == null) placeStart(e); else homePay(e); }
function homePay(e) {
  const m = HOME_LV[e.home].mat; for (const n in m) G.inv[n] -= m[n];
  spendCoin(e.cur, e.price); updateHUD();
  G.home.clr = G.home.clr || []; workerOut(); workerJob('go'); chime();
  toast(`${e.item} dipesan`, 'Mandor Make berangkat ke lokasi rumahmu.', 2600);
}
const homeNeed = k => Object.entries(HOME_LV[k].mat).map(([n, q]) => `${(G.inv[n] || 0) >= q ? '✓' : '✕'} ${n}: ${G.inv[n] || 0} / ${q}`).join('\n');

// ---- tukang keluar bekerja ----
const mandorNPC = () => OW.npcs.find(n => n.id === 'mandor');
function workerOut(at) { // dari NPC diam jadi tukang yang bisa berjalan
  if (!TK) TK = { x: at ? at[0] : STALL.x * TS + 8, y: at ? at[1] : STALL.y * TS + 14, face: 1, anim: 0, path: null, i: 0, hit: 0, act: null, moving: false };
  const n = mandorNPC(), i = oat(STALL.x, STALL.y); n.gone = true; OW.solid[i] = 0; OW.occ[i] = 0;
  if (W === OW) buildInter();
}
function workerHome() { // kembali jadi NPC toko
  const n = mandorNPC(), i = oat(STALL.x, STALL.y); n.gone = false; OW.solid[i] = 1; OW.occ[i] = 1; TK = null; G.home.job = null; G.home.tk = null;
  if (W === OW) buildInter();
}
function workerJob(j) { G.home.job = j; TK.path = null; TK.act = null; TK.moving = false; TK.b = null; }
// jalur terpendek (8 arah, tanpa memotong sudut) dari petak tukang ke petak yang memenuhi goal(x, y)
function workerPath(goal) {
  const w = OW.w, s = oat(Math.floor(TK.x / TS), Math.floor((TK.y - 2) / TS)), from = new Int32Array(w * OW.h).fill(-1), q = [s]; from[s] = s;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % w, y = i / w | 0;
    if (goal(x, y) && (i === s || !OW.solid[i])) { const P = []; for (let k = i; k !== s; k = from[k]) P.push(k); return P.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const X = x + dx, Y = y + dy, j = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= OW.h || from[j] >= 0 || OW.solid[j]) continue;
      if (dx && dy && (OW.solid[y * w + X] || OW.solid[Y * w + x])) continue;
      from[j] = i; q.push(j);
    }
  }
  return null;
}
// berjalan menuju goal; true = sudah sampai. Kalau jalannya tertutup di tengah jalan, jalur dihitung ulang.
function workerGo(goal, dt, spd = 88) {
  if (!TK.path) { TK.path = workerPath(goal) || []; TK.i = 0; }
  const k = TK.path[TK.i]; if (k == null) { TK.path = null; TK.moving = false; return true; }
  if (OW.solid[k]) { TK.path = null; return false; }
  const gx = (k % OW.w) * TS + 8, gy = (k / OW.w | 0) * TS + 12, dx = gx - TK.x, dy = gy - TK.y, d = Math.hypot(dx, dy), v = spd * dt;
  TK.moving = true; TK.anim += dt; if (Math.abs(dx) > 1) TK.face = dx < 0 ? -1 : 1;
  if (d <= v) { TK.x = gx; TK.y = gy; TK.i++; } else { TK.x += dx / d * v; TK.y += dy / d * v; }
  return false;
}
// Membangun: ambil bahan di tumpukan, bawa ke salah satu sisi rumah, palu beberapa kali, kembali lagi.
const PILE = () => [HOME.x + 3, HOME.y + 2], BUILD_AT = [[0, 2], [-1, 1], [2, 2], [3, 0], [-1, 2], [3, 1], [1, 2], [-1, 0]]; // relatif ke pojok rumah
function workerBuild(dt) {
  const B = TK.b = TK.b || { s: 'take', k: 0, at: false, cd: 0, n: 0, mat: null };
  const [gx, gy] = B.s === 'take' ? PILE() : [HOME.x + BUILD_AT[B.k][0], HOME.y + BUILD_AT[B.k][1]];
  if (!B.at) { if (workerGo((x, y) => x === gx && y === gy, dt, B.mat ? 46 : 62)) { B.at = true; B.cd = .35; B.n = 0; } return; }
  const mx = (HOME.x + 1.5) * TS, my = (HOME.y + 2) * TS; TK.face = B.s === 'take' ? 1 : TK.x < mx ? 1 : -1;
  if ((B.cd -= dt) > 0) return;
  if (B.s === 'take') { B.mat = B.k % 2 ? 'm_batu' : 'm_kayu'; B.s = 'work'; B.at = false; if (seen(TK.x, TK.y)) beep(220, .05, 'triangle', .02); return; }
  if (B.n++ < 5) {
    B.mat = null; B.cd = .5; TK.hit = .3;
    if (seen(mx, my)) { burst(TK.x + TK.face * 12, TK.y - 12 - Math.random() * 8, [PLANK[3], PLANK[4], STONE[3]], 5, 30); beep(300 + Math.random() * 200, .03, 'square', .012); }
    return;
  }
  B.s = 'take'; B.at = false; B.k = (B.k + 1) % BUILD_AT.length;
}
const seen = (x, y) => W === OW && Math.hypot(G.p.x - x, G.p.y - y) < 190;
function updHome(dt) {
  if (!G.home.job || !TK) return;
  const J = G.home.job; TK.moving = false; if (TK.hit > 0) TK.hit -= dt;
  if (J === 'go') { if (workerGo(inYard, dt)) workerJob('clear'); }
  else if (J === 'clear') {
    if (!TK.act) TK.act = OW.objects.filter(o => LAND_CLEAR.has(o.type) && !o.rm && inYard(o.x, o.y)).sort((a, b) => Math.hypot(a.x * TS - TK.x, a.y * TS - TK.y) - Math.hypot(b.x * TS - TK.x, b.y * TS - TK.y))[0] || 'done';
    const o = TK.act;
    if (o === 'done') { if (workerGo((x, y) => x === HOME.x + 3 && y === HOME.y + 2, dt)) { homeSite(); TK.x = (HOME.x + 3) * TS + 8; TK.y = (HOME.y + 2) * TS + 12; G.home.until = G.playT + HOME_BUILD; workerJob('build'); homeRefresh(); } }
    else if (!TK.near) TK.near = workerGo((x, y) => Math.abs(x - o.x) < 2 && Math.abs(y - o.y) < 2, dt);
    else if ((TK.cd = (TK.cd || 0) - dt) <= 0) { // tiga pukulan per benda, sisa tunggul satu pukulan
      const bx = o.x * TS + 8, by = (o.y + 1) * TS, H = HARV[o.type]; TK.cd = .45; TK.hit = .3; TK.face = bx < TK.x ? -1 : 1; TK.n = (TK.n || 0) + 1;
      if (seen(bx, by)) { o.shk = G.t + .3; burst(bx, by - 8, H.col.slice(1), 8, 45); beep(H.by === 'chop' ? 170 : 900, .06, H.by === 'chop' ? 'triangle' : 'square', .03); }
      if (TK.n >= 3 || isCut(o)) { landRemove(o); TK.n = 0; TK.act = null; TK.near = false; }
    }
  } else if (J === 'build') {
    if (HOME.x == null) return workerHome();
    workerBuild(dt);
    if (G.playT >= G.home.until) homeDone();
  } else if (J === 'back') {
    if (workerGo((x, y) => x === STALL.x && y === STALL.y, dt)) {
      const sx = STALL.x * TS + 8, sy = STALL.y * TS + 8, on = e => e && Math.abs(e.x - sx) < 15 && Math.abs(e.y - sy) < 15;
      if (!(W === OW && (on(G.p) || on(JF)))) return workerHome(); // tempatnya diinjak pemain: tunggu di situ
    }
  }
  if (TK) G.home.tk = [Math.round(TK.x), Math.round(TK.y)];
  if (OW.objects.some(o => o.rm && !(G.t - o.fallT < .75))) OW.objects = OW.objects.filter(o => !o.rm || G.t - o.fallT < .75);
}
function homeDone() {
  G.home.until = null; G.home.lv++; workerJob('back'); homeRefresh(); wellPlace(); const H = HOME_LV[G.home.lv], bx = (HOME.x + 1.5) * TS, by = (HOME.y + 2) * TS;
  if (W === OW) burst(bx, by - 24, [C.y, C.w, H.col], 40, 90);
  banner(`${H.name.toUpperCase()} SELESAI!`, 'Datangi pintunya untuk masuk. Lokasinya ada di peta [M]', H.col); chime();
}
// buang pohon / batu dari lahan untuk selamanya, termasuk bayangannya di tanah
function landRemove(o, quiet) {
  const key = o.x + ',' + o.y; if (!G.home.clr.includes(key)) G.home.clr.push(key);
  const [rx, ry, dy] = o.type === 'tree' ? [21, 8, -5] : [11, 4, -2], X = o.x * TS + 10, Y = (o.y + 1) * TS + dy + 1, c = OW.ground.getContext('2d'), im = c.getImageData(X - rx, Y - ry, rx * 2, ry * 2), d = im.data;
  for (let j = 0; j < ry * 2; j++) { const w = Math.round(rx * Math.sqrt(1 - ((j - ry + .5) / ry) ** 2)); for (let i = rx - w; i < rx + w; i++) { const k = (j * rx * 2 + i) * 4; for (let q = 0; q < 3; q++) d[k + q] = (d[k + q] - .26 * (q === 2 ? 36 : 10)) / .74; } }
  c.putImageData(im, X - rx, Y - ry);
  const i = oat(o.x, o.y), was = isCut(o); OW.solid[i] = 0; OW.occ[i] = 0; delete G.harv[harvKey(OW, o)]; if (OW.cuts) OW.cuts = OW.cuts.filter(q => q !== o);
  o.cutT = o.cutT || G.playT; o.rm = true; o.fallT = quiet ? -99 : was ? G.t - .5 : G.t; o.fallD = TK && TK.x > X ? -1 : 1;
  if (quiet) OW.objects = OW.objects.filter(q => q !== o); else { miniPatch(OW, o.x, o.y); if (seen(X, Y)) beep(90, .18, 'triangle', .06); }
}
const freeTile = (x, y) => { // petak kosong terdekat di luar lahan rumah
  for (let r = 0; r < 14; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) { const X = x + i, Y = y + j; if (X > 1 && Y > 1 && X < OW.w - 2 && Y < OW.h - 2 && !OW.solid[oat(X, Y)] && !inYard(X, Y)) return [X, Y]; }
  return [VIL.x, VIL.y + 3];
};
// lahan jadi halaman tanah + petak rumah jadi padat. Yang sedang berdiri di situ digeser keluar.
function homeSite() {
  const c = OW.ground.getContext('2d'), { DX, DY } = edgeNoise(), GT = homeSite.gt = homeSite.gt || groundTex()[3], X0 = (HOME.x - 1) * TS, Y0 = (HOME.y - 1) * TS, w = 5 * TS, h = 4 * TS;
  if (OW.decos.some(d => inYard(d.tx, d.ty))) { OW.decos = OW.decos.filter(d => !inYard(d.tx, d.ty)); OW.decoAt = decoIndex(OW.decos); }
  homeYard((x, y, core) => { const i = oat(x, y); OW.tile[i] = T.DIRT; OW.occ[i] = 1; if (core) OW.solid[i] = 1; });
  const dist = (x, y) => { const n = (y & 255) << 8 | (x & 255), qx = Math.max(X0 + 8 - x, x - (X0 + w - 8), 0), qy = Math.max(Y0 + 8 - y, y - (Y0 + h - 8), 0); return Math.hypot(qx, qy) + DX[n] * .7; }; // tepi bergelombang
  const im = c.getImageData(X0 - 6, Y0 - 6, w + 12, h + 12), o = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h + 12; y++) for (let x = 0; x < w + 12; x++) { const wx = X0 - 6 + x, wy = Y0 - 6 + y, d = dist(wx, wy); if (d < 10) o[y * (w + 12) + x] = d > 8 ? mulC(GT[(wy & 127) << 7 | (wx & 127)], .74) : GT[(wy & 127) << 7 | (wx & 127)]; }
  c.putImageData(im, X0 - 6, Y0 - 6); pxEllipse(c, HOME.x * TS + 26, (HOME.y + 2) * TS - 2, 32, 7, 'rgba(10,10,36,.26)');
  if (!OW.homeObj) { OW.homeObj = { type: 'home', x: HOME.x, y: HOME.y, fw: 3, fh: 2, v: 0 }; OW.objects.push(OW.homeObj); }
  const inCore = (x, y) => x > HOME.x * TS - 8 && x < (HOME.x + 3) * TS + 8 && y > HOME.y * TS - 4 && y < (HOME.y + 2) * TS + 6;
  for (const m of OW.mons) {
    if (inCore(m.hx, m.hy)) { const [x, y] = freeTile(Math.floor(m.hx / TS), Math.floor(m.hy / TS)); m.hx = x * TS + 8; m.hy = y * TS + 12; }
    if (inCore(m.x, m.y)) { const [x, y] = freeTile(Math.floor(m.x / TS), Math.floor(m.y / TS)); m.x = x * TS + 8; m.y = y * TS + 12; }
  }
  if (W === OW) for (const e of [G.p, JF]) if (e && inCore(e.x, e.y)) { e.x = (HOME.x + 1) * TS + 8; e.y = (HOME.y + 2) * TS + 12; }
  OW.boxes = OW.boxes.filter(b => !(b.drop && b.opened && inYard(b.x, b.y)));
  for (const b of OW.boxes) if (inYard(b.x, b.y)) { // box jatuhan monster yang mendarat saat tukang bekerja: dipindah ke luar halaman
    const core = b.x >= HOME.x && b.x < HOME.x + 3 && b.y >= HOME.y && b.y < HOME.y + 2, i = oat(b.x, b.y); if (!core) { OW.solid[i] = 0; OW.occ[i] = 0; }
    [b.x, b.y] = freeTile(b.x, b.y); OW.solid[oat(b.x, b.y)] = 1; OW.occ[oat(b.x, b.y)] = 1;
  }
  homeRefresh();
}
function homeRefresh() { OW.homeObj.v = G.home.job === 'build' ? 0 : G.home.lv; miniPatch(OW, HOME.x + 1, HOME.y); if (W === OW) buildInter(); }
// pasang lagi keadaan rumah dari save
function homeLoad(h) {
  if (!h) return;
  G.home = { lv: 0, x: null, y: null, job: null, until: null, clr: [], tk: null, ...h };
  if (G.home.x == null && (G.home.lv || G.home.until != null)) { G.home.x = VIL.x + 12; G.home.y = VIL.y + 13; if (G.home.until != null) G.home.job = 'build'; } // save versi lahan tetap
  if (G.home.x == null) return;
  HOME.x = G.home.x; HOME.y = G.home.y;
  const site = G.home.lv > 0 || G.home.job === 'build';
  for (const o of OW.objects.slice()) if (LAND_CLEAR.has(o.type) && (G.home.clr.includes(o.x + ',' + o.y) || (site && inYard(o.x, o.y)))) landRemove(o, true);
  if (G.home.job === 'back') G.home.job = null;
  if (G.home.job) workerOut(G.home.job === 'build' ? [(HOME.x + 3) * TS + 8, (HOME.y + 2) * TS + 12] : G.home.tk);
  if (site) homeSite();
  farmLoad();
  bakeMini(OW);
}
function drawWorker(L, b, cx, cy) {
  if (!TK || W !== OW) return;
  const F = TK.face < 0 ? (drawWorker.l = drawWorker.l || SPR.npcF.mandor.map(flipH)) : SPR.npcF.mandor, fr = TK.hit > 0 ? FR_ATK + (TK.hit < .18 ? 1 : 0) : TK.moving ? FR_WALK + Math.floor(TK.anim * 8) % 4 : Math.floor(G.t * 1.6) % 2;
  const B = G.home.job === 'build' && TK.b;
  if (G.home.job === 'build') { // tumpukan bahan, makin sedikit menjelang selesai
    const [px, py] = PILE(), n = Math.max(1, Math.ceil((G.home.until - G.playT) / HOME_BUILD * 5)), X = px * TS + 11 - cx, Y = py * TS + 6 - cy;
    L.push({ y: py * TS + 8, f: () => { shadow(X + 7, Y + 7, 20); for (let i = 0; i < n; i++) b.drawImage(SPR.item[i % 2 ? 'm_batu' : 'm_kayu'], X + [0, 7, 3, -3, 5][i], Y - 8 - [0, 0, 5, 2, 9][i], 14, 14); } });
  }
  L.push({ y: TK.y + .3, f: () => {
    shadow(Math.round(TK.x - cx), Math.round(TK.y + 1 - cy), 14); b.drawImage(F[fr], Math.round(TK.x - 12 - cx), Math.round(TK.y - 28 - cy));
    if (G.home.job === 'back' || (TK.moving && G.home.job === 'go')) return;
    if (B && B.mat) { b.drawImage(SPR.item[B.mat], Math.round(TK.x - 7 + TK.face * 3 - cx), Math.round(TK.y - 19 - (TK.moving ? Math.floor(TK.anim * 8) % 2 : 0) - cy), 14, 14); return; } // memanggul bahan
    const u = TK.hit > 0 ? 1 - TK.hit / .3 : 0, tool = G.home.job === 'clear' && TK.act && TK.act.type === 'rock' ? 'pick' : B ? 'hammer' : 'axe'; // alat di tangan
    b.save(); b.translate(Math.round(TK.x + TK.face * 7 - cx), Math.round(TK.y - 9 - cy)); b.scale(TK.face, 1); b.rotate(-.6 + 1.7 * u); b.drawImage(SPR.item[tool], -2, -13, 16, 16); b.restore();
  } });
}
function homeDoor() {
  if (G.home.job === 'build') return say('Rumahmu', `Masih dibangun. Sekitar ${Math.max(1, Math.ceil(G.home.until - G.playT))} detik lagi.`);
  enterHome();
}

// ---------------- DI DALAM RUMAH ----------------
const HMW = 44, HMH = 36, HOME_D = { id: 'home', get x() { return HOME.x + 1; }, get y() { return HOME.y + 1; }, name: 'Rumahku', lv: [0, 0] };
function genHome(lv) {
  const N = HMW * HMH, [w, h] = [[8, 6], [11, 7], [14, 9]][lv - 1], rx = (HMW - w) >> 1, ry = (HMH - h) >> 1;
  const tile = new Uint8Array(N).fill(T.DWALL1), solid = new Uint8Array(N).fill(1), at = (x, y) => y * HMW + x;
  for (let y = ry; y < ry + h; y++) for (let x = rx; x < rx + w; x++) { tile[at(x, y)] = lv === 3 ? T.METAL : T.BOARD; solid[at(x, y)] = 0; }
  const objects = [], put = (type, x, y, fw, fh, o = {}) => { const q = { type, x: rx + x, y: ry + y, fw, fh, v: 0, ...o }; objects.push(q); for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) solid[at(q.x + i, q.y + j)] = 1; return q; };
  const bed = put('h_bed', w - 2, 0, 1, 2, { v: lv - 1 });
  put('h_stove', 1, 0, 1, 1, { light: 'yel', lh: 10 }); put('h_table', 1, h - 3, 2, 1, { light: 'green', lh: 20 }); put('h_plant', w - 1, h - 1, 1, 1);
  if (lv > 1) { put('h_shelf', 3, 0, 2, 1); put('h_lamp', w - 4, 0, 1, 1, { light: 'yel', lh: 34 }); put('h_plant', 0, h - 1, 1, 1, { v: 1 }); }
  if (lv > 2) { put('h_shelf', 5, 0, 2, 1); put('h_server', w - 1, 4, 1, 1, { light: 'cyan', lh: 22 }); put('h_server', w - 1, 6, 1, 1, { light: 'cyan', lh: 22 }); }
  const door = [rx + (w >> 1), ry + h - 1];
  petiPasangSemua({ w: HMW, solid, objects, door, room: { x: rx, y: ry, w, h } });
  return { w: HMW, h: HMH, home: lv, room: { x: rx, y: ry, w, h }, theme: { region: 0, dark: .3, light: 'yel', col: HOME_LV[lv].col, sub: HOME_LV[lv].sub },
    tile, solid, reg: new Uint8Array(N), pathM: new Uint8Array(N), occ: new Uint8Array(N), objects, bed, door, npcs: [], boxes: [], signs: [], kiosks: [], doors: [], mons: [], centers: [], decos: [] };
}
function bakeHome(w) {
  const g = mkCanvas(w.w * TS, w.h * TS), c = g.getContext('2d'), { x, y, w: rw, h: rh } = w.room, X = x * TS, Y = y * TS, PW = rw * TS, PH = rh * TS, lv = w.home;
  const R = (a, b, ww, hh, col) => { c.fillStyle = col; c.fillRect(a, b, ww, hh); };
  R(0, 0, g.width, g.height, '#0b0912');
  const wall = [RP.wood, STONE, IRON][lv - 1], fl = lv === 3 ? ['#23263a', '#2c3048', '#363b56', '#1a1c2c'] : lv === 2 ? ['#7a4c30', '#8a5838', '#966244', '#4a2c20'] : ['#6b4836', '#785240', '#83604a', '#3e2a22'];
  R(X - 8, Y - 40, PW + 16, PH + 48, wall[0]); R(X - 7, Y - 39, PW + 14, PH + 46, wall[1]); R(X - 7, Y - 39, PW + 14, 2, wall[3]); // tebal dinding
  R(X, Y - 32, PW, 32, wall[2]);
  if (lv === 1) for (let j = 0; j < 32; j += 8) { R(X, Y - 32 + j, PW, 1, wall[3]); R(X, Y - 25 + j, PW, 1, wall[1]); }
  else for (let j = 0, k = 0; j < 32; j += 8, k++) { R(X, Y - 25 + j, PW, 1, wall[1]); for (let i = k % 2 * 8 + 4; i < PW; i += 16) R(X + i, Y - 32 + j, 1, 7, wall[1]); }
  R(X, Y - 3, PW, 3, wall[0]);
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) { // lantai: papan, atau ubin logam di Rumah Root
    const q = lv === 3 ? 16 : 8, row = j / q | 0, off = lv === 3 ? 0 : row * 23 % 48, len = lv === 3 ? 16 : 48, col = (i + off) / len | 0;
    const line = j % q === q - 1 || (i + off) % len === 0; c.fillStyle = line ? fl[3] : fl[hash2(col, row, 700) * 3 | 0]; c.fillRect(X + i, Y + j, 1, 1);
  }
  R(X, Y, PW, 4, 'rgba(8,4,18,.4)'); R(X, Y, 3, PH, 'rgba(8,4,18,.25)');
  if (lv === 3) { R(X, Y - 30, PW, 1, C.c); R(X, Y + PH - 1, PW, 1, '#1f8fb8'); }
  // jendela
  const wx = X + (lv === 1 ? 3.6 : lv === 2 ? 5.6 : 8) * TS; R(wx, Y - 27, 20, 17, PLANK[1]); R(wx + 2, Y - 25, 16, 13, '#3b5dc9'); R(wx + 2, Y - 18, 16, 6, LEAF[0][2]); R(wx + 4, Y - 24, 4, 3, C.c); R(wx + 9, Y - 25, 1, 13, PLANK[1]); R(wx, Y - 10, 20, 2, PLANK[3]);
  // karpet + keset pintu
  const rc = [ramp5(C.g), ramp5(C.r), ramp5(C.vio)][lv - 1], kw = Math.min(rw - 4, 6) * TS, kh = (rh - 4) * TS, kx = X + (PW - kw >> 1), ky = Y + 2 * TS + 4;
  R(kx, ky, kw, kh, rc[1]); R(kx + 2, ky + 2, kw - 4, kh - 4, C.y); R(kx + 3, ky + 3, kw - 6, kh - 6, rc[2]); for (let i = 8; i < kw - 8; i += 8) R(kx + i, ky + (kh >> 1) - 1, 3, 3, rc[3]);
  const [dx, dy] = w.door; R(dx * TS - 4, dy * TS + 5, 24, 10, '#5c3a24'); R(dx * TS - 3, dy * TS + 6, 22, 8, '#b07a4a'); R(dx * TS - 4, dy * TS + 16, 24, 8, '#1a1420'); R(dx * TS - 2, dy * TS + 16, 20, 8, '#a7f070'); R(dx * TS, dy * TS + 18, 16, 6, '#f4ffe0');
  for (const o of w.objects) pxEllipse(c, o.x * TS + o.fw * 8 + 1, (o.y + o.fh) * TS - 1, o.fw * 8 + 3, 4, 'rgba(8,4,18,.35)');
  w.ground = g;
}
function enterHome() {
  MW = HMW; MH = HMH; const N = genHome(G.home.lv), H = HOME_LV[G.home.lv]; bakeWorld(N);
  G.dun = HOME_D; switchWorld(N);
  G.p.x = N.door[0] * TS + 8; G.p.y = N.door[1] * TS + 6; G.p.dir = 'up';
  G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2; G.dark = N.theme.dark;
  banner(H.name.toUpperCase(), H.sub, H.col); $('regName').textContent = H.name; $('regName').style.color = H.col; $('regLv').textContent = 'Rumahmu';
  beep(330, .08, 'triangle', .04); setTimeout(() => beep(440, .1, 'triangle', .04), 90);
}
function homeInter() {
  INTER.push({ kind: 'homeexit', x: W.door[0] * TS + 8, y: W.door[1] * TS + 14, label: 'Keluar', r: 16 });
  if (W.bed) INTER.push({ kind: 'bed', x: W.bed.x * TS + 8, y: W.bed.y * TS + 22, label: 'Tidur', r: 28 });
}
function homeSleep() {
  G.hp = maxHP(); G.cpu = maxCPU(); G.flags.cp = [HOME.x + 1, HOME.y + 2]; const ok = save(); G.iris = performance.now(); updateBars(); chime();
  say('Kasur', `> systemctl suspend... ${ok ? 'OK' : 'GAGAL'}\n` + (ok ? 'Kamu tidur nyenyak. Integrity dan CPU pulih, progres tersimpan.\nTitik respawn dipindah ke depan rumahmu.' : 'Integrity dan CPU pulih, tapi penyimpanan browser tidak tersedia.'));
}
