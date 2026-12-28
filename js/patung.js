// ============================================================
//  CYBERWORLD - patung.js
//  Patung Migrasi (satu per region) dan Relik Migrasi dari Sudo Sensei.
//  Patung diaktifkan sekali dengan [E], lalu bisa dituju dari peta [M] di mana pun selama pemain punya reliknya.
//  Status aktif disimpan di G.flags['patung_' + k].
// ============================================================
const RELIK = 'Relik Migrasi';
const PATUNG = [ // cari = petak awal pencarian tempat kosong. x, y, px, py diisi patungPasang()
  { k: 'desa', nama: 'Localhost Village', cari: [84, 113], awal: true },
  { k: 'plains', nama: 'Packet Plains', cari: [98, 60] },
  { k: 'caverns', nama: 'Hash Caverns', cari: [28, 53] },
  { k: 'swamp', nama: 'SQL Swamp', cari: [155, 57] },
  { k: 'kampung', nama: 'Kampung Open Source', cari: [21, 172] },
  { k: 'cipher', nama: 'Kerajaan Cipher', cari: [125, 154] },
  { k: 'citadel', nama: 'Kernel Citadel', cari: [84, 14], dari: [90, 24] }, // di balik gerbang: jangkauannya dihitung dari dalam
];
const PATUNG_BAHAYA = 100; // malware sedekat ini memblokir migrasi (pixel dunia)
const punyaRelik = () => G.inv[RELIK] > 0;
const patungAktif = q => !!(q.awal || G.flags['patung_' + q.k]);

// ---------------- SPRITE ----------------
function patungSpr(on) { // sosok berjubah di atas alas, mengangkat kristal data
  const B = on ? ['#2a3350', '#47557a', '#6f82a6', '#a3b8cc', '#e4f2f4'] : ['#23263a', '#3b4058', '#5a6078', '#7d8498', '#a4aabb'];
  const K = on ? ['#1c5a8c', '#2f9cc8', '#73eff7', '#c4fbff', '#ffffff'] : ['#1e2132', '#30344a', '#454b62', '#5c6379', '#7a8196'], N = on ? '#73eff7' : '#2e3248';
  return art(34, 58, A => {
    A.box(3, 50, 28, 7, B); A.box(6, 45, 22, 6, B); // alas bertingkat
    for (const x of [7, 12, 17, 22]) A.on(x, 53, 3, 1, N);
    A.poly([[12, 25], [22, 25], [27, 46], [7, 46]], B); // jubah
    A.ln(14, 31, 12, 45, B[1]); A.ln(20, 31, 22, 45, B[1]); A.ln(17, 34, 17, 45, B[0]);
    A.limb([[12, 28], [8, 22], [11, 14]], 2.4, 1.8, B); A.limb([[22, 28], [26, 22], [23, 14]], 2.4, 1.8, B); // kedua tangan terangkat
    A.ell(17, 23, 5.6, 6, B); A.ell(17, 24.4, 3.4, 3.8, ['#0c0e1a', '#10131f', '#141826', '#1a1f30', '#1f2538']); // tudung dengan wajah gelap
    A.p(15, 24, 1, 1, N); A.p(18, 24, 1, 1, N);
    A.on(13, 38, 8, 1, N); A.on(16, 36, 2, 5, N); // lambang di dada
    A.poly([[17, 1], [22, 8], [17, 16], [12, 8]], K); A.ln(17, 2, 17, 15, K[3]); A.ln(13, 8, 21, 8, K[1]);
  }, on ? '#0e1830' : '#14101f');
}
function patungSprites() {
  SPR.obj.patung = [patungSpr(false), patungSpr(true)];
  SPR.item.relik = art(16, 16, A => { // cakram emas berisi kristal
    A.ell(8, 8, 6.6, 6.6, RP.gold); A.ell(8, 8, 4.4, 4.4, ['#10163a', '#1a2450', '#24366e', '#2f4a8c', '#3b6bd0'], { sep: '#5c3410' });
    A.poly([[8, 3], [11, 8], [8, 13], [5, 8]], ['#1c5a8c', '#2f9cc8', '#73eff7', '#c4fbff', '#ffffff']);
    for (const [x, y] of [[8, 1], [14, 8], [8, 14], [1, 8]]) A.on(x, y, 1, 1, '#fff4c8');
  });
}

