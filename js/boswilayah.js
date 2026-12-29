// ============================================================
//  CYBERWORLD - boswilayah.js
//  Pertarungan 6 boss wilayah di dunia terbuka. Datanya (letak, misi, sprite) ada di js/cerita.js.
//  Dimuat setelah game.js dan musuh.js. Memakai mesin mini boss yang sudah ada (updBoss, BOSS_ACT).
//  game.js memanggil wilIzin, wilKalah, dan wilIntro.
// ============================================================

Object.assign(BOSS_SHOT, { spambaron: [C.lg, 'green'], rajatiruan: [C.c, 'cyan'], kembaran: [C.c, 'cyan'], keylogger: [C.r, 'red'], buaya: [C.lg, 'green'], sitengah: [C.lb, 'blue'], jenderal: [C.o, 'red'] });
Object.assign(BOSS_TITLE, { spambaron: 'Juragan Surat Sampah', rajatiruan: 'Penguasa Barang Palsu', keylogger: 'Pencatat Setiap Ketikan', buaya: 'Penelan Rumah Warga', sitengah: 'Pencegat di Antara Kalian', jenderal: 'Panglima Sejuta Bug' });
Object.assign(CLUES.mon, {
  spambaron: 'Baron Spam! Dia membelah sedikit demi sedikit tiap kali terluka. Ping paling menyakitkan baginya, dan jangan berdiri di bawah surat yang jatuh.',
  rajatiruan: 'Raja Tiruan akan memecah diri. Lihat permata mahkotanya: merah berarti asli, biru berarti tiruan. Memukul tiruan cuma membuatnya meledak.',
  kembaran: 'Permata biru, itu tiruan! Yang asli permatanya merah.',
  keylogger: 'Laba-laba itu menebak ke mana kamu akan lari. Ubah arah tiba-tiba, dan jangan menginjak jaringnya. Bom Logika paling ampuh.',
  buaya: 'Kalau buayanya menyelam, dia tidak bisa dilukai. Ikuti riaknya, dan menyingkir begitu lingkaran merah muncul. Panah menembus sisiknya.',
  sitengah: 'Si Tengah memantulkan panah selama cerminnya menyala. Dekati dan tebas, atau tunggu cerminnya padam.',
  jenderal: 'Jenderalnya kebal selama tiga pengawalnya masih hidup. Ledakkan mereka dengan Bom Logika, lalu serang dia.',
});
const WIL_KATA = {
  spambaron: ['SELAMAT! Anda pengunjung ke-1.000.000!', 'Hadiah Anda: brosur. Selamanya.'],
  rajatiruan: ['Kamu mengira kamu pemain aslinya? Lucu. Aku juga.', 'Mari kita lihat, siapa yang lebih mirip dirimu.'],
  keylogger: ['Tik. Tik. Tik.', 'W... A... S... D... Aku sudah hafal semua jarimu.'],
  buaya: ['DROP... TABLE... pemain?', 'HAP!'],
  sitengah: ['Dia bilang dia membencimu. Dan kamu bilang hal yang sama padanya, kan? Aku yang menyampaikannya.', 'Semua pesan lewat aku. Termasuk teriakan minta tolongmu.'],
  jenderal: ['Barisan, siap! Kulkas di kiri, bel pintu di kanan!', 'Target: satu desa. Kekuatan: satu juta permintaan. Mulai dari yang ini.'],
};
const WIL_BUKA = { spambaron: 'hujanspam', rajatiruan: 'kembar', keylogger: 'jaring', buaya: 'selam', sitengah: 'cermin', jenderal: 'gelombang' }; // jurus khas, selalu keluar pertama
STATUS.web = { name: 'JARING', col: C.w, ic: '🕸', info: 'langkah berat' }; G.ps.web = 0;

