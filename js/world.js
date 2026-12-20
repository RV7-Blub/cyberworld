'use strict';
// ============================================================
//  CYBERWORLD - world.js
//  Generator dunia open world: 5 region, jalan, sungai data,
//  objek (pohon, rumah, kristal), NPC, monster, dan Locked Box.
// ============================================================

const MW = 180, MH = 140, TS = 16;
const T = {
  GRASS_V: 0, PATH_V: 1, PLAZA: 2, GRASS_P: 3, TALL: 4, FLOWER: 5, DIRT: 6, STREAM: 7, BRIDGE: 8,
  CFLOOR: 9, CPATH: 10, CWALL: 11, MUD: 12, SWATER: 13, BOARD: 14, METAL: 15, MPATH: 16, CWALL2: 17, FIRE: 18, GATE: 19,
};
const SOLID_T = new Set([T.STREAM, T.CWALL, T.SWATER, T.CWALL2, T.FIRE, T.GATE]);
const ANIM_T = { [T.STREAM]: 6, [T.SWATER]: 3, [T.FIRE]: 8, [T.GATE]: 6 };
const MINI_COL = ['#3e8948', '#7f8a99', '#aab5c4', '#4fa84a', '#3c8f43', '#5cbb55', '#a8714e', '#2a6fb5', '#8a5a3a',
  '#2e2440', '#43365c', '#150f1f', '#3f4a2e', '#22403a', '#8a5a3a', '#2e3244', '#464b62', '#1f2233', '#b13e53', '#ef7d57'];

const REGIONS = [
  { name: 'Localhost Village', lv: 'Lv 1–5', dark: 0, col: '#a7f070', sub: 'Kota awal. Rumah para Script Kiddie.' },
  { name: 'Packet Plains', lv: 'Lv 5–12', dark: 0, col: '#73eff7', sub: 'Padang rumput dialiri sungai data.' },
  { name: 'Hash Caverns', lv: 'Lv 12–18', dark: .5, col: '#d4a8ff', sub: 'Gua kristal hash yang gelap.' },
  { name: 'SQL Swamp', lv: 'Lv 18–25', dark: .32, col: '#9fd8c8', sub: 'Rawa tabel database yang bocor.' },
  { name: 'Kernel Citadel', lv: 'Lv 25–30', dark: .45, col: '#ef7d57', sub: 'Benteng terakhir. Hanya Root yang boleh masuk.' },
];
const VIL = { x: 90, y: 108, r: 13 };
const CIT = { x0: 62, x1: 118, y0: 4, y1: 30, gx: 90 };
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
  warden: { name: 'Firewall Warden', spd: 0, sz: 32, boss: true, weak: null, hpm: 10, dm: 3 },
};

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

function genWorld() {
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
  { const x = CIT.gx + 3, y = CIT.y1 + 1; clearTo(x, y); place('sign', x, y, 1, 1); signs.push({ x, y, text: 'KERNEL CITADEL  (Lv 25–30)\nGerbang Firewall: akses hanya untuk Root.\nSyarat masuk: Lv 25.' }); }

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
  const start = idx(VIL.x, VIL.y + 3); const q = [start]; reach[start] = 1;
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % MW, y = (i / MW) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (!inb(xx, yy)) continue;
      const j = idx(xx, yy); if (!reach[j] && !solid[j]) { reach[j] = 1; q.push(j); }
    }
  }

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

  // pusat region (untuk label peta)
  const cen = REGIONS.map(() => [0, 0, 0]);
  for (let i = 0; i < N; i++) { const c = cen[reg[i]]; c[0] += i % MW; c[1] += (i / MW) | 0; c[2]++; }
  const centers = cen.map(c => [c[0] / c[2], c[1] / c[2]]);
  centers[0] = [VIL.x, VIL.y]; centers[4] = [CIT.gx, 16];

  return { tile, reg, solid, pathM, occ, reach, objects, npcs, boxes, signs, kiosks, doors, mons, centers };
}

// Gambar tanah dunia ke satu kanvas besar (sekali saja)
function bakeWorld(W) {
  const g = mkCanvas(MW * TS, MH * TS), c = g.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = W.tile[idx(x, y)], v = (hash2(x, y, 1) * 4) | 0;
    let img;
    if (t === T.CWALL || t === T.CWALL2) {
      const below = y + 1 < MH ? W.tile[idx(x, y + 1)] : t;
      const front = below !== t && below !== T.GATE;
      img = front ? TIMG[t === T.CWALL ? 'CWALL_F' : 'CWALL2_F'][v] : TIMG[t][v];
    } else if (ANIM_T[t]) img = TIMG[t][0];
    else img = TIMG[t][v];
    c.drawImage(img, x * TS, y * TS);
  }
  W.ground = g;

  const m = mkCanvas(MW, MH), mc = m.getContext('2d');
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { mc.fillStyle = MINI_COL[W.tile[idx(x, y)]]; mc.fillRect(x, y, 1, 1); }
  for (const o of W.objects) {
    mc.fillStyle = o.type === 'house' ? '#c2c9d6' : o.type === 'crystal' ? C.vio : o.type === 'kiosk' ? C.lg : o.type === 'tree' ? '#1f6b3e' : o.type === 'fountain' ? C.c : '#2a2a2a';
    mc.fillRect(o.x, o.y, o.fw, o.fh);
  }
  W.mini = m;
}
