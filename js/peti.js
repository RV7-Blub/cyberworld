'use strict';
// ============================================================
//  CYBERWORLD - peti.js
//  Item Peti: dibeli di Mandor Make, dipasang di dalam rumah, menyimpan item.
//  Istri dan anak (js/keluarga.js) juga menaruh hasil kerjanya di sini.
//  Dimuat setelah kebun.js dan sebelum game.js: isi fungsinya baru memakai G, W, ITEMS, dst. saat dipanggil.
//  Isi peti disimpan lewat EXT.store('peti'), bukan G.home, supaya ikut terbawa saat ekspor / impor save.
// ============================================================
const PETI_MAX = 3, PETI_JENIS = 20; // jumlah peti di rumah, dan jenis item per peti
// list: [{ x, y, isi: { nama: jumlah } }], x / y = petak dihitung dari pojok kiri atas ruangan. alk = koin titipan anak.
const PETI = { list: [], alk: 0, buka: null, sisi: 0, sel: [0, 0] };

FARM_GEAR['Peti'] = { icon: 'peti', type: 'alat', cpu: 0, cd: .4, kind: 'peti', job: 'peti', stack: true };
MAT_ITEMS['Peti'] = { icon: 'peti', type: 'Perabot · item hotbar', desc: `Peti kayu untuk menyimpan item, muat ${PETI_JENIS} jenis.\nPegang di hotbar, lalu pakai di lantai rumahmu. Maksimal ${PETI_MAX} peti. Bisa diangkat lagi kalau isinya kosong.` };
MANDOR_SHOP.buy.push({ item: 'Peti', price: 250, cur: 'alk' });

// ---------------- SPRITE ----------------
function petiSprites() {
  const W5 = PLANK, B = '#ffcd75', D = '#8a5a1c';
  const badan = (R, y) => { R(1, y, 18, 9, W5[2]); R(1, y, 18, 1, W5[3]); R(1, y + 4, 18, 1, W5[1]); R(1, y + 8, 18, 1, W5[0]); for (const x of [2, 16]) { R(x, y, 2, 9, B); R(x + 1, y, 1, 9, D); } };
  SPR.obj.h_peti = [
    spr(20, 18, R => { badan(R, 8); R(1, 3, 18, 5, W5[3]); R(2, 2, 16, 1, W5[4]); R(1, 7, 18, 1, W5[0]); for (const x of [2, 16]) { R(x, 2, 2, 6, B); R(x + 1, 2, 1, 6, D); } R(8, 6, 4, 4, B); R(9, 7, 2, 2, C.k); }),
    spr(20, 18, R => { badan(R, 8); R(1, 0, 18, 4, W5[2]); R(1, 0, 18, 1, W5[3]); R(1, 4, 18, 4, '#1a1020'); R(4, 6, 3, 2, C.lg); R(9, 5, 3, 3, C.y); R(13, 6, 3, 2, C.r); for (const x of [2, 16]) R(x, 0, 2, 4, B); }),
  ];
  SPR.item.peti = spr(16, 16, R => { R(1, 7, 14, 7, W5[2]); R(1, 13, 14, 1, W5[0]); R(1, 3, 14, 4, W5[3]); R(2, 2, 12, 1, W5[4]); R(1, 6, 14, 1, W5[0]); for (const x of [2, 12]) R(x, 2, 2, 12, B); R(6, 5, 4, 4, B); R(7, 6, 2, 2, C.k); });
}

// ---------------- ISI (dipakai juga oleh keluarga) ----------------
const petiJenis = p => Object.keys(p.isi).length;
const petiPunya = n => PETI.list.reduce((s, p) => s + (p.isi[n] || 0), 0);
const petiTempat = n => PETI.list.find(p => p.isi[n] > 0) || PETI.list.find(p => petiJenis(p) < PETI_JENIS) || null; // null = penuh / belum ada peti
function petiMasuk(n, k = 1) { const p = petiTempat(n); if (!p) return false; p.isi[n] = (p.isi[n] || 0) + k; petiSegar(); return true; }
function petiKeluar(n, k = 1) { const p = PETI.list.find(p => p.isi[n] >= k); if (!p) return false; if ((p.isi[n] -= k) <= 0) delete p.isi[n]; petiSegar(); return true; }
const petiSegar = () => { if (PETI.buka && G.mode === 'peti') petiGambar(); };
// '' = boleh disimpan. ping dan Pedang Byte diberikan lagi oleh load() kalau tidak ada di tas, jadi menyimpannya akan menggandakannya.
function petiTolak(n) {
  const d = ITEMS[n]; if (!d) return 'Item ini tidak bisa disimpan';
  if (d.party || /^Key item/.test(d.type) || n === 'ping' || n === 'Pedang Byte') return 'Item ini harus selalu kamu bawa';
  return ARMOR[n] && G.equip[ARMOR[n].slot] === n && G.inv[n] < 2 ? 'Lepas dulu dari perlengkapan' : '';
}

