// ============================================================
//  CYBERWORLD - musuh.js
//  Gaya serang khas tiap malware biasa, dan boss Firewall Warden.
//  Dimuat setelah game.js. game.js memanggil gayaMusuh, kunciSlot, slotTerkunci, belahWorm, updWarden, wardenIzin, wardenKalah.
// ============================================================

// ---------------- GAYA SERANG MALWARE ----------------
// far = jarak pemain yang memicu, warn = lama peringatan, dur = lama total. Semua diberi jeda 4-7 detik.
const GAYA = {
  slime: { far: 100, warn: .55, dur: .8 },   // meludahkan satu peluru spam pelan
  trojan: { far: 95, warn: .55, dur: .95 },  // menerjang lurus
  shade: { far: 85, warn: .85, dur: 1.15 },  // menghilang, muncul di belakang pemain, lalu menusuk
  frog: { far: 100, warn: .5, dur: .75 },    // melempar item palsu beracun
};
const BELAH = { chance: .35, n: 2, hp: .35 };          // Worm yang mati membelah jadi worm kecil
const KUNCI_DUR = 5;                                   // lama slot hotbar terkunci oleh Ransomware Golem
const PANGGIL_R = 230;                                 // jangkauan panggilan Botnet Bug
const UMPAN = [];                                      // item palsu Phish Frog di lantai
const mdmg = (m, k) => Math.max(1, Math.round((4 + m.lv * 2) * (MON[m.type].dm || 1) * cuBonus(m) * k));

