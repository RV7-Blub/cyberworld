'use strict';
// ============================================================
//  CYBERWORLD - world.js
//  Generator dunia open world: 5 region, jalan, sungai data,
//  objek (pohon, rumah, kristal), NPC, monster, dan Locked Box.
// ============================================================

// MW / MH = ukuran peta yang sedang aktif (overworld 180x220, dungeon lebih kecil). Ditukar saat masuk/keluar dungeon.
const OW_W = 180, OW_H = 220, TS = 16;
const OW_H0 = 140; // tinggi peta utara (asli). Baris 140 ke bawah = Wilayah Selatan (js/selatan.js); koordinat dan isi peta utara tidak berubah
let MW = OW_W, MH = OW_H;
const T = {
  GRASS_V: 0, PATH_V: 1, PLAZA: 2, GRASS_P: 3, TALL: 4, FLOWER: 5, DIRT: 6, STREAM: 7, BRIDGE: 8,
  CFLOOR: 9, CPATH: 10, CWALL: 11, MUD: 12, SWATER: 13, BOARD: 14, METAL: 15, MPATH: 16, CWALL2: 17, FIRE: 18, GATE: 19,
  // dungeon bawah tanah: lantai & dinding per tema, plus jurang (tambang hash)
  DFLOOR0: 20, DFLOOR1: 21, DFLOOR2: 22, DFLOOR3: 23, DWALL0: 24, DWALL1: 25, DWALL2: 26, DWALL3: 27, DPIT: 28,
};
const SOLID_T = new Set([T.STREAM, T.CWALL, T.SWATER, T.CWALL2, T.FIRE, T.GATE, T.DWALL0, T.DWALL1, T.DWALL2, T.DWALL3, T.DPIT]);
const ANIM_T = { [T.STREAM]: 6, [T.SWATER]: 3, [T.FIRE]: 8, [T.GATE]: 6 };
// dinding yang punya sisi depan (tampak 2.5D kalau tile di bawahnya bukan dinding)
const WALL_F = { [T.CWALL]: 'CWALL_F', [T.CWALL2]: 'CWALL2_F', [T.DWALL0]: 'DWALL0_F', [T.DWALL1]: 'DWALL1_F', [T.DWALL2]: 'DWALL2_F', [T.DWALL3]: 'DWALL3_F' };
const MINI_COL = ['#3e8948', '#7f8a99', '#aab5c4', '#4fa84a', '#3c8f43', '#5cbb55', '#a8714e', '#2a6fb5', '#8a5a3a',
  '#2e2440', '#43365c', '#150f1f', '#3f4a2e', '#22403a', '#8a5a3a', '#2e3244', '#464b62', '#1f2233', '#b13e53', '#ef7d57',
  '#6b5644', '#3a2d52', '#3c4d44', '#3a3f55', '#1e1710', '#110b1a', '#141d18', '#14161f', '#05030a'];

const REGIONS = [
  { name: 'Localhost Village', lv: 'Lv 1–5', dark: 0, col: '#a7f070', sub: 'Kota awal. Rumah para Script Kiddie.' },
  { name: 'Packet Plains', lv: 'Lv 5–12', dark: 0, col: '#73eff7', sub: 'Padang rumput dialiri sungai data.' },
  { name: 'Hash Caverns', lv: 'Lv 12–18', dark: .5, col: '#d4a8ff', sub: 'Gua kristal hash yang gelap.' },
  { name: 'SQL Swamp', lv: 'Lv 18–25', dark: .32, col: '#9fd8c8', sub: 'Rawa tabel database yang bocor.' },
  { name: 'Kernel Citadel', lv: 'Lv 30+', dark: .45, col: '#ef7d57', sub: 'Benteng terakhir. Hanya Root berlencana Kali yang boleh masuk.' },
  { name: 'Kerajaan Cipher', lv: 'Kota damai', dark: 0, col: '#ffd76a', sub: 'Ibu kota enkripsi. Rahasia dijaga matematika, bukan gembok.' },
  { name: 'Kampung Open Source', lv: 'Kota damai', dark: 0, col: '#f2a0b8', sub: 'Semua resep, alat, dan kode dibagikan di sini.' },
];
const VIL = { x: 90, y: 108, r: 13 };
const CIT = { x0: 62, x1: 118, y0: 4, y1: 30, gx: 90 };
// portal ke Ruang Root (arena last boss), di ujung jalan logam di dalam Citadel
const THRONE = { x: 90, y: 18 };
const SEEDS = [[1, 90, 84], [1, 55, 108], [1, 126, 110], [1, 90, 56], [1, 62, 62], [1, 120, 74], [1, 90, 132], [1, 32, 124],
  [2, 24, 36], [2, 30, 70], [2, 46, 20], [3, 156, 38], [3, 160, 78], [3, 154, 118]];
const HUBS = { plains: [90, 64], caverns: [30, 52], swamp: [156, 62] };

const TOOLS = [
  { n: 'ping', lv: 1 }, { n: 'nmap', lv: 3 }, { n: 'netcat', lv: 5 }, { n: 'hydra', lv: 8 }, { n: 'john', lv: 10 },
  { n: 'wireshark', lv: 13 }, { n: 'hashcat', lv: 16 }, { n: 'sqlmap', lv: 20 }, { n: 'aircrack-ng', lv: 25 }, { n: 'metasploit', lv: 30 },
];
const LOCK_TOOL = { password: 'hydra', hash: 'john', port: 'nmap', db: 'sqlmap' };
// semua tool yang bisa membuka tiap jenis gembok (hash juga bisa di-crack hashcat)
const LOCK_TOOLS = { password: ['hydra'], hash: ['john', 'hashcat'], port: ['nmap'], db: ['sqlmap'] };
// penjelasan skill (tools) untuk panel Profile
const SKILL_INFO = {
  ping: 'Mengecek apakah sebuah host hidup dengan paket ICMP. Dasar semua hacker.',
  nmap: 'Memindai jaringan: port mana yang terbuka dan service apa yang berjalan.',
  netcat: '"Pisau Swiss" jaringan. Membuka koneksi TCP/UDP mentah ke target.',
  hydra: 'Brute force login online: mencoba password dari wordlist satu per satu.',
  john: 'John the Ripper. Memecahkan HASH password secara offline pakai wordlist.',
  wireshark: 'Menyadap dan menganalisis paket yang lewat di jaringan.',
  hashcat: 'Pemecah HASH super cepat yang memakai tenaga GPU.',
  sqlmap: 'Mencari dan mengeksploitasi celah SQL injection secara otomatis.',
  'aircrack-ng': 'Memecahkan password jaringan WiFi (WEP/WPA).',
  metasploit: 'Framework exploit lengkap untuk memanfaatkan celah keamanan.',
};
const RANKS = [[1, 'Script Kiddie'], [5, 'Pentester'], [12, 'Red Teamer'], [18, 'Exploit Dev'], [25, 'Elite Hacker'], [30, 'ROOT']];
const LOCK_NAME = { password: 'PASSWORD', hash: 'HASH', port: 'PORT TERTUTUP', db: 'DATABASE' };
const MON = {
  slime: { name: 'Spam Slime', spd: 22, sz: 16, weak: 'ping', hpm: .9, dm: .8 },
  worm: { name: 'Worm', spd: 30, sz: 16, weak: 'Pedang Byte', hpm: 1, dm: 1 },
  trojan: { name: 'Trojan Horse', spd: 42, sz: 16, weak: 'Panah Paket', hpm: 1.2, dm: 1.2 },
  shade: { name: 'Rootkit Shade', spd: 26, sz: 16, weak: 'Bom Logika', hpm: .9, dm: 1.1 },
  bug: { name: 'Botnet Bug', spd: 36, sz: 16, weak: 'Bom Logika', hpm: .8, dm: .9 },
  frog: { name: 'Phish Frog', spd: 28, sz: 16, weak: 'Panah Paket', hpm: 1, dm: 1 },
  golem: { name: 'Ransomware Golem', spd: 16, sz: 24, weak: 'Pedang Byte', hpm: 2, dm: 1.4 },
  // jauh = menyerang dari jarak jauh, perilakunya di js/jarakjauh.js
  sniper: { name: 'Packet Sniper', spd: 34, sz: 16, weak: 'Pedang Byte', hpm: .75, dm: 1, jauh: true },
  witch: { name: 'Cipher Witch', spd: 26, sz: 16, weak: 'Panah Paket', hpm: .75, dm: 1.05, jauh: true },
  warden: { name: 'Firewall Warden', spd: 24, sz: 32, boss: true, weak: null, hpm: 18, dm: 1.5, atks: ['slam', 'ring', 'spread', 'wall', 'wall'] },
  // mini boss penjaga Kotak Epic di ruang terakhir dungeon. atks = daftar serangan khusus, minion = malware yang dipanggil
  wormking: { name: 'Worm King', spd: 34, sz: 32, mini: true, weak: 'Pedang Byte', hpm: 7, dm: 1.2, atks: ['dash', 'summon', 'spread', 'cables', 'cables'], minion: 'worm' },
  crystalroot: { name: 'Crystal Rootkit', spd: 28, sz: 32, mini: true, weak: 'Bom Logika', hpm: 7, dm: 1.2, atks: ['blink', 'ring', 'summon', 'icewave', 'icewave'], minion: 'shade' },
  phishqueen: { name: 'Phish Queen', spd: 30, sz: 32, mini: true, weak: 'Panah Paket', hpm: 7.5, dm: 1.25, atks: ['spread', 'summon', 'ring', 'dash', 'fog', 'fog'], minion: 'frog' },
  ransomlord: { name: 'Ransom Overlord', spd: 22, sz: 32, mini: true, weak: 'Pedang Byte', hpm: 8, dm: 1.35, atks: ['slam', 'ring', 'summon', 'dash', 'erupt', 'erupt'], minion: 'bug' },
  // LAST BOSS di Ruang Root. Mengaku wakil Sang Author; nama aslinya (Bob) baru terungkap setelah kalah.
  // Pola serangannya sementara memakai pola mini boss yang sudah ada.
  author: { name: 'Author?', spd: 26, sz: 56, mini: true, final: true, weak: null, hpm: 18, dm: 1.5, atks: ['ring', 'spread', 'blink', 'summon', 'slam', 'cables', 'icewave', 'fog', 'erupt'], minion: 'shade' },
};

// ---------- DUNGEON ----------
// Tema dungeon mengikuti region tempat pintu masuknya. hazard = tile berbahaya (tidak bisa dilewati) di dalam ruangan.
const DTHEME = [
  { region: 1, col: '#73eff7', sub: 'Jaringan kabel bawah tanah yang dikuasai Worm.', mons: ['worm', 'worm', 'slime'], boss: 'wormking', locks: ['password', 'port'],
    hazard: T.STREAM, deco: ['spool', 'rock', 'spool'], light: 'cyan', dark: .62, names: ['Terowongan Kabel', 'Gudang Router Tua'], lv: [[7, 12], [9, 14]] },
  { region: 2, col: '#d4a8ff', sub: 'Tambang kristal hash di perut gua. Gelap dan dalam.', mons: ['shade', 'shade', 'bug'], boss: 'crystalroot', locks: ['hash'],
    hazard: T.DPIT, deco: ['crystal', 'crystal', 'rock'], light: 'vio', dark: .7, names: ['Tambang Hash', 'Gua Salt Kristal'], lv: [[14, 19], [16, 21]] },
  { region: 3, col: '#9fd8c8', sub: 'Saluran pembuangan database yang kebanjiran.', mons: ['frog', 'frog', 'bug'], boss: 'phishqueen', locks: ['db', 'db', 'password'],
    hazard: T.SWATER, deco: ['barrel', 'deadtree', 'barrel'], light: 'green', dark: .64, names: ['Saluran Database', 'Arsip Tabel Busuk'], lv: [[20, 25], [22, 27]] },
  { region: 4, col: '#ef7d57', sub: 'Inti kernel yang dikelilingi lava firewall.', mons: ['golem', 'shade', 'bug', 'golem'], boss: 'ransomlord', locks: ['hash', 'db'],
    hazard: T.FIRE, deco: ['pillar', 'barrel', 'pillar'], light: 'red', dark: .6, names: ['Inti Kernel', 'Ruang Swap Terlarang'], lv: [[26, 30], [28, 32]] },
];
const DW = 64, DH = 48;
const DLOOT = ['Patch Kit', 'Patch Kit', 'ransum CPU', 'ransum CPU', 'wordlist.txt', 'SSH key', 'exploit.py', 'proxy chain', 'fragmen 0-day'];

// ---------- noise ----------
function hash2(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 982451653)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296;
}
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) { return vnoise(x, y, s) * .6 + vnoise(x * 2, y * 2, s + 7) * .3 + vnoise(x * 4, y * 4, s + 13) * .1; }
const idx = (x, y) => y * MW + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;

