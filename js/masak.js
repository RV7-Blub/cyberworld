'use strict';
// ============================================================
//  CYBERWORLD - masak.js
//  Memasak di kompor rumah dari hasil kebun, jatuhan malware, ikan (mancing.js), dan bumbu Warung Cache.
//  Ada makanan pemulih dan makanan buff. Hanya satu buff makanan yang aktif, sisa waktunya ikut tersimpan.
//  Dimuat setelah peti.js dan sebelum game.js. game.js membaca buff lewat masakBuff().
// ============================================================

// ---------------- DATA ----------------
const BUMBU_N = 5, BUMBU_HARGA = 60; // sekali beli di Warung Cache
const MASAK_JATUH = { slime: ['Jeli Slime', .4], frog: ['Paha Kodok', .4] };
Object.assign(MAT_ITEMS, {
  'Jeli Slime': { icon: 'b_jeli', type: 'Bahan masak', desc: 'Jeli kenyal sisa Spam Slime. Sudah disaring: 0 surat promosi.\nKadang jatuh dari Spam Slime. Bisa dijual ke Mandor Make.' },
  'Paha Kodok': { icon: 'b_kodok', type: 'Bahan masak', desc: 'Dari Phish Frog. Kali ini umpannya kamu yang makan.\nKadang jatuh dari Phish Frog. Bisa dijual ke Mandor Make.' },
  'Bumbu Dasar': { icon: 'b_bumbu', type: 'Bahan masak', desc: 'Garam, bawang, dan rahasia Mpok Cache. Garamnya acak untuk tiap porsi, seperti hash yang baik.\nDijual di Warung Cache, Kampung Open Source.' },
});
MANDOR_SHOP.sell.push({ item: 'Jeli Slime', price: 8, cur: 'alk' }, { item: 'Paha Kodok', price: 14, cur: 'alk' });