// true = malware sedang memakai gaya khususnya, jadi gerak dan serangan biasanya dilewati pada frame ini
function gayaMusuh(m, dt, d, aggro) {
  if (m.gcd > 0) m.gcd -= dt;
  if (m.g) {
    m.g.t += dt; GAYA_RUN[m.type](m, m.g, dt, GAYA[m.type]);
    if (m.g && m.g.t >= GAYA[m.type].dur) { m.g = null; m.gcd = 4 + Math.random() * 3; }
    return true;
  }
  if (!aggro) return false;
  if (m.gcd == null) m.gcd = .8 + Math.random() * 1.5; // tidak langsung menyerang begitu melihat pemain
  if (m.gcd > 0) return false;
  if (m.type === 'bug') { // hanya bug yang melihat pemain sendiri yang memanggil, jadi panggilannya tidak berantai
    m.gcd = 4 + Math.random() * 3; let n = 0;
    for (const o of W.mons) if (o !== m && o.type === 'bug' && !o.dead && !o.dying && !(o.call > 0) && Math.hypot(o.x - m.x, o.y - m.y) < PANGGIL_R) { o.call = 9; n++; floatText(o.x, o.y - 26, '!', C.y); }
    if (n) { floatText(m.x, m.y - 30, 'BOTNET!', C.o); addFx({ k: 'wave', x: m.x, y: m.y - 7, max: 50, col: C.o, dur: .4 }); beep(900, .08, 'square', .03); }
    return false;
  }
  const g = GAYA[m.type]; if (!g || d > g.far) return false;
  m.g = { t: 0, fired: {} }; m.face = G.p.x < m.x ? -1 : 1;
  return true;
}
const GAYA_RUN = {
  slime(m, A, dt, g) {
    if (!once(A, g.warn, 's')) return;
    const a = Math.atan2(G.p.y - 7 - (m.y - 8), G.p.x - m.x);
    G.eshots.push({ x: m.x, y: m.y - 8, vx: Math.cos(a) * 80, vy: Math.sin(a) * 80, life: 2, dmg: mdmg(m, .6), col: C.lg, light: 'green' });
    beep(420, .06, 'square', .02);
  },
  trojan(m, A, dt, g) {
    if (!A.dir) { const dx = G.p.x - m.x, dy = G.p.y - m.y, l = Math.hypot(dx, dy) || 1; A.dir = [dx / l, dy / l]; beep(260, .2, 'sawtooth', .02); }
    if (A.t < g.warn) return;
    const v = 210 * dt; let ok = false;
    for (let k = 0; k < 2; k++) { ok = tryMove(m, A.dir[0] * v / 2, 0, hitM) || ok; ok = tryMove(m, 0, A.dir[1] * v / 2, hitM) || ok; }
    if (!ok) A.t = g.dur;
    if (!A.hit && Math.hypot(G.p.x - m.x, G.p.y - m.y) < 13) { A.hit = true; m.cd = 1.1; damagePlayer(mdmg(m, 1.2), m); }
  },
  shade(m, A, dt, g) {
    if (once(A, .35, 'p')) {
      const [fx, fy] = DIRV[G.p.dir]; burst(m.x, m.y - 8, [C.pu, C.lvio], 10, 40);
      for (const [x, y] of [[-fx, -fy], [fy, fx], [-fy, -fx]].map(([a, b]) => [G.p.x + a * 18, G.p.y + b * 18])) if (!hitM(x, y)) { m.x = x; m.y = y; break; }
      m.face = G.p.x < m.x ? -1 : 1; burst(m.x, m.y - 8, [C.pu, C.lvio, C.w], 10, 40); beep(850, .08, 'triangle', .03);
    }
    if (once(A, g.warn, 'h') && Math.hypot(G.p.x - m.x, G.p.y - m.y) < 22) { m.cd = 1.1; damagePlayer(mdmg(m, 1.1), m); }
  },
  frog(m, A, dt, g) {
    if (!once(A, g.warn, 'l')) return;
    if (UMPAN.filter(u => u.w === W).length >= 4) return;
    for (let k = 0; k < 10; k++) { // mendarat di dekat pemain, tidak pernah tepat di kakinya
      const a = Math.random() * Math.PI * 2, r = 20 + Math.random() * 14, x = G.p.x + Math.cos(a) * r, y = G.p.y + Math.sin(a) * r;
      if (blocked(x, y)) continue;
      UMPAN.push({ w: W, x0: m.x, y0: m.y - 10, x, y, t: 0, dps: mdmg(m, .14) }); beep(620, .07, 'triangle', .03); return;
    }
  },
};
function updUmpan(dt) {
  for (const u of UMPAN) {
    u.t += dt; if (u.t < .5 || u.done || G.p.roll) continue;
    if (Math.hypot(G.p.x - u.x, G.p.y - u.y) < 9) {
      u.done = true; setStatus('poison', 3, u.dps); floatText(u.x, u.y - 16, 'PHISHING!', C.y);
      burst(u.x, u.y - 4, [C.y, C.lg], 12, 40); beep(150, .2, 'sawtooth', .04);
    }
  }
  for (let i = UMPAN.length - 1; i >= 0; i--) if (UMPAN[i].done || UMPAN[i].t > 8 || UMPAN[i].w !== W) UMPAN.splice(i, 1);
}
// Worm kecil: minion (tidak muncul lagi, tanpa drop), tidak membelah lagi, dan tidak dihitung misi
function belahWorm(m) {
  if (m.type !== 'worm' || m.minion || Math.random() >= BELAH.chance) return;
  floatText(m.x, m.y - 24, 'MEMBELAH!', C.o);
  for (let k = 0; k < BELAH.n; k++) {
    const x = m.x + (k ? 8 : -8), ok = !hitM(x, m.y);
    const o = { type: 'worm', x: ok ? x : m.x, y: m.y, hx: m.x, hy: m.y, lv: m.lv, t: 0, wx: 0, wy: 0, stun: .4, anim: Math.random(), face: k ? 1 : -1, minion: true, kecil: true };
    initMon(o); o.maxhp = o.hp = Math.max(1, Math.round(o.maxhp * BELAH.hp)); W.mons.push(o);
  }
}
// Ransomware Golem mengenkripsi satu item hotbar. Item penyembuh tidak pernah kena, dan selalu tersisa item lain.
function kunciSlot(m) {
  if (G.kunci || m.gcd > 0) return;
  const c = [...new Set(G.hot.filter(n => n && GEAR[n] && GEAR[n].kind !== 'heal' && GEAR[n].kind !== 'farm' && GEAR[n].kind !== 'peti' && hasGear(n)))];
  if (c.length < 2) return;
  m.gcd = 4 + Math.random() * 3;
  G.kunci = { n: c[(Math.random() * c.length) | 0], t: KUNCI_DUR };
  floatText(G.p.x, G.p.y - 46, 'TERENKRIPSI!', C.r); toast(`${G.kunci.n} dienkripsi!`, `Tidak bisa dipakai ${KUNCI_DUR} detik. Ganti item lain.`, 2000); beep(200, .2, 'sawtooth', .04);
}
function slotTerkunci(n) {
  if (!G.kunci || G.kunci.n !== n) return false;
  if (!((G.kunci.info || 0) > G.t)) { G.kunci.info = G.t + .8; floatText(G.p.x, G.p.y - 42, 'TERKUNCI', C.r); beep(120, .06); }
  return true;
}
function tandaiKunci() {
  const el = $('skills').children;
  for (let i = 0; i < 10 && i < el.length; i++) {
    const on = !!G.kunci && G.hot[i] === G.kunci.n;
    if (el[i].classList.contains('kunci') !== on) el[i].classList.toggle('kunci', on);
    if (on) el[i].dataset.kunci = Math.ceil(G.kunci.t);
  }
}

