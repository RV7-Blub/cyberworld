'use strict';
// ============================================================
//  CYBERWORLD - cuaca.js
//  Siklus siang-malam (dari G.playT) dan cuaca per region: tampilan, jam di panel minimap,
//  hujan yang menyiram kebun, dan bonus malam. Hanya berlaku di overworld. Dimuat setelah game.js.
// ============================================================

// ---------------- DATA ----------------
const CU_DAY = 960, CU_START = 7; // satu hari = 16 menit waktu main, game baru mulai pukul 07:00
// [jam, r, g, b, malam]: warna pengali seluruh layar, malam = 0..1
const CU_SKY = [[0, 92, 108, 182, 1], [3.5, 92, 108, 182, 1], [4.5, 160, 146, 190, .5], [5.5, 250, 208, 196, 0], [7.2, 255, 240, 226, 0], [9, 255, 255, 255, 0], [15.5, 255, 255, 255, 0], [17.5, 255, 218, 158, 0], [18.8, 255, 178, 132, .1], [19.7, 176, 138, 172, .5], [20.6, 92, 108, 182, 1], [24, 92, 108, 182, 1]];
const CU_KIND = ['hujan', 'kabut', 'badai', 'angin'];
const CU_NAME = { cerah: 'Cerah', hujan: 'Hujan', kabut: 'Kabut', badai: 'Badai data', angin: 'Berangin' };
// peluang cuaca per region (urutan REGIONS). Hash Caverns ada di dalam gua, jadi tidak ada hujan.
const CU_ODDS = [{ cerah: 62, hujan: 28, angin: 10 }, { cerah: 35, angin: 38, hujan: 27 }, { cerah: 100 }, { cerah: 20, kabut: 52, hujan: 28 }, { cerah: 45, badai: 55 }, { cerah: 62, angin: 22, hujan: 16 }, { cerah: 58, hujan: 27, angin: 15 }];
const CU_TINT = { hujan: [.8, .85, .94], kabut: [.93, .97, .95], badai: [.88, .8, .92], angin: [1, .98, .94] };
const cuCalm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const CU = { r: [], a: { hujan: 0, kabut: 0, badai: 0, angin: 0 }, tip: false, bolt: 0, boltT: 14, gl: 0, glT: 3, farmT: 0, hud: '', cv: null, lm: null, win: new Map() };

const cuHour = (t = G.playT) => (CU_START + t / CU_DAY * 24) % 24;
function cuSky(h) {
  let i = 1; while (CU_SKY[i][0] < h) i++;
  const a = CU_SKY[i - 1], b = CU_SKY[i], k = (h - a[0]) / (b[0] - a[0]);
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
}
// malam di luar desa: malware lebih awas dan lebih sakit, tapi EXP dan ALK +15%. Dihitung saat dipakai, stat monster tidak diubah.
function cuBonus(m) {
  if (W !== OW || !((G.night || 0) > .5)) return 1;
  return W.reg[idx(Math.floor(m.x / TS), Math.floor(m.y / TS))] > 0 ? 1.15 : 1;
}

// ---------------- JADWAL CUACA ----------------
function cuRoll(r, prev) {
  const O = CU_ODDS[r]; let k = 'cerah';
  if (!prev || prev === 'cerah' || Math.random() < .4) { let x = Math.random() * Object.values(O).reduce((a, b) => a + b, 0); for (k in O) if ((x -= O[k]) < 0) break; }
  return { k, end: G.playT + (k === 'cerah' ? 100 + Math.random() * 160 : 90 + Math.random() * 110) };
}
const cuNow = () => CU.r[Math.max(0, G.region)] ? CU.r[Math.max(0, G.region)].k : 'cerah';
function cuSnap() { for (const k of CU_KIND) CU.a[k] = cuNow() === k ? 1 : 0; }
function cuReset() { CU.r = REGIONS.map(() => ({ k: 'cerah', end: G.playT + 90 + Math.random() * 150 })); CU.tip = false; cuSnap(); }
cuReset();
EXT.on('start', cont => { if (!cont) cuReset(); });
EXT.store('cuaca', () => ({ r: CU.r.map(w => [w.k, Math.round(w.end)]), tip: CU.tip }), s => {
  cuReset(); if (!s || !Array.isArray(s.r)) return; // save lama: mulai cerah
  s.r.forEach((w, i) => { if (CU.r[i] && Array.isArray(w) && w[0] in CU_ODDS[i] && w[1] > 0) CU.r[i] = { k: w[0], end: Math.min(w[1], G.playT + 300) }; });
  CU.tip = !!s.tip; const old = G.region; G.region = OW.reg[idx(Math.floor(G.p.x / TS), Math.floor(G.p.y / TS))]; cuSnap(); G.region = old; // cuaca di posisi save langsung tampil penuh
});