const K_ = 'Kentang Chip', T_ = 'Tomat Token', C_ = 'Cabai Overclock', J_ = 'Jagung Kernel', P_ = 'Padi Paket', W_ = 'Wortel Vektor', B_ = 'Bumbu Dasar', S_J = 'Jeli Slime', S_K = 'Paha Kodok';
// hp / cpu = bagian dari maksimal. buff = [jenis, nilai, lama (detik waktu main), keterangan]. khas = istri yang membuatnya tahan 1,5x lebih lama
const MASAKAN = {
  'Kentang Bakar Chip': { icon: 'm1', bahan: { [K_]: 2 }, hp: .25, desc: 'Dibakar sampai suhu CPU ideal. Renyah di luar, dingin di benchmark.' },
  'Jagung Bakar Kernel': { icon: 'm2', bahan: { [J_]: 2 }, cpu: .4, desc: 'Kernel-nya dipanggang, bukan panic.' },
  'Sup Tomat Token': { icon: 'm3', bahan: { [T_]: 2, [B_]: 1 }, hp: .4, desc: 'Hangat dan autentik. Satu sendok, satu sesi.' },
  'Nasi Hangat': { icon: 'm4', bahan: { [P_]: 2 }, hp: .2, cpu: .2, desc: 'Paket lengkap tanpa header. Dimakan dengan apa saja jadi benar.' },
  'Tumis Vektor': { icon: 'm5', bahan: { [W_]: 2, [B_]: 1 }, cpu: .6, desc: 'Punya besar dan arah. Arahnya ke perut.' },
  'Puding Slime': { icon: 'm6', bahan: { [S_J]: 2, [J_]: 1 }, hp: .35, cpu: .35, desc: 'Masih bergoyang sedikit. Itu normal. Mungkin.' },
  'Nasi Goreng Root': { icon: 'm7', bahan: { [P_]: 2, [C_]: 1, [T_]: 1, [B_]: 1 }, hp: .7, cpu: .5, desc: 'Digoreng dengan hak akses penuh. sudo pakai telur, tapi telurnya habis.' },
  'Sambal Overclock': { icon: 'm8', bahan: { [C_]: 3, [T_]: 1, [B_]: 1 }, buff: ['atk', .2, 180, 'Damage +20%'], khas: 'ruby', desc: 'Pedasnya melewati batas pabrik. Garansi hangus.' },
  'Bubur Firewall': { icon: 'm9', bahan: { [P_]: 2, [K_]: 2, [B_]: 1 }, buff: ['tahan', .15, 180, 'Damage masuk -15%'], desc: 'Tebal, lembut, dan menolak semua koneksi yang tidak dikenal.' },
  'Kari Kernel': { icon: 'm10', bahan: { [K_]: 2, [W_]: 2, [C_]: 1, [B_]: 1 }, buff: ['hp', .2, 240, 'Integrity maksimal +20%'], desc: 'Dimasak pelan di ring 0. Kuahnya punya akses ke segalanya.' },
  'Jus Bandwidth': { icon: 'm11', bahan: { [W_]: 3, [T_]: 1 }, buff: ['lari', .15, 240, 'Kecepatan +15%'], desc: 'Sekali teguk, ping turun jadi satu digit.' },
  'Popcorn Cache': { icon: 'm12', bahan: { [J_]: 3, [B_]: 1 }, buff: ['cpu', 1, 240, 'CPU pulih 2x lebih cepat'], khas: 'nova', desc: 'Meletup sekali, dinikmati berkali-kali. Itu gunanya cache.' },
  'Kodok Goreng Phish': { icon: 'm13', bahan: { [S_K]: 2, [C_]: 1, [B_]: 1 }, buff: ['crit', .1, 180, 'Peluang CRITICAL +10%'], desc: 'Selamat! Anda memenangkan lauk! Yang ini sungguhan.' },
  'Sop Regenerasi': { icon: 'm14', bahan: { [S_J]: 2, [W_]: 1, [K_]: 1, [B_]: 1 }, buff: ['regen', .01, 120, 'Integrity pulih 1% per detik'], khas: 'selena', desc: 'Resep dari jilid ketujuh. Lukamu dipulihkan dari cadangan, sedikit demi sedikit.' },
  'Bento Keluarga': { icon: 'm15', bahan: { [P_]: 2, [S_K]: 1, [W_]: 1, [T_]: 1 }, buff: ['rezeki', .15, 300, 'EXP dan ALK dari malware +15%'], desc: 'Ada catatan kecil di dalamnya: "Hati-hati di jalan. Jangan lupa commit."' },
  'Nasi Teri Ping': { icon: 'm16', bahan: { 'Teri Ping': 2, [P_]: 2 }, hp: .35, cpu: .25, desc: 'Terinya dikirim, terinya kembali, terinya habis. Packet loss 100%.' },
  'Pepes Mujair Merge': { icon: 'm17', bahan: { 'Mujair Merge': 2, [T_]: 1, [B_]: 1 }, hp: .55, cpu: .3, desc: 'Dibungkus daun, dikukus tanpa konflik. Bukanya satu lapis saja, bukan force push.' },
  'Bandeng Presto Cipher': { icon: 'm18', bahan: { 'Bandeng Base64': 2, [C_]: 1, [B_]: 1 }, buff: ['tahan', .15, 180, 'Damage masuk -15%'], desc: 'Dipresto sampai durinya lunak. Yang keras sekarang pertahananmu.' },
};
const MASAK_ID = Object.keys(MASAKAN);
const persen = v => Math.round(v * 100) + '%';
const masakEfek = n => { const q = MASAKAN[n]; return q.buff ? q.buff[3] : [q.hp && `Integrity ${persen(q.hp)}`, q.cpu && `CPU ${persen(q.cpu)}`].filter(Boolean).join(' · '); };
for (const n of MASAK_ID) {
  const q = MASAKAN[n];
  FARM_GEAR[n] = { icon: q.icon, type: 'bertahan', cpu: 0, cd: 1, kind: 'heal', stack: true, makan: true, col: q.buff ? C.y : C.lg };
  MAT_ITEMS[n] = { icon: q.icon, type: q.buff ? 'Makanan buff · item hotbar' : 'Makanan · item hotbar', act: 'Makan', use: () => masakMakan(n),
    desc: q.desc + (q.buff ? `\n${q.buff[3]} selama ${q.buff[2] / 60} menit. Menggantikan buff makanan sebelumnya.` : `\nMemulihkan ${masakEfek(n)}.`) };
}