function genUtara() { // peta utara, dipanggil genWorld() di js/selatan.js dengan MH = OW_H0
  const N = MW * MH;
  const tile = new Uint8Array(N), reg = new Uint8Array(N), solid = new Uint8Array(N), pathM = new Uint8Array(N), occ = new Uint8Array(N);
  const rnd = rng(7331);

  // 1) Region + medan dasar
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = idx(x, y); let r = 1;
    if (x >= CIT.x0 && x <= CIT.x1 && y >= CIT.y0 && y <= CIT.y1) r = 4;
    else {
      const dv = Math.hypot(x - VIL.x, y - VIL.y);
      if (dv < VIL.r + (vnoise(x * .25, y * .25, 3) - .5) * 3) r = 0;
      else {
        const px = x + (fbm(x * .04, y * .04, 11) - .5) * 40, py = y + (fbm(x * .04, y * .04, 17) - .5) * 40;
        let best = 1e18;
        for (const s of SEEDS) { const d = (px - s[1]) ** 2 + (py - s[2]) ** 2; if (d < best) { best = d; r = s[0]; } }
      }
    }
    reg[i] = r;
    let t;
    if (r === 0) t = T.GRASS_V;
    else if (r === 1) { const n = fbm(x * .15, y * .15, 21); t = n > .64 ? T.TALL : (n < .3 && hash2(x, y, 5) < .6) ? T.FLOWER : T.GRASS_P; }
    else if (r === 2) t = fbm(x * .09, y * .09, 31) > .55 ? T.CWALL : T.CFLOOR;
    else if (r === 3) t = fbm(x * .11, y * .11, 41) > .56 ? T.SWATER : T.MUD;
    else t = T.METAL;
    tile[i] = t;
  }

  // 2) Tembok Kernel Citadel + gerbang firewall
  for (let y = CIT.y0; y <= CIT.y1; y++) for (let x = CIT.x0; x <= CIT.x1; x++)
    if (x === CIT.x0 || x === CIT.x1 || y === CIT.y0 || y >= CIT.y1 - 1) tile[idx(x, y)] = T.CWALL2;
  for (let x = CIT.gx - 1; x <= CIT.gx + 1; x++) for (let y = CIT.y1 - 1; y <= CIT.y1; y++) tile[idx(x, y)] = T.GATE;
  // inti kernel (lautan firewall di tengah benteng)
  for (let y = 7; y <= 17; y++) for (let x = 82; x <= 98; x++) {
    const d = Math.hypot((x - 90) / 1.4, y - 12);
    if (d < 4.2 && d > 2.2) tile[idx(x, y)] = T.FIRE;
  }

  // 3) Batas dunia (dinding firewall)
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++)
    if (x < 2 || y < 2 || x >= MW - 2 || y >= MH - 2) tile[idx(x, y)] = T.FIRE;

  // 4) Sungai data di Packet Plains
  const streamPts = [];
  const setStream = (x, y) => { if (!inb(x, y) || x < 2 || x >= MW - 2) return; const i = idx(x, y); if (reg[i] === 1) { tile[i] = T.STREAM; } };
  for (let x = 0; x < MW; x++) {
    const y = Math.round(78 + Math.sin(x * .06) * 6 + Math.sin(x * .17 + 1) * 2);
    setStream(x, y); setStream(x, y + 1);
    if (x % 34 === 12) streamPts.push([x, y, 'h']);
  }
  for (let y = 36; y < MH - 2; y++) {
    const x = Math.round(130 + Math.sin(y * .07) * 5 + Math.sin(y * .19) * 2);
    setStream(x, y); setStream(x + 1, y);
    if (y % 34 === 10) streamPts.push([x, y, 'v']);
  }
  for (const [sx, sy, o] of streamPts) {
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 2; b++) {
      const x = o === 'h' ? sx + a : sx + b, y = o === 'h' ? sy + b : sy + a;
      if (inb(x, y) && tile[idx(x, y)] === T.STREAM) tile[idx(x, y)] = T.BRIDGE;
    }
  }

  // 5) Desa: alun-alun, jalan melingkar, jalan silang
  for (let y = VIL.y - VIL.r - 3; y <= VIL.y + VIL.r + 3; y++) for (let x = VIL.x - VIL.r - 3; x <= VIL.x + VIL.r + 3; x++) {
    if (!inb(x, y)) continue; const i = idx(x, y); if (reg[i] !== 0) continue;
    const d = Math.hypot(x - VIL.x, y - VIL.y);
    if (d < 3.6) { tile[i] = T.PLAZA; pathM[i] = 1; }
    else if (Math.abs(d - 7.5) < .75 || Math.abs(x - VIL.x) <= 1 || Math.abs(y - VIL.y) <= 1) { tile[i] = T.PATH_V; pathM[i] = 1; }
  }

  // 6) Jalan antar region
  const markPath = (x, y) => { if (!inb(x, y)) return; const t = tile[idx(x, y)]; if (t === T.FIRE || t === T.CWALL2 || t === T.GATE) return; pathM[idx(x, y)] = 1; };
  function carve(ax, ay, bx, by, amp, seed) {
    const dist = Math.hypot(bx - ax, by - ay), steps = Math.ceil(dist * 2);
    const nx = -(by - ay) / dist, ny = (bx - ax) / dist;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps, off = Math.sin(t * Math.PI * 3 + seed) * amp * Math.sin(t * Math.PI);
      const x = Math.round(ax + (bx - ax) * t + nx * off), y = Math.round(ay + (by - ay) * t + ny * off);
      markPath(x, y); markPath(x + 1, y); markPath(x - 1, y); markPath(x, y + 1); markPath(x, y - 1);
    }
  }
  const VR = VIL.r - 1;
  carve(VIL.x, VIL.y - VR, CIT.gx, CIT.y1 + 1, 5, 0);
  carve(VIL.x - VR, VIL.y, HUBS.caverns[0], HUBS.caverns[1], 6, 1);
  carve(VIL.x + VR, VIL.y, HUBS.swamp[0], HUBS.swamp[1], 6, 2);
  carve(VIL.x, VIL.y + VR, VIL.x, MH - 4, 3, 3);
  carve(HUBS.caverns[0], HUBS.caverns[1], 40, 20, 5, 4);
  carve(HUBS.swamp[0], HUBS.swamp[1], 152, 118, 5, 5);
  carve(HUBS.plains[0], HUBS.plains[1], HUBS.swamp[0], HUBS.swamp[1], 6, 6);
  carve(HUBS.caverns[0], HUBS.caverns[1], 32, 120, 6, 7);
  carve(CIT.gx, CIT.y1 - 2, CIT.gx, 18, 0, 0);

  // ruang terbuka di tiap hub
  for (const [hx, hy] of [HUBS.plains, HUBS.caverns, HUBS.swamp, [40, 20], [152, 118], [32, 120]]) {
    for (let y = hy - 4; y <= hy + 4; y++) for (let x = hx - 4; x <= hx + 4; x++) {
      if (!inb(x, y) || Math.hypot(x - hx, y - hy) > 3.6) continue;
      const i = idx(x, y), t = tile[i];
      if (t === T.CWALL) tile[i] = T.CFLOOR; else if (t === T.SWATER) tile[i] = T.MUD; else if (t === T.STREAM) tile[i] = T.BRIDGE;
    }
  }
  // ubah mask jalan menjadi tile jalan sesuai region
  for (let i = 0; i < N; i++) {
    if (!pathM[i] || tile[i] === T.PLAZA) continue;
    const t = tile[i], r = reg[i];
    if (t === T.STREAM || t === T.BRIDGE) tile[i] = T.BRIDGE;
    else tile[i] = [T.PATH_V, T.DIRT, T.CPATH, T.BOARD, T.MPATH][r];
  }
  for (let i = 0; i < N; i++) solid[i] = SOLID_T.has(tile[i]) ? 1 : 0;

  // 7) Objek
  const objects = [], npcs = [], boxes = [], signs = [], kiosks = [], doors = [];
  const free = (x, y, fw, fh, noPath) => {
    for (let dy = 0; dy < fh; dy++) for (let dx = 0; dx < fw; dx++) {
      const xx = x + dx, yy = y + dy; if (!inb(xx, yy)) return false;
      const i = idx(xx, yy); if (solid[i] || occ[i] || (noPath && pathM[i])) return false;
    }
    return true;
  };
  const nearPath = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inb(x + dx, y + dy) && pathM[idx(x + dx, y + dy)]) return true; return false; };
  const occupy = (x, y, fw, fh) => { for (let dy = 0; dy < fh; dy++) for (let dx = 0; dx < fw; dx++) { const i = idx(x + dx, y + dy); occ[i] = 1; solid[i] = 1; } };
  const place = (type, x, y, fw, fh, v = 0) => { const o = { type, x, y, fw, fh, v }; objects.push(o); occupy(x, y, fw, fh); return o; };
  const clearTo = (x, y) => { const i = idx(x, y), r = reg[i]; tile[i] = [T.GRASS_V, T.GRASS_P, T.CFLOOR, T.MUD, T.METAL][r]; solid[i] = 0; };

  // rumah warga
  [[-10, -6], [7, -6], [-11, 3], [8, 3], [-6, -11], [4, -11]].forEach(([dx, dy], k) => {
    const x = VIL.x + dx, y = VIL.y + dy;
    const o = place('house', x, y, 3, 2, k % 5);
    const fx = x + 1, fy = y + 2; tile[idx(fx, fy)] = T.PATH_V; pathM[idx(fx, fy)] = 1;
    doors.push({ x: fx, y: fy - 1, house: o, k });
  });
  place('fountain', VIL.x - 1, VIL.y - 1, 2, 2);

  // checkpoint terminal
  const kioskAt = (x, y, label) => { clearTo(x, y); place('kiosk', x, y, 1, 1); kiosks.push({ x, y, label }); };
  kioskAt(VIL.x - 3, VIL.y - 3, 'Localhost Village');
  kioskAt(HUBS.plains[0] + 3, HUBS.plains[1] - 1, 'Packet Plains');
  kioskAt(HUBS.caverns[0] + 3, HUBS.caverns[1] - 1, 'Hash Caverns');
  kioskAt(HUBS.swamp[0] + 3, HUBS.swamp[1] - 1, 'SQL Swamp');

  // NPC
  const npcAt = (id, name, x, y) => { clearTo(x, y); occupy(x, y, 1, 1); npcs.push({ id, name, x, y, face: 'down' }); };
  npcAt('sensei', 'Sudo Sensei', VIL.x + 3, VIL.y - 2);
  npcAt('proxy', 'Proxy si Pedagang', VIL.x - 4, VIL.y + 3);
  npcAt('ani', 'Admin Ani', VIL.x + 3, VIL.y - 9);
  npcAt('bit', 'Bit', VIL.x - 3, VIL.y + 10);
  npcAt('byte', 'Byte', VIL.x + 3, VIL.y + 10);
  npcAt('john', 'John the Ripper', VIL.x - 3, VIL.y + 1);

  // box latihan dekat Sudo Sensei
  let boxId = 0;
  const boxAt = (x, y, lock, lv, extra) => { occupy(x, y, 1, 1); const b = Object.assign({ id: boxId++, x, y, lock, lv, opened: false, code: (0x1000 + ((hash2(x, y, 9) * 0xEFFF) | 0)).toString(16) }, extra || {}); boxes.push(b); return b; };
  clearTo(VIL.x + 4, VIL.y + 2);
  boxAt(VIL.x + 4, VIL.y + 2, 'password', 1, { tut: true, code: 'latihan' });

  // papan petunjuk di batas region
  const SIGN_TXT = {
    1: 'PACKET PLAINS  (Lv 5–12)\nAliran data deras, seberangi lewat jembatan.\nHati-hati: tidak semua box itu box.',
    2: 'HASH CAVERNS  (Lv 12–18)\nGua kristal hash. Rootkit Shade bersembunyi di kegelapan.\nKunci di sini berupa hash: pakai john.',
    3: 'SQL SWAMP  (Lv 18–25)\nRawa tabel database. Jangan percaya katak yang membawa umpan.\nBox di sini butuh sqlmap.',
  };
  for (const r of [1, 2, 3]) {
    let best = null, bd = 1e9;
    for (let i = 0; i < N; i++) if (pathM[i] && reg[i] === r) {
      const x = i % MW, y = (i / MW) | 0, d = Math.hypot(x - VIL.x, y - VIL.y);
      if (r === 1 && Math.abs(x - VIL.x) > 3) continue; // papan plains di jalan utara
      if (d < bd) { bd = d; best = [x, y]; }
    }
    if (!best) continue;
    const offs = [[2, 0], [-2, 0], [3, 0], [-3, 0], [2, 1], [-2, 1], [0, 2], [0, -2], [3, 1], [-3, -1]];
    for (const [ox, oy] of offs) {
      const x = best[0] + ox, y = best[1] + oy;
      if (inb(x, y) && free(x, y, 1, 1, true)) { place('sign', x, y, 1, 1); signs.push({ x, y, text: SIGN_TXT[r] }); break; }
    }
  }
  { const x = CIT.gx + 3, y = CIT.y1 + 1; clearTo(x, y); place('sign', x, y, 1, 1); signs.push({ x, y, text: 'KERNEL CITADEL  (Lv 30+)\nGerbang Firewall: akses hanya untuk Root.\nSyarat masuk: Lv 30 dan Lencana Kali.' }); }

  // vegetasi & dekorasi
  for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
    const i = idx(x, y); if (occ[i] || solid[i] || pathM[i]) continue;
    const r = reg[i], h = hash2(x, y, 99), np = nearPath(x, y);
    if (r === 0) { const d = Math.hypot(x - VIL.x, y - VIL.y); if (d > VIL.r - 2.5 && h < .45 && !np) place('tree', x, y, 1, 1, (h * 10 | 0) % 2); }
    else if (r === 1) {
      const f = fbm(x * .08, y * .08, 55);
      if (!np && ((f > .6 && h < .4) || h < .012)) place('tree', x, y, 1, 1, (h * 100 | 0) % 2);
      else if (!np && h > .993) place('rock', x, y, 1, 1);
    }
    else if (r === 2) { if (tile[i] === T.CFLOOR && !np && h < .035) place('crystal', x, y, 1, 1, (h * 1000 | 0) % 3 === 0 ? 1 : 0); else if (!np && h > .992) place('rock', x, y, 1, 1); }
    else if (r === 3) { if (tile[i] === T.MUD && !np && h < .03) place('deadtree', x, y, 1, 1); }
    else if (r === 4) { if (x % 8 === 2 && y % 6 === 3 && !np) place('pillar', x, y, 1, 1); }
  }

  // 8) Jangkauan (flood fill dari desa)
  const reach = new Uint8Array(N);
  const flood = () => {
    const start = idx(VIL.x, VIL.y + 3), q = [start]; reach.fill(0); reach[start] = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy; if (!inb(xx, yy)) continue;
        const j = idx(xx, yy); if (!reach[j] && !solid[j]) { reach[j] = 1; q.push(j); }
      }
    }
  };
  flood();

  // 8b) Pintu masuk dungeon: 2 per region tempur, jauh dari jalan dan dari satu sama lain
  const dungeons = [], drnd = rng(9191); // rng terpisah: posisi box & monster overworld tetap sama seperti sebelum ada dungeon
  DTHEME.forEach((th, ti) => {
    const list = [];
    for (let y = 8; y < MH - 8; y++) for (let x = 8; x < MW - 8; x++) {
      const i = idx(x, y); if (reg[i] !== th.region || (!reach[i] && th.region !== 4) || pathM[i]) continue;
      if (Math.hypot(x - VIL.x, y - VIL.y) < 26) continue;
      if (th.region === 4 && (y > CIT.y1 - 6 || Math.hypot((x - 90) / 1.4, y - 12) < 6)) continue; // jauh dari gerbang & inti firewall
      let ok = true;
      for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 2 && ok; dx++) { const j = idx(x + dx, y + dy); if (solid[j] || occ[j] || pathM[j]) ok = false; }
      if (ok && dungeons.every(d => Math.hypot(d.x - x, d.y - y) > 12)) list.push([x, y]);
    }
    if (!list.length) return;
    const a = list[(drnd() * list.length) | 0];
    // pintu kedua: acak, tapi minimal 30 tile dari pintu pertama (kalau tidak ada, ambil yang terjauh)
    let b = null, bd = 0;
    for (let k = 0; k < 400; k++) { const c = list[(drnd() * list.length) | 0], d = Math.hypot(c[0] - a[0], c[1] - a[1]); if (d >= 30) { b = c; break; } if (d > bd) { bd = d; b = c; } }
    [a, b].forEach((p, k) => {
      if (!p) return;
      const id = ti * 2 + k;
      place('dhole', p[0], p[1], 1, 1, ti);
      dungeons.push({ id, theme: ti, x: p[0], y: p[1], name: th.names[k], lv: th.lv[k], seed: 4242 + id * 977 });
    });
  });

  // 9) Monster & box
  const cand = { near: [], 1: [], 2: [], 3: [], 4: [] };
  for (let i = 0; i < N; i++) {
    if (solid[i] || occ[i]) continue;
    const r = reg[i];
    if (r === 4) { cand[4].push(i); continue; }
    if (!reach[i] || r === 0) continue;
    const x = i % MW, y = (i / MW) | 0, d = Math.hypot(x - VIL.x, y - VIL.y);
    if (d < 20) continue;
    if (r === 1 && d < 36) cand.near.push(i); else cand[r].push(i);
  }
  const take = list => { if (!list.length) return null; const k = (rnd() * list.length) | 0; const v = list[k]; list[k] = list[list.length - 1]; list.pop(); return v; };
  const mons = [];
  const lvIn = (a, b) => a + ((rnd() * (b - a + 1)) | 0);
  const spawn = (list, n, types, a, b) => {
    for (let k = 0; k < n; k++) {
      const i = take(list); if (i == null) return;
      const x = (i % MW) * TS + 8, y = ((i / MW) | 0) * TS + 12;
      mons.push({ type: types[(rnd() * types.length) | 0], x, y, hx: x, hy: y, lv: lvIn(a, b), t: rnd() * 2, wx: 0, wy: 0, stun: 0, anim: rnd() * 4, face: 1 });
    }
  };
  spawn(cand.near, 18, ['slime'], 1, 4);
  spawn(cand[1], 26, ['slime', 'worm', 'worm'], 5, 12);
  spawn(cand[2], 24, ['shade', 'shade', 'bug'], 12, 18);
  spawn(cand[3], 24, ['bug', 'frog', 'frog'], 18, 25);
  spawn(cand[4], 12, ['golem', 'shade', 'golem'], 25, 30);
  mons.push({ type: 'warden', x: CIT.gx * TS + 8, y: (CIT.y1 - 3) * TS + 12, hx: 0, hy: 0, lv: 30, t: 0, wx: 0, wy: 0, stun: 0, anim: 0, face: 1 });

  const boxSpawn = (list, n, locks, a, b) => {
    for (let k = 0; k < n; k++) {
      let i = take(list); if (i == null) return;
      const x = i % MW, y = (i / MW) | 0;
      if (pathM[i] || occ[i]) { k--; continue; }
      boxAt(x, y, locks[(rnd() * locks.length) | 0], lvIn(a, b));
    }
  };
  boxSpawn(cand.near, 5, ['port', 'password'], 2, 5);
  boxSpawn(cand[1], 10, ['password', 'password', 'port'], 5, 12);
  boxSpawn(cand[2], 8, ['hash'], 12, 18);
  boxSpawn(cand[3], 8, ['db', 'db', 'password'], 18, 25);
  boxSpawn(cand[4], 3, ['hash', 'db'], 25, 30);
  // Trojan: menyamar jadi box
  for (let k = 0; k < 6; k++) {
    const i = take(k < 2 ? cand.near : cand[1]); if (i == null) break;
    const x = i % MW, y = (i / MW) | 0; occupy(x, y, 1, 1);
    mons.push({ type: 'trojan', disguised: true, tx: x, ty: y, x: x * TS + 8, y: y * TS + 12, hx: x * TS + 8, hy: y * TS + 12, lv: lvIn(4, 10), t: 0, wx: 0, wy: 0, stun: 0, anim: rnd() * 4, face: 1, fakeLock: rnd() < .5 ? 'password' : 'port' });
  }

  // 10) Hutan bisa ditembus: hanya batang yang memblokir, jadi pohon yang batangnya saling menempel dijarangkan.
  //     Dilakukan paling akhir supaya posisi monster, box, dan pintu dungeon tidak ikut bergeser.
  for (const D of dungeons) for (const dx of [-1, 1]) { // pilar gerbang dungeon, kecuali kalau ada monster / box di petak itu
    const i = idx(D.x + dx, D.y); if (!occ[i] && !solid[i] && !mons.some(m => (m.x / TS | 0) === D.x + dx && Math.abs((m.y / TS | 0) - D.y) < 2)) { occ[i] = 1; solid[i] = 1; }
  }
  const crit = [...boxes, ...npcs, ...signs, ...kiosks, ...dungeons.flatMap(D => [-1, 0, 1].map(dx => ({ x: D.x + dx, y: D.y }))), ...doors, ...mons.filter(m => m.disguised).map(m => ({ x: m.tx, y: m.ty }))];
  const covers = new Uint8Array(N), nearCrit = new Uint8Array(N); // petak batang yang tajuknya menutupi benda penting
  for (const q of crit) {
    for (let dy = 0; dy <= 3; dy++) for (let dx = -1; dx <= 1; dx++) if (inb(q.x + dx, q.y + dy)) covers[idx(q.x + dx, q.y + dy)] = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (inb(q.x + dx, q.y + dy)) nearCrit[idx(q.x + dx, q.y + dy)] = 1;
  }
  const isTree = o => o.type === 'tree' || o.type === 'deadtree', trunk = new Uint8Array(N), keep = new Set();
  for (const o of objects.filter(isTree).sort((a, b) => hash2(a.x, a.y, 71) - hash2(b.x, b.y, 71))) {
    const i = idx(o.x, o.y); let ok = !covers[i];
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (trunk[idx(o.x + dx, o.y + dy)]) { ok = false; break; }
    if (ok) { trunk[i] = 1; keep.add(o); o.v = o.type === 'tree' ? (hash2(o.x, o.y, 72) * 4) | 0 : (hash2(o.x, o.y, 72) * 3) | 0; }
    else { occ[i] = 0; solid[i] = 0; }
  }
  for (let k = objects.length - 1; k >= 0; k--) { const o = objects[k]; if (isTree(o) && !keep.has(o)) objects.splice(k, 1); else if (o.type === 'rock') o.v = (hash2(o.x, o.y, 72) * 3) | 0; }
  flood();

  // 11) Dekorasi yang bisa dilewati (tidak menyentuh solid / occ)
  const decos = [];
  const DV = { bush: 4, bushf: 3, bushb: 2, tall: 3, reed: 2, sreed: 2, flower: 4, mush: 2, gmush: 2, smush: 1, stump: 1, log: 1, pot: 3, fence: 1, lamp: 1, shard: 2, stalag: 2, cable: 1, panel: 2, rubble: 2, pebble: 4, root: 1, vent: 1, wire: 2, lily: 3 };
  const deco = (k, x, y, s = 0, v) => { // posisi = dasar benda (pixel), digeser acak di dalam petaknya
    const jx = Math.round((hash2(x, y, 81 + s) - .5) * 9), jy = Math.round(hash2(x, y, 82 + s) * 7);
    decos.push({ k, v: v == null ? (hash2(x, y, 83 + s) * DV[k]) | 0 : v, x: x * TS + 8 + jx, y: (y + 1) * TS - 1 - jy, tx: x, ty: y, sw: 0 });
  };
  const touch = (x, y, t) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (tile[idx(x + dx, y + dy)] === t) return true; return false; };
  const exact = (k, x, y, v, ox = 0) => { decos.push({ k, v, x: x * TS + 8 + ox, y: (y + 1) * TS - 2, tx: x, ty: y, sw: 0 }); };
  // taman rumah: pot di kiri kanan pintu, pagar di samping halaman
  for (const o of objects) if (o.type === 'house') {
    exact('pot', o.x, o.y + 2, o.v % 3, -4); exact('pot', o.x + 2, o.y + 2, (o.v + 1) % 3, 4);
    for (const x of [o.x - 2, o.x - 1, o.x + 3, o.x + 4]) { const i = idx(x, o.y + 1); if (!pathM[i] && !occ[i] && !nearCrit[i]) exact('fence', x, o.y + 1, 0); }
  }
  // lampu di tepi jalan desa, berjauhan satu sama lain
  const lamps = [];
  for (let y = VIL.y - VIL.r; y <= VIL.y + VIL.r; y++) for (let x = VIL.x - VIL.r; x <= VIL.x + VIL.r; x++) {
    const i = idx(x, y); if (reg[i] !== 0 || pathM[i] || occ[i] || nearCrit[i] || !(touch(x, y, T.PATH_V) || touch(x, y, T.PLAZA))) continue;
    if (doors.some(d => Math.abs(d.x - x) < 2 && y > d.y && y - d.y < 5) || lamps.some(l => Math.hypot(l[0] - x, l[1] - y) < 5) || hash2(x, y, 91) < .3) continue;
    lamps.push([x, y]); exact('lamp', x, y, 0);
  }
  const used = new Set(decos.map(d => idx(d.tx, d.ty)));
  for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) {
    const i = idx(x, y), t = tile[i], r = reg[i], h = hash2(x, y, 61), n = fbm(x * .17, y * .17, 62), pick = hash2(x, y, 63);
    if (t === T.SWATER) { if (r === 3 && n > .5 && h < .3) deco('lily', x, y); continue; }
    if (occ[i] || solid[i] || used.has(i)) continue;
    if (pathM[i]) { if (t !== T.PLAZA && t !== T.BOARD && t !== T.BRIDGE && t !== T.MPATH && h < .05) deco('pebble', x, y, 0, r === 2 ? 1 : 0); continue; }
    const tall = !nearCrit[i], np = nearPath(x, y);
    if (r === 0) {
      if (!tall) continue;
      if (h < .07 + (n > .55 ? .12 : 0)) deco(pick < .55 ? 'bush' : 'bushf', x, y);
      else if (h < .34) deco(pick < .6 ? 'tall' : 'flower', x, y);
    } else if (r === 1) {
      if (tall && !np && touch(x, y, T.STREAM) && h < .36) { deco('reed', x, y); continue; }
      if (t === T.TALL) { if (tall && h < .72) { deco('tall', x, y); if (h < .3) deco('tall', x, y, 7); } continue; }
      if (t === T.FLOWER) { if (tall && h < .8) deco('flower', x, y); if (h < .3) deco('flower', x, y, 7); continue; }
      if (!tall) continue;
      if (n > .56 && h < .24) deco(pick < .6 ? 'bush' : pick < .8 ? 'bushb' : 'bushf', x, y);
      else if (h < .025) deco('bush', x, y);
      else if (h < .1) deco('tall', x, y);
      else if (h > .985) deco(pick < .4 ? 'log' : pick < .7 ? 'stump' : 'mush', x, y);
      else if (h > .96) deco(pick < .4 ? 'mush' : 'flower', x, y);
      else if (h > .945) deco('pebble', x, y, 0, 0);
    } else if (r === 2) {
      const wall = touch(x, y, T.CWALL);
      if (tall && !np && h < (wall ? .17 : .045)) deco(pick < .5 ? 'stalag' : 'shard', x, y);
      else if (tall && h < (wall ? .27 : .085)) deco('gmush', x, y);
      else if (h > .87) deco('pebble', x, y, 0, 1);
    } else if (r === 3) {
      if (tall && !np && touch(x, y, T.SWATER) && h < .4) deco('sreed', x, y);
      else if (tall && n > .55 && h < .16) deco('sreed', x, y);
      else if (tall && h < .05) deco('smush', x, y);
      else if (tall && !np && h < .062) deco('cable', x, y);
      else if (h > .93) deco('root', x, y); else if (h > .88) deco('pebble', x, y, 0, 2);
    } else if (y > CIT.y0 + 1 && y < CIT.y1 - 2) {
      if (tall && !np && h < .035) deco(pick < .5 ? 'panel' : 'rubble', x, y);
      else if (x % 3 === 0 && y % 2 === 0 && h > .86) deco('vent', x, y); else if (h > .92) deco('wire', x, y); else if (h > .9) deco('pebble', x, y, 0, 3);
    }
  }
  const decoAt = decoIndex(decos);

  // pusat region (untuk label peta)
  const cen = REGIONS.map(() => [0, 0, 0]);
  for (let i = 0; i < N; i++) { const c = cen[reg[i]]; c[0] += i % MW; c[1] += (i / MW) | 0; c[2]++; }
  const centers = cen.map(c => [c[0] / c[2], c[1] / c[2]]);
  centers[0] = [VIL.x, VIL.y]; centers[4] = [CIT.gx, 16];

  return { w: MW, h: MH, tile, reg, solid, pathM, occ, reach, objects, npcs, boxes, signs, kiosks, doors, mons, centers, dungeons, decos, decoAt };
}

