// ============================================================
//  CYBERWORLD - jarakjauh.js
//  Malware jarak jauh: Packet Sniper (pemanah) dan Cipher Witch (penyihir).
//  Dimuat setelah musuh.js dan boswilayah.js (penempatannya menghindari arena boss). game.js memanggil updJauh dan jauhDungeon, fx.js memanggil drawPanahMusuh.
// ============================================================
// lihat = jarak sadar · min/maks = jarak yang dijaga · cd = jeda antar serangan (detik)
const JAUH = {
  sniper: { lihat: 170, min: 85, maks: 140, cd: [2.2, 3.2], bidik: .6, kunci: .38, laju: 210, dmg: .9 },
  witch: { lihat: 150, min: 70, maks: 125, cd: [2.4, 3.4], bidik: .6, laju: 115, sebar: .28, dmg: .7,
    ledak: { r: 24, t: .9, dmg: 1.2 }, pindah: { d: 46, cd: 5 } },
};
const JAUH_WASPADA = 5, JAUH_WASPADA_R = 250; // setelah dipukul: berapa detik dan sejauh apa ia membalas
const JAUH_RUMAH = 190;                       // tidak menjauh lebih dari ini dari tempat asalnya
const LEDAK = [];                             // lingkaran sihir di lantai
const jauhKeras = () => MODE_S.k === 'hard';

