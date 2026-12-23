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
  'Jagung Kernel': { icon: 'c_jagung', seed: 'Biji Jagung', sIcon: 's_jagung', t: 600, n: [3, 4], price: 38, seedPrice: 70, hp: 40, cpu: 40, col: C.y, desc: 'Satu tongkol berisi ratusan kernel, semuanya stabil.' },
};
const CROP_SEED = Object.fromEntries(Object.entries(CROPS).map(([n, c]) => [c.seed, n]));
const PUPUK = {
  'Kompos': { icon: 'f_kompos', price: 20, rate: 1.5, mul: 1, col: C.lbr, desc: 'Pupuk dari daun kering dan log lama yang sudah dirotasi.\nTanaman di petak itu tumbuh 1,5x lebih cepat sampai dipanen.' },
  'Pupuk NPK': { icon: 'f_npk', price: 60, rate: 1, mul: 2, col: C.c, desc: 'Nitrogen, Fosfor, Kalium. Bukan NPM, jadi tanpa node_modules.\nHasil panen di petak itu 2x lipat.' },
};
const WET = 120, CAN_MAX = 10, REACH = 40; // lama basah (detik), isi gembor, jangkauan alat (pixel)
const minTxt = s => s < 60 ? `${Math.max(1, Math.ceil(s))} dtk` : `${Math.ceil(s / 60)} mnt`;