// ============================================================
//  TANAH OVERWORLD
//  Bahan alami (rumput, tanah, batu, air, lumpur, dinding gua) digambar per pixel: batas antar petak dilengkungkan
//  dan diganggu noise supaya tidak kotak-kotak, lalu tepinya diberi bibir tanah, buih, dan bayangan.
//  Bahan buatan (papan, logam, tembok Citadel) tetap mengikuti petak.
// ============================================================
const DECO_FLAT = new Set(['pebble', 'root', 'vent', 'wire', 'lily', 'puddle', 'grate', 'crack', 'bone']);
const DECO_CUT = { bush: 'daun', bushf: 'daun', bushb: 'daun', tall: 'daun', reed: 'daun', sreed: 'daun', flower: 'daun', pot: 'pot', crate: 'kayu' }; // bisa ditebas pedang (bayangannya digambar saat render)
const MAT = { [T.GRASS_V]: 1, [T.GRASS_P]: 2, [T.TALL]: 2, [T.FLOWER]: 2, [T.DIRT]: 3, [T.PATH_V]: 4, [T.PLAZA]: 4, [T.CFLOOR]: 5, [T.CPATH]: 6, [T.CWALL]: 7, [T.MUD]: 8, [T.STREAM]: 9, [T.SWATER]: 10 };
const abgr = h => { const [r, g, b] = hexRGB(h); return (255 << 24 | b << 16 | g << 8 | r) >>> 0; };
const mulC = (c, f) => (255 << 24 | Math.min(255, (c >> 16 & 255) * f) << 16 | Math.min(255, (c >> 8 & 255) * f) << 8 | Math.min(255, (c & 255) * f)) >>> 0;
// tekstur 128x128 yang menyambung di semua sisi
function wrapTex(seed, base, fn) {
  const c = mkCanvas(128, 128), g = c.getContext('2d'), r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, 128, 128);
  fn((x, y, w, h, col) => { g.fillStyle = col; x = ((x | 0) + 128) % 128; y = ((y | 0) + 128) % 128; for (const ox of [0, -128]) for (const oy of [0, -128]) if (x + ox + w > 0 && y + oy + h > 0) g.fillRect(x + ox, y + oy, w, h); }, r);
  return new Uint32Array(g.getImageData(0, 0, 128, 128).data.buffer);
}
// batu tak beraturan (Voronoi): cs = [celah, gelap, tengah..., terang]
function stoneTex(seed, cell, cs) {
  const n = 128 / cell, r = rng(seed), pt = Array.from({ length: n * n }, () => [.2 + r() * .6, .2 + r() * .6, 2 + (r() * (cs.length - 3) | 0)]), out = new Uint32Array(128 * 128), pal = cs.map(abgr);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const gx = x / cell | 0, gy = y / cell | 0; let a = 99, b = 99, q = null, vx = 0, vy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const p = pt[((gy + j + n) % n) * n + (gx + i + n) % n], dx = x + .5 - (gx + i + p[0]) * cell, dy = y + .5 - (gy + j + p[1]) * cell, d = Math.hypot(dx, dy * 1.2);
      if (d < a) { b = a; a = d; q = p; vx = dx; vy = dy; } else if (d < b) b = d;
    }
    const e = b - a; out[y * 128 + x] = e < 1.3 ? pal[0] : e < 2.8 ? (vx + vy > 0 ? pal[1] : pal[pal.length - 1]) : pal[q[2]];
  }
  return out;
}
function groundTex() {
  const blob = (R, x, y, w, h, col) => { R(x + 2, y, w - 4, h, col); R(x, y + 1, w, h - 2, col); };
  const grass = (R, r, [d, l, h]) => {
    for (let i = 0; i < 26; i++) blob(R, r() * 128, r() * 128, 8 + r() * 12 | 0, 4 + r() * 5 | 0, i % 2 ? d : l);
    for (let i = 0; i < 95; i++) { const x = r() * 128 | 0, y = r() * 128 | 0; R(x, y + 1, 1, 2, h); R(x + 2, y, 1, 3, h); R(x + 4, y + 1, 1, 2, h); R(x + 1, y + 3, 3, 1, d); }
    for (let i = 0; i < 70; i++) R(r() * 128, r() * 128, 1, 2, i % 3 ? d : h);
  };
  const peb = (R, r, n, d, m, l) => { for (let i = 0; i < n; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, w = 2 + (r() * 3 | 0); R(x, y, w, 2, m); R(x, y, w - 1, 1, l); R(x, y + 2, w, 1, d); } };
  const F = {
    1: wrapTex(11, '#3f8a4c', (R, r) => grass(R, r, ['#397f48', '#459250', '#5aa85a'])),
    2: wrapTex(12, '#519e4b', (R, r) => grass(R, r, ['#499346', '#59a850', '#74bd5e'])),
    3: wrapTex(13, '#a27450', (R, r) => { for (let i = 0; i < 34; i++) blob(R, r() * 128, r() * 128, 8 + r() * 14 | 0, 3 + r() * 5 | 0, i % 2 ? '#986a48' : '#ad7f58'); peb(R, r, 34, '#7d5438', '#b89070', '#d2ae88'); for (let i = 0; i < 40; i++) R(r() * 128, r() * 128, 2, 1, '#8a5f40'); }),
    4: stoneTex(14, 8, ['#565f70', '#6d7788', '#7c8797', '#848f9f', '#8c97a6', '#a3aebb']),
    5: wrapTex(15, '#2f2542', (R, r) => { for (let i = 0; i < 30; i++) blob(R, r() * 128, r() * 128, 8 + r() * 14 | 0, 4 + r() * 6 | 0, i % 2 ? '#2a213c' : '#352a4a'); peb(R, r, 26, '#211a30', '#443760', '#574877');
      for (let i = 0; i < 12; i++) { let x = r() * 128 | 0, y = r() * 128 | 0; for (let k = 0; k < 9; k++) { R(x, y, 1, 1, '#1f182e'); x++; y += (r() * 3 | 0) - 1; } } for (let i = 0; i < 7; i++) R(r() * 128, r() * 128, 1, 1, C.vio); }),
    6: stoneTex(16, 16, ['#2c2240', '#3d3156', '#473a62', '#4c3f69', '#514470', '#655684']),
    7: wrapTex(17, '#1a1327', (R, r) => { for (let i = 0; i < 34; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, w = 6 + r() * 9 | 0; blob(R, x, y, w, 5, '#211932'); R(x + 2, y, w - 4, 1, '#2d2342'); } }),
    8: wrapTex(18, '#424c30', (R, r) => { for (let i = 0; i < 34; i++) blob(R, r() * 128, r() * 128, 8 + r() * 14 | 0, 3 + r() * 6 | 0, i % 2 ? '#3a432b' : '#4b5637');
      for (let i = 0; i < 9; i++) { const x = r() * 128 | 0, y = r() * 128 | 0; blob(R, x, y, 11, 5, '#2c3a2e'); blob(R, x + 1, y + 1, 9, 3, '#35524a'); R(x + 3, y + 1, 3, 1, '#5f8a78'); } for (let i = 0; i < 60; i++) { const x = r() * 128, y = r() * 128; R(x, y, 1, 2, '#64753f'); R(x + 2, y + 1, 1, 1, '#64753f'); } }),
    11: wrapTex(19, '#7c6a9c', (R, r) => { for (let y = 0; y < 128; y += 5) { R(0, y, 128, 1, '#4a3a68'); for (let x = 0; x < 128; x += 11) R(x + (y / 5 % 2) * 5 + r() * 3, y, 1, 5, '#4a3a68'); for (let i = 0; i < 9; i++) R(r() * 128, y + 1, 4, 1, '#8f7cb0'); } for (let i = 0; i < 12; i++) { const x = r() * 128, y = r() * 128; R(x, y, 2, 3, C.vio); R(x, y, 1, 1, C.lvio); } }),
  };
  return F;
}
// air 64x64, 8 frame: pola mengalir menyambung antar petak
let WATER = null;
function buildWater() {
  const mk = (base, bands, marks, flow) => Array.from({ length: 8 }, (_, f) => {
    const c = mkCanvas(64, 64), g = c.getContext('2d'), r = rng(77), R = (x, y, w, h, col) => { g.fillStyle = col; x = ((Math.round(x) % 64) + 64) % 64; y = ((Math.round(y) % 64) + 64) % 64; g.fillRect(x, y, w, h); if (x + w > 64) g.fillRect(x - 64, y, w, h); };
    R(0, 0, 64, 64, base);
    for (let i = 0; i < 9; i++) { const x = r() * 64, y = r() * 64, w = 14 + r() * 14 | 0; R(x + 2, y, w - 4, 5, bands); R(x, y + 1, w, 3, bands); }
    for (let i = 0; i < 22; i++) {
      const x = r() * 64, y = r() * 64, w = 3 + r() * 5 | 0, col = marks[r() * marks.length | 0], ph = r() * 6.28;
      if (flow) R(x + Math.sin(f / 8 * 6.28 + ph), y + f * 8, w, 1, col); else { const s = Math.sin(f / 8 * 6.28 + ph); if (s > -.4) R(x + s * 2, y, w + (s > .4 ? 1 : 0), 1, col); }
    }
    if (flow) for (let i = 0; i < 9; i++) R(r() * 64, r() * 64 + f * 16, 1, 2, base === '#a83420' ? '#fff0b0' : C.c); // bit data yang hanyut
    return c;
  });
  WATER = { [T.STREAM]: mk('#1d4f8c', '#19457d', ['#2f74b8', '#3f8fd0', '#6cc4ee'], true), [T.SWATER]: mk('#24463f', '#1f3d38', ['#315c50', '#3f7262', '#58907a'], false),
    lava: mk('#a83420', '#8a2418', ['#d8582c', C.o, '#ffb050', C.y], true) };
}
// bahan buatan: tekstur 64x64 yang dipotong per petak
let RIGID = null;
function buildRigid() {
  const mk = (s, fn) => { const c = mkCanvas(64, 64), g = c.getContext('2d'), r = rng(s); fn((x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x | 0, y | 0, w, h); }, r); return c; };
  const planks = (cols, d, l) => (R, r) => { for (let i = 0; i < 8; i++) { const y = i * 8; R(0, y, 64, 8, cols[i % cols.length]); R(0, y, 64, 1, l); R(0, y + 7, 64, 1, d);
    for (let k = 0; k < 5; k++) R(r() * 56, y + 2 + r() * 4, 4 + r() * 5, 1, mix(cols[i % cols.length], d, .4)); const x = 8 + ((i * 23) % 48); R(x, y, 1, 8, d); R(x - 3, y + 3, 1, 1, d); R(x + 3, y + 3, 1, 1, d); } };
  const panel = (R, x, y, w, h, m, l, d) => { R(x, y, w, h, d); R(x, y, w - 1, h - 1, l); R(x + 1, y + 1, w - 2, h - 2, m); for (const [a, b] of [[3, 3], [w - 4, 3], [3, h - 4], [w - 4, h - 4]]) { R(x + a, y + b, 1, 1, '#76809a'); R(x + a, y + b + 1, 1, 1, '#1b1e2a'); } };
  RIGID = {
    [T.BOARD]: mk(5, planks(['#83583a', '#7a5035', '#8c6040'], '#432a1c', '#a0714c')), [T.BRIDGE]: mk(6, planks(['#9a6a45', '#8f603d', '#a4744c'], '#50321f', '#bb8a5e')),
    [T.METAL]: mk(7, (R, r) => { panel(R, 0, 0, 32, 32, '#2d3143', '#3d4258', '#20232f'); panel(R, 32, 0, 32, 16, '#2a2e3f', '#3a3f54', '#20232f'); panel(R, 32, 16, 32, 16, '#303548', '#41475e', '#20232f'); panel(R, 0, 32, 16, 32, '#303548', '#41475e', '#20232f'); panel(R, 16, 32, 48, 32, '#2c3041', '#3c4156', '#20232f');
      for (let i = 0; i < 5; i++) R(22, 39 + i * 4, 14, 1, '#1d202c'); R(44, 42, 12, 1, '#6e2838'); R(55, 42, 1, 12, '#6e2838'); R(54, 54, 3, 2, C.o); for (let i = 0; i < 14; i++) R(r() * 60, r() * 62, 3, 1, '#363b50'); }),
    [T.MPATH]: mk(8, R => { for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 32) { panel(R, x, y, 32, 32, '#4b5169', '#626984', '#363b4e'); for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) R(x + 5 + i * 4 + (k % 2) * 2, y + 6 + k * 4, 2, 1, '#5b627d'); } }),
    [T.CWALL2]: mk(9, R => { for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 32) { const o = (y / 16 % 2) * 16; R(x + o, y, 32, 16, '#141722'); R(x + o + 1, y + 1, 30, 14, '#20243a'); R(x + o + 1, y + 1, 30, 1, '#2d3350'); } R(0, 16, 16, 16, '#20243a'); }),
    face: mk(10, R => { for (let x = 0; x < 64; x += 16) { R(x, 0, 16, 16, '#3a405a'); R(x, 0, 16, 2, '#6a7292'); R(x, 2, 16, 1, '#4d5473'); R(x, 0, 1, 16, '#282c40'); R(x + 4, 5, 8, 6, '#1a1d2b'); R(x + 5, 6, 6, 1, x % 32 ? C.o : C.r); R(x + 5, 8, 4, 1, '#6e2838'); R(x, 13, 16, 3, '#22263a'); } }),
  };
  Object.assign(RIGID, kerajaanUbin(mk)); // js/kerajaan.js
}
function drawRigid(c, W, x, y) {
  const t = W.tile[idx(x, y)]; let img = RIGID[t];
  if (t === T.CWALL2) { const b = W.tile[idx(x, y + 1)]; if (b !== t && b !== T.GATE) img = null; if (!img) { c.drawImage(RIGID.face, (x & 3) * 16, 0, 16, 16, x * TS, y * TS, 16, 16); return; } }
  if (img) c.drawImage(img, (x & 3) * 16, (y & 3) * 16, 16, 16, x * TS, y * TS, 16, 16); else c.drawImage(TIMG[t][0], x * TS, y * TS);
}
function pxEllipse(c, x, y, rx, ry, col) { c.fillStyle = col; for (let j = -ry; j < ry; j++) { const w = Math.round(rx * Math.sqrt(1 - ((j + .5) / ry) ** 2)); c.fillRect(Math.round(x - w), Math.round(y + j), w * 2, 1); } }