// hujan di region rumah pemain membasahi semua petak, memakai mekanisme basah yang sama dengan gembor
function cuRainFarm() {
  if (!(G.home.lv > 0) || HOME.x == null) return;
  const w = CU.r[OW.reg[oat(HOME.x + 1, HOME.y)]]; if (!w || w.k !== 'hujan') return;
  const F = plots(); for (const k in F) { const q = F[k]; if (!q.s && q.wet < G.playT + WET / 2 - 2) { plotGrow(q); q.wet = G.playT + WET / 2; } }
}

EXT.on('update', dt => {
  if (G.mode === 'title') return;
  CU.r.forEach((w, i) => { if (G.playT >= w.end) CU.r[i] = cuRoll(i, w.k); });
  const now = cuNow();
  for (const k of CU_KIND) { const t = now === k ? 1 : 0; CU.a[k] += Math.max(-dt / 4, Math.min(dt / 4, t - CU.a[k])); }
  const n = W === OW ? cuSky(cuHour())[3] : 0;
  if (n > .5 && !CU.tip && G.mode === 'play' && G.region > 0) { CU.tip = true; toast('Malam tiba', 'Malware di luar desa lebih awas dan lebih sakit, tapi hadiahnya +15%.', 4500); }
  G.night = n;
  if ((CU.farmT += dt) > .5) { CU.farmT = 0; cuRainFarm(); }
  if (CU.bolt > 0) CU.bolt -= dt;
  if (CU.gl > 0) CU.gl -= dt;
  if (!cuCalm.matches) { // kilat dan glitch dimatikan kalau pemain meminta animasi dikurangi
    if (CU.a.hujan > .8 && (CU.boltT -= dt) < 0) { CU.boltT = 16 + Math.random() * 22; CU.bolt = .4; }
    if (CU.a.badai > .6 && (CU.glT -= dt) < 0) { CU.glT = 2.5 + Math.random() * 4; CU.gl = .14; CU.glS = Math.random() * 1000; }
  }
  cuHud();
});