// ---------------- MUNCUL, HILANG, KEMBALI ----------------
const WB = {}; // id -> monster
for (const k of WIL_ID) {
  const m = { type: k, x: 0, y: 0, hx: 0, hy: 0, lv: WIL[k].lv, t: 0, wx: 0, wy: 0, stun: 0, anim: 0, face: 1, wilId: k };
  initMon(m); m.dead = true; m.respawn = Infinity; WB[k] = m; OW.mons.push(m);
}
function wilTempat() { // pilih sarang yang tidak ditempati rumah pemain, lalu taruh boss di tengahnya
  for (const k of WIL_ID) {
    const q = WIL[k], kena = ([x, y]) => HOME.x != null && HOME.x + 9 > x && HOME.x - 7 < x + WIL_W && HOME.y + 9 > y && HOME.y - 7 < y + WIL_H;
    q.at = q.sarang.find(s => !kena(s)) || q.sarang[q.sarang.length - 1];
    const m = WB[k], [x, y] = wilTengah(k); m.hx = m.x = x; m.hy = m.y = y;
    m.room = { x0: q.at[0] * TS, y0: q.at[1] * TS, x1: (q.at[0] + WIL_W) * TS, y1: (q.at[1] + WIL_H) * TS };
  }
}
function wilBangun(m) {
  initMon(m); clearStatus(m); m.x = m.hx; m.y = m.hy; m.stun = 0; m.next = 1.5; m.fight = m.raged = m.met = m.combo = false; m.act = null; m.phase = 1; m.bagi = 4; m.buka = false; wilNetral(m);
}
function wilNetral(m) { m.selam = false; m.cermin = false; m.alpha = 1; }
const wilAnak = m => W.mons.filter(x => x.minion && !x.dead && x.hx === m.hx && x.hy === m.hy);
function wilBubar(m) { for (const x of wilAnak(m)) { x.dead = true; burst(x.x, x.y - 8, [C.w, C.pu], 8, 40); } ZONA.length = 0; G.eshots = []; }

function wilIntro(m) {
  if (G.flags['kata_' + m.type]) return; G.flags['kata_' + m.type] = true;
  dialog(WIL_KATA[m.type].map(text => ({ who: MON[m.type].name, text })));
}
function wilKalah(m) {
  const k = m.type, baru = !G.flags['pc_' + k]; wilNetral(m); wilBubar(m);
  dState(k).boss = G.playT; m.fight = false; m.act = null; G.bossM = null; G.shake = .5;
  burst(m.x, m.y - 16, [C.y, C.lvio, C.w, C.r], 44, 130);
  setTimeout(() => { banner(`${MON[k].name.toUpperCase()} TUMBANG!`, baru ? 'Pecahan Commit didapat' : 'Dia kembali dalam 15 menit', TIERS.epic.col); chime(); }, 300);
  if (!baru) return fragNaik(k); // fragmen armor naik level
  G.flags['pc_' + k] = true; fragBaru(k); addItem('Pecahan Commit'); misiSegar.t = 0;
  whenPlay(() => {
    const q = WIL[k], n = pecahanN(), L = [{ who: 'Pecahan Commit', text: `Dari sisa-sisa ${MON[k].name}, kamu memungut kertas sobek:\ncommit ${q.hash}\nAuthor: ${G.flags.bobDown ? 'bob' : '█████ (sobek)'}\n"${q.pesan}"` }];
    if (n === WIL_N && !G.flags.bobDown) L.push({ who: 'Pecahan Commit', text: 'Keenam pecahan melayang dan menyatu. Kertasnya bergetar, menunjuk ke Kernel Citadel.\nPortal Ruang Root sekarang mengenalimu.' });
    else if (!G.flags.bobDown) L.push({ who: 'SYSTEM', text: `> pecahan terkumpul: ${n}/${WIL_N}\nLaporkan ke ${MISI_NPC[MISI[q.misi].dari].nama}.` });
    dialog(L, () => save());
  }, 3200);
}