let ENOISE = null;
function edgeNoise() {
  if (ENOISE) return ENOISE;
  // noise 256x256 untuk mengganggu batas
  const DX = new Int8Array(65536), DY = new Int8Array(65536), wrapN = (x, y, s, p) => { const n = 256 / p, xi = x / p | 0, yi = y / p | 0, u = x / p - xi, v = y / p - yi, h = (a, b) => hash2(a % n, b % n, s), a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = y << 8 | x; DX[i] = Math.round((wrapN(x, y, 301, 8) - .5) * 9 + (hash2(x >> 1, y >> 1, 302) - .5) * 2.4); DY[i] = Math.round((wrapN(x, y, 303, 8) - .5) * 9 + (hash2(x >> 1, y >> 1, 304) - .5) * 2.4); }
  return (ENOISE = { DX, DY });
}
function bakeOver(W) {
  const PW = MW * TS, PH = MH * TS, GT = groundTex(); buildWater(); buildRigid();
  const M = new Uint8Array(MW * MH); for (let i = 0; i < M.length; i++) M[i] = MAT[W.tile[i]] || 0;
  const { DX, DY } = edgeNoise();
  const SW = PW >> 2, SHN = new Float32Array(SW * (PH >> 2)); for (let y = 0; y < PH >> 2; y++) for (let x = 0; x < SW; x++) SHN[y * SW + x] = vnoise(x * .06, y * .06, 401) * .7 + vnoise(x * .17, y * .17, 402) * .3;

  // a) bahan per pixel: pilih bahan berbobot terbesar dari 4 petak terdekat
  const mat = new Uint8Array(PW * PH), wd = [0, 0, 0, 0], q = [0, 0, 0, 0], pcx = VIL.x * TS + 8, pcy = VIL.y * TS + 8;
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const own = M[(y >> 4) * MW + (x >> 4)]; if (!own) continue;
    const n = (y & 255) << 8 | (x & 255), fx = x + DX[n] - 8, fy = y + DY[n] - 8, tx = fx >> 4, ty = fy >> 4, i = ty * MW + tx;
    q[0] = M[i] || own; q[1] = M[i + 1] || own; q[2] = M[i + MW] || own; q[3] = M[i + MW + 1] || own;
    let m = q[0];
    if (q[1] !== m || q[2] !== m || q[3] !== m) {
      const u = fx & 15, v = fy & 15; wd[0] = (16 - u) * (16 - v); wd[1] = u * (16 - v); wd[2] = (16 - u) * v; wd[3] = u * v;
      let best = -1; for (let k = 0; k < 4; k++) { let s = 0; for (let j = 0; j < 4; j++) if (q[j] === q[k]) s += wd[j]; if (s > best) { best = s; m = q[k]; } }
    }
    mat[y * PW + x] = m;
  }
  // alun-alun bundar
  for (let y = pcy - 62; y <= pcy + 62; y++) for (let x = pcx - 62; x <= pcx + 62; x++) if (Math.hypot(x - pcx, y - pcy) < 61) mat[y * PW + x] = 12;
  // jarak pixel dinding gua ke lantai di bawahnya (untuk muka dinding)
  const fd = new Uint8Array(PW * PH);
  for (let y = PH - 2; y >= 0; y--) for (let x = 0; x < PW; x++) { const i = y * PW + x; if (mat[i] === 7) { const b = mat[i + PW]; fd[i] = b !== 7 ? 1 : fd[i + PW] ? Math.min(40, fd[i + PW] + 1) : 0; } }

  // b) warna
  const g = mkCanvas(PW, PH), c = g.getContext('2d'), e = mkCanvas(PW, PH), ec = e.getContext('2d'), BH = 160;
  const wt = { 9: WATER[T.STREAM][0], 10: WATER[T.SWATER][0] }; for (const k in wt) wt[k] = new Uint32Array(wt[k].getContext('2d').getImageData(0, 0, 64, 64).data.buffer);
  const SHF = [.93, 1, 1.07], TX = {}; for (const m in GT) TX[m] = SHF.map(f => GT[m].map(v => mulC(v, f)));
  const isG = m => m === 1 || m === 2, isW = m => m === 9 || m === 10, low = m => m === 3 || m === 4 || m === 5 || m === 6 || m === 8 || m === 12;
  const P = o => { const r = {}; for (const k in o) r[k] = abgr(o[k]); return r; };
  const E = P({ gd1: '#2c6540', gl1: '#6cb862', gd2: '#357a3e', gl2: '#8fd06c', b9: '#5a3f30', b9d: '#3a2a28', f9: '#a8e4f4', b10: '#2c3122', b10d: '#1b211a', f10: '#6f9a80', rim: '#5a4680', pl: ['#5a6476'][0] });
  const plz = ['#98a3b2', '#a4afbd', '#afbac6', '#8f9aaa'].map(abgr), plE = abgr('#6d7788'), plH = abgr('#c4ced8'), plC = abgr('#4fb8c8');
  const gs = new Uint8Array(PW).fill(99), ws = new Uint8Array(PW).fill(99), wl = new Uint8Array(PW).fill(99);
  for (let by = 0; by < PH; by += BH) {
    const im = c.createImageData(PW, BH), o = new Uint32Array(im.data.buffer), em = ec.createImageData(PW, BH), eo = new Uint32Array(em.data.buffer); let anyE = false;
    for (let y = by; y < by + BH && y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x, m = mat[i]; if (!m) { gs[x] = ws[x] = wl[x] = 99; continue; }
      const up = mat[i - PW], dn = mat[i + PW], lf = mat[i - 1], rt = mat[i + 1], n = (y & 255) << 8 | (x & 255), ti = (y & 127) << 7 | (x & 127); let col;
      const sv = SHN[Math.min((PH >> 2) - 1, Math.max(0, (y + DY[n]) >> 2)) * SW + Math.min(SW - 1, Math.max(0, (x + DX[n]) >> 2))], sh = sv < .4 ? 0 : sv < .6 ? 1 : 2;
      gs[x] = isG(m) ? 0 : gs[x] < 99 ? gs[x] + 1 : 99; wl[x] = m === 7 ? 0 : wl[x] < 99 ? wl[x] + 1 : 99; ws[x] = isW(m) ? (ws[x] < 99 ? ws[x] + 1 : 99) : 0;
      if (isW(m)) {
        const s = m === 9, d = ws[x];
        if (up && d <= 4) col = d <= 1 ? (s ? E.b9 : E.b10) : d <= 3 ? (s ? E.b9d : E.b10d) : s ? E.f9 : E.f10;
        else if ((lf && !isW(lf)) || (rt && !isW(rt)) || (dn && !isW(dn))) col = s ? E.f9 : E.f10;
        else { col = wt[m][(y & 63) << 6 | (x & 63)]; }
        if (isW(M[(y >> 4) * MW + (x >> 4)]) && (d <= 4 || col === E.f9 || col === E.f10)) { eo[(y - by) * PW + x] = col; anyE = true; }
      } else {
        if (m === 12) {
          const dx = x - pcx, dy = y - pcy, d = Math.hypot(dx, dy), k = d / 8 | 0, nb = Math.max(5, Math.round((k + .5) * 4.4)), a = (Math.atan2(dy, dx) / 6.2832 + 1 + k * .13) * nb, fr = a % 1, arc = d * 6.2832 / nb, inr = d % 8;
          col = d > 57 ? (d > 60 ? plE : plz[1]) : inr < 1 || fr * arc < 1 ? plE : inr > 7 ? plH : plz[(hash2(a % nb | 0, k, 77) * 4) | 0]; if (d > 40 && d < 41.2) col = plC; // cincin data
        } else if (m === 7) {
          const d = fd[i]; if (d && d <= 15) { col = d >= 14 ? E.rim : mulC(TX[11][1][ti], d <= 2 ? .5 : .62 + d * .028); } else { col = TX[7][sh][ti]; if ((up && up !== 7) || (lf && lf !== 7) || (rt && rt !== 7)) col = E.rim; }
        } else col = TX[m][sh][ti];
        if (isG(m)) {
          const nG = v => v && !isG(v) && v !== 7;
          if (nG(dn) || nG(mat[i + PW * 2])) col = m === 1 ? E.gd1 : E.gd2; else if (nG(up)) col = m === 1 ? E.gl1 : E.gl2; else if (nG(lf) || nG(rt)) col = m === 1 ? E.gd1 : E.gd2;
        } else if (low(m) && gs[x] <= 2) col = mulC(col, .74); else if (m === 8 && (isW(dn) || isW(lf) || isW(rt))) col = E.b10;
        if (m !== 7 && wl[x] <= 5) col = mulC(col, wl[x] <= 2 ? .5 : .7);
        if (isW(M[(y >> 4) * MW + (x >> 4)])) { eo[(y - by) * PW + x] = col; anyE = true; }
      }
      o[(y - by) * PW + x] = col;
    }
    c.putImageData(im, 0, by); if (anyE) ec.putImageData(em, 0, by);
  }

  // c) bahan buatan + ujung papan, tiang, dan pagar jembatan
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (!M[idx(x, y)]) drawRigid(c, W, x, y);
  const at = (x, y) => W.tile[idx(x, y)];
  for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) {
    const t = at(x, y), X = x * TS, Y = y * TS; if (t !== T.BOARD && t !== T.BRIDGE) { if (t === T.CWALL2 && at(x, y + 1) !== t && at(x, y + 1) !== T.GATE) { c.fillStyle = 'rgba(8,6,20,.4)'; c.fillRect(X, Y + 16, 16, 5); } continue; }
    const wood = v => v === T.BOARD || v === T.BRIDGE, R = (cc, a, b, w, h, col) => { cc.fillStyle = col; cc.fillRect(a, b, w, h); };
    const put = (tx, ty, ...a) => { R(c, ...a); if (at(tx, ty) === T.STREAM || at(tx, ty) === T.SWATER) R(ec, ...a); };
    for (let k = 0; k < 2; k++) { const yy = Y + k * 8, L = 1 + (hash2(x, y, 500 + k) * 4 | 0), Q = 1 + (hash2(x, y, 510 + k) * 4 | 0), pc = t === T.BOARD ? '#7a5035' : '#8f603d';
      if (!wood(at(x - 1, y))) { put(x - 1, y, X - L, yy, L, 7, pc); put(x - 1, y, X - L, yy + 7, L, 1, '#432a1c'); put(x - 1, y, X - L - 1, yy, 1, 8, '#2e1b18'); }
      if (!wood(at(x + 1, y))) { put(x + 1, y, X + 16, yy, Q, 7, pc); put(x + 1, y, X + 16, yy + 7, Q, 1, '#432a1c'); put(x + 1, y, X + 16 + Q, yy, 1, 8, '#2e1b18'); } }
    if (!wood(at(x, y + 1))) { put(x, y + 1, X, Y + 16, 16, 3, '#432a1c'); put(x, y + 1, X, Y + 19, 16, 2, 'rgba(8,10,20,.4)'); put(x, y + 1, X + 3, Y + 16, 3, 6, '#2e1b18'); }
    if (!wood(at(x, y - 1))) R(c, X, Y, 16, 1, '#c89a6a');
    if (t === T.BRIDGE) for (const [dx, px] of [[-1, 0], [1, 13]]) if (at(x + dx, y) === T.STREAM) { R(c, X + px, Y, 3, 16, '#6b4430'); R(c, X + px, Y, 1, 16, '#c89a6a'); R(c, X + px - 1, Y + 5, 5, 5, '#3a251c'); R(c, X + px, Y + 5, 3, 2, C.c); }
    if (t === T.BRIDGE) for (const [dy, py] of [[-1, 0], [1, 13]]) if (at(x, y + dy) === T.STREAM) { R(c, X, Y + py, 16, 3, '#6b4430'); R(c, X, Y + py, 16, 1, '#c89a6a'); R(c, X + 5, Y + py - 1, 5, 5, '#3a251c'); R(c, X + 6, Y + py, 3, 2, C.c); }
  }

  kerajaanTanah(c, ec, W); // tembok, parit, dan hiasan lantai Kerajaan Cipher (js/kerajaan.js)

  // d) bayangan benda & dekorasi datar
  const SHD = { tree: [21, 8, -5], deadtree: [11, 4, -3], house: [30, 7, -3], rock: [11, 4, -2], crystal: [13, 4, -2], kiosk: [11, 4, -2], pillar: [12, 4, -2], fountain: [22, 6, -2], sign: [7, 3, -2], dhole: [28, 5, -3] };
  for (const o of W.objects) { const s = o.bayang || SHD[o.type]; if (s) pxEllipse(c, o.x * TS + o.fw * 8 + 2, (o.y + o.fh) * TS + s[2] + 1, s[0], s[1], 'rgba(10,10,36,.26)'); }
  for (const d of W.decos) {
    const img = SPR.deco[d.k][d.v], cc = d.k === 'lily' ? ec : c;
    if (DECO_FLAT.has(d.k)) cc.drawImage(img, Math.round(d.x - img.width / 2), d.y - img.height); else if (!DECO_CUT[d.k]) pxEllipse(c, d.x + 1, d.y - 1, Math.round(img.width * .42), 3, 'rgba(10,10,36,.24)');
  }
  W.ground = g; W.edge = e;
}