const FARM_GEAR = {
  'Cangkul': { icon: 'hoe', type: 'alat', cpu: 2, cd: .4, kind: 'farm', job: 'hoe' },
  'Gembor': { icon: 'can', type: 'alat', cpu: 0, cd: .35, kind: 'farm', job: 'water' },
  'Sprinkler': { icon: 'sprinkler', type: 'alat', cpu: 0, cd: .4, kind: 'farm', job: 'sprinkler', stack: true },
};
Object.assign(MAT_ITEMS, {
  'Cangkul': { icon: 'hoe', type: 'Alat tani · item hotbar', desc: 'Menggemburkan tanah di wilayah rumahmu supaya bisa ditanami.\nDipakai ke sprinkler untuk mengambilnya lagi. Dijual Mandor Make.' },
  'Gembor': { icon: 'can', type: 'Alat tani · item hotbar', desc: `Menyiram petak kebun. Sekali siram basah ${WET / 60} menit, isinya cukup untuk ${CAN_MAX} siraman.\nIsi ulang di sumur rumahmu, air mancur desa, atau tepi sungai.` },
  'Sprinkler': { icon: 'sprinkler', type: 'Alat tani · item hotbar', desc: 'Menyiram otomatis 8 petak di sekelilingnya, terus-menerus.\nTaruh di petak kosong di wilayah rumahmu. Ambil lagi dengan Cangkul.' },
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
  { item: 'Cangkul', price: 120, cur: 'alk' }, { item: 'Gembor', price: 120, cur: 'alk' },
  ...Object.values(CROPS).map(c => ({ item: c.seed, price: c.seedPrice, cur: 'alk' })),
  ...Object.keys(PUPUK).map(n => ({ item: n, price: PUPUK[n].price, cur: 'alk' })),
  { item: 'Sprinkler', price: 900, cur: 'alk' },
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
  I.hammer = spr(16, 16, R => { handle(R); R(8, 0, 4, 3, C.lgr); R(10, 2, 4, 3, C.lgr); R(12, 4, 3, 3, C.gr); R(8, 0, 3, 1, C.w); });
  I.can = spr(16, 16, R => { R(4, 6, 8, 8, C.b); R(4, 6, 8, 1, C.c); R(4, 7, 2, 6, C.lb); R(10, 7, 2, 7, C.db); R(12, 9, 2, 2, C.b); R(13, 7, 2, 3, C.b); R(13, 5, 3, 2, C.lgr); R(5, 2, 6, 1, C.lgr); R(4, 3, 1, 3, C.lgr); R(11, 3, 1, 3, C.lgr); });
  I.sprinkler = spr(16, 16, R => { R(7, 6, 2, 7, C.lgr); R(4, 12, 8, 2, C.gr); R(3, 4, 10, 2, C.b); R(3, 4, 10, 1, C.lb); R(7, 2, 2, 2, C.y); R(1, 2, 1, 1, C.c); R(14, 2, 1, 1, C.c); R(2, 7, 1, 2, C.c); R(13, 7, 1, 2, C.c); });
  I.f_kompos = spr(16, 16, R => { R(3, 5, 10, 9, C.br); R(3, 5, 10, 1, C.lbr); R(4, 3, 8, 2, C.dbr); R(5, 2, 3, 2, L[3]); R(9, 1, 2, 3, L[4]); R(6, 8, 4, 3, L[3]); R(7, 7, 2, 5, L[4]); });
  I.f_npk = spr(16, 16, R => { R(3, 3, 10, 11, C.w); R(3, 3, 10, 2, C.lb); R(11, 5, 2, 9, C.lgr); R(4, 8, 2, 4, C.lg); R(7, 8, 2, 4, C.o); R(10, 8, 2, 4, C.vio); R(4, 2, 8, 1, C.lgr); });
  I.c_kentang = spr(16, 16, R => { R(3, 5, 9, 7, '#c4925a'); R(4, 4, 8, 9, '#c4925a'); R(5, 4, 5, 2, '#e6bd84'); R(4, 6, 2, 3, '#e6bd84'); R(10, 9, 2, 3, '#8f6238'); R(7, 7, 1, 1, '#6b4836'); R(9, 10, 1, 1, '#6b4836'); R(6, 10, 1, 1, '#6b4836'); });
  I.c_tomat = spr(16, 16, R => { R(3, 6, 10, 7, C.r); R(4, 5, 8, 9, C.r); R(5, 6, 2, 3, '#ff9a8a'); R(10, 10, 2, 3, '#7a2234'); R(5, 4, 6, 1, L[3]); R(7, 2, 2, 4, L[2]); R(4, 5, 2, 1, L[3]); R(10, 5, 2, 1, L[3]); });
  I.c_cabai = spr(16, 16, R => { R(9, 2, 2, 3, L[3]); R(8, 4, 4, 2, L[2]); R(8, 6, 4, 3, C.r); R(7, 8, 4, 3, C.r); R(5, 10, 4, 2, C.r); R(3, 11, 3, 2, C.o); R(9, 6, 1, 3, '#ff9a8a'); });
  I.c_jagung = spr(16, 16, R => { R(6, 2, 5, 10, C.y); R(7, 1, 3, 1, C.y); for (let y = 3; y < 11; y += 2) for (let x = 6; x < 11; x += 2) R(x, y, 1, 1, C.o); R(7, 2, 1, 6, '#fff7d0'); R(4, 7, 3, 7, L[3]); R(10, 7, 3, 7, L[2]); R(6, 11, 5, 3, L[3]); });
  for (const n in CROPS) { const c = CROPS[n]; I[c.sIcon] = spr(16, 16, R => { R(3, 4, 10, 10, '#c9ab7c'); R(4, 2, 8, 2, '#a5835a'); R(3, 4, 10, 1, '#ecd8ae'); R(11, 5, 2, 9, '#a5835a'); R(5, 7, 6, 5, c.col); R(5, 7, 6, 1, C.w); R(7, 9, 1, 2, C.dbr); R(9, 8, 1, 2, C.dbr); }); }

  // petak tanah gembur: kering & basah
  const soil = (d, m, l, h) => spr(16, 16, R => { R(0, 0, 16, 16, d); R(1, 1, 14, 14, m); for (let y = 2; y < 15; y += 4) { R(1, y, 14, 2, l); R(1, y, 14, 1, h); R(1, y + 2, 14, 1, d); } for (const [x, y] of [[3, 3], [11, 6], [6, 10], [13, 14]]) R(x, y, 1, 1, d); }, null);
  SPR.soil = [soil('#4a2e20', '#6e4630', '#86583c', '#9c6c4a'), soil('#2a1a18', '#432a22', '#54362a', '#664434')];

  // tanaman 4 tahap: tunas, muda, besar, siap panen
  const sprout = R => { R(9, 24, 1, 3, L[2]); R(7, 23, 2, 1, L[3]); R(10, 22, 2, 1, L[4]); R(9, 23, 1, 1, L[4]); };
  const bush = (R, w, h) => { const x = 9 - (w >> 1), y = 27 - h; R(x + 1, y, w - 2, h, L[2]); R(x, y + 2, w, h - 4, L[2]); for (let i = 0; i < w - 2; i += 3) { R(x + 1 + i, y + 1 + i % 2, 2, 2, L[4]); R(x + 1 + i, y + (h >> 1), 2, 1, L[3]); } R(x + 1, 25, w - 2, 2, L[1]); };
  const stalk = (R, h) => { R(8, 27 - h, 2, h, L[3]); R(9, 27 - h, 1, h, L[2]); for (let y = 27 - h + 3, k = 0; y < 25; y += 4, k++) { if (k % 2) { R(10, y, 4, 1, L[3]); R(13, y + 1, 2, 2, L[2]); } else { R(4, y, 4, 1, L[4]); R(3, y + 1, 2, 2, L[3]); } } };
  const P = fn => spr(18, 28, fn);
  SPR.crop = {
    'Kentang Chip': [P(sprout), P(R => bush(R, 8, 6)), P(R => bush(R, 13, 9)), P(R => { bush(R, 14, 10); for (const [x, y] of [[4, 18], [9, 16], [13, 19]]) { R(x, y, 2, 2, C.w); R(x, y, 1, 1, C.y); } R(3, 24, 4, 3, '#d3a56f'); R(11, 24, 4, 3, '#c4925a'); R(3, 24, 2, 1, '#f0d0a0'); })],
    'Tomat Token': [P(sprout), P(R => { R(9, 15, 1, 12, C.lbr); bush(R, 8, 8); }), P(R => { R(9, 8, 1, 19, C.lbr); bush(R, 12, 15); }), P(R => { R(9, 7, 1, 20, C.lbr); bush(R, 13, 17); for (const [x, y] of [[4, 13], [11, 12], [7, 17], [12, 20], [4, 21]]) { R(x, y, 3, 3, C.r); R(x, y, 1, 1, '#ffb0a0'); } })],
    'Cabai Overclock': [P(sprout), P(R => bush(R, 8, 8)), P(R => bush(R, 13, 13)), P(R => { bush(R, 14, 14); for (const [x, y, c] of [[3, 17, C.r], [6, 20, C.o], [9, 16, C.r], [12, 19, C.r], [14, 16, C.o]]) { R(x, y, 2, 3, c); R(x, y + 3, 1, 2, c); R(x, y, 1, 1, '#ffd0a0'); } })],
    'Jagung Kernel': [P(sprout), P(R => stalk(R, 11)), P(R => stalk(R, 19)), P(R => { stalk(R, 23); R(7, 1, 4, 3, '#e6c364'); R(8, 0, 2, 2, '#fbe7a0'); for (const [x, y] of [[4, 12], [11, 15]]) { R(x, y, 3, 6, C.y); R(x, y, 1, 5, '#fff7d0'); R(x + 1, y + 2, 1, 1, C.o); R(x, y + 5, 3, 2, L[3]); } })],
  };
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
const inZone = (x, y) => HOME.x != null && x >= HOME.x - 3 && x <= HOME.x + 5 && y >= HOME.y - 3 && y <= HOME.y + 4;
const plotRipe = q => !!q && !!q.c && q.g >= 1;
const isWet = q => q.wet > G.playT;
const farmHeld = () => { const n = G.hot[G.sel]; return n && FARM_GEAR[n] && G.inv[n] > 0 ? n : null; };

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
  if (J === 'hoe') return q ? (q.s ? '' : q.c ? 'Sudah ada tanamannya' : 'Sudah dicangkul') : landTill(x, y, B);
  if (J === 'sprinkler') return q ? (q.s ? 'Sudah ada sprinkler' : q.c ? 'Sudah ada tanamannya' : '') : landTill(x, y, B);
  if (!q || W !== OW) return W === OW && inZone(x, y) && G.home.lv > 0 ? 'Cangkul dulu tanahnya' : landTill(x, y, B) || 'Cangkul dulu tanahnya';
  if (q.s) return 'Ada sprinkler di sini';
  if (J === 'seed') return q.c ? 'Sudah ada tanamannya' : '';
  if (J === 'fert') return q.f ? `Sudah memakai ${q.f}` : plotRipe(q) ? 'Sudah siap panen' : '';
  return q.wet - G.playT > WET / 2 ? 'Tanahnya masih basah' : canLeft() < 1 ? 'Gembor kosong' : '';
}
function farmUse(n, s) {
  const p = G.p, [x, y] = farmTarget(), X = x * TS + 8, Y = y * TS + 8, now = G.playT;
  G.cds[n] = s.cd;
  const why = farmBlock(n, x, y, landBlocks());
  if (s.job === 'water' && why && W === OW && canLeft() < CAN_MAX && nearWater()) return canFill();
  if (why) {
    G.cds[n] = .6; if (farmUse.why !== why || G.press || G.t - farmUse.at > 3) { toast(why, why === 'Gembor kosong' ? 'Isi di sumur, air mancur, atau tepi sungai.' : why === 'Kamu belum punya rumah' ? 'Pesan dulu ke Mandor Make di tab BANGUN.' : why === 'Di luar wilayah rumahmu' ? 'Bertani hanya bisa sampai 3 petak dari rumah.' : '', 1500); beep(140, .07); }
    farmUse.why = why; farmUse.at = G.t; return;
  }
  const dx = X - p.x, dy = Y - p.y + 3, l = Math.hypot(dx, dy) || 1; p.aim = [dx / l, dy / l]; faceAim(dx, dy); p.use = { n, t: 0, dur: USE_DUR.farm }; G.cpu -= s.cpu;
  let q = plotAt(x, y);
  if (s.job === 'hoe') {
    if (q) { delete q.s; addItem('Sprinkler'); floatText(X, Y - 14, '+1 Sprinkler', C.c); beep(500, .06); }
    else { plotNew(x, y); burst(X, Y, ['#6e4630', '#86583c', '#9c6c4a'], 9, 35); beep(150, .07, 'triangle', .06); }
  } else if (s.job === 'sprinkler') { if (!q) q = plotNew(x, y); q.s = 1; delete q.f; G.inv[n]--; beep(660, .08, 'triangle', .05); updFarm(1); }
  else if (s.job === 'seed') { Object.assign(q, { c: CROP_SEED[n], g: 0, at: now }); G.inv[n]--; bits(X, Y, [CROPS[q.c].col, C.lg], 6, 8); beep(520, .05, 'triangle', .04); }
  else if (s.job === 'fert') { plotGrow(q); q.f = n; G.inv[n]--; bits(X, Y, [PUPUK[n].col, C.lg], 10, 10); floatText(X, Y - 14, n === 'Kompos' ? 'TUMBUH 1,5x' : 'PANEN 2x', PUPUK[n].col); beep(700, .06, 'triangle', .04); }
  else { plotGrow(q); q.wet = now + WET; G.home.can = canLeft() - 1; for (let i = 0; i < 10; i++) addPart({ x: X + (Math.random() - .5) * 12, y: Y - 14 - Math.random() * 6, vx: (Math.random() - .5) * 14, vy: 10, g: 210, fl: Y + (Math.random() - .5) * 8, life: .5, col: i % 2 ? C.c : C.lb, s: 1 }); beep(900, .06, 'triangle', .025); }
  buildHotbar();
}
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
  for (const k in F) plotGrow(F[k]);
}
function nearRipe() { // petak siap panen terdekat dari karakter
  let best = null, bd = 26; const F = plots();
  for (const k in F) if (plotRipe(F[k])) { const [x, y] = k.split(',').map(Number), d = Math.hypot(x * TS + 8 - G.p.x, y * TS + 10 - G.p.y); if (d < bd) { bd = d; best = [x, y]; } }
  return best;
}
function harvestCrop() {
  const at = nearRipe(); if (!at) return;
  const [x, y] = at, q = plotAt(x, y), n = q.c, c = CROPS[n], k = (c.n[0] + (Math.random() * (c.n[1] - c.n[0] + 1) | 0)) * (q.f ? PUPUK[q.f].mul : 1), X = x * TS + 8, Y = y * TS + 8;
  addItem(n, k); floatText(X, Y - 20, `+${k} ${n}`, c.col); burst(X, Y - 6, [c.col, LEAF[0][3], LEAF[0][4]], 14, 45); beep(660, .06); setTimeout(() => beep(880, .08), 70);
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
  wellPlace();
}
function farmInter() {
  if (!(G.home.lv > 0)) return;
  let at = null; // dihitung sekali per pengecekan: x dibaca lebih dulu dari y
  INTER.push({ kind: 'crop', get x() { at = nearRipe(); return at ? at[0] * TS + 8 : 1e9; }, get y() { return at ? at[1] * TS + 8 : 1e9; }, label: 'Panen', r: 28 });
  const w = OW.objects.find(o => o.type === 'well'); if (w) INTER.push({ kind: 'well', x: w.x * TS + 8, y: w.y * TS + 12, label: 'Isi gembor', r: 26 });
}