// ---------------- PENEMPATAN ----------------
function patungTaruh(w, q, larang) {
  const at = (x, y) => y * w.w + x; let reach = w.reach;
  if (q.dari) { // region yang masih tertutup gerbang
    const s = [at(...q.dari)]; reach = new Uint8Array(w.w * w.h); reach[s[0]] = 1;
    for (let h = 0; h < s.length; h++) for (const d of [1, -1, w.w, -w.w]) { const j = s[h] + d; if (j >= 0 && j < reach.length && !reach[j] && !w.solid[j]) { reach[j] = 1; s.push(j); } }
  }
  const dekat = [...w.npcs, ...w.signs, ...w.doors, ...w.boxes, ...w.dungeons, ...w.mons.filter(m => m.disguised).map(m => ({ x: m.tx, y: m.ty })), ...(typeof CR_AT === 'object' ? Object.values(CR_AT).map(([x, y]) => ({ x, y })) : [])];
  const sarang = (x, y) => WIL_ID.some(k => WIL[k].sarang.some(([a, b]) => x >= a - 1 && x <= a + WIL_W && y >= b - 1 && y <= b + WIL_H));
  const [X, Y] = q.cari;
  for (let r = 0; r < 24; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = X + dx, y = Y + dy; if (x < 4 || y < 5 || x > w.w - 5 || y > w.h - 5 || w.pathM[at(x, y)] || sarang(x, y) || (larang && larang(x, y))) continue;
    if (dekat.some(n => Math.abs(n.x - x) < 3 && Math.abs(n.y - y) < 3) || w.kiosks.some(n => Math.hypot(n.x - x, n.y - y) < 4)) continue;
    let ok = true; for (let j = -1; j <= 1 && ok; j++) for (let i = -1; i <= 1; i++) { const p = at(x + i, y + j); if (w.solid[p] || !reach[p]) { ok = false; break; } } // semua sisinya bisa diinjak
    for (let j = 2; j <= 5 && ok; j++) for (let i = -2; i <= 2; i++) if (w.solid[at(x + i, y + j)]) { ok = false; break; } // tidak tertutup atap atau pohon di depannya
    if (!ok) continue;
    Object.assign(q, { x, y, px: x + .5, py: y - .5 }); w.solid[at(x, y)] = 1; w.occ[at(x, y)] = 1;
    w.decos = w.decos.filter(d => d.tx !== x || d.ty < y || d.ty > y + 1);
    return true;
  }
  return false;
}
function patungPasang(w) { // dipanggil game.js sebelum dunia digambar
  for (const q of PATUNG) {
    if (!patungTaruh(w, q)) { console.warn('patung tidak mendapat tempat:', q.k); Object.assign(q, { x: q.cari[0], y: q.cari[1], px: q.cari[0] + .5, py: q.cari[1] - .5 }); }
    q.o = { type: 'patung', x: q.x, y: q.y, fw: 1, fh: 1, v: 0, pudar: [28, 10, 20] }; w.objects.push(q.o);
  }
  w.decoAt = decoIndex(w.decos);
}
function patungSegar() { for (const q of PATUNG) { const on = patungAktif(q); q.o.v = on ? 1 : 0; q.o.light = on ? 'cyan' : null; q.o.lh = 50; } }
EXT.on('start', () => {
  // save lama: rumah atau kebun pemain mungkin sudah berdiri di tempat patung, jadi patungnya yang pindah
  const rumah = (x, y) => inYard(x, y), milik = (x, y) => rumah(x, y) || inZone(x, y) || !!plotAt(x, y) || !!ponds()[x + ',' + y];
  for (const q of PATUNG) if (rumah(q.x, q.y) || plotAt(q.x, q.y) || ponds()[q.x + ',' + q.y]) {
    const lama = [q.x, q.y]; if (!patungTaruh(OW, q, milik)) continue;
    const i = oat(...lama), H = OW.homeObj, isi = (H && lama[0] >= H.x && lama[0] < H.x + H.fw && lama[1] >= H.y && lama[1] < H.y + H.fh) || ponds()[lama[0] + ',' + lama[1]];
    if (!isi) { OW.solid[i] = 0; OW.occ[i] = 0; }
    q.o.x = q.x; q.o.y = q.y; OW.decoAt = decoIndex(OW.decos);
  }
  patungSegar(); if (W === OW) buildInter();
});