// ============================================================
//  TANAH DUNGEON & ARENA
//  5 tema: 0 terowongan kabel, 1 tambang hash, 2 saluran database, 3 inti kernel, 4 Ruang Root.
//  Lantai ruangan, lorong, muka dinding, jurang, dan cairan punya tekstur sendiri; dinding jauh memudar ke gelap.
// ============================================================
const DTEX = {};
function dunTex(v) {
  if (DTEX[v]) return DTEX[v];
  const blob = (R, x, y, w, h, c) => { R(x + 2, y, w - 4, h, c); R(x, y + 1, w, h - 2, c); };
  const spots = (R, r, n, cs, w = 12) => { for (let i = 0; i < n; i++) blob(R, r() * 128, r() * 128, 7 + r() * w | 0, 3 + r() * 5 | 0, cs[i % cs.length]); };
  const peb = (R, r, n, d, m, l) => { for (let i = 0; i < n; i++) { const x = r() * 128 | 0, y = r() * 128 | 0, w = 2 + (r() * 3 | 0); R(x, y, w, 2, m); R(x, y, w - 1, 1, l); R(x, y + 2, w, 1, d); } };
  const slabs = (R, r, s, m, l, d, alt) => { for (let y = 0; y < 128; y += s) for (let x = 0; x < 128; x += s) { R(x, y, s, s, d); R(x, y, s - 1, s - 1, l); R(x + 1, y + 1, s - 2, s - 2, r() < .35 ? alt : m); } };
  const bricks = (R, r, bw, bh, m, l, d, alt) => { for (let y = 0; y < 128; y += bh) for (let x = 0; x < 128; x += bw) { const o = (y / bh % 2) * (bw >> 1); R(x + o, y, bw, bh, d); R(x + o + 1, y, bw - 1, bh - 1, r() < .3 ? alt : m); R(x + o + 1, y, bw - 1, 1, l); } };
  const S = 700 + v * 10;
  const T5 = [
    () => ({ floor: wrapTex(S, '#57463a', (R, r) => { slabs(R, r, 32, '#57463a', '#66543f', '#3f322a', '#524136'); spots(R, r, 16, ['#4f3f34', '#604e3f']); peb(R, r, 18, '#382c25', '#6f5b48', '#86705a'); }),
      path: wrapTex(S + 1, '#3a4252', (R, r) => { slabs(R, r, 16, '#3b4454', '#4d586b', '#262c39', '#384050'); for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) for (let k = 0; k < 4; k++) R(x + 4, y + 3 + k * 3, 8, 1, '#2a303e'); }),
      face: wrapTex(S + 2, '#6e5744', (R, r) => bricks(R, r, 16, 8, '#705945', '#8a7058', '#4a392d', '#665040')), top: '#241b17', lip: '#a08466', amp: 0 }),
    () => ({ floor: wrapTex(S, '#272040', (R, r) => { spots(R, r, 34, ['#221b38', '#2e264b'], 16); peb(R, r, 26, '#181228', '#40345e', '#5c4c80'); for (let i = 0; i < 9; i++) { let x = r() * 128 | 0, y = r() * 128 | 0; for (let k = 0; k < 7; k++) { R(x, y, 1, 1, k % 3 ? '#5a3a92' : C.vio); x++; y += (r() * 3 | 0) - 1; } } }),
      path: wrapTex(S + 1, '#5a4236', (R, r) => { for (let y = 0; y < 128; y += 8) { R(0, y, 128, 8, y % 16 ? '#574034' : '#614839'); R(0, y, 128, 1, '#7a5c48'); R(0, y + 7, 128, 1, '#2a1d20'); for (let k = 0; k < 6; k++) R(r() * 120, y + 2 + r() * 4, 6, 1, '#4a352c'); R(r() * 128, y, 1, 8, '#2a1d20'); } }),
      face: wrapTex(S + 2, '#4a3870', (R, r) => { spots(R, r, 60, ['#54407e', '#3f2f62', '#5e498c'], 9); for (let i = 0; i < 16; i++) { const x = r() * 128, y = r() * 128; R(x, y, 2, 4, C.vio); R(x, y, 1, 2, C.lvio); } }), top: '#130d1f', lip: '#7f66ae', amp: 1 }),
    () => ({ floor: stoneTex(S, 16, ['#1f2b25', '#2c3b33', '#36483e', '#3a4d42', '#33443a', '#4a6052']), path: stoneTex(S + 1, 8, ['#26332c', '#3a4d42', '#4a6052', '#4f6658', '#455a4d', '#668070']),
      face: wrapTex(S + 2, '#41554a', (R, r) => { bricks(R, r, 16, 6, '#435749', '#587062', '#26342c', '#3b4e42'); spots(R, r, 18, ['#3f6a44', '#4d7f4c'], 8); }), top: '#111a16', lip: '#78967e', amp: .45 }),
    () => ({ floor: wrapTex(S, '#282b3b', (R, r) => { slabs(R, r, 32, '#282c3c', '#383d52', '#151722', '#2c3042'); for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) { for (const [a, b] of [[3, 3], [27, 3], [3, 27], [27, 27]]) R(x + a, y + b, 1, 1, '#6a728c'); if (r() < .4) { R(x + 6, y + 15, 14, 1, '#6e2230'); R(x + 19, y + 15, 1, 9, '#6e2230'); R(x + 18, y + 23, 3, 2, C.o); } } }),
      path: wrapTex(S + 1, '#424860', (R, r) => { slabs(R, r, 32, '#434961', '#5a617c', '#262a3a', '#3e445b'); for (let y = 0; y < 128; y += 16) R(0, y + 8, 128, 1, '#373c50'); for (let x = 0; x < 128; x += 32) R(x, 0, 1, 128, '#8a3a34'); }),
      face: wrapTex(S + 2, '#3a3f56', (R, r) => { bricks(R, r, 32, 8, '#3b4058', '#565d7a', '#1d202e', '#343950'); for (let i = 0; i < 14; i++) { const x = r() * 128, y = r() * 128; R(x, y, 5, 1, C.r); R(x + 1, y, 2, 1, C.o); } }), top: '#10111b', lip: '#7780a0', amp: 0 }),
    () => ({ floor: wrapTex(S, '#241838', (R, r) => { slabs(R, r, 32, '#24183a', '#38285a', '#120a20', '#2a1c42'); for (let y = 0; y < 128; y += 32) for (let x = 0; x < 128; x += 32) for (let k = 0; k < 4; k++) { R(x + 12 + k, y + 15 - k, 8 - k * 2, 1, k === 3 ? C.lvio : '#4a3474'); R(x + 12 + k, y + 16 + k, 8 - k * 2, 1, '#3a285e'); } }),
      path: wrapTex(S + 1, '#5a1f5c', (R, r) => { for (let i = 0; i < 128; i += 8) for (let k = 0; k < 128; k += 8) { R(i + 3, k + 3, 2, 2, (i + k) % 16 ? '#7a2f78' : '#c89a40'); R(i + (k % 16 ? 4 : 0), k, 1, 8, '#521a54'); } }),
      face: wrapTex(S + 2, '#3a2560', (R, r) => { bricks(R, r, 16, 8, '#3c2764', '#5a4090', '#1c1034', '#33205a'); for (let i = 0; i < 18; i++) R(r() * 128, r() * 128, 3, 1, '#c89a40'); }), top: '#0c0716', lip: '#c89a40', amp: 0 }),
  ][v]();
  return (DTEX[v] = T5);
}
function bakeDun(W) {
  const v = W.arena ? 4 : W.dun.theme, X = dunTex(v), PW = MW * TS, PH = MH * TS, WALL = v === 4 ? T.DWALL1 : T.DWALL0 + v, { DX, DY } = edgeNoise(), A = X.amp;
  const M = new Uint8Array(MW * MH); for (let i = 0; i < M.length; i++) { const t = W.tile[i]; M[i] = t === WALL ? 7 : t === T.DPIT ? 8 : t === T.STREAM || t === T.SWATER || t === T.FIRE ? 9 : W.pathM[i] ? 2 : 1; }
  const mat = new Uint8Array(PW * PH), q = [0, 0, 0, 0], wd = [0, 0, 0, 0];
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    let m = M[(y >> 4) * MW + (x >> 4)];
    if (x > 16 && y > 16 && x < PW - 16 && y < PH - 16 && (A || m > 7)) { // tepi melengkung (cairan & jurang selalu; dinding hanya di tema alami)
      const n = (y & 255) << 8 | (x & 255), k = A || .6, fx = x + Math.round(DX[n] * k) - 8, fy = y + Math.round(DY[n] * k) - 8, i = (fy >> 4) * MW + (fx >> 4), u = fx & 15, w = fy & 15;
      q[0] = M[i]; q[1] = M[i + 1]; q[2] = M[i + MW]; q[3] = M[i + MW + 1]; wd[0] = (16 - u) * (16 - w); wd[1] = u * (16 - w); wd[2] = (16 - u) * w; wd[3] = u * w;
      let best = -1; for (let a = 0; a < 4; a++) { let s = 0; for (let b = 0; b < 4; b++) if (q[b] === q[a]) s += wd[b]; if (s > best) { best = s; m = q[a]; } }
    }
    mat[y * PW + x] = m;
  }
  const fd = new Uint8Array(PW * PH), ds = new Uint8Array(PW * PH).fill(60); // fd: tinggi di atas lantai (muka dinding), ds: jarak ke ruang terbuka
  for (let y = PH - 2; y >= 0; y--) for (let x = 0; x < PW; x++) { const i = y * PW + x; if (mat[i] === 7) fd[i] = mat[i + PW] !== 7 ? 1 : fd[i + PW] ? Math.min(40, fd[i + PW] + 1) : 0; }
  for (let i = 0; i < ds.length; i++) if (mat[i] !== 7) ds[i] = 0;
  for (let y = 1; y < PH; y++) for (let x = 1; x < PW - 1; x++) { const i = y * PW + x; ds[i] = Math.min(ds[i], ds[i - 1] + 1, ds[i - PW] + 1, ds[i - PW - 1] + 1, ds[i - PW + 1] + 1); }
  for (let y = PH - 2; y >= 0; y--) for (let x = PW - 2; x > 0; x--) { const i = y * PW + x; ds[i] = Math.min(ds[i], ds[i + 1] + 1, ds[i + PW] + 1, ds[i + PW - 1] + 1, ds[i + PW + 1] + 1); }

  const g = mkCanvas(PW, PH), c = g.getContext('2d'), e = mkCanvas(PW, PH), ec = e.getContext('2d'), im = c.createImageData(PW, PH), o = new Uint32Array(im.data.buffer), em = ec.createImageData(PW, PH), eo = new Uint32Array(em.data.buffer);
  const top = abgr(X.top), lip = abgr(X.lip), voidC = abgr('#07050c'), hz = W.arena ? 0 : W.theme.hazard, lava = hz === T.FIRE, [b1, b2, fo] = (lava ? ['#5a2420', '#2a0e14', C.y] : hz === T.STREAM ? ['#3f3028', '#241a18', '#a8e4f4'] : ['#26362c', '#141f1a', '#7fb890']).map(abgr);
  const pitR = ['#4a3868', '#33264c', '#211832', '#130d20', '#0a0612'].map(abgr), pitS = abgr(C.vio), liq = lava ? WATER.lava : WATER[hz], lq = liq && new Uint32Array(liq[0].getContext('2d').getImageData(0, 0, 64, 64).data.buffer);
  const wl = new Uint8Array(PW).fill(99), ws = new Uint8Array(PW);
  for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
    const i = y * PW + x, m = mat[i], ti = (y & 127) << 7 | (x & 127), own = M[(y >> 4) * MW + (x >> 4)]; let col;
    wl[x] = m === 7 ? 0 : wl[x] < 99 ? wl[x] + 1 : 99; ws[x] = m === 8 || m === 9 ? Math.min(99, ws[x] + 1) : 0;
    if (m === 7) {
      const d = fd[i];
      if (d && d <= 17) col = d >= 16 ? lip : d === 15 ? mulC(lip, .6) : mulC(X.face[ti], d <= 2 ? .45 : .6 + d * .034);
      else { const k = 1 - ds[i] / 24; col = ds[i] <= 1 ? mulC(lip, .55) : k <= 0 ? voidC : mulC(top, .35 + k * .8); }
    } else if (m === 8) { const d = ws[x]; col = d <= 1 ? lip : d < 14 ? mulC(X.face[ti], .85 - d * .055) : hash2(x, y, 9) < .004 ? pitS : pitR[4]; if (mat[i - 1] !== 8 || mat[i + 1] !== 8 || mat[i + PW] !== 8) col = pitR[1]; }
    else if (m === 9) {
      const d = ws[x], side = mat[i - 1] !== 9 || mat[i + 1] !== 9 || mat[i + PW] !== 9; col = d <= 2 ? b1 : d <= 4 ? b2 : d === 5 || side ? fo : lq[(y & 63) << 6 | (x & 63)];
      if (own === 9 && (d <= 5 || side)) eo[i] = col;
    } else {
      col = (m === 2 ? X.path : X.floor)[ti];
      const s = vnoise(x * .035, y * .035, 77); col = mulC(col, s < .35 ? .9 : s < .65 ? 1 : 1.08);
      if (wl[x] <= 6) col = mulC(col, wl[x] <= 2 ? .45 : wl[x] <= 4 ? .62 : .8); else if (mat[i - 3] === 7 || mat[i + 3] === 7 || mat[i + PW * 2] === 7) col = mulC(col, .72);
      if (m === 1 && (mat[i - 1] === 2 || mat[i + 1] === 2 || mat[i - PW] === 2 || mat[i + PW] === 2)) col = mulC(col, .6);
      if (lava && (mat[i - 2] === 9 || mat[i + 2] === 9 || mat[i - PW * 2] === 9 || mat[i + PW * 2] === 9)) col = b1;
      if (own === 9) eo[i] = col;
    }
    o[i] = col;
  }
  c.putImageData(im, 0, 0); ec.putImageData(em, 0, 0);

  // lambang bercahaya di lantai: besar di ruang boss, kecil di depan tangga keluar
  const col = W.arena ? '#c38cff' : W.theme.col;
  const sigil = (x0, y0, R, al) => { const rgb = hexRGB(col).join(','); for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const px = x0 + x, py = y0 + y, mm = mat[py * PW + px]; if (mm !== 1 && mm !== 2) continue;
    const r = Math.hypot(x + .5, y + .5) / R, a = Math.atan2(y, x), tick = Math.abs(((a / Math.PI * 12) % 1 + 1) % 1 - .5) < .12, hex = Math.max(...[0, 1, 2].map(j => Math.abs(Math.cos(a - Math.PI / 3 * j)))) * r, sp = r * Math.abs(Math.sin(((a / (Math.PI / 3) % 1) + 1.5) % 1 * (Math.PI / 3) - Math.PI / 6)); // heksagon + jalur sirkuit
    const on = (r > .95 && r < 1) || (r > .78 && r < .81) || (r > .83 && r < .92 && tick) || Math.abs(hex - .56) < .02 || Math.abs(hex - .3) < .016 || (hex > .3 && hex < .56 && sp < 1.1 / R) || (r > .64 && r < .79 && sp < 1.1 / R) || r < .07 || (r > .13 && r < .17);
    if (on) { c.fillStyle = `rgba(${rgb},${al})`; c.fillRect(px, py, 1, 1); } } };
  const bs = W.bossRoom, st = W.rooms.find(r => r.start); sigil(Math.round((bs.x + bs.w / 2) * TS), Math.round((bs.y + bs.h / 2 + .5) * TS), W.arena ? 100 : 62, .34); sigil(W.start[0] * TS + 8, W.start[1] * TS + 6, 22, .4);
  // hiasan muka dinding (tidak di belakang obor / tangga)
  const under = new Set(W.objects.map(q => idx(q.x, q.y)));
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (M[idx(x, y)] === 7 && M[idx(x, y + 1)] < 7 && !under.has(idx(x, y + 1)) && hash2(x, y, 44) < .3) { const L = SPR.wall[v === 4 ? 1 : v]; c.drawImage(L[(hash2(x, y, 45) * L.length) | 0], x * TS, y * TS + 1); }
  const SHD = { rock: [11, 4], crystal: [13, 4], pillar: [12, 4], barrel: [10, 4], spool: [11, 4], torch: [6, 2], deadtree: [11, 4], stairup: [18, 4] };
  for (const q of W.objects) { const s = SHD[q.type]; if (s) pxEllipse(c, q.x * TS + 9, (q.y + 1) * TS - 1, s[0], s[1], 'rgba(4,3,14,.38)'); }
  for (const d of W.decos) { const S0 = SPR.deco[d.k], img = S0[d.v % S0.length]; if (DECO_FLAT.has(d.k)) (d.k === 'lily' ? ec : c).drawImage(img, Math.round(d.x - img.width / 2), d.y - img.height); else if (!DECO_CUT[d.k]) pxEllipse(c, d.x + 1, d.y - 1, Math.round(img.width * .42), 3, 'rgba(4,3,14,.34)'); }
  W.ground = g; W.edge = e;
}
// Dekorasi dungeon. Semua bisa dilewati, kecuali peti kayu di tepi dinding (padat sampai dihancurkan). Memakai hash2, jadi isi dungeon (rnd) tidak bergeser.
function dunDecos(o, v) {
  const decos = [], flat = [], WALL = v === 4 ? T.DWALL1 : T.DWALL0 + v, FLOOR = v === 4 ? T.DFLOOR1 : T.DFLOOR0 + v, sd = o.dun ? o.dun.seed : 5, near = new Set();
  for (const q of [...o.chests, ...o.boxes, { x: o.stair[0], y: o.stair[1] }, { x: o.start[0], y: o.start[1] }, ...o.pickups.map(p => ({ x: p.x / TS | 0, y: p.y / TS | 0 })), ...o.mons.map(m => ({ x: m.hx / TS | 0, y: m.hy / TS | 0 }))]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) near.add(idx(q.x + dx, q.y + dy));
  const free = (x, y) => o.tile[idx(x, y)] === FLOOR && !o.solid[idx(x, y)] && !o.pathM[idx(x, y)];
  const put = (k, x, y, vv, still) => decos.push({ k, v: vv == null ? hash2(x, y, sd + 3) * 1000 | 0 : vv, x: x * TS + 8 + (still ? 0 : Math.round((hash2(x, y, sd + 1) - .5) * 8)), y: (y + 1) * TS - 1 - (still ? 1 : Math.round(hash2(x, y, sd + 2) * 6)), tx: x, ty: y, sw: 0 });
  const EDGE = [['router', 'cable', 'rubble'], ['stalag', 'shard', 'gmush'], ['smush', 'sreed', 'smush'], ['rubble', 'panel', 'rubble'], ['shard']][v], OPEN = [['router', 'cable'], ['shard', 'gmush'], ['smush', 'sreed'], ['rubble', 'panel'], []][v];
  const FLAT = [['wire', 'puddle', 'grate', 'pebble', 'wire'], ['crack', 'pebble', 'bone', 'pebble'], ['puddle', 'root', 'grate', 'bone', 'pebble'], ['crack', 'vent', 'wire', 'grate', 'bone'], ['crack', 'wire']][v], tv = v === 4 ? 1 : v;
  for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) {
    const i = idx(x, y), h = hash2(x, y, sd + 4), p = hash2(x, y, sd + 5);
    if (o.tile[i] === T.SWATER) { if (h < .3) put('lily', x, y); continue; }
    if (o.tile[i] !== FLOOR || o.solid[i]) continue;
    if (o.pathM[i]) { if (h < .05) put('pebble', x, y, [0, 1, 2, 3, 1][v]); continue; }
    const n = near.has(i), wall = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => o.tile[idx(x + a, y + b)] === WALL), wet = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => o.tile[idx(x + a, y + b)] === T.SWATER);
    if (!n && (v === 0 || v === 3) && h < .3 && o.tile[idx(x, y - 1)] === WALL && free(x - 1, y) && free(x + 1, y) && free(x - 1, y + 1) && free(x, y + 1) && free(x + 1, y + 1)) { put('crate', x, y, null, true); o.solid[i] = 1; continue; }
    if (!n && wet && h < .4) put('sreed', x, y);
    else if (!n && wall && h < .2) put(EDGE[p * EDGE.length | 0], x, y);
    else if (!n && !wall && OPEN.length && h < .035) put(OPEN[p * OPEN.length | 0], x, y);
    else if (h > (v === 4 ? .975 : .9)) { let k = FLAT[p * FLAT.length | 0]; if (k !== 'pebble' && k !== 'bone') { if (flat.some(f => Math.abs(f[0] - x) < 4 && Math.abs(f[1] - y) < 2)) k = 'pebble'; else flat.push([x, y]); } put(k, x, y, k === 'pebble' || k === 'puddle' || k === 'grate' || k === 'crack' ? tv : null); }
  }
  o.decos = decos; o.decoAt = decoIndex(decos); return o;
}
function decoIndex(decos) { // indeks per petak supaya render hanya memeriksa yang ada di layar
  const M = new Map(); for (const d of decos) { if (DECO_FLAT.has(d.k)) continue; const i = idx(d.tx, d.ty); if (M.has(i)) M.get(i).push(d); else M.set(i, [d]); } return M;
}