// ---------------- RENDER ----------------
const plotStage = q => q.g >= 1 ? 3 : q.g > .6 ? 2 : q.g > .22 ? 1 : 0;
function drawFarm(L, b, cx, cy) {
  if (W !== OW || !(G.home.lv > 0)) return;
  if (Math.abs(HOME.x * TS - cx - VW / 2) > VW / 2 + 120 || Math.abs(HOME.y * TS - cy - VH / 2) > VH / 2 + 120) return;
  const F = plots();
  for (const k in F) {
    const q = F[k], [x, y] = k.split(',').map(Number), X = x * TS - cx, Y = y * TS - cy, wet = isWet(q);
    b.drawImage(SPR.soil[wet && !q.s ? 1 : 0], X, Y);
    if (q.f) { b.fillStyle = PUPUK[q.f].col; for (const [i, j] of [[2, 4], [12, 3], [5, 13], [10, 12], [14, 9]]) b.fillRect(X + i, Y + j, 1, 1); }
    if (q.s) {
      L.push({ y: (y + 1) * TS - 2, f: () => b.drawImage(SPR.sprk, X, Y - 3) });
      if (G.mode === 'play' && Math.random() < .35) { const a = G.t * 5 + (Math.random() < .5 ? Math.PI : 0); addPart({ x: x * TS + 8, y: y * TS + 1, vx: Math.cos(a) * 44, vy: Math.sin(a) * 26 - 38, g: 160, fl: y * TS + 8 + Math.sin(a) * 18, life: .6, col: Math.random() < .5 ? C.c : C.lb, s: 1 }); }
    } else if (q.c) {
      const st = plotStage(q), img = SPR.crop[q.c][st], sway = st && Math.sin(G.t * 1.3 + x * .9 + y * .5) > .6 ? 1 : 0;
      L.push({ y: (y + 1) * TS - 3, f: () => {
        b.drawImage(img, 0, 0, 18, 18, X - 1 + sway, Y - 14, 18, 18); b.drawImage(img, 0, 18, 18, 10, X - 1, Y + 4, 18, 10);
        if (st === 3) { const u = Math.floor(G.t * 3 + x * 2 + y) % 6; if (u < 2) { b.fillStyle = C.w; b.fillRect(X + 3 + u * 8, Y - 9 + u * 5, 1, 3); b.fillRect(X + 2 + u * 8, Y - 8 + u * 5, 3, 1); } }
        else if (!wet) { const o = Math.floor(G.t * 2) % 2; b.fillStyle = C.k; b.fillRect(X + 5, Y - 7 - o - (st > 1 ? 8 : 0), 6, 7); b.fillStyle = C.c; b.fillRect(X + 7, Y - 6 - o - (st > 1 ? 8 : 0), 2, 2); b.fillRect(X + 6, Y - 4 - o - (st > 1 ? 8 : 0), 4, 3); } // haus
      } });
    }
  }
  const n = farmHeld(); if (!n || G.mode !== 'play' || G.place) return;
  b.strokeStyle = 'rgba(167,240,112,.55)'; b.lineWidth = 1; b.setLineDash([4, 4]); b.strokeRect((HOME.x - 3) * TS - cx + .5, (HOME.y - 3) * TS - cy + .5, 9 * TS - 1, 8 * TS - 1); b.setLineDash([]);
  if (!(G.t - drawFarm.bt < .5)) { drawFarm.B = landBlocks(); drawFarm.bt = G.t; }
  const [x, y] = farmTarget(); if (!inZone(x, y)) return;
  const ok = !farmBlock(n, x, y, drawFarm.B); b.fillStyle = ok ? 'rgba(120,240,120,.35)' : 'rgba(220,50,70,.35)'; b.fillRect(x * TS - cx, y * TS - cy, TS, TS); b.strokeStyle = ok ? C.lg : C.r; b.strokeRect(x * TS - cx + .5, y * TS - cy + .5, TS - 1, TS - 1);
}
function drawFarmText(cx, cy) { // keterangan tanaman yang sedang dituju
  if (G.mode !== 'play' || G.place || W !== OW || !(G.home.lv > 0)) return;
  const [x, y] = farmTarget(), q = plotAt(x, y); if (!q || !q.c || plotRipe(q)) return;
  const X = (x * TS + 8 - cx) * S, Y = ((y + 1) * TS - cy) * S + 14, left = (1 - q.g) * CROPS[q.c].t / (q.f ? PUPUK[q.f].rate : 1);
  txt(`${q.c} ${Math.floor(q.g * 100)}%`, X, Y, C.w, 8); txt(isWet(q) ? `panen ${minTxt(left)} lagi` : 'kering, siram dulu', X, Y + 13, isWet(q) ? C.lg : C.o, 7);
}
