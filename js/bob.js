// ============================================================
//  CYBERWORLD - bob.js
//  Jurus khas last boss "Author?" di Ruang Root, dan tanding ulang setelah tamat.
//  Dimuat setelah game.js dan boswilayah.js. Memakai mesin mini boss yang sudah ada (updBoss, BOSS_ACT).
//  game.js memanggil bobPilih, bobKena, bobKonsol, dan bobRekaman.
//  Nama "Bob" tidak boleh tampil sebelum dia kalah: semua teks di sini memakai nama jurusnya saja.
// ============================================================

const BOB = {
  lubang: [],   // rm -rf: blok lantai yang hilang { x0, y0, x1, y1, t }
  gel: null,    // remap: gelombang yang sedang menyebar { x, y, r }
  log: [],      // riwayat HP beberapa detik terakhir, dipakai git revert [waktu, hp]
  t: 0, revertAt: 0, khas: true, akhir: '',
};
const BOB_RM = { warn: 1.2, dur: 6, blok: 3, n: [4, 5, 7] };             // jumlah lubang per fase
const BOB_REV = { rapal: 2.5, ingat: 6, maks: .08, gagal: .03, cd: 20 }; // maks & gagal = bagian dari HP maksimal
const BOB_MAP = { v: 170, maks: 330, dur: 4 };
const BOB_MRG = { a: 1.7, b: 3.3, dur: 3.8 };                            // waktu ledakan sisi pertama & kedua
STATUS.balik = { name: 'TOMBOL TERBALIK', col: C.lvio, ic: '⇄', info: 'arah jalan terbalik' }; G.ps.balik = 0;
CLUES.mon.author += ' Kalau dia merapal git revert, pukul terus sampai gagal. Lantai yang berkedip merah akan hilang.';

function bobBersih() { BOB.lubang.length = 0; BOB.gel = null; BOB.log.length = 0; G.ps.balik = 0; }
const bobSibuk = () => BOB.lubang.length > 0 || BOB.gel || G.ps.balik > 0; // lubang, tombol terbalik, dan merge tidak pernah bertumpuk

// ---------------- MEMILIH SERANGAN ----------------
// Bergantian: satu jurus khas, satu serangan lama. Dipanggil updBoss() untuk last boss.
function bobPilih(m) {
  const ph = bphase(m), L = [];
  if (BOB.khas) {
    if (!bobSibuk()) { L.push('rmrf'); if (ph >= 2) L.push('remap'); if (ph >= 3) L.push('merge'); }
    if (BOB.t >= BOB.revertAt && bobPulih(m) > m.maxhp * .015) L.push('revert');
  }
  const P = L.length > 1 ? L.filter(k => k !== BOB.akhir) : L;
  if (P.length) { BOB.khas = false; return BOB.akhir = P[(Math.random() * P.length) | 0]; }
  BOB.khas = true;
  const A = MON[m.type].atks; return A[(Math.random() * A.length) | 0];
}

// HP yang akan kembali: yang hilang dalam 6 detik terakhir, paling banyak 8%, dan tidak mundur ke fase sebelumnya
function bobPulih(m) {
  const lama = BOB.log.reduce((a, q) => Math.max(a, q[1]), m.hp), batas = [1, .5, .25][bphase(m) - 1] * m.maxhp;
  return Math.max(0, Math.round(Math.min(lama - m.hp, m.maxhp * BOB_REV.maks, batas - 1 - m.hp)));
}
// dipanggil hurt(). Hanya pukulan pemain yang menggagalkan revert, bukan naga Kali atau John
function bobKena(m, d, tool, from) {
  const A = m.act; if (!A || A.k !== 'revert' || A.t < .1 || from || tool === 'kali') return;
  A.kena = (A.kena || 0) + d; if (A.kena < m.maxhp * BOB_REV.gagal || m.hp <= 0) return;
  m.act = { k: 'lengah', t: 0, dur: BOSS_ACT.lengah.dur, fired: {} }; G.hitStop = .1; G.shake = .3;
  floatText(m.x, m.y - 60, 'CONFLICT! REVERT GAGAL', C.y); burst(m.x, m.y - 24, [C.lvio, C.y, C.w], 34, 110);
  beep(900, .08, 'square', .04); setTimeout(() => beep(300, .25, 'sawtooth', .05), 80);
}