// Gambar tanah dunia ke satu kanvas besar (sekali saja)
function bakeWorld(W) {
  if (W.bake) W.bake(W); else if (W.takhta) bakeTakhta(W); else if (W.home) bakeHome(W); else if (W.dun || W.arena) bakeDun(W); else bakeOver(W);
  bakeMini(W);
}
// ---------- peta mini: tiap petak digambar MK x MK pixel, dipakai minimap dan peta besar [M] ----------
const MK = 4;
const MPATHS = new Set([T.PATH_V, T.PLAZA, T.DIRT, T.CPATH, T.MPATH, T.BOARD, T.BRIDGE]), MWATER = new Set([T.STREAM, T.SWATER]);
const mShade = (c, f) => f < 0 ? mix(c, '#0a0614', -f) : mix(c, '#ffffff', f);
const MINI_LO = MINI_COL.map(c => mShade(c, -.18)), MINI_HI = MINI_COL.map(c => mShade(c, .14)), MINI_FACE = MINI_COL.map(c => mShade(c, .3));
function miniTile(mc, W, x, y) {
  const at = (a, b) => a < 0 || b < 0 || a >= W.w || b >= W.h ? -1 : W.tile[b * W.w + a];
  const t = at(x, y), X = x * MK, Y = y * MK, h = hash2(x, y, 301), h2 = hash2(x, y, 302);
  const p = (dx, dy, w, hh, c) => { mc.fillStyle = c; mc.fillRect(X + dx, Y + dy, w, hh); };
  const edge = (same, c) => { // garis 1 pixel di sisi yang berbatasan dengan bahan lain
    if (!same(at(x, y - 1))) p(0, 0, MK, 1, c); if (!same(at(x, y + 1))) p(0, MK - 1, MK, 1, c);
    if (!same(at(x - 1, y))) p(0, 0, 1, MK, c); if (!same(at(x + 1, y))) p(MK - 1, 0, 1, MK, c);
  };
  const lo = MINI_LO[t], hi = MINI_HI[t], sx = h * MK | 0, sy = h2 * MK | 0;
  p(0, 0, MK, MK, MINI_COL[t]);
  if (MWATER.has(t)) {
    if (h < .4) p(h2 * 3 | 0, sy, 2, 1, MINI_FACE[t]);
    edge(q => q < 0 || MWATER.has(q) || q === T.BRIDGE || q === T.BOARD, hi);
  } else if (t === T.BRIDGE || t === T.BOARD) { p(0, 1, MK, 1, lo); p(0, 3, MK, 1, lo); }
  else if (WALL_F[t]) { // dinding: sisi depan terang di bawah, garis tepi di atas
    if (h < .22) p(sx, sy, 1, 1, hi);
    const same = q => q < 0 || !!WALL_F[q];
    edge(same, hi);
    if (!same(at(x, y + 1))) { p(0, 1, MK, 1, hi); p(0, 2, MK, 2, MINI_FACE[t]); }
  } else if (MPATHS.has(t)) {
    if (h < .5) p(sx, sy, 1, 1, h2 < .5 ? lo : hi);
    edge(q => q < 0 || MPATHS.has(q) || q === T.GATE, lo);
  } else if (t === T.FIRE) { p(sx, sy, 1, 1, C.y); if (h2 < .6) p(h2 * 6 | 0, h * 3 | 0, 1, 2, C.o); }
  else if (t === T.GATE) { p(0, 0, 1, MK, C.r); p(2, 0, 1, MK, C.r); }
  else if (t === T.DPIT) edge(q => q === t, MINI_FACE[t]);
  else {
    if (h < .55) p(sx, sy, 1, 1, lo); if (h2 < .3) p(sy, sx, 1, 1, hi);
    if (t === T.TALL) { p(1, 1, 1, 2, lo); if (h < .5) p(3, 0, 1, 2, hi); }
    else if (t === T.FLOWER) p(sy, sx, 1, 1, h < .5 ? C.y : '#f2a0b8');
  }
}
// gambar pixel dari baris teks: tiap huruf = satu warna di pal, titik = kosong
function pxMap(g, x, y, rows, pal) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { g.fillStyle = pal[r[i]]; g.fillRect(x + i, y + j, 1, 1); } }); }
const MINI_ROOF = [[C.b, C.db], [C.r, '#7a2234'], [C.g, C.dg], [C.pu, '#3a1840'], [C.o, C.r], ['#c4983c', '#8f6a26'], ['#d0603c', '#8a3820'], [C.c, C.db]]; // 3 terakhir = rumah pemain
const MINI_LEAF = [['#1f6b3e', '#123f2c', '#3f9a50'], ['#2a7a45', '#17492f', '#5cb35a'], ['#23705a', '#134438', '#46a184'], ['#4a7f35', '#2a4d22', '#86b84c']];
// bentuk mini tiap objek: [geser x, geser y, baris]. Titik nol = pojok kiri atas petak objek.
const MINI_OBJ = {
  house: [0, -2, ['.hhhhhhhhhh.', 'hrrrrrrrrrrh', 'rrrrrrrrrrrr', 'dddddddddddd', 'rrrrrrrrrrrr', 'dddddddddddd', '.wwwwwwwwww.', '.wywwbbwwyw.', '.wwwwbbwwww.', '.ssssbbssss.']],
  tree: [-1, -2, ['..ll..', '.lmmm.', 'lmmmmd', 'mmmmdd', '.dddd.', '..bb..']],
  deadtree: [-1, -1, ['b...b.', '.b.b..', '..bb.b', '..bbb.', '..bb..']],
  crystal: [0, -1, ['.l..', 'lmd.', 'lmdl', 'lmdm', '.md.']],
  rock: [0, 0, ['.ll.', 'lmmd', 'mmdd', '.kk.']],
  pillar: [0, -1, ['llll', '.lm.', '.lm.', '.lm.', 'mmmm']],
  fountain: [0, 0, ['..kkkk..', '.kbbbbk.', 'kbbccbbk', 'kbcwwcbk', 'kbcwwcbk', 'kbbccbbk', '.kbbbbk.', '..kkkk..']],
  kiosk: [0, -2, ['kkkk', 'kggk', 'kggk', 'kkkk', '.kk.', 'kkkk']],
  well: [0, -1, ['.oo.', 'oooo', 'kbbk', 'kbbk', '.kk.']],
  sign: [0, 0, ['llll', 'llll', '.bb.', '.bb.']],
  torch: [1, 0, ['yy', 'oo', 'bb']],
  barrel: [0, 0, ['.ll.', 'lbbb', 'lbbb', '.bb.']],
};
function miniObj(mc, o) {
  if (o.mini) { const L = SPR.obj[o.type], im = L[o.v % L.length], w = im.width / TS * MK, h = im.height / TS * MK; mc.imageSmoothingEnabled = false; mc.drawImage(im, Math.round((o.x + o.fw / 2) * MK - w / 2), Math.round((o.y + o.fh) * MK - h), Math.round(w), Math.round(h)); return; } // sprite yang diperkecil
  if (o.type === 'home') { // rumah pemain: perancah = papan, sesudahnya bentuk rumah
    if (o.v) return miniObj(mc, { ...o, type: 'house', v: o.v + 4 });
    mc.fillStyle = C.y; mc.fillRect(o.x * MK, o.y * MK, 12, 8); mc.fillStyle = C.lbr; mc.fillRect(o.x * MK + 1, o.y * MK + 1, 10, 6); return;
  }
  let S = MINI_OBJ[o.type === 'spool' ? 'barrel' : o.type]; if (typeof S === 'function') S = S(o); if (!S) return; // gerbang dungeon & tangga digambar sebagai ikon
  const leaf = MINI_LEAF[(o.v || 0) % 4], roof = MINI_ROOF[(o.v || 0) % 8];
  const pal = o.type === 'house' ? { h: mShade(roof[0], .3), r: roof[0], d: roof[1], w: '#d3dae2', s: '#7d86a0', y: C.y, b: C.dbr }
    : o.type === 'tree' ? { m: leaf[0], d: leaf[1], l: leaf[2], b: C.dbr }
    : o.type === 'crystal' ? { l: C.lvio, m: C.vio, d: C.pu }
    : { k: C.k, l: C.lgr, m: C.gr, d: C.dgr, b: C.br, g: C.lg, c: C.c, w: C.w, y: C.y, o: C.o };
  if (o.type === 'fountain' || o.type === 'well') pal.b = C.lb; if (o.type === 'deadtree') pal.b = '#1f1a1c'; if (o.type === 'barrel' || o.type === 'spool' || o.type === 'sign') pal.l = C.lbr;
  pxMap(mc, o.x * MK + S[0], o.y * MK + S[1], S[2], S[3] || pal); // S[3] = palet sendiri
}
function bakeMini(W) {
  const m = mkCanvas(W.w * MK, W.h * MK), mc = m.getContext('2d');
  for (let y = 0; y < W.h; y++) for (let x = 0; x < W.w; x++) miniTile(mc, W, x, y);
  for (const o of [...W.objects].sort((a, b) => a.y - b.y)) if (o.cutT == null) miniObj(mc, o);
  W.mini = m;
}
function miniPatch(W, px, py) { // gambar ulang sebagian peta mini setelah benda di (px, py) berubah
  const mc = W.mini.getContext('2d');
  for (let y = Math.max(0, py - 3); y <= Math.min(W.h - 1, py + 3); y++) for (let x = Math.max(0, px - 3); x <= Math.min(W.w - 1, px + 3); x++) miniTile(mc, W, x, y);
  for (const o of W.objects.filter(o => o.cutT == null && Math.abs(o.x - px) < 7 && Math.abs(o.y - py) < 7).sort((a, b) => a.y - b.y)) miniObj(mc, o);
}