// false = pukulan tidak melukai. Dipanggil hurt() untuk boss wilayah dan tiruannya
function wilIzin(m, tool) {
  const kata = (s, col) => { if (!((m.infoT || 0) > G.t)) { m.infoT = G.t + .5; floatText(m.x, m.y - 46, s, col); beep(130, .05, 'square', .02); } };
  if (MON[m.type].kembar) { // tiruan: meledak jadi pecahan cermin
    m.dead = true; burst(m.x, m.y - 14, [C.c, C.w, C.lb], 26, 90); floatText(m.x, m.y - 46, 'PALSU!', C.c); beep(1400, .15, 'triangle', .04);
    for (let i = 0; i < 6; i++) eshot(m, i / 6 * Math.PI * 2 + .3, 80); return false;
  }
  if (m.selam) { kata('MENYELAM', C.lg); return false; }
  const g = GEAR[tool];
  if (m.cermin && g && g.bow) {
    kata('DIPANTULKAN!', C.lb); eshot(m, Math.atan2(G.p.y - 7 - (m.y - 14), G.p.x - m.x), 150, .9); return false;
  }
  if (m.type === 'jenderal' && tool !== 'metasploit') { const n = wilAnak(m).length; if (n >= 3) { kata(`DILINDUNGI ${n} BUG`, C.o); return false; } }
  if (m.type === 'rajatiruan') { // yang asli ketahuan: semua tiruannya pecah tanpa ledakan
    const L = wilAnak(m).filter(x => x.type === 'kembaran'); if (L.length) { for (const x of L) { x.dead = true; burst(x.x, x.y - 12, [C.c, C.w], 14, 50); } floatText(m.x, m.y - 50, 'KETAHUAN!', C.y); m.act = null; m.next = 2.6; m.stun = .4; }
  }
  return true;
}

// ---------------- ZONA SERANGAN ----------------
// jatuh: benda jatuh ke lingkaran merah (surat, tabel, paket) · jaring: menempel di lantai dan memperlambat
const ZONA = [], ZONA_R = 15;
function zona(m, jenis, x, y, warn, R = ZONA_R, k = 1.3, dur = .25) {
  if (!inRoom(m, x, y) || hitM(x, y)) return;
  ZONA.push({ jenis, x, y, R, warn, dur: warn + dur, t: 0, dmg: bdmg(m, k), w: W });
}
const zonaAcak = m => { const r = m.room; return [r.x0 + 16 + Math.random() * (r.x1 - r.x0 - 32), r.y0 + 16 + Math.random() * (r.y1 - r.y0 - 32)]; };
function updZona(dt) {
  const p = G.p;
  for (const z of ZONA) {
    const awal = z.t < z.warn; z.t += dt; if (z.t < z.warn) continue;
    const d = Math.hypot(p.x - z.x, (p.y - 3 - z.y) * 1.3);
    if (awal) {
      burst(z.x, z.y - 3, z.jenis === 'jaring' ? [C.w, C.lgr] : [C.w, C.y, C.o], 8, 45); beep(z.jenis === 'jaring' ? 700 : 150, .07, 'square', .02);
      if (z.jenis !== 'jaring' && d < z.R + 3) damagePlayer(z.dmg);
    }
    if (z.jenis === 'jaring' && d < z.R && !p.roll) setStatus('web', .3);
  }
  for (let i = ZONA.length - 1; i >= 0; i--) if (ZONA[i].t >= ZONA[i].dur || ZONA[i].w !== W) ZONA.splice(i, 1);
}
const ZONA_GBR = {
  surat: spr(16, 12, R => { R(1, 1, 14, 10, '#eef4f8'); for (let i = 0; i < 7; i++) { R(1 + i, 1 + i * .7 | 0, 1, 1, '#7a8cac'); R(14 - i, 1 + i * .7 | 0, 1, 1, '#7a8cac'); } R(7, 5, 2, 3, C.r); }),
  tabel: spr(24, 18, R => { R(1, 1, 22, 16, '#eef4f8'); R(1, 1, 22, 4, C.b); for (const x of [8, 15]) R(x, 1, 1, 16, C.gr); for (const y of [5, 9, 13]) R(1, y, 22, 1, C.gr); R(3, 7, 3, 1, C.r); R(10, 11, 3, 1, C.r); }),
  paket: spr(12, 12, R => { R(1, 1, 10, 10, C.o); R(1, 1, 10, 2, C.y); R(5, 1, 2, 10, C.r); }),
};