// ---------------- RELIK ----------------
Object.assign(MAT_ITEMS, {
  [RELIK]: { icon: 'relik', type: 'Key item · permanen', act: 'Buka peta', desc: 'Item sakral dari Sudo Sensei, hasil ritual seribu malam. Memindahkan database dirimu secara utuh ke Patung Migrasi mana pun yang pernah kamu aktifkan.\nBuka peta [M], lalu klik patung yang menyala.', use: () => { closeInv(); openMap(); return false; } },
});
const RELIK_DIALOG = [
  'Satu lagi. Ini Relik Migrasi. Para tetua membuatnya lewat ritual seribu malam: menyalin, mencocokkan, lalu menyalin lagi, tanpa satu bit pun boleh hilang.',
  'Seluruh dirimu adalah database, Nak. Relik ini memindahkannya utuh ke patung mana pun yang mengenalimu.\nSentuh patungnya sekali dengan [E], lalu buka peta [M] dan klik patung itu dari mana saja.',
  'Kenapa kuberikan gratis? Karena ritualnya seribu malam, dan aku tidak mau mengulanginya kalau kamu tersesat.',
].map(text => ({ who: 'Sudo Sensei', text }));
function relikDapat() {
  if (punyaRelik()) return;
  addItem(RELIK); chime(); toast('Relik Migrasi didapat', 'Permanen. Buka peta [M], lalu klik patung yang menyala.', 4000); save();
}
EXT.on('npc', id => { // save lama yang sudah melewati box latihan
  if (id !== 'sensei' || !G.flags.tutBox || punyaRelik()) return false;
  dialog(RELIK_DIALOG, relikDapat); return true;
});

// ---------------- PATUNG ----------------
EXT.on('inter', I => {
  if (W !== OW) return;
  for (const q of PATUNG) I.push({ kind: 'patung', x: q.x * TS + 8, y: q.y * TS + 14, get label() { return patungAktif(q) ? 'Peta' : 'Aktifkan'; }, r: 26, fn: () => patungSentuh(q) });
});
function patungSentuh(q) {
  if (patungAktif(q)) return punyaRelik() ? openMap() : say('Patung Migrasi', 'Kristalnya menyala, tapi tidak bereaksi padamu.\nKamu butuh Relik Migrasi. Temui Sudo Sensei di Localhost Village.');
  G.flags['patung_' + q.k] = true; patungSegar(); save();
  const x = q.x * TS + 8, y = q.y * TS; burst(x, y - 36, [C.c, C.w, C.lb], 30, 80); G.shake = .15; chime();
  banner('PATUNG AKTIF', q.nama + (punyaRelik() ? ' · klik di peta [M] untuk kembali ke sini' : ' · butuh Relik Migrasi dari Sudo Sensei'), C.c);
}
EXT.on('gambar', (L, lights, b, cx, cy) => {
  if (W !== OW) return;
  for (const q of PATUNG) {
    const x = q.x * TS + 8 - cx, y = (q.y + 1) * TS - cy; if (x < -40 || x > VW + 40 || y < -20 || y > VH + 70) continue;
    pxEllipse(b, x + 2, y - 2, 18, 5, 'rgba(10,10,36,.28)');
    if (patungAktif(q)) L.push({ y: (q.y + 1) * TS + .1, f: () => { // butiran data naik dari kristal
      for (let i = 0; i < 4; i++) { const t = (G.t * .5 + i / 4) % 1; b.globalAlpha = 1 - t; b.fillStyle = i % 2 ? C.w : C.c; b.fillRect(Math.round(x + Math.sin(t * 6 + i * 2) * 8), Math.round(y - 42 - t * 24), 1, 2); }
      b.globalAlpha = 1;
    } });
  }
});