// ---------------- BOSS FIREWALL WARDEN ----------------
// Lawan opsional di balik gerbang Kernel Citadel. Dia hanya menerima satu jenis senjata, sesuai aturan firewall yang sedang aktif.
const WARDEN_ID = 'warden'; // kunci di G.dst, jadi waktu kembalinya ikut tersimpan (sama seperti mini boss)
const WARDEN_ROOM = { x0: 79 * TS, y0: 17 * TS, x1: 102 * TS, y1: 29 * TS };
const ATURAN = { pedang: { col: C.lb, ic: 'sword' }, panah: { col: C.lg, ic: 'bow' }, bom: { col: C.o, ic: 'bomb' } };
const ATURAN_DUR = [10, 6]; // detik per aturan: fase 1, fase 2
const WD = OW.mons.find(m => m.type === 'warden');
WD.luar = 0; WD.room = WARDEN_ROOM; WD.hx = WD.x; WD.hy = WD.y;
const FW = []; // tembok api yang menyapu arena
const kelasGear = n => { const g = GEAR[n]; return !g ? null : g.sword ? 'pedang' : g.bow ? 'panah' : g.kind === 'throw' ? 'bom' : null; };

function aturanBaru(m) {
  const punya = l => Object.keys(ATURAN).filter(k => l.some(n => n && hasGear(n) && kelasGear(n) === k));
  let p = punya(G.hot); if (!p.length) p = punya(Object.keys(GEAR)); if (!p.length) p = Object.keys(ATURAN);
  if (p.length > 1) p = p.filter(k => k !== m.izin);
  m.izin = p[(Math.random() * p.length) | 0]; m.izinT = m.izinMax = ATURAN_DUR[bphase(m) > 1 ? 1 : 0];
  floatText(m.x, m.y - 54, `ALLOW ${m.izin.toUpperCase()}`, ATURAN[m.izin].col); beep(700, .06, 'square', .03); setTimeout(() => beep(1000, .08, 'square', .03), 80);
}
function wardenIzin(m, tool) {
  if (!m.duel) { floatText(m.x, m.y - 40, 'IMMUNE', C.lgr); return false; }
  if (tool === 'metasploit' || kelasGear(tool) === m.izin) return true;
  floatText(m.x + (Math.random() - .5) * 14, m.y - 40, 'DROP', C.r); beep(110, .05, 'square', .02);
  return false;
}
function wardenTantang() {
  if (WD.duel || WD.dead) return;
  dialog([{ who: 'Firewall Warden', text: `Setiap paket kuperiksa, dan aturanku selalu berganti. Baca papannya, atau seranganmu kubuang.\nBoss · Lv ${WD.lv}`,
    choices: ['Tantang', 'Nanti dulu'], choose: i => { if (i === 0) setTimeout(wardenMulai, 60); } }]);
}
function wardenMulai() {
  if (WD.duel || WD.dead || W !== OW) return;
  WD.duel = true; WD.izin = null; aturanBaru(WD);
}
function wardenReset() { // pemain kabur atau crash: duel batal, Warden pulih penuh
  initMon(WD); clearStatus(WD); WD.x = WD.hx; WD.y = WD.hy; WD.stun = 0;
  WD.duel = WD.fight = WD.raged = false; WD.act = null; WD.phase = 1; WD.izin = null; WD.luar = 0;
  if (G.bossM === WD) G.bossM = null;
  FW.length = 0; G.eshots = [];
}
function updWarden(m, dt) {
  if (!m.duel) return;
  if ((m.izinT -= dt) <= 0) aturanBaru(m);
  updBoss(m, dt);
}
function wardenKalah(m) {
  killCam(m); m.respawn = Infinity; dState(WARDEN_ID).boss = G.playT;
  m.duel = m.fight = false; m.izin = null; m.act = null; FW.length = 0; G.eshots = []; G.bossM = null; G.shake = .5;
  burst(m.x, m.y - 16, [C.y, C.r, C.o, C.w], 44, 130);
  setTimeout(() => { banner('FIREWALL DITEMBUS!', 'Firewall Warden tumbang · dia kembali berjaga dalam 15 menit', C.o); chime(); }, 300);
}
BOSS_ACT.wall = { dur: 1.2, run(m, A) { // Tembok Api: menyapu arena, ada satu celah untuk lewat
  if (!once(A, .2, 'w')) return;
  const r = WARDEN_ROOM, dir = Math.random() < .5 ? 1 : -1, gap = 46;
  FW.push({ x: dir > 0 ? r.x0 : r.x1, dir, gy: r.y0 + 8 + Math.random() * (r.y1 - r.y0 - gap - 16), gap, t: 0, warn: 1.1, sp: bphase(m) > 1 ? 120 : 95, dmg: bdmg(m, 1.4), dps: bdmg(m, .15) });
  floatText(m.x, m.y - 44, 'TEMBOK API!', C.o); beep(90, .5, 'sawtooth', .05);
} };
function updTembok(dt) {
  const r = WARDEN_ROOM, p = G.p;
  for (const f of FW) {
    f.t += dt; if (f.t < f.warn) continue;
    f.x += f.dir * f.sp * dt; if (f.x < r.x0 || f.x > r.x1) f.done = true;
    if (f.hit || p.roll || Math.abs(p.x - f.x) > 8 || p.y < r.y0 || p.y > r.y1 || (p.y - 2 > f.gy && p.y - 2 < f.gy + f.gap)) continue;
    f.hit = true; damagePlayer(f.dmg); setStatus('burn', 1.5, f.dps);
  }
  for (let i = FW.length - 1; i >= 0; i--) if (FW[i].done) FW.splice(i, 1);
}
EXT.on('inter', I => {
  const siap = () => W === OW && G.flags.gateOpen && !WD.dead && !WD.duel;
  if (W === OW) I.push({ kind: 'warden', get x() { return siap() ? WD.x : -1e6; }, get y() { return WD.y; }, label: 'Tantang', r: 44, fn: wardenTantang });
});
EXT.on('start', () => { if (bossDown(WARDEN_ID)) { WD.dead = true; WD.respawn = Infinity; } });