// ---------------- JURUS ----------------
const diLubang = (x, y, pad = 0) => BOB.lubang.some(h => x > h.x0 - pad && x < h.x1 + pad && y > h.y0 - pad && y < h.y1 + pad);
// Lubang diambil dari kisi berjarak 2 petak, jadi selalu ada jalan di antaranya dan pemain tidak bisa terkurung
function bobKisi() {
  const r = W.bossRoom, n = BOB_RM.blok, L = [];
  for (let y = r.y + 1; y + n < r.y + r.h; y += n + 2) for (let x = r.x + 2; x + n < r.x + r.w; x += n + 2) {
    let ok = true; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (W.solid[idx(x + i, y + j)]) ok = false; // tiang
    if (ok) L.push({ x0: x * TS, y0: y * TS, x1: (x + n) * TS, y1: (y + n) * TS, t: 0, seed: x * 7 + y });
  }
  return L;
}
function bobAman(x, y) { // titik lantai terdekat di luar semua lubang
  const m = W.mons.find(q => q.type === 'author');
  for (let r = 4; r < 200; r += 4) for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r;
    if (!diLubang(X, Y, 5) && !hitP(X, Y) && inRoom(m, X, Y)) return [X, Y];
  }
  return [W.start[0] * TS + 8, W.start[1] * TS + 10];
}
Object.assign(BOSS_ACT, {
  lengah: { dur: 2, run(m) { m.stun = .4; } },
  rmrf: { dur: 1, run(m, A) {
    if (!once(A, .3, 'r')) return;
    const p = G.p, jauh = h => Math.hypot((h.x0 + h.x1) / 2 - p.x, (h.y0 + h.y1) / 2 - p.y), L = bobKisi().sort((a, b) => jauh(a) - jauh(b));
    const n = BOB_RM.n[bphase(m) - 1], dekat = L.splice(0, 1), sisa = L.splice(0, 12).sort(() => Math.random() - .5); // satu selalu di dekat pemain
    BOB.lubang.push(...dekat, ...sisa.slice(0, n - 1));
    floatText(m.x, m.y - 60, 'rm -rf lantai', C.r); beep(420, .2, 'square', .04); setTimeout(() => beep(280, .3, 'square', .04), 160);
  } },
  revert: { dur: BOB_REV.rapal, run(m, A) {
    if (once(A, .02, 'm')) { BOB.revertAt = BOB.t + BOB_REV.cd; floatText(m.x, m.y - 60, 'git revert · PUKUL DIA!', C.lvio); beep(240, .5, 'triangle', .05); }
    for (const t of [.6, 1.2, 1.8, 2.2]) if (once(A, t, 'b' + t)) beep(300 + t * 220, .08, 'triangle', .04);
    if (!once(A, BOB_REV.rapal - .03, 'h')) return;
    const n = bobPulih(m); m.hp += n; BOB.log.length = 0;
    floatText(m.x, m.y - 60, `REVERTED +${n}`, C.lg); burst(m.x, m.y - 24, [C.lg, C.lvio, C.w], 30, 80); G.fx.push({ k: 'wave', x: m.x, y: m.y - 16, max: 60, col: C.lg, t: 0, dur: .5 });
    beep(520, .1, 'triangle', .05); setTimeout(() => beep(780, .2, 'triangle', .05), 90);
  } },
  remap: { dur: 1.2, run(m, A) {
    if (once(A, .02, 'm')) { floatText(m.x, m.y - 60, 'remap tombol · [Q]!', C.lvio); beep(700, .4, 'sawtooth', .02); }
    if (once(A, .7, 'g')) { BOB.gel = { x: m.x, y: m.y - 4, r: 10 }; G.shake = Math.max(G.shake, .15); beep(180, .5, 'sawtooth', .04); }
  } },
  merge: { dur: BOB_MRG.dur, run(m, A) {
    const r = m.room;
    if (!A.x) { A.x = Math.max(r.x0 + 90, Math.min(r.x1 - 90, G.p.x)); A.kiri = Math.random() < .5; floatText(m.x, m.y - 60, 'MERGE CONFLICT!', C.r); beep(330, .3, 'square', .04); }
    for (const [t, k] of [[BOB_MRG.a, 'a'], [BOB_MRG.b, 'b']]) if (once(A, t, k)) {
      const kiri = A.kiri, x0 = kiri ? r.x0 : A.x, x1 = kiri ? A.x : r.x1; A.kiri = !kiri; A.ledak = [x0, x1, A.t];
      G.shake = .4; flash(true); beep(80, .4, 'sawtooth', .06);
      for (let i = 0; i < 14; i++) burst(x0 + Math.random() * (x1 - x0), r.y0 + Math.random() * (r.y1 - r.y0), [C.r, C.o, C.y], 4, 80);
      if ((G.p.x < A.x) === kiri) damagePlayer(bdmg(m, 2.2));
      if (JF && !JF.out && (JF.x < A.x) === kiri) damageJohn(bdmg(m, 1), m);
    }
  } },
});

