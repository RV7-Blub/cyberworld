// ============================================================
//  CYBERWORLD - mode.js
//  Tingkat kesulitan: Easy, Medium, Hard. Dipilih saat MULAI BARU, bisa diganti di menu pause, dan tersimpan per save.
//  Dimuat sebelum game.js. game.js memanggil modeHp, modeDmg, modeLemah, dan modeJeda. Layarnya ada di js/sistem.js.
// ============================================================
// boss = pengali HP boss di atas MODE_BOSS (null = HP asli) · hp = pengali HP malware biasa · dmg = damage yang masuk ke pemain
// lemah = pengali kelemahan khusus boss (malware biasa selalu 2x) · jeda = pengali jeda antar serangan boss
const MODE = {
  easy: { nama: 'Easy', ket: 'Santai: boss cepat tumbang', boss: null, hp: 1, dmg: 1, lemah: 2, jeda: 1 },
  medium: { nama: 'Medium', ket: 'Boss lebih tebal, jurusnya keluar semua', boss: 1, hp: 1, dmg: 1, lemah: 1.5, jeda: 1 },
  hard: { nama: 'Hard', ket: 'Musuh tebal, lebih sakit, boss lebih agresif', boss: 1.35, hp: 1.25, dmg: 1.25, lemah: 1.5, jeda: .75 },
};
const MODE_ID = Object.keys(MODE), MODE_LAMA = 'easy'; // save sebelum ada mode tetap terasa seperti dulu
// pengali HP tiap boss di Medium, disetel dari lama pertarungan dengan perlengkapan yang wajar di levelnya
const MODE_BOSS = {
  spambaron: 1, rajatiruan: 2, keylogger: 1.55, buaya: 1.6, sitengah: 3.2, jenderal: 2.5, author: 2, warden: 2,
  wormking: 2.2, crystalroot: 1.8, phishqueen: 2.3, ransomlord: 3.4,
};
const MODE_S = { k: MODE_LAMA };
const mode = () => MODE[MODE_S.k];
const modeHp = m => { const k = MODE_BOSS[m.type]; return !k ? mode().hp : mode().boss ? k * mode().boss : 1; };
const modeDmg = n => Math.max(1, Math.round(n * mode().dmg));
const modeLemah = def => def.mini || def.boss ? mode().lemah : 2;
const modeJeda = () => mode().jeda;
// HP malware yang sudah ada menyesuaikan, dengan persentase darah yang sama. m.mk = pengali yang sedang dipakai
function modeTerap() {
  for (const m of new Set([...OW.mons, ...W.mons])) {
    const f = modeHp(m), r = f / (m.mk || 1); if (r === 1) continue;
    const b = m.hp / m.maxhp; m.maxhp = Math.max(1, Math.round(m.maxhp * r)); m.hp = m.hp > 0 ? Math.max(1, Math.round(m.maxhp * b)) : m.hp; m.mk = f;
  }
}
const modeBisa = () => !W.arena && !W.mons.some(m => m.fight && !m.dead); // tidak di tengah pertarungan boss
function modeSetel(k) { if (!Object.hasOwn(MODE, k)) return false; MODE_S.k = k; modeTerap(); return true; }
EXT.store('mode', () => MODE_S.k, k => { modeSetel(typeof k === 'string' && Object.hasOwn(MODE, k) ? k : MODE_LAMA); });
