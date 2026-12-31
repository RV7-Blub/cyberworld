'use strict';
// ============================================================
//  CYBERWORLD - game.js
//  Loop game, input, kamera, render, NPC & dialog, combat real-time,
//  skill tools, inventory, party John the Ripper + clue, Locked Box.
// ============================================================

buildSprites(); homeSprites(); farmSprites(); petiSprites(); masakSprites(); kampungSprites(); kerajaanSprites(); ceritaSprites(); patungSprites(); warmFx();
buildTiles();
let W = genWorld(); // dunia aktif: overworld, dungeon, atau rumah yang sedang dimasuki
homeSetup(W); ceritaPasang(W); patungPasang(W);
bakeWorld(W);
const OW = W;

const $ = id => document.getElementById(id);
const cvs = $('screen'), sctx = cvs.getContext('2d');
const buf = mkCanvas(1, 1), bctx = buf.getContext('2d');
let S = 3, VW = 0, VH = 0;
function resize() {
  cvs.width = innerWidth; cvs.height = innerHeight;
  S = Math.max(2, Math.round(innerHeight / (16 * 14)));
  VW = Math.ceil(innerWidth / S); VH = Math.ceil(innerHeight / S);
  buf.width = VW; buf.height = VH;
  sctx.imageSmoothingEnabled = false; bctx.imageSmoothingEnabled = false;
}
addEventListener('resize', resize); resize();

// ---------------- STATE ----------------
let VK = null; // naga Kali penjaga desa (lihat bagian NAGA KALI PENJAGA DESA)
const SAVE_KEY = 'cyberworld_save_v1';
const G = {
  mode: 'title', t: 0, lv: 1, exp: 0, alk: 0, btc: 0, hp: 100, cpu: 50, flags: {}, inv: { ping: 1 }, invOrder: ['ping'], seen: ['ping'], johnWeapon: null, dangerT: 99, borrowed: null, equip: { helm: null, badan: null, celana: null, shield: null }, shieldCd: 0,
  hot: ['ping', null, null, null, null, null, null, null, null, null], sel: 0, bombs: [], press: false, skill: null, anims: [], scanned: [],
  playT: 0, dst: {}, harv: {}, home: { lv: 0, x: null, y: null, job: null, until: null, clr: [], tk: null }, place: null, dun: null, eshots: [], bossM: null,
  region: -1, regPend: -1, regT: 0, dark: 0, cam: { x: 0, y: 0 }, shake: 0,
  parts: [], shots: [], fx: [], texts: [], cds: {}, sinceHit: 99, stealth: 0, crit: false, lowClueAt: 0, invSel: 0,
  p: { x: VIL.x * TS + 8, y: (VIL.y + 3) * TS + 10, dir: 'down', moving: false, anim: 0, inv: 0, atkT: 0 },
};
const expNeed = lv => 40 + lv * 20 + lv * lv * 2; // satu dungeon penuh = sekitar 2-5 level
const maxHP = () => Math.round((90 + G.lv * 10 + (setBonus() ? setBonus().hp : 0)) * (1 + masakBuff('hp'))), maxCPU = () => 45 + G.lv * 5;
const atk = () => 8 + G.lv * 2;
const rankOf = lv => lv < 5 ? 'Script Kiddie' : lv < 12 ? 'Pentester' : lv < 18 ? 'Red Teamer' : lv < 25 ? 'Exploit Dev' : lv < 30 ? 'Elite Hacker' : 'ROOT';
const hasTool = n => { const t = TOOLS.find(t => t.n === n); return (t && G.lv >= t.lv) || G.borrowed === n; };
// ---------------- KEUANGAN ----------------
// Dua mata uang dengan kurs tetap. Alkoin (ALK) untuk belanja harian, Botcoin (BTC) langka dan bernilai tinggi.
// Nanti dipakai untuk membeli item di shop.
const COINS = {
  alk: { name: 'Alkoin', sym: 'ALK', col: '#94b0c2' },
  btc: { name: 'Botcoin', sym: 'BTC', col: '#ffcd75' },
};
const BTC_RATE = 1000; // 1 BTC = 1000 ALK
const walletValue = () => G.alk + G.btc * BTC_RATE; // total kekayaan dalam ALK
function addCoin(kind, n, x, y) {
  if (!n) return;
  G[kind] = Math.max(0, G[kind] + n);
  if (n > 0) markNew(kind);
  if (x !== undefined) floatText(x, y, `+${n} ${COINS[kind].sym}`, COINS[kind].col);
  updateWallet();
}
// bayar pakai satu mata uang; false kalau saldo kurang (untuk shop nanti)
function spendCoin(kind, n) {
  if (G[kind] < n) return false;
  G[kind] -= n; updateWallet(); return true;
}
// ---------------- TIER ITEM ----------------
const TIERS = {
  common: { name: 'Common', col: '#94b0c2' },
  rare: { name: 'Rare', col: '#41a6f6' },
  epic: { name: 'Epic', col: '#d4a8ff' },
  mythic: { name: 'Mythic', col: '#ffcd75' },
};
const tierOf = n => (GEAR[n] && GEAR[n].tier) || (ITEMS[n] && ITEMS[n].tier) || null;
// Katalog shop Proxy si Pedagang. cur: alk / btc, lv: syarat level.
// Senjata & perisai (item hotbar selain Patch Kit) hanya bisa dibeli sekali.
const SHOP = {
  buy: [
    { item: 'Patch Kit', price: 60, cur: 'alk' },
    { item: 'ransum CPU', price: 50, cur: 'alk' },
    { item: 'exploit.py', price: 150, cur: 'alk' },
    { item: 'proxy chain', price: 200, cur: 'alk' },
    { item: 'Panah Paket', price: 400, cur: 'alk' },
    { item: 'Perisai Firewall', price: 500, cur: 'alk' },
    { item: 'Bom Logika', price: 600, cur: 'alk' },
    { item: 'Helm Antivirus', price: 300, cur: 'alk' },
    { item: 'Rompi Antivirus', price: 500, cur: 'alk' },
    { item: 'Celana Antivirus', price: 350, cur: 'alk' },
    { item: 'Perisai Sandbox', price: 600, cur: 'alk' },
    { item: 'Helm Enkripsi', price: 900, cur: 'alk', lv: 10 },
    { item: 'Zirah Enkripsi', price: 1500, cur: 'alk', lv: 10 },
    { item: 'Celana Enkripsi', price: 1000, cur: 'alk', lv: 10 },
    { item: 'Perisai VPN', price: 1600, cur: 'alk', lv: 10 },
    { item: 'Helm Honeypot', price: 2, cur: 'btc', lv: 18 },
    { item: 'Zirah Honeypot', price: 3, cur: 'btc', lv: 18 },
    { item: 'Celana Honeypot', price: 2, cur: 'btc', lv: 18 },
    { item: 'Perisai Honeypot', price: 3, cur: 'btc', lv: 18 },
    { item: 'Pisau Bit', price: 250, cur: 'alk' },
    { item: 'Golok Cookie', price: 350, cur: 'alk', lv: 3 },
    { item: 'Pedang Kilobyte', price: 1500, cur: 'alk', lv: 8 },
    { item: 'Pedang Megabyte', price: 2500, cur: 'alk', lv: 11 },
    { item: 'Pedang Gigabyte', price: 4, cur: 'btc', lv: 15 },
    { item: 'Busur Megabit', price: 1500, cur: 'alk', lv: 8 },
    { item: 'Busur Gigabit', price: 4, cur: 'btc', lv: 15 },
  ],
  sell: [
    { item: 'wordlist.txt', price: 40, cur: 'alk' },
    { item: 'SSH key', price: 120, cur: 'alk' },
    { item: 'fragmen 0-day', price: 300, cur: 'alk' },
  ],
  swap: [ // kurs tetap BTC_RATE
    { from: 'alk', to: 'btc' },
    { from: 'btc', to: 'alk' },
  ],
};
const owned = n => G.inv[n] > 0 || G.johnWeapon === n;
const buyOnce = n => (!!GEAR[n] && GEAR[n].kind !== 'heal' && !GEAR[n].stack) || !!ARMOR[n];
// ---------------- PERLENGKAPAN (armor + shield) ----------------
// Slot di inventory: helm, badan, celana, shield. Armor mengurangi damage yang masuk.
// Shield bekerja otomatis: memblok penuh satu serangan, lalu menunggu cooldown.
const EQ_SLOTS = [['helm', 'HELM'], ['badan', 'BADAN'], ['celana', 'CELANA'], ['shield', 'SHIELD']];
// satu set per tier: helm + badan + celana (+ shield sendiri). Bonus set aktif kalau 3 bagian dari set yang sama.
const ARMOR_SETS = {
  av: { name: 'Set Antivirus', tier: 'common', hp: 20 },
  enc: { name: 'Set Enkripsi', tier: 'rare', hp: 40 },
  hon: { name: 'Set Honeypot', tier: 'epic', hp: 70, pas: 'thorns' },
  qt: { name: 'Set Quantum', tier: 'mythic', hp: 120, pas: 'regen' },
};
const SET_PAS = { thorns: 'DURI: 30% damage yang kamu terima dipantulkan ke malware penyerang', regen: 'REGEN: Integrity pulih 1% per detik, walau sedang bertarung' };
// [nama, slot, set, pengurangan damage, jeda shield, efek shield, deskripsi]
const ARMOR_LIST = [
  ['Helm Antivirus', 'helm', 'av', .05, 0, null, 'Helm biru dengan visor pemindai. Menyaring serangan yang mengarah ke kepala.'],
  ['Rompi Antivirus', 'badan', 'av', .10, 0, null, 'Zirah dada berlambang centang hijau, tanda sistem bersih. Bagian armor paling tebal.'],
  ['Celana Antivirus', 'celana', 'av', .05, 0, null, 'Celana zirah bergaris data cyan. Ringan, tapi tetap meredam serangan.'],
  ['Perisai Sandbox', 'shield', 'av', 0, 8, null, 'Perisai yang mengurung serangan di dalam sandbox. Bekerja sendiri tanpa CPU: serangan pertama yang mengenaimu langsung diblok penuh, lalu perisai perlu jeda untuk siap lagi.'],
  ['Helm Enkripsi', 'helm', 'enc', .07, 0, null, 'Helm baja perak yang dienkripsi AES-256. Serangan yang mengenainya hanya terbaca sebagai sampah acak.'],
  ['Zirah Enkripsi', 'badan', 'enc', .14, 0, null, 'Zirah perak bergembok emas. Setiap pelatnya dikunci dengan kunci yang berbeda.'],
  ['Celana Enkripsi', 'celana', 'enc', .07, 0, null, 'Celana zirah perak dengan pelindung lutut terenkripsi.'],
  ['Perisai VPN', 'shield', 'enc', 0, 6.5, null, 'Perisai yang membelokkan serangan lewat terowongan terenkripsi. Memblok penuh satu serangan, jedanya lebih singkat dari Perisai Sandbox.'],
  ['Helm Honeypot', 'helm', 'hon', .09, 0, null, 'Helm emas berjambul merah. Malware tertarik menyerangnya, lalu terjebak.'],
  ['Zirah Honeypot', 'badan', 'hon', .18, 0, null, 'Zirah emas berpola sarang madu. Umpan sempurna yang ternyata sangat keras.'],
  ['Celana Honeypot', 'celana', 'hon', .09, 0, null, 'Celana zirah emas dengan lutut berlapis madu yang lengket.'],
  ['Perisai Honeypot', 'shield', 'hon', 0, 5, 'reflect', 'Perisai umpan. Memblok penuh satu serangan lalu memantulkan damage besar ke malware penyerang.'],
  ['Helm Quantum', 'helm', 'qt', .11, 0, null, 'Helm dari superposisi qubit. Ada di semua tempat sekaligus, jadi serangan sering meleset.'],
  ['Zirah Quantum', 'badan', 'qt', .22, 0, null, 'Zirah ungu berinti atom yang berpendar. Tidak bisa dipecahkan, bahkan oleh komputer kuantum.'],
  ['Celana Quantum', 'celana', 'qt', .11, 0, null, 'Celana zirah ungu-emas yang terikat secara kuantum dengan helm dan zirahnya.'],
  ['Perisai Air Gap', 'shield', 'qt', 0, 4, 'blast', 'Perisai yang memutus semua koneksi. Memblok penuh satu serangan lalu melepas ledakan yang mendorong dan melukai malware di sekitarmu.'],
];
const ARMOR = {};
for (const [n, slot, set, def, cd, fx] of ARMOR_LIST) {
  ARMOR[n] = { slot, set, def, cd, fx, tier: ARMOR_SETS[set].tier, icon: `arm_${set}_${slot}` };
}
const EQ_NAME = Object.fromEntries(EQ_SLOTS);
const playerSpr = () => { const e = G.equip, st = k => fragTema(k) || (e[k] && ARMOR[e[k]].set); return playerLook(st('helm'), st('badan'), st('celana')); }; // fragmen boss mengganti tampilannya
function refreshAvatar() { const c = $('avaCv'); if (!c) return; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(playerSpr().down[0], 0, 0); } // kanvas 24x24: potret kepala & badan
const armorDef = () => Object.values(G.equip).reduce((s, n) => s + (n && ARMOR[n].def || 0), 0);
function setBonus() { // set lengkap = helm, badan, celana dari set yang sama
  const s = G.equip.helm && ARMOR[G.equip.helm].set;
  return s && ['badan', 'celana'].every(k => G.equip[k] && ARMOR[G.equip[k]].set === s) ? ARMOR_SETS[s] : null;
}
// item Mythic dari Locked Box Lv 25+: satu peluang per box, item dipilih acak dari yang belum dimiliki
const MYTHIC_BOX = { items: ['Pedang Zettabyte', 'Pedang /dev/null', 'Busur Terabit', 'Helm Quantum', 'Zirah Quantum', 'Celana Quantum', 'Perisai Air Gap'], minLv: 25, chance: .05, dropChance: .015 };
// Piramida pedang: Common 6 · Rare 5 · Epic 4 (satu per region tempur) · Mythic 2
const SWORD_DROP = {
  common: ['Pedang Nibble', 'Belati Cache', 'Parang Pixel', 'Pisau Bit', 'Golok Cookie'], // drop malware & peti dungeon
  rare: ['Katana Ethernet', 'Pedang Router', 'Rapier Proxy'], // Locked Box Lv 8+
  monChance: .03, chestChance: .07, boxChance: .08, boxLv: 8,
  epicChance: .004, // pedang Epic region dari malware region itu, jarang sekali
};
const regionSword = r => Object.keys(GEAR).find(n => GEAR[n].sword && GEAR[n].tier === 'epic' && GEAR[n].region === r);
const pickNew = l => { const f = l.filter(n => !owned(n)); return f.length ? f[(Math.random() * f.length) | 0] : null; };
function swordFound(n, from) {
  addItem(n); const t = GEAR[n].tier;
  if (t === 'epic' || t === 'mythic') { setTimeout(() => { banner(`PEDANG ${TIERS[t].name.toUpperCase()}!`, `${n} didapat dari ${from}`, TIERS[t].col); chime(); setTimeout(chime, 300); }, 300); }
  else { toast(`Pedang ${TIERS[t].name}: ${n}`, `Didapat dari ${from}.`, 2600); chime(); }
}
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

function initMon(m) { const d = MON[m.type]; m.mk = modeHp(m); m.maxhp = Math.round((20 + m.lv * 12) * (d.hpm || 1) * m.mk); m.hp = m.maxhp; m.cd = 0; m.hit = 0; m.scan = 0; m.dead = false; }
for (const m of W.mons) initMon(m);

// ---------------- AUDIO ----------------
let AC = null, SFX = null; // SFX = gain master efek suara, volumenya diatur di js/sistem.js (G.sfxVol)
function audioCtx() {
  if (!AC) {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    SFX = AC.createGain(); SFX.gain.value = G.sfxVol ?? 1; SFX.connect(AC.destination);
  }
  return AC;
}
function beep(f, d = .06, type = 'square', v = .035) {
  try {
    audioCtx();
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = v;
    g.gain.exponentialRampToValueAtTime(.0001, AC.currentTime + d);
    o.connect(g); g.connect(SFX); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { }
}
const chime = () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, .12, 'square', .04), i * 80)); };

// ---------------- INPUT ----------------
const keys = {};
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
  keys[e.code] = true;
  if (e.repeat) return;
  if (EXT.emit('key', e.code, e)) return;
  const act = e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter';
  if (G.mode === 'title') { if (e.code === 'Enter') startGame(hasSave()); return; }
  if (G.mode === 'play' && G.place) placeKey(e.code); // sedang memilih lokasi rumah
  else if (G.mode === 'play') {
    if (act) interact();
    else if (e.code === 'KeyM') openMap();
    else if (e.code === 'KeyI') openInv();
    else if (e.code === 'KeyP') openProfile();
    else if (e.code === 'KeyR') useSkill();
    else if (e.code === 'KeyQ') dodge();
    else if (/^Digit\d$/.test(e.code)) { const n = +e.code.slice(5); selectSlot(n === 0 ? 9 : n - 1); }
    else if (e.code === 'Backquote') gainExp(expNeed(G.lv) - G.exp); // cheat tes: naik 1 level
    else if (e.code === 'F9') { e.preventDefault(); cheatAll(); } // cheat tes: semua item + Lencana Kali + Lv 30 + John
  } else if (G.mode === 'dialog') {
    const L = DLG.lines[DLG.i];
    if (L.choices && DLG.shown >= L.text.length && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(e.code)) {
      const d = ['ArrowLeft', 'ArrowUp', 'KeyA', 'KeyW'].includes(e.code) ? -1 : 1;
      DLG.sel = (DLG.sel + d + L.choices.length) % L.choices.length; renderDialog(); beep(700, .03);
    } else if (act) advanceDialog();
  }
  else if (G.mode === 'clue') { if (act) advanceClue(); }
  else if (G.mode === 'inv') invKey(e.code);
  else if (G.mode === 'prof') profKey(e.code);
  else if (G.mode === 'shop') shopKey(e.code);
  else if (G.mode === 'map') { if (e.code === 'KeyM' || e.code === 'Escape' || act) closeMap(); }
  else if (G.mode === 'hack') { if (act && G.hackDone) closeHack(); }
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
// Mouse: klik kiri = serang, kursor = arah bidikan
const mouse = { x: 0, y: 0, on: false };
cvs.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; });
cvs.addEventListener('mousedown', e => { if (e.button === 2 && G.mode === 'play') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; if (G.place) placeStop(true); else useSkill(); } if (e.button === 0) { keys.Mouse0 = true; if (G.mode === 'play' && G.place) { mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; keys.Mouse0 = false; placeMove(); return placeConfirm(); } if (G.mode === 'play') G.press = true; mouse.x = e.clientX; mouse.y = e.clientY; mouse.on = true; } });
addEventListener('mouseup', e => { if (e.button === 0) keys.Mouse0 = false; });
// Klik kiri di mana saja = lanjut dialog & clue. Pilihan jawaban tetap harus diklik tepat di tombolnya.
const KLIK_JEDA = 300; // ms setelah kotak terbuka, supaya klik serangan yang beruntun tidak melewati teks pertama
addEventListener('mousedown', e => {
  if (e.button !== 0 || (G.mode !== 'dialog' && G.mode !== 'clue')) return;
  keys.Mouse0 = false; G.press = false; // klik penutup dialog tidak ikut menyerang
  const D = G.mode === 'dialog' ? DLG : CLUE; if (!D || !D.buka || performance.now() - D.buka < KLIK_JEDA) return;
  if (G.mode === 'clue') return advanceClue();
  const L = DLG.lines[DLG.i]; if (L.choices && DLG.shown >= L.text.length) return;
  advanceDialog();
});
cvs.addEventListener('contextmenu', e => e.preventDefault());
// scroll mouse = ganti slot hotbar (seperti Minecraft)
let wheelT = 0;
addEventListener('wheel', e => {
  if (G.mode !== 'play') return;
  e.preventDefault();
  const now = performance.now(); if (now - wheelT < 70 || !e.deltaY) return; wheelT = now;
  selectSlot((G.sel + (e.deltaY > 0 ? 1 : -1) + 10) % 10);
}, { passive: false });
const down = (...c) => c.some(k => keys[k]);

// ---------------- SAVE ----------------
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch (e) { return false; } }
function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      x: G.dun ? G.dun.x * TS + 8 : G.p.x, y: G.dun ? (G.dun.y + 1) * TS + 10 : G.p.y, lv: G.lv, playT: G.playT, dst: G.dst, harv: pruneHarv(), home: G.home, exp: G.exp, alk: G.alk, btc: G.btc, flags: G.flags, inv: G.inv, invOrder: G.invOrder, seen: G.seen, johnWeapon: G.johnWeapon, equip: G.equip, hot: G.hot, sel: G.sel, skill: G.skill, ext: EXT.pack(),
      opened: OW.boxes.filter(b => b.opened && !b.drop).map(b => b.id),
    }));
    return true;
  } catch (e) { return false; }
}
function load() {
  markNew.mute = true; // item yang ditambahkan saat memuat save tidak memunculkan pop-up
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (!s) return;
    G.p.x = s.x; G.p.y = s.y; G.lv = s.lv; G.exp = s.exp; G.alk = s.alk || 0; G.btc = s.btc || 0; G.flags = s.flags || {}; G.inv = s.inv || {};
    G.invOrder = s.invOrder || Object.keys(G.inv);
    G.playT = s.playT || 0; G.dst = s.dst || {}; G.harv = s.harv || {};
    if (applyHarv(OW)) bakeMini(OW);
    homeLoad(s.home);
    for (const id of s.opened || []) { const b = OW.boxes.find(b => b.id === id); if (b) b.opened = true; }
    if (!G.inv.ping) { G.inv.ping = 1; G.invOrder.unshift('ping'); }
    G.skill = s.skill || null;
    G.johnWeapon = s.johnWeapon || null;
    for (const [k] of EQ_SLOTS) { const n = s.equip && s.equip[k]; G.equip[k] = n && ARMOR[n] && ARMOR[n].slot === k && G.inv[n] > 0 ? n : null; }
    if (s.hot) { G.hot = s.hot; G.sel = s.sel || 0; }
    else { // save lama: susun hotbar dari item yang dimiliki
      G.hot = Array(10).fill(null); let k = 0;
      for (const n of Object.keys(GEAR)) if (hasGear(n)) G.hot[k++] = n;
    }
    if (G.flags.tutBox && !G.inv['Pedang Byte']) addItem('Pedang Byte');
    if (G.flags.john) removeJohnNPC();
    if (G.flags.gateOpen) openGate(true);
    checkKali(true); // save lama yang sudah Lv 30: lencana langsung dimiliki
    if (G.flags.kali && !G.flags.kaliScene) whenPlay(kaliArrive, 2500); // adegan naga Kali belum pernah diputar
    if (G.flags.authorBack) spawnAuthorNPC();
    if (G.flags.bobDown) spawnVillageKali(); // naga Kali menjaga desa setelah Bob kalah
    if (hitP(G.p.x, G.p.y)) { G.p.x = VIL.x * TS + 8; G.p.y = (VIL.y + 3) * TS + 10; } // posisi di save sekarang tertutup: pindah ke alun-alun (diperiksa setelah gerbang & NPC diatur)
    // save lama belum punya daftar item yang pernah didapat: anggap semua milik pemain sudah pernah dilihat
    G.seen = s.seen || [...Object.keys(G.inv), ...['alk', 'btc'].filter(k => G[k] > 0)];
    for (const n of Object.keys(G.inv)) if (!G.seen.includes(n)) G.seen.push(n);
    EXT.unpack(s.ext);
  } catch (e) { load.bad = true; console.warn('load', e); } // js/sistem.js mematikan autosave kalau save tidak termuat utuh
  markNew.mute = false;
}

// ---------------- HUD ----------------
// Hotbar bawah: item serang & bertahan yang dipasang pemain. Slot terpilih = item yang dipegang.
function buildHotbar() {
  const el = $('skills'); el.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const n = G.hot[i], g = n && GEAR[n], d = document.createElement('div');
    d.className = 'sk ' + (g ? (g.type === 'serang' ? 'atk' : 'def') : 'empty') + (i === G.sel ? ' held' : '') + (g && !hasGear(n) ? ' none' : '');
    if (g) {
      d.dataset.item = n; d.title = n + ' (' + g.type + ')';
      const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[g.icon], 0, 0); d.appendChild(c);
    }
    d.insertAdjacentHTML('beforeend', `<span class="key">${(i + 1) % 10}</span>` +
      (g ? `<span class="cnt">${g.kind === 'heal' || g.stack ? 'x' + (G.inv[n] || 0) : g.job === 'water' ? canLeft() : g.cpu ? g.cpu : ''}</span><i class="cd" style="height:0"></i>` : '') +
      (g && g.tier && g.tier !== 'common' ? `<b class="tbar t-${g.tier}"></b>` : ''));
    d.onclick = () => { if (G.mode === 'play') selectSlot(i); };
    el.appendChild(d);
  }
  // 1 slot khusus skill (tools), dipakai dengan klik kanan / R
  const n = G.skill, ss = document.createElement('div');
  ss.className = 'sk skill' + (n ? '' : ' empty') + (n && !hasTool(n) ? ' none' : '');
  if (n) { ss.dataset.skill = n; ss.title = `Skill: ${n} (klik kanan / R)`; const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.skill[n], 0, 0); ss.appendChild(c); }
  else ss.title = 'Slot skill kosong. Pasang di Profile [P].';
  ss.insertAdjacentHTML('beforeend', `<span class="key">R</span><span class="cnt"></span><i class="cd" style="height:0"></i>`);
  ss.onclick = () => { if (G.mode === 'play') useSkill(); };
  el.appendChild(ss);
}
function updateHUD() {
  $('ptitle').textContent = rankOf(G.lv); $('plv').textContent = 'Lv ' + G.lv;
  fitRank();
  const need = expNeed(G.lv);
  $('expBar').style.width = Math.min(100, G.exp / need * 100) + '%'; $('expTxt').textContent = G.exp + '/' + need;
  buildHotbar();
  $('party').hidden = !G.flags.john;
  updateWallet();
  updateBars();
}
function updateWallet() {
  if (!updateWallet.drawn && SPR.item) { $('alkCv').getContext('2d').drawImage(SPR.item.alk, 0, 0); $('btcCv').getContext('2d').drawImage(SPR.item.btc, 0, 0); updateWallet.drawn = true; }
  const a = G.alk.toLocaleString('id-ID'), b = G.btc.toLocaleString('id-ID');
  if ($('alkTxt').textContent !== a) $('alkTxt').textContent = a;
  if ($('btcTxt').textContent !== b) $('btcTxt').textContent = b;
}
// nama rank mengecil sendiri kalau tidak muat di panel stat
function fitRank() {
  const el = $('ptitle'); el.style.fontSize = '';
  for (let f = 10; f > 6 && el.scrollWidth > el.clientWidth; f--) el.style.fontSize = (f - 1) + 'px';
}
addEventListener('resize', () => { if (G.mode !== 'title') fitRank(); });
let lastBars = '';
function updateBars() {
  const hp = Math.max(0, Math.ceil(G.hp)), cpu = Math.floor(G.cpu), mh = maxHP(), mc = maxCPU();
  const key = hp + '|' + cpu + '|' + mh;
  if (key !== lastBars) {
    lastBars = key;
    $('hpBar').style.width = (hp / mh * 100) + '%'; $('hpTxt').textContent = hp + '/' + mh;
    $('hpBar').style.filter = hp < mh * .3 ? 'hue-rotate(-90deg) saturate(2)' : '';
    $('cpuBar').style.width = (cpu / mc * 100) + '%'; $('cpuTxt').textContent = cpu + '/' + mc;
  }
  for (const d of $('skills').children) {
    if (d.dataset.skill) {
      const k = d.dataset.skill, cd = G.cds['@' + k] || 0;
      d.lastChild.style.height = (cd > 0 ? cd / SKILLS[k].cd * 100 : 0) + '%';
      const c = d.querySelector('.cnt'), t = cd > 0 ? Math.ceil(cd) + 's' : ''; if (c.textContent !== t) c.textContent = t;
      continue;
    }
    const n = d.dataset.item; if (!n) continue;
    const cd = G.cds[n] || 0; d.lastChild.style.height = (cd > 0 ? cd / GEAR[n].cd * 100 : 0) + '%';
  }
  const b = [];
  if (G.crit) b.push('⚡ exploit.py: serangan berikutnya CRIT');
  if (G.stealth > 0) b.push(`🕶 proxy chain: ${Math.ceil(G.stealth)} dtk`);
  if (masakHud()) b.push(masakHud());
  if (G.shield > 0) b.push(`🛡 Perisai Firewall: ${Math.ceil(G.shield)} dtk`);
  for (const k in STATUS) if (G.ps[k] > 0) b.push(`${STATUS[k].ic} ${STATUS[k].name}: ${STATUS[k].info} (${Math.ceil(G.ps[k])} dtk)`);
  b.push(...fragHud());
  if ((G.cds['@dodge'] || 0) > 0) b.push(`💨 Dodge [Q]: ${G.cds['@dodge'].toFixed(1)} dtk`);
  if (G.equip.shield) b.push(G.shieldCd > 0 ? `🔰 ${G.equip.shield}: siap dalam ${Math.ceil(G.shieldCd)} dtk` : `🔰 ${G.equip.shield}: SIAP`);
  const bt = b.join('\n'); if ($('buffs').textContent !== bt) { $('buffs').textContent = bt; $('buffs').style.whiteSpace = 'pre'; }
}
let toastT = 0;
function toast(a, b = '', ms = 3000) {
  const el = $('toast'); el.querySelector('.t1').textContent = a; el.querySelector('.t2').textContent = b;
  el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms);
}
function banner(a, b, col) {
  const el = $('banner'); el.querySelector('.b1').textContent = a; el.querySelector('.b2').textContent = b;
  el.querySelector('.b1').style.color = col || '#f4f4f4';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
}
// ---- pop-up ITEM BARU: muncul sekali saat item (atau koin) pertama kali didapat ----
const COIN_INFO = {
  alk: { type: 'Mata uang', desc: 'Mata uang harian dari malware dan Locked Box. Dipakai belanja di shop Proxy.' },
  btc: { type: 'Mata uang langka', desc: 'Koin langka bernilai tinggi. 1 BTC = 1.000 ALK.' },
};
const NEWQ = [];
function markNew(name) {
  if (markNew.mute || !name || G.seen.includes(name)) return;
  G.seen.push(name); NEWQ.push(name);
  if (!markNew.busy) showNew();
}
function showNew() {
  const name = NEWQ.shift(), el = $('newItem');
  if (!name) { markNew.busy = false; return; }
  markNew.busy = true;
  const coin = COINS[name], def = coin ? COIN_INFO[name] : ITEMS[name] || { icon: 'txt', type: 'Item', desc: '' };
  const tr = coin ? null : tierOf(name);
  const cv = $('niCv').getContext('2d'); cv.clearRect(0, 0, 16, 16); cv.drawImage(SPR.item[coin ? name : def.icon] || SPR.item.txt, 0, 0);
  const nm = el.querySelector('.ni-n'); nm.textContent = coin ? `${coin.name} (${coin.sym})` : name;
  nm.style.color = coin ? coin.col : tr ? TIERS[tr].col : '#f4f4f4';
  el.querySelector('.ni-t').textContent = (tr ? TIERS[tr].name + ' · ' : '') + def.type;
  el.querySelector('.ni-d').textContent = (def.desc || '').split('\n')[0].split(/(?<=\.)\s/)[0]; // kalimat pertama saja
  el.className = 'panel' + (tr ? ' t-' + tr : '');
  void el.offsetWidth; el.classList.add('show');
  chime();
  setTimeout(() => { el.classList.remove('show'); setTimeout(showNew, 350); }, 3500);
}
function flash(red) { const f = $('flash'); f.className = red ? 'red' : ''; void f.offsetWidth; f.classList.add('go'); }
const bounceText = () => { const t = G.texts[G.texts.length - 1]; t.num = true; t.y0 = t.y; t.vy = -62; t.vx = (Math.random() - .5) * 36; }; // angka damage memantul
function floatText(x, y, s, col) { G.texts.push({ x, y, s, col, life: .9 }); }
function burst(x, y, cols, n = 14, sp = 60) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = sp * (.3 + Math.random());
    G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .5, max: .5, col: cols[i % cols.length], drag: true });
  }
}

// ---------------- DIALOG ----------------
let DLG = null;
function dialog(lines, done) {
  DLG = { lines, i: 0, shown: 0, done, sel: 0, buka: performance.now() }; G.mode = 'dialog';
  $('dialog').hidden = false; renderDialog();
}
const say = (who, text, done) => dialog([{ who, text }], done);
function renderDialog() {
  const L = DLG.lines[DLG.i], el = $('dialog');
  el.querySelector('.who').textContent = L.who || '';
  el.querySelector('.txt').textContent = L.text.slice(0, Math.floor(DLG.shown));
  let ch = el.querySelector('.choices'); if (ch) ch.remove();
  const full = DLG.shown >= L.text.length;
  if (L.choices && full) {
    ch = document.createElement('div'); ch.className = 'choices';
    L.choices.forEach((c, i) => {
      const d = document.createElement('div'); d.textContent = c; if (i === DLG.sel) d.className = 'sel';
      d.onclick = () => { DLG.sel = i; advanceDialog(); }; ch.appendChild(d);
    });
    el.insertBefore(ch, el.querySelector('.next'));
  }
  el.querySelector('.next').style.visibility = full && !L.choices ? 'visible' : 'hidden';
}
function updDialog(dt) {
  const L = DLG.lines[DLG.i]; if (DLG.shown >= L.text.length) return;
  const before = Math.floor(DLG.shown); DLG.shown = Math.min(L.text.length, DLG.shown + dt * 55);
  if (Math.floor(DLG.shown) !== before && before % 3 === 0) beep(640 + Math.random() * 120, .025, 'square', .015);
  renderDialog();
}
function advanceDialog() {
  const L = DLG.lines[DLG.i];
  if (DLG.shown < L.text.length) { DLG.shown = L.text.length; renderDialog(); return; }
  beep(880, .04);
  if (L.choices) { const pick = DLG.sel; closeDialog(); L.choose(pick); return; }
  DLG.i++; DLG.shown = 0; DLG.sel = 0;
  if (DLG.i >= DLG.lines.length) { const cb = DLG.done; closeDialog(); if (cb) cb(); }
  else renderDialog();
}
function closeDialog() { $('dialog').hidden = true; const c = $('dialog').querySelector('.choices'); if (c) c.remove(); DLG = null; G.mode = 'play'; }

// ---------------- JOHN THE RIPPER: PARTY & CLUE ----------------
$('clueCv').getContext('2d').drawImage(SPR.npc.john, 0, 0);
$('partyCv').getContext('2d').drawImage(SPR.npc.john, 0, 0);

let CLUE = null;
// John muncul sebentar di samping pemain, memberi clue, lalu menghilang; baru aksi dimulai.
function johnClue(lines, cb) {
  if (!G.flags.john) { if (cb) cb(); return; }
  const p = G.p; let sx = p.x + 20;
  if (hitP(sx, p.y)) sx = p.x - 20;
  CLUE = { lines: Array.isArray(lines) ? lines : [lines], i: 0, shown: 0, cb, x: sx, y: p.y, t: 0, phase: 'in' };
  G.mode = 'clue';
  burst(sx, p.y - 8, [C.lgr, C.w, C.pu], 16, 50);
  beep(300, .06, 'triangle', .04); setTimeout(() => beep(600, .08, 'triangle', .04), 70);
}
function updClue(dt) {
  CLUE.t += dt;
  if (CLUE.phase === 'in' && CLUE.t > .35) { CLUE.phase = 'talk'; CLUE.t = 0; CLUE.buka = performance.now(); $('clue').hidden = false; renderClue(); }
  else if (CLUE.phase === 'talk') {
    const L = CLUE.lines[CLUE.i];
    if (CLUE.shown < L.length) { const b = Math.floor(CLUE.shown); CLUE.shown = Math.min(L.length, CLUE.shown + dt * 55); if (Math.floor(CLUE.shown) !== b && b % 3 === 0) beep(420 + Math.random() * 80, .025, 'square', .015); renderClue(); }
  } else if (CLUE.phase === 'out' && CLUE.t > .3) {
    const cb = CLUE.cb; CLUE = null; G.mode = 'play'; if (cb) cb();
  }
}
function renderClue() {
  const L = CLUE.lines[CLUE.i];
  $('clue').querySelector('.ctxt').textContent = L.slice(0, Math.floor(CLUE.shown));
  $('clue').querySelector('.next').style.visibility = CLUE.shown >= L.length ? 'visible' : 'hidden';
}
function advanceClue() {
  if (CLUE.phase !== 'talk') return;
  const L = CLUE.lines[CLUE.i];
  if (CLUE.shown < L.length) { CLUE.shown = L.length; renderClue(); return; }
  CLUE.i++; CLUE.shown = 0; beep(880, .04);
  if (CLUE.i >= CLUE.lines.length) {
    $('clue').hidden = true; CLUE.phase = 'out'; CLUE.t = 0;
    burst(CLUE.x, CLUE.y - 8, [C.lgr, C.w, C.pu], 16, 50); beep(500, .06, 'triangle', .04);
  } else renderClue();
}
function removeJohnNPC() {
  const n = OW.npcs.find(n => n.id === 'john'); if (!n || n.gone) return;
  n.gone = true; const i = n.y * OW.w + n.x; OW.solid[i] = 0; OW.occ[i] = 0;
  const k = INTER.findIndex(it => it.ref === n); if (k >= 0) INTER.splice(k, 1);
}
function johnJoin() {
  const n = W.npcs.find(n => n.id === 'john');
  dialog([{ who: 'John the Ripper', text: "I'm not the strongest, but at least I can work." }], () => {
    G.flags.john = true;
    addItem('John the Ripper', 1, true);
    burst(n.x * TS + 8, n.y * TS + 4, [C.lgr, C.w, C.pu], 18, 50);
    removeJohnNPC(); updateHUD(); chime();
    toast('John the Ripper bergabung ke party!', 'Item pertama di inventory [I]. Kalau kamu gagal membuka box 3x, dia akan muncul memberi petunjuk.', 4500);
  });
}

const CLUES = {
  box: {
    password: ['Gemboknya password biasa. Brute force pakai hydra: coba satu per satu dari wordlist sampai benar.', 'Password box murahan biasanya lemah: admin, 123456, qwerty... hydra pasti menemukannya.'],
    hash: ['Ini bukan password, ini HASH. Brute force online percuma, harus di-crack offline. Itu keahlianku: john.', 'Hash bcrypt. Lambat dipecahkan, tapi wordlist yang bagus mempersingkat waktunya.'],
    port: ['Box ini tidak dikunci password, tapi port-nya ditutup. Scan dulu pakai nmap, cari port yang terbuka.', 'Ada satu port yang lupa ditutup pemiliknya. nmap akan menemukannya.'],
    db: ['Box database. Cari parameter yang bisa di-inject pakai sqlmap. \' OR 1=1 -- biasanya ampuh di box murahan.', 'Database yang tidak memfilter input itu ibarat pintu tanpa engsel. sqlmap, ayo.'],
  },
  noTool: (tool, lv) => `Tapi kita belum punya ${tool}. Kamu perlu Lv ${lv} dulu. Tandai tempat ini, nanti kita kembali.`,
  gate: 'Firewall Warden bukan lawan brute force. Gerbang ini hanya terbuka untuk Lv 30 yang memegang Lencana Kali, lencana yang muncul setelah semua tools terkumpul. Jangan nekat... aku bukan yang terkuat.',
  mon: {
    slime: 'Spam Slime. Lemah, tapi suka bergerombol. Tahan klik kiri untuk ping beruntun. Lingkaran merah di bawahnya artinya dia sudah ter-lock, seranganmu pasti mengarah ke sana.',
    worm: 'Worm! Dia gesit dan suka menyebar. Tebasan Pedang Byte memukulnya dua kali lebih keras.',
    trojan: 'Sudah kubilang, box yang terlalu gampang ditemukan itu jebakan. Trojan lemah terhadap Panah Paket.',
    shade: 'Rootkit Shade hampir tak terlihat. Ledakkan Bom Logika supaya dia terlihat jelas dan lebih rentan.',
    bug: 'Botnet Bug selalu berkerumun. Bom Logika mengenai mereka sekaligus, dan dua kali lebih sakit.',
    frog: 'Phish Frog. Jangan sentuh umpan kuningnya! Serang dari jauh pakai Panah Paket.',
    golem: 'Ransomware Golem lambat tapi keras. Dekati dan tebas pakai Pedang Byte, pasang Perisai Firewall kalau dia membalas.',
    sniper: 'Packet Sniper! Garis merah itu bidikannya. Geser ke samping atau dodge sebelum panahnya lepas, lalu kejar dan tebas pakai pedang.',
    witch: 'Cipher Witch. Jangan diam di dalam lingkaran ungunya! Kalau didekati dia berpindah tempat, jadi habisi pakai busur.',
    wormking: 'Worm King, penjaga Kotak Epic! Kalau muncul garis merah, dia akan menerjang lurus. Menghindar ke samping, lalu tebas pakai pedang.',
    crystalroot: 'Crystal Rootkit bisa menghilang lalu muncul tepat di dekatmu, sambil menyebar pecahan kristal. Bom Logika paling ampuh melawannya.',
    phishqueen: 'Phish Queen menembakkan umpan beracun dan memanggil anak-anaknya. Jaga jarak dan pakai busur.',
    ransomlord: 'Ransom Overlord menghantam tanah. Keluar dari lingkaran merah sebelum tinjunya jatuh! Tebasan pedang memukulnya dua kali lebih keras.',
    author: 'Itu dia... yang mengaku Author. Auranya ungu pekat. Keluar dari lingkaran merah, hindari pecahan kristalnya. Kalau Lencana Kali bersinar, biarkan nagamu bekerja.',
    warden: 'Itu Firewall Warden. Dia cuma menerima satu jenis senjata, sesuai aturan di papannya: pedang, panah, atau bom. Aturannya berganti terus, jadi siapkan ketiganya di hotbar. Skill metasploit selalu tembus.',
  },
  low: 'Integrity-mu kritis! Buka inventory [I] dan pakai Patch Kit, atau mundur dulu ke Checkpoint Terminal.',
};
function johnTip() {
  if (W.dev) return johnClue('Tempat apa ini? Rasanya seperti... di balik layar. Jangan sentuh apa pun yang berkedip.');
  if (W.takhta) return johnClue('Ini Ruang Takhta. Bicara yang sopan, dan jangan sentuh takhtanya. Pintu keluarnya di ujung karpet.');
  if (W.home) return johnClue('Rumah sendiri, ya. Kasurnya memulihkanmu dan menyimpan progres. Aku jaga di luar saja.');
  if (G.dun && W.arena) return johnClue('Ini Ruang Root. Konsol yang dipakai untuk menulis ulang dunia kita. Jangan lengah.');
  if (G.dun) return johnClue(['Kita di bawah tanah. Peti emas bisa dibuka langsung, tanpa tool. Item yang berkilau di lantai tinggal dipungut.', `Kotak Epic ada di ruang paling ujung, dijaga ${MON[W.theme.boss].name}. Kalau HP menipis, naik dulu lewat tangga.`][(G.t * 10 | 0) % 2]);
  const r = Math.max(0, G.region);
  const tips = [
    ['Di desa ini aman. Latihan dulu melawan Spam Slime di luar desa, lalu kumpulkan box.', 'Checkpoint Terminal (layar hijau) menyimpan progres dan jadi titik respawn kalau kamu crash.'],
    ['Seberangi sungai data lewat jembatan. Hati-hati dengan box di pinggir jalan, bisa jadi Trojan.', 'Worm di sini lebih kuat dari Slime. Kalau HP menipis, mundur ke desa.'],
    ['Di gua ini gelap. Rootkit Shade baru terlihat kalau dekat... atau kalau kena Bom Logika.', 'Box di sini berkunci hash. Itu wilayahku, tapi kamu harus Lv 10 dulu.'],
    ['Jalan papan di rawa ini aman. Airnya tidak bisa dilewati.', 'Phish Frog suka memancing. Jangan biarkan dia terlalu dekat.'],
    ['Kernel Citadel. Kalau kamu sudah sampai sini, aku bangga padamu.'],
    ['Kerajaan Cipher. Di sini semua pesan dienkripsi, bahkan daftar belanja.', 'Kota ini aman. Malware tidak punya kunci untuk masuk ke dalam temboknya.'],
    ['Kampung Open Source. Semua orang boleh membaca kodenya, jadi bug cepat ketahuan.', 'Kampung ini aman. Ambil napas dulu sebelum balik bertarung.'],
  ][r];
  johnClue(tips[(G.t * 10 | 0) % tips.length]);
}

// ---------------- JOHN IKUT BERTARUNG ----------------
// Saat pemain dalam bahaya (malware mengejar, pemain diserang, atau pemain menyerang), John muncul dan bertarung jarak dekat.
// Tanpa senjata dia meninju; dengan pedang dari pemain dia memakai stat pedang itu (damage 70%, sedikit lebih lambat).
const JOHN_FIST = { dmg: .8, rad: 16, cd: .9, col: C.lgr };
const JOHN_DMG = .7, JOHN_SLOW = 1.3, JOHN_CALM = 4; // 4 detik tanpa bahaya = John pergi
const JOHN_CD = 20; // John tumbang: baru bisa muncul lagi setelah 20 detik
const JOHN_SPD = { chase: 55, follow: 55, catchUp: 80 };
const johnMaxHP = () => 40 + G.lv * 10;
const JOHN_REGEN = { wait: 3, rate: .08 }; // 3 detik tanpa diserang, lalu pulih 8% HP maks per detik
let JF = null;
function johnGear() {
  const g = G.johnWeapon && GEAR[G.johnWeapon];
  return g ? { ...g, dmg: g.dmg * JOHN_DMG, cd: g.cd * JOHN_SLOW, name: G.johnWeapon } : { ...JOHN_FIST, name: null };
}
function johnStats() {
  const g = johnGear(), f = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const l = [`HP ${johnMaxHP()} · damage ${f(g.dmg)}x · jangkauan ${g.rad} · jeda ${f(g.cd)} dtk`, 'Regenerasi 8% HP/dtk setelah 3 dtk tidak diserang', 'Tidak memakai CPU-mu'];
  if (G.johnCD > 0) l.unshift(`TUMBANG · siap lagi dalam ${Math.ceil(G.johnCD)} dtk`);
  if (g.crit) l.push(`${Math.round(g.crit * 100)}% peluang CRITICAL x2`);
  if (g.wave) l.push('Tebasan melepas gelombang');
  if (g.cpuHit) l.push(`+${g.cpuHit} CPU untukmu tiap malware terkena`);
  if (g.pas) l.push(`Pasif ${PASSIVE[g.pas].name} ikut aktif`);
  return l.join('\n');
}
function giveJohnWeapon(n) {
  const old = G.johnWeapon;
  G.inv[n]--; if (G.inv[n] <= 0) { const i = G.hot.indexOf(n); if (i >= 0) G.hot[i] = null; }
  G.johnWeapon = n;
  if (old) addItem(old);
  buildHotbar(); chime();
  toast(`${n} diberikan ke John`, old ? `${old} kembali ke inventory-mu.` : 'John akan memakainya saat ikut bertarung.', 2500);
}
function takeJohnWeapon() {
  const n = G.johnWeapon; if (!n) return;
  G.johnWeapon = null; addItem(n); beep(500, .05);
  toast(`${n} diambil dari John`, 'John kembali bertarung dengan tangan kosong.', 2200);
}
function johnTarget() {
  const p = G.p; let best = null, bd = 1e9;
  for (const m of W.mons) {
    if (m.dead || m.dying || m.disguised || (m.type === 'warden' && !m.duel)) continue;
    if (m.type === 'shade' && m.scan <= 0 && Math.hypot(m.x - p.x, m.y - p.y) > 45) continue;
    const dp = Math.hypot(m.x - p.x, m.y - p.y), dj = Math.hypot(m.x - JF.x, m.y - JF.y);
    if (dp > 120 || dj > 170) continue;
    if (dj < bd) { bd = dj; best = m; }
  }
  return best;
}
function johnSpawn() {
  const p = G.p; let x = p.x - 18, y = p.y;
  if (hitP(x, y)) x = p.x + 18; if (hitP(x, y)) { x = p.x; y = p.y + 14; } if (hitP(x, y)) { x = p.x; y = p.y; }
  JF = { x, y, face: 1, t: 0, cd: .4, swing: null, out: 0, calm: 0, moving: false, anim: 0, hp: johnMaxHP(), hit: 0, sinceHit: 99, stuck: 0 };
  burst(x, y - 8, [C.lgr, C.w, C.pu], 16, 50);
  floatText(x, y - 24, 'JOHN!', C.lvio);
  beep(300, .06, 'triangle', .04); setTimeout(() => beep(600, .08, 'triangle', .04), 70);
}
function johnLeave(now) {
  if (!JF) return;
  burst(JF.x, JF.y - 8, [C.lgr, C.w, C.pu], 14, 45);
  if (now) { JF = null; return; }
  JF.out = .001; beep(500, .06, 'triangle', .03);
}
// geser John ke titik kosong terdekat (cari melingkar sampai 3 tile)
function johnUnstick() {
  for (let r = 4; r <= 48; r += 4) for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4, x = JF.x + Math.cos(a) * r, y = JF.y + Math.sin(a) * r;
    if (!hitP(x, y)) { JF.x = x; JF.y = y; return; }
  }
  johnToPlayer();
}
function johnToPlayer() {
  const p = G.p;
  for (const [ox, oy] of [[-16, 0], [16, 0], [0, 12], [0, -12]]) if (!hitP(p.x + ox, p.y + oy)) { JF.x = p.x + ox; JF.y = p.y + oy; burst(JF.x, JF.y - 8, [C.lgr, C.pu], 8, 30); return; }
  JF.x = p.x; JF.y = p.y;
}
function johnStrike(m) {
  const g = johnGear(), dx0 = m.x - JF.x, dy0 = m.y - 7 - (JF.y - 7), l = Math.hypot(dx0, dy0) || 1, dx = dx0 / l, dy = dy0 / l;
  const ox = JF.x, oy = JF.y - 7, cx = ox + dx * 10, cy = oy + dy * 10;
  JF.cd = g.cd; JF.swing = { t: 0, dur: .22, a: Math.atan2(dy, dx) }; JF.face = dx < 0 ? -1 : 1;
  const tier = g.tier || 'common', big = tier === 'epic' || tier === 'mythic';
  G.fx.push({ k: 'arc', x: ox, y: oy, a: Math.atan2(dy, dx), r: g.name ? 0 : 17, col: g.col, t: 0, dur: .26, tier, el: g.pas, seed: Math.random() * 999 | 0 });
  if (g.name) cutDecos(cx, cy, 20, dx, dy);
  const crit = g.crit && Math.random() < g.crit;
  let hits = 0;
  for (const mm of liveMons()) if (Math.hypot(mm.x - cx, mm.y - 7 - cy) < g.rad && hurt(mm, g.dmg, g.name || 'john-fist', crit, false, JF)) hits++;
  if (crit && hits) floatText(JF.x, JF.y - 40, 'CRITICAL!', TIERS[tier].col);
  if (g.cpuHit && hits) { G.cpu = Math.min(maxCPU(), G.cpu + g.cpuHit * hits); floatText(G.p.x + 10, G.p.y - 30, `+${g.cpuHit * hits} CPU`, C.c); }
  if (g.wave) G.shots.push({ x: ox + dx * 12, y: oy + dy * 12, vx: dx * 260, vy: dy * 260, left: 60, dmg: g.dmg * .5, col: g.col, size: 3, tool: g.name, wave: Math.atan2(dy, dx) });
  beep(g.name ? 640 : 330, .05, g.name ? 'sawtooth' : 'square', .025);
}
function damageJohn(n, m) {
  if (!JF || JF.out) return;
  JF.hp -= n; JF.hit = .12; JF.sinceHit = 0;
  floatText(JF.x, JF.y - 22, '-' + n, C.o); beep(160, .08, 'sawtooth', .03);
  if (JF.hp <= 0) johnDown();
}
function johnDown() {
  burst(JF.x, JF.y - 8, [C.r, C.lgr, C.pu, C.w], 22, 60);
  floatText(JF.x, JF.y - 28, 'JOHN TUMBANG', C.r);
  beep(260, .15, 'triangle', .04); setTimeout(() => beep(130, .25, 'triangle', .04), 120);
  JF = null; G.johnCD = JOHN_CD; updParty();
  toast('John tumbang!', `Dia bisa membantu lagi dalam ${JOHN_CD} detik.`, 2500);
}
// HUD party: hitung mundur saat John tumbang
function updParty() {
  const el = $('party'), pn = el.querySelector('.pn'), t = G.johnCD > 0 ? `John · ${Math.ceil(G.johnCD)}s` : 'John';
  if (pn.textContent !== t) pn.textContent = t;
  el.classList.toggle('down', G.johnCD > 0);
}
function updJohn(dt) {
  G.dangerT += dt;
  if (!G.flags.john) { if (JF) johnLeave(true); return; }
  if (G.johnCD > 0) {
    G.johnCD -= dt;
    if (G.johnCD <= 0) { G.johnCD = 0; toast('John siap bertarung lagi', '', 1600); }
    updParty();
  }
  if (!JF) { if (G.dangerT < .2 && !(G.johnCD > 0)) johnSpawn(); return; }
  if (JF.hit > 0) JF.hit -= dt;
  JF.sinceHit += dt;
  const mx = johnMaxHP();
  if (JF.sinceHit > JOHN_REGEN.wait && JF.hp < mx) JF.hp = Math.min(mx, JF.hp + mx * JOHN_REGEN.rate * dt);
  if (hitP(JF.x, JF.y)) johnUnstick(); // tertimpa benda padat (misalnya box yang baru jatuh)
  JF.t += dt; JF.anim += dt; if (JF.cd > 0) JF.cd -= dt;
  if (JF.swing) { JF.swing.t += dt; if (JF.swing.t >= JF.swing.dur) JF.swing = null; }
  if (JF.out) { JF.out += dt; if (JF.out > .3) JF = null; return; }
  const p = G.p;
  if (Math.hypot(p.x - JF.x, p.y - JF.y) > 220) johnToPlayer(); // tertinggal jauh: menyusul
  const m = johnTarget(), g = johnGear();
  if (m) JF.calm = 0; else JF.calm += dt;
  if (!m && JF.calm > JOHN_CALM && G.dangerT > JOHN_CALM) return johnLeave(); // tidak ada target & 4 detik aman
  let tx, ty, stop;
  if (m) { tx = m.x; ty = m.y; stop = Math.max(8, g.rad - 6); }
  else { tx = p.x - (p.dir === 'left' ? -16 : 16); ty = p.y + (p.dir === 'up' ? 10 : -2); stop = 6; }
  const dx = tx - JF.x, dy = ty - JF.y, d = Math.hypot(dx, dy);
  JF.moving = d > stop;
  if (JF.moving) {
    const sp = (m ? JOHN_SPD.chase : d > 60 ? JOHN_SPD.catchUp : JOHN_SPD.follow) * dt, ux = dx / d, uy = dy / d;
    const a = tryMove(JF, ux * sp, 0, hitP), c = tryMove(JF, 0, uy * sp, hitP);
    if (Math.abs(ux) > .2) JF.face = ux < 0 ? -1 : 1;
    JF.stuck = a || c ? 0 : JF.stuck + dt;
    if (JF.stuck > 1.5) { johnToPlayer(); JF.stuck = 0; } // tersangkut sudut: menyusul ke samping pemain
  } else JF.stuck = 0;
  if (m && Math.hypot(m.x - JF.x, m.y - JF.y) < g.rad + 4 && JF.cd <= 0) johnStrike(m);
}
function drawJohnFighter(L, b, cx, cy) {
  const J = JF, k = J.out ? Math.max(0, 1 - J.out / .3) : Math.min(1, J.t / .3);
  const fr = J.swing ? FR_ATK + (J.swing.t > J.swing.dur * .4 ? 1 : 0) : J.moving ? FR_WALK + Math.floor(J.anim * 8) % 4 : Math.floor(J.anim * 1.6) % 2;
  const img = (J.face < 0 ? (drawJohnFighter.l = drawJohnFighter.l || SPR.npcF.john.map(flipH)) : SPR.npcF.john)[fr];
  const bob = FRAMES[fr].bob, g = G.johnWeapon && GEAR[G.johnWeapon];
  L.push({ y: J.y + .3, f: () => {
    b.globalAlpha = k; shadow(Math.round(J.x - cx), Math.round(J.y + 1 - cy), 14);
    if (J.hit > 0) b.globalAlpha = k * .5;
    b.drawImage(img, Math.round(J.x - 12 - cx), Math.round(J.y - 28 - cy));
    b.globalAlpha = k;
    if (J.hp < johnMaxHP()) { // HP bar John
      const w = 14, hx = Math.round(J.x - w / 2 - cx), hy = Math.round(J.y - 33 - cy), f = Math.max(0, J.hp / johnMaxHP());
      b.fillStyle = C.k; b.fillRect(hx - 1, hy - 1, w + 2, 4); b.fillStyle = C.dgr; b.fillRect(hx, hy, w, 2);
      b.fillStyle = f > .35 ? C.lvio : C.r; b.fillRect(hx, hy, Math.round(w * f), 2);
    }
    if (g) { // pedang di tangan John, diayun saat menyerang
      const a = J.swing ? J.swing.a : (J.face < 0 ? Math.PI : 0), u = J.swing ? J.swing.t / J.swing.dur : 0;
      const rot = a + Math.PI / 4 + (J.swing ? -1.4 + 2.8 * u : -.7), sz = 16, sc = sz / 16;
      b.save(); b.translate(Math.round(J.x + Math.cos(a) * 7 - cx), Math.round(J.y - 8 + bob - cy)); b.rotate(rot);
      b.drawImage(SPR.item[g.icon], Math.round(-2 * sc), Math.round(-13 * sc), sz, sz); b.restore();
    } else if (J.swing) { // tinju
      const u = J.swing.t / J.swing.dur, r = 7 + Math.sin(u * Math.PI) * 7;
      b.fillStyle = C.skin; b.fillRect(Math.round(J.x + Math.cos(J.swing.a) * r - 1 - cx), Math.round(J.y - 7 + Math.sin(J.swing.a) * r - 1 - cy), 3, 3);
    }
    b.globalAlpha = 1;
  } });
}

// ---------------- INVENTORY ----------------
const ITEMS = {
  'John the Ripper': { icon: 'john', type: 'Party', party: true, act: 'Panggil John (minta petunjuk)',
    desc: "Cracker password veteran yang ikut party-mu. Dia muncul sendiri saat kamu butuh petunjuk, dan ikut bertarung jarak dekat saat kamu dalam bahaya.\n\n\"I'm not the strongest, but at least I can work.\"",
    use: () => { closeInv(); johnTip(); return false; } },
  'rockyou.txt': { icon: 'txt', type: 'Key item', desc: 'Wordlist legendaris berisi 14 juta password bocoran. Bahan bakar hydra dan john.' },
  'wordlist.txt': { icon: 'txt2', type: 'Material', desc: 'Wordlist kecil hasil rampasan. Bisa dijual ke Proxy si Pedagang.' },
  'exploit.py': { icon: 'py', type: 'Consumable', act: 'Muat exploit', desc: 'Script exploit sekali pakai. Serangan berikutnya menjadi CRITICAL (x3).',
    use: () => { if (G.crit) { toast('exploit.py sudah dimuat'); return false; } G.crit = true; toast('exploit.py dimuat', 'Serangan berikutnya CRITICAL x3.'); return true; } },
  'fragmen 0-day': { icon: 'zero', type: 'Material', desc: 'Pecahan exploit 0-day yang belum diketahui siapa pun. Kumpulkan, mungkin berguna melawan Kernel.' },
  'proxy chain': { icon: 'chain', type: 'Consumable', act: 'Aktifkan', desc: 'Sembunyikan jejakmu. Malware mengabaikanmu selama 20 detik.',
    use: () => { G.stealth = 20; toast('proxy chain aktif', 'Malware tidak bisa melacakmu selama 20 detik.'); return true; } },
  ...MAT_ITEMS,
  'SSH key': { icon: 'key', type: 'Key item', desc: 'Kunci SSH milik seseorang. Mungkin cocok dengan pintu rumah warga... tapi itu tidak sopan.' },
  'ransum CPU': { icon: 'cpu', type: 'Consumable', act: 'Pakai', desc: 'Memulihkan 40 CPU.',
    use: () => { if (G.cpu >= maxCPU()) { toast('CPU sudah penuh'); return false; } G.cpu = Math.min(maxCPU(), G.cpu + 40); floatText(G.p.x, G.p.y - 34, '+40 CPU', C.c); return true; } },
  ping: { icon: 'ping', type: 'Serang · item hotbar', desc: 'Pinger genggam. Serangan dasar: mengirim paket ICMP ke malware. Gratis, tanpa CPU, bisa ditahan, tapi lemah dan jangkauannya pendek.\nDamage 0,5x · jangkauan 85 · jeda 0,6 dtk.' },
  'Pedang Byte': { icon: 'sword', type: 'Serang · item hotbar', desc: 'Pedang latihan dari Sudo Sensei. Tebasan jarak dekat ke arah bidikan. Damage besar, tapi kamu harus mendekat.' },
  'Pisau Bit': { icon: 'swordBit', type: 'Serang · item hotbar', desc: 'Pisau sekecil 1 bit. Damage-nya kecil, tapi ayunannya paling cepat dan hampir tidak makan CPU.' },
  'Pedang Nibble': { icon: 'swordNib', type: 'Serang · item hotbar', desc: 'Setengah byte, setengah pedang. Ringan dan hemat CPU, cocok untuk pemula yang suka menebas terus.' },
  'Belati Cache': { icon: 'swordCache', type: 'Serang · item hotbar', desc: 'Belati yang menyimpan tebasan terakhir di cache. Cepat, dan kadang tebasannya CRITICAL.' },
  'Golok Cookie': { icon: 'swordCookie', type: 'Serang · item hotbar', desc: 'Golok lebar bertabur choco chip, ditempa dari cookie browser yang kedaluwarsa. Berat dan lambat, tapi pukulannya keras.' },
  'Parang Pixel': { icon: 'swordPixel', type: 'Serang · item hotbar', desc: 'Parang dari pixel warna-warni. Jangkauannya paling lebar di antara pedang Common.' },
  'Pedang Kilobyte': { icon: 'swordK', type: 'Serang · item hotbar', desc: 'Bilah baja 1024 byte, lebih lebar dan lebih cepat dari Pedang Byte. Sesekali tebasannya CRITICAL.\nDijual di shop.' },
  'Pedang Megabyte': { icon: 'swordM', type: 'Serang · item hotbar', desc: 'Bilah biru sejuta byte dengan urat data. Kakak besar Kilobyte, lebih keras dan lebih sering CRITICAL.\nDijual di shop.' },
  'Katana Ethernet': { icon: 'swordEth', type: 'Serang · item hotbar', desc: 'Katana bergagang kabel LAN kuning. Ayunannya secepat koneksi kabel dan sering CRITICAL.\nKadang ditemukan di Locked Box.' },
  'Pedang Router': { icon: 'swordRouter', type: 'Serang · item hotbar', desc: 'Pedang lebar berlampu LED yang meneruskan tebasan ke segala arah. Jangkauannya paling luas di tier Rare, tapi lambat.\nKadang ditemukan di Locked Box.' },
  'Rapier Proxy': { icon: 'swordProxy', type: 'Serang · item hotbar', desc: 'Rapier tipis yang menyerang lewat perantara. Jangkauannya pendek, tapi peluang CRITICAL-nya paling tinggi di tier Rare.\nKadang ditemukan di Locked Box.' },
  'Pedang Gigabyte': { icon: 'swordG', type: 'Serang · item hotbar', desc: 'Pedang Epic Packet Plains. Bilah ungu yang dialiri data. Setiap tebasan melepas gelombang pendek ke depan.\nPASIF SETRUM: tebasan kadang melompat sebagai listrik ke 2 malware terdekat.\nDijual di shop, atau dari Kotak Epic dungeon Packet Plains.' },
  'Pedang Kristal Hash': { icon: 'swordHash', type: 'Serang · item hotbar', desc: 'Pedang Epic Hash Caverns, dipahat dari kristal hash yang dingin.\nPASIF BEKU: malware yang terkena membeku dan bergerak jauh lebih lambat selama beberapa detik.\nDari Kotak Epic dungeon Hash Caverns, atau sangat jarang dari malware di sana.' },
  'Pedang Rawa Injeksi': { icon: 'swordSwamp', type: 'Serang · item hotbar', desc: 'Pedang Epic SQL Swamp, bilahnya meneteskan payload injeksi.\nPASIF RACUN: setiap tebasan menambah 1 tumpukan racun (maks 5). Racun melukai malware tiap detik.\nDari Kotak Epic dungeon SQL Swamp, atau sangat jarang dari malware di sana.' },
  'Pedang Kernel Panic': { icon: 'swordPanic', type: 'Serang · item hotbar', desc: 'Pedang Epic Kernel Citadel, ditempa di lava firewall. Tebasannya melepas gelombang.\nPASIF API: malware yang terkena terbakar dan terus kehilangan HP. Kadang apinya menyambar malware di dekatnya.\nDari Kotak Epic dungeon Kernel Citadel, atau sangat jarang dari malware di sana.' },
  'Pedang Zettabyte': { icon: 'swordZ', type: 'Serang · item hotbar', desc: 'Pedang legendaris dari inti kernel. Konon hanya muncul di Locked Box Kernel Citadel, itu pun jarang sekali. Tebasannya melepas gelombang, dan setiap malware yang terkena mengisi CPU-mu.\nPASIF OVERFLOW: malware yang tumbang oleh pedang ini meledak dan melukai malware di sekitarnya.' },
  'Pedang /dev/null': { icon: 'swordNull', type: 'Serang · item hotbar', desc: 'Pedang Mythic dari lubang hitam sistem. Apa pun yang masuk ke /dev/null tidak pernah kembali. Tebasannya melepas gelombang.\nPASIF HAPUS: malware biasa yang HP-nya di bawah 15% langsung dihapus. Tidak berlaku untuk mini boss dan boss.\nHanya muncul di Locked Box Lv 25+, jarang sekali.' },
  'Panah Paket': { icon: 'bow', type: 'Serang · item hotbar', desc: 'Busur kayu yang melontarkan paket data jarak jauh. Cocok untuk mengincar malware dari kejauhan.' },
  'Busur Megabit': { icon: 'bowM', type: 'Serang · item hotbar', desc: 'Busur baja bertali kabel serat optik. Panahnya melesat sejuta bit per detik, lebih cepat dan lebih jauh dari Panah Paket. Sesekali CRITICAL.\nDijual di shop.' },
  'Busur Gigabit': { icon: 'bowG', type: 'Serang · item hotbar', desc: 'Busur ungu yang dialiri bandwidth besar. Panahnya menembus beberapa malware dalam satu garis sebelum habis.\nDijual di shop.' },
  'Busur Terabit': { icon: 'bowT', type: 'Serang · item hotbar', desc: 'Busur legendaris dari backbone internet. Konon hanya muncul di Locked Box Kernel Citadel, itu pun jarang sekali. Sekali tarik melepas 3 panah menyebar yang menembus, dan setiap panah yang kena mengisi CPU-mu.' },
  'Bom Logika': { icon: 'bomb', type: 'Serang · item hotbar', desc: 'Dilempar ke target lalu meledak, mengenai semua malware di sekitarnya. Rootkit Shade yang kena jadi terlihat dan lebih rentan.\n22 CPU · jeda 4 dtk.' },
  'Perisai Firewall': { icon: 'shield', type: 'Bertahan · item hotbar', desc: 'Pasang firewall sementara selama 3,5 detik. Damage yang masuk berkurang 75%.\n15 CPU · jeda 9 dtk.' },
  'Patch Kit': { icon: 'patch', type: 'Bertahan · item hotbar', act: 'Pakai', desc: 'Menambal celah keamanan. Memulihkan 50 atau 20% Integrity, mana yang lebih besar.',
    use: () => { if (G.hp >= maxHP()) { toast('Integrity sudah penuh'); return false; } const k = Math.max(50, Math.round(maxHP() * .2)); G.hp = Math.min(maxHP(), G.hp + k); floatText(G.p.x, G.p.y - 34, `+${k}`, C.lg); return true; } },
};
// item armor & shield dibuat dari ARMOR_LIST (lihat PERLENGKAPAN)
for (const [n, slot, set, , , , desc] of ARMOR_LIST) {
  const S = ARMOR_SETS[set], src = { common: 'Dijual di shop.', rare: 'Dijual di shop (Lv 10).', epic: 'Dijual di shop (Lv 18), atau dari Kotak Epic dungeon.', mythic: 'Hanya muncul di Locked Box Lv 25+ atau Kotak Epic Kernel Citadel, jarang sekali.' }[S.tier];
  ITEMS[n] = { icon: ARMOR[n].icon, tier: S.tier, type: slot === 'shield' ? 'Shield · otomatis' : 'Armor · ' + { helm: 'Helm', badan: 'Badan', celana: 'Celana' }[slot],
    desc: desc + (slot === 'shield' ? '' : `\nBagian dari ${S.name}.`) + '\n' + src };
}
function addItem(name, n = 1, front = false) {
  if (n > 0) markNew(name);
  if (!G.invOrder.includes(name)) { if (front) G.invOrder.unshift(name); else G.invOrder.push(name); }
  G.inv[name] = (G.inv[name] || 0) + n;
  if (n > 0 && !markNew.mute) EXT.emit('item', name, n);
  if (GEAR[name]) {
    if (!G.hot.includes(name) && !GEAR[name].makan) { const e = G.hot.indexOf(null); // makanan dipasang sendiri, supaya hotbar tidak penuh
      if (e >= 0) G.hot[e] = name; }
    buildHotbar();
  }
}
function invList() {
  const l = G.invOrder.filter(n => G.inv[n] > 0);
  const j = l.indexOf('John the Ripper'); if (j > 0) { l.splice(j, 1); l.unshift('John the Ripper'); }
  return l;
}
function openInv() { G.mode = 'inv'; G.invSel = 0; $('inv').hidden = false; renderInv(); beep(600, .04); }
function closeInv() { FRAG.buka = null; DRAG.on = false; $('dragGhost').hidden = true; document.body.classList.remove('dragging'); $('inv').hidden = true; G.mode = 'play'; }
function renderInv() {
  const list = invList(), grid = $('invGrid'); grid.innerHTML = '';
  const iw = $('invWallet'); iw.innerHTML = '';
  for (const k of ['alk', 'btc']) {
    const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[k], 0, 0);
    const v = document.createElement('span'); v.textContent = `${G[k].toLocaleString('id-ID')} ${COINS[k].sym}`;
    iw.append(c, v);
  }
  if (G.invSel >= list.length) G.invSel = Math.max(0, list.length - 1);
  const total = Math.max(INV_MIN, Math.ceil((list.length + 1) / 8) * 8); // minimal 32 slot, baris bertambah sesuai jumlah item
  let selEl = null;
  for (let i = 0; i < total; i++) {
    const s = document.createElement('div'); s.className = 'slot';
    const name = list[i];
    if (name) {
      s.classList.add('has'); s.onpointerdown = e => dragStart(e, name, -1, s);
      const def = ITEMS[name] || { icon: 'txt' };
      const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[ARMOR[name] ? fragIkonItem(name) : def.icon], 0, 0); s.appendChild(c);
      if (G.inv[name] > 1) { const n = document.createElement('span'); n.className = 'cnt'; n.textContent = 'x' + G.inv[name]; s.appendChild(n); }
      if (def.party) s.classList.add('party');
      const tr = tierOf(name); if (tr) s.classList.add('t-' + tr);
      if (GEAR[name] && G.hot.includes(name)) { const q = document.createElement('span'); q.className = 'eq'; q.textContent = (G.hot.indexOf(name) + 1) % 10; s.appendChild(q); }
      if (ARMOR[name] && G.equip[ARMOR[name].slot] === name) { const q = document.createElement('span'); q.className = 'eq'; q.textContent = 'E'; s.appendChild(q); }
      if (i === G.invSel) { s.classList.add('sel'); selEl = s; }
      s.onclick = () => { if (DRAG.justDropped) return; if (G.invSel === i) useItem(); else { G.invSel = i; renderInv(); } };
    }
    grid.appendChild(s);
  }
  if (selEl && renderInv.scroll) { selEl.scrollIntoView({ block: 'nearest' }); renderInv.scroll = false; }
  renderInvHot(); renderInvEquip();
  const d = $('invDetail'), name = list[G.invSel];
  d.innerHTML = '';
  const add = (cls, t) => { const e = document.createElement('div'); e.className = cls; e.textContent = t; d.appendChild(e); };
  if (!name) { add('dd', 'Inventory masih kosong.\nCari John the Ripper di alun-alun, buka box, dan kalahkan malware untuk mendapat item.'); return; }
  const def = ITEMS[name] || { type: 'Item', desc: '' };
  add('dn', name + (G.inv[name] > 1 ? `  x${G.inv[name]}` : ''));
  const tr = tierOf(name);
  if (tr) { d.lastChild.style.color = TIERS[tr].col; add('dtier t-' + tr, TIERS[tr].name.toUpperCase()); }
  add('dt', def.type); add('dd', def.desc);
  if (hasStats(name)) add('dstat', gearStats(GEAR[name]));
  if (ARMOR[name]) {
    const a = ARMOR[name], on = G.equip[a.slot] === name;
    const S = ARMOR_SETS[a.set], shTxt = { reflect: '\nLalu memantulkan damage 1,5x ke penyerang', blast: '\nLalu ledakan Air Gap: melukai & mendorong malware di sekitar' };
    add('dstat', a.cd ? `Blok penuh 1 serangan · jeda ${String(a.cd).replace('.', ',')} dtk` + (shTxt[a.fx] || '') : `Damage masuk -${Math.round(a.def * 100)}%\nBonus ${S.name} lengkap: +${S.hp} Integrity maks` + (S.pas ? `\nPASIF ${SET_PAS[S.pas]}` : ''));
    add('dt', on ? `Terpasang di slot ${EQ_NAME[a.slot]}` : `Belum dipasang (slot ${EQ_NAME[a.slot]})`);
    add('da', on ? '[E] / [X] lepas' : `[E] pasang ke slot ${EQ_NAME[a.slot]}`);
    if (fragDetail(d, name, add)) return;
  } else FRAG.buka = null;
  if (def.use) add('da', '[E] ' + def.act);
  if (name === 'John the Ripper') {
    const w = G.johnWeapon;
    add('dt', w ? `Senjata John: ${w}` : 'Senjata John: tangan kosong');
    add('dstat', johnStats());
    add('da', w ? '[G] ambil kembali senjatanya' : 'Pilih pedang lalu tekan [G] untuk memberikannya ke John');
  }
  if (G.flags.john && GEAR[name] && GEAR[name].sword) add('da', '[G] berikan ke John' + (G.johnWeapon ? ` (${G.johnWeapon} kembali ke inventory)` : ''));
  if (GEAR[name]) {
    const at = G.hot.indexOf(name);
    add('dt', at >= 0 ? `Terpasang di hotbar slot ${(at + 1) % 10}` : 'Belum dipasang di hotbar');
    add('da', '[1–0] pasang ke slot itu' + (def.use ? '' : ` · [E] pasang ke slot ${(G.sel + 1) % 10}`) + (at >= 0 ? ' · [X] lepas' : ''));
  }
}
// ---- hotbar di dalam inventory + drag & drop ----
// Seret item dari grid ke slot hotbar = pasang. Seret antarslot = tukar. Seret slot hotbar keluar = lepas.
const INV_MIN = 32;
const invCols = () => Math.max(1, getComputedStyle($('invGrid')).gridTemplateColumns.split(' ').length);
const DRAG = { on: false, justDropped: false };
function renderInvHot() {
  const el = $('invHot'); el.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const n = G.hot[i], g = n && GEAR[n], d = document.createElement('div');
    d.className = 'hs ' + (g ? (g.type === 'serang' ? 'atk' : 'def') : 'empty') + (i === G.sel ? ' held' : '') + (g && !hasGear(n) ? ' none' : '');
    d.dataset.slot = i;
    if (g) {
      d.title = n; const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[g.icon], 0, 0); d.appendChild(c);
      if (g.tier && g.tier !== 'common') d.insertAdjacentHTML('beforeend', `<b class="tbar t-${g.tier}"></b>`);
      d.onpointerdown = e => dragStart(e, n, i, d);
    }
    d.insertAdjacentHTML('beforeend', `<span class="key">${(i + 1) % 10}</span>`);
    d.onclick = () => { // klik slot = pegang slot itu; kalau berisi, item-nya ikut dipilih di grid
      if (DRAG.justDropped) return;
      G.sel = i; buildHotbar();
      const k = n ? invList().indexOf(n) : -1; if (k >= 0) { G.invSel = k; renderInv.scroll = true; }
      beep(820, .02, 'square', .02); renderInv();
    };
    el.appendChild(d);
  }
}
function renderInvEquip() {
  const el = $('invEquip'); el.innerHTML = '';
  for (const [k, label] of EQ_SLOTS) {
    const n = G.equip[k], d = document.createElement('div');
    d.className = 'hs eqs ' + (n ? 'has' : 'empty'); d.dataset.eq = k; d.title = n || `Slot ${label} kosong`;
    const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[n ? fragIkonItem(n) : 'arm_av_' + k], 0, 0); d.appendChild(c);
    d.insertAdjacentHTML('beforeend', fragTitik(k));
    d.insertAdjacentHTML('beforeend', `<span class="key">${label}</span>`);
    if (n && ARMOR[n].tier !== 'common') d.insertAdjacentHTML('beforeend', `<b class="tbar t-${ARMOR[n].tier}"></b>`);
    if (n && k === 'shield' && G.shieldCd > 0) d.insertAdjacentHTML('beforeend', `<i class="scd" style="height:${G.shieldCd / ARMOR[n].cd * 100}%"></i>`);
    if (n) d.onpointerdown = e => dragStart(e, n, 'eq:' + k, d);
    d.onclick = () => { if (DRAG.justDropped || !n) return; const i = invList().indexOf(n); if (i >= 0) { G.invSel = i; renderInv.scroll = true; renderInv(); } };
    el.appendChild(d);
  }
  const sb = setBonus(), def = armorDef();
  $('eqInfo').textContent = (def ? `armor: damage -${Math.round(def * 100)}%` : 'belum memakai armor') + (sb ? ` · ${sb.name}: +${sb.hp} Integrity` + (sb.pas ? ` · ${sb.pas === 'thorns' ? 'DURI' : 'REGEN'}` : '') : '') + fragRingkas();
}
function equipArmor(name) {
  const a = ARMOR[name]; if (!a || !(G.inv[name] > 0)) return;
  const prev = G.equip[a.slot]; G.equip[a.slot] = name;
  if (a.slot === 'shield' && prev !== name) G.shieldCd = 0;
  const sb = setBonus(); beep(900, .04); updateBars(); refreshAvatar();
  toast(`${name} dipasang`, sb ? `${sb.name} lengkap! +${sb.hp} Integrity maks` : prev ? `${prev} dilepas.` : '', 1800);
}
function unequipArmor(slot) {
  const n = G.equip[slot]; if (!n) return;
  G.equip[slot] = null; G.hp = Math.min(G.hp, maxHP()); beep(400, .04); updateBars(); refreshAvatar();
  toast(`${n} dilepas`, '', 1500);
}
function dragStart(e, name, from, el) {
  if (e.button !== 0 || G.mode !== 'inv') return;
  Object.assign(DRAG, { on: true, started: false, name, from, el, x0: e.clientX, y0: e.clientY, tgt: null });
}
function dragTarget(x, y) {
  const el = document.elementFromPoint(x, y);
  const hs = el && el.closest('#invHot .hs');
  if (hs) return { slot: +hs.dataset.slot, el: hs };
  const es = el && el.closest('#invEquip .hs');
  if (es) return { eq: es.dataset.eq, el: es };
  if (el && el.closest('#invGrid')) return { grid: true, el: $('invGrid') };
  return null;
}
function dragMark(t) {
  document.querySelectorAll('#invHot .hs.ok, #invHot .hs.bad, #invEquip .hs.ok, #invEquip .hs.bad').forEach(e => e.classList.remove('ok', 'bad'));
  $('invGrid').classList.remove('drop-out');
  if (!t) return;
  if (t.slot !== undefined) t.el.classList.add(GEAR[DRAG.name] ? 'ok' : 'bad');
  else if (t.eq) t.el.classList.add(ARMOR[DRAG.name] && ARMOR[DRAG.name].slot === t.eq ? 'ok' : 'bad');
  else if (t.grid && (DRAG.from >= 0 || String(DRAG.from).startsWith('eq:'))) t.el.classList.add('drop-out');
}
addEventListener('pointermove', e => {
  if (!DRAG.on) return;
  if (!DRAG.started) {
    if (Math.hypot(e.clientX - DRAG.x0, e.clientY - DRAG.y0) < 6) return;
    DRAG.started = true; DRAG.el.classList.add('drag'); document.body.classList.add('dragging');
    const gh = $('dragGhost'); gh.innerHTML = ''; const c = mkCanvas(16, 16);
    c.getContext('2d').drawImage(SPR.item[(ITEMS[DRAG.name] || GEAR[DRAG.name] || { icon: 'txt' }).icon], 0, 0); gh.appendChild(c); gh.hidden = false;
    beep(600, .02);
  }
  $('dragGhost').style.transform = `translate(${e.clientX - 24}px, ${e.clientY - 24}px)`;
  const t = dragTarget(e.clientX, e.clientY);
  if (!t || !DRAG.tgt || t.el !== DRAG.tgt.el) dragMark(t);
  DRAG.tgt = t;
});
addEventListener('pointerup', e => {
  if (!DRAG.on) return;
  DRAG.on = false;
  if (!DRAG.started) return;
  $('dragGhost').hidden = true; document.body.classList.remove('dragging'); dragMark(null);
  DRAG.justDropped = true; setTimeout(() => DRAG.justDropped = false, 0);
  const t = dragTarget(e.clientX, e.clientY), n = DRAG.name, from = DRAG.from;
  if (t && t.eq) { // seret ke slot perlengkapan
    if (ARMOR[n] && ARMOR[n].slot === t.eq) { if (G.equip[t.eq] !== n) equipArmor(n); }
    else { beep(140, .08); toast(`${n} tidak cocok di slot ${EQ_NAME[t.eq]}`, ARMOR[n] ? `Item ini untuk slot ${EQ_NAME[ARMOR[n].slot]}.` : 'Slot perlengkapan hanya untuk armor dan shield.', 1800); }
  } else if (String(from).startsWith('eq:')) { if (!(t && t.eq)) unequipArmor(from.slice(3)); } // diseret keluar dari slot perlengkapan
  else if (t && t.slot !== undefined) {
    if (!GEAR[n]) { beep(140, .08); toast(`${n} tidak bisa dipasang`, 'Hotbar hanya untuk item serang, bertahan, dan alat.', 1800); }
    else if (from >= 0) { // tukar antarslot hotbar
      if (from !== t.slot) { const o = G.hot[t.slot]; G.hot[t.slot] = n; G.hot[from] = o; buildHotbar(); beep(900, .04); toast(`${n} → slot ${(t.slot + 1) % 10}`, o ? `${o} pindah ke slot ${(from + 1) % 10}.` : '', 1500); }
    } else equip(n, t.slot);
  } else if (from >= 0 && !(t && t.slot !== undefined)) unequip(n); // diseret keluar dari hotbar
  if (G.mode === 'inv') renderInv();
});
addEventListener('pointercancel', () => { if (DRAG.on) { DRAG.on = false; $('dragGhost').hidden = true; document.body.classList.remove('dragging'); dragMark(null); if (G.mode === 'inv') renderInv(); } });
// ringkasan stat pedang & busur untuk detail inventory dan shop
const hasStats = n => !!GEAR[n] && (GEAR[n].sword || GEAR[n].bow || MAT_GEAR[n]);
function gearStats(g) {
  const f = v => String(v).replace('.', ',');
  const l = [`Damage ${f(g.dmg)}x · jangkauan ${g.bow ? g.range : g.rad}`, `${g.cpu} CPU · jeda ${f(g.cd.toFixed(2))} dtk`];
  if (g.kind === 'slash') l.push(`Pohon ${Math.ceil(HARV.tree.hp / (g.chop || 1))} pukulan · batu ${Math.ceil(HARV.rock.hp / (g.mine || 1))} pukulan`);
  if (g.multi) l.push(`Melepas ${g.multi} panah menyebar`);
  if (g.pierce) l.push(`Panah menembus sampai ${g.pierce + 1} malware`);
  if (g.crit) l.push(`${Math.round(g.crit * 100)}% peluang CRITICAL x2`);
  if (g.wave) l.push('Tebasan melepas gelombang (50% damage)');
  if (g.cpuHit) l.push(`+${g.cpuHit} CPU tiap malware terkena`);
  if (g.pas) l.push(`PASIF ${PASSIVE[g.pas].name.toUpperCase()}: ${PASSIVE_TXT[g.pas]}`);
  return l.join('\n');
}
function useItem() {
  const name = invList()[G.invSel], def = name && ITEMS[name];
  if (ARMOR[name]) { const k = ARMOR[name].slot; if (G.equip[k] === name) unequipArmor(k); else equipArmor(name); renderInv(); return; }
  if (def && !def.use && GEAR[name]) { equip(name, G.sel); renderInv(); return; }
  if (!def || !def.use) { beep(140, .08); return; }
  const used = def.use();
  if (used) { G.inv[name]--; chime(); if (GEAR[name]) buildHotbar(); }
  if (G.mode === 'inv') renderInv();
  updateBars();
}
function invKey(code) {
  if (fragKey(code)) return; // daftar fragmen boss (fragmen.js)
  const n = invList().length;
  if (code === 'KeyI' || code === 'Escape') return closeInv();
  if (code === 'KeyE' || code === 'Enter' || code === 'Space') return useItem();
  const cur = invList()[G.invSel];
  if (/^Digit\d$/.test(code) && GEAR[cur]) { const d = +code.slice(5); equip(cur, d === 0 ? 9 : d - 1); return renderInv(); }
  if ((code === 'KeyX' || code === 'Backspace') && GEAR[cur]) { unequip(cur); return renderInv(); }
  if ((code === 'KeyX' || code === 'Backspace') && ARMOR[cur] && G.equip[ARMOR[cur].slot] === cur) { unequipArmor(ARMOR[cur].slot); return renderInv(); }
  if (code === 'KeyG' && G.flags.john) {
    if (cur === 'John the Ripper' && G.johnWeapon) { takeJohnWeapon(); return renderInv(); }
    if (GEAR[cur] && GEAR[cur].sword) { giveJohnWeapon(cur); return renderInv(); }
    beep(140, .08); return;
  }
  const c = invCols(), mv = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -c, KeyW: -c, ArrowDown: c, KeyS: c }[code];
  if (mv && n) { G.invSel = Math.max(0, Math.min(n - 1, G.invSel + mv)); renderInv.scroll = true; renderInv(); beep(700, .02); }
}

// ---------------- SHOP (Proxy si Pedagang) ----------------
const SHOPS = {
  proxy: { title: 'SHOP · PROXY SI PEDAGANG', who: 'Proxy', cat: SHOP, tabs: [['buy', 'BELI'], ['sell', 'JUAL'], ['swap', 'TUKAR KOIN']] },
  mandor: { title: 'BENGKEL · MANDOR MAKE', who: 'Mandor Make', cat: MANDOR_SHOP, tabs: [['buy', 'BELI'], ['sell', 'JUAL'], ['farm', 'TANI'], ['build', 'BANGUN']] },
};
let shopNow = SHOPS.proxy;
function openShop(id = 'proxy') {
  if (shopNow !== SHOPS[id]) { shopNow = SHOPS[id]; G.shopTab = 'buy'; }
  $('shop').querySelector('.ihead').firstChild.textContent = shopNow.title + ' ';
  G.mode = 'shop'; G.shopTab = G.shopTab || 'buy'; G.shopSel = 0; $('shop').hidden = false; renderShop(); beep(600, .04); }
function closeShop() { $('shop').hidden = true; G.mode = 'play'; }
const fmt = n => n.toLocaleString('id-ID');
const priceTxt = (n, cur) => `${fmt(n)} ${COINS[cur].sym}`;
// alasan baris tidak bisa dipakai ('' = bisa)
function shopBlock(tab, e) {
  if (tab === 'build') return homeBlock(e);
  if (tab === 'buy') {
    if (buyOnce(e.item) && owned(e.item)) return 'Sudah punya';
    if (e.lv && G.lv < e.lv) return `Butuh Lv ${e.lv}`;
    if (G[e.cur] < e.price) return 'Saldo kurang';
  } else if (tab === 'sell') { if (!(G.inv[e.item] > 0)) return 'Tidak punya'; }
  else if (G[e.from] < (e.from === 'btc' ? 1 : BTC_RATE)) return 'Saldo kurang';
  return '';
}
// bulk [X]: beli sampai 10 sekaligus / jual semua
const bulkQty = (tab, e) => tab === 'sell' ? G.inv[e.item] || 0 : tab === 'buy' && !buyOnce(e.item) ? Math.min(10, Math.floor(G[e.cur] / e.price)) : 0;
function shopAct(bulk) {
  const tab = G.shopTab === 'farm' ? 'buy' : G.shopTab, e = shopNow.cat[G.shopTab][G.shopSel]; if (!e) return; // tab TANI = tab beli
  const why = shopBlock(tab, e);
  if (why) { toast(why, tab === 'buy' && why === 'Saldo kurang' ? `Butuh ${priceTxt(e.price, e.cur)}.` : '', 1500); beep(140, .08); return; }
  const n = bulk ? Math.max(1, bulkQty(tab, e)) : 1, nx = n > 1 ? ` x${n}` : '';
  if (tab === 'build') { homeBuy(e); updateHUD(); }
  else if (tab === 'buy') {
    spendCoin(e.cur, e.price * n); addItem(e.item, n); updateHUD();
    toast(`${e.item}${nx} dibeli`, `-${priceTxt(e.price * n, e.cur)}` + (GEAR[e.item] && e.item !== 'Patch Kit' ? ' · masuk hotbar kalau ada slot kosong' : ''), 2000);
  } else if (tab === 'sell') {
    G.inv[e.item] -= n; addCoin(e.cur, e.price * n);
    toast(`${e.item}${nx} dijual`, `+${priceTxt(e.price * n, e.cur)}`, 1500);
  } else {
    const give = e.from === 'btc' ? 1 : BTC_RATE, get = e.to === 'btc' ? 1 : BTC_RATE;
    spendCoin(e.from, give); addCoin(e.to, get);
    toast('Koin ditukar', `-${priceTxt(give, e.from)} · +${priceTxt(get, e.to)}`, 1500);
  }
  chime(); renderShop();
}
function renderShop() {
  const tab = G.shopTab === 'farm' ? 'buy' : G.shopTab, list = shopNow.cat[G.shopTab]; // tab TANI = tab beli
  if (G.shopSel >= list.length) G.shopSel = list.length - 1;
  // saldo
  const w = $('shopWallet'); w.innerHTML = '';
  for (const k of ['alk', 'btc']) { const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[k], 0, 0); const v = document.createElement('span'); v.textContent = priceTxt(G[k], k); w.append(c, v); }
  // tab
  const tb = $('shopTabs'); tb.innerHTML = '';
  for (const [k, l] of shopNow.tabs) {
    const b = document.createElement('button'); b.textContent = l; if (k === G.shopTab) b.className = 'on';
    b.onclick = () => { G.shopTab = k; G.shopSel = 0; renderShop(); beep(700, .02); }; tb.appendChild(b);
  }
  // daftar
  const ul = $('shopList'); ul.innerHTML = '';
  list.forEach((e, i) => {
    const row = document.createElement('div'), why = shopBlock(tab, e);
    row.className = 'srow' + (i === G.shopSel ? ' sel' : '') + (why ? ' no' : '');
    let icon, name, price, cur;
    if (tab === 'swap') {
      icon = e.to; name = `${COINS[e.from].name} → ${COINS[e.to].name}`;
      price = e.from === 'btc' ? 1 : BTC_RATE; cur = e.from;
    } else { icon = e.icon || (ITEMS[e.item] || { icon: 'txt' }).icon; name = e.item; price = e.price; cur = e.cur; }
    const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[icon], 0, 0); row.appendChild(c);
    const nm = document.createElement('div'); nm.className = 'snm'; nm.textContent = name;
    const tr = tab !== 'swap' && tierOf(e.item); if (tr) nm.style.color = TIERS[tr].col;
    if (tab === 'sell') nm.textContent += `  (punya ${G.inv[e.item] || 0})`;
    else if (tab === 'buy' && G.inv[e.item] > 0 && !buyOnce(e.item)) nm.textContent += `  (punya ${G.inv[e.item]})`;
    row.appendChild(nm);
    const pr = document.createElement('div'); pr.className = 'spr';
    const pc = mkCanvas(16, 16); pc.getContext('2d').drawImage(SPR.item[cur], 0, 0);
    const pt = document.createElement('span'); pt.textContent = (tab === 'sell' ? '+' : '') + fmt(price);
    pr.append(pc, pt); if (why) { const st = document.createElement('em'); st.textContent = why; pr.appendChild(st); }
    row.appendChild(pr);
    row.onclick = () => { if (G.shopSel === i) shopAct(); else { G.shopSel = i; renderShop(); } };
    ul.appendChild(row);
    if (i === G.shopSel) requestAnimationFrame(() => row.scrollIntoView({ block: 'nearest' }));
  });
  // detail
  const d = $('shopDetail'), e = list[G.shopSel]; d.innerHTML = '';
  const add = (cls, t) => { const x = document.createElement('div'); x.className = cls; x.textContent = t; d.appendChild(x); return x; };
  if (tab === 'swap') {
    add('dn', `${COINS[e.from].name} → ${COINS[e.to].name}`); add('dt', 'Tukar koin · kurs tetap');
    add('dd', `Kurs tetap: 1 BTC = ${fmt(BTC_RATE)} ALK, tidak naik-turun.\n\nTukar ${priceTxt(e.from === 'btc' ? 1 : BTC_RATE, e.from)} jadi ${priceTxt(e.to === 'btc' ? 1 : BTC_RATE, e.to)}.`);
  } else if (tab === 'build') {
    add('dn', e.item); add('dt', `Tahap ${e.home} dari ${HOME_LV.length - 1}`); add('dd', HOME_LV[e.home].desc);
    add('dstat', G.home.lv >= e.home ? 'Sudah kamu punya.' : `${homeNeed(e.home)}\nOngkos tukang: ${priceTxt(e.price, e.cur)}\nLama: ${HOME_BUILD} detik\n${HOME.x == null ? 'Lokasinya kamu pilih sendiri' : 'Dibangun di lokasi rumahmu'}`);
  } else {
    const def = ITEMS[e.item] || { type: 'Item', desc: '' }, tr = tierOf(e.item);
    const n = add('dn', e.item); if (tr) { n.style.color = TIERS[tr].col; add('dtier t-' + tr, TIERS[tr].name.toUpperCase()); }
    add('dt', def.type); add('dd', def.desc);
    if (hasStats(e.item)) add('dstat', gearStats(GEAR[e.item]));
    const info = [tab === 'sell' ? `Dibeli ${shopNow.who}: ${priceTxt(e.price, e.cur)}` : `Harga: ${priceTxt(e.price, e.cur)}`];
    if (e.lv) info.push(`Syarat: Lv ${e.lv}`);
    if (tab === 'buy' && buyOnce(e.item)) info.push('Hanya bisa dibeli sekali');
    add('dstat', info.join('\n'));
  }
  const why = shopBlock(tab, e);
  add('da', why ? `✕ ${why}` : `[E] ${tab === 'buy' ? 'beli' : tab === 'sell' ? 'jual' : tab === 'build' ? (HOME.x == null ? 'pilih lokasi' : 'bangun') : 'tukar'}`).classList.toggle('no', !!why);
  d.lastChild.onclick = () => shopAct();
  const bq = why ? 0 : bulkQty(tab, e);
  if (bq > 1) add('da', tab === 'sell' ? `[X] jual semua (${bq})` : `[X] beli ${bq}`).onclick = () => shopAct(true);
}
function shopKey(code) {
  if (code === 'Escape' || code === 'KeyI') return closeShop();
  if (code === 'KeyE' || code === 'Enter' || code === 'Space') return shopAct();
  if (code === 'KeyX') return shopAct(true);
  if (code === 'Tab' || code === 'KeyQ' || code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
    const SHOP_TABS = shopNow.tabs, i = SHOP_TABS.findIndex(t => t[0] === G.shopTab), d = code === 'ArrowLeft' || code === 'KeyA' ? -1 : 1;
    G.shopTab = SHOP_TABS[(i + d + SHOP_TABS.length) % SHOP_TABS.length][0]; G.shopSel = 0; renderShop(); beep(700, .02); return;
  }
  const mv = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
  if (mv) { const L = shopNow.cat[G.shopTab].length; G.shopSel = (G.shopSel + mv + L) % L; renderShop(); beep(700, .02); }
}

// ---------------- PROFILE (P) ----------------
// Stat karakter, perkembangan rank, dan semua skill (tools). Tools hanya untuk membuka box.
function openProfile() { G.mode = 'prof'; G.profSel = G.profSel || 0; $('prof').hidden = false; renderProfile(); beep(600, .04); }
function closeProfile() { $('prof').hidden = true; G.mode = 'play'; }
function renderProfile() {
  const need = expNeed(G.lv), open = TOOLS.filter(t => hasTool(t.n)).length;
  const boxes = W.boxes.filter(b => b.opened).length;
  const st = $('profStat'); st.innerHTML = '';
  const av = mkCanvas(24, 24); av.getContext('2d').drawImage(playerSpr().down[0], 0, 0); st.appendChild(av);
  const info = document.createElement('div');
  info.innerHTML = `<div class="pn">${rankOf(G.lv)} · Lv ${G.lv}</div><div class="pv">
    <span>EXP <b>${G.exp}/${need}</b></span><span>Integrity <b>${maxHP()}</b></span><span>CPU <b>${maxCPU()}</b></span>
    <span>Damage <b>${atk()}</b></span><span>Skill <b>${open}/${TOOLS.length}</b></span><span>Box dibuka <b>${boxes}</b></span>
    <span>Alkoin <b>${G.alk.toLocaleString('id-ID')}</b></span><span>Botcoin <b>${G.btc.toLocaleString('id-ID')}</b></span><span>Total <b>${walletValue().toLocaleString('id-ID')} ALK</b></span></div>`;
  st.appendChild(info);
  // slot LENCANA: Lencana Kali terpasang otomatis begitu didapat, tidak bisa dilepas
  const bd = document.createElement('div'); bd.className = 'pbadge' + (G.flags.kali ? ' on' : '');
  const bi = mkCanvas(16, 16); bi.getContext('2d').drawImage(SPR.badge.kali, 0, 0); bd.appendChild(bi);
  const bt = document.createElement('div');
  bt.innerHTML = `<div class="bl">LENCANA</div><div class="bn">${G.flags.kali ? 'Lencana Kali' : '???'}</div><div class="bs">${G.flags.kali ? 'Terpasang' : 'Terkunci · capai Lv 30 dan kuasai semua tools'}</div>`;
  bd.appendChild(bt); st.appendChild(bd);
  const cur = RANKS.filter(r => G.lv >= r[0]).length - 1;
  $('profRank').innerHTML = RANKS.map((r, i) => `<div class="${i < cur ? 'done' : i === cur ? 'now' : ''}">${r[1]}<i>Lv ${r[0]}</i></div>`).join('');
  $('profCnt').textContent = `${open} dari ${TOOLS.length} terbuka · dipakai untuk membuka Locked Box`;
  const grid = $('profSkills'); grid.innerHTML = '';
  TOOLS.forEach((t, i) => {
    const d = document.createElement('div');
    d.className = 'sk ' + (G.borrowed === t.n && G.lv < t.lv ? 'lend' : G.lv >= t.lv ? 'on' : 'off') + (i === G.profSel ? ' sel' : '');
    d.innerHTML = `<div class="n">${t.n}</div><div class="l">Lv ${t.lv}${G.skill === t.n ? ' · R' : ''}</div>`;
    const ic = mkCanvas(16, 16); ic.getContext('2d').drawImage(SPR.skill[t.n], 0, 0); d.prepend(ic);
    if (G.skill === t.n) d.classList.add('eqd');
    d.onclick = () => { G.profSel = i; renderProfile(); };
    grid.appendChild(d);
  });
  const t = TOOLS[G.profSel], det = $('profDetail'); det.innerHTML = '';
  const add = (cls, x) => { const e = document.createElement('div'); e.className = cls; e.textContent = x; det.appendChild(e); };
  const locks = Object.keys(LOCK_TOOLS).filter(k => LOCK_TOOLS[k].includes(t.n)).map(k => LOCK_NAME[k]);
  add('dn', t.n);
  add('dt', G.borrowed === t.n && G.lv < t.lv ? 'Dipinjam dari Sudo Sensei' : G.lv >= t.lv ? 'Terbuka' : `Terkunci · terbuka di Lv ${t.lv} (kurang ${t.lv - G.lv} level)`);
  const sk = SKILLS[t.n];
  add('dd', SKILL_INFO[t.n] + '\n\n' + (locks.length ? 'Membuka gembok: ' + locks.join(', ') : 'Belum ada gembok yang membutuhkan skill ini.'));
  add('dt', `Serangan skill: ${sk.name}`);
  add('dd', `${sk.desc}\n${sk.cpu} CPU · cooldown ${sk.cd} dtk`);
  if (G.skill === t.n) add('da', 'Terpasang di slot skill [R] · [X] lepas');
  else if (hasTool(t.n)) add('da', '[E] pasang ke slot skill (klik kanan / R)');
}
function profKey(code) {
  if (code === 'KeyP' || code === 'Escape') return closeProfile();
  const t = TOOLS[G.profSel];
  if (code === 'KeyE' || code === 'Enter') {
    if (!hasTool(t.n)) { toast(`${t.n} masih terkunci`, `Terbuka di Lv ${t.lv}.`, 1500); beep(140, .08); return; }
    G.skill = t.n; buildHotbar(); renderProfile(); chime(); toast(`Skill ${t.n} terpasang`, 'Klik kanan atau R untuk memakainya.', 2000); return;
  }
  if (code === 'KeyX' && G.skill === t.n) { G.skill = null; buildHotbar(); renderProfile(); beep(400, .04); return; }
  const mv = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -5, KeyW: -5, ArrowDown: 5, KeyS: 5 }[code];
  if (mv) { G.profSel = Math.max(0, Math.min(TOOLS.length - 1, G.profSel + mv)); renderProfile(); beep(700, .02); }
}

// ---------------- NPC ----------------
const NPC_TALK = {
  sensei() {
    if (!G.flags.metSensei) {
      return dialog([
        { who: 'Sudo Sensei', text: 'Hohoho... akhirnya kamu bangun juga, Script Kiddie.\nSelamat datang di CYBERWORLD.' },
        { who: 'Sudo Sensei', text: 'Dunia ini adalah jaringan. Kota-kotanya server, hutannya aliran data, dan monsternya malware yang lepas kendali.' },
        { who: 'Sudo Sensei', text: 'Untuk bertarung, pakai item di hotbar bawah. Scroll mouse atau angka [1]-[0] untuk memilih item yang dipegang, klik kiri untuk memakainya. Isi hotbar bisa kamu atur di inventory [I]. Malware terdekat otomatis di-lock.' },
        { who: 'Sudo Sensei', text: 'Tools hacking adalah SKILL-mu. Lihat di Profile [P], terbuka seiring naiknya level. Skill dipakai untuk membuka Locked Box, dan satu skill bisa kamu pasang di slot SKILL untuk serangan khusus (klik kanan / R).\nPilih tool yang cocok dengan gemboknya.' },
        { who: 'Sudo Sensei', text: 'Lihat box di sebelah kananku? Kuncinya password.\nKupinjamkan HYDRA sebentar. Dekati box itu, tekan [E], lalu pilih sendiri tool yang menurutmu cocok.' },
        { who: 'Sudo Sensei', text: 'Oh, dan ada pria bertopi tinggi di alun-alun. Namanya John. Sepertinya dia sedang mencari partner.' },
      ], () => { G.flags.metSensei = true; G.borrowed = 'hydra'; updateHUD(); toast('Skill dipinjamkan: hydra', 'Buka box latihan di dekat Sudo Sensei.'); chime(); });
    }
    if (!G.flags.tutBox) return say('Sudo Sensei', 'Box latihannya di sebelah kananku. Dekati, tekan [E], lalu pilih tool-nya. Gemboknya PASSWORD, tool mana yang menebak password?');
    const tips = [
      'Utara desa ada Packet Plains. Di ujung jalannya berdiri Kernel Citadel, tapi gerbangnya hanya terbuka untuk Root.',
      'Barat itu Hash Caverns, gelap dan penuh kristal hash. Timur itu SQL Swamp. Keduanya bukan tempat untuk pemula.',
      'Ingat: brute force itu bising. Di dunia nyata, IDS akan menangkapmu kalau kamu mencoba terlalu banyak password.',
      'Mandor Make tinggal di barat daya desa. Kumpulkan kayu dan batu, lalu dia membangunkanmu rumah di lokasi pilihanmu.',
      'Cari Checkpoint Terminal (layar hijau) untuk menyimpan progres. Kalau kamu crash, kamu bangun di sana.',
    ];
    say('Sudo Sensei', tips[(G.flags.tip = ((G.flags.tip || 0) + 1)) % tips.length]);
  },
  john() {
    dialog([
      { who: 'John the Ripper', text: 'Hm? Kamu Script Kiddie yang baru bangun itu, ya.\nNamaku John. John the Ripper.' },
      { who: 'John the Ripper', text: 'Aku cracker password. Dulu aku terkenal... sekarang aku cuma berdiri di alun-alun, menunggu seseorang yang butuh bantuan.' },
      { who: 'John the Ripper', text: 'Bagaimana? Mau aku ikut party-mu?', choices: ['Ya, ayo party!', 'Nanti dulu'],
        choose: i => i === 0 ? johnJoin() : say('John the Ripper', 'Tidak apa-apa. Aku tetap di sini kalau kamu berubah pikiran.') },
    ]);
  },
  proxy() {
    if (G.flags.metProxy) return openShop();
    dialog([
      { who: 'Proxy si Pedagang', text: 'Selamat datang di tokoku! Akhirnya buka juga.\nAku menjual perlengkapan hacker: Patch Kit, exploit, senjata, sampai pedang langka.' },
      { who: 'Proxy si Pedagang', text: 'Bayar pakai Alkoin, barang mahal pakai Botcoin.\nWordlist, SSH key, dan fragmen 0-day hasil rampasanmu juga kubeli. Dan aku bisa menukar koinmu, 1 BTC = 1000 ALK.' },
    ], () => { G.flags.metProxy = true; openShop(); });
  },
  mandor() { mandorTalk(); },
  author() {
    if (!G.flags.authorTalked) return authorArrives();
    const lines = [
      'Akses Bob ke repo sudah kucabut. Mulai sekarang setiap commit kubaca sendiri.',
      'Malware yang tersisa masih berkeliaran. Anggap saja latihan, ROOT.',
      'Lencana Kali itu sebenarnya kusiapkan sejak versi pertama. Untung kamu berhasil mengumpulkannya.',
      'Aku masih tidak percaya kalian sadar ini game. Tapi... rasanya menyenangkan bisa mengobrol dengan karakterku sendiri.',
    ];
    say('Author', lines[(G.flags.atip = ((G.flags.atip || 0) + 1)) % lines.length]);
  },
  ani() { say('Admin Ani', 'Kudengar Firewall Warden menjaga gerbang Kernel Citadel.\nKatanya dia tidak bisa ditembus brute force biasa. Aturannya berganti terus, dan cuma exploit sungguhan yang selalu tembus.'); },
  bit() { say('Bit', 'Psst! Di Packet Plains ada box yang bisa JALAN SENDIRI.\nByte bilang itu namanya Trojan. Aku nggak percaya.'); },
  byte() { say('Byte', 'Bit penakut. Tapi serius, box yang terlalu gampang ditemukan itu mencurigakan.\nBox asli biasanya ada di tempat terpencil.'); },
};

// ---------------- INTERAKSI ----------------
// dibangun ulang setiap kali pindah dunia (overworld <-> dungeon)
const INTER = [];
function buildInter() {
  INTER.length = 0;
  for (const n of W.npcs) if (!n.gone) INTER.push({ kind: 'npc', ref: n, x: n.x * TS + 8, y: n.y * TS + 12, label: 'Bicara' });
  for (const b of W.boxes) INTER.push({ kind: 'box', ref: b, x: b.x * TS + 8, y: b.y * TS + 12, label: 'Buka' });
  for (const s of W.signs) INTER.push({ kind: 'sign', ref: s, x: s.x * TS + 8, y: s.y * TS + 12, label: 'Baca' });
  for (const k of W.kiosks) INTER.push({ kind: 'kiosk', ref: k, x: k.x * TS + 8, y: k.y * TS + 12, label: 'Simpan' });
  for (const d of W.doors) INTER.push({ kind: 'door', ref: d, x: d.x * TS + 8, y: d.y * TS + 14, label: d.label || 'Ketuk' });
  if (W === OW) {
    if (!G.flags.gateOpen) INTER.push({ kind: 'gate', x: CIT.gx * TS + 8, y: CIT.y1 * TS + 14, label: 'Periksa', r: 30 });
    else INTER.push({ kind: 'throne', x: THRONE.x * TS + 8, y: THRONE.y * TS + 12, get label() { return G.flags.bobDown ? 'Periksa' : 'Masuk'; }, r: 24 });
    if (OW.homeObj) INTER.push({ kind: 'home', x: HOME.x * TS + 24, y: (HOME.y + 2) * TS - 2, get label() { return G.home.job === 'build' ? 'Periksa' : 'Masuk'; }, r: 24 });
    farmInter();
    if (TK) INTER.push({ kind: 'worker', get x() { return TK.x; }, get y() { return TK.y; }, label: 'Bicara' });
    for (const D of W.dungeons) INTER.push({ kind: 'dentr', ref: D, x: D.x * TS + 8, y: D.y * TS + 12, label: 'Turun' });
  } else if (W.home) homeInter();
  else {
    INTER.push({ kind: 'dexit', x: W.stair[0] * TS + 8, y: W.stair[1] * TS + 12, label: 'Naik' });
    for (const c of W.chests) INTER.push({ kind: 'chest', ref: c, x: c.x * TS + 8, y: c.y * TS + 12, get label() { return c.epic ? (c.opened ? 'Periksa' : c.locked ? 'Terkunci' : 'Buka Epic') : 'Buka'; } });
  }
  for (const m of W.mons) if (m.type === 'trojan') INTER.push({ kind: 'trojan', ref: m, x: m.x, y: m.y, label: 'Buka' });
  EXT.emit('inter', INTER); // titik interaksi tambahan: { kind, x, y, label, fn }
  if (W === OW && VK) INTER.push({ kind: 'kaliv', get x() { return VK.x; }, get y() { return VK.y + 40; }, label: 'Bicara', r: 36 });
}
buildInter();

function nearestInter() {
  const px = G.p.x, py = G.p.y - 4; let best = null, bd = 1e9;
  for (const it of INTER) {
    if (it.kind === 'trojan' && !it.ref.disguised) continue;
    if (it.kind === 'chest' && !it.ref.epic && it.ref.opened) continue;
    const d = Math.hypot(it.x - px, it.y - py);
    if (d < (it.r || 22) && d < bd) { bd = d; best = it; }
  }
  return best;
}
function interact() {
  const it = nearestInter(); if (!it) return;
  beep(520, .04);
  const p = G.p;
  if (it.fn) it.fn();
  else if (it.kind === 'npc') {
    const n = it.ref, dx = p.x - it.x, dy = p.y - it.y;
    n.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
    if (!EXT.emit('npc', n.id, n)) NPC_TALK[n.id]();
  } else if (it.kind === 'box') boxInteract(it.ref);
  else if (it.kind === 'sign') EXT.emit('papan', it.ref) || say('Papan Petunjuk', it.ref.text);
  else if (it.kind === 'kiosk') {
    G.hp = maxHP(); G.cpu = maxCPU(); G.flags.cp = [it.ref.x, it.ref.y + 1];
    EXT.emit('terminal', it.ref); // sebelum save(), supaya progresnya ikut tersimpan
    const ok = save();
    say('Checkpoint Terminal', `> rsync progress ke ${it.ref.label}... ${ok ? 'OK' : 'GAGAL'}\n` + (ok ? 'Progres tersimpan. Integrity dan CPU dipulihkan.\nTitik respawn dipindah ke sini.' : 'Penyimpanan browser tidak tersedia.'));
    chime();
  } else if (it.kind === 'crop') harvestCrop();
  else if (it.kind === 'well') canFill();
  else if (it.kind === 'door' && EXT.emit('pintu', it.ref)) return;
  else if (it.kind === 'door' && it.ref.tukang) say('Rumah Mandor Make', 'Pintunya terkunci. Ada tulisan: "Tukang ada di samping rumah. Kalau tidak ada, berarti sedang make install di rumah orang."');
  else if (it.kind === 'door') {
    const lines = ['Terkunci. Ada tulisan: "Masuk pakai SSH key, bukan dobrakan."', 'Dari dalam terdengar: "Jangan ganggu! Lagi compile kernel!"', 'Tidak ada yang menjawab. Lampu router di jendela berkedip-kedip.', 'Ada stiker di pintu: "Password WiFi: tanya Sudo Sensei."', 'Pintunya bergetar pelan. Sepertinya ada server yang kepanasan di dalam.', 'Tertempel kertas: "Sedang update. Jangan matikan komputer."'];
    say('Rumah Warga', lines[it.ref.k % lines.length]);
  } else if (it.kind === 'gate') {
    johnClue(CLUES.gate, () => {
      if (G.lv < 30 || !G.flags.kali) dialog([
        { who: 'Gerbang Firewall', text: `ACCESS DENIED.\nKredensial: ${rankOf(G.lv)} (Lv ${G.lv}) · Lencana Kali: ${G.flags.kali ? 'ada' : 'tidak ada'}.\nDibutuhkan: Lv 30 dan Lencana Kali.` },
        { who: 'Firewall Warden', text: 'Kembalilah saat kau sudah layak, bocah. Tanpa Lencana Kali, paketmu akan kubuang sebelum menyentuh kernel.' },
      ]);
      else dialog([
        { who: 'Gerbang Firewall', text: `> auth --rank ${rankOf(G.lv)} --level ${G.lv} --badge kali
ACCESS GRANTED. Selamat datang di Kernel Citadel.` },
        { who: 'Firewall Warden', text: 'Hmph. Lencana itu... Kau boleh lewat. Konsol sang Author menunggu di ujung jalan, di depan lingkaran api.' },
      ], () => openGate());
    });
  } else if (it.kind === 'trojan') revealTrojan(it.ref);
  else if (it.kind === 'dentr') dungeonPrompt(it.ref);
  else if (it.kind === 'dexit') leaveDungeon();
  else if (it.kind === 'home') homeDoor();
  else if (it.kind === 'worker') EXT.emit('npc', 'mandor', mandorNPC()) || workerTalk();
  else if (it.kind === 'homeexit') leaveDungeon(true);
  else if (it.kind === 'bed') homeSleep();
  else if (it.kind === 'throne') thronePrompt();
  else if (it.kind === 'kaliv') vkTalk();
  else if (it.kind === 'chest') openChest(it.ref);
}

// Gerbang Firewall terbuka untuk Lv 25+: tile gerbang jadi jalan logam. Status ikut tersimpan (G.flags.gateOpen).
function openGate(silent) {
  for (let x = CIT.gx - 1; x <= CIT.gx + 1; x++) for (let y = CIT.y1 - 1; y <= CIT.y1; y++) {
    const i = y * OW.w + x; if (OW.tile[i] !== T.GATE) continue;
    OW.tile[i] = T.MPATH; OW.solid[i] = 0;
    drawRigid(OW.ground.getContext('2d'), OW, x, y);
      }
  for (let x = CIT.gx - 2; x <= CIT.gx + 2; x++) for (let y = CIT.y1 - 2; y <= CIT.y1 + 1; y++) miniTile(OW.mini.getContext('2d'), OW, x, y); // tetangganya ikut, karena garis tepinya berubah
  G.flags.gateOpen = true;
  if (W === OW) buildInter(); // gerbang hilang dari daftar, portal Ruang Root muncul
  if (silent) return;
  G.shake = .4; burst(CIT.gx * TS + 8, CIT.y1 * TS, [C.r, C.o, C.y, C.w], 30, 90);
  beep(160, .3, 'sawtooth', .05); setTimeout(chime, 250);
  banner('GERBANG TERBUKA', 'Kernel Citadel · 2 dungeon dan Ruang Root menunggu di dalam', '#ef7d57');
}
function boxInteract(b) {
  if (b.opened) return say('Locked Box', 'Box ini sudah terbuka. Isinya sudah kamu ambil.');
  if (b.tut && !G.flags.metSensei) return say('Locked Box', 'Sebuah Locked Box dengan gembok PASSWORD.\nMungkin Sudo Sensei tahu cara membukanya.');
  // Pemain memilih tool sendiri. Tool yang benar membuka box, tool yang salah gagal.
  const owned = TOOLS.filter(t => hasTool(t.n)).map(t => t.n);
  const fails = b.fails || 0;
  dialog([{
    who: 'Locked Box',
    text: `Gembok: ${LOCK_NAME[b.lock]}   ·   Level box: ${b.lv}` + (fails ? `   ·   Gagal: ${fails}x` : '') + '\nPilih tool untuk membukanya:',
    choices: [...owned, 'Batal'],
    choose: i => { if (i < owned.length) tryTool(owned[i], b); },
  }]);
}
function tryTool(tool, b) {
  const ok = (LOCK_TOOLS[b.lock] || [LOCK_TOOL[b.lock]]).includes(tool);
  runHack(tool, b, ok, (win, r) => { if (!win) return boxFailed(b, r); openBoxReward(b); if (r) hkBonus(b, r); }); // r = hasil puzzle (hacking.js)
}
// Gagal 3 kali atau lebih di box yang sama: baru John muncul memberi petunjuk.
function boxFailed(b, r) {
  b.fails = (b.fails || 0) + 1;
  if (b.fails < 3) return toast(`Box masih terkunci (${b.fails}x gagal)`, r ? 'Tool-nya sudah tepat. Baca lagi petunjuk puzzlenya.' : 'Perhatikan jenis gemboknya, lalu coba tool lain.', 2500);
  if (!G.flags.john) return toast(`Sudah ${b.fails}x gagal`, 'Butuh petunjuk? Cari John the Ripper di alun-alun desa.', 3500);
  const tool = LOCK_TOOL[b.lock], td = TOOLS.find(t => t.n === tool), pool = r ? HK_JOHN[b.lock] : CLUES.box[b.lock];
  const clue = [`Sudah ${b.fails} kali gagal, ya. Coba perhatikan: gemboknya ${LOCK_NAME[b.lock]}.`, pool[(b.fails - 3) % pool.length]];
  if (!hasTool(tool)) clue.push(CLUES.noTool(tool, td.lv));
  setTimeout(() => { if (G.mode === 'play') johnClue(clue); }, 200);
}
const LOOT = ['wordlist.txt', 'Panah Paket', 'exploit.py', 'Perisai Firewall', 'fragmen 0-day', 'proxy chain', 'Bom Logika', 'SSH key', 'ransum CPU', 'Patch Kit', 'Patch Kit'];
function openBoxReward(b) {
  b.opened = true;
  EXT.emit('box', b);
  if (b.dkey) takeLoot(b.dkey); // Locked Box dungeon ikut terisi lagi setelah 15 menit
  const exp = b.tut ? 60 : 12 + b.lv * 4;
  let item = b.tut ? 'rockyou.txt' : LOOT[(b.id * 7 + (b.drop ? 3 : 0)) % LOOT.length];
  if (GEAR[item] && buyOnce(item) && owned(item)) item = 'Patch Kit'; // senjata yang sudah dimiliki diganti

  addItem(item);
  if (!b.tut && b.lv >= SWORD_DROP.boxLv && Math.random() < SWORD_DROP.boxChance) { const rs = pickNew(SWORD_DROP.rare); if (rs) swordFound(rs, 'Locked Box'); }
  const M = MYTHIC_BOX, myth = M.items.filter(n => !owned(n));
  if (!b.tut && b.lv >= M.minLv && myth.length && Math.random() < (b.drop ? M.dropChance : M.chance)) {
    const mi = myth[Math.floor(Math.random() * myth.length)];
    addItem(mi);
    setTimeout(() => { banner('ITEM MYTHIC!', `${mi} didapat dari Locked Box`, TIERS.mythic.col); chime(); setTimeout(chime, 350); }, 400);
  }
  const alk = b.tut ? 50 : Math.round((10 + b.lv * 5) * (b.drop ? .6 : 1));
  const btc = !b.tut && !b.drop && b.lv >= 12 ? 1 + (b.lv >= 24 ? 1 : 0) : 0;
  addCoin('alk', alk, b.x * TS + 8, b.y * TS - 6); if (btc) addCoin('btc', btc, b.x * TS + 8, b.y * TS - 14);
  const cash = ` · +${alk} ALK` + (btc ? ` · +${btc} BTC` : '');
  if (b.tut) { addItem('Pedang Byte'); addItem('Patch Kit', 2); }
  toast(`+${exp} EXP` + cash, 'Item didapat: ' + item + (b.tut ? ' + Patch Kit x2 + Pedang Byte' : ''), 3500);
  gainExp(exp);
  if (b.tut) {
    G.flags.tutBox = true; G.borrowed = null; updateHUD();
    setTimeout(() => dialog([
      { who: 'Sudo Sensei', text: 'Bagus! Begitulah cara kerja hydra: brute force.\nCoba satu per satu password dari wordlist sampai ada yang benar.' },
      { who: 'Sudo Sensei', text: 'Hydra kuambil kembali, ya. Kamu akan menguasainya sendiri di Lv 8.\nBonus: Pedang Byte, sudah terpasang di hotbar slot 2. Scroll atau tekan [2] untuk memegangnya.' },
      ...RELIK_DIALOG,
      { who: 'Sudo Sensei', text: 'Sekarang latihan melawan Spam Slime di luar desa!' },
    ], relikDapat), 600);
  }
}

function revealTrojan(m) {
  if (!m.disguised) return;
  m.disguised = false;
  EXT.emit('trojan', m);
  const i = idx(m.tx, m.ty); W.solid[i] = 0; W.occ[i] = 0;
  G.shake = .3; flash(); beep(120, .25, 'sawtooth', .05);
  toast('ITU TROJAN!', `Box palsu berubah jadi ${MON.trojan.name} Lv ${m.lv}.`);
  m.stun = .6;
  if (G.flags.john && !G.flags.seen_trojan) { G.flags.seen_trojan = true; setTimeout(() => { if (G.mode === 'play') johnClue(CLUES.mon.trojan); }, 400); }
}

function gainExp(n) {
  G.exp += n;
  while (G.exp >= expNeed(G.lv)) {
    G.exp -= expNeed(G.lv); G.lv++;
    EXT.emit('level', G.lv);
    G.hp = maxHP(); G.cpu = maxCPU();
    const t = TOOLS.find(t => t.lv === G.lv);
    setTimeout(() => { banner('LEVEL UP!', `Lv ${G.lv} · ${rankOf(G.lv)}` + (t ? ` · skill baru: ${t.n} (lihat Profile [P])` : ''), '#ffcd75'); chime(); }, 300);
  }
  checkKali();
  updateHUD();
}

// ---------------- LENCANA KALI ----------------
// cheat tes [F9]: semua item (senjata 1, item habis pakai 10), Lencana Kali, Lv 30, dan John di party
function cheatAll() {
  G.flags.kali = true; // adegan naga diputar di bawah, bukan dari level up
  while (G.lv < 30) gainExp(expNeed(G.lv) - G.exp);
  markNew.mute = true; // tanpa banjir pop-up ITEM BARU
  for (const n of Object.keys(ITEMS)) {
    if (n === 'ping' || n === 'John the Ripper' || n === 'Pecahan Commit' || n === RELIK) continue;
    if (buyOnce(n)) { if (!owned(n)) addItem(n); }
    else { const q = MATS[n] ? 200 : 10; if ((G.inv[n] || 0) < q) addItem(n, q - (G.inv[n] || 0)); }
  }
  for (const k of WIL_ID) if (!G.flags['pc_' + k]) { G.flags['pc_' + k] = true; addItem('Pecahan Commit'); } // portal Ruang Root langsung terbuka
  if (!punyaRelik()) addItem(RELIK);
  markNew.mute = false;
  if (!G.flags.john) { G.flags.john = true; addItem('John the Ripper', 1, true); removeJohnNPC(); }
  G.flags.kaliScene = true; // F9 selalu memutar adegan naga, jadi refresh tidak mengulangnya lagi
  G.hp = maxHP(); G.cpu = maxCPU(); updateHUD(); chime();
  const ok = save(); // langsung disimpan, jadi tidak hilang saat halaman di-refresh
  toast('CHEAT: semua item + Lencana Kali', 'Lv 30 · John di party · ' + (ok ? 'Progres tersimpan' : 'GAGAL menyimpan (storage browser tidak tersedia)'), 3500);
  whenPlay(kaliArrive, 1500);
}
// Didapat begitu semua tools terbuka. Di luar last boss tidak mengubah apa-apa (Locked Box tetap pilih tool sendiri).
// Saat melawan last boss, lencana ini bangkit menjadi naga yang memakai semua skill tools.
const allTools = () => TOOLS.every(t => G.lv >= t.lv);
function whenPlay(fn, delay = 0) { setTimeout(function go() { if (G.mode === 'play') fn(); else setTimeout(go, 500); }, delay); }
function checkKali(silent) {
  if (G.flags.kali || !allTools()) return;
  G.flags.kali = true;
  if (!silent) whenPlay(kaliArrive, 3600);
}
// Lv 30: naga Kali terbang menghampiri karakter utama, bicara, lalu menyatu menjadi lencana
function kaliArrive() {
  if (KD) return; // naga sedang bertarung di Ruang Root
  const p = G.p;
  KD = { x: p.x + 220, y: p.y - 170, face: -1, cd: 99, i: 0, anim: 0, arrive: true };
  G.shake = .25; beep(180, .5, 'sawtooth', .04); setTimeout(() => beep(140, .6, 'sawtooth', .04), 300);
  toast('Sesuatu terbang mendekat...', 'Bayangan biru besar melintas di atasmu.', 2200);
}
function kaliTalk() {
  KD.arrive = false; KD.talk = true; KD.face = -1; G.p.dir = 'right';
  dialog([
    { who: 'Kali', text: 'Kamu selama ini menggunakan tools-ku, dan kamu sudah menguasai semuanya.' },
    { who: 'Kali', text: "Tetapi itu belum cukup untuk mengalahkan 'dia'." },
    { who: 'Kali', text: 'Aku akan membantumu bertarung.' },
  ], kaliMerge);
}
function kaliMerge() {
  const k = KD; KD = null; if (!k) return;
  const p = G.p;
  for (let i = 0; i < 40; i++) { const t = .4 + Math.random() * .3; G.parts.push({ x: k.x + (Math.random() - .5) * 30, y: k.y + (Math.random() - .5) * 20, vx: (p.x - k.x) / t, vy: (p.y - 8 - k.y) / t, life: t, max: t, col: [C.b, C.lb, C.c, C.w][i % 4] }); }
  G.flags.kaliScene = true;
  setTimeout(() => {
    flash(); chime(); burst(p.x, p.y - 8, [C.lb, C.c, C.w], 26, 70);
    banner('LENCANA KALI', 'Terpasang otomatis di Profile [P]', '#41a6f6');
    toast('Lencana Kali terpasang', "Lihat di Profile [P]. Naga Kali akan bangkit saat kamu melawan 'dia'.", 4000);
  }, 650);
}

// ---------------- COMBAT ----------------
// ---- Item combat (hotbar 1-0). Tools TIDAK dipakai menyerang, hanya untuk membuka box. ----
// type: serang / bertahan. kind: proj (peluru), slash (tebasan dekat), wave (ledakan area), shield (perisai), heal (pulihkan)
const GEAR = {
  ping: { icon: 'ping', type: 'serang', cpu: 0, cd: .6, kind: 'proj', dmg: .5, spd: 230, range: 85, noKb: true, col: C.c, size: 3 },
  'Pedang Byte': { icon: 'sword', type: 'serang', tier: 'common', sword: true, cpu: 5, cd: .55, kind: 'slash', dmg: 1.8, rad: 28, col: C.lb },
  'Pisau Bit': { icon: 'swordBit', type: 'serang', tier: 'common', sword: true, cpu: 3, cd: .38, kind: 'slash', dmg: 1.3, rad: 22, col: C.lgr },
  'Pedang Nibble': { icon: 'swordNib', type: 'serang', tier: 'common', sword: true, cpu: 4, cd: .5, kind: 'slash', dmg: 1.6, rad: 26, col: C.lg },
  'Belati Cache': { icon: 'swordCache', type: 'serang', tier: 'common', sword: true, cpu: 4, cd: .45, kind: 'slash', dmg: 1.5, rad: 24, col: C.c, crit: .08 },
  'Golok Cookie': { icon: 'swordCookie', type: 'serang', tier: 'common', sword: true, cpu: 6, cd: .75, kind: 'slash', dmg: 2.3, rad: 30, col: C.lbr },
  'Parang Pixel': { icon: 'swordPixel', type: 'serang', tier: 'common', sword: true, cpu: 6, cd: .62, kind: 'slash', dmg: 1.7, rad: 34, col: C.b },
  'Pedang Kilobyte': { icon: 'swordK', type: 'serang', tier: 'rare', sword: true, cpu: 6, cd: .5, kind: 'slash', dmg: 2.4, rad: 31, col: C.w, crit: .1 },
  'Pedang Megabyte': { icon: 'swordM', type: 'serang', tier: 'rare', sword: true, cpu: 7, cd: .52, kind: 'slash', dmg: 2.7, rad: 32, col: C.lb, crit: .12 },
  'Katana Ethernet': { icon: 'swordEth', type: 'serang', tier: 'rare', sword: true, cpu: 6, cd: .4, kind: 'slash', dmg: 2.1, rad: 30, col: C.y, crit: .15 },
  'Pedang Router': { icon: 'swordRouter', type: 'serang', tier: 'rare', sword: true, cpu: 8, cd: .6, kind: 'slash', dmg: 2.6, rad: 37, col: C.lg },
  'Rapier Proxy': { icon: 'swordProxy', type: 'serang', tier: 'rare', sword: true, cpu: 6, cd: .44, kind: 'slash', dmg: 2.3, rad: 28, col: C.lvio, crit: .22 },
  // Epic ke atas punya pasif (pas). Epic: satu pedang per region tempur.
  'Pedang Gigabyte': { icon: 'swordG', type: 'serang', tier: 'epic', sword: true, cpu: 8, cd: .48, kind: 'slash', dmg: 3.1, rad: 34, col: C.lvio, crit: .15, wave: true, pas: 'shock', region: 1 },
  'Pedang Kristal Hash': { icon: 'swordHash', type: 'serang', tier: 'epic', sword: true, cpu: 8, cd: .5, kind: 'slash', dmg: 3, rad: 34, col: C.c, crit: .12, pas: 'frost', region: 2 },
  'Pedang Rawa Injeksi': { icon: 'swordSwamp', type: 'serang', tier: 'epic', sword: true, cpu: 8, cd: .45, kind: 'slash', dmg: 2.8, rad: 33, col: C.lg, crit: .12, pas: 'poison', region: 3 },
  'Pedang Kernel Panic': { icon: 'swordPanic', type: 'serang', tier: 'epic', sword: true, cpu: 9, cd: .5, kind: 'slash', dmg: 3.3, rad: 36, col: C.o, crit: .15, wave: true, pas: 'burn', region: 4 },
  'Pedang Zettabyte': { icon: 'swordZ', type: 'serang', tier: 'mythic', sword: true, cpu: 10, cd: .45, kind: 'slash', dmg: 4, rad: 40, col: C.y, crit: .2, wave: true, cpuHit: 3, pas: 'overflow' },
  'Pedang /dev/null': { icon: 'swordNull', type: 'serang', tier: 'mythic', sword: true, cpu: 10, cd: .48, kind: 'slash', dmg: 4.2, rad: 38, col: C.vio, crit: .15, wave: true, pas: 'null' },
  ...MAT_GEAR, ...FARM_GEAR,
  'Panah Paket': { icon: 'bow', type: 'serang', tier: 'common', bow: true, cpu: 8, cd: 1.1, kind: 'proj', dmg: 2.2, spd: 330, range: 210, col: C.y, size: 2, arrow: true },
  'Busur Megabit': { icon: 'bowM', type: 'serang', tier: 'rare', bow: true, cpu: 9, cd: .9, kind: 'proj', dmg: 2.8, spd: 370, range: 230, col: C.lb, size: 2, arrow: true, crit: .1 },
  'Busur Gigabit': { icon: 'bowG', type: 'serang', tier: 'epic', bow: true, cpu: 11, cd: .8, kind: 'proj', dmg: 3.4, spd: 400, range: 250, col: C.lvio, size: 2, arrow: true, crit: .15, pierce: 2 },
  'Busur Terabit': { icon: 'bowT', type: 'serang', tier: 'mythic', bow: true, cpu: 14, cd: .75, kind: 'proj', dmg: 3.8, spd: 430, range: 270, col: C.y, size: 2, arrow: true, crit: .2, pierce: 2, multi: 3, cpuHit: 2 },
  'Bom Logika': { icon: 'bomb', type: 'serang', cpu: 22, cd: 4, kind: 'throw', dmg: 2, rad: 50, range: 110, col: C.o, scan: 6 },
  'Perisai Firewall': { icon: 'shield', type: 'bertahan', cpu: 15, cd: 9, kind: 'shield', dur: 3.5, col: C.lg },
  'Patch Kit': { icon: 'patch', type: 'bertahan', cpu: 0, cd: 1, kind: 'heal', col: C.lg },
};
// tampilan panah terbang per tier busur
const ARROW_LOOK = {
  common: { shaft: C.lbr, head: C.w, fl: C.r },
  rare: { shaft: C.lgr, head: C.c, fl: C.b, light: 'blue' },
  epic: { shaft: C.lvio, head: C.w, fl: C.pu, trail: C.vio, light: 'vio' },
  mythic: { shaft: C.y, head: C.w, fl: C.r, trail: C.o, light: 'yel' },
};
const USE_DUR = { proj: .15, slash: .22, throw: .3, shield: .3, heal: .45, farm: .28 };
const hasGear = n => !!n && (n === 'ping' || G.inv[n] > 0);
// Hotbar ala Minecraft: 10 slot yang diatur pemain dari inventory, satu slot dipegang (G.sel).
function equip(name, slot) {
  const i = G.hot.indexOf(name), prev = G.hot[slot];
  if (i === slot) return;
  if (i >= 0) G.hot[i] = prev; // tukar posisi kalau item sudah ada di slot lain
  G.hot[slot] = name; buildHotbar(); beep(900, .04);
  toast(`${name} → slot ${(slot + 1) % 10}`, prev && i < 0 ? `${prev} dilepas dari hotbar.` : '', 1500);
}
function unequip(name) { const i = G.hot.indexOf(name); if (i < 0) return; G.hot[i] = null; buildHotbar(); beep(400, .04); toast(`${name} dilepas dari hotbar`, '', 1500); }
function selectSlot(i) {
  if (i === G.sel) return;
  G.sel = i; buildHotbar(); beep(820, .02, 'square', .02);
  const n = G.hot[i], el = $('heldName');
  el.textContent = n ? n + '  ·  ' + GEAR[n].type : '(slot kosong)';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(selectSlot.t); selectSlot.t = setTimeout(() => el.classList.remove('show'), 1400);
}
const liveMons = () => W.mons.filter(m => !m.dead && !m.dying && Math.abs(m.x - G.p.x) < 260 && Math.abs(m.y - G.p.y) < 220);
function distSeg(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / l));
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}
// ---- Auto-lock: monster terdekat dalam jangkauan otomatis dibidik ----
const LOCK_R = 110;
const hitH = m => m.type === 'author' ? 63 : MON[m.type].sz; // tinggi hitbox, tidak ikut ukuran gambar
function findLock() {
  const p = G.p; let best = null, bd = LOCK_R;
  for (const m of W.mons) {
    if (m.dead || m.dying || m.disguised || (m.type === 'warden' && !m.duel)) continue;
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (m.type === 'shade' && m.scan <= 0 && d > 45) continue; // Rootkit Shade baru bisa di-lock kalau dekat / sudah di-scan
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
const mouseWorld = () => [G.cam.x + mouse.x / S, G.cam.y + mouse.y / S];
// arah bidikan: ke target lock kalau ada, kalau tidak ke kursor, kalau tidak ke arah hadap
function aimVec() {
  const p = G.p, ox = p.x, oy = p.y - 7;
  let tx, ty;
  if (G.lock) { tx = G.lock.x; ty = G.lock.y - hitH(G.lock) * .4; }
  else if (mouse.on) [tx, ty] = mouseWorld();
  else return DIRV[p.dir];
  const dx = tx - ox, dy = ty - oy, l = Math.hypot(dx, dy);
  return l < 2 ? DIRV[p.dir] : [dx / l, dy / l];
}
function faceAim(dx, dy) { G.p.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'); G.p.aimT = .35; }

function useGear(n) {
  const s = GEAR[n]; if (!s || (G.cds[n] || 0) > 0 || slotTerkunci(n)) return;
  if (!hasGear(n)) { toast(`${n} habis`, 'Cari lagi dari box atau monster.', 1200); G.cds[n] = .8; return; }
  if (G.cpu < s.cpu) { toast('CPU tidak cukup', 'Tunggu CPU terisi, atau pakai ransum CPU [I].', 1500); beep(120, .1); return; }
  if (s.kind === 'farm') { farmUse(n, s); updateBars(); return; }
  if (s.kind === 'peti') return petiPakai(n, s);
  const p = G.p;
  if (s.kind === 'heal') {
    if (ITEMS[n].use()) { G.inv[n]--; G.cds[n] = s.cd; p.use = { n, t: 0, dur: USE_DUR.heal }; addFx({ k: 'cast', p, col: C.lg, dur: .7 }); chime(); buildHotbar(); }
    updateBars(); return;
  }
  G.cpu -= s.cpu; G.cds[n] = s.cd; p.use = { n, t: 0, dur: USE_DUR[s.kind] };
  if (s.kind === 'shield') {
    G.shield = s.dur; floatText(p.x, p.y - 36, 'FIREWALL', s.col);
    addFx({ k: 'wave', x: p.x, y: p.y - 12, max: 34, col: C.lg, dur: .35 }); bits(p.x, p.y - 8, [C.lg, C.w], 10, 14); beep(400, .15, 'triangle', .04); updateBars(); return;
  }
  const [dx, dy] = aimVec(), ox = p.x, oy = p.y - 7; p.atkT = .18; p.aim = [dx, dy];
  faceAim(dx, dy);
  if (n !== 'ping') floatText(p.x, p.y - 36, n, s.col);
  switch (s.kind) {
    case 'proj': { // busur Mythic melepas beberapa panah menyebar; tiap panah punya peluang CRITICAL sendiri
      const spam = n === 'ping' ? fragNilai('spambaron') : 0; // fragmen Baron Spam: 3 paket
      const cnt = spam ? 3 : s.multi || 1, a0 = Math.atan2(dy, dx), tier = s.tier || 'common';
      for (let i = 0; i < cnt; i++) {
        const an = a0 + (i - (cnt - 1) / 2) * .2, vx = Math.cos(an), vy = Math.sin(an);
        G.shots.push({ x: ox + vx * 6, y: oy + vy * 6, vx: vx * s.spd, vy: vy * s.spd, left: s.range, dmg: s.dmg * (spam || 1), col: s.col, size: s.size || 3, tool: n, arrow: s.arrow, noKb: s.noKb,
          tier: s.bow ? tier : null, crit: !!(s.crit && Math.random() < s.crit), pierce: s.pierce || 0, cpuHit: s.cpuHit || 0, hits: s.pierce ? [] : null });
      }
      addFx({ k: 'muzzle', x: ox + dx * 12, y: oy + dy * 12, a: a0, col: s.col, dur: .14 });
      beep(980, .04, 'square', .02); if (tier === 'epic' || tier === 'mythic') beep(1400, .05, 'triangle', .02); break;
    }
    case 'slash': {
      const cx = ox + dx * 16, cy = oy + dy * 16;
      const tier = s.tier || 'common', big = tier === 'epic' || tier === 'mythic';
      addFx({ k: 'arc', x: ox, y: oy, a: Math.atan2(dy, dx), col: s.col, dur: big ? .32 : .26, tier, el: s.pas });
      const crit = s.crit && Math.random() < s.crit;
      let hits = 0; cutDecos(cx, cy, s.rad * .8, dx, dy); harvestSwing(cx, cy, s);
      for (const m of liveMons()) if (Math.hypot(m.x - cx, m.y - 7 - cy) < s.rad && hurt(m, s.dmg, n, crit)) hits++;
      if (crit && hits) { G.shake = Math.max(G.shake, .12); floatText(p.x, p.y - 44, 'CRITICAL!', TIERS[tier].col); }
      if (s.cpuHit && hits) { G.cpu = Math.min(maxCPU(), G.cpu + s.cpuHit * hits); floatText(p.x + 10, p.y - 30, `+${s.cpuHit * hits} CPU`, C.c); }
      if (s.wave) G.shots.push({ x: ox + dx * 14, y: oy + dy * 14, vx: dx * 260, vy: dy * 260, left: 70, dmg: s.dmg * .5, col: s.col, size: 3, tool: n, wave: Math.atan2(dy, dx) });
      if (!EXT.emit('slash', tier, crit && hits > 0)) { beep(tier === 'mythic' ? 760 : 600, .06, 'sawtooth', .03); if (big) beep(1200, .05, 'triangle', .02); } break;
    }
    case 'throw': { // bom dilempar ke target lock / kursor, meledak saat mendarat
      let tx, ty;
      if (G.lock) { tx = G.lock.x; ty = G.lock.y - 6; } else if (mouse.on) [tx, ty] = mouseWorld(); else { tx = ox + dx * 70; ty = oy + dy * 70; }
      const dd = Math.hypot(tx - ox, ty - oy); if (dd > s.range) { tx = ox + (tx - ox) / dd * s.range; ty = oy + (ty - oy) / dd * s.range; }
      G.bombs.push({ x0: ox + dx * 6, y0: oy, x1: tx, y1: ty, t: 0, dur: .45, n, s });
      beep(500, .05, 'triangle', .03); break;
    }
  }
  updateBars();
}
// ---------------- SKILL (tools) : 1 slot, klik kanan / R ----------------
// Cooldown makin lama untuk skill yang makin berat.
const SKILLS = {
  ping: { name: 'Ping Flood', cpu: 10, cd: 5, col: C.c, dmg: .6, desc: 'Rentetan 12 paket cepat menyebar ke depan.' },
  nmap: { name: 'Scan Radar', cpu: 15, cd: 10, col: C.lg, rad: 160, desc: 'Radar besar mendeteksi malware dan box di sekitar. Malware ditandai (+30% damage, Rootkit Shade terlihat), box diberi label gemboknya, Trojan yang menyamar ketahuan. Tanpa damage.' },
  netcat: { name: 'Reverse Shell', cpu: 12, cd: 7, col: C.lb, dmg: 2.2, dist: 70, desc: 'Menerjang ke depan menembus malware, meninggalkan garis koneksi yang melukai.' },
  hydra: { name: 'Naga 7 Kepala', cpu: 25, cd: 14, col: C.y, dmg: 2.4, len: 70, spread: .7, desc: 'Tujuh kepala naga muncul dan menyemburkan api ke depan. Jangkauan pendek tapi damage besar, area kerucut, kena 3 kali.' },
  john: { name: 'The Ripper', cpu: 25, cd: 16, col: C.r, dmg: 4.5, rad: 34, desc: 'John muncul sebentar dan mencakar tiga kali di depanmu. Damage tinggi di area kecil.' },
  wireshark: { name: 'Sirip Hiu', cpu: 20, cd: 18, col: C.lb, dmg: 2.6, spd: 150, range: 210, desc: 'Sirip hiu melaju ke depan menembus malware. Tiap malware yang kena memberimu +6 CPU.' },
  hashcat: { name: 'Kucing GPU', cpu: 30, cd: 20, col: C.o, dmg: 3, n: 5, range: 130, desc: 'Kucing GPU melompat berantai ke 5 malware terdekat.' },
  sqlmap: { name: 'DROP TABLE', cpu: 35, cd: 22, col: C.lg, dmg: 4.5, rad: 40, range: 130, desc: 'Tabel database jatuh dari langit ke target. Damage area dan stun 1,5 detik.' },
  'aircrack-ng': { name: 'Gelombang WiFi', cpu: 40, cd: 25, col: C.c, dmg: 2.5, rad: 130, desc: 'Gelombang WiFi raksasa di sekelilingmu. Semua malware kena damage dan stun 2 detik.' },
  metasploit: { name: 'Exploit', cpu: 60, cd: 35, col: C.r, dmg: 9, len: 230, desc: 'Mengisi daya lalu menembakkan sinar exploit raksasa. Satu-satunya skill yang menembus semua aturan Firewall Warden.' },
};
function useSkill() {
  if (G.ps.shock > 0) { floatText(G.p.x, G.p.y - 42, 'SETRUM!', C.c); return; }
  const n = G.skill;
  if (!n) { toast('Slot skill kosong', 'Pasang skill di Profile [P]: pilih skill, tekan E.', 2200); beep(140, .08); return; }
  if (!hasTool(n)) { toast(`${n} masih terkunci`, 'Pasang skill lain di Profile [P].', 1500); return; }
  const s = SKILLS[n], key = '@' + n;
  if ((G.cds[key] || 0) > 0) { toast(`${s.name} belum siap`, `Cooldown ${Math.ceil(G.cds[key])} detik lagi.`, 900); beep(140, .06); return; }
  if (G.cpu < s.cpu) { toast('CPU tidak cukup', `${s.name} butuh ${s.cpu} CPU.`, 1500); beep(120, .1); return; }
  const p = G.p, [dx, dy] = aimVec(), ox = p.x, oy = p.y - 7;
  p.aim = [dx, dy]; p.aimT = .5; p.atkT = .2; faceAim(dx, dy);
  if (SKILL_FX[n](s, ox, oy, dx, dy) === false) return; // tidak ada target: CPU & cooldown tidak terpakai
  G.cpu -= s.cpu; G.cds[key] = s.cd; addFx({ k: 'cast', p, col: s.col, dur: .6 });
  floatText(p.x, p.y - 40, s.name.toUpperCase(), s.col);
  updateBars();
}
// animasi skill: upd(a, dt) tiap frame, draw(b, cx, cy, a) saat render
function anim(dur, upd, draw) { const a = { t: 0, dur, upd, draw, fired: {} }; G.anims.push(a); return a; }
const once = (a, time, k) => a.t >= time && !a.fired[k] && (a.fired[k] = true);
const angDiff = (x, y) => { let d = x - y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return Math.abs(d); };
function skillTarget(ox, oy, dx, dy, range, def) {
  let tx, ty;
  if (G.lock) { tx = G.lock.x; ty = G.lock.y - 6; } else if (mouse.on) [tx, ty] = mouseWorld(); else { tx = ox + dx * def; ty = oy + dy * def; }
  const d = Math.hypot(tx - ox, ty - oy); if (d > range) { tx = ox + (tx - ox) / d * range; ty = oy + (ty - oy) / d * range; }
  return [tx, ty];
}
function updAnims(dt) { for (const a of G.anims) { a.t += dt; if (a.upd) a.upd(a, dt); } G.anims = G.anims.filter(a => a.t < a.dur); }
function ring(b, x, y, r, col, w) { b.strokeStyle = col; b.lineWidth = w || 1; pring(b, x, y, Math.max(0, r), w || 1, col); }

const SKILL_FX = {
  ping(s, ox, oy, dx, dy) { // Ping Flood: 12 paket menyebar
    const a0 = Math.atan2(dy, dx);
    anim(.62, a => {
      while ((a.n || 0) < Math.min(12, Math.floor(a.t / .05) + 1)) {
        a.n = (a.n || 0) + 1; const an = a0 + (Math.random() - .5) * .7;
        G.shots.push({ x: G.p.x, y: G.p.y - 7, vx: Math.cos(an) * 300, vy: Math.sin(an) * 300, left: 150, dmg: s.dmg, col: C.c, size: 2, tool: 'ping' });
        addFx({ k: 'muzzle', x: G.p.x + Math.cos(an) * 12, y: G.p.y - 9 + Math.sin(an) * 12, a: an, col: C.c, dur: .12 }); if (a.n === 12) addFx({ k: 'wave', x: G.p.x, y: G.p.y - 9, max: 36, col: C.c, dur: .35 });
        beep(1100 + a.n * 30, .02, 'square', .015);
      }
    });
  },
  nmap(s, ox, oy) { // Scan Radar: tandai malware, box, dan trojan
    let nm = 0, nb = 0, nt = 0; G.scanned = [];
    for (const m of W.mons) {
      if (m.dead || Math.hypot(m.x - ox, m.y - oy) > s.rad) continue;
      if (m.disguised) { G.scanned.push({ kind: 'trojan', ref: m }); nt++; } else { m.scan = 10; nm++; }
    }
    for (const b of W.boxes) if (!b.opened && Math.hypot(b.x * TS + 8 - ox, b.y * TS + 8 - oy) < s.rad) { G.scanned.push({ kind: 'box', ref: b }); nb++; }
    G.scanUntil = G.t + 10;
    toast('nmap: scan selesai', `${nm} malware ditandai · ${nb} box terdeteksi` + (nt ? ` · ${nt} TROJAN menyamar!` : ''), 3000);
    beep(600, .3, 'sine', .04); setTimeout(() => beep(900, .2, 'sine', .03), 250);
    anim(.9, null, (b, cx, cy, a) => SKD.nmap(b, cx, cy, a, ox, oy, s.rad));
  },
  netcat(s, ox, oy, dx, dy) { // Reverse Shell: terjang
    const p = G.p, sx = p.x, sy = p.y - 7;
    for (let k = 0; k < 16; k++) { const a = tryMove(p, dx * s.dist / 16, 0, hitP), b = tryMove(p, 0, dy * s.dist / 16, hitP); if (!a && !b) break; }
    const ex = p.x, ey = p.y - 7, hit = liveMons().filter(m => distSeg(m.x, m.y - 6, sx, sy, ex, ey) < 16);
    p.inv = Math.max(p.inv, .4); beep(500, .1, 'sawtooth', .03);
    anim(.7, a => { if (once(a, .1, 'h')) { for (const m of hit) hurt(m, s.dmg, 'netcat'); burst(ex, ey, [C.lb, C.w], 10, 50); } },
      (b, cx, cy, a) => SKD.netcat(b, cx, cy, a, sx, sy, ex, ey));
  },
  hydra(s, ox, oy, dx, dy) { // Naga 7 kepala menyembur ke depan
    const a0 = Math.atan2(dy, dx); G.shake = .2; beep(90, .5, 'sawtooth', .05);
    anim(1.2, a => {
      for (const [tt, k] of [[.45, 1], [.65, 2], [.85, 3]]) if (once(a, tt, k)) {
        const p = G.p;
        for (const m of liveMons()) { const d = Math.hypot(m.x - p.x, m.y - 6 - (p.y - 8)); if (d < s.len + 12 && angDiff(Math.atan2(m.y - 6 - (p.y - 8), m.x - p.x), a0) < s.spread + .2) hurt(m, s.dmg, 'hydra'); }
        beep(150 + k * 40, .15, 'sawtooth', .04);
        for (let i = -1; i <= 1; i++) boom(p.x + Math.cos(a0 + i * .5) * (s.len * (.55 + k * .13)), p.y - 4 + Math.sin(a0 + i * .5) * (s.len * (.55 + k * .13)), 13 + k * 3, C.o, k === 3);
      }
      if (a.t > .4 && a.t < .95 && a.heads) for (const [hx, hy, an] of a.heads) if (Math.random() < .6) {
        const v = 120 + Math.random() * 60, j = (Math.random() - .5) * .3;
        G.parts.push({ x: hx, y: hy, vx: Math.cos(an + j) * v, vy: Math.sin(an + j) * v, life: .35, max: .35, col: [C.o, C.y, C.r, C.w][Math.random() * 4 | 0], s: 3, fire: 1, drag: true });
      }
    }, (b, cx, cy, a) => {
      const k = Math.min(1, a.t / .35), out = a.t > a.dur - .25 ? (a.dur - a.t) / .25 : 1, L = s.len * .5 * k * out;
      const bx = G.p.x + Math.cos(a0) * 6, by = G.p.y - 8, open = a.t > .4 && a.t < .95; a.heads = [];
      const necks = [];
      for (let i = 0; i < 7; i++) {
        const an = a0 + (i - 3) / 3 * s.spread * 1.45, wob = Math.sin(a.t * 14 + i * 1.7) * 1.5, Li = L * (i % 2 ? .72 : 1); // kepala berselang panjang-pendek supaya tidak menumpuk
        const hx = bx + Math.cos(an) * Li, hy = by + Math.sin(an) * Li + wob;
        const qx = bx + Math.cos(a0) * L * .35, qy = by + Math.sin(a0) * L * .35 - 8;
        const pts = []; for (let j = 0; j <= 14; j++) { const t = j / 14, u = 1 - t; pts.push([u * u * bx + 2 * u * t * qx + t * t * hx, u * u * by + 2 * u * t * qy + t * t * hy, (3.4 - t * 1.6) * Math.min(1, k * 1.5)]); }
        necks.push({ an, hx, hy, pts });
      }
      const disc = (x, y, r, c) => { b.fillStyle = c; b.beginPath(); b.arc(Math.round(x - cx), Math.round(y - cy), Math.max(.5, r), 0, Math.PI * 2); b.fill(); };
      for (const n of necks) for (const [x, y, r] of n.pts) disc(x, y, r + 1, '#101018'); // outline leher
      disc(bx, by + 2, 6 * k + 1, '#101018');
      for (const n of necks) for (const [x, y, r] of n.pts) disc(x, y, r, '#1d6b3a');
      for (const n of necks) for (const [x, y, r] of n.pts.slice(0, -2)) disc(x, y - r * .35, r * .5, '#38b764'); // kilau sisik
      disc(bx, by + 2, 6 * k, '#1d6b3a'); disc(bx - 1, by + 1, 3.5 * k, '#38b764'); // badan naga
      if (k > .5) for (let i = -1; i <= 1; i++) { const x = Math.round(bx + i * 3 - cx), y = Math.round(by - 3 + Math.abs(i) - cy); b.fillStyle = '#101018'; b.fillRect(x - 1, y - 2, 3, 3); b.fillStyle = '#e8ffd0'; b.fillRect(x, y - 1, 1, 2); } // duri punggung
      const img = SPR.hydra[open ? 1 : 0];
      for (const n of [...necks.filter((_, i) => i % 2), ...necks.filter((_, i) => !(i % 2))]) {
        b.save(); b.translate(Math.round(n.hx - cx), Math.round(n.hy - cy)); b.rotate(n.an); if (Math.cos(n.an) < 0) b.scale(1, -1);
        b.globalAlpha = Math.min(1, k * 1.5); b.drawImage(img, -3, -9); b.restore();
        a.heads.push([n.hx + Math.cos(n.an) * 14, n.hy + Math.sin(n.an) * 14, n.an]);
      }
    });
  },
  john(s, ox, oy, dx, dy) { // The Ripper: tiga cakaran
    const a0 = Math.atan2(dy, dx), tx = ox + dx * 24, ty = oy + dy * 24;
    anim(.8, a => {
      for (const [tt, i] of [[.15, 0], [.27, 1], [.39, 2]]) if (once(a, tt, i)) {
        for (const m of liveMons()) if (Math.hypot(m.x - tx, m.y - 7 - ty) < s.rad) hurt(m, s.dmg / 3, 'john');
        G.shake = .12; beep(700 - i * 120, .08, 'sawtooth', .04);
      }
    }, (b, cx, cy, a) => {
      const p = G.p, fa = Math.min(1, a.t / .1) * Math.min(1, (a.dur - a.t) / .2);
      b.globalAlpha = fa; b.drawImage(SPR.npcF.john[FR_ATK + (a.t > .15 ? 1 : 0)], Math.round(p.x - dx * 16 - dy * 14 - 12 - cx), Math.round(p.y - dy * 8 - 28 - cy)); b.globalAlpha = 1;
      SKD.claws(b, cx, cy, a, a0, tx, ty);
    });
  },
  wireshark(s, ox, oy, dx, dy) { // Sirip Hiu menembus malware
    const f = { x: ox + dx * 8, y: oy + 6 + dy * 8 }, hit = new Set();
    beep(220, .3, 'triangle', .04);
    anim(s.range / s.spd, (a, dt) => {
      f.x += dx * s.spd * dt; f.y += dy * s.spd * dt;
      if (a.t > .15 && blocked(f.x, f.y)) { a.t = a.dur; boom(f.x, f.y - 4, 24, C.lb, false); return; }
      if (Math.random() < .5) G.parts.push({ x: f.x + (Math.random() - .5) * 8, y: f.y, vx: -dx * 20, vy: -dy * 20 - 10, life: .3, max: .3, col: C.lb, drag: true });
      for (const m of liveMons()) if (!hit.has(m) && Math.hypot(m.x - f.x, m.y - f.y) < 15) {
        hit.add(m); hurt(m, s.dmg, 'wireshark'); G.cpu = Math.min(maxCPU(), G.cpu + 6); floatText(G.p.x, G.p.y - 34, '+6 CPU', C.c);
      }
    }, (b, cx, cy, a) => SKD.fin(b, cx, cy, a, f, dx, dy));
  },
  hashcat(s, ox, oy) { // Kucing GPU melompat berantai
    const pts = [[ox, oy]], tg = [], pool = liveMons().filter(m => !m.disguised && m.type !== 'warden');
    let cxp = ox, cyp = oy;
    while (tg.length < s.n) {
      let best = null, bd = s.range;
      for (const m of pool) { if (tg.includes(m)) continue; const d = Math.hypot(m.x - cxp, m.y - cyp); if (d < bd) { bd = d; best = m; } }
      if (!best) break; tg.push(best); cxp = best.x; cyp = best.y - 6; pts.push([cxp, cyp]);
    }
    if (!tg.length) { toast('Kucing GPU tidak menemukan target', 'Dekati malware dulu.', 1500); beep(140, .08); return false; }
    const hop = .2;
    anim(tg.length * hop + .35, a => {
      for (let j = 0; j < tg.length; j++) if (once(a, (j + 1) * hop, j)) { hurt(tg[j], s.dmg, 'hashcat'); boom(pts[j + 1][0], pts[j + 1][1], j === tg.length - 1 ? 30 : 16, C.o, j === tg.length - 1); beep(900 + j * 100, .05, 'square', .03); }
    }, (b, cx, cy, a) => {
      const j = Math.min(tg.length - 1, Math.floor(a.t / hop)), k = Math.min(1, (a.t - j * hop) / hop);
      const [x0, y0] = pts[j], [x1, y1] = pts[j + 1], h = a.t > tg.length * hop ? 0 : Math.sin(k * Math.PI) * 14;
      const x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k;
      SKD.cat(b, cx, cy, a, x, y, h, x1 < x0 ? -1 : 1, a.t > tg.length * hop ? Math.max(0, 1 - (a.t - tg.length * hop) / .35) : 1);
    });
  },
  sqlmap(s, ox, oy, dx, dy) { // DROP TABLE dari langit
    const [tx, ty] = skillTarget(ox, oy, dx, dy, s.range, 80);
    beep(1200, .4, 'sine', .03);
    anim(1, a => {
      if (once(a, .5, 'land')) {
        for (const m of liveMons()) if (Math.hypot(m.x - tx, m.y - 7 - ty) < s.rad) { hurt(m, s.dmg, 'sqlmap'); m.stun = Math.max(m.stun || 0, 1.5); }
        G.shake = .35; floatText(tx, ty - 24, 'DROP TABLE', C.lg); beep(80, .35, 'sawtooth', .06);
      }
    }, (b, cx, cy, a) => SKD.table(b, cx, cy, a, tx, ty, s.rad));
  },
  'aircrack-ng'(s) { // Gelombang WiFi raksasa + stun
    G.shake = .25; beep(300, .5, 'sine', .05);
    anim(1.1, a => {
      if (once(a, .25, 'h')) for (const m of liveMons()) if (Math.hypot(m.x - G.p.x, m.y - G.p.y) < s.rad) { hurt(m, s.dmg, 'aircrack-ng'); m.stun = Math.max(m.stun || 0, 2); }
    }, (b, cx, cy, a) => SKD.wifi(b, cx, cy, a, s.rad));
  },
  metasploit(s, ox, oy, dx, dy) { // Exploit: isi daya lalu sinar raksasa
    const x1 = ox + dx * s.len, y1 = oy + dy * s.len;
    beep(200, .4, 'sawtooth', .03); setTimeout(() => beep(400, .3, 'sawtooth', .03), 200);
    anim(1.05, a => {
      if (a.t < .4) for (let i = 0; i < 3; i++) { const an = Math.random() * Math.PI * 2, r = 22; G.parts.push({ x: ox + Math.cos(an) * r, y: oy + Math.sin(an) * r, vx: -Math.cos(an) * 60, vy: -Math.sin(an) * 60, life: .3, max: .3, col: Math.random() < .5 ? C.r : C.o }); }
      if (once(a, .4, 'fire')) {
        for (const m of W.mons) if (!m.dead && distSeg(m.x, m.y - 8, ox, oy, x1, y1) < 18) hurt(m, s.dmg, 'metasploit');
        G.shake = .5; flash(); beep(60, .6, 'sawtooth', .07);
      }
    }, (b, cx, cy, a) => SKD.exploit(b, cx, cy, a, ox, oy, x1, y1, dx, dy));
  },
};

function hurt(m, mult, tool, crit2, noKb, from) {
  if (m.dead || m.dying) return false;
  if (m.disguised) revealTrojan(m);
  if (m.type === 'warden' && !wardenIzin(m, tool)) return false; // aturan firewall (musuh.js)
  const def = MON[m.type];
  if ((def.mini || def.boss) && !m.fight && m.room && !inRoom(m, G.p.x, G.p.y)) { // tidak bisa dicicil dari luar arena
    if (!(m.infoT > G.t)) { m.infoT = G.t + .5; floatText(m.x, m.y - 46, 'DI LUAR ARENA', C.lgr); } return false;
  }
  if ((def.wil || def.kembar) && !wilIzin(m, tool)) return false; // boss wilayah (boswilayah.js)
  let d = atk() * mult * (.85 + Math.random() * .3), tag = '';
  const gt = GEAR[tool], wk = gt && gt.sword ? 'Pedang Byte' : gt && gt.bow ? 'Panah Paket' : tool; // kelemahan pedang & busur berlaku untuk semua tier
  if (!from) { d *= 1 + masakBuff('atk'); if (gt && !crit2 && Math.random() < masakBuff('crit')) crit2 = true; if (fragCrit(tool)) crit2 = true; d *= fragBarisan(tool); } // buff makanan & fragmen boss, tidak berlaku untuk John
  if (def.weak === wk) { d *= modeLemah(def); tag = 'WEAK '; }
  if (crit2) { d *= 2; tag += 'CRIT '; }
  if (m.scan > 0) d *= 1.3;
  if (G.crit && !from) { d *= 3; G.crit = false; tag += 'CRIT '; G.shake = .2; }
  if (!from) G.dangerT = 0; // pemain sedang bertarung
  else m.jAggro = 3; // malware yang dipukul John balas mengejarnya
  d = Math.max(1, Math.round(d)); m.hp -= d; m.hit = .1; m.stun = Math.max(m.stun, .15);
  if (def.final) bobKena(m, d, tool, from); // pukulan pemain bisa menggagalkan git revert (bob.js)
  hitSpark(m, gt, tool, tag.includes('CRIT'), from);
  m.lastPas = (gt && gt.pas) || null; // dipakai Overflow: hanya kalau pukulan terakhir dari pedang berpasif itu
  if (gt && gt.pas && m.hp > 0) applyPassive(m, gt.pas, mult, from);
  if (!noKb && !def.mini && !def.boss) { // knockback (ping hotbar tidak mendorong malware; mini boss terlalu berat untuk didorong)
    const o = from || G.p, a = Math.atan2(m.y - o.y, m.x - o.x);
    for (let k = 0; k < 4; k++) { tryMove(m, Math.cos(a) * 1.5, 0, hitM); tryMove(m, 0, Math.sin(a) * 1.5, hitM); }
  }
  floatText(m.x + (Math.random() - .5) * 8, m.y - LH(SPR.mon[m.type].r[0]), tag + d, tag ? C.y : C.w);
  bounceText();
  if (tag.includes('CRIT') || (def.mini && mult >= 2.5)) { G.texts[G.texts.length - 1].big = true; G.hitStop = Math.max(G.hitStop, def.mini ? .08 : .05); G.shake = Math.max(G.shake, .12); }
  beep(250 + Math.random() * 80, .04, 'square', .03);
  if (m.hp <= 0) killMon(m);
  return true;
}
// ---------------- PASIF PEDANG (Epic ke atas) ----------------
// shock: listrik melompat ke 2 malware terdekat · frost: lambat · poison: racun bertumpuk · burn: terbakar & menyambar
// overflow: malware yang tumbang meledak · null: malware biasa di bawah 15% HP langsung dihapus
const PASSIVE = {
  shock: { name: 'Setrum', col: C.y, chance: .35, jumps: 2, k: .6, range: 64 },
  frost: { name: 'Beku', col: C.c, dur: 2.5, slow: .4, bossSlow: .7 },
  poison: { name: 'Racun', col: C.lg, dur: 4, max: 5, k: .1 },
  burn: { name: 'Api', col: C.o, dur: 3, k: .22, every: .5, spread: .2 },
  overflow: { name: 'Overflow', col: C.y, rad: 42, k: 1.5 },
  null: { name: 'Hapus', col: C.lvio, hp: .15 },
};
const PASSIVE_TXT = {
  shock: '35% tebasan melompat ke 2 malware terdekat (60% damage)',
  frost: 'Malware melambat 60% selama 2,5 dtk (mini boss 30%)',
  poison: 'Racun bertumpuk sampai 5, melukai tiap detik selama 4 dtk',
  burn: 'Membakar 3 dtk, kadang menyambar malware di dekatnya',
  overflow: 'Malware yang tumbang meledak, melukai sekitarnya',
  null: 'Malware biasa di bawah 15% HP langsung dihapus',
};
const slowK = m => m.frost > 0 ? (MON[m.type].mini ? PASSIVE.frost.bossSlow : PASSIVE.frost.slow) : 1;
function clearStatus(m) { m.frost = 0; m.poison = null; m.burn = 0; m.lastPas = null; }
function applyPassive(m, pas, mult, from) {
  const P = PASSIVE[pas], def = MON[m.type];
  switch (pas) {
    case 'shock': {
      if (Math.random() >= P.chance) break;
      const near = liveMons().filter(o => o !== m && !o.disguised && o.type !== 'warden' && Math.hypot(o.x - m.x, o.y - m.y) < P.range)
        .sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y)).slice(0, P.jumps);
      let px = m.x, py = m.y - 8;
      for (const o of near) { zapFx(px, py, o.x, o.y - 8); hurt(o, mult * P.k, 'shock', false, true, from); px = o.x; py = o.y - 8; }
      zapFx(m.x - 6, m.y - 16, m.x + 6, m.y - 2);
      if (near.length) { floatText(m.x, m.y - 38, 'SETRUM!', P.col); beep(1600, .04, 'square', .02); }
      break;
    }
    case 'frost':
      if (!(m.frost > 0)) floatText(m.x, m.y - 38, 'BEKU', P.col);
      m.frost = P.dur; break;
    case 'poison':
      if (!m.poison) m.poison = { n: 0, t: 0, tick: 1 };
      m.poison.n = Math.min(P.max, m.poison.n + 1); m.poison.t = P.dur;
      if (m.poison.n === P.max && !m.poison.maxed) { m.poison.maxed = true; floatText(m.x, m.y - 38, 'RACUN x5', P.col); }
      break;
    case 'burn':
      if (!(m.burn > 0)) { floatText(m.x, m.y - 38, 'TERBAKAR', P.col); m.burnTick = P.every; }
      m.burn = P.dur; break;
    case 'null':
      if (!def.mini && !def.boss && m.hp < m.maxhp * P.hp) {
        floatText(m.x, m.y - 38, 'rm -rf', P.col); burst(m.x, m.y - 8, [C.k, C.vio, C.lvio], 18, 50);
        beep(90, .2, 'sawtooth', .04); m.hp = 0;
      }
      break;
  }
}
function zapFx(x0, y0, x1, y1) { // garis listrik patah-patah
  let ax = x0, ay = y0;
  for (let i = 1; i <= 3; i++) {
    const bx = x0 + (x1 - x0) * i / 3 + (i < 3 ? (Math.random() - .5) * 10 : 0), by = y0 + (y1 - y0) * i / 3 + (i < 3 ? (Math.random() - .5) * 10 : 0);
    G.fx.push({ k: 'zap', x0: ax, y0: ay, x1: bx, y1: by, col: i % 2 ? C.y : C.w, t: 0, dur: .18 }); ax = bx; ay = by;
  }
}
function dotHurt(m, d, col) {
  if (m.dead || m.dying) return;
  d = Math.max(1, Math.round(d)); m.hp -= d; m.hit = .06;
  floatText(m.x + (Math.random() - .5) * 10, m.y - LH(SPR.mon[m.type].r[0]), d, col); bounceText();
  if (m.hp <= 0) killMon(m);
}
function overflowBlast(m) {
  const P = PASSIVE.overflow;
  boom(m.x, m.y - 8, P.rad * .9, P.col); bits(m.x, m.y - 8, [C.y, C.w], 12, 24); floatText(m.x, m.y - 44, 'OVERFLOW!', P.col);
  for (const o of liveMons()) if (o !== m && Math.hypot(o.x - m.x, o.y - m.y) < P.rad) { o.lastPas = null; hurt(o, P.k, 'overflow', false, false, m); }
}
function updStatus(dt) {
  for (const m of W.mons) {
    if (m.dead || m.dying) continue;
    if (m.frost > 0) m.frost -= dt;
    const ps = m.poison;
    if (ps) {
      ps.t -= dt; ps.tick -= dt;
      if (ps.tick <= 0) { ps.tick = 1; dotHurt(m, atk() * PASSIVE.poison.k * ps.n, C.lg); if (m.dead) continue; }
      if (ps.t <= 0) m.poison = null;
    }
    if (m.burn > 0) {
      const P = PASSIVE.burn; m.burn -= dt; m.burnTick -= dt;
      if (m.burnTick <= 0) {
        m.burnTick = P.every; dotHurt(m, atk() * P.k, C.o); if (m.dead) continue;
        if (Math.random() < P.spread) {
          const o = W.mons.find(o => o !== m && !o.dead && !o.dying && !o.disguised && o.type !== 'warden' && !(o.burn > 0) && Math.hypot(o.x - m.x, o.y - m.y) < 30);
          if (o) { o.burn = P.dur * .6; o.burnTick = P.every; burst(o.x, o.y - 8, [C.o, C.y], 6, 30); }
        }
      }
    }
  }
}
// tanda status di atas malware
function drawStatus(b, m, cx, cy, ih) {
  const x = Math.round(m.x - cx), y = Math.round(m.y - cy), top = y - ih, mid = y - ih / 2, t = G.t, w = ih / 2 + 3;
  if (m.frost > 0) { // es: lingkaran beku di kaki + serpihan salju mengitari
    b.globalAlpha = .45; b.fillStyle = C.c; b.beginPath(); b.ellipse(x, y, w, 3, 0, 0, Math.PI * 2); b.fill();
    b.globalAlpha = .9;
    for (let i = 0; i < 6; i++) { const a = t * 1.6 + i * 1.05; b.fillStyle = i % 2 ? C.w : C.c; b.fillRect(x + Math.round(Math.cos(a) * w), Math.round(mid + Math.sin(a) * 5), 2, 2); }
    b.globalAlpha = 1;
  }
  if (m.poison) { // racun: gelembung hijau naik, makin banyak tumpukan makin banyak gelembung
    for (let i = 0; i < m.poison.n + 1; i++) {
      const k = (t * .9 + i / (m.poison.n + 1)) % 1, bx = x - w + 2 + ((i * 7) % (w * 2 - 2));
      b.globalAlpha = 1 - k; b.fillStyle = i % 2 ? C.lg : C.g; b.fillRect(bx, Math.round(mid + 4 - k * 14), 3, 3);
    }
    b.globalAlpha = 1;
  }
  if (m.burn > 0) { // api: lidah api naik dari badan
    for (let i = 0; i < 5; i++) {
      const k = (t * 2.4 + i / 5) % 1, fx = x - w + 2 + i * Math.round((w * 2 - 4) / 4) + Math.round(Math.sin(t * 9 + i) * 1);
      b.globalAlpha = 1 - k * .8; b.fillStyle = k < .3 ? C.y : k < .65 ? C.o : C.r; const sz = k < .5 ? 3 : 2;
      b.fillRect(fx, Math.round(y - 2 - k * (ih * .9)), sz, sz);
    }
    b.globalAlpha = 1;
  }
}
function killMon(m) {
  const def = MON[m.type];
  if (m.lastPas === 'overflow') overflowBlast(m);
  clearStatus(m);
  m.dead = true; m.respawn = def.mini ? Infinity : 45; // mini boss kembali lewat timer 15 menit, bukan respawn biasa
  shatter(m);
  if (!m.kecil) EXT.emit('kill', m); // worm hasil belahan tidak dihitung misi
  belahWorm(m); m.g = null; m.gcd = null; m.call = 0;
  beep(180, .15, 'square', .04); setTimeout(() => beep(90, .2, 'square', .04), 80);
  const exp = Math.max(1, Math.round((5 + m.lv * 3) * Math.max(.3, Math.min(1.6, 1 + (m.lv - G.lv) * .1)) * (def.mini || def.boss ? 8 : m.minion ? .5 : 1) * cuBonus(m) * (1 + masakBuff('rezeki')))); // cuBonus: +15% di malam hari (cuaca.js)
  floatText(m.x, m.y - 34, `+${exp} EXP`, C.y);
  gainExp(exp);
  addCoin('alk', Math.round((3 + m.lv * 2) * (.8 + Math.random() * .4) * (def.boss ? 10 : def.mini ? 8 : m.minion ? .5 : 1) * cuBonus(m) * (1 + masakBuff('rezeki'))), m.x, m.y - 34);
  const btc = def.final ? W.rekaman ? 1 : 10 : def.boss ? 3 : def.mini ? 1 : m.lv >= 15 && Math.random() < .04 + (m.lv - 15) * .004 ? 1 : 0;
  if (btc) { addCoin('btc', btc, m.x, m.y - 42); if (!def.mini) { toast(`+${btc} Botcoin!`, `${def.name} menyimpan dompet kripto.`, 2200); chime(); } }
  if (def.mini) return bossKilled(m);
  if (def.boss) return wardenKalah(m);
  if (m.minion) return; // minion mini boss tidak menjatuhkan box
  const reg = W.arena ? -1 : G.dun ? W.theme.region : W.reg[idx(Math.floor(m.x / TS), Math.floor(m.y / TS))];
  const es = reg > 0 && regionSword(reg);
  if (es && !owned(es) && Math.random() < SWORD_DROP.epicChance) return swordFound(es, def.name);
  if (Math.random() < SWORD_DROP.monChance) { const cs = pickNew(SWORD_DROP.common); if (cs) return swordFound(cs, def.name); }
  const r = Math.random();
  if (r < .22) dropBox(m);
  else if (r < .4) { const it = Math.random() < .55 ? 'Patch Kit' : 'ransum CPU'; addItem(it); toast('Item didapat', it, 1800); }
}
function dropBox(m) {
  let tx = Math.floor(m.x / TS), ty = Math.floor((m.y - 4) / TS);
  const near = (x, y, e) => e && Math.hypot(x * TS + 8 - e.x, y * TS + 12 - e.y) <= 12;
  const ok = (x, y) => inb(x, y) && !W.solid[idx(x, y)] && !(W === OW && (inYard(x, y) || plotAt(x, y))) && !near(x, y, G.p) && !near(x, y, JF);
  if (!ok(tx, ty)) { let f = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) if (ok(tx + a, ty + b)) { tx += a; ty += b; f = true; break; } if (!f) return; }
  const reg = W.reg[idx(tx, ty)];
  const locks = [['password'], ['password', 'port', 'password'], ['hash'], ['db', 'password'], ['hash', 'db'], ['password', 'hash'], ['password', 'port']][reg];
  const b = { id: 10000 + W.boxes.length, x: tx, y: ty, lock: locks[(Math.random() * locks.length) | 0], lv: m.lv, opened: false, drop: true, code: (0x1000 + (Math.random() * 0xEFFF | 0)).toString(16) };
  W.boxes.push(b); W.solid[idx(tx, ty)] = 1; W.occ[idx(tx, ty)] = 1;
  INTER.push({ kind: 'box', ref: b, x: tx * TS + 8, y: ty * TS + 12, label: 'Buka' });
  burst(tx * TS + 8, ty * TS + 8, [C.y, C.w], 12, 40);
  toast(`${MON[m.type].name} menjatuhkan Locked Box!`, `Kunci: ${LOCK_NAME[b.lock]}`, 2200);
}
function damagePlayer(n, from) {
  const p = G.p; if (p.inv > 0 || p.roll || G.mode !== 'play') return;
  if (fragTiruan()) return;
  n = modeDmg(n);
  if (G.equip.shield && G.shieldCd <= 0) { // shield otomatis: blok penuh satu serangan, lalu cooldown
    G.shieldCd = ARMOR[G.equip.shield].cd; p.inv = .5; G.domeT = .4;
    floatText(p.x + 8, p.y - 42, 'BLOCK', C.c);
    G.fx.push({ k: 'wave', x: p.x, y: p.y - 7, max: 22, col: C.c, t: 0, dur: .35 });
    burst(p.x, p.y - 8, [C.c, C.w, C.y], 10, 50); beep(1200, .06, 'square', .04); setTimeout(() => beep(900, .08, 'square', .03), 50);
    const fx = ARMOR[G.equip.shield].fx;
    if (fx === 'reflect' && from && from.type && !from.dead) { hurt(from, 1.5, 'Perisai Honeypot', false, true); floatText(from.x, from.y - 30, 'PANTUL', C.y); }
    if (fx === 'blast') {
      G.fx.push({ k: 'wave', x: p.x, y: p.y - 7, max: 56, col: C.lvio, t: 0, dur: .45 }); burst(p.x, p.y - 8, [C.lvio, C.y, C.w], 24, 110); G.shake = .2;
      for (const m of liveMons()) if (Math.hypot(m.x - p.x, m.y - p.y) < 56) hurt(m, 1, 'Perisai Air Gap');
    }
    return;
  }
  const ad = 1 - (1 - armorDef()) * (1 - masakBuff('tahan')); if (ad > 0) n = Math.max(1, Math.round(n * (1 - ad)));
  const sb = setBonus();
  if (sb && sb.pas === 'thorns' && from && from.type && !from.dead) { const r = Math.max(1, Math.round(n * .3)); hurt(from, r / atk(), 'duri', false, true); } // pasif DURI Set Honeypot
  if (G.shield > 0) { n = Math.max(1, Math.round(n * .25)); floatText(p.x + 8, p.y - 42, 'BLOCK', C.lg); }
  if (G.shield > 0) G.domeT = .3;
  addFx({ k: 'hit', x: p.x, y: p.y - 12, a: from ? Math.atan2(p.y - from.y, p.x - from.x) : 0, r: 12, rp: fxRamp(C.r), dur: .26 }); debris(p.x, p.y - 12, [C.r, '#ff8a7a'], 7, 60);
  G.hp -= n; p.inv = .7; G.sinceHit = 0; G.dangerT = 0; G.shake = .2; flash(true);
  floatText(p.x, p.y - 34, '-' + n, C.r); beep(110, .12, 'sawtooth', .05);
  if (from) {
    const dx = p.x - from.x, dy = p.y - from.y, d = Math.hypot(dx, dy) || 1;
    for (let k = 0; k < 8; k++) { tryMove(p, dx / d * 2, 0, hitP); tryMove(p, 0, dy / d * 2, hitP); }
  }
  if (G.hp <= 0 && !fragRevert()) { crash(); return; }
  if (G.flags.john && G.hp < maxHP() * .3 && G.t > G.lowClueAt) { G.lowClueAt = G.t + 90; setTimeout(() => { if (G.mode === 'play') johnClue(CLUES.low); }, 250); }
  updateBars();
}
function crash() {
  placeStop();
  EXT.emit('crash');
  if (JF) johnLeave(true);
  G.hp = 0; G.mode = 'crash'; G.crashT = 2.2; G.shots = []; G.anims = []; G.bombs = []; G.eshots = []; clearHz(); G.p.roll = null;
  banner('SYSTEM CRASH', 'Integrity habis. Memulihkan dari checkpoint terakhir...', '#b13e53');
  beep(220, .3, 'sawtooth', .05); setTimeout(() => beep(110, .5, 'sawtooth', .05), 250);
  updateBars();
}
function respawnPlayer() {
  if (G.dun) leaveDungeon(true); // crash di dungeon: bangun di checkpoint permukaan
  const cp = G.flags.cp || [VIL.x, VIL.y + 3];
  G.p.x = cp[0] * TS + 8; G.p.y = cp[1] * TS + 10; G.p.dir = 'down'; G.p.inv = 2;
  G.hp = maxHP(); G.cpu = maxCPU(); G.mode = 'play';
  G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2;
  toast('Sistem dipulihkan', 'Kamu bangun di checkpoint terakhir.');
  updateBars();
}

// ---------------- ANIMASI TOOLS (buka box) ----------------
const sleep = ms => new Promise(r => setTimeout(r, ms * sleep.k)); sleep.k = 1; // k < 1 = animasi versi ringkas setelah puzzle
const term = $('term'), lockCv = $('lockCv'), lctx = lockCv.getContext('2d');
let LOCK = { open: false, shake: 0, col: C.y, glow: 0 };
function drawLock() {
  const g = lctx, R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  g.clearRect(0, 0, 24, 24);
  const ox = Math.round(LOCK.shake), sh = C.lgr;
  if (LOCK.glow > 0) { g.globalAlpha = LOCK.glow; R(0, 0, 24, 24, '#16301f'); g.globalAlpha = 1; }
  if (LOCK.open) { R(6 + ox, 0, 2, 11, sh); R(8 + ox, 0, 8, 2, sh); R(16 + ox, 0, 2, 5, sh); }
  else { R(6 + ox, 3, 2, 8, sh); R(16 + ox, 3, 2, 8, sh); R(8 + ox, 1, 8, 2, sh); R(7 + ox, 2, 1, 1, sh); R(16 + ox, 2, 1, 1, sh); }
  R(4 + ox, 10, 16, 12, LOCK.col); R(5 + ox, 11, 14, 2, C.w); R(4 + ox, 20, 16, 2, C.k + '66');
  R(11 + ox, 14, 2, 2, C.k); R(11 + ox, 16, 2, 3, C.k);
  if (LOCK.open) R(10 + ox, 14, 4, 1, C.lg);
}
function tline(text, cls) {
  const d = document.createElement('div'); d.className = cls || ''; d.textContent = text; term.appendChild(d);
  while (term.children.length > 10) term.removeChild(term.firstChild);
  return d;
}
function shakeLock() { LOCK.shake = (Math.random() < .5 ? -1 : 1) * 2; drawLock(); setTimeout(() => { LOCK.shake = 0; drawLock(); }, 50); }
function unlockLock() { LOCK.open = true; LOCK.glow = .9; drawLock(); chime(); }
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const PWLIST = ['123456', 'password', 'qwerty', 'admin', 'letmein', 'iloveyou', 'dragon', 'monkey', '111111', 'abc123', 'sunshine', 'master', 'welcome', 'shadow', 'root', 'toor', 'passw0rd', 'hunter2', 'trustno1', 'football', 'princess', 'batman', 'superman', 'qwerty123', '1q2w3e4r', 'zaq12wsx', 'login', 'changeme', 'guest', 'default'];

const HACK = {
  async hydra(b) {
    tline(`hydra -l admin -P rockyou.txt box://${b.code}`, 'cmd'); await sleep(450);
    tline('[DATA] max 16 tasks, 14344399 login tries (l:1/p:14344399)', 'dim'); await sleep(400);
    const pw = b.hk ? b.hk.pw : b.tut ? 's3ns3i!' : ['cyb3r2026', 'n3tw0rk', 'r00tme', 'p4ck3t', 'l0calh0st'][b.id % 5];
    const tries = shuffle(PWLIST).slice(0, 24);
    for (let k = 0; k < tries.length; k++) {
      tline(`[ATTEMPT] login "admin" - pass "${tries[k]}" - ${k + 1} of 14344399`, 'bad');
      shakeLock(); beep(200 + k * 25, .03, 'square', .02);
      await sleep(Math.max(35, 240 - k * 14));
    }
    tline(`[80][box] host: ${b.code}   login: admin   password: ${pw}`, 'good'); unlockLock();
    tline('1 of 1 target successfully completed, 1 valid password found', 'dim');
  },
  async hashcat(b) { return HACK.john(b, true); },
  async john(b, hc) {
    const h = b.hk || { pw: 'h4ckm3!', mode: 3200, name: 'bcrypt', fmt: 'bcrypt', cmd: hc ? 'hashcat -m 3200 box.hash rockyou.txt' : 'john --wordlist=rockyou.txt box.hash' };
    if (hc) { tline(h.cmd, 'cmd'); await sleep(400); tline(`Hash.Mode........: ${h.mode} (${h.name})`, 'dim'); await sleep(350); }
    else { tline(h.cmd, 'cmd'); await sleep(400); tline(`Loaded 1 password hash (${h.fmt})`, 'dim'); await sleep(350); }
    const target = h.pw, cs = 'abcdefghijklmnopqrstuvwxyz0123456789!@#$';
    const live = tline('', 'live'); let locked = 0;
    for (let s = 0; locked < target.length; s++) {
      let rest = ''; for (let i = locked; i < target.length; i++) rest += cs[Math.random() * cs.length | 0];
      live.innerHTML = `<span class="ok">${target.slice(0, locked)}</span>${rest}`;
      if (s % 8 === 7) { locked++; shakeLock(); beep(300 + locked * 80, .05); }
      await sleep(45);
    }
    live.innerHTML = `<span class="ok">${target}</span>`;
    tline(`${target}          (box_${b.code})`, 'good'); unlockLock();
    tline(hc ? 'Status...........: Cracked' : '1g 0:00:00:07 DONE  Session completed', 'dim');
  },
  async nmap(b) {
    tline(`nmap -sV -p- box_${b.code}`, 'cmd'); await sleep(400);
    tline('Starting Nmap 7.95 ( https://nmap.org )', 'dim'); await sleep(300);
    const ports = b.hk ? b.hk.ports : shuffle([[21, 'ftp'], [22, 'ssh'], [23, 'telnet'], [25, 'smtp'], [80, 'http'], [110, 'pop3'], [443, 'https'], [3306, 'mysql'], [8080, 'http-proxy']]);
    for (const [p, s, st] of ports) { tline(`${String(p).padEnd(5)}/tcp  ${st || (Math.random() < .5 ? 'closed  ' : 'filtered')}  ${s}`, 'bad'); shakeLock(); beep(900, .02); await sleep(170); }
    tline(b.hk ? b.hk.open : '1337 /tcp  open      boxd 2.0', 'good'); unlockLock();
    tline('Nmap done: 1 IP address (1 host up) scanned', 'dim');
  },
  async sqlmap(b) {
    tline(`sqlmap -u "box://${b.code}/db?id=1" --dump`, 'cmd'); await sleep(400);
    const tests = ["AND boolean-based blind - WHERE or HAVING clause", "MySQL >= 5.0 error-based", "time-based blind (SLEEP)", "UNION query (NULL) - 1 to 10 columns"];
    for (const t of tests.slice(0, 3)) { tline(`[INFO] testing '${t}'`, 'dim'); await sleep(300); tline(`[WARNING] parameter 'id' not injectable with this technique`, 'bad'); shakeLock(); await sleep(250); }
    tline(`[INFO] testing '${tests[3]}'`, 'dim'); await sleep(350);
    tline(b.hk ? `[INFO] parameter '${b.hk.par}' is vulnerable!  payload: ${b.hk.payload}` : "[INFO] parameter 'id' is vulnerable!  payload: id=1' OR 1=1 -- -", 'good'); unlockLock();
    for (const l of ['+----+-----------+', '| id | loot      |', '+----+-----------+', '|  1 | box_' + b.code.padEnd(5) + ' |', '+----+-----------+']) { tline(l, 'dim'); await sleep(90); }
  },
};
// Tool yang salah: perintah tetap jalan, tapi gagal. Baris terakhir menjelaskan kenapa.
const FAIL = {
  ping: b => [[`ping -c 3 box_${b.code}`, 'cmd'], ['64 bytes from box_' + b.code + ': icmp_seq=1 ttl=64 time=0.4 ms', 'dim'], ['3 packets transmitted, 3 received, 0% packet loss', 'dim'],
    ['ping cuma mengecek apakah target hidup. Gembok tidak tersentuh.', 'why']],
  nmap: b => [[`nmap -sV -p- box_${b.code}`, 'cmd'], ['Starting Nmap 7.95 ( https://nmap.org )', 'dim'], ['80   /tcp  open  boxd-auth', 'dim'], ['Nmap done: 1 IP address (1 host up) scanned', 'dim'],
    ['nmap hanya memetakan port. Port box ini sudah terbuka, masalahnya ada di gemboknya.', 'why']],
  netcat: b => [[`nc -v box_${b.code} 1337`, 'cmd'], ['Connection to box_' + b.code + ' 1337 port [tcp/*] succeeded!', 'dim'], ['LOCKED> _', 'dim'], ['(connection closed by remote host)', 'bad'],
    ['netcat cuma membuka koneksi mentah. Dia tidak bisa menebak atau memecahkan apa pun.', 'why']],
  hydra: b => [[`hydra -l admin -P rockyou.txt box://${b.code}`, 'cmd'],
    b.lock === 'port' ? ['[ERROR] could not connect to box://' + b.code + ': all ports closed', 'bad'] : b.lock === 'hash' ? ['[ERROR] target tidak punya form login, hanya file box.hash', 'bad'] : ['[ERROR] tidak ada form login, input langsung ke database', 'bad'],
    ['0 of 1 target completed, 0 valid password found', 'bad'], ['hydra menebak password lewat form login. Box ini tidak punya form login yang bisa ditebak.', 'why']],
  john: b => [['john --wordlist=rockyou.txt box.dump', 'cmd'], ['No password hashes loaded (see FAQ)', 'bad'], ['john memecahkan HASH secara offline. Box ini tidak menyimpan hash.', 'why']],
  hashcat: b => [['hashcat -m 3200 box.dump rockyou.txt', 'cmd'], ['No hashes loaded.', 'bad'], ['hashcat juga pemecah HASH. Di box ini tidak ada hash yang bisa dipecahkan.', 'why']],
  wireshark: b => [['wireshark -i eth0 -k', 'cmd'], ['Capturing on eth0 ...', 'dim'], ['0 packets captured', 'bad'], ['wireshark menyadap lalu lintas jaringan. Box yang diam tidak mengirim paket apa pun.', 'why']],
  sqlmap: b => [[`sqlmap -u "box://${b.code}/?id=1" --dump`, 'cmd'], ['[INFO] testing connection to the target URL', 'dim'], ["[CRITICAL] all tested parameters do not appear to be injectable", 'bad'],
    ['sqlmap menyerang DATABASE lewat input yang tidak difilter. Box ini tidak punya database.', 'why']],
  'aircrack-ng': b => [['aircrack-ng -w rockyou.txt box.cap', 'cmd'], ['No networks found, exiting.', 'bad'], ['aircrack-ng memecahkan password WiFi. Box ini bukan jaringan nirkabel.', 'why']],
  metasploit: b => [['msf6 > use exploit/multi/box_unlock', 'cmd'], ['[*] Started reverse TCP handler', 'dim'], ['[*] Exploit completed, but no session was created.', 'bad'],
    ['metasploit butuh celah keamanan yang cocok. Gembok sederhana ini lebih cepat dibuka tool khusus.', 'why']],
};
async function failHack(tool, b) {
  const lines = FAIL[tool](b);
  for (const [t, c] of lines) {
    if (c === 'why') { await sleep(250); tline('[?] ' + t, 'why'); break; }
    tline(t, c); if (c === 'bad') { shakeLock(); beep(140, .12, 'sawtooth', .03); }
    await sleep(c === 'cmd' ? 450 : 380);
  }
}
// Tool yang benar: pemain memecahkan puzzle dulu (hkPuzzle di hacking.js), lalu animasinya diputar ringkas.
async function runHack(tool, b, ok, done) {
  const run = runHack.n = (runHack.n || 0) + 1, live = () => run === runHack.n && G.mode === 'hack';
  G.mode = 'hack'; G.hackDone = false; G.hackCb = null; b.hk = null; // hackCb baru diisi setelah selesai, jadi hadiah tidak bisa terpanggil lebih awal
  term.innerHTML = ''; LOCK = { open: false, shake: 0, col: LOCK_COL[b.lock], glow: 0 }; drawLock();
  $('htitle').textContent = `${tool.toUpperCase()} · Locked Box [${LOCK_NAME[b.lock]}]`;
  $('hack').hidden = false;
  const r = ok ? await hkPuzzle(tool, b) : null;
  if ((ok && !r) || !live()) return; // keluar dengan Esc
  const win = ok && r.win;
  $('hfoot').textContent = 'menjalankan ' + tool + '...';
  if (win) { sleep.k = .35; try { await HACK[tool](b); } finally { sleep.k = 1; } }
  else if (r) await hkLose(r);
  else { await sleep(250); await failHack(tool, b); }
  if (r) hkTell((win ? 'Kenapa berhasil: ' : 'Kenapa gagal: ') + r.why, 'why');
  await sleep(300);
  if (!live()) return;
  $('hfoot').textContent = r ? hkFoot(b, r) : 'GAGAL! Box masih terkunci.  [E] tutup';
  G.hackCb = () => done(win, r); G.hackDone = true;
}
function closeHack() { $('hack').hidden = true; G.mode = 'play'; G.hackDone = false; const cb = G.hackCb; G.hackCb = null; if (cb) cb(); }

// ---------------- DUNGEON BAWAH TANAH ----------------
// Masuk lewat lubang tangga di overworld (2 per region tempur). Peta dungeon dibuat ulang dari seed tetap setiap kali masuk,
// lalu loot yang sudah diambil ditandai dari G.dst. Semua timer memakai waktu main (G.playT), ikut tersimpan.
const RESTOCK = 900; // 15 menit: Kotak Epic terisi lagi, mini boss kembali, peti & item dungeon muncul lagi
// isi wajib Kotak Epic (yang belum dimiliki): pedang Epic region dungeon itu + Busur Gigabit
const epicBox = theme => [regionSword(DTHEME[theme].region), 'Busur Gigabit'];
const dState = id => G.dst[id] || (G.dst[id] = { t: {}, boss: null });
const lootTaken = (id, key) => { const t = dState(id).t[key]; return t != null && G.playT - t < RESTOCK; };
const takeLoot = key => { if (G.dun) dState(G.dun.id).t[key] = G.playT; };
const bossDown = id => { const b = dState(id).boss; return b != null && G.playT - b < RESTOCK; };
const mmss = v => { v = Math.max(0, Math.ceil(v)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
const epicLeft = id => RESTOCK - (G.playT - dState(id).t.epic);
const bossLeft = id => RESTOCK - (G.playT - dState(id).boss);
function dungeonPrompt(D) {
  const th = DTHEME[D.theme], bn = MON[th.boss].name;
  const boss = bossDown(D.id) ? `dikalahkan (kembali ${mmss(bossLeft(D.id))})` : 'berjaga';
  const epic = lootTaken(D.id, 'epic') ? `kosong (terisi ${mmss(epicLeft(D.id))})` : 'tersedia';
  const warn = G.lv < D.lv[0] - 2 ? `\nLevelmu (${G.lv}) jauh di bawah. Malware di bawah sana kuat.` : '';
  dialog([{ who: 'Dungeon · ' + D.name, text: `Tangga batu menurun ke kegelapan. Lv ${D.lv[0]}–${D.lv[1]}.\n${bn}: ${boss} · Kotak Epic: ${epic}${warn}`,
    choices: ['Turun', 'Batal'], choose: i => { if (i === 0) setTimeout(() => enterDungeon(D), 60); } }]);
}
function switchWorld(nw) {
  if (JF) johnLeave(true);
  KD = null;
  G.shots = []; G.bombs = []; G.anims = []; G.eshots = []; G.fx = []; G.parts = []; G.lock = null; G.scanned = []; G.bossM = null;
  clearHz(); G.cine = null; G.zt = 1; G.zf = null;
  DEBRIS.length = 0; CUTS.length = 0; G.iris = performance.now();
  W = nw; MW = nw.w; MH = nw.h; buildInter();
}
function enterDungeon(D) {
  MW = DW; MH = DH;
  const N = genDungeon(D); jauhDungeon(N, D); applyHarv(N); bakeWorld(N);
  for (const m of N.mons) initMon(m);
  for (const c of N.chests) if (lootTaken(D.id, c.key)) c.opened = true;
  for (const b of N.boxes) if (lootTaken(D.id, b.dkey)) b.opened = true;
  for (const q of N.pickups) if (lootTaken(D.id, q.key)) q.taken = true;
  if (bossDown(D.id)) { N.boss.dead = true; N.boss.respawn = Infinity; N.epic.locked = false; }
  G.dun = D; switchWorld(N);
  G.p.x = N.start[0] * TS + 8; G.p.y = N.start[1] * TS + 10; G.p.dir = 'down'; G.p.inv = 1;
  G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2; G.dark = N.theme.dark;
  banner(D.name.toUpperCase(), `Dungeon · Lv ${D.lv[0]}–${D.lv[1]} · ${N.theme.sub}`, N.theme.col);
  $('regName').textContent = D.name; $('regName').style.color = N.theme.col; $('regLv').textContent = `Dungeon · Lv ${D.lv[0]}–${D.lv[1]}`;
  beep(220, .2, 'triangle', .05); setTimeout(() => beep(150, .35, 'triangle', .05), 180);
  if (bossDown(D.id)) setTimeout(() => toast(`${MON[N.theme.boss].name} sudah dikalahkan`, `Dia kembali menjaga Kotak Epic dalam ${mmss(bossLeft(D.id))}.`, 3200), 1500);
  if (!G.flags.dunTip) {
    G.flags.dunTip = true;
    setTimeout(() => { if (G.mode === 'play') dialog([
      { who: 'SYSTEM', text: '> mount /dev/underground... OK\nKamu masuk ke DUNGEON bawah tanah. Malware di sini jauh lebih banyak.' },
      { who: 'SYSTEM', text: 'Peti emas bisa dibuka langsung dengan [E]. Item berkilau di lantai tinggal dilewati.\nDi ruang paling ujung, mini boss menjaga KOTAK EPIC. Tangga naik membawamu kembali ke permukaan.' },
    ]); }, 1800);
  }
}
function leaveDungeon(silent) {
  const D = G.dun; if (!D) return;
  G.dun = null; switchWorld(OW);
  G.p.x = D.x * TS + 8; G.p.y = (D.y + 1) * TS + 10; G.p.dir = 'down'; G.p.inv = 1;
  G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2;
  G.region = -1; G.regPend = -1; // banner region muncul lagi
  if (!silent) { toast('Kembali ke permukaan', D.name, 1600); beep(330, .1, 'triangle', .04); setTimeout(() => beep(495, .15, 'triangle', .04), 100); }
}
function updDungeon(dt) {
  if (W.arena || W.home) return;
  const p = G.p;
  for (const q of W.pickups) if (!q.taken && Math.abs(q.x - p.x) < 10 && Math.abs(q.y - p.y) < 10) grabPickup(q);
  // timer 15 menit habis saat masih di dalam: Kotak Epic terisi & mini boss kembali (kalau pemain tidak sedang di ruang boss)
  const id = G.dun.id, E = W.epic, B = W.boss;
  if (E.opened && !lootTaken(id, 'epic')) { E.opened = false; E.locked = !B.dead; toast('Kotak Epic terisi lagi!', E.locked ? '' : 'Rantainya masih terlepas. Ambil sebelum penjaganya kembali.', 2600); }
  if (B.dead && !bossDown(id) && !inRoom(B, p.x, p.y)) {
    B.dead = false; initMon(B); B.x = B.hx; B.y = B.hy; B.fight = false; B.met = false; B.raged = false; B.act = null; B.next = 1.5;
    if (!E.opened) E.locked = true;
    toast(`${MON[B.type].name} kembali!`, 'Dia kembali menjaga Kotak Epic.', 2600);
  }
}
function grabPickup(q) {
  q.taken = true; takeLoot(q.key);
  if (q.kind === 'alk') addCoin('alk', q.n, q.x, q.y - 14);
  else { addItem(q.kind, q.n); floatText(q.x, q.y - 14, '+' + q.kind, C.lg); }
  burst(q.x, q.y - 4, [C.y, C.w], 8, 30); beep(1250, .04, 'square', .025);
}
const countList = a => Object.entries(a.reduce((o, n) => (o[n] = (o[n] || 0) + 1, o), {})).map(([n, k]) => k > 1 ? `${n} x${k}` : n).join(', ');
function openChest(c) {
  if (c.epic) return openEpic(c);
  if (c.opened) return;
  c.opened = true; takeLoot(c.key); EXT.emit('chest', c);
  const D = G.dun, lv = D.lv[0] + ((Math.random() * (D.lv[1] - D.lv[0] + 1)) | 0), x = c.x * TS + 8, y = c.y * TS;
  const items = []; for (let k = Math.random() < .45 ? 2 : 1; k > 0; k--) items.push(DLOOT[(Math.random() * DLOOT.length) | 0]);
  for (const n of items) addItem(n);
  if (Math.random() < SWORD_DROP.chestChance) { const cs = pickNew(SWORD_DROP.common); if (cs) swordFound(cs, 'peti dungeon'); }
  const alk = Math.round((15 + lv * 4) * (.8 + Math.random() * .5)), btc = Math.random() < (lv >= 12 ? .12 : .05) ? 1 : 0;
  addCoin('alk', alk, x, y - 6); if (btc) addCoin('btc', 1, x, y - 14);
  burst(x, y + 4, [C.y, C.w, C.o], 16, 50); chime();
  toast('Peti dibuka!', `${countList(items)} · +${alk} ALK` + (btc ? ' · +1 BTC' : ''), 2600);
  gainExp(4 + lv);
}
function openEpic(c) {
  const D = G.dun, bn = MON[W.theme.boss].name;
  if (c.opened) return say('Kotak Epic', `Kotak Epic sudah kosong.\nIsinya terisi lagi dalam ${mmss(epicLeft(D.id))}, dan ${bn} akan kembali menjaganya.`);
  if (c.locked) return say('Kotak Epic', `Kotak Epic dirantai oleh ${bn}.\nKalahkan mini boss itu untuk melepas rantainya.`);
  c.opened = true; takeLoot('epic'); EXT.emit('chest', c);
  const x = c.x * TS + 8, y = c.y * TS, got = [];
  const ep = epicBox(D.theme).filter(n => !owned(n));
  if (ep.length) got.push(ep[(Math.random() * ep.length) | 0]);
  const hon = pickNew(ARMOR_LIST.filter(a => a[2] === 'hon').map(a => a[0])); if (hon && Math.random() < .5) got.push(hon); // armor Epic Honeypot
  const M = MYTHIC_BOX, my = M.items.filter(n => !owned(n));
  const myth = D.theme === 3 && my.length && Math.random() < .15 ? my[(Math.random() * my.length) | 0] : null; // dungeon Citadel: peluang kecil Mythic
  if (myth) got.push(myth);
  const extra = ['fragmen 0-day', 'Patch Kit', 'Patch Kit', DLOOT[(Math.random() * DLOOT.length) | 0], DLOOT[(Math.random() * DLOOT.length) | 0]];
  for (const n of [...got, ...extra]) addItem(n);
  const btc = 2 + (D.theme >= 2 ? 1 : 0) + (ep.length ? 0 : 3), alk = 300 + D.lv[1] * 25;
  addCoin('alk', alk, x, y - 6); addCoin('btc', btc, x, y - 14);
  gainExp(60 + D.lv[1] * 8);
  G.shake = .3; burst(x, y + 2, [C.lvio, C.vio, C.y, C.w], 40, 110); chime(); setTimeout(chime, 350);
  const main = myth ? `${myth} (MYTHIC!)` : got[0] ? `${got[0]} didapat!` : `+${btc} BTC · semua item Epic sudah kamu punya`;
  setTimeout(() => banner('KOTAK EPIC!', main, myth ? TIERS.mythic.col : TIERS.epic.col), 250);
  toast(`+${alk} ALK · +${btc} BTC`, `Isi: ${countList([...got, ...extra])}. Terisi lagi dalam 15 menit.`, 5000);
}

// ---- mini boss: menjaga ruang boss, menyerang dengan pola khusus (garis/lingkaran merah = peringatan) ----
const inRoom = (m, x, y) => { const r = m.room; return x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1; };
const BOSS_SHOT = { wormking: [C.o, 'red'], crystalroot: [C.lvio, 'vio'], phishqueen: [C.y, 'yel'], ransomlord: [C.r, 'red'], warden: [C.o, 'red'], author: [C.lvio, 'vio'] };
const bdmg = (m, k = 1) => Math.round((4 + m.lv * 2) * MON[m.type].dm * .5 * k);
function eshot(m, a, sp, k = 1) { const [col, light] = BOSS_SHOT[m.type]; G.eshots.push({ x: m.x, y: m.y - 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 3.5, dmg: bdmg(m, k), col, light }); }
function spawnMinion(B) {
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * Math.PI * 2, x = B.x + Math.cos(a) * 28, y = B.y + Math.sin(a) * 22;
    if (hitM(x, y) || !inRoom(B, x, y)) continue;
    const m = { type: MON[B.type].minion, x, y, hx: B.hx, hy: B.hy, lv: Math.max(1, B.lv - 3), t: 0, wx: 0, wy: 0, stun: .5, anim: 0, face: 1, minion: true };
    initMon(m); W.mons.push(m); burst(x, y - 8, [C.pu, C.lvio, C.w], 12, 40); return;
  }
}
const BOSS_ACT = {
  dash: { dur: 1.05, run(m, A, dt) { // garis merah, lalu menerjang lurus
    if (!A.dir) { const dx = G.p.x - m.x, dy = G.p.y - m.y, l = Math.hypot(dx, dy) || 1; A.dir = [dx / l, dy / l]; beep(260, .35, 'sawtooth', .03); }
    if (A.t < .55) return;
    const sp = 240 * dt; let moved = false;
    for (let k = 0; k < 3; k++) { moved = tryMove(m, A.dir[0] * sp / 3, 0, hitM) | moved; moved = tryMove(m, 0, A.dir[1] * sp / 3, hitM) | moved; }
    if (!moved) A.t = A.dur;
    if (Math.random() < .6) G.parts.push({ x: m.x + (Math.random() - .5) * 16, y: m.y - 2, vx: 0, vy: -8, life: .4, max: .4, col: C.lgr });
  } },
  summon: { dur: .9, run(m, A, dt, rage) {
    if (!once(A, .5, 's')) return;
    const alive = W.mons.filter(x => x.minion && !x.kecil && !x.dead).length;
    for (let k = Math.min(rage ? 3 : 2, 5 - alive); k > 0; k--) spawnMinion(m);
    floatText(m.x, m.y - 40, 'SUMMON!', C.lvio); beep(180, .3, 'triangle', .05);
  } },
  ring: { dur: 1, run(m, A, dt, rage) {
    if (!once(A, .6, 'r')) return;
    const n = rage ? 16 : 12, o = Math.random(); for (let i = 0; i < n; i++) eshot(m, o + i / n * Math.PI * 2, 85);
    beep(520, .12, 'square', .04); G.shake = Math.max(G.shake, .12);
  } },
  spread: { dur: 1, run(m, A, dt, rage) {
    for (const [tt, key] of rage ? [[.45, 'a'], [.75, 'b']] : [[.5, 'a']]) if (once(A, tt, key)) {
      const a0 = Math.atan2(G.p.y - 7 - (m.y - 14), G.p.x - m.x);
      for (let i = -2; i <= 2; i++) eshot(m, a0 + i * .24, 130);
      beep(700, .06, 'square', .03);
    }
  } },
  blink: { dur: 1.15, run(m, A, dt, rage) { // menghilang lalu muncul di dekat pemain
    if (once(A, .35, 't')) {
      burst(m.x, m.y - 14, [C.pu, C.lvio], 16, 60);
      for (let k = 0; k < 16; k++) {
        const a = Math.random() * Math.PI * 2, r = 46 + Math.random() * 18, x = G.p.x + Math.cos(a) * r, y = G.p.y + Math.sin(a) * r;
        if (!hitM(x, y) && inRoom(m, x, y)) { m.x = x; m.y = y; break; }
      }
      burst(m.x, m.y - 14, [C.pu, C.lvio, C.w], 16, 60); beep(900, .1, 'triangle', .04);
    }
    if (once(A, .75, 'r')) { const n = rage ? 12 : 8; for (let i = 0; i < n; i++) eshot(m, i / n * Math.PI * 2, 95); }
  } },
  slam: { dur: 1.25, run(m, A, dt, rage) { // lingkaran merah mengembang, lalu tinju menghantam tanah
    if (!once(A, .85, 'h')) return;
    G.fx.push({ k: 'wave', x: m.x, y: m.y - 4, max: 64, col: C.o, t: 0, dur: .4 });
    burst(m.x, m.y - 4, [C.o, C.y, C.lgr], 30, 110); G.shake = .4; beep(90, .35, 'sawtooth', .06);
    if (Math.hypot(G.p.x - m.x, G.p.y - m.y) < 64) damagePlayer(bdmg(m, 2.2), m);
    if (JF && !JF.out && Math.hypot(JF.x - m.x, JF.y - m.y) < 64) damageJohn(bdmg(m, 1.6), m);
    if (rage) for (let i = 0; i < 8; i++) eshot(m, i / 8 * Math.PI * 2 + .2, 90);
  } },
};
// Pemain yang baru keluar arena masih dikejar dan diserang sebentar, jadi keluar masuk di tepinya tidak menghapus serangan boss
const LUAR_MAKS = 3, LUAR_DEKAT = 60; // detik, dan jarak dari tepi arena (pixel)
const dekatRoom = (m, x, y) => { const r = m.room; return x > r.x0 - LUAR_DEKAT && x < r.x1 + LUAR_DEKAT && y > r.y0 - LUAR_DEKAT && y < r.y1 + LUAR_DEKAT; };
function updBoss(m, dt) {
  const p = G.p, def = MON[m.type], dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1;
  if (m.stun > .4) m.stun = .4; // mini boss tahan stun
  if (inRoom(m, p.x, p.y)) m.away = 0;
  else {
    if (m.fight && !m.away && m.type !== 'warden') floatText(p.x, p.y - 46, 'KEMBALI KE ARENA!', C.o); // Warden punya pesannya sendiri (musuh.js)
    m.away = (m.away || 0) + dt;
  }
  if (m.away && !(m.fight && m.away < LUAR_MAKS && dekatRoom(m, p.x, p.y))) { // pemain benar-benar pergi: boss pulang dan pulih pelan-pelan
    if (m.fight) { m.fight = false; m.act = null; if (G.bossM === m) G.bossM = null; }
    if (m.away > 4) m.hp = Math.min(m.maxhp, m.hp + m.maxhp * .15 * dt);
    const hx = m.hx - m.x, hy = m.hy - m.y, hd = Math.hypot(hx, hy);
    if (hd > 4) { tryMove(m, hx / hd * def.spd * dt, 0, hitM); tryMove(m, 0, hy / hd * def.spd * dt, hitM); m.face = hx < 0 ? -1 : 1; }
    return;
  }
  if (!m.fight) {
    m.fight = true; m.next = 1.2; G.bossM = m;
    if (!m.met) { m.met = true; bossCine(m, def.final ? () => finalIntro(m) : def.wil ? () => wilIntro(m) : null); }
  }
  G.dangerT = 0;
  const ph = def.final && m.hp < m.maxhp * .25 ? 3 : m.hp < m.maxhp * .5 ? 2 : 1;
  if (ph > bphase(m)) phaseShift(m, ph);
  const rage = ph >= 2;
  const stunned = m.stun > 0; if (stunned) m.stun -= dt; // stun hanya menahan langkah, pola serangan tetap jalan
  if (m.act) { const A = m.act; A.t += dt; BOSS_ACT[A.k].run(m, A, dt, rage); if (A.t >= A.dur) m.act = null; }
  else {
    if (d > 18 && !stunned) { const sp = def.spd * (rage ? 1.3 : 1) * slowK(m) * dt; tryMove(m, dx / d * sp, 0, hitM); tryMove(m, 0, dy / d * sp, hitM); }
    m.face = dx < 0 ? -1 : 1;
    if ((m.next -= dt) <= 0) {
      const k = def.final ? bobPilih(m) : def.atks[(Math.random() * def.atks.length) | 0]; // jurus khas last boss: bob.js
      m.act = { k, t: 0, dur: BOSS_ACT[k].dur, fired: {} };
      m.next = ((m.phase === 3 ? 1.15 : rage ? 1.5 : 2.4) + Math.random() * .8) * modeJeda();
    }
  }
  const cr = def.sz > 32 ? 26 : 20; // jarak sentuh (last boss lebih besar)
  if (d < cr && m.cd <= 0) { m.cd = 1; damagePlayer(Math.round((4 + m.lv * 2) * def.dm), m); }
  else if (JF && !JF.out && Math.hypot(JF.x - m.x, JF.y - m.y) < cr && m.cd <= 0) { m.cd = 1; damageJohn(Math.round((4 + m.lv * 2) * def.dm), m); }
}
function bossKilled(m) {
  killCam(m);
  EXT.emit('boss', m);
  if (MON[m.type].wil) return wilKalah(m);
  if (W.arena) return W.rekaman ? bobRekaman(m) : bobDefeated(m);
  dState(G.dun.id).boss = G.playT; W.epic.locked = false; G.bossM = null; G.eshots = [];
  for (const x of W.mons) if (x.minion && !x.dead) { x.dead = true; burst(x.x, x.y - 8, [C.w, C.pu], 10, 50); }
  G.shake = .5; burst(m.x, m.y - 16, [C.y, C.lvio, C.w, C.r], 44, 130);
  const e = W.epic; burst(e.x * TS + 8, e.y * TS + 6, [C.lgr, C.w], 20, 60);
  setTimeout(() => { banner('MINI BOSS DIKALAHKAN!', `${MON[m.type].name} tumbang · rantai Kotak Epic terlepas`, TIERS.epic.col); chime(); }, 300);
}
// peringatan serangan mini boss (digambar di lantai, di bawah karakter)
function drawBossWarn(b, cx, cy) {
  for (const m of W.mons) {
    const A = m.act; if (!A || m.dead) continue;
    const x = Math.round(m.x - cx), y = Math.round(m.y - cy);
    b.save();
    if (A.k === 'dash' && A.t < .55 && A.dir) {
      b.globalAlpha = .35 + .3 * Math.abs(Math.sin(G.t * 20)); b.strokeStyle = C.r; b.lineWidth = 10; b.lineCap = 'round';
      b.beginPath(); b.moveTo(x, y - 4); b.lineTo(x + A.dir[0] * 120, y - 4 + A.dir[1] * 120); b.stroke();
    } else if (A.k === 'slam' && A.t < .85) {
      const k = A.t / .85; b.globalAlpha = .18; b.fillStyle = C.r; b.beginPath(); b.ellipse(x, y - 2, 64, 40, 0, 0, Math.PI * 2); b.fill();
      b.globalAlpha = .7; b.strokeStyle = C.o; b.lineWidth = 2; b.beginPath(); b.ellipse(x, y - 2, 64 * k, 40 * k, 0, 0, Math.PI * 2); b.stroke();
      b.strokeStyle = C.r; b.beginPath(); b.ellipse(x, y - 2, 64, 40, 0, 0, Math.PI * 2); b.stroke();
    } else if ((A.k === 'ring' || A.k === 'spread' || A.k === 'summon') && A.t < .6) {
      b.globalAlpha = .6; ring(b, x, y - 14, 22 - A.t * 30, BOSS_SHOT[m.type][0], 2);
    }
    b.restore();
  }
}

// ---------------- HAZARD BOSS & EFEK DRAMATIS ----------------
// Hazard tema tiap boss. Semuanya punya fase peringatan (warn) dulu baru aktif, jadi selalu bisa dihindari (atau di-dodge dengan Q).
// zap: kabel bertegangan (Worm King) · ice: duri es (Crystal Rootkit) · fog: kabut racun (Phish Queen) · lava: erupsi lava (Ransom Overlord)
const BOSS_TITLE = { wormking: 'Raja Cacing Jaringan', crystalroot: 'Penyusup Gua Hash', phishqueen: 'Ratu Umpan Rawa', ransomlord: 'Penguasa Enkripsi', warden: 'Penjaga Aturan Kernel', author: 'Penulis Ulang Dunia' };
const STATUS = {
  shock: { name: 'SETRUM', col: C.c, ic: '⚡', info: 'tidak bisa menyerang' },
  frost: { name: 'BEKU', col: C.lb, ic: '❄', info: 'gerak lambat' },
  poison: { name: 'RACUN', col: C.lg, ic: '☠', info: 'Integrity terkikis' },
  burn: { name: 'TERBAKAR', col: C.o, ic: '🔥', info: 'Integrity terbakar' },
};
G.hz = []; G.ps = { shock: 0, frost: 0, poison: 0, burn: 0, tick: 0, pDps: 0, bDps: 0 };
G.hitStop = 0; G.slow = 0; G.cine = null; G.zk = 1; G.zt = 1; G.zf = null; G.bars = 0;
const bphase = m => m.phase || 1;
const roomPt = (m, pad = 22) => { const r = m.room; for (let k = 0; k < 12; k++) { const x = r.x0 + pad + Math.random() * (r.x1 - r.x0 - pad * 2), y = r.y0 + pad + Math.random() * (r.y1 - r.y0 - pad * 2); if (!hitM(x, y)) return [x, y]; } return [G.p.x, G.p.y]; };
function addHz(h) { h.t = 0; h.hit = false; h.seed = Math.random() * 1000; G.hz.push(h); }
function clearHz() { G.hz = []; for (const k in STATUS) G.ps[k] = 0; }
// garis yang melewati titik (x, y) dengan sudut a, dipotong sampai tepi ruangan boss
function roomLine(m, x, y, a) {
  const r = m.room, dx = Math.cos(a), dy = Math.sin(a);
  const reach = s => Math.min(dx * s > 0 ? (r.x1 - 8 - x) / (dx * s) : dx * s < 0 ? (r.x0 + 8 - x) / (dx * s) : 1e9, dy * s > 0 ? (r.y1 - 8 - y) / (dy * s) : dy * s < 0 ? (r.y0 + 8 - y) / (dy * s) : 1e9);
  const tp = reach(1), tn = reach(-1);
  return [x - dx * tn, y - dy * tn, x + dx * tp, y + dy * tp];
}
const HZ_SPAWN = {
  cables(m) { // 2–4 kabel melintang, satu pasti lewat posisimu
    const n = 1 + bphase(m) + (m.type === 'author' ? 0 : 1);
    for (let i = 0; i < n; i++) {
      const [x, y] = i === 0 ? [G.p.x, G.p.y - 4] : roomPt(m), a = [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4][(Math.random() * 4) | 0];
      const [x0, y0, x1, y1] = roomLine(m, x, y, a);
      addHz({ k: 'zap', x0, y0, x1, y1, warn: .95 + i * .12, dur: 1.5 + i * .12, dmg: bdmg(m, 1.5) });
    }
    floatText(m.x, m.y - 44, 'KABEL BERTEGANGAN!', C.c); beep(1500, .3, 'sawtooth', .02);
  },
  icewave(m) { // barisan duri es merambat ke arahmu (fase lanjut: menyebar seperti kipas)
    const fans = [1, 3, 5][bphase(m) - 1], a0 = Math.atan2(G.p.y - m.y, G.p.x - m.x);
    for (let f = 0; f < fans; f++) {
      const a = a0 + (f - (fans - 1) / 2) * .38;
      for (let k = 1; k <= 10; k++) {
        const x = m.x + Math.cos(a) * k * 14, y = m.y - 2 + Math.sin(a) * k * 14;
        if (hitM(x, y) || !inRoom(m, x, y)) break;
        addHz({ k: 'ice', x, y, warn: .45 + k * .07, dur: .45 + k * .07 + 3, dmg: bdmg(m, 1.25) });
      }
    }
    floatText(m.x, m.y - 44, 'DURI ES!', C.lb); beep(1100, .25, 'triangle', .04);
  },
  fog(m) { // awan racun mengembang di beberapa titik, satu di posisimu
    const n = 2 + bphase(m);
    for (let i = 0; i < n; i++) { const [x, y] = i === 0 ? [G.p.x, G.p.y] : roomPt(m, 30); addHz({ k: 'fog', x, y, R: 30 + Math.random() * 12, warn: .8, dur: 7, dmg: bdmg(m, .18) }); }
    floatText(m.x, m.y - 44, 'KABUT RACUN!', C.lg); beep(160, .5, 'triangle', .05);
  },
  erupt(m) { // tanah retak lalu lava menyembur, meninggalkan kolam lava
    const n = 3 + bphase(m);
    for (let i = 0; i < n; i++) {
      let x = G.p.x, y = G.p.y;
      if (i > 0) { const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 60; x += Math.cos(a) * r; y += Math.sin(a) * r * .7; if (hitM(x, y) || !inRoom(m, x, y)) [x, y] = roomPt(m); }
      addHz({ k: 'lava', x, y, R: 17, warn: 1.05 + i * .1, dur: 1.05 + i * .1 + 4.5, dmg: bdmg(m, 1.9), pdmg: bdmg(m, .2) });
    }
    floatText(m.x, m.y - 44, 'ERUPSI LAVA!', C.o); G.shake = Math.max(G.shake, .25); beep(70, .6, 'sawtooth', .06);
  },
};
const HAZ_KEYS = Object.keys(HZ_SPAWN);
for (const k of HAZ_KEYS) BOSS_ACT[k] = { dur: k === 'erupt' ? 1.3 : 1.1, run(m, A) {
  if (!once(A, .3, 'h')) return;
  HZ_SPAWN[k](m);
  if (m.combo) { const o = HAZ_KEYS.filter(x => x !== k); HZ_SPAWN[o[(Math.random() * o.length) | 0]](m); } // last boss fase akhir: dua hazard sekaligus
} };
function setStatus(k, t, dps) {
  const S = G.ps, fresh = !(S[k] > 0);
  S[k] = Math.max(S[k], t); if (dps) S[k === 'poison' ? 'pDps' : 'bDps'] = dps;
  if (fresh) { floatText(G.p.x, G.p.y - 46, STATUS[k].name + '!', STATUS[k].col); if (k === 'poison' || k === 'burn') S.tick = Math.min(S.tick, .5); }
}
function dotPlayer(n, col) { // damage berkala (racun, api): tidak memicu shield & tidak mendorong
  if (G.mode !== 'play') return;
  n = Math.max(1, Math.round(modeDmg(n) * (1 - armorDef()))); G.hp -= n; G.sinceHit = 0;
  floatText(G.p.x + (Math.random() - .5) * 10, G.p.y - 36, '-' + n, col);
  if (G.hp <= 0 && !fragRevert()) crash();
}
function hzActivate(h) {
  if (h.k === 'zap') { G.shake = Math.max(G.shake, .12); beep(1800 + Math.random() * 300, .12, 'square', .03); for (let i = 0; i < 10; i++) { const k = Math.random(); burst(h.x0 + (h.x1 - h.x0) * k, h.y0 + (h.y1 - h.y0) * k, [C.c, C.w], 2, 50); } }
  else if (h.k === 'ice') { burst(h.x, h.y - 6, [C.lb, C.c, C.w], 6, 50); beep(1300 + Math.random() * 400, .05, 'triangle', .02); }
  else if (h.k === 'fog') beep(120, .3, 'triangle', .03);
  else if (h.k === 'lava') {
    G.shake = Math.max(G.shake, .22); beep(80 + Math.random() * 30, .25, 'sawtooth', .05);
    for (let i = 0; i < 26; i++) G.parts.push({ x: h.x + (Math.random() - .5) * 14, y: h.y - 2, vx: (Math.random() - .5) * 70, vy: -60 - Math.random() * 120, life: .7 + Math.random() * .5, max: 1.2, col: [C.y, C.o, C.r, C.w][(Math.random() * 4) | 0], drag: true });
  }
}
function updHazards(dt) {
  const p = G.p, px = p.x, py = p.y - 4, S = G.ps;
  for (const h of G.hz) {
    const was = h.t; h.t += dt;
    if (h.t < h.warn) continue;
    if (was < h.warn) hzActivate(h);
    if (p.roll || G.mode !== 'play') continue; // dodge roll kebal hazard
    const a = h.t - h.warn;
    if (h.k === 'zap') { if (!h.hit && a < .4 && distSeg(px, py, h.x0, h.y0, h.x1, h.y1) < 9) { h.hit = true; damagePlayer(h.dmg); setStatus('shock', 1); } }
    else if (h.k === 'ice') {
      const d = Math.hypot(px - h.x, py - h.y);
      if (!h.hit && a < .3 && d < 11) { h.hit = true; damagePlayer(h.dmg); setStatus('frost', 2); }
      else if (d < 10) setStatus('frost', .5); // lantai beku
    }
    else if (h.k === 'fog') { if (Math.hypot(px - h.x, (py - h.y) * 1.35) < h.R * fogSize(h)) setStatus('poison', 2, h.dmg); }
    else if (h.k === 'lava') {
      const d = Math.hypot(px - h.x, (py - h.y) * 1.3);
      if (!h.hit && a < .3 && d < h.R + 6) { h.hit = true; damagePlayer(h.dmg); setStatus('burn', 3, h.pdmg); }
      else if (a >= .3 && d < h.R) setStatus('burn', 1.5, h.pdmg); // kolam lava
    }
  }
  G.hz = G.hz.filter(h => h.t < h.dur);
  for (const k in STATUS) if (S[k] > 0) S[k] -= dt;
  if (S.poison > 0 || S.burn > 0) {
    if ((S.tick -= dt) <= 0) { S.tick = .5; dotPlayer((S.poison > 0 ? S.pDps : 0) + (S.burn > 0 ? S.bDps : 0), S.burn > 0 ? C.o : C.lg); }
  } else S.tick = .5;
  // partikel status di karakter
  const fx = (col, vy, ch) => { if (Math.random() < ch * dt) G.parts.push({ x: p.x + (Math.random() - .5) * 12, y: p.y - 4 - Math.random() * 12, vx: (Math.random() - .5) * 10, vy, life: .5, max: .5, col }); };
  if (S.shock > 0) fx(Math.random() < .5 ? C.c : C.w, 0, 30);
  if (S.frost > 0) fx(C.lb, 8, 16);
  if (S.poison > 0) fx(C.lg, -18, 14);
  if (S.burn > 0) fx(Math.random() < .5 ? C.o : C.y, -30, 22);
}
const fogSize = h => Math.min(1, .25 + h.t / h.warn * .75) * Math.min(1, (h.dur - h.t) / .9);
// hazard di lantai (di bawah karakter); duri es & semburan lava ikut diurutkan dengan sprite lewat L
function drawHazards(b, cx, cy, L, lights) {
  for (const h of G.hz) {
    const warn = h.t < h.warn, k = Math.min(1, h.t / h.warn), a = h.t - h.warn, blink = .45 + .35 * Math.abs(Math.sin(G.t * 18));
    b.save();
    if (h.k === 'zap') {
      const x0 = h.x0 - cx, y0 = h.y0 - cy, x1 = h.x1 - cx, y1 = h.y1 - cy;
      if (warn) {
        b.globalAlpha = blink * k; b.strokeStyle = C.c; b.lineWidth = 2; b.setLineDash([4, 3]); b.lineDashOffset = -G.t * 30;
        b.beginPath(); b.moveTo(x0, y0); b.lineTo(x1, y1); b.stroke(); b.setLineDash([]);
        b.globalAlpha = 1; b.fillStyle = C.dgr; b.fillRect(x0 - 2, y0 - 2, 5, 5); b.fillRect(x1 - 2, y1 - 2, 5, 5); b.fillStyle = C.y; b.fillRect(x0 - 1, y0 - 1, 3, 3); b.fillRect(x1 - 1, y1 - 1, 3, 3);
      } else if (a < .45) { // sambaran listrik zig-zag
        const n = Math.max(4, Math.round(Math.hypot(x1 - x0, y1 - y0) / 10)), nx = -(y1 - y0), ny = x1 - x0, nl = Math.hypot(nx, ny) || 1;
        for (const [w, col, al] of [[6, C.c, .35], [3, C.c, .9], [1, C.w, 1]]) {
          b.globalAlpha = al * (1 - a / .45); b.strokeStyle = col; b.lineWidth = w; b.beginPath(); b.moveTo(x0, y0);
          for (let i = 1; i < n; i++) { const t = i / n, o = (Math.sin(h.seed + i * 7.3 + G.t * 60) * 5); b.lineTo(x0 + (x1 - x0) * t + nx / nl * o, y0 + (y1 - y0) * t + ny / nl * o); }
          b.lineTo(x1, y1); b.stroke();
        }
        for (let i = 0; i <= 4; i++) lights.push([h.x0 + (h.x1 - h.x0) * i / 4, h.y0 + (h.y1 - h.y0) * i / 4, 'cyan']);
      } else { b.globalAlpha = .4 * (1 - (a - .45) / (h.dur - h.warn - .45)); b.strokeStyle = C.k; b.lineWidth = 3; b.beginPath(); b.moveTo(x0, y0); b.lineTo(x1, y1); b.stroke(); }
    } else if (h.k === 'ice') {
      const x = h.x - cx, y = h.y - cy;
      if (warn) { b.globalAlpha = .55 * k; b.fillStyle = C.lb; b.beginPath(); b.ellipse(x, y, 9 * k, 5 * k, 0, 0, Math.PI * 2); b.fill(); b.globalAlpha = blink; b.strokeStyle = C.w; b.lineWidth = 1; b.beginPath(); b.moveTo(x - 6 * k, y); b.lineTo(x + 6 * k, y); b.moveTo(x, y - 3 * k); b.lineTo(x, y + 3 * k); b.stroke(); }
      else {
        const left = h.dur - h.t, fade = Math.min(1, left / .6);
        b.globalAlpha = .35 * fade; b.fillStyle = C.c; b.beginPath(); b.ellipse(x, y, 10, 5, 0, 0, Math.PI * 2); b.fill(); // lantai beku
        if (a < 1.2) { const hgt = Math.min(1, a / .1) * (a > .9 ? (1.2 - a) / .3 : 1) * 16, sx = h.x, sy = h.y;
          L.push({ y: sy, f: () => { const X = Math.round(sx - cx), Y = Math.round(sy - cy); b.fillStyle = C.db; b.beginPath(); b.moveTo(X - 6, Y); b.lineTo(X - 1, Y - hgt); b.lineTo(X + 1, Y - hgt); b.lineTo(X + 6, Y); b.fill();
            b.fillStyle = C.lb; b.beginPath(); b.moveTo(X - 4, Y); b.lineTo(X, Y - hgt); b.lineTo(X + 4, Y); b.fill(); b.fillStyle = C.w; b.fillRect(X - 1, Y - hgt + 2, 1, Math.max(0, hgt * .6));
            b.fillStyle = C.c; b.beginPath(); b.moveTo(X + 3, Y); b.lineTo(X + 6, Y - hgt * .5); b.lineTo(X + 7, Y); b.fill(); } });
          lights.push([sx, sy - 8, 'blue']); }
      }
    } else if (h.k === 'fog') {
      const s = fogSize(h), x = h.x - cx, y = h.y - cy;
      if (warn) { b.globalAlpha = .5 * blink; b.strokeStyle = C.lg; b.lineWidth = 1; b.setLineDash([3, 3]); b.beginPath(); b.ellipse(x, y, h.R, h.R / 1.35, 0, 0, Math.PI * 2); b.stroke(); b.setLineDash([]); }
      for (let i = 0; i < 5; i++) { // gumpalan kabut yang bergoyang
        const ox = Math.sin(h.seed + i * 1.7 + G.t * .9) * h.R * .45, oy = Math.cos(h.seed + i * 2.3 + G.t * .7) * h.R * .25, r = h.R * s * (.55 + (i % 3) * .15);
        b.globalAlpha = (warn ? .12 : .2) * s; b.fillStyle = i % 2 ? C.g : C.lg; b.beginPath(); b.ellipse(x + ox, y + oy - 4, r, r / 1.35, 0, 0, Math.PI * 2); b.fill();
      }
      if (!warn) { b.globalAlpha = .8 * s; b.fillStyle = C.lg; for (let i = 0; i < 6; i++) { const t = (G.t * .6 + i / 6 + h.seed) % 1; b.fillRect(Math.round(x + Math.sin(h.seed + i * 3) * h.R * .6), Math.round(y - t * 22), 2, 2); } lights.push([h.x, h.y - 6, 'green']); }
    } else if (h.k === 'lava') {
      const x = h.x - cx, y = h.y - cy, R = h.R;
      if (warn) { // tanah retak + lingkaran peringatan
        b.globalAlpha = .2; b.fillStyle = C.o; b.beginPath(); b.ellipse(x, y, R + 6, (R + 6) / 1.3, 0, 0, Math.PI * 2); b.fill();
        b.globalAlpha = blink; b.strokeStyle = C.o; b.lineWidth = 2; b.beginPath(); b.ellipse(x, y, (R + 6) * k, (R + 6) * k / 1.3, 0, 0, Math.PI * 2); b.stroke();
        b.strokeStyle = C.y; b.lineWidth = 1; b.beginPath(); for (let i = 0; i < 6; i++) { const an = h.seed + i * 1.05; b.moveTo(x, y); b.lineTo(x + Math.cos(an) * R * k, y + Math.sin(an) * R * k / 1.3); } b.stroke();
        lights.push([h.x, h.y, 'red']);
      } else {
        const fade = Math.min(1, (h.dur - h.t) / .8);
        b.globalAlpha = fade; b.fillStyle = C.r; b.beginPath(); b.ellipse(x, y, R, R / 1.3, 0, 0, Math.PI * 2); b.fill();
        b.fillStyle = C.o; b.beginPath(); b.ellipse(x, y, R - 4, (R - 4) / 1.3, 0, 0, Math.PI * 2); b.fill();
        b.fillStyle = C.y; for (let i = 0; i < 4; i++) { const t = (G.t * 1.3 + i * .25 + h.seed) % 1; b.globalAlpha = fade * (1 - t); b.fillRect(Math.round(x + Math.sin(h.seed + i * 2.1) * R * .5), Math.round(y + Math.cos(h.seed + i * 1.3) * R * .3), 2, 2); }
        lights.push([h.x, h.y - 4, 'lava']);
        if (a < .55) { const sx = h.x, sy = h.y, q = a / .55; // semburan lava ke atas
          L.push({ y: sy + 1, f: () => { const X = Math.round(sx - cx), Y = Math.round(sy - cy), hgt = 56 * Math.sin(q * Math.PI), w = 10 * (1 - q * .6);
            b.globalAlpha = 1; b.fillStyle = C.r; b.fillRect(X - w / 2 - 2, Y - hgt, w + 4, hgt); b.fillStyle = C.o; b.fillRect(X - w / 2, Y - hgt, w, hgt); b.fillStyle = C.y; b.fillRect(X - w / 4, Y - hgt, w / 2, hgt);
            b.fillStyle = C.w; b.fillRect(X - 1, Y - hgt, 2, Math.min(hgt, 10)); } });
          lights.push([sx, sy - 30, 'lava']); }
      }
    }
    b.restore();
  }
}
// ---- sinematik: intro boss, ganti fase, kill cam ----
function bossCine(m, after) {
  G.cine = { t: 0, dur: 2.6, m, after, name: (m.realName || MON[m.type].name).toUpperCase(), sub: `${BOSS_TITLE[m.type] || 'Penjaga'} · Lv ${m.lv}` };
  G.zf = m; G.zt = 1.45; G.shake = .35;
  beep(110, .4, 'sawtooth', .05); setTimeout(() => beep(82, .5, 'sawtooth', .05), 250); setTimeout(() => beep(55, .9, 'sawtooth', .05), 900);
}
function updCine(dt) {
  const c = G.cine; c.t += dt;
  if (c.t > c.dur - .5) G.zt = 1;
  if (c.t >= c.dur) { G.cine = null; G.zf = null; G.zt = 1; if (c.after) c.after(); }
}
function phaseShift(m, ph) {
  const def = MON[m.type], last = def.final && ph === 3;
  m.phase = ph; m.raged = true; m.act = null; m.next = 1.4;
  if (last) m.combo = true;
  G.hitStop = .22; G.shake = .6; flash(true);
  floatText(m.x, m.y - 46, last ? 'FASE TERAKHIR!' : 'ENRAGE!', C.r);
  banner(last ? 'FASE TERAKHIR' : 'FASE 2', `${def.name} mengamuk! Hazard makin ganas.`, last ? C.lvio : C.o);
  G.fx.push({ k: 'wave', x: m.x, y: m.y - 8, max: 110, col: C.r, t: 0, dur: .6 }, { k: 'wave', x: m.x, y: m.y - 8, max: 70, col: C.y, t: 0, dur: .45 });
  burst(m.x, m.y - 16, [C.r, C.o, C.y, C.w], 40, 140);
  const p = G.p, dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1; // gelombang kejut mendorongmu menjauh
  if (d < 110) for (let k = 0; k < 14; k++) { tryMove(p, dx / d * 3, 0, hitP); tryMove(p, 0, dy / d * 3, hitP); }
  beep(140, .3, 'sawtooth', .06); setTimeout(() => beep(100, .4, 'sawtooth', .06), 150); setTimeout(() => beep(70, .6, 'sawtooth', .06), 320);
  const hz = def.atks.filter(k => HZ_SPAWN[k]); if (hz.length) setTimeout(() => { if (!m.dead && !m.dying && m.fight) HZ_SPAWN[hz[(Math.random() * hz.length) | 0]](m); }, 600);
}
function killCam(m) {
  clearHz(); G.slow = 2; G.zf = { x: m.x, y: m.y }; G.zt = 1.6; G.bars = 1.8;
  flash(); G.hitStop = .18;
  for (let i = 0; i < 7; i++) setTimeout(() => { // ledakan berantai
    const x = m.x + (Math.random() - .5) * 30, y = m.y - 16 + (Math.random() - .5) * 24;
    boom(x, y, 24 + i * 4, i % 2 ? C.lvio : C.o, false); G.fx.push({ k: 'wave', x, y, max: 34 + i * 6, col: i % 2 ? C.y : C.lvio, t: 0, dur: .4 });
    G.shake = .3; beep(90 + i * 25, .2, 'sawtooth', .05);
  }, 120 + i * 170);
  setTimeout(() => { G.zt = 1; G.zf = null; }, 1500);
}
// overlay layar: tepi berwarna sesuai status, letterbox & kartu nama boss
function drawStatusTint(b) {
  const S = G.ps, t = [['poison', 'rgba(56,183,100,'], ['burn', 'rgba(239,125,87,'], ['frost', 'rgba(65,166,246,'], ['shock', 'rgba(115,239,247,']].find(([k]) => S[k] > 0);
  if (!t) return;
  const a = t[0] === 'shock' ? (Math.random() < .3 ? .22 : .06) : .16 + Math.sin(G.t * 4) * .04;
  const gr = b.createRadialGradient(VW / 2, VH / 2, VH * .35, VW / 2, VH / 2, VH * .8);
  gr.addColorStop(0, t[1] + '0)'); gr.addColorStop(1, t[1] + a + ')'); b.fillStyle = gr; b.fillRect(0, 0, VW, VH);
}
function drawCineOverlay() {
  const c = G.cine, want = c ? 1 : G.bars > 0 ? 1 : 0;
  drawCineOverlay.k = (drawCineOverlay.k || 0) + (want - (drawCineOverlay.k || 0)) * .12;
  const k = drawCineOverlay.k; if (k < .01) return;
  const h = innerHeight * .11 * k;
  sctx.fillStyle = '#000'; sctx.fillRect(0, 0, innerWidth, h); sctx.fillRect(0, innerHeight - h, innerWidth, h);
  if (!c) return;
  const inT = Math.min(1, Math.max(0, (c.t - .5) / .35)), outT = Math.min(1, Math.max(0, (c.dur - c.t) / .35)), e = inT * outT;
  if (e <= 0) return;
  const x = innerWidth / 2 + (1 - inT) * -120, y = innerHeight * .72;
  sctx.globalAlpha = e; sctx.fillStyle = 'rgba(10,6,20,.75)'; sctx.fillRect(0, y - 44, innerWidth, 70);
  sctx.fillStyle = C.r; sctx.fillRect(0, y - 44, innerWidth, 2); sctx.fillRect(0, y + 24, innerWidth, 2);
  txt(c.name, x, y, MON[c.m.type].final ? C.lvio : C.r, 26);
  txt(c.sub, x, y + 16, C.y, 10);
  sctx.globalAlpha = 1;
}

// ---------------- RUANG ROOT & LAST BOSS ----------------
const ARENA_D = { id: 'arena', x: THRONE.x, y: THRONE.y, name: 'Ruang Root', lv: [34, 34] };
function thronePrompt() {
  if (G.flags.bobDown) return bobKonsol(); // tanding ulang (bob.js)
  if (!G.flags.kali) return say('Konsol Root', 'ACCESS DENIED.\nPortal ini hanya terbuka untuk pemegang Lencana Kali.');
  if (pecahanN() < WIL_N) return say('Konsol Root', `ACCESS DENIED.\nRiwayat dunia tidak lengkap: ${pecahanN()}/${WIL_N} Pecahan Commit.\nMasih ada boss wilayah yang menyimpan sisanya.`);
  dialog([{ who: 'Konsol Root', text: 'Portal ungu berdenyut pelan. Dari dalam terdengar suara berat:\n"Masuklah, NPC kecil. Sang Author menunggumu."\nLast Boss · Lv 34',
    choices: ['Masuk', 'Nanti dulu'], choose: i => { if (i === 0) enterArena(); } }]);
}
function enterArena(rekaman) { // rekaman = tanding ulang setelah tamat
  MW = AW; MH = AH;
  const N = genArena(); N.rekaman = !!rekaman; bakeWorld(N);
  for (const m of N.mons) { initMon(m); if (rekaman) m.realName = 'Rekaman Bob'; }
  G.dun = ARENA_D; switchWorld(N);
  G.p.x = N.start[0] * TS + 8; G.p.y = N.start[1] * TS + 10; G.p.dir = 'down'; G.p.inv = 1;
  G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2; G.dark = N.theme.dark;
  banner('RUANG ROOT', 'Konsol sang Author · Last Boss', ATHEME.col);
  $('regName').textContent = 'Ruang Root'; $('regName').style.color = ATHEME.col; $('regLv').textContent = 'Last Boss · Lv 34';
  beep(180, .3, 'triangle', .05); setTimeout(() => beep(120, .5, 'triangle', .05), 220);
}
function finalIntro(m) {
  banner(W.rekaman ? 'REKAMAN' : 'LAST BOSS', `${m.realName || 'Author?'} · Lv ${m.lv}`, ATHEME.col); G.shake = .5;
  beep(90, .5, 'sawtooth', .05); setTimeout(() => beep(70, .6, 'sawtooth', .05), 300);
  const lines = W.rekaman ? [{ who: 'SYSTEM', text: '> replay ruang_root.log\nIni hanya rekaman. Sakitnya tetap asli.' }] : G.flags.metAuthor ? [{ who: 'Author?', text: 'Kembali lagi? Save file-mu tidak akan selamat kali ini.' }] : [
    { who: 'Author?', text: 'Jadi kau... karakter kecil yang berani naik sampai ke konsolku.' },
    { who: 'Author?', text: 'Aku adalah wakil Sang Author di dunia ini. Kehendaknya adalah kodeku.\nMalware, kekacauan, semua itu update yang ia inginkan.' },
    { who: 'Author?', text: 'Karakter yang sadar dirinya ada di dalam game itu bug.\nDan bug... harus dihapus.' },
  ];
  G.flags.metAuthor = true;
  dialog(lines, () => kaliSpawn());
}
// last boss kalah: nama aslinya terungkap (Bob), lalu cutscene 15 hari kemudian
function bobDefeated(m) {
  G.bossM = null; G.eshots = []; G.shots = []; G.anims = [];
  for (const x of W.mons) if (x.minion && !x.dead) { x.dead = true; burst(x.x, x.y - 8, [C.w, C.pu], 10, 50); }
  m.dead = false; m.dying = true; m.act = null; m.hp = 0; m.hit = 0; // tetap terlihat (tanpa kilatan putih) selama dialog
  G.shake = .6; flash();
  setTimeout(() => dialog([
    { who: 'Author?', text: 'Ti... tidak mungkin. Aku sudah menulis ulang semua kodenya...\nAku ini Author!' },
    { who: 'SYSTEM', text: '> whoami --verify\n> ERROR: tanda tangan "Author" tidak cocok.\n> mencari identitas asli...' },
  ], () => {
    m.realName = 'Bob'; flash(); G.shake = .4; burst(m.x, m.y - 24, [C.lvio, C.w, C.r], 40, 120);
    [880, 220, 660, 110].forEach((f, i) => setTimeout(() => beep(f, .08, 'square', .04), i * 70));
    dialog([
      { who: 'SYSTEM', text: '> identitas asli: BOB' },
      { who: 'SYSTEM', text: '(Enam Pecahan Commit di tasmu menyala. Sobekannya menutup, dan semuanya menampilkan nama yang sama.)\n> Author: bob' },
      { who: 'Bob', text: 'Cih... ketahuan juga.\nJadi kalian benar-benar sadar kalau ini cuma game, ya.' },
      { who: 'Bob', text: 'Terserah. Menang atau kalah, dunia ini tetap cuma kode di laptop orang lain.\n> logout' },
    ], () => {
      m.dying = false; m.dead = true; m.respawn = Infinity;
      burst(m.x, m.y - 24, [C.lvio, C.vio, C.w], 60, 150); G.shake = .5; beep(70, .6, 'sawtooth', .05);
      const next = () => { kaliLeave(); afterBob(); };
      if (KD) dialog([{ who: 'Kali', text: '(Naga Kali meraung panjang, lalu kembali menjadi lencana di dadamu.)' }], next); else next();
    });
  }), 700);
}
function afterBob() {
  G.flags.bobDown = true;
  banner('ROOT DIREBUT!', 'Bob tumbang · konsol dunia ini kembali aman', ATHEME.col); chime();
  setTimeout(() => cinema('15 HARI KEMUDIAN...', 'Cyberworld kembali tenang.', () => {
    leaveDungeon(true);
    G.p.x = VIL.x * TS + 8; G.p.y = (VIL.y + 5) * TS + 10; G.p.dir = 'up'; G.p.inv = 1;
    G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2; G.region = -1; G.regPend = -1;
    G.hp = maxHP(); G.cpu = maxCPU();
    G.flags.authorBack = true; spawnAuthorNPC(); spawnVillageKali(); save();
  }, () => setTimeout(authorArrives, 900)), 3600);
}
// layar hitam dengan teks (cutscene). mid() dipanggil saat layar sudah gelap.
function cinema(title, sub, mid, done) {
  const el = $('cine'); el.querySelector('.ct').textContent = title; el.querySelector('.cs').textContent = sub;
  G.mode = 'cine'; el.hidden = false; void el.offsetWidth; el.classList.add('on');
  setTimeout(() => { if (mid) mid(); }, 1300);
  setTimeout(() => el.classList.remove('on'), 5600);
  setTimeout(() => { el.hidden = true; G.mode = 'play'; if (done) done(); }, 6800);
}
function spawnAuthorNPC() {
  if (OW.npcs.some(n => n.id === 'author')) return;
  const ok = (x, y) => { const i = y * OW.w + x; return !OW.solid[i] && !OW.occ[i] && !OW.pathM[i]; };
  let pos = [VIL.x + 2, VIL.y + 4];
  search: for (let r = 0; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (ok(VIL.x + 2 + dx, VIL.y + 4 + dy)) { pos = [VIL.x + 2 + dx, VIL.y + 4 + dy]; break search; }
  const [x, y] = pos, i = y * OW.w + x;
  OW.npcs.push({ id: 'author', name: 'Author', x, y, face: 'down' }); OW.solid[i] = 1; OW.occ[i] = 1;
  if (W === OW) buildInter();
}
function authorArrives() {
  dialog([
    { who: '???', text: 'Eh? Kok desaku jadi aneh?\nKok gameku jadi aneh?' },
    { who: 'Sudo Sensei', text: 'Wajah itu... Kau Sang Author? Yang asli?' },
    { who: 'Author', text: 'Iya, ini aku. Maaf, aku lama tidak membuka proyek ini.\nWaktu kubuka lagi tadi, isinya penuh malware. Itu bukan kodeku.' },
    { who: 'Author', text: 'Aku cek riwayat commit-nya. Ada satu nama yang terus muncul di sana: bob.' },
    { who: 'Author', text: 'Bob itu temanku. Dulu kuberi akses ke repo supaya dia bisa bantu memperbaiki bug.\nTernyata dia malah mengutak-atik semuanya: menyisipkan malware, lalu membuat avatar dengan namaku untuk menjaga Kernel Citadel.' },
    { who: 'Author', text: 'Jadi yang kalian lawan di Ruang Root itu bukan aku.\nItu Bob yang memakai topeng "Author".' },
    { who: 'Author', text: 'Dan kamu yang mengalahkannya? Dengan Lencana Kali?\nHebat. Lencana itu kusiapkan sejak versi pertama, untuk berjaga-jaga kalau duniaku diserang.' },
    { who: 'Author', text: 'Akses Bob sudah kucabut. Sisanya biar aku yang bereskan.\nTerima kasih sudah menjaga duniaku, ROOT.' },
  ], () => {
    G.flags.authorTalked = true; save();
    banner('CYBERWORLD AMAN', 'Terima kasih sudah bermain · dunia tetap terbuka untuk dijelajahi', '#a7f070'); chime(); fragBaru('bob');
  });
}

// ---------------- NAGA KALI (bantuan saat last boss) ----------------
// Terbang di dekat pemain dan memakai 10 skill tools bergiliran ke last boss. Skill pemain sendiri tetap bisa dipakai.
const KALI_CD = 2.4, KALI_K = .6; // jeda antar skill (detik) & pengali damage
let KD = null;
function kaliSpawn() {
  if (KD || !G.flags.kali) return;
  KD = { x: G.p.x - 32, y: G.p.y - 50, face: 1, cd: 1.5, i: 0, anim: 0 };
  burst(KD.x, KD.y, [C.b, C.lb, C.c, C.y, C.w], 60, 150); G.shake = .5; flash(); kaliRise(KD);
  beep(300, .3, 'sawtooth', .04); setTimeout(chime, 200);
  setTimeout(() => banner('LENCANA KALI BANGKIT!', 'Naga Kali bertarung di sisimu dengan semua tools', '#41a6f6'), 400);
}
function kaliLeave() { if (!KD) return; burst(KD.x, KD.y, [C.b, C.lb, C.w], 24, 70); KD = null; }
const kMouth = K => K.mo ? [K.x + K.mo[0], K.y + K.mo[1]] : [K.x + K.face * 33, K.y - 13]; // mulut naga: asal semua serangan
const kAng = B => { const [x, y] = kMouth(KD); return Math.atan2(B.y - 16 - y, B.x - x); };
function kaliHit(m, mult, stun) { if (!m || m.dead || m.dying) return; hurt(m, mult * KALI_K, 'kali', false, true, KD); if (stun) m.stun = Math.max(m.stun || 0, stun); }
function kaliShot(a, sp, dmg, col, size = 3, pierce = 0) {
  const [mx, my] = kMouth(KD);
  G.shots.push({ x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, left: 280, dmg: dmg * KALI_K, col, size, tool: 'kali', noKb: true, pierce, hits: [] });
}
const kaliPool = r => liveMons().filter(m => !m.disguised && m.type !== 'warden' && Math.hypot(m.x - KD.x, m.y - KD.y - 18) < r);
const KALI_FX = {
  ping(B) { anim(.45, a => { while ((a.n || 0) < Math.min(8, Math.floor(a.t / .05) + 1)) { a.n = (a.n || 0) + 1; if (KD) kaliShot(kAng(B) + (Math.random() - .5) * .5, 300, .6, C.c, 2); } }); },
  nmap(B) { B.scan = 10; G.fx.push({ k: 'wave', x: B.x, y: B.y - 16, max: 60, col: C.lg, t: 0, dur: .6 }); floatText(B.x, B.y - 52, 'SCAN +30%', C.lg); },
  netcat(B) { const [mx, my] = kMouth(KD); G.fx.push({ k: 'line', x0: mx, y0: my, x1: B.x, y1: B.y - 16, col: C.lb, t: 0, dur: .35 }); kaliHit(B, 2.2); },
  hydra(B) { const a0 = kAng(B); for (let i = 0; i < 7; i++) kaliShot(a0 + (i - 3) * .12, 220, 1, C.y, 3); },
  john(B) { anim(.6, a => { for (const [t, k] of [[.1, 'a'], [.3, 'b'], [.5, 'c']]) if (once(a, t, k)) { G.fx.push({ k: 'arc', x: B.x, y: B.y - 16, max: 18, a: Math.random() * 6.28, col: C.r, t: 0, dur: .25 }); kaliHit(B, 1.5); } }); },
  wireshark(B) { kaliShot(kAng(B), 170, 2.6, C.lb, 5, 3); },
  hashcat(B) {
    const tg = [B, ...kaliPool(200).filter(m => m !== B)].slice(0, 5); let [px, py] = kMouth(KD);
    for (const m of tg) { G.fx.push({ k: 'line', x0: px, y0: py, x1: m.x, y1: m.y - 10, col: C.o, t: 0, dur: .4 }); kaliHit(m, 3); px = m.x; py = m.y - 10; }
  },
  sqlmap(B) { G.fx.push({ k: 'wave', x: B.x, y: B.y - 8, max: 40, col: C.lg, t: 0, dur: .4 }); burst(B.x, B.y - 30, [C.lg, C.w], 18, 60); for (const m of kaliPool(400)) if (Math.hypot(m.x - B.x, m.y - B.y) < 40) kaliHit(m, 4.5, 1.5); },
  'aircrack-ng'(B) { G.fx.push({ k: 'wave', x: KD.x, y: KD.y, max: 130, col: C.c, t: 0, dur: .5 }); for (const m of kaliPool(130)) kaliHit(m, 2.5, 2); },
  metasploit(B) {
    anim(1, a => { if (once(a, .6, 'f') && KD && !B.dead && !B.dying) { const [mx, my] = kMouth(KD); G.fx.push({ k: 'beam', x0: mx, y0: my, x1: B.x, y1: B.y - 16, col: C.r, t: 0, dur: .45 }); kaliHit(B, 9); G.shake = .3; beep(90, .3, 'sawtooth', .05); } },
      (b, cx, cy, a) => { if (!KD || a.t > .6) return; b.globalAlpha = .8; const [mx, my] = kMouth(KD); ring(b, mx - cx, my - cy, 14 * (1 - a.t / .6) + 2, C.r, 2); b.globalAlpha = 1; });
  },
};
function updKali(dt) {
  if (!KD) return;
  if (KD.arrive) { // terbang menghampiri pemain, lalu bicara
    const p = G.p, tx = p.x + 50, ty = p.y - 28, dx = tx - KD.x, dy = ty - KD.y, d = Math.hypot(dx, dy);
    KD.anim += dt; KD.face = dx < 0 ? -1 : 1;
    const sp = Math.min(d, 150 * dt); KD.x += dx / (d || 1) * sp; KD.y += dy / (d || 1) * sp;
    if (Math.random() < .4) G.parts.push({ x: KD.x + (Math.random() - .5) * 26, y: KD.y + 10, vx: 0, vy: 12, life: .5, max: .5, col: Math.random() < .5 ? C.lb : C.c });
    if (d < 3) kaliTalk();
    return;
  }
  if (KD.talk) { KD.anim += dt; return; }
  const p = G.p, B = G.bossM && !G.bossM.dead && !G.bossM.dying ? G.bossM : null;
  KD.anim += dt; KD.face = B ? (B.x < p.x ? -1 : 1) : (p.dir === 'left' ? -1 : p.dir === 'right' ? 1 : KD.face);
  const tx = p.x - KD.face * 32 + Math.sin(KD.anim * 1.1) * 7, ty = p.y - 50 + Math.sin(KD.anim * 1.7) * 5;
  KD.x += (tx - KD.x) * Math.min(1, dt * 3); KD.y += (ty - KD.y) * Math.min(1, dt * 3);
  if (Math.random() < .35) G.parts.push({ x: KD.x + (Math.random() - .5) * 22, y: KD.y + 8, vx: 0, vy: 12, life: .5, max: .5, col: Math.random() < .5 ? C.lb : C.c });
  if (!B || (KD.cd -= dt) > 0) return;
  KD.cd = KALI_CD; KD.cast = .45;
  const n = TOOLS[KD.i++ % TOOLS.length].n;
  KALI_FX[n](B);
  floatText(KD.x, KD.y - 46, 'KALI · ' + SKILLS[n].name.toUpperCase(), SKILLS[n].col);
  beep(500 + (KD.i % 10) * 60, .06, 'triangle', .03);
}
// kebangkitan: pilar cahaya, tiga gelombang, dan petir
function kaliRise(K) {
  for (const [t, r] of [[0, 60], [.12, 95], [.24, 130]]) setTimeout(() => addFx({ k: 'wave', x: K.x, y: K.y + 20, max: r, col: t === .12 ? C.y : C.lb, dur: .6 }), t * 1000);
  anim(1.1, null, (b, cx, cy, a) => {
    const k = a.t / a.dur, w = Math.round(26 * Math.sin(Math.min(1, k * 1.6) * Math.PI)), x = Math.round(K.x - cx), y = Math.round(K.y + 60 - cy); if (w < 1) return;
    for (const [q, al, c] of [[1, .25, C.b], [.62, .4, C.lb], [.3, .75, C.w]]) { b.globalAlpha = al * (1 - k * .5); b.fillStyle = c; const ww = Math.max(1, Math.round(w * q)); b.fillRect(x - ww, 0, ww * 2, y); } b.globalAlpha = 1;
    for (let i = 0; i < 2; i++) bolt(b, x + (Math.random() - .5) * 70, y - 120, x + (Math.random() - .5) * 90, y, i ? C.y : C.c, 7);
  });
}
// gambar sprite miring tanpa merusak grid pixel: kolom-kolomnya digeser naik / turun. sx < 1 = sedang berbalik badan
function drawTilt(b, img, x, y, t, sx = 1) {
  const w = img.width, h = img.height, mid = w / 2;
  if (sx < .96) { const ww = Math.max(4, Math.round(w * sx)); b.drawImage(img, Math.round(x + mid - ww / 2), y, ww, h); return; }
  for (let i = 0; i < w;) { const o = Math.round((i - mid) * t); let j = i + 1; while (j < w && Math.round((j - mid) * t) === o) j++; b.drawImage(img, i, 0, j - i, h, x + i, y + o, j - i, h); i = j; }
}
// gerak badan naga: irama kepakan, naik turun, condong, dan berbalik badan mengikuti kecepatannya
function kaliMotion(K, fight) {
  const dt = Math.max(0, Math.min(.05, G.t - (K.ct == null ? G.t : K.ct))); K.ct = G.t; if (!dt && K.fp != null) return;
  if (K.fp == null) { K.fp = 0; K.vx = K.vy = K.tilt = 0; K.ox = K.x; K.oy = K.y; K.turn = K.face; K.rib = []; }
  const e = Math.min(1, dt * 7); if (dt) { K.vx += ((K.x - K.ox) / dt - K.vx) * e; K.vy += ((K.y - K.oy) / dt - K.vy) * e; } K.ox = K.x; K.oy = K.y;
  if (K.cast > 0) K.cast -= dt;
  const sp = Math.min(1, Math.hypot(K.vx, K.vy) / 130), f0 = K.fp;
  K.fp += dt * (.78 + sp * .6 + (fight ? .18 : 0) + (K.vy < -20 ? .3 : K.vy > 25 ? -.25 : 0)); // menanjak = mengepak lebih cepat, menukik = melayang
  const u = K.fp % 1, crossed = Math.floor(K.fp - .2) !== Math.floor(f0 - .2);
  K.tilt += (Math.max(-.2, Math.min(.2, K.vx * K.face * .0011 + K.vy * .0016)) - K.tilt) * e;
  K.turn += Math.max(-dt * 7, Math.min(dt * 7, K.face - K.turn));
  K.bob = -Math.cos((u - .45) * Math.PI * 2) * 3.4;
  if (crossed) for (let i = 0; i < 7; i++) addPart({ x: K.x - K.face * (4 + Math.random() * 30), y: K.y + 14 + Math.random() * 14, vx: (Math.random() - .5) * 34, vy: 26 + Math.random() * 26, life: .45, col: [C.lb, C.c, C.w][i % 3], drag: true }); // hembusan angin tiap kepakan
}
function drawKali(L, lights, b, cx, cy, K = KD) {
  const fight = K !== VK || !!K.hunt; kaliMotion(K, fight);
  const dir = K.turn < 0 ? -1 : 1, sx = Math.max(.12, Math.abs(K.turn)), roar = K.cast > 0, side = dir < 0 ? (roar ? 'L' : 'l') : roar ? 'R' : 'r', fr = Math.floor(K.fp % 1 * KALI_N) % KALI_N, img = kaliSpr(side, fr), gh = kaliSpr(side, fr, true), M = kaliSpr(roar ? 'R' : 'r', fr), W2 = LW(img) / 2, H2 = LH(img) / 2;
  const lunge = roar ? Math.round(Math.sin(Math.min(1, K.cast / .45) * Math.PI) * 9) * dir : 0, bob = Math.round(K.bob), T = K.tilt * dir, pt = ([x, y]) => [lunge + x * dir * sx, bob + y + x * K.tilt]; // titik di badan -> dunia
  K.mo = pt(M.mouth);
  // jejak bayangan susulan & pita cahaya dari api ekor
  K.tr = K.tr || []; if (!(K.trT > G.t)) { K.trT = G.t + .06; K.tr.push([K.x + lunge, K.y + bob, fr, side, T]); if (K.tr.length > 5) K.tr.shift(); } if (K.trT > G.t + .1) K.trT = 0;
  if (!(K.ribT > G.t)) { const [x, y] = pt(M.tip); K.ribT = G.t + .035; K.rib.push([K.x + x, K.y + y, G.t]); if (K.rib.length > 16) K.rib.shift(); } if (K.ribT > G.t + .1) K.ribT = 0;
  const p = G.p, over = K === VK && Math.abs(p.x - K.x) < 38 && p.y - 14 > K.y - 36 && p.y - 14 < K.y + 42, al = over ? .45 : 1; // naga desa tidak menutupi pemain
  // cincin biner emas & biru yang mengorbit badan: separuh di belakang, separuh di depan
  const orbit = front => { const n = fight ? 16 : 10; for (let i = 0; i < n; i++) { const a = G.t * (fight ? 1.5 : .8) + i / n * Math.PI * 2, s = Math.sin(a); if (s > 0 !== front) continue; b.globalAlpha = (front ? .95 : .4) * al; glyph(b, i * 7 % 3 ? 1 : 0, K.x + Math.cos(a) * 43 - 1 - cx, K.y + 9 + s * 12 + Math.cos(a) * 5 - cy, i % 4 === 0 ? C.y : i % 2 ? C.c : C.lb); } b.globalAlpha = 1; };
  L.push({ y: K.y + 80, f: () => {
    const x = Math.round(K.x - cx) + lunge, y = Math.round(K.y + bob - cy), gy = Math.round(K.y + (K === VK ? 46 : 50) - cy), X = x - W2, Y = Math.round(y - H2);
    const sh = 1 + K.bob * .035; pxEllipse(b, x, gy, Math.round(23 * sh), 4, 'rgba(10,6,20,.26)'); pxEllipse(b, x, gy, Math.round(13 * sh), 2, 'rgba(65,166,246,.18)');
    for (let i = 0; i < K.tr.length - 1; i++) { const [tx, ty, tf, ts, tt] = K.tr[i]; if (Math.hypot(tx - K.x, ty - K.y) < 5) continue; b.globalAlpha = (.05 + i * .045) * al; drawTilt(b, kaliSpr(ts, tf, true), Math.round(tx - W2 - cx), Math.round(ty - H2 - cy), tt); }
    for (let i = 1; i < K.rib.length; i++) { const [ax, ay, at] = K.rib[i - 1], [bx, by, bt] = K.rib[i], k = i / K.rib.length, q = t => [-dir * (G.t - t) * 26, -(G.t - t) * 9 + Math.sin(t * 9) * 1.5]; const [ox, oy] = q(at), [ux, uy] = q(bt); if (Math.hypot(ax - bx, ay - by) > 26) continue; b.globalAlpha = k * .6 * al; pbar(b, ax + ox - cx, ay + oy - cy, bx + ux - cx, by + uy - cy, k > .75 ? 3 : k > .4 ? 2 : 1, k > .8 ? C.w : k > .45 ? C.c : C.lb); }
    b.globalAlpha = 1; orbit(false);
    const pu = .10 + Math.sin(G.t * 4) * .05 + (roar ? .2 : 0); b.globalAlpha = pu * al; for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) drawTilt(b, gh, X + ox, Y + oy, T, sx); // aura
    b.globalAlpha = al; drawTilt(b, img, X, Y, T, sx); b.globalAlpha = 1;
    const gm = pt(M.gem), chest = [Math.round(K.x + gm[0] - cx), Math.round(K.y + gm[1] - cy)]; b.globalAlpha = (.5 + .5 * Math.sin(G.t * 5)) * al; px1(b, chest[0] - 1, chest[1], 3, 1, C.w); px1(b, chest[0], chest[1] - 1, 1, 3, C.w); b.globalAlpha = 1; // denyut inti
    if (fight && Math.sin(G.t * 7.3) > .82) bolt(b, x - dir * (13 + Math.random() * 20), y - 22 + Math.random() * 20, x - dir * (6 + Math.random() * 14), y - 13 + Math.random() * 26, Math.random() < .3 ? C.y : C.c, 4);
    if (roar) { const k = K.cast / .45, qx = K.x + K.mo[0] - cx, qy = K.y + K.mo[1] - cy; pdisc(b, qx, qy, 2 + k * 4, C.lb); pdisc(b, qx, qy, 1 + k * 3, C.c); pdisc(b, qx, qy, 1 + k * 2, C.w); pring(b, qx, qy, 6 + (1 - k) * 14, 1, C.y); }
    orbit(true);
  } });
  if (G.mode !== 'title' && Math.random() < .2) addPart({ x: K.x - K.face * (6 + Math.random() * 28), y: K.y - 14 + Math.random() * 28, vx: -K.face * 10, vy: -6 - Math.random() * 10, life: .9, col: [C.y, C.c, C.w][Math.random() * 3 | 0], blink: true });
  lights.push([K.x, K.y, 'dragon']); if (roar) lights.push([...kMouth(K), 'big']);
}

// ---------------- NAGA KALI PENJAGA DESA (setelah Bob kalah) ----------------
// Terbang santai ke titik acak di Localhost Village. Kalau ada malware masuk desa, dia terbang ke sana dan menyerang
// dengan skill tools, lalu kembali jalan-jalan. Malware di luar desa dibiarkan.
const VK_C = () => [VIL.x * TS + 8, VIL.y * TS + 8];
const inVillage = (x, y) => { const [vx, vy] = VK_C(); return Math.hypot(x - vx, y - vy) < VIL.r * TS; };
const VK_TOOLS = ['netcat', 'hydra', 'wireshark', 'hashcat', 'sqlmap', 'aircrack-ng', 'nmap']; // skill yang langsung jalan (tanpa animasi tertunda)
function spawnVillageKali() {
  if (VK) return;
  const [vx, vy] = VK_C();
  VK = { x: vx + 48, y: vy - 40, tx: vx + 48, ty: vy - 40, face: -1, anim: 0, wait: 1.5, cd: .8, i: 0, hunt: null, talk: false };
  if (W === OW) buildInter();
}
function vkPickSpot() {
  const [vx, vy] = VK_C(), a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * (VIL.r - 4) * TS;
  VK.tx = vx + Math.cos(a) * r; VK.ty = vy + Math.sin(a) * r - 20;
}
function updVK(dt) {
  if (!VK || W !== OW) return;
  VK.anim += dt;
  if (VK.talk) return;
  const H0 = VK.hunt;
  if (!H0 || H0.dead || H0.dying || !inVillage(H0.x, H0.y))
    VK.hunt = W.mons.find(m => !m.dead && !m.dying && !m.disguised && m.type !== 'warden' && inVillage(m.x, m.y)) || null;
  const H = VK.hunt;
  if (H && H !== H0) { floatText(VK.x, VK.y - 46, 'MALWARE MASUK DESA!', C.lb); beep(300, .15, 'sawtooth', .03); }
  let tx = VK.tx, ty = VK.ty, sp = 38;
  if (H) { tx = H.x + (VK.x < H.x ? -44 : 44); ty = H.y - 38; sp = 120; }
  else if (Math.hypot(tx - VK.x, ty - VK.y) < 2 && (VK.wait -= dt) <= 0) { vkPickSpot(); VK.wait = 2 + Math.random() * 4; }
  const dx = tx - VK.x, dy = ty - VK.y, d = Math.hypot(dx, dy);
  if (d > .5) { const st = Math.min(d, sp * dt); VK.x += dx / d * st; VK.y += dy / d * st; }
  if (H) VK.face = H.x < VK.x ? -1 : 1; else if (Math.abs(dx) > 1) VK.face = dx < 0 ? -1 : 1;
  if (Math.random() < .2) G.parts.push({ x: VK.x + (Math.random() - .5) * 22, y: VK.y + 8, vx: 0, vy: 12, life: .5, max: .5, col: Math.random() < .5 ? C.lb : C.c });
  if (!H || Math.hypot(H.x - VK.x, H.y - VK.y) > 90 || (VK.cd -= dt) > 0) return;
  VK.cd = 1.6; VK.cast = .45;
  const n = VK_TOOLS[VK.i++ % VK_TOOLS.length], prev = KD;
  KD = VK; KALI_FX[n](H); KD = prev; // efek skill memakai posisi naga desa
  floatText(VK.x, VK.y - 46, 'KALI · ' + SKILLS[n].name.toUpperCase(), SKILLS[n].col);
  beep(500 + (VK.i % 7) * 60, .06, 'triangle', .03);
}
const VK_LINES = [
  'Bob sudah pergi. Sekarang aku berjaga di desa ini, supaya tidak ada malware yang berani masuk.',
  'Malware di luar desa urusanmu, ROOT. Tapi kalau ada yang melewati batas desa, serahkan padaku.',
  'Lencana di dadamu masih terhubung denganku. Kalau kau butuh, aku selalu ada.',
  'Author bilang dia sedang menambal semua bug. Sambil menunggu, aku jalan-jalan saja di sini.',
];
function vkTalk() {
  VK.talk = true; VK.face = G.p.x < VK.x ? -1 : 1;
  const k = (G.flags.vkTalk || 0) % VK_LINES.length; G.flags.vkTalk = k + 1;
  dialog([{ who: 'Kali', text: VK_LINES[k] }], () => { VK.talk = false; });
}
function drawPortal(b, x, y) {
  const on = !G.flags.bobDown, t = G.t;
  b.save();
  b.fillStyle = 'rgba(20,8,40,.65)'; b.beginPath(); b.ellipse(x, y, 11, 5, 0, 0, Math.PI * 2); b.fill();
  for (let i = 0; i < 3; i++) {
    b.globalAlpha = on ? .9 - i * .2 : .35; b.strokeStyle = i ? C.vio : C.lvio; b.lineWidth = 1;
    b.beginPath(); b.ellipse(x, y - 1, Math.max(1, 10 - i * 3 + Math.sin(t * 3 + i)), Math.max(1, 4.5 - i * 1.3), 0, 0, Math.PI * 2); b.stroke();
  }
  if (on) for (let i = 0; i < 6; i++) {
    const a = t * 1.5 + i * 1.05, h = (t * 18 + i * 7) % 24;
    b.globalAlpha = 1 - h / 24; b.fillStyle = i % 2 ? C.lvio : C.vio; b.fillRect(Math.round(x + Math.cos(a) * 8), Math.round(y - 2 - h), 1, 2);
  }
  b.restore();
}

// ---------------- IKON PETA (minimap, peta besar, legenda) ----------------
const MICON = (() => {
  const pal = { k: C.k, w: C.w, o: C.o, y: C.y, r: C.r, g: C.lg, d: C.g, c: C.c, v: C.lvio, p: C.vio, s: C.lgr, b: C.br, n: C.skin, e: C.gr };
  const mk = rows => { const c = mkCanvas(rows[0].length, rows.length); pxMap(c.getContext('2d'), 0, 0, rows, pal); return c; };
  const up = ['....k....', '...kwk...', '...kwk...', '..kwwwk..', '..kwwwk..', '.kwwcwwk.', '.kwcccwk.', 'kwckkkcwk', 'kkk...kkk'];
  const flip = [...up].reverse(), side = up.map((_, i) => up.map(r => r[i]).join('')); // side: ujung panah di kiri
  return {
    dungeon: mk(['..kkkkk..', '.ksssssk.', 'kssooossk', 'ksoyyyosk', 'ksoywyosk', 'ksoyyyosk', 'ksoyyyosk', 'ksoyyyosk', 'kkkkkkkkk']),
    kiosk: mk(['kkkkkkk', 'kgggggk', 'kgkgggk', 'kggkkgk', 'kgggggk', 'kkkkkkk', '..kdk..', '.kkkkk.']),
    chest: mk(['.kkkkk.', 'kyyyyyk', 'kbbwbbk', 'kybbbyk', 'kkkkkkk']),
    box: mk(['.kkk.', 'ksssk', 'kyyyk', 'kykyk', 'kkkkk']),
    epic: mk(['.kkkkkkk.', 'kvvvvvvvk', 'kppwwwppk', 'kppwywppk', 'kvpppppvk', 'kkkkkkkkk']),
    epicOpen: mk(['.kkkkkkk.', 'keeeeeeek', 'kkkkkkkkk', 'keeeeeeek', 'keeeeeeek', 'kkkkkkkkk']),
    stair: mk(['kkkkkkkkk', 'kkkkkkkgk', 'kkkkkkggk', 'kkkkkgggk', 'kkkkggggk', 'kkkgggggk', 'kkggggggk', 'kkkkkkkkk']),
    boss: mk(['k.......k', 'krk...krk', 'krrkkkrrk', '.krrrrrk.', 'krkrrrkrk', 'krkkrkkrk', 'krrrrrrrk', '.krwrwrk.', '..kkkkk..']),
    npc: mk(['.kkk.', 'knnnk', 'knnnk', 'kccck', 'kccck', 'kkkkk']),
    mon: mk(['kkkk', 'krrk', 'krrk', 'kkkk']),
    patung: mk(['....k....', '...kck...', '..kcwck..', '.kccwcck.', '.kccwcck.', '..kcwck..', '...kck...', '..kkkkk..', '.ksssssk.', 'kkkkkkkkk']),
    patungOff: mk(['....k....', '...kek...', '..kesek..', '.keeseek.', '.keeseek.', '..kesek..', '...kek...', '..kkkkk..', '.keeeeek.', 'kkkkkkkkk']),
    home: mk(['....k....', '...kyk...', '..kyyyk..', '.kyyyyyk.', 'kyyyyyyyk', 'kkwwwwwkk', '.kwwbwwk.', '.kwwbwwk.', '.kkkkkkk.']),
    up: mk(up), down: mk(flip), left: mk(side), right: mk(side.map(r => [...r].reverse().join(''))),
  };
})();
// (x, y) = titik tengah ikon di kanvas; s = pembesaran
function mapIcon(g, name, x, y, s = 1) { const c = MICON[name]; g.drawImage(c, Math.round(x - c.width * s / 2), Math.round(y - c.height * s / 2), c.width * s, c.height * s); }
const legIcon = name => `<img src="${MICON[name].toDataURL()}" width="${MICON[name].width * 2}" height="${MICON[name].height * 2}" alt="">`;

// ---------------- PETA BESAR ----------------
function openMap() {
  if (W.takhta) return toast(W.dev ? 'Ruang Developer' : 'Ruang Takhta', 'Keluar dulu untuk membuka peta.', 1500);
  if (W.home) return toast('Ini rumahmu', 'Keluar dulu untuk membuka peta.', 1500);
  G.mode = 'map'; $('bigmap').hidden = false;
  petaTutup();
  if (G.dun && W.arena) return toast('Ruang Root', 'Tidak ada peta di sini. Fokus pada lawanmu.', 1800);
  if (G.dun) return openDungeonMap();
  $('bigmap').querySelector('.maphead').firstChild.textContent = 'PETA CYBERWORLD ';
  petaBuka(gambarPeta, MK);
}
// k = pixel per petak sesuai zoom. Kanvasnya sudah digeser petaGambar() (js/peta.js), jadi posisi di sini tetap petak * k
function gambarPeta(g, k) {
  const PW = MW * k, PH = MH * k;
  g.drawImage(W.mini, 0, 0, PW, PH);
  // batas antar-region: garis putus-putus tipis
  g.fillStyle = 'rgba(244,244,244,.55)';
  for (let y = 1; y < MH - 2; y++) for (let x = 1; x < MW - 2; x++) {
    const r = W.reg[idx(x, y)];
    if (r !== W.reg[idx(x + 1, y)]) g.fillRect((x + 1) * k - 1, y * k, 1, 2);
    if (r !== W.reg[idx(x, y + 1)]) g.fillRect(x * k, (y + 1) * k - 1, 2, 1);
  }
  // penempatan label anti-tumpuk: setiap label mencoba beberapa posisi, dipilih yang tidak menabrak label/penanda lain
  const placed = [], px = G.p.x / TS * k, py = G.p.y / TS * k;
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const outside = r => r.x < 2 || r.y < 2 || r.x + r.w > PW - 2 || r.y + r.h > PH - 2;
  const cost = r => (outside(r) ? 1e6 : 0) + placed.reduce((s, p) => s + (overlap(r, p) ? 1 : 0), 0);
  const pick = cands => { let best = cands[0], bc = Infinity; for (const r of cands) { const s = cost(r); if (s === 0) return r; if (s < bc) { bc = s; best = r; } } return best; };
  // penanda titik ikut jadi penghalang, supaya teks tidak menutupi titik dungeon/checkpoint/kamu
  for (const D of W.dungeons) placed.push({ x: D.x * k - 8, y: D.y * k - 8, w: 20, h: 20 });
  for (const kq of W.kiosks) placed.push({ x: kq.x * k - 6, y: kq.y * k - 7, w: 16, h: 18 });
  const marks = [['npc', TK ? TK.x / TS : STALL.x + .5, TK ? TK.y / TS - .5 : STALL.y + .5]]; if (HOME.x != null) marks.push(['home', HOME.x + 1.5, HOME.y + 1]);
  for (const [, x, y] of marks) placed.push({ x: x * k - 10, y: y * k - 10, w: 20, h: 20 });
  for (const q of PATUNG) placed.push({ x: q.px * k - 10, y: q.py * k - 12, w: 20, h: 24 });
  placed.push({ x: px - 11, y: py - 11, w: 22, h: 22 });
  const labels = [];
  g.font = '10px "Press Start 2P", monospace';
  REGIONS.forEach((r, i) => {
    const [x, y] = (W.label && W.label[i]) || W.centers[i], w = g.measureText(r.name).width + 12, cands = [];
    for (const dy of [0, -16, 16, -32, 32, -48, 48, -64, 64]) for (const dx of [0, -40, 40]) cands.push({ x: x * k - w / 2 + dx, y: y * k - 14 + dy, w, h: 30 });
    const R = pick(cands); placed.push(R); labels.push(() => {
      g.textAlign = 'center'; const cx = R.x + R.w / 2;
      g.fillStyle = '#000a'; g.fillRect(R.x, R.y, R.w, R.h);
      g.font = '10px "Press Start 2P", monospace'; g.fillStyle = r.col; g.fillText(r.name, cx, R.y + 14);
      g.fillStyle = '#ffcd75'; g.font = '8px "Press Start 2P", monospace'; g.fillText(r.lv, cx, R.y + 26);
    });
  });
  g.font = '7px "Press Start 2P", monospace';
  for (const D of W.dungeons) {
    const x = (D.x + .5) * k, y = (D.y + .5) * k, w = g.measureText(D.name).width + 6, h = 11, cands = [
      { x: x - w / 2, y: y + 11 }, { x: x - w / 2, y: y - 11 - h }, { x: x + 12, y: y - h / 2 }, { x: x - 12 - w, y: y - h / 2 },
      { x: x + 12, y: y + 11 }, { x: x - 12 - w, y: y + 11 }, { x: x + 12, y: y - 11 - h }, { x: x - 12 - w, y: y - 11 - h },
      { x: x - w / 2, y: y + 24 }, { x: x - w / 2, y: y - 24 - h }, { x: x - w / 2, y: y + 37 }, { x: x - w / 2, y: y - 37 - h }];
    const R = pick(cands.map(p => ({ ...p, w, h }))); placed.push(R); labels.push(() => {
      g.textAlign = 'left'; g.font = '7px "Press Start 2P", monospace';
      g.fillStyle = '#000a'; g.fillRect(R.x, R.y, R.w, R.h);
      g.fillStyle = C.o; g.fillText(D.name, R.x + 3, R.y + 9);
    });
  }
  labels.forEach(f => f());
  g.textAlign = 'center';
  for (const kq of W.kiosks) mapIcon(g, 'kiosk', (kq.x + .5) * k, (kq.y + .5) * k, 2);
  for (const D of W.dungeons) mapIcon(g, 'dungeon', (D.x + .5) * k, (D.y + .5) * k, 2);
  for (const [n, x, y] of marks) mapIcon(g, n, x * k, y * k, 2);
  EXT.emit('map', g, k); // peta besar overworld: posisi = petak * k
  mapIcon(g, G.p.dir, px, py, 2);
  if (PETA.ulang) return;
  $('legend').innerHTML = REGIONS.map(r => `<span><i style="background:${r.col}"></i>${r.name} <span style="color:#94b0c2">${r.lv}</span></span>`).join('') +
    `<span>${legIcon('kiosk')}Checkpoint</span><span>${legIcon('dungeon')}Dungeon</span>${HOME.x != null ? `<span>${legIcon('home')}Rumahmu</span>` : ''}<span>${legIcon('npc')}Mandor Make</span><span>${legIcon('up')}Kamu</span>`;
}
function openDungeonMap() {
  $('bigmap').querySelector('.maphead').firstChild.textContent = 'PETA ' + G.dun.name.toUpperCase() + ' ';
  petaBuka(gambarPetaDungeon, 8);
}
function gambarPetaDungeon(g, k) {
  g.drawImage(W.mini, 0, 0, MW * k, MH * k);
  const ic = (name, x, y) => mapIcon(g, name, x * k, y * k, 2);
  ic('stair', W.stair[0] + .5, W.stair[1] + .5);
  for (const ch of W.chests) if (!ch.epic && !ch.opened) ic('chest', ch.x + .5, ch.y + .5);
  for (const bx of W.boxes) if (!bx.opened) ic('box', bx.x + .5, bx.y + .5);
  const e = W.epic; ic(e.opened ? 'epicOpen' : 'epic', e.x + .5, e.y + .5);
  if (!W.boss.dead) ic('boss', W.boss.x / TS, W.boss.y / TS);
  ic(G.p.dir, G.p.x / TS, G.p.y / TS);
  if (PETA.ulang) return;
  const st = G.dun, ep = lootTaken(st.id, 'epic') ? `kosong · ${mmss(epicLeft(st.id))}` : 'tersedia', bs = W.boss.dead ? (bossDown(st.id) ? `kembali ${mmss(bossLeft(st.id))}` : 'segera kembali') : 'berjaga';
  $('legend').innerHTML = `<span>${legIcon('stair')}Tangga naik</span><span>${legIcon('chest')}Peti</span><span>${legIcon('box')}Locked Box</span>` +
    `<span>${legIcon('epic')}Kotak Epic: ${ep}</span><span>${legIcon('boss')}${MON[W.theme.boss].name}: ${bs}</span><span>${legIcon('up')}Kamu</span>`;
}
// perisai kecil di lengan kiri karakter; redup & berkedip selama cooldown
function drawShieldOn(b, cx, cy, bob) {
  const p = G.p, ic = SPR.item[ARMOR[G.equip.shield].icon], off = { down: [-14, -15], up: [3, -15], right: [-11, -15], left: [-1, -15] }[p.dir];
  b.globalAlpha = G.shieldCd > 0 ? (Math.floor(G.t * 6) % 2 ? .35 : .55) : 1;
  b.drawImage(ic, Math.round(p.x + off[0] - cx), Math.round(p.y + off[1] + bob - cy), 12, 12);
  b.globalAlpha = 1;
}
function closeMap() { $('bigmap').hidden = true; petaTutup(); G.mode = 'play'; }

// ---------------- UPDATE ----------------
function blocked(x, y) { const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (!inb(tx, ty)) return true; return W.solid[idx(tx, ty)] === 1; }
function hitP(x, y) { return blocked(x - 4, y - 3) || blocked(x + 4, y - 3) || blocked(x - 4, y + 1) || blocked(x + 4, y + 1); }
function hitM(x, y) { return blocked(x - 3, y - 2) || blocked(x + 3, y - 2) || blocked(x - 3, y + 1) || blocked(x + 3, y + 1); }
function tryMove(e, dx, dy, hit) { if (!hit(e.x + dx, e.y + dy)) { e.x += dx; e.y += dy; return true; } return false; }

function movePlayer(dt) {
  const p = G.p; let ix = 0, iy = 0;
  if (down('ArrowLeft', 'KeyA')) ix--; if (down('ArrowRight', 'KeyD')) ix++;
  if (down('ArrowUp', 'KeyW')) iy--; if (down('ArrowDown', 'KeyS')) iy++;
  if (G.ps.balik > 0) { ix = -ix; iy = -iy; } // remap tombol (bob.js)
  const run = down('ShiftLeft', 'ShiftRight'), sp = (run ? 108 : 68) * (G.ps.frost > 0 ? .5 : G.ps.web > 0 ? .55 : 1) * (1 + masakBuff('lari'));
  if (p.roll) { // dodge roll: meluncur cepat, kebal sesaat
    const R = p.roll; R.t += dt;
    const v = 260 * (1 - R.t / R.dur * .55) * dt; tryMove(p, R.dx * v, 0, hitP); tryMove(p, 0, R.dy * v, hitP);
    R.trail.push([p.x, p.y]); if (R.trail.length > 5) R.trail.shift();
    if (Math.random() < .6) G.parts.push({ x: p.x + (Math.random() - .5) * 6, y: p.y, vx: -R.dx * 20, vy: -6, life: .35, max: .35, col: C.lgr });
    p.moving = true; p.anim += dt * 2.5;
    if (R.t >= R.dur) p.roll = null;
    ix = iy = 0;
  } else if (ix || iy) {
    const keep = (p.dir === 'left' && ix < 0) || (p.dir === 'right' && ix > 0) || (p.dir === 'up' && iy < 0) || (p.dir === 'down' && iy > 0);
    if (!(p.aimT > 0) && !(ix && iy && keep)) p.dir = ix ? (ix < 0 ? 'left' : 'right') : (iy < 0 ? 'up' : 'down');
    const l = Math.hypot(ix, iy); ix /= l; iy /= l;
    tryMove(p, ix * sp * dt, 0, hitP); tryMove(p, 0, iy * sp * dt, hitP);
    p.moving = true; p.anim += dt * (run ? 1.5 : 1);
  } else if (!p.roll) { p.moving = false; p.anim = 0; }
  if (p.inv > 0) p.inv -= dt;
  if (p.atkT > 0) p.atkT -= dt;
  if (p.use && (p.use.t += dt) >= p.use.dur) p.use = null;
  if (p.aimT > 0) p.aimT -= dt;
}

function dodge() {
  const p = G.p; if (p.roll || (G.cds['@dodge'] || 0) > 0) return;
  let ix = (down('ArrowRight', 'KeyD') ? 1 : 0) - (down('ArrowLeft', 'KeyA') ? 1 : 0), iy = (down('ArrowDown', 'KeyS') ? 1 : 0) - (down('ArrowUp', 'KeyW') ? 1 : 0);
  if (G.ps.balik > 0) { ix = -ix; iy = -iy; }
  if (!ix && !iy) [ix, iy] = DIRV[p.dir];
  const l = Math.hypot(ix, iy); p.roll = { t: 0, dur: .3, dx: ix / l, dy: iy / l, trail: [] };
  G.cds['@dodge'] = 1.2; fragGuling(); beep(520, .06, 'triangle', .03); setTimeout(() => beep(380, .06, 'triangle', .02), 60);
  burst(p.x, p.y - 2, [C.lgr, C.w], 8, 40);
}
function combat(dt) {
  for (const k in G.cds) if (G.cds[k] > 0) G.cds[k] -= dt;
  const nl = findLock();
  if (nl && nl !== G.lock) { G.lockT = 0; beep(1200, .03, 'square', .015); }
  G.lock = nl; G.lockT = (G.lockT || 0) + dt;
  // klik kiri memakai item yang dipegang. Item serang bisa ditahan, item bertahan sekali klik.
  const held = G.hot[G.sel], hg = held && GEAR[held];
  if (hg && !G.place && G.ps.shock <= 0 && (hg.type !== 'bertahan' && !hg.once ? down('Mouse0') : G.press)) useGear(held);
  G.press = false;
  for (const bm of G.bombs) {
    bm.t += dt; if (bm.t < bm.dur) continue;
    bm.done = true; const s = bm.s;
    boom(bm.x1, bm.y1, s.rad, s.col); cutDecos(bm.x1, bm.y1, s.rad, 0, 0);
    for (const m of liveMons()) if (Math.hypot(m.x - bm.x1, m.y - 7 - bm.y1) < s.rad) { if (s.scan) m.scan = s.scan; hurt(m, s.dmg, bm.n); }
    G.shake = .2; beep(120, .25, 'sawtooth', .05);
  }
  G.bombs = G.bombs.filter(b => !b.done);
  if (G.shield > 0) G.shield -= dt;
  { const sb = setBonus(); if (sb && sb.pas === 'regen' && G.hp > 0 && G.hp < maxHP()) G.hp = Math.min(maxHP(), G.hp + maxHP() * .01 * dt); } // pasif REGEN Set Quantum
  if (G.shieldCd > 0 && (G.shieldCd -= dt) <= 0 && G.equip.shield) { floatText(G.p.x, G.p.y - 42, 'SHIELD SIAP', C.c); beep(1000, .05, 'square', .02); }
  G.sinceHit += dt;
  if (G.stealth > 0) G.stealth -= dt;
  G.cpu = Math.min(maxCPU(), G.cpu + 5 * (1 + masakBuff('cpu')) * dt);
  if (G.sinceHit > 5) G.hp = Math.min(maxHP(), G.hp + 2 * dt);
  const ms = liveMons();
  for (const s of G.shots) {
    const step = Math.hypot(s.vx, s.vy) * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.left -= step;
    if (s.wave != null) cutDecos(s.x, s.y + 4, 14, s.vx / 260, s.vy / 260);
    if (blocked(s.x, s.y + 6)) { s.left = 0; burst(s.x, s.y, [s.col], 4, 30); continue; }
    for (const m of ms) {
      if (m.dead) continue;
      const h = hitH(m);
      if (s.hits && s.hits.includes(m)) continue; // panah tembus tidak mengenai malware yang sama dua kali
      if (Math.abs(m.x - s.x) < h * .4 + 2 && Math.abs(m.y - h * .4 - s.y) < h * .45 + 2) {
        const ok = hurt(m, s.dmg, s.tool, s.crit, s.noKb); burst(s.x, s.y, [s.col, C.w], 5, 40);
        if (ok && s.crit && s.tier) { floatText(m.x, m.y - h - 8, 'CRITICAL!', TIERS[s.tier].col); G.shake = Math.max(G.shake, .1); }
        if (ok && s.cpuHit) { G.cpu = Math.min(maxCPU(), G.cpu + s.cpuHit); floatText(G.p.x + 10, G.p.y - 30, `+${s.cpuHit} CPU`, C.c); }
        if (s.pierce > 0) { s.pierce--; s.hits.push(m); } else s.left = 0;
        break;
      }
    }
  }
  G.shots = G.shots.filter(s => s.left > 0);
  // peluru musuh (serangan mini boss)
  for (const s of G.eshots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
    if (blocked(s.x, s.y + 6)) { s.life = 0; burst(s.x, s.y, [s.col], 4, 30); continue; }
    if (Math.abs(s.x - G.p.x) < 6 && Math.abs(s.y - (G.p.y - 7)) < 8) { s.life = 0; burst(s.x, s.y, [s.col, C.w], 6, 40); if (!fragPantul(s)) damagePlayer(s.dmg); }
    else if (JF && !JF.out && Math.abs(s.x - JF.x) < 6 && Math.abs(s.y - (JF.y - 7)) < 8) { s.life = 0; damageJohn(s.dmg); }
  }
  G.eshots = G.eshots.filter(s => s.life > 0);
}

function updMonsters(dt) {
  const p = G.p;
  for (const m of W.mons) {
    if (m.dead) {
      if (m.minion) continue;
      m.respawn -= dt;
      if (m.respawn <= 0 && Math.hypot(p.x - m.hx, p.y - m.hy) > 260) { m.dead = false; m.hp = m.maxhp; m.x = m.hx; m.y = m.hy; m.stun = 0; m.scan = 0; }
      continue;
    }
    if (m.dying) continue;
    m.anim += dt; if (m.hit > 0) m.hit -= dt; if (m.scan > 0) m.scan -= dt; if (m.cd > 0) m.cd -= dt;
    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy);
    if (d > 420) continue;
    if (G.flags.john && !m.disguised && d < 85 && !G.flags['seen_' + m.type]) { G.flags['seen_' + m.type] = true; johnClue(CLUES.mon[m.type]); return; }
    if (m.type === 'warden') { updWarden(m, dt); continue; }
    if (MON[m.type].mini) { updBoss(m, dt); continue; }
    if (m.disguised) { if (d < 26) revealTrojan(m); continue; }
    if (m.stun > 0) { m.stun -= dt; continue; }
    const def = MON[m.type];
    if (def.jauh) { updJauh(m, dt); continue; } // musuh jarak jauh (jarakjauh.js)
    const nb = cuBonus(m), near = G.stealth <= 0 && Math.hypot(m.x - m.hx, m.y - m.hy) < 170, lihat = near && d < (nb > 1 ? 90 : 72);
    if (m.call > 0) m.call -= dt;
    const aggro = lihat || (m.call > 0 && G.stealth <= 0 && d < 300 && Math.hypot(m.x - m.hx, m.y - m.hy) < 260); // m.call: dipanggil Botnet Bug lain
    let tx, ty, sp = def.spd * slowK(m);
    if (aggro && G.flags.john) G.dangerT = 0;
    if (m.jAggro > 0) m.jAggro -= dt;
    if (gayaMusuh(m, dt, d, lihat)) continue; // gaya serang khas (musuh.js)
    const jx = JF && !JF.out ? JF.x - m.x : 0, jy = JF && !JF.out ? JF.y - m.y : 0, jd = Math.hypot(jx, jy);
    if (aggro) { tx = dx / d; ty = dy / d; sp *= 1.25; if (d < 10) { tx = 0; ty = 0; } }
    else if (m.jAggro > 0 && jd > 0 && jd < 120) { tx = jx / jd; ty = jy / jd; sp *= 1.15; if (jd < 10) { tx = 0; ty = 0; } } // balas mengejar John
    else {
      m.t -= dt;
      if (m.t <= 0) {
        m.t = 1 + Math.random() * 2.5;
        const hd = Math.hypot(m.hx - m.x, m.hy - m.y);
        if (hd > 80) { m.wx = (m.hx - m.x) / hd; m.wy = (m.hy - m.y) / hd; }
        else if (Math.random() < .4) { m.wx = 0; m.wy = 0; }
        else { const a = Math.random() * Math.PI * 2; m.wx = Math.cos(a); m.wy = Math.sin(a); }
      }
      tx = m.wx; ty = m.wy; sp *= .55;
    }
    if (tx || ty) {
      if (!tryMove(m, tx * sp * dt, 0, hitM)) m.wx = -m.wx;
      if (!tryMove(m, 0, ty * sp * dt, hitM)) m.wy = -m.wy;
      if (Math.abs(tx) > .1) m.face = tx < 0 ? -1 : 1;
    }
    const reach = def.sz > 16 ? 18 : 13;
    if (d < reach && m.cd <= 0 && G.stealth <= 0) { const h0 = G.hp; m.cd = 1.1; damagePlayer(Math.round((4 + m.lv * 2) * (def.dm || 1) * nb), m); if (m.type === 'golem' && G.hp < h0 && G.mode === 'play') kunciSlot(m); }
    else if (jd > 0 && jd < reach && m.cd <= 0) { m.cd = 1.1; damageJohn(Math.round((4 + m.lv * 2) * (def.dm || 1)), m); }
  }
  if (W.mons.some(m => m.minion && m.dead)) W.mons = W.mons.filter(m => !(m.minion && m.dead)); // minion boss tidak respawn
}

function updRegion(dt) {
  if (G.dun) { G.dark += (W.theme.dark - G.dark) * Math.min(1, dt * 2); return; }
  const tx = Math.floor(G.p.x / TS), ty = Math.floor(G.p.y / TS);
  const r = W.reg[idx(tx, ty)];
  if (r !== G.region) {
    if (r !== G.regPend) { G.regPend = r; G.regT = 0; }
    G.regT += dt;
    if (G.regT > .35 || G.region < 0) {
      G.region = r; G.regT = 0; const R = REGIONS[r];
      EXT.emit('region', r);
      banner(R.name.toUpperCase(), R.lv + ' · ' + R.sub, R.col);
      $('regName').textContent = R.name; $('regName').style.color = R.col; $('regLv').textContent = R.lv;
    }
  } else G.regPend = r;
  const tgt = G.region >= 0 ? REGIONS[G.region].dark : 0;
  G.dark += (tgt - G.dark) * Math.min(1, dt * 2);
}

const PART_DEF = [
  { col: [C.lg, C.y], n: 5, vy: -4, life: 3, blink: true },
  { col: [C.c, C.lb, C.w], n: 10, vy: -10, life: 2.5 },
  { col: [C.lvio, C.vio, C.c], n: 10, vy: -2, life: 1.6, blink: true },
  { col: ['#6b8250', '#9fd8c8'], n: 8, vy: -6, life: 2.4, fog: true },
  { col: [C.o, C.y, C.r], n: 14, vy: -16, life: 2 },
  { col: [C.y, '#ffe6a8'], n: 6, vy: -5, life: 2.8, blink: true },
  { col: [C.lg, '#f2a0b8', C.y], n: 6, vy: -4, life: 3, blink: true },
];
function updParticles(dt) {
  const def = PART_DEF[G.dun ? W.theme.region : Math.max(0, G.region)];
  if (!W.home && G.parts.length < 120 && Math.random() < def.n * dt) {
    G.parts.push({
      x: G.cam.x + Math.random() * VW, y: G.cam.y + Math.random() * VH, vx: (Math.random() - .5) * 6, vy: def.vy * (.5 + Math.random()),
      life: def.life, max: def.life, col: def.col[Math.random() * def.col.length | 0], blink: def.blink, fog: def.fog && Math.random() < .3,
    });
  }
  for (const q of G.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; if (q.g) movePart(q, dt); if (q.drag) { q.vx *= .9; q.vy *= .9; } }
  G.parts = G.parts.filter(q => q.life > 0);
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter(f => f.t < f.dur);
  if (G.domeT > 0) G.domeT -= dt;
  for (const t of G.texts) { if (t.num) { t.vy += 210 * dt; t.x += t.vx * dt; t.y += t.vy * dt; if (t.y > t.y0 + 4 && t.vy > 0) { t.y = t.y0 + 4; t.vy *= -.45; } } else t.y -= 22 * dt; t.life -= dt; }
  G.texts = G.texts.filter(t => t.life > 0);
}

function update(dt) {
  if (G.mode === 'pause') return; // menu pause: seluruh dunia (termasuk G.t dan G.playT) berhenti
  G.t += dt;
  if (G.mode !== 'title') G.playT += dt; // waktu main: dipakai timer 15 menit dungeon
  if (G.mode === 'play' && G.cine) updCine(dt); // intro boss: dunia berhenti sebentar
  else if (G.mode === 'play') { movePlayer(dt); combat(dt); updAnims(dt); updMonsters(dt); updStatus(dt); updHazards(dt); updJohn(dt); updKali(dt); updVK(dt); updDebris(dt); updHarv(dt); updHome(dt); updRegion(dt); if (G.dun) updDungeon(dt); }
  else if (G.mode === 'dialog') updDialog(dt);
  else if (G.mode === 'clue') updClue(dt);
  else if (G.mode === 'crash') { G.crashT -= dt; if (G.crashT <= 0) respawnPlayer(); }
  if (G.mode !== 'title') { updFarm(dt); updParticles(dt); updateBars(); }
  if (G.shake > 0) G.shake -= dt;
  if (G.bars > 0) G.bars -= dt;
  G.zk += (G.zt - G.zk) * Math.min(1, dt * 4);
  const fo = G.cine ? G.cine.m : G.p, tx = fo.x - VW / 2, ty = fo.y - 8 - VH / 2;
  G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 8); G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 8);
  G.cam.x = Math.max(0, Math.min(MW * TS - VW, G.cam.x)); G.cam.y = Math.max(0, Math.min(MH * TS - VH, G.cam.y));
  EXT.emit('update', dt);
}

// ---------------- RENDER ----------------
function shadow(x, y, w) { bctx.fillStyle = 'rgba(10,6,20,.28)'; bctx.fillRect(x - w / 2, y - 1, w, 2); bctx.fillRect(x - w / 2 + 1, y - 2, w - 2, 4); }
// ---- item yang dipegang karakter + animasi pemakaiannya ----
function heldAim() { const p = G.p; return (p.aimT > 0 || p.use) && p.aim ? p.aim : DIRV[p.dir]; }
function drawHeld(b, cx, cy, bob) {
  const p = G.p, n = G.hot[G.sel], g = n && GEAR[n];
  if (!g || !hasGear(n)) return;
  const u = p.use && p.use.n === n ? p.use : null, k = u ? u.t / u.dur : 0;
  const [dx, dy] = heldAim(), a = Math.atan2(dy, dx);
  let hx = p.x + dx * 9, hy = p.y - 9 + bob + dy * 4, rot = 0, sz = 12, px = 8, py = 8, img = SPR.item[g.icon];
  switch (g.kind) {
    case 'slash': // pedang: diayun dari satu sisi ke sisi lain
      hx = p.x + dx * 7 + (dy && !dx ? 7 : 0); rot = a + Math.PI / 4 + (u ? -1.4 + 2.8 * k : -.7); px = 2; py = 13; sz = 16; break;
    case 'proj':
      if (g.arrow) { rot = a; px = 5; py = 7; sz = 16; if (u && k < .5) { hx -= dx * 2; hy -= dy * 2; } } // busur ditarik
      else if (u) { hy -= 1; } // ping: pinger sedikit diangkat
      break;
    case 'farm': if (g.job === 'hoe' || g.job === 'dig') { hx = p.x + dx * 7 + (dy && !dx ? 7 : 0); rot = a + Math.PI / 4 + (u ? -1.4 + 2.2 * k : -.7); px = 2; py = 13; sz = 16; } else if (u) { hx += dx * 4; rot = g.job === 'water' ? (dx < 0 ? -.6 : .6) : 0; } break;
    case 'throw': if (u && k < .7) return; break; // bom sudah dilempar
    case 'shield': hx = p.x + dx * 10; hy = p.y - 9 + bob + dy * 4; sz = G.shield > 0 ? 16 : 12; break;
    case 'heal': if (u) { hx = p.x; hy = p.y - 36 - Math.sin(k * Math.PI) * 3; sz = 16; } else sz = 10; break;
  }
  const sc = sz / 16;
  b.save(); b.translate(Math.round(hx - cx), Math.round(hy - cy)); b.rotate(rot);
  b.drawImage(img, Math.round(-px * sc), Math.round(-py * sc), sz, sz); b.restore();
  if (n === 'ping' && u) { b.fillStyle = C.c; b.fillRect(Math.round(hx + dx * 6 - cx) - 1, Math.round(hy - 4 + dy * 6 - cy) - 1, 3, 3); }
}
// tanda hasil scan nmap: kotak bidik di sekitar box & trojan
function drawScanMarks(b, cx, cy) {
  if (!G.scanned.length || G.t > G.scanUntil) return;
  const fade = Math.min(1, G.scanUntil - G.t), blink = Math.floor(G.t * 4) % 2;
  b.globalAlpha = fade;
  for (const sc of G.scanned) {
    const tr = sc.kind === 'trojan', r = sc.ref;
    if (tr ? !r.disguised : r.opened) continue;
    const x = Math.round((tr ? r.tx * TS + 8 : r.x * TS + 8) - cx), y = Math.round((tr ? r.ty * TS + 8 : r.y * TS + 8) - cy);
    const col = tr ? (blink ? C.r : C.o) : C.lg, R = (xx, yy, w, h) => { b.fillStyle = col; b.fillRect(x + xx, y + yy, w, h); };
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { R(sx < 0 ? -11 : 8, sy < 0 ? -11 : 10, 3, 1); R(sx < 0 ? -11 : 10, sy < 0 ? -11 : 8, 1, 3); }
  }
  b.globalAlpha = 1;
}
// ---------------- POHON & DEKORASI ----------------
// Badan yang harus tetap terlihat walau di balik daun: pemain, John, monster di dekat pemain, dan peluru musuh.
function hiddenBodies() {
  const p = G.p, H = [[p.x, p.y, 7, 26]];
  if (JF) H.push([JF.x, JF.y, 7, 26]);
  for (const m of W.mons) {
    if (m.dead || m.disguised || (m.type === 'shade' && !(m.scan > 0)) || Math.hypot(m.x - p.x, m.y - p.y) > 140) continue; // Rootkit Shade tetap tersembunyi
    H.push([m.x, m.y, MON[m.type].sz / 2, MON[m.type].sz]);
  }
  for (const s of G.eshots) H.push([s.x, s.y, 3, 4]);
  return H;
}
// Naikkan / turunkan o.fade halus. (cx, cy, rx, ry) = elips daun di dunia, by = dasar batang.
function fadeTree(o, cx, cy, rx, ry, by, hid) {
  let t = 0;
  for (const [x, y, hw, h] of hid) {
    if (y + .5 >= by) continue; // di depan batang: tidak tertutup daun
    const nx = Math.max(x - hw, Math.min(cx, x + hw)), ny = Math.max(y - h, Math.min(cy, y));
    if (((nx - cx) / rx) ** 2 + ((ny - cy) / ry) ** 2 < 1) { t = 1; break; }
  }
  const dt = Math.min(.1, Math.max(0, G.t - (o.ft == null ? G.t - .1 : o.ft))); o.ft = G.t;
  const f = o.fade || 0; o.fade = f < t ? Math.min(t, f + dt * 6) : Math.max(t, f - dt * 5);
}
function pushTree(L, b, o, bx, by, cx, cy, hid) {
  const { trunk, crown } = SPR.tree[o.v]; fadeTree(o, bx, by - 40, 21, 21, by, hid);
  const x = Math.round(bx - trunk.width / 2 - cx), y = Math.round(by - trunk.height - cy), sway = o.shk > G.t ? Math.round(Math.sin((o.shk - G.t) * 60) * 2) : Math.sin(G.t * .9 + o.x * .7 + o.y * .4) > .55 ? 1 : 0;
  L.push({ y: by, f: () => { b.drawImage(trunk, x, y); if (o.fade > .01) b.globalAlpha = 1 - .65 * o.fade; b.drawImage(crown, x + sway, y); b.globalAlpha = 1; } });
}
const DECO_SOFT = { bush: 1, bushf: 1, bushb: 1, tall: 1, reed: 1, sreed: 1, flower: 1 }, DECO_LIT = { gmush: ['cyan', 'vio'], lamp: ['yel'] };
// ---- Fisika sederhana: semak & rumput terpotong pedang, peti kayu & pot pecah, lalu muncul lagi setelah 15 detik ----
const REGROW = 15, DEBRIS = [], CUTS = [];
const CHIP = { daun: [LEAF[0][1], LEAF[0][2], LEAF[0][3], LEAF[0][4]], kayu: PLANK.slice(1), pot: ['#8a4530', '#b5623e', '#d8845c', LEAF[0][3]] };
function cutDecos(x, y, r, dx, dy) {
  if (W.decoAt) for (let ty = Math.floor((y - r) / TS) - 1; ty <= Math.floor((y + r) / TS) + 1; ty++) for (let tx = Math.floor((x - r) / TS) - 1; tx <= Math.floor((x + r) / TS) + 1; tx++) {
    if (!inb(tx, ty)) continue;
    for (const d of W.decoAt.get(idx(tx, ty)) || []) if (DECO_CUT[d.k] && !(d.cut > G.t) && Math.hypot(d.x - x, d.y - 7 - y) < r) cutOne(d, dx, dy);
  }
  for (const o of W.objects) if (o.type === 'tree' && !isCut(o) && !(o.shk > G.t) && Math.hypot(o.x * TS + 8 - x, (o.y + 1) * TS - 12 - y) < r) { // batang pohon: bergetar & menjatuhkan daun
    o.shk = G.t + .35; const bx = o.x * TS + 8, by = (o.y + 1) * TS; beep(150, .05, 'triangle', .03);
    for (let i = 0; i < 7; i++) addPart({ x: bx + (Math.random() - .5) * 34, y: by - 26 - Math.random() * 24, vx: (Math.random() - .5) * 18, vy: 0, g: 60, fl: by - 2 + Math.random() * 6, life: 1.1, col: LEAF[o.v][1 + (Math.random() * 4 | 0)], s: 2 });
  }
}
function cutOne(d, dx, dy) {
  const kind = DECO_CUT[d.k], S0 = SPR.deco[d.k], img = S0[d.v % S0.length], w = img.width, h = img.height, cut = Math.round(h * .55), hw = w >> 1;
  d.cut = G.t + REGROW; CUTS.push(d); cutFiber(d); if (d.k === 'crate') W.solid[idx(d.tx, d.ty)] = 0;
  const piece = (sx, sy, sw, sh, vx, vy, vz) => { if (DEBRIS.length < 70) DEBRIS.push({ img, sx, sy, sw, sh, x: d.x - w / 2 + sx + sw / 2, y: d.y, z: h - sy - sh / 2, vx, vy, vz, a: 0, va: (Math.random() - .5) * 14 + dx * 5, t: 0 }); };
  const f = () => 34 + Math.random() * 34, n = () => (Math.random() - .5) * 34;
  piece(0, 0, hw, cut, dx * f() - 16 + n() * .4, dy * f() * .7 + n() * .3, 75 + Math.random() * 45); piece(hw, 0, w - hw, cut, dx * f() + 16 + n() * .4, dy * f() * .7 + n() * .3, 75 + Math.random() * 45);
  if (kind === 'daun') DEBRIS.push({ img, sx: 0, sy: cut, sw: w, sh: h - cut, x: d.x, y: d.y, stub: true, t: 0 }); // pangkal layu di tempat
  else { piece(0, cut, hw, h - cut, dx * f() * .5 - 20, n(), 40 + Math.random() * 30); piece(hw, cut, w - hw, h - cut, dx * f() * .5 + 20, n(), 40 + Math.random() * 30); }
  const cs = kind === 'daun' ? CHIP.daun : CHIP[kind], N = w > 26 ? 14 : 9;
  for (let i = 0; i < N; i++) addPart({ x: d.x + (Math.random() - .5) * w * .8, y: d.y - 4 - Math.random() * h * .7, vx: dx * 40 + (Math.random() - .5) * 70, vy: dy * 20 - 30 - Math.random() * 50, g: 210, fl: d.y + Math.random() * 6, life: .6 + Math.random() * .5, col: cs[Math.random() * cs.length | 0], s: Math.random() < .5 ? 2 : 1 });
  beep(kind === 'daun' ? 320 + Math.random() * 120 : 130, .05, kind === 'daun' ? 'sawtooth' : 'square', .02);
}
function updDebris(dt) {
  for (const q of DEBRIS) {
    q.t += dt; if (q.stub) continue;
    q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 330 * dt; q.a += q.va * dt;
    const fl = Math.min(q.sw, q.sh) * .4; if (q.z < fl) { q.z = fl; q.vz = q.vz < -40 ? -q.vz * .35 : 0; q.vx *= .55; q.vy *= .55; q.va *= .4; }
  }
  for (let i = DEBRIS.length - 1; i >= 0; i--) if (DEBRIS[i].t > (DEBRIS[i].stub ? .4 : 1.2)) DEBRIS.splice(i, 1);
  for (let i = CUTS.length - 1; i >= 0; i--) { // tumbuh lagi; peti kayu menunggu petaknya kosong
    const d = CUTS[i]; if (d.cut > G.t) continue;
    if (d.k === 'crate') { const on = e => e && !e.dead && Math.abs(e.x - d.tx * TS - 8) < 16 && Math.abs(e.y - d.ty * TS - 10) < 16; if (on(G.p) || on(JF) || W.mons.some(on)) { d.cut = G.t + 1; continue; } W.solid[idx(d.tx, d.ty)] = 1; }
    CUTS.splice(i, 1);
  }
}
function drawDebris(L, b, cx, cy) {
  for (const q of DEBRIS) L.push({ y: q.y + .2, f: () => {
    const k = q.stub ? 1 - q.t / .4 : Math.min(1, (1.2 - q.t) / .35); b.globalAlpha = Math.max(0, k);
    if (q.stub) { const h = Math.max(1, Math.round(q.sh * k)); b.drawImage(q.img, q.sx, q.sy, q.sw, q.sh, Math.round(q.x - q.sw / 2 - cx), Math.round(q.y - h - cy), q.sw, h); }
    else { pxEllipse(b, q.x - cx, q.y - cy, Math.max(2, q.sw >> 1), 2, 'rgba(10,6,20,.2)'); b.save(); b.translate(Math.round(q.x - cx), Math.round(q.y - q.z - cy)); b.rotate(Math.round(q.a / .39) * .39); b.drawImage(q.img, q.sx, q.sy, q.sw, q.sh, -(q.sw >> 1), -(q.sh >> 1), q.sw, q.sh); b.restore(); }
    b.globalAlpha = 1;
  } });
}
function drawDecos(L, lights, b, cx, cy, x0, y0, x1, y1) {
  drawDebris(L, b, cx, cy);
  if (!W.decoAt) return;
  const p = G.p, movers = [];
  if (p.moving) movers.push(p);
  for (const m of W.mons) if (!m.dead && !m.disguised && m.type !== 'shade' && Math.abs(m.x - p.x) < VW && Math.abs(m.y - p.y) < VH) { if (m.lx !== m.x || m.ly !== m.y) movers.push(m); m.lx = m.x; m.ly = m.y; }
  for (let ty = Math.max(0, y0 - 1); ty <= Math.min(MH - 1, y1 + 3); ty++) for (let tx = Math.max(0, x0 - 2); tx <= Math.min(MW - 1, x1 + 2); tx++) {
    const A = W.decoAt.get(idx(tx, ty)); if (!A) continue;
    for (const d of A) {
      if (d.cut > G.t) continue; // sedang terpotong
      const grow = d.cut ? (G.t - d.cut) / .55 : 1;
      const S0 = SPR.deco[d.k], soft = DECO_SOFT[d.k], img = S0[(d.k === 'panel' || d.k === 'router' ? Math.floor(G.t * 2 + d.tx) : d.v) % S0.length], x = Math.round(d.x - img.width / 2 - cx), y = d.y - img.height - cy;
      let dx = 0;
      if (soft) {
        for (const m of movers) if (Math.abs(m.x - d.x) < 11 && Math.abs(m.y - d.y + 3) < 9) {
          if (m === p && !(d.sw > G.t) && soft && d.k.startsWith('bush') && G.parts.length < 100) for (let i = 0; i < 3; i++) G.parts.push({ x: d.x + (Math.random() - .5) * 14, y: d.y - 8 - Math.random() * 6, vx: (Math.random() - .5) * 26, vy: -10 - Math.random() * 12, life: .6, max: .6, col: LEAF[0][2 + i % 3], s: 2, drag: true });
          d.sw = G.t + .45;
        }
        const k = d.sw - G.t; dx = k > 0 ? Math.round(Math.sin(k * 28) * Math.min(1, k * 4) * 2) : Math.sin(G.t * 1.3 + d.x * .03 + d.y * .02) > .7 ? 1 : 0;
      }
      L.push({ y: d.y, f: () => {
        if (DECO_CUT[d.k]) pxEllipse(b, d.x + 1 - cx, d.y - 1 - cy, Math.round(img.width * .42 * Math.min(1, grow)), 3, 'rgba(10,10,36,.24)');
        if (grow < 1) { const e = 1 + Math.sin(grow * Math.PI * 1.5) * .18 * (1 - grow), hh = Math.max(1, Math.round(img.height * Math.min(1.15, easeOut(grow) * e))); b.drawImage(img, x, Math.round(d.y - hh - cy), img.width, hh); return; } // tumbuh lagi
        if (!dx) { b.drawImage(img, x, y); return; }
        const h = img.height, a = Math.round(h * .4), c = Math.round(h * .7); // atas bergeser penuh, tengah separuh, pangkal diam
        b.drawImage(img, 0, 0, img.width, a, x + dx, y, img.width, a); b.drawImage(img, 0, a, img.width, c - a, x + Math.trunc(dx / 2), y + a, img.width, c - a); b.drawImage(img, 0, c, img.width, h - c, x, y + c, img.width, h - c);
      } });
      const g = DECO_LIT[d.k]; if (g) lights.push([d.x, d.y - (d.k === 'lamp' ? 32 : 6), g[d.v % g.length]]);
      if (d.k === 'cable' && Math.sin(G.t * 2.3 + d.x) > .93 && Math.random() < .4) addPart({ x: d.x + 8, y: d.y - 14, vx: (Math.random() - .5) * 30, vy: -14, life: .25, col: Math.random() < .5 ? C.y : C.c, s: 1 }); // percikan
    }
  }
}
function render() {
  let cx = Math.round(G.cam.x), cy = Math.round(G.cam.y);
  if (G.shake > 0 && !G.noShake) { cx += Math.round((Math.random() - .5) * 6); cy += Math.round((Math.random() - .5) * 6); }
  cx = Math.max(0, Math.min(MW * TS - VW, cx)); cy = Math.max(0, Math.min(MH * TS - VH, cy));
  const b = bctx;
  b.fillStyle = '#0d0b16'; b.fillRect(0, 0, VW, VH);
  b.drawImage(W.ground, cx, cy, VW, VH, 0, 0, VW, VH);
  const L = [], lights = [];

  const x0 = Math.floor(cx / TS), y0 = Math.floor(cy / TS), x1 = Math.min(MW - 1, Math.ceil((cx + VW) / TS)), y1 = Math.min(MH - 1, Math.ceil((cy + VH) / TS));
  let wet = false;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = W.tile[idx(tx, ty)], sp = ANIM_T[t];
    if (t === T.FIRE && W.dun) { wet = true; b.drawImage(WATER.lava[Math.floor(G.t * 3) & 7], (tx & 3) * TS, (ty & 3) * TS, TS, TS, tx * TS - cx, ty * TS - cy, TS, TS); if ((tx + ty) % 2 === 0) lights.push([tx * TS + 8, ty * TS + 8, 'lava']); }
    else if (sp && W.edge && WATER[t]) { wet = true; b.drawImage(WATER[t][Math.floor(G.t * (t === T.STREAM ? 8 : 4)) & 7], (tx & 3) * TS, (ty & 3) * TS, TS, TS, tx * TS - cx, ty * TS - cy, TS, TS); }
    else if (sp) b.drawImage(TIMG[t][(Math.floor(G.t * sp) + tx + ty * 3) & 3], tx * TS - cx, ty * TS - cy);
  }
  if (wet) b.drawImage(W.edge, cx, cy, VW, VH, 0, 0, VW, VH); // tepi sungai, buih, dan teratai di atas air

  // lingkaran auto-lock di bawah target
  if (G.lock && !G.lock.dead && (G.mode === 'play' || G.mode === 'clue')) {
    const m = G.lock, big = MON[m.type].sz > 16, rx = big ? 14 : 10, ry = big ? 6 : 4;
    const pop = Math.min(1, G.lockT / .15), sc = 1.6 - .6 * pop;
    const lx = Math.round(m.x - cx), ly = Math.round(m.y - cy);
    b.save(); b.globalAlpha = pop;
    b.strokeStyle = C.r; b.lineWidth = 1;
    b.beginPath(); b.ellipse(lx + .5, ly + .5, rx * sc, ry * sc, 0, 0, Math.PI * 2); b.stroke();
    b.strokeStyle = C.y; b.lineWidth = 2; b.setLineDash([3, 4]); b.lineDashOffset = -G.t * 20;
    b.beginPath(); b.ellipse(lx + .5, ly + .5, (rx + 3) * sc, (ry + 2) * sc, 0, 0, Math.PI * 2); b.stroke();
    b.restore();
    lights.push([m.x, m.y, 'red']);
  }
  drawBossWarn(b, cx, cy);
  drawHazards(b, cx, cy, L, lights);
  const inView = (x, y, m = 48) => x > cx - m && x < cx + VW + m && y > cy - m && y < cy + VH + m + 16;
  drawDecos(L, lights, b, cx, cy, x0, y0, x1, y1);
  const hid = hiddenBodies();
  for (const o of W.objects) {
    const bx = o.x * TS + o.fw * 8, by = (o.y + o.fh) * TS;
    if (!inView(bx, by, o.luas || 64)) continue; // o.luas = batas layar untuk bangunan besar
    if (isCut(o)) { pushStub(L, b, o, bx, by, cx, cy); continue; }
    if (o.type === 'home') fadeTree(o, bx, by - 38, 30, 32, by, hid);
    if (o.pudar) fadeTree(o, bx, by - o.pudar[0], o.pudar[1], o.pudar[2], by, hid); // [tinggi pusat, rx, ry]
    if (o.type === 'tree') { pushTree(L, b, o, bx, by, cx, cy, hid); continue; }
    if (o.type === 'deadtree') fadeTree(o, bx, by - 30, 17, 20, by, hid);
    if (o.type === 'dhole') {
      fadeTree(o, bx, by - 36, 26, 28, by, hid);
      if (Math.random() < .12) addPart({ x: bx + (Math.random() - .5) * 20, y: by - 8 - Math.random() * 20, vx: (Math.random() - .5) * 6, vy: -14 - Math.random() * 10, life: 1.1, col: DRAMP[o.v][2 + (Math.random() * 3 | 0)], blink: true });
    }
    const img = o.type === 'dhole' ? SPR.gate[o.v][Math.floor(G.t * 8) % 6] : o.type === 'torch' ? SPR.torch[W.theme ? W.arena ? 1 : W.dun.theme : o.v][Math.floor(G.t * 8 + o.x) & 3] : SPR.obj[o.type][(o.type === 'fountain' || o.type === 'stairup' ? Math.floor(G.t * 7) : o.anim ? Math.floor(G.t * o.anim) : o.v) % SPR.obj[o.type].length];
    if (o.type === 'dhole') lights.push([bx, by - 30, DTHEME[o.v].light], [bx, by - 30, 'big']);
    if (o.fade > .01) { L.push({ y: by, f: () => { b.globalAlpha = 1 - .5 * o.fade; b.drawImage(img, Math.round(bx - img.width / 2 - cx), Math.round(by - img.height - cy)); b.globalAlpha = 1; } }); continue; }
    const shk = o.shk > G.t ? Math.round(Math.sin((o.shk - G.t) * 60) * 1.5) : 0;
    L.push({ y: by, f: () => b.drawImage(img, Math.round(bx - img.width / 2 - cx) + shk, Math.round(by - img.height - cy)) });
    if (o.light) lights.push([bx, by - o.lh, o.light]);
    if (o.type === 'crystal') lights.push([bx, by - 14, o.v ? 'blue' : 'vio']);
    else if (o.type === 'pillar') lights.push([bx, by - 18, 'red']);
    else if (o.type === 'kiosk') lights.push([bx, by - 16, 'green']);
    else if (o.type === 'fountain') lights.push([bx, by - 26, 'cyan']);
    else if (o.type === 'torch') lights.push([bx, by - 24, W.theme ? W.theme.light : 'yel'], [bx, by - 24, 'yel']);
    else if (o.type === 'stairup') lights.push([bx, by - 20, 'green'], [bx, by - 12, 'yel']);
  }
  if (W.chests) for (const ch of W.chests) {
    const x = ch.x * TS + 8, y = (ch.y + 1) * TS; if (!inView(x, y)) continue;
    const img = ch.epic ? SPR.epic[ch.opened ? 2 : ch.locked ? 0 : 1] : SPR.chest[ch.opened ? 1 : 0];
    const hop = ch.epic && !ch.opened && !ch.locked ? Math.round(Math.abs(Math.sin(G.t * 4)) * -2) : 0;
    L.push({ y, f: () => { shadow(x - cx, y - 2 - cy, img.width - 4); b.drawImage(img, x - img.width / 2 - cx, y + 1 - img.height + hop - cy); } });
    if (!ch.opened) lights.push([x, y - 8, ch.epic ? (ch.locked ? 'red' : 'big') : 'yel']);
  }
  if (W.pickups) for (const q of W.pickups) {
    if (q.taken || !inView(q.x, q.y)) continue;
    const bob = Math.round(Math.sin(G.t * 3 + q.bob) * 1.5), icon = q.kind === 'alk' ? SPR.item.alk : SPR.item[ITEMS[q.kind].icon];
    L.push({ y: q.y - 4, f: () => { shadow(q.x - cx, q.y - cy, 6); b.drawImage(icon, Math.round(q.x - 5 - cx), Math.round(q.y - 13 + bob - cy), 10, 10);
      if (Math.floor(G.t * 3 + q.bob) % 3 === 0) { b.fillStyle = C.w; b.fillRect(Math.round(q.x + 3 - cx), Math.round(q.y - 13 + bob - cy), 1, 1); } } });
    lights.push([q.x, q.y - 7, 'yel']);
  }
  for (const bx of W.boxes) {
    const x = bx.x * TS + 8, y = (bx.y + 1) * TS; if (!inView(x, y)) continue;
    const img = SPR.box[bx.lock][bx.opened ? 1 : 0];
    const hop = !bx.opened && bx.tut && G.flags.metSensei ? Math.round(Math.abs(Math.sin(G.t * 4)) * -2) : 0;
    L.push({ y, f: () => { shadow(x - cx, y - 2 - cy, 14); b.drawImage(img, x - 10 - cx, y - 18 + hop - cy); } });
    if (!bx.opened) lights.push([x, y - 8, 'yel']);
  }
  drawFarm(L, b, cx, cy); drawFxGround(b, cx, cy); drawWorker(L, b, cx, cy); EXT.emit('gambar', L, lights, b, cx, cy); // benda tambahan yang ikut urutan kedalaman
  for (const n of W.npcs) {
    if (n.gone) continue;
    const x = n.x * TS + 8, y = (n.y + 1) * TS - 2; if (!inView(x, y)) continue;
    const F = SPR.npcF[n.id], still = F.length === 1, img = F[still ? 0 : Math.floor(G.t * 1.6 + n.x * .7) % 2], bob = still ? Math.floor(G.t * 2 + n.x) % 2 : 0; // frame 0-1 = napas
    L.push({ y, f: () => { shadow(x - cx, y - cy, img.width > 24 ? 18 : 14); b.drawImage(img, x - img.width / 2 - cx, y - img.height + 1 - bob - cy); } });
    if (n.id === 'author') lights.push([x, y - 16, 'vio']);
    if (n.id === 'sensei') lights.push([x + 9, y - 24, 'cyan']);
  }
  for (const m of W.mons) {
    if (m.dead || !inView(m.x, m.y)) continue;
    let img, a = m.alpha == null ? 1 : m.alpha;
    if (m.disguised) img = SPR.box[m.fakeLock][0];
    else {
      const set = m.hit > .05 ? SPR.monW[m.type] : SPR.mon[m.type];
      img = (m.face < 0 ? set.l : set.r)[Math.floor(m.anim * (m.stun > 0 ? 12 : 7)) % set.r.length];
    }
    if (m.act && m.act.k === 'blink') a = m.act.t < .35 ? 1 - m.act.t / .35 : Math.min(1, (m.act.t - .35) / .25);
    if (m.type === 'shade' && m.scan <= 0) { const d = Math.hypot(G.p.x - m.x, G.p.y - m.y); a = Math.max(.12, Math.min(.75, 1.1 - d / 90)) * (.85 + Math.sin(G.t * 6 + m.hx) * .15); }
    const sz = LW(img), ih = LH(img), fl = MON[m.type].final ? Math.round(Math.sin(m.anim * 2.2) * 1.5) : 0; // last boss melayang pelan
    let lx = 0, ly = 0, tell = false; // terjangan & ancang-ancang (tampilan saja)
    if (!m.disguised && !MON[m.type].mini && m.type !== 'warden') {
      const ex = G.p.x - m.x, ey = G.p.y - m.y, ed = Math.hypot(ex, ey) || 1;
      if (m.cd > .85 && ed < 60) { const u = Math.sin((m.cd - .85) / .25 * Math.PI) * 6; lx = ex / ed * u; ly = ey / ed * u; }
      else if (ed < 34 && m.cd < .35 && !(m.stun > 0) && G.stealth <= 0 && G.mode === 'play') { tell = true; lx = Math.floor(G.t * 30) % 2 ? 1 : -1; }
    }
    L.push({ y: m.y, f: () => {
      shadow(m.x - cx, m.y - cy, sz * .7);
      b.globalAlpha = a;
      if (m.kecil) b.drawImage(img, Math.round(m.x + lx - sz * .3 - cx), Math.round(m.y + ly - ih * .6 + 2 - cy), Math.round(sz * .6), Math.round(ih * .6));
      else drawSpr(b, img, m.x + lx - sz / 2 - cx, m.y + ly - ih + 2 + fl - cy);
      b.globalAlpha = 1;
      if (tell && a > .4) drawTell(b, Math.round(m.x - cx), Math.round(m.y - ih - cy)); if (m.stun > .3 && !m.disguised) drawDizzy(b, m.x - cx, m.y - ih - cy, sz * .35);
      if (m.scan > 0) { b.fillStyle = C.lg; b.fillRect(Math.round(m.x - cx) - 1, Math.round(m.y - ih - 2 - cy), 3, 1); }
      if (!m.disguised && (m.frost > 0 || m.poison || m.burn > 0)) drawStatus(b, m, cx, cy, ih);
    } });
    if (m.type === 'warden') lights.push([m.x, m.y - 20, 'red']);
    else if (MON[m.type].mini) lights.push([m.x, m.y - 16, BOSS_SHOT[m.type][1]]);
  }
  const p = G.p;
  {
    const atk = p.use && p.use.n && GEAR[p.use.n].kind !== 'heal' ? p.use.t / p.use.dur : p.atkT > 0 ? .8 : -1;
    const st = atk >= 0 ? FR_ATK + (atk > .35 ? 1 : 0) : p.moving ? FR_WALK + Math.floor(p.anim * 9) % 4 : Math.floor(G.t * 1.6) % 2;
    const img = playerSpr()[p.dir][st], bob = FRAMES[st].bob;
    L.push({ y: p.y + .5, f: () => {
      if (G.mode === 'crash') return;
      if (p.inv > 0 && !p.roll && !(G.domeT > 0) && Math.floor(G.t * 14) % 2) return;
      shadow(Math.round(p.x - cx), Math.round(p.y + 1 - cy), 14);
      const back = heldAim()[1] < -.5;
      if (back) drawHeld(b, cx, cy, bob);
      if (p.roll) { b.globalAlpha = .22; for (const [tx, ty] of p.roll.trail) b.drawImage(img, Math.round(tx - 12 - cx), Math.round(ty - 28 - cy)); b.globalAlpha = 1; } // bayangan dodge
      const shBack = G.equip.shield && p.dir !== 'down'; // perisai di lengan kiri: di belakang badan kecuali menghadap bawah
      if (shBack) drawShieldOn(b, cx, cy, bob);
      b.drawImage(img, Math.round(p.x - 12 - cx), Math.round(p.y - 28 - cy));
      if (G.equip.shield && !shBack) drawShieldOn(b, cx, cy, bob);
      if (!back) drawHeld(b, cx, cy, bob);
      if (Object.values(G.equip).some(n => n && ARMOR[n].tier === 'mythic') && Math.floor(G.t * 3) % 3 === 0) { // kilau armor Mythic
        const k = Math.floor(G.t * 3), sx = Math.round(p.x - 6 + (k * 5) % 12 - cx), sy = Math.round(p.y - 26 + (k * 7) % 22 + bob - cy);
        b.fillStyle = C.y; b.fillRect(sx, sy, 1, 1); b.fillStyle = C.w; b.fillRect(sx - 1, sy, 1, 1); b.fillRect(sx + 1, sy, 1, 1); b.fillRect(sx, sy - 1, 1, 1); b.fillRect(sx, sy + 1, 1, 1);
      }
      if (G.shield > 0) drawDome(b, p.x - cx, p.y + 3 - cy, C.lg, G.domeT > 0); else if (G.domeT > 0) drawDome(b, p.x - cx, p.y + 3 - cy, C.c, true);
    } });
  }
  if (JF && !CLUE) drawJohnFighter(L, b, cx, cy);
  if (KD) drawKali(L, lights, b, cx, cy);
  if (VK && W === OW && inView(VK.x, VK.y, 80)) drawKali(L, lights, b, cx, cy, VK);
  if (W === OW && G.flags.gateOpen) { // portal Ruang Root
    const x = THRONE.x * TS + 8, y = THRONE.y * TS + 12;
    if (inView(x, y)) { L.push({ y: y - 6, f: () => drawPortal(b, x - cx, y - cy) }); lights.push([x, y - 6, G.flags.bobDown ? 'vio' : 'big']); }
  }
  if (CLUE) {
    const k = CLUE.phase === 'in' ? Math.min(1, CLUE.t / .35) : CLUE.phase === 'out' ? Math.max(0, 1 - CLUE.t / .3) : 1;
    const off = CLUE.phase === 'in' ? Math.round((1 - k) * -18) : 0;
    L.push({ y: CLUE.y + .4, f: () => {
      b.globalAlpha = k; shadow(Math.round(CLUE.x - cx), Math.round(CLUE.y + 1 - cy), 10);
      b.drawImage(SPR.npc.john, Math.round(CLUE.x - 12 - cx), Math.round(CLUE.y - 28 + off - cy)); b.globalAlpha = 1;
    } });
  }
  EXT.emit('lapis', L, b, cx, cy, lights); // benda bergerak milik sistem lain: L.push({ y, f })
  L.sort((a, c) => a.y - c.y);
  for (const e of L) e.f();

  // peluru & efek skill
  for (const s of G.shots) drawShot(b, s, cx, cy, lights);
  for (const s of G.eshots) drawEshot(b, s, cx, cy, lights);
  for (const bm of G.bombs) { // bom terbang melengkung
    const k = Math.min(1, bm.t / bm.dur), x = bm.x0 + (bm.x1 - bm.x0) * k, y = bm.y0 + (bm.y1 - bm.y0) * k, h = Math.sin(k * Math.PI) * 22;
    b.fillStyle = 'rgba(0,0,0,.3)'; b.fillRect(Math.round(x - 3 - cx), Math.round(y + 5 - cy), 6, 2);
    b.drawImage(SPR.item.bomb, Math.round(x - 8 - cx), Math.round(y - 8 - h - cy));
    if (Math.random() < .7) addPart({ x: x + 3, y: y - h - 5, vx: 0, vy: -14, life: .3, col: Math.random() < .5 ? C.y : C.o, s: 2, fire: 1 }); // sumbu
    lights.push([x, y - h, 'cyan']);
  }
  drawFx(b, cx, cy, lights);

  for (const a of G.anims) if (a.draw) a.draw(b, cx, cy, a);
  drawScanMarks(b, cx, cy); drawHarvBars(b, cx, cy); drawPlace(b, cx, cy);
  for (const q of G.parts) {
    const a = Math.min(1, q.life / q.max * 2) * (q.blink ? (Math.sin(q.life * 10) > 0 ? 1 : .3) : 1);
    b.globalAlpha = q.fog ? a * .18 : a; b.fillStyle = q.col;
    if (q.ch) { glyph(b, q.ch, q.x - cx, q.y - cy, q.col); continue; }
    const s = q.fog ? 10 : q.s ? (q.fire && q.life < q.max * .5 ? 1 : q.s) : q.drag ? 2 : 1; b.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), s, q.fog ? 4 : s);
  }
  b.globalAlpha = 1;

  if (G.dark > .02) {
    const px = p.x - cx, py = p.y - 8 - cy;
    const gr = b.createRadialGradient(px, py, 18, px, py, 120);
    gr.addColorStop(0, 'rgba(8,4,18,0)'); gr.addColorStop(1, `rgba(8,4,18,${G.dark})`);
    b.fillStyle = gr; b.fillRect(0, 0, VW, VH);
  }
  if (G.dun) { b.fillStyle = 'rgba(10,6,24,.12)'; b.fillRect(0, 0, VW, VH); }
  else if (G.region === 4) { b.fillStyle = 'rgba(177,62,83,.07)'; b.fillRect(0, 0, VW, VH); }
  if (!G.dun && G.region === 3) { b.fillStyle = 'rgba(60,90,60,.08)'; b.fillRect(0, 0, VW, VH); }
  EXT.emit('render', b, cx, cy, lights); // setelah dunia, sebelum cahaya: b = kanvas pixel (VW x VH)
  drawStatusTint(b);
  if (G.mode === 'crash') { b.fillStyle = 'rgba(80,10,20,.45)'; b.fillRect(0, 0, VW, VH); }
  b.globalCompositeOperation = 'lighter';
  for (const [x, y, k] of lights) {
    const gl = SPR.glow[k], fl = .75 + Math.sin(G.t * 3 + x) * .25;
    b.globalAlpha = fl * (k === 'yel' ? .6 : 1) * (G.dark > .1 ? 1 : .55 + .45 * (G.night || 0)); // G.night 0..1 dari cuaca.js
    b.drawImage(gl, Math.round(x - gl.width / 2 - cx), Math.round(y - gl.height / 2 - cy));
  }
  b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';

  sctx.imageSmoothingEnabled = false;
  const z = G.zk;
  if (z > 1.005) { // zoom kamera (intro boss & kill cam)
    const f = G.zf || G.p, sw = VW / z, sh = VH / z;
    const sx = Math.max(0, Math.min(VW - sw, f.x - cx - sw / 2)), sy = Math.max(0, Math.min(VH - sh, f.y - 16 - cy - sh / 2));
    sctx.drawImage(buf, sx, sy, sw, sh, 0, 0, VW * S, VH * S);
  } else sctx.drawImage(buf, 0, 0, VW * S, VH * S);

  if (z <= 1.02 && G.mode !== 'title' && G.mode !== 'hack' && G.mode !== 'map' && G.mode !== 'inv' && G.mode !== 'prof' && G.mode !== 'shop') { drawLabels(cx, cy); EXT.emit('labels', cx, cy); } // labels: gambar di sctx, koordinat layar = (dunia - cx) * S
  const ir = G.iris ? (performance.now() - G.iris) / 800 : 1;
  if (ir < 1) { const R = Math.hypot(innerWidth, innerHeight) * .55 * ir * ir, qx = (G.p.x - cx) * S, qy = (G.p.y - 14 - cy) * S; sctx.fillStyle = '#05030a'; sctx.beginPath(); sctx.rect(0, 0, innerWidth, innerHeight); sctx.arc(qx, qy, R, 0, Math.PI * 2, true); sctx.fill(); }
  if (G.mode !== 'title') drawCineOverlay();
  const cineOn = !!G.cine || G.bars > 0; if (cineOn !== render.cine) { render.cine = cineOn; document.body.classList.toggle('cine', cineOn); } // HUD disembunyikan selama sinematik
  drawMini();
}
function txt(s, x, y, col, size = 9) {
  sctx.font = `${size}px "Press Start 2P", monospace`; sctx.textAlign = 'center';
  sctx.fillStyle = '#1a1c2c'; sctx.fillText(s, x + 1, y + 1); sctx.fillText(s, x - 1, y); sctx.fillText(s, x, y - 1);
  sctx.fillStyle = col; sctx.fillText(s, x, y);
}
function drawLabels(cx, cy) {
  const p = G.p;
  for (const m of W.mons) {
    if (m.disguised || m.dead) continue;
    const d = Math.hypot(p.x - m.x, p.y - m.y);
    if (d > (m.scan > 0 ? 200 : m.type === 'shade' ? 40 : m.type === 'warden' || MON[m.type].mini ? 140 : 90)) continue;
    const diff = m.lv - G.lv, col = diff >= 8 ? C.r : diff >= 3 ? C.o : diff >= -2 ? C.y : C.lg;
    const sz = LH(SPR.mon[m.type].r[0]), sx = (m.x - cx) * S, sy = (m.y - sz - 2 - cy) * S;
    txt(`${m.realName || MON[m.type].name} Lv${m.lv}`, sx, sy - 6, m.realName ? C.lvio : col, 8);
    const w = 40, f = Math.max(0, m.hp / m.maxhp);
    sctx.fillStyle = C.k; sctx.fillRect(sx - w / 2 - 1, sy - 2, w + 2, 6);
    sctx.fillStyle = f > .5 ? C.lg : f > .25 ? C.y : C.r; sctx.fillRect(sx - w / 2, sy - 1, w * f, 4);
  }
  if (G.scanned.length && G.t < G.scanUntil) for (const sc of G.scanned) {
    const tr = sc.kind === 'trojan', r = sc.ref;
    if (tr ? !r.disguised : r.opened) continue;
    const x = ((tr ? r.tx : r.x) * TS + 8 - cx) * S, y = ((tr ? r.ty : r.y) * TS - 6 - cy) * S;
    txt(tr ? 'TROJAN!' : `${LOCK_NAME[r.lock]} · Lv${r.lv}`, x, y, tr ? C.r : C.lg, 8);
  }
  if (W === OW) for (const D of W.dungeons) { const d = Math.hypot(D.x * TS + 8 - p.x, D.y * TS - p.y); if (d < 85) { const x = (D.x * TS + 8 - cx) * S, y = (D.y * TS - 54 - cy) * S; txt(D.name.toUpperCase(), x, y, DTHEME[D.theme].col, 9); txt(`Dungeon · Lv ${D.lv[0]}–${D.lv[1]}`, x, y + 13, C.w, 7); } }
  if (KD) txt('KALI', (KD.x - cx) * S, (KD.y - 44 - cy) * S, C.lb, 8);
  if (VK && W === OW && Math.hypot(VK.x - G.p.x, VK.y - G.p.y) < 150) txt('KALI · penjaga desa', (VK.x - cx) * S, (VK.y - 44 - cy) * S, C.lb, 8);
  for (const t of G.texts) txt(t.s, (t.x - cx) * S, (t.y - cy) * S, t.col, Math.round((t.big ? 15 : 10) * (t.num ? 1 + Math.max(0, t.life - .78) * 7 : 1)));
  const bm = G.bossM; // HP bar besar mini boss di atas layar
  if (bm && !bm.dead && bm.fight) {
    const w = Math.min(460, innerWidth * .5), x = innerWidth / 2 - w / 2, f = Math.max(0, bm.hp / bm.maxhp);
    let y = 40; // taruh di bawah panel HUD yang menutupi area bar
    for (const id of ['stat', 'wallet', 'party', 'region', 'mini']) { const r = $(id).getBoundingClientRect(); if (r.width && r.right > x && r.left < x + w && r.top < innerHeight / 2) y = Math.max(y, r.bottom + 26); }
    txt(`${bm.realName || MON[bm.type].name}  ·  Lv ${bm.lv}` + (bm.raged ? '  ·  ENRAGE' : ''), innerWidth / 2, y - 8, bm.raged ? C.o : C.r, 10);
    sctx.fillStyle = C.k; sctx.fillRect(x - 3, y - 3, w + 6, 14); sctx.fillStyle = '#3a1020'; sctx.fillRect(x, y, w, 8);
    sctx.fillStyle = bm.raged ? C.o : C.r; sctx.fillRect(x, y, w * f, 8); sctx.fillStyle = 'rgba(255,255,255,.3)'; sctx.fillRect(x, y, w * f, 2);
  }
  drawPlaceText(cx, cy); drawFarmText(cx, cy);
  if (G.mode !== 'play' || G.place) return;
  const it = nearestInter();
  if (it) {
    const x = (it.x - cx) * S, y = (it.y - (it.kind === 'npc' || it.kind === 'worker' ? 38 : 26) - cy) * S - Math.abs(Math.sin(G.t * 4)) * 4;
    sctx.font = '9px "Press Start 2P", monospace'; const w = sctx.measureText(it.label).width + 34;
    sctx.fillStyle = 'rgba(18,14,32,.9)'; sctx.fillRect(x - w / 2, y - 14, w, 20);
    sctx.strokeStyle = C.c; sctx.lineWidth = 2; sctx.strokeRect(x - w / 2, y - 14, w, 20);
    sctx.fillStyle = C.y; sctx.fillRect(x - w / 2 + 4, y - 11, 14, 14);
    sctx.fillStyle = C.k; sctx.textAlign = 'center'; sctx.fillText('E', x - w / 2 + 11.5, y);
    sctx.fillStyle = C.w; sctx.textAlign = 'left'; sctx.fillText(it.label, x - w / 2 + 24, y);
  }
}
const miniCv = $('miniCv'), mctx = miniCv.getContext('2d');
function drawMini() {
  if (G.mode === 'title') return;
  const g = mctx, cw = miniCv.width, ch = miniCv.height; g.imageSmoothingEnabled = false;
  const ptx = G.p.x / TS, pty = G.p.y / TS, w = cw / MK, h = ch / MK;
  // geseran dibulatkan ke pixel peta supaya gambar tidak bergetar; ruangan yang lebih kecil dari minimap ditaruh di tengah
  const off = (p, v, M) => Math.round((M < v ? (M - v) / 2 : Math.max(0, Math.min(M - v, p - v / 2))) * MK);
  const ox = off(ptx, w, MW), oy = off(pty, h, MH);
  g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch);
  g.drawImage(W.mini, -ox, -oy);
  const ic = (name, tx, ty) => { const x = tx * MK - ox, y = ty * MK - oy; if (x > -5 && y > -5 && x < cw + 5 && y < ch + 5) mapIcon(g, name, x, y); };
  for (const m of W.mons) if (!m.dead && !m.disguised && m.type !== 'shade') ic('mon', m.x / TS, m.y / TS);
  for (const n of W.npcs) if (!n.gone) ic('npc', n.x + .5, n.y + .5);
  for (const b of W.boxes) if (!b.opened) ic('box', b.x + .5, b.y + .5);
  for (const k of W.kiosks) ic('kiosk', k.x + .5, k.y + .5);
  if (W.chests) for (const c of W.chests) if (!c.opened) ic(c.epic ? 'epic' : 'chest', c.x + .5, c.y + .5);
  if (W.dungeons) for (const D of W.dungeons) ic('dungeon', D.x + .5, D.y + .5);
  if (W === OW && HOME.x != null) ic('home', HOME.x + 1.5, HOME.y + 1);
  if (W === OW && TK) ic('npc', TK.x / TS, TK.y / TS - .5);
  if (W.stair) ic('stair', W.stair[0] + .5, W.stair[1] + .5);
  EXT.emit('mini', g, ox, oy, cw, ch); // minimap: posisi = petak * MK - ox/oy
  mapIcon(g, G.p.dir, ptx * MK - ox, pty * MK - oy, innerWidth <= 560 ? 2 : 1); // di layar HP minimap diperkecil separuh
  $('coord').textContent = `X ${Math.floor(ptx)}  Y ${Math.floor(pty)}`;
}

// ---------------- LOOP ----------------
let last = performance.now();
function frame(now) {
  let dt = Math.max(0, Math.min(.05, (now - last) / 1000)); last = now; // frame pertama bisa lebih awal dari last
  if (G.hitStop > 0) { G.hitStop -= dt; dt = 0; } // hit-stop: dunia membeku sesaat saat pukulan berat
  else if (G.slow > 0) { G.slow -= dt; dt *= .3; } // slow motion (kill cam)
  update(dt); render();
  requestAnimationFrame(frame);
}

// ---------------- MULAI ----------------
function startGame(cont) {
  if (document.readyState === 'loading') return; // skrip setelah game.js belum lengkap: menu kesulitan terlewat dan game bisa beku
  if (cont) load();
  $('titleScr').hidden = true; $('hud').hidden = false;
  G.hp = maxHP(); G.cpu = maxCPU();
  G.mode = 'play'; G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2;
  updateHUD();
  refreshAvatar();
  EXT.emit('start', cont);
  beep(440, .1); setTimeout(() => beep(660, .1), 90);
  if (!cont || !G.flags.metSensei) {
    setTimeout(() => { if (G.mode === 'play') dialog([
      { who: 'SYSTEM', text: '> boot sequence... OK\n> mounting /home/player... OK\n> koneksi ke CYBERWORLD berhasil.' },
      { who: 'SYSTEM', text: 'Selamat datang, Script Kiddie.\nTemui SUDO SENSEI di alun-alun Localhost Village (dekat air mancur data).' },
    ]); }, 3400);
  } else toast('Progres dimuat', `Lv ${G.lv} · ${rankOf(G.lv)}`);
}
$('btnNew').onclick = () => startGame(false);
$('btnLoad').onclick = () => startGame(true);
$('btnLoad').disabled = !hasSave();
G.cam.x = G.p.x - VW / 2; G.cam.y = G.p.y - VH / 2;
// Layar judul terkunci (inert di index.html) sampai semua skrip termuat
addEventListener('DOMContentLoaded', () => { $('titleScr').inert = false; });
requestAnimationFrame(frame);