// ---------------- SERANGAN KHUSUS ----------------
Object.assign(BOSS_ACT, {
  hujanspam: { dur: 1.2, run(m, A, dt, rage) {
    if (!once(A, .25, 'h')) return; floatText(m.x, m.y - 50, 'KIRIM SEMUA!', C.lg); beep(500, .2, 'square', .03);
    zona(m, 'surat', G.p.x, G.p.y, .95); for (let i = 0; i < (rage ? 12 : 7); i++) zona(m, 'surat', ...zonaAcak(m), .9 + i * .09);
  } },
  kembar: { dur: 1.1, run(m, A, dt, rage) { // bertukar tempat dengan dua atau tiga tiruan
    if (A.t < .4) m.alpha = 1 - A.t / .4; else m.alpha = Math.min(1, (A.t - .4) / .3);
    if (!once(A, .4, 'k')) return;
    if (wilAnak(m).some(x => x.type === 'kembaran')) return;
    const n = rage ? 4 : 3, a0 = Math.random() * 6.28, asli = (Math.random() * n) | 0, P = [];
    for (let i = 0; i < n; i++) { let q = null; for (let r = 74; r > 20 && !q; r -= 9) { const x = G.p.x + Math.cos(a0 + i / n * 6.28) * r, y = G.p.y + Math.sin(a0 + i / n * 6.28) * r * .8; if (!hitM(x, y) && inRoom(m, x, y)) q = [x, y]; } P.push(q || roomPt(m)); }
    P.forEach(([x, y], i) => {
      burst(x, y - 14, [C.c, C.w, C.lb], 16, 60); if (i === asli) { m.x = x; m.y = y; return; }
      const o = { type: 'kembaran', x, y, hx: m.hx, hy: m.hy, lv: m.lv, t: 0, wx: 0, wy: 0, stun: .5, anim: m.anim, face: m.face, minion: true }; initMon(o); o.hp = m.hp; o.maxhp = m.maxhp; W.mons.push(o);
    });
    floatText(G.p.x, G.p.y - 50, 'YANG MANA YANG ASLI?', C.c); beep(900, .2, 'triangle', .04);
  } },
  jaring: { dur: 1, run(m, A, dt, rage) {
    if (!once(A, .3, 'j')) return; floatText(m.x, m.y - 50, 'JARING!', C.w); beep(800, .15, 'triangle', .03);
    zona(m, 'jaring', G.p.x, G.p.y, .7, 24, 0, 8); for (let i = 0; i < (rage ? 5 : 3); i++) zona(m, 'jaring', G.p.x + (Math.random() - .5) * 150, G.p.y + (Math.random() - .5) * 110, .7 + i * .08, 22, 0, 8);
  } },
  rekam: { dur: 1.5, run(m, A, dt, rage) { // menembak ke tempat pemain AKAN berada, dihitung dari gerakannya
    if (once(A, .1, 't')) floatText(m.x, m.y - 50, 'KETIKAN TEREKAM', C.r);
    for (const [t, k] of [[.5, 'a'], [.8, 'b'], [1.1, 'c'], [1.35, 'd']].slice(0, rage ? 4 : 3)) if (once(A, t, k)) {
      const d = Math.hypot(G.p.x - m.x, G.p.y - m.y), T1 = Math.min(.9, d / 150), a = Math.atan2(G.p.y + (m.vy || 0) * T1 - 7 - (m.y - 14), G.p.x + (m.vx || 0) * T1 - m.x);
      for (const o of rage ? [-.14, 0, .14] : [0]) eshot(m, a + o, 150, .9); beep(1200, .03, 'square', .03);
    }
  } },
  selam: { dur: 2.7, run(m, A, dt, rage) {
    m.cd = Math.max(m.cd, .3); // tidak bisa melukai lewat sentuhan selama di bawah air
    if (A.t < .4) { m.alpha = 1 - A.t / .4; return; }
    if (A.t < 1.6) {
      m.selam = true; m.alpha = 0; const dx = G.p.x - m.x, dy = G.p.y - m.y, d = Math.hypot(dx, dy) || 1, v = (rage ? 120 : 92) * dt; if (d > 4) { tryMove(m, dx / d * v, 0, hitM); tryMove(m, 0, dy / d * v, hitM); }
      if (Math.random() < .5) G.parts.push({ x: m.x + (Math.random() - .5) * 18, y: m.y - 2, vx: 0, vy: -10, life: .4, max: .4, col: Math.random() < .5 ? C.c : C.w }); return;
    }
    if (A.t < 2.15) { m.selam = true; m.alpha = 0; if (once(A, 1.6, 'w')) beep(240, .4, 'sawtooth', .03); return; } // berhenti: lingkaran merah
    m.selam = false; m.alpha = 1; if (!once(A, 2.15, 'h')) return;
    G.shake = .35; burst(m.x, m.y - 6, [C.c, C.w, C.lg], 34, 110); G.fx.push({ k: 'wave', x: m.x, y: m.y - 4, max: 40, col: C.c, t: 0, dur: .35 }); floatText(m.x, m.y - 50, 'HAP!', C.r); beep(90, .3, 'sawtooth', .06);
    if (Math.hypot(G.p.x - m.x, (G.p.y - m.y) * 1.3) < 36) damagePlayer(bdmg(m, 2.1), m);
    if (JF && !JF.out && Math.hypot(JF.x - m.x, JF.y - m.y) < 34) damageJohn(bdmg(m, 1.4), m);
    if (rage) for (let i = 0; i < 8; i++) eshot(m, i / 8 * 6.28, 90, .8);
  } },
  droptable: { dur: 1.3, run(m, A, dt, rage) { // satu baris dan satu kolom tabel jatuh menyilang di posisi pemain
    if (!once(A, .25, 'd')) return; floatText(m.x, m.y - 50, 'DROP TABLE!', C.r); beep(300, .3, 'sawtooth', .04);
    for (let i = -3; i <= 3; i++) { zona(m, 'tabel', G.p.x + i * 34, G.p.y, .9 + Math.abs(i) * .08, 16, 1.5); if (i && (rage || Math.abs(i) < 3)) zona(m, 'tabel', G.p.x, G.p.y + i * 28, 1.2 + Math.abs(i) * .08, 16, 1.5); }
  } },
  cermin: { dur: 3.4, run(m, A, dt, rage) {
    if (once(A, .3, 'c')) { m.cermin = true; floatText(m.x, m.y - 50, 'CERMIN MENYALA', C.lb); beep(1000, .2, 'triangle', .04); }
    for (const [t, k] of [[1.2, 'a'], [2, 'b'], [2.8, 'c']]) if (once(A, t, k)) { const a = Math.atan2(G.p.y - 7 - (m.y - 14), G.p.x - m.x); for (const o of rage ? [-.3, 0, .3] : [-.15, .15]) eshot(m, a + o, 115, .8); beep(760, .05, 'square', .02); }
    if (A.t > .3 && Math.hypot(G.p.x - m.x, G.p.y - m.y) > 24) { const dx = G.p.x - m.x, dy = G.p.y - m.y, d = Math.hypot(dx, dy); tryMove(m, dx / d * 20 * dt, 0, hitM); tryMove(m, 0, dy / d * 20 * dt, hitM); }
    if (A.t > 3.2) m.cermin = false;
  } },
  gelombang: { dur: 1.1, run(m, A, dt, rage) {
    if (!once(A, .5, 'g')) return; const ada = wilAnak(m).length; if (ada >= 3) return;
    for (let i = ada; i < (rage ? 6 : 4); i++) spawnMinion(m); floatText(m.x, m.y - 50, 'BARISAN, MAJU!', C.o); beep(220, .3, 'square', .05);
  } },
  ddos: { dur: 1.7, run(m, A, dt, rage) { // tembok paket menyapu sarang dari satu sisi, dengan celah
    if (!once(A, .2, 'd')) return; floatText(m.x, m.y - 50, 'DDoS!', C.o); beep(400, .4, 'sawtooth', .03);
    const r = m.room, kiri = Math.random() < .5, celah = Math.random() * 5 | 0;
    for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) if (j !== celah && j !== celah + 1 && (rage || (i + j) % 2 === 0)) zona(m, 'paket', kiri ? r.x0 + 18 + i * 35 : r.x1 - 18 - i * 35, r.y0 + 18 + j * 31, .8 + i * .14, 15, 1.1);
  } },
});