// ---------------- UPDATE ----------------
EXT.on('crash', bobBersih);
EXT.on('start', () => { bobBersih(); BOB.t = 0; BOB.revertAt = 0; });
EXT.on('update', dt => {
  if (!W.arena) { if (BOB.lubang.length || BOB.gel || BOB.log.length || G.ps.balik > 0) bobBersih(); return; }
  if (G.mode !== 'play' || G.cine || !dt) return;
  const m = W.mons.find(q => q.type === 'author');
  if (!m || m.dead || m.dying || !m.fight) { bobBersih(); BOB.khas = true; BOB.akhir = ''; return; }
  const p = G.p; BOB.t += dt;
  const u = BOB.log[BOB.log.length - 1]; if (!u || BOB.t - u[0] > .2) BOB.log.push([BOB.t, m.hp]);
  while (BOB.log.length && BOB.t - BOB.log[0][0] > BOB_REV.ingat) BOB.log.shift();

  for (const h of BOB.lubang) {
    const awal = h.t < BOB_RM.warn; h.t += dt;
    if (awal && h.t >= BOB_RM.warn) { G.shake = Math.max(G.shake, .2); burst((h.x0 + h.x1) / 2, (h.y0 + h.y1) / 2, [C.lvio, C.pu, C.w], 14, 70); beep(110, .2, 'sawtooth', .03); }
  }
  BOB.lubang = BOB.lubang.filter(h => h.t < BOB_RM.warn + BOB_RM.dur);
  const jatuh = q => BOB.lubang.some(h => h.t >= BOB_RM.warn && q.x > h.x0 + 3 && q.x < h.x1 - 3 && q.y > h.y0 + 3 && q.y < h.y1 - 1);
  if (!p.roll && jatuh(p)) {
    burst(p.x, p.y - 4, [C.lvio, C.w, C.pu], 20, 60); floatText(p.x, p.y - 50, 'SEGFAULT!', C.r); beep(500, .1, 'square', .04); setTimeout(() => beep(160, .25, 'square', .04), 90);
    [p.x, p.y] = bobAman(p.x, p.y); damagePlayer(bdmg(m, 1.6)); if (G.mode !== 'play') return; p.inv = Math.max(p.inv, .8);
  }
  if (JF && !JF.out && jatuh(JF)) { [JF.x, JF.y] = bobAman(JF.x, JF.y); damageJohn(bdmg(m, .5), m); }

  const g = BOB.gel;
  if (g) {
    const r0 = g.r; g.r += BOB_MAP.v * dt; const d = Math.hypot(p.x - g.x, p.y - 4 - g.y);
    if (p.roll && !g.lolos && d > r0 - 5 && d < g.r + 45) { g.lolos = true; floatText(p.x, p.y - 46, 'LOLOS!', C.lg); } // Q tepat waktu = lolos, ke arah mana pun bergulingnya
    if (d > r0 - 5 && d < g.r + 5 && !p.roll && !g.lolos) { setStatus('balik', BOB_MAP.dur); beep(600, .1, 'square', .04); setTimeout(() => beep(400, .1, 'square', .04), 100); BOB.gel = null; }
    else if (g.r > BOB_MAP.maks) BOB.gel = null;
  }
});