// ---------------- GAMBAR (kanvas dibuat sekali, dipakai ulang) ----------------
function cuTile(n, fn) { const c = mkCanvas(n, n); fn(c.getContext('2d')); return c; }
function cuArt() {
  const glow = (rad, col, a) => { const c = mkCanvas(rad * 2, rad * 2), g = c.getContext('2d'), G0 = g.createRadialGradient(rad, rad, 0, rad, rad, rad), rgb = hexRGB(col).join(','); for (const [s, k] of [[0, 1], [.35, .72], [.7, .24], [1, 0]]) G0.addColorStop(s, `rgba(${rgb},${a * k})`); g.fillStyle = G0; g.fillRect(0, 0, rad * 2, rad * 2); return c; };
  const L = { yel: glow(50, '#ffa648', 1), big: glow(58, '#e0c8ff', .8), dragon: glow(66, '#b8dcff', .85), lava: glow(40, '#ffb080', .8), cyan: glow(38, '#a8f0ff', .75), green: glow(34, '#c0ffb0', .75), red: glow(26, '#ff9a9a', .6), blue: glow(36, '#a8ccff', .75), vio: glow(36, '#dcb8ff', .75), win: glow(36, '#ffa648', 1), me: glow(66, '#ffd9a8', .62) };
  const rain = n => cuTile(96, g => { for (let i = 0; i < n; i++) { const x = Math.random() * 96 | 0, y = Math.random() * 96 | 0, l = 5 + Math.random() * 5 | 0; g.fillStyle = i % 3 ? '#a8d4f0' : '#e4f6ff'; for (let j = 0; j < l; j++) g.fillRect((x - (j / 3 | 0) + 96) % 96, (y + j) % 96, 1, 1); } });
  const fog = cuTile(192, g => { // noise yang menyambung di tepinya, alpha dibuat bertingkat supaya tetap terasa pixel art
    const R = Array.from({ length: 3 }, (_, o) => { const n = 4 << o; return { n, v: Array.from({ length: n * n }, Math.random) }; }), D = g.createImageData(192, 192), sm = t => t * t * (3 - 2 * t);
    for (let y = 0; y < 192; y++) for (let x = 0; x < 192; x++) {
      let s = 0; R.forEach(({ n, v }, o) => { const u = (x >> 1) / 96 * n, w = (y >> 1) / 96 * n, i = u | 0, j = w | 0, a = sm(u - i), b = sm(w - j), V = (p, q) => v[(q % n) * n + p % n]; s += ((V(i, j) * (1 - a) + V(i + 1, j) * a) * (1 - b) + (V(i, j + 1) * (1 - a) + V(i + 1, j + 1) * a) * b) * [.55, .3, .15][o]; });
      const k = (y * 192 + x) * 4; D.data[k] = 196; D.data[k + 1] = 222; D.data[k + 2] = 208; D.data[k + 3] = Math.round(Math.max(0, Math.min(1, (s - .3) * 2.2)) * 7) / 7 * 150;
    }
    g.putImageData(D, 0, 0);
  });
  const bits = cuTile(144, g => { for (let c = 0; c < 12; c++) { const n = 5 + Math.random() * 9 | 0, y0 = Math.random() * 24 | 0; for (let j = 0; j < n; j++) { g.globalAlpha = (j + 1) / n; glyph(g, Math.random() < .5 ? '0' : '1', c * 12 + 3, ((y0 + j) % 24) * 6, j === n - 1 ? '#ffd8d0' : c % 3 ? '#ef7d57' : '#d4a8ff'); } } });
  CU.cv = { L, r1: rain(30), r2: rain(18), fog, bits };
}
function cuFill(b, c, ox, oy) { const n = c.width; ox = Math.round(ox) % n; oy = Math.round(oy) % n; if (ox > 0) ox -= n; if (oy > 0) oy -= n; for (let y = oy; y < VH; y += n) for (let x = ox; x < VW; x += n) b.drawImage(c, x, y); }
// posisi jendela dicari sekali dari sprite rumah (kilau jendela #fff7d0)
function cuWin(img) {
  let w = CU.win.get(img); if (w) return w;
  w = []; const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data, at = (x, y) => { const k = (y * img.width + x) * 4; return x >= 0 && y >= 0 && d[k] === 255 && d[k + 1] === 247 && d[k + 2] === 208; };
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) if (at(x, y) && !at(x - 1, y) && !at(x, y - 1)) w.push([x + 3, y + 3]);
  CU.win.set(img, w); return w;
}
function cuRipples(b, cx, cy, a) { // riak tetes di tanah: satu kemungkinan tetes per sel 20 px, posisinya terkunci ke dunia
  const n = 20, x0 = Math.floor(cx / n), y0 = Math.floor(cy / n), x1 = Math.ceil((cx + VW) / n), y1 = Math.ceil((cy + VH) / n);
  b.fillStyle = '#d4eefa';
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    const h = Math.sin(i * 127.1 + j * 311.7) * 43758.5453, f = h - Math.floor(h), t = G.t * 1.5 + f * 7, s = Math.floor(t), k = t - s;
    if (k > .45) continue;
    const q = Math.sin((i * 12.9 + j * 78.2 + s * 37.7)) * 43758.5453, u = q - Math.floor(q); if (u > a * .75) continue;
    const X = i * n + Math.floor(u * 97) % n, Y = j * n + Math.floor(u * 733) % n, tx = X >> 4, ty = Y >> 4;
    if (!inb(tx, ty)) continue;
    const tl = W.tile[idx(tx, ty)], wet = tl === T.STREAM || tl === T.SWATER;
    if (!wet && (W.occ[idx(tx, ty)] || (inb(tx, ty + 1) && W.occ[idx(tx, ty + 1)]) || (inb(tx, ty + 2) && W.occ[idx(tx, ty + 2)]))) continue; // tertutup pohon atau bangunan
    const x = X - cx, y = Y - cy; b.globalAlpha = .6 * a * (1 - k * 1.8);
    if (k < .12) { b.fillRect(x, y - 2, 1, 2); b.fillRect(x - 1, y, 3, 1); }
    else { const r = k < .28 ? 2 : 4; b.fillRect(x - r + 1, y - 1, r * 2 - 1, 1); b.fillRect(x - r + 1, y + 1, r * 2 - 1, 1); b.fillRect(x - r, y, 1, 1); b.fillRect(x + r, y, 1, 1); }
  }
  b.globalAlpha = 1;
}
const CU_LEAF = ['#ffcd75', '#ef7d57', '#d8f48c', '#ffe6b0'];
function cuWind(b, cx, cy, a) { // daun dan debu: posisinya fungsi waktu, tidak menyimpan partikel
  const w = VW + 30, h = VH + 30, m = (v, n) => ((v % n) + n) % n;
  for (let i = 0; i < 46; i++) {
    const f = (i * .618) % 1, dust = i % 3 === 0, sp = dust ? 120 + f * 60 : 62 + f * 50, x = m(i * 71.3 + G.t * sp - cx, w) - 15, y = m(i * 47.7 + G.t * (dust ? 3 : 11) + Math.sin(G.t * (1.5 + f) + i) * 9 - cy, h) - 15, X = Math.round(x), Y = Math.round(y);
    b.globalAlpha = a * (dust ? .5 : 1); b.fillStyle = dust ? '#e8dcc0' : CU_LEAF[i % 4];
    if (!dust) { b.fillStyle = 'rgba(20,24,30,.35)'; b.fillRect(X, Y + 7, 3, 1); b.fillStyle = CU_LEAF[i % 4]; } // bayangan daun di tanah
    if (dust) b.fillRect(X, Y, 7 + i % 6, 1);
    else if (Math.floor(G.t * 5 + i) % 2) { b.fillRect(X, Y, 3, 2); b.fillRect(X + 1, Y + 2, 2, 1); } else { b.fillRect(X, Y, 2, 1); b.fillRect(X + 1, Y + 1, 3, 1); }
  }
  b.globalAlpha = 1;
}
EXT.on('render', (b, cx, cy, lights) => {
  if (W !== OW) return;
  if (!CU.cv) cuArt();
  const A = CU.a, C0 = CU.cv, night = G.night || 0, t = G.t;
  if (A.hujan > .02) cuRipples(b, cx, cy, A.hujan);
  if (A.angin > .02) cuWind(b, cx, cy, A.angin);
  if (A.kabut > .02) { b.globalAlpha = .54 * A.kabut; cuFill(b, C0.fog, t * 7 - cx, t * 2 - cy); b.globalAlpha = .36 * A.kabut; cuFill(b, C0.fog, 90 - t * 11 - cx * 1.15, 60 - cy * 1.15); b.globalAlpha = 1; }
  // warna langit: region yang sudah gelap (gua, rawa, benteng) hanya menerima sebagian supaya tetap terbaca
  const k = Math.max(0, 1 - G.dark * 2), sky = cuSky(cuHour()), col = [0, 1, 2].map(i => {
    let v = 255 + (sky[i] - 255) * k; for (const w of CU_KIND) if (A[w] > 0) v *= 1 + (CU_TINT[w][i] - 1) * A[w] * (1 - G.dark);
    return Math.round(CU.bolt > 0 ? v + (255 - v) * CU.bolt : v);
  });
  const dark = night * k;
  if (col[0] < 254 || col[1] < 254 || col[2] < 254) {
    const flat = `rgb(${col})`;
    if (dark < .05) { b.globalCompositeOperation = 'multiply'; b.fillStyle = flat; b.fillRect(0, 0, VW, VH); }
    else {
      if (!CU.lm || CU.lm.width !== VW || CU.lm.height !== VH) { CU.lm = mkCanvas(VW, VH); CU.lg = CU.lm.getContext('2d'); }
      const g = CU.lg, put = (c, x, y) => g.drawImage(c, Math.round(x - c.width / 2 - cx), Math.round(y - c.height / 2 - cy));
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = flat; g.fillRect(0, 0, VW, VH);
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = dark;
      put(C0.L.me, G.p.x, G.p.y - 10);
      for (const [x, y, n] of lights) if (x > cx - 60 && x < cx + VW + 60 && y > cy - 60 && y < cy + VH + 60) put(C0.L[n] || C0.L.yel, x, y);
      const wins = [];
      for (const o of W.objects) if (o.type === 'house' || o.type === 'home' || o.kaca || o.jendela) { // o.kaca / o.jendela = bangunan lain yang jendelanya menyala
        const X = o.x * TS + o.fw * 8, Y = (o.y + o.fh) * TS, M = o.luas || 60; if (X < cx - M || X > cx + VW + M || Y < cy - 40 || Y > cy + VH + Math.max(90, M)) continue;
        const S0 = SPR.obj[o.type], img = S0[o.v % S0.length], l = Math.round(X - img.width / 2), u = Y - img.height;
        for (const [i, j] of cuWin(img)) { wins.push([l + i, u + j]); put(C0.L.win, l + i, u + j); }
      }
      b.globalCompositeOperation = 'multiply'; b.drawImage(CU.lm, 0, 0);
      b.globalCompositeOperation = 'lighter'; b.globalAlpha = .5 * dark; const gl = SPR.glow.yel;
      for (const [x, y] of wins) b.drawImage(gl, Math.round(x - gl.width / 2 - cx), Math.round(y - gl.height / 2 - cy));
      b.globalAlpha = 1;
    }
    b.globalCompositeOperation = 'source-over';
  }
  if (A.hujan > .02) {
    b.globalAlpha = .34 * A.hujan; cuFill(b, C0.r2, -t * 62 - cx * .9, t * 190 - cy * .9);
    b.globalAlpha = .6 * A.hujan; cuFill(b, C0.r1, -t * 100 - cx, t * 300 - cy); b.globalAlpha = 1;
    if (CU.bolt > 0) { b.fillStyle = `rgba(214,232,255,${(CU.bolt * .35).toFixed(3)})`; b.fillRect(0, 0, VW, VH); }
  }
  if (A.badai > .02) {
    b.globalAlpha = .26 * A.badai; cuFill(b, C0.bits, -cx * .8, t * (cuCalm.matches ? 6 : 34) - cy * .8); b.globalAlpha = 1;
    if (CU.gl > 0) for (let i = 0; i < 3; i++) { // glitch: beberapa pita tipis layar bergeser sesaat
      const y = Math.floor((CU.glS * (i + 1) * 37) % Math.max(1, VH - 8)), h = 2 + i * 2, d = (i % 2 ? -1 : 1) * (3 + i);
      b.drawImage(b.canvas, 0, y, VW, h, d, y, VW, h); b.fillStyle = i % 2 ? 'rgba(212,168,255,.16)' : 'rgba(239,125,87,.16)'; b.fillRect(0, y, VW, h);
    }
  }
});