// ---------------- UPDATE & GAMBAR ----------------
EXT.on('update', dt => {
  if (G.mode === 'title' || G.mode === 'pause') return;
  if (WD.duel && inRoom(WD, G.p.x, G.p.y)) WD.luar = 0;
  else if (WD.duel && G.mode === 'play' && W === OW) { if (!WD.luar) floatText(G.p.x, G.p.y - 46, 'KEMBALI KE ARENA!', C.o); WD.luar += dt; } // terdorong pukulan: ada waktu untuk kembali
  if (WD.duel && (W !== OW || G.mode === 'crash' || WD.luar > 3)) { const kabur = G.mode === 'play'; wardenReset(); if (kabur) toast('Duel dibatalkan', 'Kamu keluar dari arena. Firewall Warden pulih penuh.', 2400); }
  if (WD.dead && !bossDown(WARDEN_ID) && (W !== OW || !inRoom(WD, G.p.x, G.p.y))) { WD.dead = false; WD.met = false; wardenReset(); }
  if (G.mode === 'play' && !G.cine) {
    updUmpan(dt); updTembok(dt);
    if (G.kunci && (G.kunci.t -= dt) <= 0) { G.kunci = null; beep(900, .05, 'triangle', .03); }
    if (W.mons.some(m => m.kecil && Math.hypot(m.x - G.p.x, m.y - G.p.y) > 300)) W.mons = W.mons.filter(m => !(m.kecil && Math.hypot(m.x - G.p.x, m.y - G.p.y) > 300));
  } else if (G.mode === 'crash') { G.kunci = null; UMPAN.length = 0; }
  tandaiKunci();
  const el = $('aturan'), on = WD.duel && !!WD.izin && !G.cine;
  if (el.hidden === on) el.hidden = !on;
  if (on) {
    if (el.dataset.k !== WD.izin) {
      el.dataset.k = WD.izin; el.style.setProperty('--ac', ATURAN[WD.izin].col);
      el.querySelector('.ok').textContent = 'ALLOW ' + WD.izin.toUpperCase();
      const g = el.querySelector('canvas').getContext('2d'); g.clearRect(0, 0, 16, 16); g.drawImage(SPR.item[ATURAN[WD.izin].ic], 0, 0);
    }
    el.querySelector('i').style.width = Math.max(0, WD.izinT / WD.izinMax * 100) + '%';
  }
});
EXT.on('gambar', (L, lights, b, cx, cy) => { // benda di lantai, ikut urutan kedalaman
  for (const u of UMPAN) if (u.w === W) {
    const k = Math.min(1, u.t / .5), x = Math.round(u.x0 + (u.x - u.x0) * k - cx), y = Math.round(u.y0 + (u.y - u.y0) * k - Math.sin(k * Math.PI) * 22 - cy);
    L.push({ y: u.y, f: () => { // mirip item di lantai, tapi berkedip kuning dan ada kail di atasnya
      if (u.t > 7 && Math.floor(G.t * 10) % 2) return;
      shadow(x, y, 9); b.fillStyle = C.k; b.fillRect(x - 5, y - 9, 10, 9); b.fillStyle = Math.floor(G.t * 5) % 2 ? C.y : '#e8a33d'; b.fillRect(x - 4, y - 8, 8, 7);
      b.fillStyle = C.r; b.fillRect(x - 1, y - 7, 2, 3); b.fillRect(x - 1, y - 3, 2, 1);
      b.fillStyle = C.lgr; b.fillRect(x, y - 15, 1, 6); b.fillRect(x + 1, y - 15, 2, 1);
    } });
  }
  for (const m of W.mons) { // peringatan gaya serang
    const A = m.g; if (!A || m.dead || A.t >= GAYA[m.type].warn) continue;
    if (m.type === 'trojan' && A.dir) {
      const x = m.x - cx, y = m.y - 3 - cy; b.save(); b.globalAlpha = .35 + .3 * Math.abs(Math.sin(G.t * 20)); b.strokeStyle = C.r; b.lineWidth = 6;
      b.beginPath(); b.moveTo(x, y); b.lineTo(x + A.dir[0] * 80, y + A.dir[1] * 80); b.stroke(); b.restore();
    } else L.push({ y: m.y + 40, f: () => drawTell(b, Math.round(m.x - cx), Math.round(m.y - LH(SPR.mon[m.type].r[0]) - cy)) });
  }
  if (W === OW) for (const f of FW) {
    const r = WARDEN_ROOM, warn = f.t < f.warn;
    for (let y = r.y0; y < r.y1; y += 8) {
      const Y = y + 8, celah = Y > f.gy && Y < f.gy + f.gap, x = Math.round(f.x - cx);
      if (celah) { if (warn) { b.globalAlpha = .7; b.fillStyle = C.lg; b.fillRect(x - 4, y - cy, 8, 6); b.globalAlpha = 1; } continue; }
      if (warn) { b.globalAlpha = .3 + .3 * Math.abs(Math.sin(G.t * 16)); b.fillStyle = C.r; b.fillRect(x - 5, y - cy, 10, 8); b.globalAlpha = 1; continue; }
      L.push({ y: Y, f: () => { const h = 13 + Math.sin(G.t * 18 + y) * 4, B = Math.round(Y - cy); b.fillStyle = C.r; b.fillRect(x - 6, B - h, 12, h); b.fillStyle = C.o; b.fillRect(x - 4, B - h * .75, 8, h * .75); b.fillStyle = C.y; b.fillRect(x - 2, B - h * .45, 4, h * .45); } });
      if (y % 32 < 8) lights.push([f.x, y, 'lava']);
    }
  }
});
buildInter(); // daftar interaksi pertama dibuat sebelum file ini dimuat