// ---------------- GAMBAR ----------------
EXT.on('gambar', (L, lights, b, cx, cy) => {
  if (!W.arena) return;
  const m = W.mons.find(q => q.type === 'author'); if (!m) return;
  for (const h of BOB.lubang) {
    const x = Math.round(h.x0 - cx), y = Math.round(h.y0 - cy), w = h.x1 - h.x0, q = h.y1 - h.y0, sisa = BOB_RM.warn + BOB_RM.dur - h.t;
    if (x > VW || y > VH || x + w < 0 || y + q < 0) continue;
    L.push({ y: -8.5e5, f: () => {
      if (h.t < BOB_RM.warn) { // retak & berkedip merah
        b.globalAlpha = .2 + .3 * Math.abs(Math.sin(h.t * (6 + h.t * 8))); b.fillStyle = C.r; b.fillRect(x, y, w, q); b.globalAlpha = .9; b.strokeStyle = C.r; b.lineWidth = 2; b.strokeRect(x + 1, y + 1, w - 2, q - 2);
        b.fillStyle = '#0a0614'; const n = Math.floor(h.t / BOB_RM.warn * 26); for (let i = 0; i < n; i++) b.fillRect(x + (i * 17 + h.seed * 5) % (w - 6) + 1, y + (i * 29 + h.seed * 3) % (q - 6) + 1, 5, 3);
      } else { // kosong: jurang gelap dengan angka biner yang jatuh
        const k = sisa < .8 ? sisa / .8 : 1, s = Math.round((1 - k) * w / 2); if (s * 2 >= w) return;
        b.fillStyle = '#05030a'; b.fillRect(x + s, y + s, w - s * 2, q - s * 2); b.fillStyle = '#2a1840'; b.fillRect(x + s, y + s, w - s * 2, Math.min(5, q - s * 2)); // tebing sisi atas
        for (let i = 0; i < 7; i++) { const u = (G.t * .5 + i * .37 + h.seed * .11) % 1, gx = 5 + (i * 13 + h.seed * 3) % (w - 12), gy = 6 + u * (q - 14); if (gx < s || gx > w - s - 4 || gy < s || gy > q - s - 6) continue; b.globalAlpha = (1 - u) * .8; glyph(b, (i + h.seed) & 1, x + gx, y + gy, C.lvio); }
        b.globalAlpha = 1; b.strokeStyle = sisa < 1.4 && Math.floor(G.t * 8) % 2 ? C.w : C.vio; b.lineWidth = 1; b.strokeRect(x + s + .5, y + s + .5, w - s * 2 - 1, q - s * 2 - 1);
      }
      b.globalAlpha = 1;
    } });
  }
  const A = m.act && !m.dead && !m.dying ? m.act : null, X = Math.round(m.x - cx), Y = Math.round(m.y - cy);
  if (A && A.k === 'merge' && A.x) {
    const r = m.room, y = Math.round(r.y0 - cy), q = r.y1 - r.y0, sx = Math.round(A.x - cx), x0 = Math.round(r.x0 - cx), x1 = Math.round(r.x1 - cx);
    L.push({ y: -8.4e5, f: () => {
      if (A.t < BOB_MRG.b) {
        const mulai = A.t < BOB_MRG.a ? 0 : BOB_MRG.a, k = (A.t - mulai) / ((A.t < BOB_MRG.a ? BOB_MRG.a : BOB_MRG.b) - mulai);
        for (const kiri of [true, false]) {
          const bahaya = kiri === A.kiri, a = kiri ? x0 : sx, w = kiri ? sx - x0 : x1 - sx;
          b.globalAlpha = bahaya ? .16 + k * .16 + .1 * Math.abs(Math.sin(A.t * 12)) : .3; b.fillStyle = bahaya ? C.r : C.lg; b.fillRect(a, y, w, q);
          if (bahaya) { b.save(); b.beginPath(); b.rect(a, y, w, q); b.clip(); b.globalAlpha = .45; b.strokeStyle = C.r; b.lineWidth = 2; b.beginPath(); for (let i = -q; i < w; i += 22) { b.moveTo(a + i, y + q); b.lineTo(a + i + q, y); } b.stroke(); b.restore(); } // arsir = bahaya, supaya tidak bergantung warna
        }
      }
      if (A.ledak && A.t - A.ledak[2] < .3) { b.globalAlpha = .7 * (1 - (A.t - A.ledak[2]) / .3); b.fillStyle = C.y; b.fillRect(Math.round(A.ledak[0] - cx), y, A.ledak[1] - A.ledak[0], q); }
      b.globalAlpha = 1; b.fillStyle = C.w; for (let i = 0; i < q; i += 8) { b.fillRect(sx - 2, y + i, 1, 5); b.fillRect(sx + 1, y + i, 1, 5); } // garis =======
    } });
  }
  if (A && A.k === 'revert') L.push({ y: m.y + .6, f: () => {
    const k = A.t / A.dur, g = Math.min(1, (A.kena || 0) / (m.maxhp * BOB_REV.gagal));
    for (let i = 0; i < 12; i++) { const a = -G.t * 3 + i / 12 * Math.PI * 2, r = 34 - k * 8; b.globalAlpha = .85; glyph(b, i & 1, X + Math.cos(a) * r - 1, Y - 26 + Math.sin(a) * r * .8 - 2, i % 3 ? C.lvio : C.lg); }
    b.globalAlpha = 1; const bx = X - 22, by = Y - 76; // atas: waktu merapal, bawah: seberapa dekat revert-nya gagal
    b.fillStyle = '#0a0614'; b.fillRect(bx - 1, by - 1, 46, 9); b.fillStyle = C.lvio; b.fillRect(bx, by, Math.round(44 * k), 3); b.fillStyle = C.y; b.fillRect(bx, by + 4, Math.round(44 * g), 3);
  } });
  if (A && A.k === 'remap' && A.t < .7) L.push({ y: -8e5, f: () => { b.globalAlpha = .7; ring(b, X, Y - 4, 34 * (1 - A.t / .7) + 6, C.lvio, 2); b.globalAlpha = 1; } });
  const g = BOB.gel;
  if (g) L.push({ y: 9e5, f: () => { const k = 1 - g.r / BOB_MAP.maks, x = Math.round(g.x - cx), y = Math.round(g.y - cy); b.globalAlpha = .35 + k * .6; ring(b, x, y, g.r, C.lvio, 3); ring(b, x, y, g.r - 6, C.vio, 1); b.globalAlpha = 1; } });
  if (G.ps.balik > 0 && G.mode !== 'crash') L.push({ y: G.p.y + 1, f: () => { // panah ⇄ di atas kepala pemain
    if (G.ps.balik < 1 && Math.floor(G.t * 10) % 2) return; const x = Math.round(G.p.x - cx), y = Math.round(G.p.y - 42 - cy);
    b.fillStyle = C.lvio; b.fillRect(x - 5, y, 10, 1); b.fillRect(x - 5, y + 4, 10, 1); for (let i = 0; i < 3; i++) { b.fillRect(x + 4 - i, y - i, 1, 1 + i * 2); b.fillRect(x - 5 + i, y + 4 - i, 1, 1 + i * 2); }
  } });
});
EXT.on('labels', (cx, cy) => { // nama tiap sisi saat merge conflict
  if (!W.arena || G.mode !== 'play') return;
  const m = W.mons.find(q => q.type === 'author'), A = m && !m.dead && !m.dying && m.act; if (!A || A.k !== 'merge' || !A.x || A.t > BOB_MRG.b) return;
  const y = innerHeight * .64, x = (A.x - cx) * S;
  txt(A.kiri ? '<<<<<<< BAHAYA' : '<<<<<<< AMAN', x - 90, y, A.kiri ? C.r : C.lg, 12); txt(A.kiri ? 'AMAN >>>>>>>' : 'BAHAYA >>>>>>>', x + 90, y, A.kiri ? C.lg : C.r, 12);
});

