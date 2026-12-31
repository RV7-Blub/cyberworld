// ============================================================
//  CYBERWORLD - sistem.js
//  Autosave, menu pause, pengaturan, cadangan save, ekspor/impor,
//  konfirmasi MULAI BARU, dan mode tes (cheat).
// ============================================================

const SYS_SET_KEY = 'cyberworld_setelan_v1', SYS_BAK_KEY = 'cyberworld_cadangan_v1';
const SYS_BAK_MAX = 3; // jumlah cadangan save yang disimpan
const SYS_AUTO = 60, SYS_JEDA = 5; // autosave berkala, dan jarak minimal antar autosave (detik waktu main)
const SYS_AMAN = new Set(['play', 'pause', 'inv', 'prof', 'shop', 'map', 'jurnal', 'peti', 'masak', 'pcg']); // layar yang boleh autosave

const SYS = {
  hal: null, tumpuk: [], pilih: 0, tanya: null, // halaman menu yang terbuka
  w: OW, simpanT: 0, mau: false, mati: false, gagal: false, // autosave
  muatUlang: () => location.reload(),
};

// ---------------- PENYIMPANAN ----------------
function sysBaca(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function sysTulis(key, v) { try { localStorage.setItem(key, v); return true; } catch (e) { return false; } }
const sysObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const sysPunya = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const sysNum = (v, a, b, def = 0) => typeof v === 'number' && Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : def;
const sysInt = (v, a, b, def = 0) => Math.floor(sysNum(v, a, b, def));

function sysDurasi(d) {
  d = sysNum(d, 0, 1e9); const j = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60);
  return j ? `${j} jam ${m} mnt` : m ? `${m} mnt` : 'kurang dari 1 mnt';
}
// ringkasan save dari teks JSON. null = kosong atau rusak
function sysRingkas(teks) {
  try {
    const s = JSON.parse(teks);
    if (!sysObj(s) || !Number.isInteger(s.lv) || s.lv < 1 || !sysObj(s.inv)) return null;
    return { lv: s.lv, rank: rankOf(s.lv), main: sysDurasi(s.playT), playT: sysNum(s.playT, 0, 1e9) };
  } catch (e) { return null; }
}
const sysBaris = r => r ? `Lv ${r.lv} · ${r.rank} · ${r.main}` : 'tidak bisa dibaca';

// ---- kursor: crosshair bertepi hitam, warna dan ukurannya dipilih di Pengaturan ----
const KURSOR = { kuning: ['Kuning neon', '#ffff2e'], putih: ['Putih', '#ffffff'], hijau: ['Hijau', '#39ff14'], cyan: ['Cyan', '#00f6ff'], magenta: ['Magenta', '#ff2ee6'], merah: ['Merah', '#ff2b2b'] };
const KURSOR_UK = { kecil: ['Kecil', 3, 2], sedang: ['Sedang', 5, 3], besar: ['Besar', 7, 4] }; // panjang lengan, celah ke titik tengah (pixel layar)
const kursorSisi = uk => 2 * (KURSOR_UK[uk][1] + KURSOR_UK[uk][2]) + 4; // 14, 20, 26 pixel
function kursorGambar(warna, uk) { // garis 2 pixel, tepi hitam 1 pixel, titik bidik di tengah
  const [, p, q] = KURSOR_UK[uk], n = kursorSisi(uk), t = n / 2 - 1, j = t + 2 + q, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d'), isi = [[t, 1, 2, p], [t, j, 2, p], [1, t, p, 2], [j, t, p, 2], [t, t, 2, 2]];
  g.fillStyle = '#000'; for (const [x, y, w, h] of isi) g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = warna; for (const [x, y, w, h] of isi) g.fillRect(x, y, w, h);
  return c.toDataURL();
}
function kursorTerap() {
  const t = kursorSisi(SYS_SET.ukuran) / 2;
  document.documentElement.style.setProperty('--kursor', `url("${kursorGambar(KURSOR[SYS_SET.kursor][1], SYS_SET.ukuran)}") ${t} ${t}, crosshair`);
}