// true = garis lurus antara dua titik tidak terhalang tembok
function jauhBebas(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
  for (let i = 1; i <= n; i++) if (blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}
const jauhDiLayar = m => Math.abs(m.x - G.cam.x - VW / 2) < VW / 2 - 6 && m.y - G.cam.y > 16 && m.y - G.cam.y < VH - 6; // tidak menembak dari luar layar

function jauhTembak(m, a, laju, k, panah) {
  const [col, light] = panah ? [C.y, 'yel'] : [C.lvio, 'vio'];
  G.eshots.push({ x: m.x, y: m.y - 8, vx: Math.cos(a) * laju, vy: Math.sin(a) * laju, life: panah ? 1.3 : 1.8, dmg: mdmg(m, k), col, light, panah });
}
const jauhSudut = (m, T) => Math.atan2(T.y - 7 - (m.y - 8), T.x - m.x);
const JAUH_AKSI = {
  panah(m, A, T, g) { // bidikan mengikuti target, lalu terkunci sebentar sebelum lepas supaya bisa dihindari
    if (A.t < g.kunci || A.a == null) A.a = jauhSudut(m, T);
    if (once(A, g.bidik, 'a')) { jauhTembak(m, A.a, g.laju, g.dmg, true); beep(760, .06, 'square', .03); }
    if (jauhKeras() && once(A, g.bidik + .28, 'b')) { jauhTembak(m, jauhSudut(m, T), g.laju, g.dmg, true); beep(820, .06, 'square', .03); }
    return A.t > g.bidik + (jauhKeras() ? .4 : .15);
  },
  bola(m, A, T, g) {
    if (once(A, g.bidik, 'a')) { const a = jauhSudut(m, T); for (const s of [-1, 0, 1]) jauhTembak(m, a + s * g.sebar, g.laju, g.dmg); beep(520, .12, 'triangle', .04); }
    return A.t > g.bidik + .2;
  },
  ledak(m, A, T, g) {
    if (once(A, .3, 'a')) { LEDAK.push({ w: W, x: T.x, y: T.y, t: 0, r: g.ledak.r, dur: g.ledak.t, dmg: mdmg(m, g.ledak.dmg), m }); beep(300, .25, 'triangle', .04); }
    return A.t > .6;
  },
};
// berpindah hanya ke titik yang terlihat lurus dari tempatnya sekarang, jadi tidak pernah masuk ruang tertutup
function witchPindah(m) {
  for (let k = 0; k < 24; k++) {
    const a = Math.random() * Math.PI * 2, r = 60 + Math.random() * 50, x = m.x + Math.cos(a) * r, y = m.y + Math.sin(a) * r;
    if (hitM(x, y) || Math.hypot(x - G.p.x, y - G.p.y) < 75 || Math.hypot(x - m.hx, y - m.hy) > JAUH_RUMAH || !jauhBebas(m.x, m.y, x, y)) continue;
    burst(m.x, m.y - 8, [C.lvio, C.pu, C.w], 12, 50); m.x = x; m.y = y; burst(x, y - 8, [C.lvio, C.pu, C.w], 12, 50); beep(900, .1, 'triangle', .03);
    return true;
  }
  return false;
}
function updJauh(m, dt) {
  const g = JAUH[m.type], p = G.p, d = Math.hypot(p.x - m.x, p.y - m.y);
  if (m.hpLalu > m.hp) m.waspada = JAUH_WASPADA;
  m.hpLalu = m.hp;
  if (m.waspada > 0) m.waspada -= dt;
  if (m.jAggro > 0) m.jAggro -= dt;
  if (m.pcd > 0) m.pcd -= dt;
  const lihat = G.stealth <= 0 && d < (m.waspada > 0 ? JAUH_WASPADA_R : g.lihat * (cuBonus(m) > 1 ? 1.15 : 1)) && Math.hypot(p.x - m.hx, p.y - m.hy) < JAUH_RUMAH + JAUH_WASPADA_R;
  const john = !lihat && m.jAggro > 0 && JF && !JF.out && Math.hypot(JF.x - m.x, JF.y - m.y) < g.lihat;
  const T = lihat ? p : john ? JF : null;
  if (!T) { m.jj = null; jauhKeliling(m, dt); return; }
  if (lihat && G.flags.john) G.dangerT = 0;
  const td = Math.hypot(T.x - m.x, T.y - m.y) || 1, ux = (T.x - m.x) / td, uy = (T.y - m.y) / td, bebas = jauhBebas(m.x, m.y - 2, T.x, T.y - 1);
  m.face = ux < 0 ? -1 : 1;
  if (m.jj) { // sedang menyerang: diam di tempat
    m.jj.t += dt;
    if (JAUH_AKSI[m.jj.k](m, m.jj, T, g)) { m.jj = null; m.jcd = (g.cd[0] + Math.random() * (g.cd[1] - g.cd[0])) * modeJeda(); }
    return;
  }
  if (m.jcd == null) m.jcd = .5 + Math.random() * .8; // tidak langsung menembak begitu melihat pemain
  if (m.jcd > 0) m.jcd -= dt;
  if (g.pindah && td < g.pindah.d && !(m.pcd > 0) && lihat && witchPindah(m)) { m.pcd = g.pindah.cd; m.jcd = Math.max(m.jcd, .5); return; }
  if (m.jcd <= 0 && bebas && td < g.maks + 45 && jauhDiLayar(m)) {
    m.giliran = !m.giliran; m.jj = { k: m.type === 'sniper' ? 'panah' : m.giliran || john ? 'bola' : 'ledak', t: 0, fired: {} };
    return;
  }
  // jaga jarak: mundur kalau terlalu dekat, maju kalau terlalu jauh atau terhalang, selain itu geser ke samping
  if (!m.sisi || (m.t -= dt) <= 0) { m.sisi = Math.random() < .5 ? 1 : -1; m.t = 1 + Math.random() * 1.5; }
  const maju = td > g.maks || !bebas ? 1 : td < g.min ? -1 : 0, sp = MON[m.type].spd * slowK(m) * (maju ? 1.2 : .5) * dt;
  let vx = maju ? ux * maju : -uy * m.sisi, vy = maju ? uy * maju : ux * m.sisi;
  if (Math.hypot(m.x + vx * sp - m.hx, m.y + vy * sp - m.hy) > JAUH_RUMAH && Math.hypot(m.x - m.hx, m.y - m.hy) <= Math.hypot(m.x + vx * sp - m.hx, m.y + vy * sp - m.hy)) return; // batas wilayahnya
  const a = tryMove(m, vx * sp, 0, hitM), b = tryMove(m, 0, vy * sp, hitM);
  if (!a || !b) { m.sisi = -m.sisi; if (maju < 0) { tryMove(m, -uy * m.sisi * sp, 0, hitM); tryMove(m, 0, ux * m.sisi * sp, hitM); } } // terpojok: menyusuri tembok
}
function jauhKeliling(m, dt) {
  m.t -= dt;
  if (m.t <= 0) {
    m.t = 1 + Math.random() * 2.5; const hd = Math.hypot(m.hx - m.x, m.hy - m.y), a = Math.random() * Math.PI * 2;
    if (hd > 80) { m.wx = (m.hx - m.x) / hd; m.wy = (m.hy - m.y) / hd; } else if (Math.random() < .5) m.wx = m.wy = 0; else { m.wx = Math.cos(a); m.wy = Math.sin(a); }
  }
  const sp = MON[m.type].spd * slowK(m) * .5 * dt; if (!m.wx && !m.wy) return;
  if (!tryMove(m, m.wx * sp, 0, hitM)) m.wx = -m.wx;
  if (!tryMove(m, 0, m.wy * sp, hitM)) m.wy = -m.wy;
  if (Math.abs(m.wx) > .1) m.face = m.wx < 0 ? -1 : 1;
}
function updLedak(dt) {
  for (const z of LEDAK) {
    z.t += dt; if (z.t < z.dur || z.done) continue;
    z.done = true; G.shake = Math.max(G.shake, .1); beep(140, .2, 'sawtooth', .05);
    addFx({ k: 'wave', x: z.x, y: z.y, max: z.r + 6, col: C.lvio, dur: .35 }); burst(z.x, z.y - 4, [C.lvio, C.pu, C.w], 20, 80);
    const kena = q => Math.hypot(q.x - z.x, (q.y - z.y) * 1.5) < z.r;
    if (kena(G.p)) damagePlayer(z.dmg);
    if (JF && !JF.out && kena(JF)) damageJohn(z.dmg);
  }
  for (let i = LEDAK.length - 1; i >= 0; i--) if (LEDAK[i].done || LEDAK[i].w !== W) LEDAK.splice(i, 1);
}
EXT.on('kill', m => { if (JAUH[m.type]) { m.jj = null; m.jcd = null; m.waspada = 0; m.hpLalu = 0; } });
EXT.on('update', dt => {
  if (G.mode === 'play' && !G.cine) updLedak(dt); else if (G.mode === 'crash' || G.mode === 'title') LEDAK.length = 0;
});

// ---------------- GAMBAR ----------------
function drawPanahMusuh(b, s, cx, cy, lights) {
  const l = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / l, uy = s.vy / l, x = s.x - cx, y = s.y - cy;
  for (let i = 7; i >= -4; i--) px1(b, x - ux * i - 1, y - uy * i - 1, 3, 3, C.k);
  for (let i = 14; i > 7; i--) { b.globalAlpha = (15 - i) / 12; px1(b, x - ux * i, y - uy * i, 1, 1, C.y); }
  b.globalAlpha = 1;
  for (let i = 7; i >= -3; i--) px1(b, x - ux * i, y - uy * i, 1, 1, i < 0 ? C.r : i > 5 ? C.o : C.y);
  lights.push([s.x, s.y, s.light]);
}
EXT.on('gambar', (L, lights, b, cx, cy) => {
  for (const z of LEDAK) if (z.w === W) {
    const k = Math.min(1, z.t / z.dur); lights.push([z.x, z.y, 'vio']);
    L.push({ y: -9e5, f: () => {
      const x = Math.round(z.x - cx), y = Math.round(z.y - cy), e = (r, isi) => { b.beginPath(); b.ellipse(x, y, r, r / 1.5, 0, 0, Math.PI * 2); isi ? b.fill() : b.stroke(); };
      b.save(); b.fillStyle = C.pu; b.globalAlpha = .4; e(z.r, true); b.fillStyle = C.lvio; b.globalAlpha = .5; e(z.r * k, true);
      b.globalAlpha = .7 + .3 * Math.sin(G.t * 24); b.strokeStyle = k > .7 ? C.w : C.lvio; b.lineWidth = 2; e(z.r); b.restore();
      for (let i = 0; i < 6; i++) { const a = G.t * 2 + i * Math.PI / 3; px1(b, x + Math.cos(a) * z.r * .78 - 1, y + Math.sin(a) * z.r * .52 - 1, 2, 2, i % 2 ? C.w : C.c); }
    } });
  }
  for (const m of W.mons) {
    if (!m.jj || m.dead) continue;
    const g = JAUH[m.type], A = m.jj, X = m.x - cx, Y = m.y - 8 - cy;
    if (A.k === 'panah') {
      if (A.a == null || A.t >= g.bidik) continue;
      const kunci = A.t >= g.kunci; // garis putus-putus: masih membidik. garis penuh: arah sudah terkunci
      L.push({ y: m.y + 40, f: () => {
        b.globalAlpha = kunci ? .95 : .55;
        for (let i = 12; i < 190; i += 2) { if (!kunci && (i + Math.floor(G.t * 60)) % 12 < 5) continue; if (blocked(m.x + Math.cos(A.a) * i, m.y - 2 + Math.sin(A.a) * i)) break; px1(b, X + Math.cos(A.a) * i, Y + Math.sin(A.a) * i, 2, 2, C.r); }
        b.globalAlpha = 1;
      } });
    } else if (A.t < g.bidik) lights.push([m.x, m.y - 14, 'vio']);
    if (A.t < g.bidik) L.push({ y: m.y + 40, f: () => drawTell(b, Math.round(X), Math.round(m.y - LH(SPR.mon[m.type].r[0]) - cy)) });
  }
});

// ---------------- PENEMPATAN ----------------
const jauhBaru = (type, x, y, lv) => { const px = x * TS + 8, py = y * TS + 12; return { type, x: px, y: py, hx: px, hy: py, lv, t: Math.random() * 2, wx: 0, wy: 0, stun: 0, anim: Math.random() * 4, face: 1 }; };
// Ditambahkan setelah dunia jadi, dengan acakan sendiri, supaya musuh dan box lama tidak bergeser.
const JAUH_TEMPAT = [['sniper', 1, 6, 7, 12], ['witch', 2, 6, 12, 18], ['sniper', 3, 3, 18, 25], ['witch', 3, 3, 18, 25], ['sniper', 4, 2, 25, 30], ['witch', 4, 2, 25, 30]]; // jenis, region, jumlah, level
(() => {
  const w = OW.w, h = OW.h, pakai = [], dekat = (x, y, l, r) => l.some(q => Math.hypot(q.x - x, q.y - y) < r);
  const penting = [...OW.npcs, ...OW.signs, ...OW.dungeons, ...OW.boxes, THRONE], arena = [{ x: WD.hx / TS, y: WD.hy / TS }, ...WIL_ID.flatMap(k => WIL[k].sarang.map(([x, y]) => ({ x: x + WIL_W / 2, y: y + WIL_H / 2 })))]; // semua calon sarang boss wilayah
  const patung = typeof PATUNG !== 'undefined' ? Object.values(PATUNG) : [];
  let s = 0; const acak = () => hash2(++s, 77, 4040);
  for (const [type, r, n, a, b] of JAUH_TEMPAT) {
    const c = [];
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const i = y * w + x; if (OW.reg[i] !== r || OW.solid[i] || OW.occ[i] || (r !== 4 && !OW.reach[i])) continue;
      if (r === 1 && Math.hypot(x - VIL.x, y - VIL.y) < 40) continue;
      let ok = true; for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (OW.solid[i + dy * w + dx]) { ok = false; break; }
      if (ok && !dekat(x, y, penting, 5) && !dekat(x, y, arena, 16) && !dekat(x, y, patung, 14)) c.push({ x, y });
    }
    for (let k = 0; k < n; k++) {
      let q = null; for (let t = 0; t < 60 && c.length; t++) { const z = c[(acak() * c.length) | 0]; if (!dekat(z.x, z.y, pakai, r === 4 ? 9 : 16)) { q = z; break; } }
      if (!q) continue;
      pakai.push(q); const m = jauhBaru(type, q.x, q.y, a + ((acak() * (b - a + 1)) | 0)); initMon(m); OW.mons.push(m);
    }
  }
})();
const JAUH_DUN = { 1: ['sniper'], 2: ['witch'], 3: ['witch', 'sniper'], 4: ['sniper', 'witch'] };
function jauhDungeon(N, D) { // satu ekor di tiap dua ruangan, tidak di ruang awal dan ruang boss
  const jenis = JAUH_DUN[N.theme.region]; if (!jenis) return;
  const isi = N.rooms.filter(r => r !== N.bossRoom && !(N.start[0] >= r.x && N.start[0] < r.x + r.w && N.start[1] >= r.y && N.start[1] < r.y + r.h));
  isi.forEach((r, k) => {
    if (k % 2) return;
    for (let t = 0; t < 40; t++) {
      const x = r.x + 1 + ((Math.random() * (r.w - 2)) | 0), y = r.y + 1 + ((Math.random() * (r.h - 2)) | 0), i = y * N.w + x;
      if (N.solid[i] || N.occ[i] || !N.reach[i]) continue;
      N.mons.push(jauhBaru(jenis[(k >> 1) % jenis.length], x, y, D.lv[0] + ((Math.random() * (D.lv[1] - D.lv[0] + 1)) | 0))); return;
    }
  });
}