// ============================================================
//  DUNGEON BAWAH TANAH
//  Peta 64x48: ruang awal (tangga naik), 8-11 ruangan berisi malware, peti, item,
//  dan ruang boss di ujung yang berlawanan (mini boss + Kotak Epic).
//  Seed tetap per dungeon, jadi tata letak dan kunci loot selalu sama.
//  Panggil setelah MW/MH diubah ke DW/DH.
// ============================================================
function genDungeon(D) {
  const th = DTHEME[D.theme], N = MW * MH, rnd = rng(D.seed);
  const FLOOR = T.DFLOOR0 + D.theme, WALL = T.DWALL0 + D.theme;
  const tile = new Uint8Array(N).fill(WALL), reg = new Uint8Array(N).fill(th.region), solid = new Uint8Array(N), pathM = new Uint8Array(N), occ = new Uint8Array(N);
  const ri = (a, b) => a + ((rnd() * (b - a + 1)) | 0);

  // 1) ruangan
  const corner = ri(0, 3), rooms = [];
  const st = { w: 9, h: 8, start: true }; st.x = corner & 1 ? MW - 3 - st.w : 3; st.y = corner & 2 ? MH - 3 - st.h : 3;
  const bs = { w: 15, h: 12, boss: true }; bs.x = corner & 1 ? 3 : MW - 3 - bs.w; bs.y = corner & 2 ? 3 : MH - 3 - bs.h;
  rooms.push(st, bs);
  const hit = (a, b) => a.x - 2 < b.x + b.w && b.x - 2 < a.x + a.w && a.y - 2 < b.y + b.h && b.y - 2 < a.y + a.h;
  for (let k = 0; k < 400 && rooms.length < 12; k++) {
    const r = { w: ri(7, 12), h: ri(6, 10) }; r.x = ri(2, MW - 3 - r.w); r.y = ri(2, MH - 3 - r.h);
    if (rooms.every(o => !hit(o, r))) rooms.push(r);
  }
  for (const r of rooms) { r.cx = r.x + (r.w >> 1); r.cy = r.y + (r.h >> 1); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) tile[idx(x, y)] = FLOOR; }

  // 2) lorong (lebar 2): pohon rentang minimum antar ruangan biasa, ruang boss hanya punya satu pintu
  const corridor = (a, b) => {
    const hz = rnd() < .5, mark = (x, y) => { for (let d = 0; d < 2; d++) for (let e = 0; e < 2; e++) { const i = idx(x + d, y + e); if (tile[i] === WALL) pathM[i] = 1; tile[i] = FLOOR; } };
    let x = a.cx, y = a.cy;
    if (hz) { while (x !== b.cx) { mark(x, y); x += Math.sign(b.cx - x); } while (y !== b.cy) { mark(x, y); y += Math.sign(b.cy - y); } }
    else { while (y !== b.cy) { mark(x, y); y += Math.sign(b.cy - y); } while (x !== b.cx) { mark(x, y); x += Math.sign(b.cx - x); } }
    mark(x, y);
  };
  const dist = (a, b) => Math.hypot(a.cx - b.cx, a.cy - b.cy);
  const norm = rooms.filter(r => !r.boss), inTree = [norm[0]], rest = norm.slice(1);
  while (rest.length) {
    let best = null, bd = 1e9;
    for (const a of inTree) for (const b of rest) { const d = dist(a, b); if (d < bd) { bd = d; best = [a, b]; } }
    corridor(best[0], best[1]); inTree.push(best[1]); rest.splice(rest.indexOf(best[1]), 1);
  }
  for (let k = 0; k < 2 && norm.length > 3; k++) { const a = norm[ri(1, norm.length - 1)], b = norm[ri(1, norm.length - 1)]; if (a !== b) corridor(a, b); }
  { let near = null, nd = 1e9; for (const r of norm) if (!r.start) { const d = dist(r, bs); if (d < nd) { nd = d; near = r; } } corridor(near || st, bs); }
  // lorong tidak menembus ruangan lain: tile lorong di dalam ruangan bukan "jalan"
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) pathM[idx(x, y)] = 0;
  // tile di sekitar mulut lorong tetap kosong
  const pathNear = (x, y, rr = 1) => { for (let dy = -rr; dy <= rr; dy++) for (let dx = -rr; dx <= rr; dx++) if (inb(x + dx, y + dy) && pathM[idx(x + dx, y + dy)]) return true; return false; };

  // 3) hazard di ruangan biasa, dibatalkan kalau memutus jalan
  const flood = () => {
    const seen = new Uint8Array(N), q = [idx(st.cx, st.cy)]; seen[q[0]] = 1; let n = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % MW, y = (i / MW) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(x + dx, y + dy); if (!seen[j] && tile[j] === FLOOR) { seen[j] = 1; q.push(j); n++; } }
    }
    return [seen, n];
  };
  const countFloor = () => { let n = 0; for (let i = 0; i < N; i++) if (tile[i] === FLOOR) n++; return n; };
  for (const r of norm) {
    if (r.start || r.w < 8 || r.h < 7 || rnd() < .35) continue;
    const hw = ri(2, Math.min(4, r.w - 5)), hh = ri(2, Math.min(3, r.h - 5)), hx = ri(r.x + 2, r.x + r.w - 2 - hw), hy = ri(r.y + 2, r.y + r.h - 2 - hh);
    const set = [];
    for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) { const i = idx(x, y); if (tile[i] === FLOOR && !(x === r.cx && y === r.cy)) { set.push(i); tile[i] = th.hazard; } }
    if (flood()[1] !== countFloor()) for (const i of set) tile[i] = FLOOR;
  }
  for (let i = 0; i < N; i++) solid[i] = SOLID_T.has(tile[i]) ? 1 : 0;

  // 4) objek
  const objects = [], boxes = [], chests = [], pickups = [], mons = [];
  const freeT = (x, y) => inb(x, y) && tile[idx(x, y)] === FLOOR && !solid[idx(x, y)] && !occ[idx(x, y)];
  const occupy = (x, y) => { const i = idx(x, y); occ[i] = 1; solid[i] = 1; };
  const place = (type, x, y, v = 0) => { const o = { type, x, y, fw: 1, fh: 1, v }; objects.push(o); occupy(x, y); return o; };
  // titik acak bebas di dalam ruangan (tidak menempel lorong / tepi kalau edge = 1)
  const spot = (r, edge = 1, away) => {
    for (let k = 0; k < 60; k++) {
      const x = ri(r.x + edge, r.x + r.w - 1 - edge), y = ri(r.y + edge, r.y + r.h - 1 - edge);
      if (!freeT(x, y) || pathNear(x, y) || (away && Math.hypot(x - away[0], y - away[1]) < 2)) continue;
      // jangan menutup tile tetangga sampai jalan terputus: minimal 3 tetangga lurus kosong
      let open = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (freeT(x + dx, y + dy)) open++;
      if (open >= 3) return [x, y];
    }
    return null;
  };
  // tangga naik di ruang awal (menempel dinding atas), pemain muncul di bawahnya
  const sx = st.cx, sy = st.y; place('stairup', sx, sy);
  const start = [sx, sy + 2];
  // obor di dinding atas tiap ruangan
  for (const r of rooms) for (const x of [r.x + 1, r.x + r.w - 2]) {
    const y = r.y; if (freeT(x, y) && tile[idx(x, y - 1)] === WALL && !pathNear(x, y)) place('torch', x, y, D.theme);
  }
  // dekorasi
  for (const r of norm) if (!r.start) for (let k = ri(1, 3); k > 0; k--) { const p = spot(r, 1); if (p) place(th.deco[ri(0, th.deco.length - 1)], p[0], p[1], ri(0, 1)); }
  // Kotak Epic di tengah atas ruang boss
  const ex = bs.cx, ey = bs.y + 2; occupy(ex, ey);
  const epic = { x: ex, y: ey, key: 'epic', epic: true, opened: false, locked: true };
  chests.push(epic);
  // peti kecil, Locked Box, dan item di lantai
  let ck = 0, bk = 0, pk = 0;
  const lootRooms = norm.filter(r => !r.start);
  for (const r of lootRooms) if (rnd() < .85) { const p = spot(r, 1); if (p) { occupy(p[0], p[1]); chests.push({ x: p[0], y: p[1], key: 'c' + ck++, opened: false }); } }
  for (let k = 0; k < 3 && lootRooms.length; k++) { const p = spot(lootRooms[ri(0, lootRooms.length - 1)], 1); if (p) { occupy(p[0], p[1]); chests.push({ x: p[0], y: p[1], key: 'c' + ck++, opened: false }); } }
  for (let k = 0; k < 3 && lootRooms.length; k++) {
    const p = spot(lootRooms[ri(0, lootRooms.length - 1)], 1); if (!p) continue;
    occupy(p[0], p[1]);
    boxes.push({ id: 20000 + D.id * 100 + bk, dkey: 'b' + bk++, x: p[0], y: p[1], lock: th.locks[ri(0, th.locks.length - 1)], lv: ri(D.lv[0], D.lv[1]), opened: false, code: (0x1000 + ((rnd() * 0xEFFF) | 0)).toString(16) });
  }
  for (const r of lootRooms) for (let k = 0; k < 2; k++) {
    const x = ri(r.x + 1, r.x + r.w - 2), y = ri(r.y + 1, r.y + r.h - 2); if (!freeT(x, y)) continue;
    const roll = rnd(), kind = roll < .55 ? 'alk' : roll < .8 ? 'Patch Kit' : 'ransum CPU';
    pickups.push({ x: x * TS + 8, y: y * TS + 10, kind, n: kind === 'alk' ? ri(5, 9) + D.lv[0] : 1, key: 'p' + pk++, taken: false, bob: rnd() * 6 });
  }
  // pastikan dekorasi tidak memutus jalan: buang dekorasi terakhir sampai semua lantai terjangkau lagi
  const DECO = new Set(th.deco);
  for (let guard = 0; guard < 40; guard++) {
    const seen = new Uint8Array(N), q = [idx(start[0], start[1])]; seen[q[0]] = 1;
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % MW, y = (i / MW) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = idx(x + dx, y + dy); if (!seen[j] && !solid[j]) { seen[j] = 1; q.push(j); } } }
    let bad = false; for (let i = 0; i < N && !bad; i++) if (tile[i] === FLOOR && !solid[i] && !seen[i]) bad = true;
    if (!bad) break;
    const k = objects.map(o => DECO.has(o.type)).lastIndexOf(true); if (k < 0) break;
    const o = objects.splice(k, 1)[0], i = idx(o.x, o.y); occ[i] = 0; solid[i] = 0;
  }
  // 5) malware: 3-5 per ruangan, penjaga + mini boss di ruang boss
  const monAt = (type, x, y, lv, extra) => { const px = x * TS + 8, py = y * TS + 12; const m = Object.assign({ type, x: px, y: py, hx: px, hy: py, lv, t: rnd() * 2, wx: 0, wy: 0, stun: 0, anim: rnd() * 4, face: 1 }, extra || {}); mons.push(m); return m; };
  const freeMon = r => { for (let k = 0; k < 40; k++) { const x = ri(r.x + 1, r.x + r.w - 2), y = ri(r.y + 1, r.y + r.h - 2); if (freeT(x, y)) return [x, y]; } return null; };
  for (const r of lootRooms) for (let k = ri(3, 5); k > 0; k--) { const p = freeMon(r); if (p) monAt(th.mons[ri(0, th.mons.length - 1)], p[0], p[1], ri(D.lv[0], D.lv[1])); }
  for (let k = 0; k < 3; k++) { const p = freeMon(bs); if (p) monAt(th.mons[k % th.mons.length], p[0], p[1], D.lv[1]); }
  const boss = monAt(th.boss, bs.cx, bs.cy + 2, D.lv[1] + 1, { room: { x0: bs.x * TS, y0: bs.y * TS, x1: (bs.x + bs.w) * TS, y1: (bs.y + bs.h) * TS }, next: 1.5 });

  const reach = new Uint8Array(N); reach.set(flood()[0]);
  return dunDecos({ w: MW, h: MH, dun: D, theme: th, tile, reg, solid, pathM, occ, reach, objects, npcs: [], boxes, signs: [], kiosks: [], doors: [], mons, centers: [],
    chests, pickups, epic, boss, start, stair: [sx, sy], bossRoom: bs, rooms }, D.theme);
}