// ---- pengaturan (disimpan terpisah dari save) ----
const SYS_SET = { musik: 5, efek: 8, bisu: false, getar: true, tes: false, kursor: 'kuning', ukuran: 'sedang' }; // volume 0..10
(() => {
  try {
    const s = JSON.parse(sysBaca(SYS_SET_KEY)); if (!sysObj(s)) return;
    for (const k of ['musik', 'efek']) SYS_SET[k] = sysInt(s[k], 0, 10, SYS_SET[k]);
    if (Object.hasOwn(KURSOR, s.kursor)) SYS_SET.kursor = s.kursor; if (Object.hasOwn(KURSOR_UK, s.ukuran)) SYS_SET.ukuran = s.ukuran;
    for (const k of ['bisu', 'getar', 'tes']) if (typeof s[k] === 'boolean') SYS_SET[k] = s[k];
  } catch (e) { }
})();
const sysVol = n => SYS_SET.bisu ? 0 : (n / 8) ** 2; // 8 = volume asli, 10 = sedikit lebih keras
function sysTerap() {
  G.noShake = !SYS_SET.getar; G.sfxVol = sysVol(SYS_SET.efek);
  if (SFX) SFX.gain.value = G.sfxVol;
}
function sysSetel(k, v) { SYS_SET[k] = v; sysTerap(); kursorTerap(); sysTulis(SYS_SET_KEY, JSON.stringify(SYS_SET)); beep(700, .04); sysGambar(); }
sysTerap(); kursorTerap();

// ---- cadangan: save lama sebelum MULAI BARU, impor, atau pemulihan ----
function sysCadangan() {
  try { const l = JSON.parse(sysBaca(SYS_BAK_KEY)); return Array.isArray(l) ? l.filter(c => sysObj(c) && typeof c.data === 'string') : []; } catch (e) { return []; }
}
function sysCadangkan(teks) {
  if (!teks) return true;
  const l = [{ t: Date.now(), data: teks }, ...sysCadangan().filter(c => c.data !== teks)];
  while (l.length > SYS_BAK_MAX) { // penuh: buang yang waktu mainnya paling sedikit, supaya progres panjang tidak hilang
    let k = 1; const pt = c => { const r = sysRingkas(c.data); return r ? r.playT : -1; };
    for (let i = 2; i < l.length; i++) if (pt(l[i]) <= pt(l[k])) k = i;
    l.splice(k, 1);
  }
  return sysTulis(SYS_BAK_KEY, JSON.stringify(l));
}
// ganti save utama. Save yang sekarang dicadangkan dulu; kalau itu gagal, tidak ada yang diubah.
function sysGanti(teks) {
  if (G.mode !== 'title') sysSimpan();
  if (!sysCadangkan(sysBaca(SAVE_KEY))) return sysPesan('Gagal membuat cadangan (penyimpanan penuh). Tidak ada yang diubah.', true);
  if (!sysTulis(SAVE_KEY, teks)) return sysPesan('Gagal menulis save. Save lama tetap ada.', true);
  SYS.mati = true; SYS.muatUlang();
}
function sysPulihkan(c) {
  if (!sysRingkas(c.data)) return sysPesan('Cadangan ini rusak dan tidak bisa dipulihkan.', true);
  sysGanti(c.data);
}

// ---------------- AUTOSAVE ----------------
function sysAman() {
  return !SYS.mati && SYS_AMAN.has(G.mode) && G.hp > 0 && !W.arena && !G.cine && !KD; // KD di luar arena = adegan naga Kali
}
function sysSimpan() {
  if (!sysAman()) return false;
  const ok = save(); SYS.simpanT = G.playT; SYS.mau = false;
  const el = $('sysSaved'); el.textContent = ok ? '> tersimpan' : '> gagal menyimpan'; el.className = ok ? '' : 'bad';
  void el.offsetWidth; el.classList.add('show');
  if (!ok && !SYS.gagal) toast('Autosave gagal', 'Penyimpanan browser penuh atau tidak tersedia.', 3500);
  SYS.gagal = !ok;
  return ok;
}
const sysMinta = () => { SYS.mau = true; }; // disimpan pada update berikutnya yang aman
EXT.on('region', sysMinta);
EXT.on('level', sysMinta);
EXT.on('start', cont => {
  SYS.simpanT = G.playT; SYS.w = W; SYS.mau = false;
  if (cont && load.bad) { // jangan menimpa save yang hanya termuat sebagian
    sysCadangkan(sysBaca(SAVE_KEY)); SYS.mati = true;
    setTimeout(() => toast('Save tidak termuat utuh', 'Autosave dimatikan. Save aslinya ada di Esc > Data > Pulihkan cadangan.', 6000), 1200);
  }
});
EXT.on('update', () => {
  if (SYS.hal && G.mode !== 'pause' && G.mode !== 'title') sysSembunyi(); // dialog cerita terjadwal muncul saat pause
  if (G.mode === 'title') return;
  if (W !== SYS.w) { SYS.w = W; SYS.mau = true; } // masuk/keluar dungeon atau rumah
  const d = G.playT - SYS.simpanT;
  if ((d >= SYS_AUTO || (SYS.mau && d >= SYS_JEDA)) && sysAman()) sysSimpan();
});
// tab disembunyikan / ditutup: simpan segera, kecuali tidak ada waktu main baru sejak simpanan terakhir
const sysSimpanKeluar = () => { if (G.playT > SYS.simpanT) sysSimpan(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { sysJeda(); sysSimpanKeluar(); } });
addEventListener('pagehide', sysSimpanKeluar);