// ---------------- JAM DI PANEL MINIMAP ----------------
const CU_ICO = {
  siang: ['....y....', '.y.....y.', '...yyy...', '..yywyy..', 'y.ywyyy.y', '..yyyyy..', '...yyy...', '.y.....y.', '....y....'],
  malam: ['...ww....', '..ww...y.', '.www.....', '.www.....', '.www....y', '.wwww....', '..wwwwww.', '...wwww..', '.........'],
  cerah: ['.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'],
  hujan: ['...ggg...', '..ggggg..', '.ggggggg.', '.ggggggg.', '.........', '.b..b..b.', 'b..b..b..', '...b..b..', '.b..b....'],
  kabut: ['.........', '.gggggg..', '.........', '..gggggg.', '.........', 'gggggg...', '.........', '..ggggg..', '.........'],
  badai: ['.....vv..', '....vv...', '...vv....', '..vvvvv..', '....vv...', '...vv....', '..vv.....', '..v......', '.........'],
  angin: ['.........', '....gg...', '......g..', 'gggggg...', '.........', 'gggggggg.', '........g', '......gg.', '.........'],
};
const CU_ICOL = { y: '#ffcd75', w: '#e8f0ff', g: '#94b0c2', b: '#41a6f6', v: '#d4a8ff' };
function cuIcon(cv, n) { const g = cv.getContext('2d'); g.clearRect(0, 0, 9, 9); CU_ICO[n].forEach((r, y) => { for (let x = 0; x < 9; x++) if (CU_ICOL[r[x]]) { g.fillStyle = CU_ICOL[r[x]]; g.fillRect(x, y, 1, 1); } }); }
function cuHud() {
  const h = cuHour(), sky = G.night > .5 ? 'malam' : 'siang', w = cuNow(), on = W === OW, s = on ? `${String(Math.floor(h)).padStart(2, '0')}:${Math.floor(h % 1 * 6)}0` : '', key = s + sky + w;
  if (key === CU.hud) return; CU.hud = key;
  const el = $('cuJam'); el.hidden = !on; if (!on) return;
  el.querySelector('b').textContent = s; el.title = CU_NAME[w];
  cuIcon($('cuIcoJ'), sky); cuIcon($('cuIcoC'), w); $('cuIcoC').hidden = w === 'cerah';
}