// ============================================================
//  RUANG ROOT (arena last boss)
//  Peta 40x34: ruang depan kecil (tangga naik) di atas, lorong pendek,
//  lalu aula ungu besar tempat "Author?" menunggu.
//  Bentuk datanya sama dengan dungeon supaya bisa memakai mesin dungeon & mini boss.
//  Panggil setelah MW/MH diubah ke AW/AH.
// ============================================================
const AW = 40, AH = 34;
const ATHEME = { region: 4, col: '#c38cff', sub: 'Konsol sang Author. Di sinilah kode dunia ini ditulis ulang.', mons: ['shade'], boss: 'author', locks: [], dark: .5, light: 'vio', arena: true };
function genArena() {
  const N = MW * MH, FLOOR = T.DFLOOR1, WALL = T.DWALL1;
  const tile = new Uint8Array(N).fill(WALL), reg = new Uint8Array(N).fill(4), solid = new Uint8Array(N), pathM = new Uint8Array(N), occ = new Uint8Array(N);
  const st = { x: 16, y: 2, w: 9, h: 6, start: true }, bs = { x: 4, y: 11, w: 32, h: 20, boss: true };
  for (const r of [st, bs]) { r.cx = r.x + (r.w >> 1); r.cy = r.y + (r.h >> 1); for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) tile[idx(x, y)] = FLOOR; }
  for (let y = st.y + st.h; y < bs.y; y++) for (let x = 19; x <= 21; x++) { tile[idx(x, y)] = FLOOR; pathM[idx(x, y)] = 1; }
  for (let i = 0; i < N; i++) solid[i] = SOLID_T.has(tile[i]) ? 1 : 0;
  const objects = [], mons = [];
  const place = (type, x, y, v = 0) => { objects.push({ type, x, y, fw: 1, fh: 1, v }); occ[idx(x, y)] = 1; solid[idx(x, y)] = 1; };
  const sx = st.cx, sy = st.y; place('stairup', sx, sy);
  const start = [sx, sy + 2];
  place('torch', st.x + 1, st.y, 1); place('torch', st.x + st.w - 2, st.y, 1);
  for (const x of [bs.x + 2, bs.x + 9, bs.x + bs.w - 10, bs.x + bs.w - 3]) place('torch', x, bs.y, 1);
  for (const [x, y] of [[bs.x + 4, bs.y + 4], [bs.x + bs.w - 5, bs.y + 4], [bs.x + 4, bs.y + bs.h - 4], [bs.x + bs.w - 5, bs.y + bs.h - 4]]) place('pillar', x, y);
  const px = bs.cx * TS + 8, py = (bs.cy + 1) * TS + 12;
  const boss = { type: 'author', x: px, y: py, hx: px, hy: py, lv: 34, t: 0, wx: 0, wy: 0, stun: 0, anim: 0, face: -1, next: 1.5,
    room: { x0: bs.x * TS, y0: bs.y * TS, x1: (bs.x + bs.w) * TS, y1: (bs.y + bs.h) * TS } };
  mons.push(boss);
  const reach = new Uint8Array(N); for (let i = 0; i < N; i++) reach[i] = tile[i] === FLOOR ? 1 : 0;
  return dunDecos({ w: MW, h: MH, arena: true, theme: ATHEME, tile, reg, solid, pathM, occ, reach, objects, npcs: [], boxes: [], signs: [], kiosks: [], doors: [], mons, centers: [],
    chests: [], pickups: [], epic: null, boss, start, stair: [sx, sy], bossRoom: bs, rooms: [st, bs] }, 4);
}