// ---------------- TANDING ULANG ----------------
const BOB_ID = 'rekaman'; // id timer 15 menit di G.dst
function bobKonsol() {
  if (bossDown(BOB_ID)) return say('Konsol Root', `> status: idle\nLog pertarungan terakhir masih ditulis ulang. Siap diputar lagi dalam ${mmss(bossLeft(BOB_ID))}.`);
  dialog([{ who: 'Konsol Root', text: '> status: idle\nKonsol ini sudah sunyi. Baris log terakhir: "bob logged out".\nRekaman pertarungannya masih tersimpan. Putar ulang? Hadiah: 1 BTC.',
    choices: ['Putar ulang log', 'Biarkan'], choose: i => { if (i === 0) enterArena(true); } }]);
}
function bobRekaman(m) { // rekaman kalah: tanpa epilog
  dState(BOB_ID).boss = G.playT; G.bossM = null; G.eshots = []; bobBersih(); fragNaik('bob');
  for (const x of W.mons) if (x.minion && !x.dead) { x.dead = true; burst(x.x, x.y - 8, [C.w, C.pu], 10, 50); }
  setTimeout(() => { if (W.arena) kaliLeave(); banner('REKAMAN SELESAI', 'Log bisa diputar lagi dalam 15 menit', ATHEME.col); chime(); }, 1600);
}