// ---------------- PETA ----------------
EXT.on('mini', (g, ox, oy) => { if (W === OW) for (const q of PATUNG) mapIcon(g, patungAktif(q) ? 'patung' : 'patungOff', q.px * MK - ox, q.py * MK - oy, 1); });
EXT.on('map', (g, k) => {
  for (const q of PATUNG) {
    const on = patungAktif(q), x = q.px * k, y = q.py * k, sorot = PETA.hover === q.k;
    if (sorot) { g.strokeStyle = C.k; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 16, 0, 7); g.stroke(); g.strokeStyle = on ? C.c : C.lgr; g.lineWidth = 2; g.stroke(); }
    mapIcon(g, on ? 'patung' : 'patungOff', x, y, 2);
    PETA.titik.push({ x: q.px, y: q.py, r: 15, nama: q.k, klik: () => patungKlik(q) });
    if (sorot) {
      const L = [q.nama, on ? punyaRelik() ? 'Klik untuk migrasi' : 'Butuh Relik Migrasi' : 'Belum aktif: datangi dulu'];
      g.font = '8px "Press Start 2P", monospace'; const w = Math.max(...L.map(t => g.measureText(t).width)) + 12, c = g.canvas; // tetap di dalam layar peta
      const lx = Math.max(PETA.x + 2, Math.min(PETA.x + c.width - w - 2, x - w / 2)), ly = y - PETA.y > 60 ? y - 50 : y + 22;
      g.fillStyle = '#1a1c2cf0'; g.fillRect(lx, ly, w, 28); g.textAlign = 'left'; g.fillStyle = on ? C.c : C.lgr; g.fillText(L[0], lx + 6, ly + 12); g.fillStyle = C.y; g.fillText(L[1], lx + 6, ly + 23); g.textAlign = 'center';
    }
  }
  if (!PETA.ulang) queueMicrotask(() => $('legend').insertAdjacentHTML('beforeend', `<span>${legIcon('patung')}Patung aktif</span><span>${legIcon('patungOff')}Belum aktif</span>`));
});

// ---------------- MIGRASI ----------------
function patungHalangan() { // '' = boleh
  if (G.dun || W !== OW) return 'Keluar dulu ke permukaan.';
  const p = G.p;
  if (W.mons.some(m => !m.dead && (m.fight || m.duel))) return 'Kamu sedang melawan boss.';
  if (W.mons.some(m => !m.dead && !m.dying && !m.disguised && m.type !== 'warden' && Math.hypot(m.x - p.x, m.y - p.y) < PATUNG_BAHAYA)) return 'Ada malware di dekatmu. Kalahkan atau menjauh dulu.';
  return '';
}
function patungKlik(q) {
  if (!patungAktif(q)) { beep(140, .08); return toast('Patung belum aktif', `Datangi patung di ${q.nama} dan tekan [E] sekali.`, 2600); }
  if (!punyaRelik()) { beep(140, .08); return toast('Kamu butuh Relik Migrasi', 'Temui Sudo Sensei di Localhost Village.', 2600); }
  const why = patungHalangan(); if (why) { beep(140, .08); return toast('Migrasi ditolak', why, 2600); }
  closeMap(); beep(600, .04);
  dialog([{ who: RELIK, text: `> migrate player --to "${q.nama}"\nPindahkan seluruh database dirimu ke sana?`, choices: ['Migrasi', 'Batal'], choose: i => { if (!i) patungMigrasi(q); } }]);
}
function patungMigrasi(q) {
  const why = patungHalangan(); if (why) return toast('Migrasi ditolak', why, 2600);
  const p = G.p; G.mode = 'migrasi'; p.roll = null; p.moving = false; // dunia berhenti selama database disalin
  let n = 0; const id = setInterval(() => {
    for (let i = 0; i < 7; i++) G.parts.push({ x: p.x + (Math.random() - .5) * 16, y: p.y - Math.random() * 26, vx: 0, vy: -50 - Math.random() * 50, life: .55, max: .55, col: [C.c, C.w, C.lb][i % 3] });
    beep(300 + n * 90, .05, 'triangle', .04);
    if (++n < 9) return;
    clearInterval(id);
    G.shots = []; G.eshots = []; G.bombs = []; G.anims = []; G.lock = null; clearHz();
    const cari = [[0, 1], [0, 2], [-1, 1], [1, 1], [-1, 0], [1, 0], [0, -1]].map(([a, b]) => [(q.x + a) * TS + 8, (q.y + b) * TS + 10]);
    [p.x, p.y] = cari.find(([x, y]) => !hitP(x, y)) || [VIL.x * TS + 8, (VIL.y + 3) * TS + 10]; p.dir = 'down'; p.inv = 2;
    if (JF) johnToPlayer();
    G.cam.x = p.x - VW / 2; G.cam.y = p.y - VH / 2; G.region = -1; G.regPend = -1; G.iris = performance.now(); G.mode = 'play'; // banner region muncul lagi
    burst(p.x, p.y - 10, [C.c, C.w, C.lb], 26, 90); chime(); save();
    toast('Migrasi selesai', `${q.nama} · 0 bit hilang`, 2200);
  }, 75);
}