// ---------------- PERIKSA SAVE IMPOR ----------------
// Isi file tidak dipercaya: hanya field yang dikenal yang diambil, tiap nilai dicek tipenya, dan nama item harus ada di game.
const SYS_KUNCI_BURUK = new Set(['__proto__', 'constructor', 'prototype']);
const sysTeks = s => s.replace(/[<>"`&]/g, '').slice(0, 500);
function sysBersih(v, dalam = 0) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return sysTeks(v);
  if (!v || typeof v !== 'object' || dalam > 10) return null;
  if (Array.isArray(v)) return v.slice(0, 20000).map(q => sysBersih(q, dalam + 1));
  const o = {}; for (const k of Object.keys(v)) if (!SYS_KUNCI_BURUK.has(k)) o[sysTeks(k)] = sysBersih(v[k], dalam + 1);
  return o;
}
const sysPetak = k => { const m = /^(\d{1,3}),(\d{1,3})$/.exec(k); return !!m && +m[1] >= 2 && +m[2] >= 2 && +m[1] < OW.w - 2 && +m[2] < OW.h - 2; };
const sysXY = (v, j = 1) => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) && v[0] >= 2 * j && v[1] >= 2 * j && v[0] < (OW.w - 2) * j && v[1] < (OW.h - 2) * j ? [v[0], v[1]] : null;
function sysRumah(h) {
  if (!sysObj(h)) return undefined;
  const o = { lv: sysInt(h.lv, 0, HOME_LV.length - 1), x: null, y: null, job: null, until: null, clr: [], tk: null };
  const at = sysXY([h.x, h.y]); if (at && at.every(Number.isInteger) && at[0] < OW.w - 6 && at[1] < OW.h - 5) [o.x, o.y] = at;
  if (Number.isFinite(h.until)) o.until = h.until;
  if (['go', 'clear', 'build', 'back'].includes(h.job) && o.lv < HOME_LV.length - 1 && o.x != null && (h.job !== 'build' || o.until != null)) o.job = h.job;
  if (Array.isArray(h.clr)) o.clr = h.clr.filter(k => typeof k === 'string' && sysPetak(k));
  o.tk = sysXY(h.tk, TS);
  if (Number.isFinite(h.can)) o.can = sysInt(h.can, 0, CAN_MAX);
  const well = sysXY(h.well); if (well && well.every(Number.isInteger)) o.well = well;
  if (sysObj(h.farm)) {
    o.farm = {};
    for (const k of Object.keys(h.farm)) {
      const q = h.farm[k]; if (!sysPetak(k) || !sysObj(q)) continue;
      const p = o.farm[k] = { g: sysNum(q.g, 0, 1), wet: sysNum(q.wet, 0, 1e9), at: sysNum(q.at, 0, 1e9) };
      if (sysPunya(CROPS, q.c)) p.c = q.c;
      if (sysPunya(PUPUK, q.f)) p.f = q.f;
      if (q.s) p.s = q.s === true ? true : sysNum(q.s, 0, 1e9, 1);
    }
  }
  if (sysObj(h.pond)) { o.pond = {}; for (const k of Object.keys(h.pond)) if (sysPetak(k)) o.pond[k] = sysInt(h.pond[k], 0, 255); }
  return o;
}
// hasil: { s, info, buang } atau { galat }
function sysPeriksa(teks) {
  let s; try { s = JSON.parse(teks); } catch (e) { return { galat: 'File rusak: isinya bukan JSON yang utuh.' }; }
  if (sysObj(s) && 'game' in s) { if (s.game !== 'cyberworld' || !sysObj(s.save)) return { galat: 'File ini bukan save Cyberworld.' }; s = s.save; }
  if (!sysObj(s) || !('lv' in s) || !sysObj(s.inv) || !sysObj(s.flags) || !('x' in s) || !('y' in s)) return { galat: 'File ini bukan save Cyberworld.' };
  if (!Number.isInteger(s.lv) || s.lv < 1 || s.lv > 999) return { galat: 'Save rusak: level tidak masuk akal.' };
  if (![s.x, s.y, s.exp].every(Number.isFinite)) return { galat: 'Save rusak: posisi atau EXP tidak terbaca.' };
  let buang = 0;
  const barang = n => sysPunya(ITEMS, n), daftar = v => Array.isArray(v) ? [...new Set(v.filter(n => barang(n) || n === 'alk' || n === 'btc'))] : undefined;
  const o = { x: s.x, y: s.y, lv: s.lv, exp: sysInt(s.exp, 0, expNeed(s.lv) - 1), playT: sysNum(s.playT, 0, 1e9), alk: sysInt(s.alk, 0, 1e12), btc: sysInt(s.btc, 0, 1e12), inv: {} };
  for (const n of Object.keys(s.inv)) if (barang(n) && Number.isFinite(s.inv[n])) o.inv[n] = sysInt(s.inv[n], 0, 1e6); else buang++;
  o.invOrder = [...new Set([...(daftar(s.invOrder) || []).filter(n => sysPunya(o.inv, n)), ...Object.keys(o.inv)])];
  o.seen = daftar(s.seen);
  o.flags = sysBersih(s.flags);
  if ('cp' in o.flags) { const cp = sysXY(o.flags.cp); if (cp && cp.every(Number.isInteger)) o.flags.cp = cp; else delete o.flags.cp; }
  for (const k of ['tip', 'atip']) if (k in o.flags) o.flags[k] = sysInt(o.flags[k], 0, 1e9);
  o.dst = {}; if (sysObj(s.dst)) for (const id of Object.keys(s.dst)) {
    const d = s.dst[id]; if (SYS_KUNCI_BURUK.has(id) || !sysObj(d)) continue;
    const t = {}; if (sysObj(d.t)) for (const k of Object.keys(d.t)) if (Number.isFinite(d.t[k]) && !SYS_KUNCI_BURUK.has(k)) t[k] = d.t[k];
    o.dst[id] = { t, boss: Number.isFinite(d.boss) ? d.boss : null };
  }
  o.harv = {}; if (sysObj(s.harv)) for (const k of Object.keys(s.harv)) if (Number.isFinite(s.harv[k]) && !SYS_KUNCI_BURUK.has(k)) o.harv[k] = s.harv[k];
  o.home = sysRumah(s.home);
  o.johnWeapon = sysPunya(GEAR, s.johnWeapon) ? s.johnWeapon : null;
  o.equip = {}; if (sysObj(s.equip)) for (const [k] of EQ_SLOTS) o.equip[k] = sysPunya(ARMOR, s.equip[k]) ? s.equip[k] : null;
  if (Array.isArray(s.hot)) { o.hot = Array.from({ length: 10 }, (_, i) => sysPunya(GEAR, s.hot[i]) ? s.hot[i] : null); o.sel = sysInt(s.sel, 0, 9); }
  o.skill = sysPunya(SKILLS, s.skill) ? s.skill : null;
  o.ext = sysObj(s.ext) ? sysBersih(s.ext) : undefined;
  o.opened = Array.isArray(s.opened) ? s.opened.filter(v => typeof v === 'string' || Number.isFinite(v)) : [];
  const t = JSON.stringify(o); return { s: o, teks: t, info: sysRingkas(t), buang };
}
function sysImpor(teks) {
  const r = sysPeriksa(teks);
  if (r.galat) { beep(140, .1); return sysPesan(r.galat + ' Save-mu tidak diubah.', true); }
  const kini = sysRingkas(sysBaca(SAVE_KEY));
  sysTanya('IMPOR SAVE?', [['Isi file', sysBaris(r.info)], ['Save sekarang', kini ? sysBaris(kini) : 'belum ada'],
    kini && 'Save sekarang dicadangkan dulu, lalu diganti isi file. Halaman dimuat ulang.', r.buang > 0 && `${r.buang} item tidak dikenal dilewati.`], 'Impor dan ganti', () => sysGanti(r.teks));
}
$('sysFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 4e6) return sysPesan('File terlalu besar untuk save Cyberworld. Save-mu tidak diubah.', true);
  let t; try { t = await f.text(); } catch (err) { return sysPesan('File tidak bisa dibaca. Save-mu tidak diubah.', true); }
  if (SYS.hal === 'data') sysImpor(t);
};
function sysEkspor() {
  if (G.mode !== 'title') sysSimpan();
  const raw = sysBaca(SAVE_KEY), r = sysRingkas(raw); if (!r) return sysPesan('Belum ada save yang bisa diekspor.', true);
  const isi = JSON.stringify({ game: 'cyberworld', versi: 1, waktu: new Date().toISOString(), save: JSON.parse(raw) });
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: 'application/json' }));
  a.download = `cyberworld-lv${r.lv}-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  sysPesan(`Save diekspor: ${sysBaris(r)}`);
}

// ---------------- HALAMAN MENU ----------------
const SYS_KONTROL = [
  ['WASD / panah', 'Jalan (tahan Shift: lari)'], ['Klik kiri', 'Pakai item yang dipegang'], ['Klik kanan / R', 'Pakai skill'], ['Scroll / 1–0', 'Ganti item yang dipegang'],
  ['E / Enter / Spasi', 'Interaksi, lanjutkan dialog'], ['Klik kiri saat dialog', 'Lanjutkan dialog, atau klik pilihan jawabannya'], ['Q', 'Dodge (kebal sesaat)'], ['I', 'Inventory'], ['P', 'Profile & skill'], ['M', 'Peta'], ['Di peta', 'Scroll / + − zoom · seret atau WASD geser · 0 tampilan penuh · klik patung menyala untuk teleport'], ['J', 'Jurnal misi'], ['Esc', 'Menu pause, atau batal memilih lokasi rumah'],
  ['Di Inventory', 'Panah pilih · E pakai/pasang · 1–0 pasang ke slot · X lepas · G beri pedang ke John'], ['Di Profile', 'Panah pilih · E pasang skill · X lepas'], ['Di toko', 'Tab / Q ganti tab · E beli/jual · X borong/jual semua · Esc tutup'],
];
const sysSaklar = (k, teks) => ({ teks, nilai: SYS_SET[k] ? '[ON]' : '[OFF]', on: SYS_SET[k], aksi: () => sysSetel(k, !SYS_SET[k]), geser: () => sysSetel(k, !SYS_SET[k]) });
const sysGeser = (k, teks) => ({ teks, vol: SYS_SET[k], isi: n => sysSetel(k, n), geser: d => sysSetel(k, Math.max(0, Math.min(10, SYS_SET[k] + d))) });
const sysPilih = (k, teks, daftar) => { // baris dengan beberapa pilihan: klik = berikutnya, kiri/kanan = ganti
  const id = Object.keys(daftar), ganti = d => sysSetel(k, id[(id.indexOf(SYS_SET[k]) + d + id.length) % id.length]);
  return { teks, nilai: '< ' + daftar[SYS_SET[k]][0] + ' >', aksi: () => ganti(1), geser: ganti };
};
const sysMode = (aksi, kini) => MODE_ID.map(k => ({ teks: MODE[k].nama + (k === kini ? ' (dipakai)' : ''), nilai: MODE[k].ket, aksi: () => aksi(k) }));
const SYS_HAL = {
  menu: () => ({ judul: 'SISTEM DIJEDA', ket: '[Esc] lanjut', info: [['Karakter', `Lv ${G.lv} · ${rankOf(G.lv)}`], ['Waktu main', sysDurasi(G.playT)]], baris: [
    { teks: 'Lanjut', aksi: sysTutup },
    { teks: 'Simpan', aksi: () => { const ok = sysSimpan(); if (ok) chime(); sysPesan(ok ? 'Progres tersimpan.' : sysAlasan(), !ok); } },
    { teks: 'Tingkat kesulitan', nilai: mode().nama, aksi: () => sysKeMode('mode', MODE_S.k) },
    { teks: 'Pengaturan', aksi: () => sysKe('setelan') }, { teks: 'Kontrol', aksi: () => sysKe('kontrol') }, { teks: 'Data', aksi: () => sysKe('data') },
    { teks: 'Kembali ke judul', aksi: sysKeJudul },
  ] }),
  judul: () => ({ judul: 'PENGATURAN & DATA', ket: '[Esc] tutup', baris: [
    { teks: 'Pengaturan', aksi: () => sysKe('setelan') }, { teks: 'Kontrol', aksi: () => sysKe('kontrol') }, { teks: 'Data', aksi: () => sysKe('data') }, { teks: 'Tutup', aksi: sysTutup },
  ] }),
  mode: () => ({ judul: 'TINGKAT KESULITAN', ket: '[Esc] kembali', info: ['Bisa diganti kapan saja, kecuali saat melawan boss.'], baris: [
    ...sysMode(k => { if (!modeBisa()) return sysPesan('Selesaikan dulu pertarungan boss-nya.', true); modeSetel(k); sysMinta(); sysGambar(); sysPesan(`Tingkat kesulitan: ${mode().nama}.`); }, MODE_S.k), { teks: 'Kembali', aksi: sysMundur },
  ] }),
  modeBaru: () => ({ judul: 'PILIH KESULITAN', ket: '[Esc] batal', info: ['Bisa diganti nanti di menu Esc.'], baris: [...sysMode(sysMulai), { teks: 'Batal', aksi: sysMundur }] }),
  setelan: () => ({ judul: 'PENGATURAN', ket: '[Esc] kembali · kiri/kanan ubah', baris: [
    sysGeser('musik', 'Volume musik'), sysGeser('efek', 'Volume efek'), sysSaklar('bisu', 'Bisu'), sysSaklar('getar', 'Getaran layar'),
    { ...sysPilih('kursor', 'Warna kursor', KURSOR), gambar: () => kursorGambar(KURSOR[SYS_SET.kursor][1], SYS_SET.ukuran) }, sysPilih('ukuran', 'Ukuran kursor', KURSOR_UK), sysSaklar('tes', 'Mode tes (cheat ` dan F9)'), { teks: 'Kembali', aksi: sysMundur },
  ] }),
  kontrol: () => ({ judul: 'KONTROL', ket: '[Esc] kembali · panah gulir', gulir: true, info: [...SYS_KONTROL, ...(SYS_SET.tes ? [['` (backtick)', 'Mode tes: naik 1 level'], ['F9', 'Mode tes: semua item, Lencana Kali, Lv 30, John']] : [])], baris: [{ teks: 'Kembali', aksi: sysMundur }] }),
  data: () => {
    const l = sysCadangan(), kini = sysRingkas(sysBaca(SAVE_KEY));
    return { judul: 'DATA SAVE', ket: '[Esc] kembali', info: [['Save sekarang', kini ? sysBaris(kini) : hasSave() ? 'rusak' : 'belum ada']], baris: [
      { teks: 'Ekspor ke file .json', aksi: sysEkspor, mati: !kini && G.mode === 'title' }, { teks: 'Impor dari file', aksi: () => $('sysFile').click() },
      ...l.map((c, i) => ({ teks: `Pulihkan cadangan ${i + 1}`, nilai: `${sysBaris(sysRingkas(c.data))} · ${sysTanggal(c.t)}`, aksi: () => sysTanya('PULIHKAN CADANGAN?',
        [['Cadangan', sysBaris(sysRingkas(c.data))], ['Save sekarang', kini ? sysBaris(kini) : 'belum ada'], 'Save sekarang ikut dicadangkan, jadi bisa ditukar lagi. Halaman dimuat ulang.'], 'Pulihkan', () => sysPulihkan(c)) })),
      ...(l.length ? [] : [{ teks: 'Pulihkan cadangan', nilai: 'belum ada', mati: true }]), { teks: 'Kembali', aksi: sysMundur },
    ] };
  },
  tanya: () => ({ judul: SYS.tanya.judul, ket: '[Esc] batal', info: SYS.tanya.info, baris: [{ teks: 'Batal', aksi: sysMundur }, { teks: SYS.tanya.ya, bahaya: true, aksi: SYS.tanya.aksi }] }),
};
const sysTanggal = t => { const d = new Date(t); return isNaN(d) ? '?' : d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
const sysAlasan = () => W.arena ? 'Tidak bisa menyimpan di Ruang Root.' : SYS.mati ? 'Penyimpanan dimatikan karena save tidak termuat utuh.' : SYS.gagal ? 'Gagal: penyimpanan browser tidak tersedia.' : 'Belum bisa menyimpan sekarang. Tunggu adegannya selesai.';

function sysGambar(pesan) {
  if (!SYS.hal) return;
  const H = SYS_HAL[SYS.hal](), isi = $('sysIsi'), info = $('sysInfo'), buat = (tag, kls, teks) => { const d = document.createElement(tag); d.className = kls; if (teks != null) d.textContent = teks; return d; };
  SYS.H = H; $('sysJudul').textContent = H.judul; $('sysKet').textContent = H.ket;
  info.replaceChildren(...(H.info || []).filter(Boolean).map(b => {
    if (!Array.isArray(b)) return buat('p', 'snote', b);
    const r = buat('div', 'sinfo'); r.append(buat('b', '', b[0]), buat('span', '', b[1])); return r;
  }));
  info.className = H.gulir ? 'gulir' : ''; info.hidden = !info.childNodes.length;
  SYS.pilih = Math.max(0, Math.min(H.baris.length - 1, SYS.pilih));
  isi.replaceChildren(...H.baris.map((b, i) => {
    const r = buat('div', 'sysrow' + (b.mati ? ' mati' : '') + (b.bahaya ? ' bahaya' : '')); r.setAttribute('role', 'button');
    r.append(buat('span', 'st', b.teks));
    if (b.vol != null) {
      const v = buat('span', 'svol');
      for (let n = 1; n <= 10; n++) { const k = buat('i', n <= b.vol ? 'on' : ''); k.onclick = e => { e.stopPropagation(); SYS.pilih = i; b.isi(n === 1 && b.vol === 1 ? 0 : n); }; v.append(k); }
      v.append(buat('em', '', b.vol * 10 + '%')); r.append(v);
    } else if (b.nilai) r.append(buat('span', 'sv' + (b.on === undefined ? ' kecil' : b.on ? ' on' : ''), b.nilai));
    if (b.gambar) { const im = buat('img', 'skur'); im.src = b.gambar(); im.alt = ''; r.insertBefore(im, r.lastChild); }
    r.onpointermove = () => { if (SYS.pilih !== i) { SYS.pilih = i; sysTandai(); } };
    r.onclick = () => { SYS.pilih = i; sysTandai(); if (b.aksi && !b.mati) { beep(600, .04); b.aksi(); } };
    return r;
  }));
  sysTandai(); if (!pesan) sysPesan('');
}
const sysTandai = () => [...$('sysIsi').children].forEach((r, i) => { r.classList.toggle('sel', i === SYS.pilih); if (i === SYS.pilih) r.scrollIntoView({ block: 'nearest' }); });
function sysPesan(t, buruk) { const el = $('sysPesan'); el.textContent = t; el.className = buruk ? 'bad' : ''; }
function sysKe(hal) { SYS.tumpuk.push([SYS.hal, SYS.pilih]); SYS.hal = hal; SYS.pilih = 0; sysGambar(); $('sysInfo').scrollTop = 0; }
function sysKeMode(hal, k) { if (SYS.hal) sysKe(hal); else sysBuka(hal); SYS.pilih = MODE_ID.indexOf(k); sysTandai(); }
function sysMundur() { const p = SYS.tumpuk.pop(); if (!p || !p[0]) return sysTutup(); [SYS.hal, SYS.pilih] = p; sysGambar(); }
function sysTanya(judul, info, ya, aksi) { SYS.tanya = { judul, info, ya, aksi }; if (SYS.hal) sysKe('tanya'); else sysBuka('tanya'); }
function sysBuka(hal) {
  SYS.hal = hal; SYS.tumpuk = []; SYS.pilih = 0; $('sysMenu').hidden = false;
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  sysGambar();
}
function sysSembunyi() { SYS.hal = null; SYS.tumpuk = []; $('sysMenu').hidden = true; }
function sysTutup() { sysSembunyi(); if (G.mode === 'pause') { G.mode = 'play'; G.press = false; keys.Mouse0 = false; } }
// Pause hanya dari mode play. Tidak saat Bob tumbang: dialog & cutscene-nya sudah terjadwal.
function sysJeda() {
  if (G.mode !== 'play' || SYS.hal || (W.arena && ((G.flags.bobDown && !W.rekaman) || W.mons.some(m => m.dying)))) return false;
  G.mode = 'pause'; G.shake = 0; G.press = false; for (const k in keys) keys[k] = false;
  sysBuka('menu'); return true;
}
addEventListener('blur', sysJeda);
function sysKeJudul() {
  const pergi = () => { SYS.mati = true; SYS.muatUlang(); };
  if (sysSimpan()) return pergi();
  sysTanya('KEMBALI KE JUDUL?', [sysAlasan(), 'Progres sejak simpanan terakhir akan hilang.'], 'Tetap keluar', pergi);
}

EXT.on('key', (code, e) => {
  if (SYS.hal) {
    const b = SYS.H.baris, n = b.length;
    if (code !== 'F5' && code !== 'F11' && code !== 'F12' && !e.ctrlKey && !e.metaKey) e.preventDefault();
    if (code === 'Escape') { beep(500, .04); sysMundur(); }
    else if (code === 'ArrowUp' || code === 'KeyW' || code === 'ArrowDown' || code === 'KeyS') {
      const d = code === 'ArrowUp' || code === 'KeyW' ? -1 : 1;
      if (SYS.H.gulir) $('sysInfo').scrollTop += d * 70;
      else { do SYS.pilih = (SYS.pilih + d + n) % n; while (b[SYS.pilih].mati); sysTandai(); beep(700, .03); }
    } else if (['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(code)) { const q = b[SYS.pilih]; if (q.geser) q.geser(code === 'ArrowLeft' || code === 'KeyA' ? -1 : 1); }
    else if (code === 'Enter' || code === 'KeyE' || code === 'Space') { const q = b[SYS.pilih]; if (q.aksi && !q.mati) { beep(600, .04); q.aksi(); } }
    return true;
  }
  if (G.mode === 'title') {
    if (code === 'Enter') { e.preventDefault(); if (sysRingkas(sysBaca(SAVE_KEY))) sysLanjut(); else sysBaru(); return true; }
    if (code === 'Escape') { sysBuka('judul'); return true; }
    return;
  }
  if (G.mode !== 'play') return;
  if ((code === 'Backquote' || code === 'F9') && !SYS_SET.tes) { e.preventDefault(); toast('Mode tes masih OFF', 'Nyalakan di Esc > Pengaturan untuk memakai cheat.', 2600); return true; } // cheat hanya di mode tes
  if (code === 'Escape' && !G.place && sysJeda()) { beep(500, .04); return true; }
});

// ---------------- LAYAR JUDUL ----------------
const sysLanjut = () => { if (G.mode === 'title') startGame(true); };
function sysBaru() {
  if (G.mode !== 'title') return;
  if (!hasSave()) return sysKeMode('modeBaru', 'medium');
  const raw = sysBaca(SAVE_KEY), r = sysRingkas(raw);
  sysTanya('MULAI BARU?', [...(r ? [['Level', r.lv], ['Rank', r.rank], ['Waktu main', r.main]] : [['Save lama', 'rusak, tidak bisa dibaca']]),
    'Save lama dipindah ke cadangan. Kamu bisa memulihkannya lewat Pengaturan & Data > Data.'], 'Mulai Baru', () => sysKeMode('modeBaru', 'medium'));
}
function sysMulai(k) { // dari halaman PILIH KESULITAN
  if (hasSave() && !sysCadangkan(sysBaca(SAVE_KEY))) return sysPesan('Gagal membuat cadangan (penyimpanan penuh). Save lama tidak diubah.', true);
  sysSembunyi(); modeSetel(k); startGame(false);
}
function sysJudul() {
  const r = sysRingkas(sysBaca(SAVE_KEY)), b = $('btnLoad'); b.disabled = !r;
  b.replaceChildren('LANJUTKAN'); const k = document.createElement('small'); if (r || hasSave()) { k.textContent = r ? `Lv ${r.lv} · ${r.rank}` : 'save rusak'; b.append(k); }
  $('titleScr').querySelector('.hint').textContent = `ENTER untuk ${r ? 'melanjutkan' : 'mulai'} · ESC pengaturan`;
}
$('btnNew').onclick = sysBaru; $('btnLoad').onclick = sysLanjut; $('btnSys').onclick = () => sysBuka('judul');
sysJudul();
$('help').append(' · Esc menu');