// ---------------- BUFF ----------------
const BUFF = { n: null, sisa: 0 };
const masakBuff = k => BUFF.sisa > 0 && MASAKAN[BUFF.n].buff[0] === k ? MASAKAN[BUFF.n].buff[1] : 0;
const masakIstri = n => KEL.tahap === 2 && KEL.istri === MASAKAN[n].khas;
const masakLama = n => MASAKAN[n].buff[2] * (masakIstri(n) ? 1.5 : 1);
const masakHud = () => BUFF.sisa > 0 ? `🍲 ${BUFF.n}: ${MASAKAN[BUFF.n].buff[3]} (${mmss(BUFF.sisa)})` : '';
function masakMakan(n) { // true = habis dimakan
  const q = MASAKAN[n], p = G.p;
  if (q.buff) {
    const h0 = maxHP(); BUFF.n = n; BUFF.sisa = masakLama(n); const h1 = maxHP();
    G.hp = Math.min(h1, G.hp + Math.max(0, h1 - h0)); floatText(p.x, p.y - 36, q.buff[3], C.y); burst(p.x, p.y - 14, [C.y, C.o, C.w], 16, 45);
    toast(n, `${q.buff[3]} selama ${mmss(BUFF.sisa)}` + (masakIstri(n) ? ` · resep khas ${kelIstri().nama}` : ''), 2400); return true;
  }
  if (!(q.hp && G.hp < maxHP()) && !(q.cpu && G.cpu < maxCPU())) { toast(q.hp && q.cpu ? 'Integrity dan CPU sudah penuh' : q.hp ? 'Integrity sudah penuh' : 'CPU sudah penuh'); return false; }
  if (q.hp) { const k = Math.round(maxHP() * q.hp); G.hp = Math.min(maxHP(), G.hp + k); floatText(p.x, p.y - 34, `+${k}`, C.lg); }
  if (q.cpu) { const k = Math.round(maxCPU() * q.cpu); G.cpu = Math.min(maxCPU(), G.cpu + k); floatText(p.x, p.y - 46, `+${k} CPU`, C.c); }
  return true;
}
EXT.on('update', dt => { // hanya berjalan saat bermain: dialog, toko, dan memasak tidak menghabiskan waktunya
  if (G.mode !== 'play' || !(BUFF.sisa > 0)) return;
  const r = masakBuff('regen'); if (r && G.hp > 0) G.hp = Math.min(maxHP(), G.hp + maxHP() * r * dt);
  if ((BUFF.sisa -= dt) > 0) return;
  const n = BUFF.n; BUFF.n = null; BUFF.sisa = 0; G.hp = Math.min(G.hp, maxHP()); toast('Efek makanan habis', n, 1800); beep(300, .08, 'triangle', .04);
});
EXT.on('kill', m => {
  const q = MASAK_JATUH[m.type]; if (!q || m.minion || Math.random() >= q[1]) return;
  addItem(q[0]); floatText(m.x, m.y - 14, `+1 ${q[0]}`, C.lg);
});