// ---------------- MEMASANG ----------------
// semua petak kosong ruangan harus tetap bisa dicapai dari pintu
function petiLega(w, x, y) {
  const i = y * w.w + x, r = w.room; if (x < r.x || y < r.y || x >= r.x + r.w || y >= r.y + r.h || w.solid[i]) return false;
  if (Math.abs(x - w.door[0]) < 2 && y >= w.door[1] - 1) return false; // jalan masuk
  const hitung = () => { const q = [w.door[1] * w.w + w.door[0]], S0 = new Set(q); for (let h = 0; h < q.length; h++) for (const d of [1, -1, w.w, -w.w]) { const j = q[h] + d; if (!w.solid[j] && !S0.has(j)) { S0.add(j); q.push(j); } } return S0.size; };
  const a = hitung(); w.solid[i] = 1; const b = hitung(); w.solid[i] = 0;
  return b === a - 1;
}
function petiTaruh(w, p) { const o = { type: 'h_peti', x: w.room.x + p.x, y: w.room.y + p.y, fw: 1, fh: 1, v: 0, peti: p }; w.objects.push(o); w.solid[o.y * w.w + o.x] = 1; }
function petiPasangSemua(w) { // dipanggil genHome. Ruangan berubah saat rumah di-upgrade: peti yang terhalang pindah ke petak kosong terdekat
  for (const p of PETI.list) {
    if (!petiLega(w, w.room.x + p.x, w.room.y + p.y)) {
      let best = null, bd = 1e9;
      for (let y = 0; y < w.room.h; y++) for (let x = 0; x < w.room.w; x++) { const d = Math.hypot(x - p.x, y - p.y); if (d < bd && petiLega(w, w.room.x + x, w.room.y + y)) { bd = d; best = [x, y]; } }
      if (best) [p.x, p.y] = best;
    }
    petiTaruh(w, p);
  }
}
function petiBlok(x, y) {
  if (!W.home) return 'Peti dipasang di dalam rumahmu';
  if (PETI.list.length >= PETI_MAX) return `Rumahmu sudah punya ${PETI_MAX} peti`;
  const X = x * TS + 8, Y = y * TS + 8;
  if (!petiLega(W, x, y)) return 'Tidak muat di situ';
  return [G.p, JF].some(e => e && Math.abs(e.x - X) < 13 && e.y > Y - 9 && e.y < Y + 13) ? 'Ada yang berdiri di situ' : '';
}
function petiPakai(n, s) { // dari useGear
  const [x, y] = farmTarget(), why = petiBlok(x, y); G.cds[n] = s.cd;
  if (why) { G.cds[n] = .8; toast(why, why === 'Tidak muat di situ' ? 'Pilih lantai kosong yang tidak menutup jalan.' : '', 1600); beep(140, .07); return; }
  const p = { x: x - W.room.x, y: y - W.room.y, isi: {} }; PETI.list.push(p); petiTaruh(W, p); G.inv[n]--;
  buildHotbar(); buildInter(); burst(x * TS + 8, y * TS + 8, [PLANK[3], PLANK[4], C.y], 14, 40); beep(180, .1, 'triangle', .06); save();
  toast('Peti dipasang', 'Tekan [E] di dekatnya untuk membuka.', 2200);
}
function petiAngkat() {
  const p = PETI.buka; if (!p) return;
  if (petiJenis(p)) { beep(140, .08); return toast('Peti masih berisi', 'Keluarkan dulu semua isinya.', 1600); }
  petiTutup(); PETI.list = PETI.list.filter(q => q !== p);
  const o = W.objects.find(o => o.peti === p); if (o) { W.solid[o.y * W.w + o.x] = 0; W.objects = W.objects.filter(q => q !== o); }
  petiKeTas('Peti', 1); buildInter(); beep(300, .08, 'triangle', .05); save(); toast('Peti diangkat', 'Kembali ke inventory.', 1600);
}
EXT.on('inter', I => { if (W.home) for (const o of W.objects) if (o.peti) I.push({ kind: 'peti', x: o.x * TS + 8, y: o.y * TS + 12, label: 'Buka peti', r: 25, fn: () => petiBuka(o.peti) }); });
EXT.on('gambar', (L, lights, b, cx, cy) => { // petak tujuan saat Peti dipegang
  if (!W.home) return;
  for (const o of W.objects) if (o.peti) o.v = PETI.buka === o.peti ? 1 : 0;
  if (G.mode !== 'play' || G.hot[G.sel] !== 'Peti' || !(G.inv['Peti'] > 0)) return;
  const [x, y] = farmTarget(), ok = !petiBlok(x, y);
  b.fillStyle = ok ? 'rgba(120,240,120,.35)' : 'rgba(220,50,70,.35)'; b.fillRect(x * TS - cx, y * TS - cy, TS, TS);
});