// ---------------- UPDATE ----------------
let wilCek = 0, wilPx = null;
EXT.on('start', () => { wilTempat(); for (const k of WIL_ID) { const m = WB[k]; wilBangun(m); m.dead = true; m.respawn = Infinity; } wilCek = 0; ZONA.length = 0; });
EXT.on('update', dt => {
  if (G.mode === 'title' || G.mode === 'pause') return;
  if (W !== OW) { ZONA.length = 0; return; }
  if (G.mode === 'crash') { ZONA.length = 0; G.ps.web = 0; }
  if ((wilCek -= dt) <= 0) {
    wilCek = .4;
    for (const k of WIL_ID) {
      const m = WB[k], boleh = wilSiap(k) && !bossDown(k);
      if (m.dead && boleh && !inRoom(m, G.p.x, G.p.y)) { wilBangun(m); if (!G.flags['pc_' + k]) toast(`${MON[k].name} muncul!`, 'Dia keluar ke sarangnya. Lihat ikon tengkorak di peta [M].', 3200); }
      if (!m.dead && !inRoom(m, G.p.x, G.p.y) && Math.hypot(G.p.x - m.x, G.p.y - m.y) > 400) { // terlalu jauh untuk diproses updMonsters (misalnya setelah crash): langsung pulang dan pulih
        if (m.fight || m.hp < m.maxhp || m.x !== m.hx) { const kenal = m.met; wilBangun(m); m.met = kenal; } if (G.bossM === m) G.bossM = null;
      }
      if (!m.dead && !m.fight) { // pemain kabur: anak buah bubar, dan setelah pulih penuh dia mulai dari fase awal lagi
        if (wilAnak(m).length) wilBubar(m);
        if (m.hp >= m.maxhp && bphase(m) > 1) { m.phase = 1; m.raged = false; } if (m.hp >= m.maxhp) m.bagi = 4;
        wilNetral(m);
      }
    }
  }
  if (G.mode !== 'play' || G.cine || !dt) return;
  const p = G.p, v = wilPx ? [(p.x - wilPx[0]) / dt, (p.y - wilPx[1]) / dt] : [0, 0]; wilPx = [p.x, p.y];
  updZona(dt);
  for (const k of WIL_ID) {
    const m = WB[k]; if (m.dead || !m.fight) continue;
    if (!m.buka && !m.act) { m.buka = true; m.act = { k: WIL_BUKA[k], t: 0, dur: BOSS_ACT[WIL_BUKA[k]].dur, fired: {} }; }
    if (Math.abs(v[0]) < 300 && Math.abs(v[1]) < 300) { const q = Math.min(1, dt * 5); m.vx = (m.vx || 0) + (v[0] - (m.vx || 0)) * q; m.vy = (m.vy || 0) + (v[1] - (m.vy || 0)) * q; }
    const a = m.act && m.act.k; if (a !== 'selam') m.selam = false; if (a !== 'cermin') m.cermin = false; if (a !== 'selam' && a !== 'kembar') m.alpha = 1;
    if (k === 'spambaron') while (m.bagi > 0 && m.hp < m.maxhp * m.bagi / 5) { // setiap 20% HP yang hilang lepas jadi slime kecil
      m.bagi--; floatText(m.x, m.y - 50, 'MEMBELAH!', C.lg);
      for (const s of [-16, 16]) { const ok = !hitM(m.x + s, m.y), o = { type: 'slime', x: ok ? m.x + s : m.x, y: m.y, hx: m.hx, hy: m.hy, lv: Math.max(1, m.lv - 2), t: 0, wx: 0, wy: 0, stun: .5, anim: Math.random(), face: 1, minion: true, kecil: true }; initMon(o); o.hp = o.maxhp = Math.round(o.maxhp * .5); W.mons.push(o); }
    }
  }
});