// ---------------- MEMASAK ----------------
const masakPunya = n => (G.inv[n] || 0) + petiPunya(n);
const masakMaks = n => Math.min(10, ...Object.entries(MASAKAN[n].bahan).map(([b, k]) => Math.floor(masakPunya(b) / k)));
function masakBuat(n, k) {
  if (k < 1 || masakMaks(n) < k) return false;
  for (const [b, q] of Object.entries(MASAKAN[n].bahan)) { // dari tas dulu, sisanya dari peti
    let sisa = q * k; const tas = Math.min(sisa, G.inv[b] || 0); if (tas) { G.inv[b] -= tas; sisa -= tas; }
    while (sisa-- > 0) petiKeluar(b);
  }
  petiKeTas(n, k); buildHotbar(); return true; // tanpa pop-up ITEM BARU, karena menutupi layar masak
}

// ---------------- LAYAR MASAK ----------------
const MASAK_TAB = [['semua', 'SEMUA', () => true], ['pulih', 'PEMULIH', n => !MASAKAN[n].buff], ['buff', 'BUFF', n => !!MASAKAN[n].buff]];
const MSK = { tab: 0, sel: 0 };
const masakList = () => MASAK_ID.filter(MASAK_TAB[MSK.tab][2]);
function masakBuka() { G.mode = 'masak'; MSK.sel = 0; $('masak').hidden = false; masakGambar(); beep(500, .05, 'triangle', .05); }
function masakTutup() { $('masak').hidden = true; G.mode = 'play'; save(); }
function masakAksi(banyak) {
  const n = masakList()[MSK.sel]; if (!n) return beep(140, .08);
  const m = masakMaks(n), k = banyak ? m : 1;
  if (m < 1) { beep(140, .08); return toast('Bahan kurang', 'Yang kurang diberi tanda ✕.', 1500); }
  masakBuat(n, k); [180, 240, 320].forEach((f, i) => setTimeout(() => beep(f, .07, 'triangle', .04), i * 70)); setTimeout(chime, 230);
  toast(`${n}${k > 1 ? ' x' + k : ''} matang!`, 'Masuk ke tas. Makan dari inventory [I] atau pasang di hotbar.', 2200); masakGambar();
}
function masakGambar() {
  const L = masakList(), tb = $('masakTabs'), ul = $('masakList'), d = $('masakDetail'); MSK.sel = Math.max(0, Math.min(L.length - 1, MSK.sel)); tb.innerHTML = ul.innerHTML = d.innerHTML = '';
  const el = (p, tag, cls, t) => { const e = document.createElement(tag); e.className = cls; if (t != null) e.textContent = t; p.appendChild(e); return e; }, ikon = (p, i) => { const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[i], 0, 0); p.appendChild(c); };
  MASAK_TAB.forEach(([, t], i) => el(tb, 'button', i === MSK.tab ? 'on' : '', t).onclick = () => { MSK.tab = i; MSK.sel = 0; masakGambar(); beep(700, .02); });
  L.forEach((n, i) => {
    const m = masakMaks(n), r = el(ul, 'div', 'srow' + (i === MSK.sel ? ' sel' : '') + (m ? '' : ' no')); ikon(r, MASAKAN[n].icon);
    const s = el(r, 'div', 'snm', n); el(s, 'div', 'mefek' + (MASAKAN[n].buff ? ' buff' : ''), masakEfek(n)); el(r, 'div', 'mjml', m ? `bisa ${m}` : 'kurang');
    r.onclick = () => { if (MSK.sel === i) return masakAksi(false); MSK.sel = i; masakGambar(); beep(700, .02); };
    if (i === MSK.sel) r.scrollIntoView({ block: 'nearest' });
  });
  const n = L[MSK.sel]; if (!n) return el(d, 'div', 'dd', 'Belum ada resep di sini.');
  const q = MASAKAN[n], m = masakMaks(n);
  el(d, 'div', 'dn', n); el(d, 'div', 'dt', q.buff ? `${q.buff[3]} · ${mmss(masakLama(n))}` : `Memulihkan ${masakEfek(n)}`); el(d, 'div', 'dd', q.desc);
  for (const [b, k] of Object.entries(q.bahan)) { const ada = masakPunya(b), r = el(d, 'div', 'mbahan' + (ada >= k ? '' : ' kurang')); ikon(r, ITEMS[b].icon); el(r, 'span', '', `${ada >= k ? '✓' : '✕'} ${b}`); el(r, 'b', '', `${ada}/${k}`); }
  if (q.khas && KEL.tahap === 2) el(d, 'div', 'dt', masakIstri(n) ? `Resep khas ${kelIstri().nama}: tahan 1,5x lebih lama.` : `Resep khas ${CALON[q.khas].nama}.`);
  if (G.inv[n] > 0) el(d, 'div', 'dt', `Di tas: ${G.inv[n]}`);
  el(d, 'button', 'da' + (m ? '' : ' no'), m ? '[E] masak 1' : '✕ bahan kurang').onclick = () => masakAksi(false);
  if (m > 1) el(d, 'button', 'da', `[X] masak ${m}`).onclick = () => masakAksi(true);
}
EXT.on('key', (code, e) => {
  if (G.mode !== 'masak') return false;
  if (!e.ctrlKey && !e.metaKey && !/^F\d/.test(code)) e.preventDefault();
  const N = MASAK_TAB.length, t = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, Tab: 1, KeyQ: 1 }[code], v = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code], L = masakList().length;
  if (code === 'Escape' || code === 'KeyI') masakTutup();
  else if (code === 'KeyE' || code === 'Enter' || code === 'Space') masakAksi(false);
  else if (code === 'KeyX') masakAksi(true);
  else if (t) { MSK.tab = (MSK.tab + t + N) % N; MSK.sel = 0; masakGambar(); beep(700, .02); }
  else if (v && L) { MSK.sel = (MSK.sel + v + L) % L; masakGambar(); beep(700, .02); }
  return true;
});
EXT.on('inter', I => { if (W.home) for (const o of W.objects) if (o.type === 'h_stove') I.push({ kind: 'masak', x: o.x * TS + 8, y: o.y * TS + 18, label: 'Masak', r: 28, fn: masakBuka }); });