// ---------------- LAYAR PETI ----------------
// kolom 0 = isi peti, kolom 1 = tas (hanya yang boleh disimpan)
const petiKolom = k => k ? invList().filter(n => ITEMS[n] && !petiTolak(n)) : Object.keys(PETI.buka.isi);
function petiKeTas(n, k) { // bukan barang baru: tidak dihitung misi 'kumpul' dan tidak memunculkan pop-up
  const m = markNew.mute; markNew.mute = true; addItem(n, k); markNew.mute = m; if (!G.seen.includes(n)) G.seen.push(n);
}
function petiBuka(p) {
  PETI.buka = p; PETI.sisi = petiJenis(p) ? 0 : 1; PETI.sel = [0, 0]; G.mode = 'peti'; $('peti').hidden = false; petiGambar(); beep(260, .08, 'triangle', .05); setTimeout(() => beep(420, .08, 'triangle', .04), 70);
  if (PETI.alk > 0) { addCoin('alk', PETI.alk); toast(`+${PETI.alk} ALK`, 'Koin yang ditemukan anakmu saat beres-beres.', 2200); PETI.alk = 0; }
}
function petiTutup() { $('peti').hidden = true; PETI.buka = null; G.mode = 'play'; buildHotbar(); beep(220, .07, 'triangle', .05); save(); }
function petiPindah(semua) {
  const p = PETI.buka, n = petiKolom(PETI.sisi)[PETI.sel[PETI.sisi]]; if (!n) return beep(140, .08);
  if (PETI.sisi) {
    if (!(p.isi[n] > 0) && petiJenis(p) >= PETI_JENIS) { beep(140, .08); return toast('Peti penuh', `Satu peti memuat ${PETI_JENIS} jenis item.`, 1600); }
    const pakai = ARMOR[n] && G.equip[ARMOR[n].slot] === n ? 1 : 0, k = semua ? G.inv[n] - pakai : 1; // satu yang sedang dipakai tetap di badan
    G.inv[n] -= k; p.isi[n] = (p.isi[n] || 0) + k;
  } else { const k = semua ? p.isi[n] : 1; petiKeTas(n, k); if ((p.isi[n] -= k) <= 0) delete p.isi[n]; }
  beep(700, .04); buildHotbar(); petiGambar();
}
function petiAmbilSemua() {
  const L = Object.keys(PETI.buka.isi); if (!L.length) return beep(140, .08);
  for (const n of L) { petiKeTas(n, PETI.buka.isi[n]); delete PETI.buka.isi[n]; }
  chime(); buildHotbar(); petiGambar();
}
function petiGambar() {
  const p = PETI.buka;
  $('petiInfo').textContent = `${petiJenis(p)}/${PETI_JENIS} jenis`;
  for (const k of [0, 1]) {
    const L = petiKolom(k), g = $(k ? 'petiTas' : 'petiIsi'), y = g.scrollTop; g.innerHTML = '';
    PETI.sel[k] = Math.max(0, Math.min(L.length - 1, PETI.sel[k]));
    for (let i = 0, N = k ? Math.max(PETI_JENIS, Math.ceil(L.length / 5) * 5) : Math.max(PETI_JENIS, L.length); i < N; i++) {
      const s = document.createElement('div'), n = L[i]; s.className = 'slot';
      if (n) {
        const jml = k ? G.inv[n] : p.isi[n], tr = tierOf(n), c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[ITEMS[n].icon], 0, 0); s.appendChild(c); s.title = n;
        if (tr) s.classList.add('t-' + tr);
        if (jml > 1) { const q = document.createElement('span'); q.className = 'cnt'; q.textContent = 'x' + jml; s.appendChild(q); }
        if (k === PETI.sisi && i === PETI.sel[k]) s.classList.add('sel');
        s.onclick = () => { if (PETI.sisi === k && PETI.sel[k] === i) return petiPindah(true); PETI.sisi = k; PETI.sel[k] = i; petiGambar(); beep(700, .02); };
      }
      g.appendChild(s);
    }
    g.scrollTop = y; const s = g.querySelector('.sel'); if (s) s.scrollIntoView({ block: 'nearest' });
  }
  const d = $('petiDetail'), n = petiKolom(PETI.sisi)[PETI.sel[PETI.sisi]]; d.innerHTML = '';
  const add = (cls, t, fn) => { const e = document.createElement(fn ? 'button' : 'div'); e.className = cls; e.textContent = t; if (fn) e.onclick = fn; d.appendChild(e); };
  if (n) { add('dn', n); add('dt', ITEMS[n].type); add('dd', ITEMS[n].desc.split('\n')[0]); const v = PETI.sisi ? 'simpan' : 'ambil'; add('da', `[E] ${v} semua`, () => petiPindah(true)); add('da', `[X] ${v} 1`, () => petiPindah(false)); }
  else add('dd', PETI.sisi ? 'Tidak ada item yang bisa disimpan.' : 'Peti ini masih kosong.');
  if (petiJenis(p)) add('da', '[R] ambil seluruh isi peti', petiAmbilSemua); else add('da', '[G] angkat peti', petiAngkat);
}
EXT.on('key', (code, e) => {
  if (G.mode !== 'peti') return false;
  if (!e.ctrlKey && !e.metaKey && !/^F\d/.test(code)) e.preventDefault(); // Enter tidak ikut menekan tombol yang sedang fokus
  const k = PETI.sisi, L = petiKolom(k), c = Math.max(1, getComputedStyle($('petiIsi')).gridTemplateColumns.split(' ').length);
  if (code === 'Escape' || code === 'KeyI') petiTutup();
  else if (code === 'Tab' || code === 'KeyQ') { PETI.sisi = 1 - k; petiGambar(); beep(700, .02); }
  else if (code === 'KeyE' || code === 'Enter' || code === 'Space') petiPindah(true);
  else if (code === 'KeyX') petiPindah(false);
  else if (code === 'KeyR') petiAmbilSemua();
  else if (code === 'KeyG') petiAngkat();
  else {
    const mv = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, ArrowUp: -c, KeyW: -c, ArrowDown: c, KeyS: c }[code];
    if (mv && L.length) { PETI.sel[k] = Math.max(0, Math.min(L.length - 1, PETI.sel[k] + mv)); petiGambar(); beep(700, .02); }
  }
  return true;
});

// ---------------- SAVE ----------------
EXT.store('peti', () => ({ list: PETI.list.map(p => ({ x: p.x, y: p.y, isi: p.isi })), alk: PETI.alk }), s => {
  PETI.list = []; PETI.alk = 0; if (!s || typeof s !== 'object') return;
  const bil = (v, b) => Number.isFinite(v) ? Math.max(0, Math.min(b, Math.floor(v))) : 0;
  PETI.alk = bil(s.alk, 1e6);
  for (const p of Array.isArray(s.list) ? s.list.slice(0, PETI_MAX) : []) {
    if (!p) continue; const isi = {};
    for (const n of Object.keys(p.isi || {})) if (Object.prototype.hasOwnProperty.call(ITEMS, n)) { const k = bil(p.isi[n], 1e6); if (k) isi[n] = k; }
    PETI.list.push({ x: bil(p.x, 30), y: bil(p.y, 30), isi });
  }
});