// ---------------- GAMBAR ----------------
EXT.on('gambar', (L, lights, b, cx, cy) => {
  if (W !== OW) return;
  for (const k of WIL_ID) { // lambang samar di lantai sarang boss yang sedang aktif
    const m = WB[k]; if (m.dead) continue; const [X, Y] = wilTengah(k); if (X < cx - 80 || X > cx + VW + 80 || Y < cy - 60 || Y > cy + VH + 60) continue;
    L.push({ y: -9e5, f: () => { const x = Math.round(X - cx), y = Math.round(Y - cy); b.strokeStyle = BOSS_SHOT[k][0]; for (const [r, a] of [[62, .3], [54, .18], [26, .25]]) { b.globalAlpha = a + Math.sin(G.t * 2) * .06; b.lineWidth = 2; b.beginPath(); b.ellipse(x, y, r, r * .6, 0, 0, 7); b.stroke(); } b.globalAlpha = 1; } });
    const A = m.act;
    if (m.selam || (A && A.k === 'selam' && A.t < 2.15 && A.t > .3)) L.push({ y: -8e5, f: () => { // riak air, lalu lingkaran merah sebelum menerkam
      const x = Math.round(m.x - cx), y = Math.round(m.y - cy);
      if (A && A.t >= 1.6) { b.globalAlpha = .25; b.fillStyle = C.r; b.beginPath(); b.ellipse(x, y, 36, 27, 0, 0, 7); b.fill(); b.globalAlpha = .8; b.strokeStyle = C.r; b.lineWidth = 2; b.beginPath(); b.ellipse(x, y, 36 * (A.t - 1.6) / .55, 27 * (A.t - 1.6) / .55, 0, 0, 7); b.stroke(); b.beginPath(); b.ellipse(x, y, 36, 27, 0, 0, 7); b.stroke(); }
      b.strokeStyle = C.c; b.lineWidth = 1; for (let i = 0; i < 3; i++) { const q = (G.t * 1.4 + i / 3) % 1; b.globalAlpha = 1 - q; b.beginPath(); b.ellipse(x, y, 5 + q * 20, 3 + q * 10, 0, 0, 7); b.stroke(); } b.globalAlpha = 1;
    } });
    if (m.cermin) { L.push({ y: m.y + .5, f: () => { const x = m.x - cx, y = m.y - 20 - cy; for (let i = 0; i < 6; i++) { const a = G.t * 2 + i * 1.047; b.globalAlpha = .75; b.fillStyle = i % 2 ? C.c : C.w; b.fillRect(Math.round(x + Math.cos(a) * 27) - 2, Math.round(y + Math.sin(a) * 19) - 5, 4, 10); b.fillStyle = C.lb; b.fillRect(Math.round(x + Math.cos(a) * 27) + 1, Math.round(y + Math.sin(a) * 19) - 5, 1, 10); } b.globalAlpha = 1; } }); lights.push([m.x, m.y - 16, 'blue']); }
    if (k === 'jenderal' && m.fight && wilAnak(m).length >= 3) L.push({ y: m.y + .5, f: () => drawDome(b, m.x - cx, m.y + 3 - cy, C.o, false) });
  }
  for (const z of ZONA) {
    const x = Math.round(z.x - cx), y = Math.round(z.y - cy), warn = z.t < z.warn, k = Math.min(1, z.t / z.warn);
    L.push({ y: -7e5, f: () => {
      if (z.jenis === 'jaring' && !warn) {
        b.globalAlpha = .75 * Math.min(1, (z.dur - z.t) / .8); b.strokeStyle = C.w; b.lineWidth = 1; b.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.moveTo(x, y); b.lineTo(x + Math.cos(a) * z.R, y + Math.sin(a) * z.R / 1.3); } b.stroke();
        for (const r of [.35, .65, .95]) { b.beginPath(); for (let i = 0; i <= 8; i++) { const a = i * Math.PI / 4; b[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * z.R * r, y + Math.sin(a) * z.R * r / 1.3); } b.stroke(); }
      } else if (warn) {
        const c = z.jenis === 'jaring' ? C.w : C.r; b.globalAlpha = .2; b.fillStyle = c; b.beginPath(); b.ellipse(x, y, z.R, z.R / 1.3, 0, 0, 7); b.fill(); b.globalAlpha = .8; b.strokeStyle = c; b.lineWidth = 1; b.beginPath(); b.ellipse(x, y, z.R * k, z.R * k / 1.3, 0, 0, 7); b.stroke(); b.beginPath(); b.ellipse(x, y, z.R, z.R / 1.3, 0, 0, 7); b.stroke();
      }
      b.globalAlpha = 1;
    } });
    const im = ZONA_GBR[z.jenis]; if (im && z.t > z.warn - .4) L.push({ y: z.y + 1, f: () => { const h = Math.max(0, (z.warn - z.t) / .4) * 110; b.drawImage(im, x - (im.width >> 1), Math.round(y - im.height + 3 - h)); } });
  }
});
const wilIkon = (g, k, x, y, s) => { if (!WB[k].dead) mapIcon(g, 'boss', x, y, s); };
EXT.on('mini', (g, ox, oy) => { if (W === OW) for (const k of WIL_ID) wilIkon(g, k, WB[k].x / TS * MK - ox, WB[k].y / TS * MK - oy, 1); });
EXT.on('map', (g, k) => {
  for (const q of WIL_ID) wilIkon(g, q, WB[q].hx / TS * k, WB[q].hy / TS * k, 2);
  if (!PETA.ulang && WIL_ID.some(q => !WB[q].dead)) queueMicrotask(() => $('legend').insertAdjacentHTML('beforeend', `<span>${legIcon('boss')}Boss wilayah</span>`));
});