// ---------------- SAVE ----------------
EXT.store('masak', () => ({ n: BUFF.n, sisa: BUFF.sisa }), s => {
  BUFF.n = null; BUFF.sisa = 0; if (!s || !Object.prototype.hasOwnProperty.call(MASAKAN, s.n) || !MASAKAN[s.n].buff || !(s.sisa > 0)) return;
  BUFF.n = s.n; BUFF.sisa = Math.min(s.sisa, MASAKAN[s.n].buff[2] * 1.5);
});

// ---------------- GAMBAR ----------------
function masakSprites() {
  const I = SPR.item, L = LEAF[0], PT = ['#7a8cac', '#a8b8cc', '#dce6f0', '#f4f8fc', '#ffffff'], titik = (A, L, c) => { for (const [x, y] of L) A.on(x, y, 1, 1, c); };
  const buat = (k, fn) => { I[k] = art(16, 16, fn); };
  const piring = A => { A.ell(8, 12, 7.2, 2.8, PT); A.ell(8, 11.4, 5, 1.6, [PT[1], PT[1], PT[2], PT[2], PT[3]], { sep: false }); };
  const uap = A => { A.p(5, 1, 1, 2, '#e8f0f8'); A.p(6, 0, 1, 1, '#e8f0f8'); A.p(10, 0, 1, 2, '#e8f0f8'); A.p(9, 2, 1, 1, '#e8f0f8'); };
  const mangkuk = (A, warna, isi) => { A.poly([[1, 8], [15, 8], [12.4, 14.6], [3.6, 14.6]], ramp5(warna)); A.on(2, 10, 12, 1, '#ffffff'); A.ell(8, 8, 7, 2.6, ramp5(isi)); };
  // bahan
  buat('b_jeli', A => { A.ell(8, 9.5, 6, 5, ['#1f8a4c', '#38b764', '#6cd880', '#a7f070', '#e8ffc0']); A.on(5, 7, 2, 2, '#ffffff'); titik(A, [[10, 10], [7, 12], [11, 8]], '#38b764'); });
  buat('b_kodok', A => { A.ell(6, 6, 4.6, 4, ramp5('#7cbc58'), { rot: .7 }); A.limb([[8, 8], [12, 11]], 1.8, 1.2, ramp5('#7cbc58')); A.limb([[12, 11], [14, 13]], 1.1, 1, PT); A.p(13, 11, 2, 2, '#ffffff'); A.on(4, 4, 2, 1, '#d8f4b0'); });
  buat('b_bumbu', A => { A.box(4, 5, 8, 10, ['#8a6a4a', '#b89468', '#e8d4a8', '#f8ecd0', '#ffffff']); A.on(4, 9, 8, 5, '#c4602c'); titik(A, [[5, 10], [8, 11], [10, 10], [6, 13], [9, 13]], '#ffcd75'); A.box(5, 2, 6, 3, ramp5(C.r)); });
  // hasil kebun baru
  buat('c_padi', A => { for (const [x, d] of [[5, -1], [8, 0], [11, 1]]) { A.limb([[8, 15], [x, 8], [x + d * 2, 3]], .8, .6, ramp5('#8a9a3c')); for (let i = 0; i < 4; i++) { A.p(x + d * (3 - i) * .6 - 1, 3 + i * 2, 1, 2, '#f0c850'); A.p(x + d * (3 - i) * .6 + 1, 2 + i * 2, 1, 2, '#d8a030'); } } A.p(6, 11, 5, 1, C.r); });
  buat('c_wortel', A => { for (const [x, y] of [[10, 0], [13, 1], [14, 4]]) A.limb([[11, 5], [x, y]], 1.1, .8, ramp5(L[3])); A.poly([[8, 3], [13, 8], [2, 15]], ramp5('#f08030')); A.on(8, 7, 2, 1, '#b04c18'); A.on(6, 10, 2, 1, '#b04c18'); A.on(8, 5, 1, 2, '#ffd0a0'); });
  // makanan
  buat('m1', A => { piring(A); const K = ramp5('#c4925a'); A.ell(6, 9, 4, 3, K, { rot: -.2 }); A.ell(10.6, 7.6, 3.8, 3, K, { rot: .3 }); titik(A, [[4, 8], [6, 10], [9, 7], [12, 8]], '#5c3a1c'); A.on(5, 7, 3, 1, '#fff0a8'); uap(A); });
  buat('m2', A => { piring(A); const J = ramp5('#f0b52c'); A.ell(8, 7.6, 6.4, 3, J, { rot: -.3 }); for (let x = 3; x < 14; x += 2) A.on(x, 9 - x * .28, 1, 3, J[1]); titik(A, [[5, 8], [8, 7], [11, 6]], '#5c3a1c'); A.p(13, 4, 3, 1, C.lbr); });
  buat('m3', A => { mangkuk(A, '#3b6bd0', '#d8353c'); A.on(5, 7, 2, 1, L[4]); A.on(9, 8, 2, 1, L[4]); A.on(7, 8, 1, 1, '#ffffff'); uap(A); });
  buat('m4', A => { A.ell(8, 7, 5.6, 4.6, PT); titik(A, [[5, 6], [8, 4], [10, 6], [7, 7]], PT[1]); A.poly([[1, 9], [15, 9], [12.4, 14.6], [3.6, 14.6]], ramp5('#3a8f80')); A.on(2, 11, 12, 1, '#ffffff'); uap(A); });
  buat('m5', A => { piring(A); for (const [x, y, c] of [[4, 9, '#f08030'], [7, 7, L[3]], [10, 9, '#f08030'], [8, 10, L[4]], [12, 8, L[3]], [5, 6, '#f08030']]) A.ell(x, y, 2, 1.5, ramp5(c)); });
  buat('m6', A => { piring(A); A.poly([[4, 11], [5, 4], [11, 4], [12, 11]], ['#1f8a4c', '#38b764', '#6cd880', '#a7f070', '#e8ffc0']); A.ell(8, 4.4, 3, 1.3, ramp5('#f0b52c')); A.p(7, 1, 2, 2, C.r); A.on(6, 6, 1, 3, '#ffffff'); });
  buat('m7', A => { piring(A); A.ell(8, 8, 5.6, 3.8, ramp5('#d08a3c')); titik(A, [[5, 8], [7, 6], [11, 8], [9, 9]], C.r); titik(A, [[6, 9], [10, 6], [4, 9]], L[4]); A.ell(8, 5, 2.8, 1.6, PT); A.p(7, 4, 2, 2, C.y); });
  buat('m8', A => { A.poly([[2, 8], [14, 8], [12, 13.6], [4, 13.6]], STONE); A.ell(8, 8, 6, 2.6, ramp5('#e03a2c')); titik(A, [[5, 8], [9, 7], [11, 8]], '#ffcd75'); A.limb([[10, 7], [14, 1]], 1.2, 1.4, STONE); A.on(5, 7, 2, 1, '#ffa08a'); });
  buat('m9', A => { mangkuk(A, '#c4583a', '#f0e4c0'); A.p(7, 7, 2, 1, C.y); titik(A, [[4, 8], [11, 7]], L[3]); A.on(7, 11, 2, 2, C.y); uap(A); });
  buat('m10', A => { piring(A); A.ell(5, 9, 3.4, 2.8, PT); A.ell(10.6, 9, 4, 2.6, ramp5('#c87a28')); A.p(9, 8, 2, 2, '#f08030'); A.p(12, 8, 2, 1, '#ffd866'); titik(A, [[11, 10]], C.r); uap(A); });
  buat('m11', A => { A.poly([[4, 4], [12, 4], [11, 15], [5, 15]], ['#a85018', '#d87020', '#f89838', '#ffc070', '#fff0d0']); A.on(4, 4, 8, 1, '#ffffff'); A.ln(9, 4, 12, 0, C.r); A.on(5, 6, 1, 7, '#fff0d0'); A.p(3, 2, 3, 3, '#f08030'); });
  buat('m12', A => { A.poly([[3, 7], [13, 7], [12, 15], [4, 15]], PT); for (const x of [5, 8, 11]) A.on(x, 7, 1, 8, C.r); for (const [x, y] of [[4, 5], [7, 4], [10, 4], [12, 6], [6, 6], [9, 6]]) A.ell(x, y, 1.9, 1.7, ['#c89038', '#f0c860', '#fff0b8', '#ffffff', '#ffffff']); A.p(7, 1, 1, 1, '#fff0b8'); });
  buat('m13', A => { piring(A); const F = ramp5('#c87830'); for (const [x, y, r] of [[5, 8, .6], [11, 7, -.6]]) { A.ell(x, y, 3.6, 2.6, F, { rot: r }); A.p(x + (r > 0 ? 3 : -4), y + 2, 2, 1, '#ffffff'); } titik(A, [[4, 7], [10, 6], [12, 8]], '#ffd890'); A.p(7, 10, 3, 1, L[4]); });
  buat('m14', A => { mangkuk(A, '#6a4a9a', '#7ad890'); A.p(5, 7, 2, 1, '#f08030'); A.p(9, 8, 2, 1, '#e8c890'); A.p(8, 2, 1, 4, C.lg); A.p(7, 3, 3, 1, C.lg); });
  buat('m15', A => { A.box(1, 4, 14, 10, ramp5('#a8342c')); A.p(2, 5, 6, 8, '#f4f8fc'); A.p(4, 8, 2, 2, C.r); A.p(9, 5, 5, 3, '#c87830'); A.p(9, 9, 2, 4, '#f08030'); A.p(12, 9, 2, 4, '#d8353c'); A.p(9, 8, 5, 1, L[3]); A.p(8, 5, 1, 8, '#6a1c1c'); });
  buat('m16', A => { piring(A); A.ell(8, 8, 5.4, 3.6, PT); for (const [x, y] of [[4, 6], [8, 5], [6, 8], [10, 8]]) { A.p(x, y, 4, 1, '#7a9cb4'); A.p(x, y + 1, 3, 1, '#b8d4e4'); A.p(x, y, 1, 1, C.k); } titik(A, [[12, 7], [5, 10]], C.r); });
  buat('m17', A => { A.poly([[1, 10], [4, 5], [13, 4], [15, 9], [12, 13], [3, 14]], ramp5(L[2])); A.ell(8, 9, 4.6, 2.6, ramp5('#c48a5a')); titik(A, [[6, 8], [9, 9], [11, 8]], C.r); titik(A, [[7, 10], [10, 7]], L[4]); A.ln(2, 11, 5, 12, L[4]); uap(A); });
  buat('m18', A => { piring(A); const F = ramp5('#c89048'); A.poly([[10, 8], [15, 4], [14, 8], [15, 11]], F); A.ell(7, 8, 5.4, 2.7, F); for (const x of [5, 7, 9]) A.on(x, 6, 1, 4, '#7a4a20'); A.p(3, 7, 1, 1, C.k); titik(A, [[6, 11], [8, 11]], C.r); A.p(10, 11, 2, 1, L[4]); });
  pcgSprites(); // mancing.js

  // tanaman 5 tahap, kanvas 30x44, tanah di y = 41
  const GY = 41, tahap = fn => [0, 1, 2, 3, 4].map(s => art(30, 44, A => fn(A, s)));
  SPR.crop[P_] = tahap((A, s) => {
    const D = ramp5(s === 4 ? '#b8a040' : '#6aae44'), H = [6, 12, 18, 22, 23][s], n = [3, 5, 7, 7, 7][s];
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1) * 2 - 1, h = H * (1 - Math.abs(t) * .2), x = 15 + t * 3, u = 15 + t * (4 + s * 1.4); A.limb([[x, GY], [(x + u) / 2, GY - h * .6], [u, GY - h]], 1, .5, D); }
    if (s > 2) for (const t of [-1, -.5, 0, .5, 1]) { const x = 15 + t * 9, y = GY - H + 1 + Math.abs(t) * 4, d = t < 0 ? -1 : 1; for (let i = 0; i < 4; i++) { A.p(x + d * i * .8, y + i * 2, 2, 2, s === 4 ? '#f0c850' : '#a8cc60'); A.p(x + d * i * .8, y + i * 2, 1, 1, s === 4 ? '#fff0a0' : '#d0e890'); } }
  });
  SPR.crop[W_] = tahap((A, s) => {
    const D = ramp5('#4aa048'), H = [5, 10, 15, 18, 18][s], n = [3, 4, 5, 7, 7][s];
    for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1, u = 15 + t * (3 + s * 1.8), y = GY - 3 - H * (1 - Math.abs(t) * .35); A.limb([[15, GY - 2], [15 + t * 3, GY - H * .6], [u, y]], 1, .7, D); for (let k = 1; k < 4 && s; k++) { const f = k / 4, X = 15 + (u - 15) * (.4 + f * .6), Y = GY - 2 + (y - GY + 2) * (.4 + f * .6); A.p(X - 2, Y, 5, 1, D[2]); A.p(X, Y - 1, 1, 3, D[3]); } }
    if (s === 3) for (const [x, y] of [[11, 24], [18, 23]]) { A.p(x - 1, y, 4, 1, C.w); A.p(x, y - 1, 2, 3, C.w); }
    if (s > 2) for (const x of s === 4 ? [9, 15, 21] : [15]) { A.ell(x, GY - 1.6, 2.8, 2.4, ramp5('#f08030')); A.on(x - 1, GY - 3, 1, 1, '#ffd0a0'); }
  });
}
