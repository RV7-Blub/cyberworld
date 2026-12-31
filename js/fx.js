'use strict';
// ============================================================
//  CYBERWORLD - fx.js
//  Semua efek pertarungan (hanya tampilan, tidak mengubah damage / hitbox).
//  Digambar per pixel tanpa anti-alias supaya tetap bergaya pixel art.
// ============================================================

// ---------------- WARNA ----------------
const FX_RAMP = {};
const fxRamp = c => FX_RAMP[c] || (FX_RAMP[c] = [mix(c, '#1a0c30', .55), c, mix(c, '#ffffff', .5), '#ffffff']); // gelap, dasar, terang, putih
const EL = { // elemen pasif pedang: palet & warna cahaya
  shock: { rp: ['#6a4a10', '#ffcd75', '#fff4a8', '#ffffff'], light: 'yel' }, frost: { rp: ['#1c4a8a', '#41a6f6', '#a8f4ff', '#ffffff'], light: 'cyan' },
  poison: { rp: ['#14503c', '#38b764', '#a7f070', '#f0ffc8'], light: 'green' }, burn: { rp: ['#7a1c20', '#ef5a3c', '#ffb050', '#fff4c8'], light: 'lava' },
  overflow: { rp: ['#8a4a10', '#ffb030', '#ffe890', '#ffffff'], light: 'yel' }, null: { rp: ['#0a0414', '#5d275d', '#9d65d8', '#e6d4ff'], light: 'vio' },
};
const TIER_FX = { common: { r: 25, th: 9 }, rare: { r: 28, th: 10 }, epic: { r: 31, th: 12 }, mythic: { r: 35, th: 14 } };

// ---------------- BENTUK DASAR ----------------
const px1 = (b, x, y, w, h, c) => { b.fillStyle = c; b.fillRect(Math.round(x), Math.round(y), w, h); };
function pdisc(b, x, y, r, col, sq = 1) { // lingkaran isi (sq < 1 = gepeng)
  x = Math.round(x); y = Math.round(y); b.fillStyle = col; const R = Math.ceil(r * sq);
  for (let j = -R; j <= R; j++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - (j / sq) * (j / sq)))); if (w > 0) b.fillRect(x - w, y + j, w * 2, 1); }
}
function pring(b, x, y, r, w, col, sq = 1) { // cincin setebal w
  if (r < 1) return; x = Math.round(x); y = Math.round(y); b.fillStyle = col; const R = Math.ceil(r * sq), q = Math.max(0, r - w);
  for (let j = -R; j <= R; j++) {
    const v = j / sq, o = Math.round(Math.sqrt(Math.max(0, r * r - v * v))), i = Math.abs(v) < q ? Math.round(Math.sqrt(q * q - v * v)) : 0;
    if (o <= 0) continue; if (i <= 0) b.fillRect(x - o, y + j, o * 2, 1); else { const t = Math.max(1, o - i); b.fillRect(x - o, y + j, t, 1); b.fillRect(x + o - t, y + j, t, 1); }
  }
}
function pbar(b, x0, y0, x1, y1, w, col) { // garis pixel setebal w
  const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, h = w >> 1; b.fillStyle = col;
  const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
  for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (flat) b.fillRect(x, y - h, 1, w); else b.fillRect(x - h, y, w, 1); }
}
function bolt(b, x0, y0, x1, y1, col, amp = 5) { // petir patah-patah
  const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 9)); let ax = x0, ay = y0;
  for (let i = 1; i <= n; i++) { const e = i < n ? amp : 0, bx = x0 + (x1 - x0) * i / n + (Math.random() - .5) * e * 2, by = y0 + (y1 - y0) * i / n + (Math.random() - .5) * e * 2; pbar(b, ax, ay, bx, by, 3, col); pbar(b, ax, ay, bx, by, 1, C.w); ax = bx; ay = by; }
}
const GLY = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], F: ['111', '100', '110', '100', '100'], X: ['101', '101', '010', '101', '101'] };
function glyph(b, ch, x, y, col) { b.fillStyle = col; x = Math.round(x); y = Math.round(y); GLY[ch].forEach((r, j) => { for (let i = 0; i < 3; i++) if (r[i] === '1') b.fillRect(x + i, y + j, 1, 1); }); }
// sabit tebasan: tebal di tengah, meruncing di ujung, tepi luar paling terang. h0..h1 = bagian busur yang terlihat (0..1)
function crescent(b, x, y, a, R, th, span, h0, h1, rp, dith) {
  x = Math.round(x); y = Math.round(y); const N = Math.ceil(R);
  for (let j = -N; j <= N; j++) for (let i = -N; i <= N; i++) {
    const r = Math.hypot(i, j); if (r > R || r < R - th) continue;
    let d = Math.atan2(j, i) - a; if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
    const u = (d + span) / (2 * span); if (u < h0 || u > h1) continue;
    const v = (u - h0) / (h1 - h0 || 1), w = th * Math.sin(Math.PI * Math.min(1, u * .9 + .05)) * (.25 + .75 * v), q = (R - r) / (w || 1); // ujung depan lebih tebal
    if (q > 1 || (dith && (i + j) & 1)) continue;
    b.fillStyle = rp[q < .22 ? 3 : q < .5 ? 2 : q < .8 ? 1 : 0]; b.fillRect(x + i, y + j, 1, 1);
  }
}
const easeOut = t => 1 - (1 - t) * (1 - t);

// ---------------- SPRITE EFEK (dibuat saat pertama dipakai) ----------------
const FXS = {};
const fxSpr = (k, mk) => FXS[k] || (FXS[k] = mk());
const domeSpr = col => fxSpr('dome' + col, () => { // kubah heksagon: 12 frame kilau berjalan
  const [r, g0, bl] = hexRGB(col), W = 36, H = 42, s = 4.2;
  const E = new Float32Array(W * H); // jarak ke tepi heksagon, dihitung sekali
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let m1 = 99, m2 = 99; for (let q = -5; q <= 5; q++) for (let p = -4; p <= 4; p++) { const d = Math.hypot(x - W / 2 - (p + (q & 1) / 2) * s * 1.732, y - H / 2 - q * s * 1.5); if (d < m1) { m2 = m1; m1 = d; } else if (d < m2) m2 = d; } E[y * W + x] = m2 - m1; }
  return Array.from({ length: 12 }, (_, f) => { const c = mkCanvas(W, H), g = c.getContext('2d'), d = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const nx = (x + .5 - W / 2) / (W / 2 - 1), ny = (y + .5 - H / 2) / (H / 2 - 1), rr = nx * nx + ny * ny; if (rr > 1) continue;
      const edge = E[y * W + x] < 1.1, rim = rr > .86, gl = Math.abs(x + y - f * 8) < 4, i = (y * W + x) * 4;
      const k = rim ? .3 : gl ? .5 : 0; d.data[i] = r + (255 - r) * k; d.data[i + 1] = g0 + (255 - g0) * k; d.data[i + 2] = bl + (255 - bl) * k;
      d.data[i + 3] = rim ? 235 : edge ? 60 + rr * 150 + (gl ? 60 : 0) : 22 + rr * 50 + (gl ? 60 : 0);
    } g.putImageData(d, 0, 0); return c; });
});
const catSpr = () => fxSpr('cat', () => [0, 1].map(f => art(26, 20, A => { // kucing GPU melompat, punggungnya kartu grafis berkipas
  const O = ['#5c1c10', '#a8401c', '#ef7d57', '#ffb860', '#fff4c8'];
  A.limb([[5, 12], [2, 8], [3, 3 + f]], 1.3, .9, O); A.limb([[8, 13], [4, 17 - f]], 1.5, 1.1, O, { lum: -.1 }); A.limb([[17, 13], [22, 16 + f]], 1.5, 1.1, O);
  A.ell(12, 12, 7, 4, O); A.box(6, 6, 11, 4.4, RP.steel); A.p(8, 7, 2, 2, f ? C.c : C.lb); A.p(13, 7, 2, 2, f ? C.lb : C.c); A.p(6, 9, 11, 1, C.lg);
  A.poly([[16, 7], [16.6, 2], [19, 5.4]], O); A.poly([[20.4, 5.4], [23, 2], [23.6, 7]], O); A.ell(20, 9, 4.4, 4, O); A.p(18, 8, 2, 2, C.lg); A.p(22, 8, 2, 2, C.lg); A.p(19, 8, 1, 2, C.k); A.p(22, 8, 1, 2, C.k); A.p(20, 11, 2, 1, C.r);
})));
const finSpr = () => fxSpr('fin', () => { const r = art(30, 24, A => { // sirip hiu
  const S = ['#12304a', '#24567e', '#4c8ab8', '#8cc4e0', '#e8f8ff'];
  A.poly([[4, 22], [9, 12], [20, 1], [21, 9], [26, 22]], S); A.ln(20, 3, 21, 9, S[4]); for (let i = 0; i < 3; i++) A.ln(12 + i * 3, 16, 11 + i * 3, 20, S[0]); A.p(17, 11, 2, 1, C.r); A.p(16, 12, 1, 2, C.r); }); return [r, flipH(r)]; });
const tableSpr = () => fxSpr('table', () => art(48, 34, A => { // tabel database raksasa
  A.box(5, 25, 4, 8, RP.wood); A.box(39, 25, 4, 8, RP.wood); A.box(1.4, 2, 45, 25, RP.steel, { lum: .1 }); A.p(3, 4, 42, 5, '#1f8a4c'); A.p(3, 4, 42, 1, '#a7f070'); A.p(3, 9, 42, 16, '#eef4f8');
  for (let j = 0; j < 3; j++) A.p(3, 13 + j * 4, 42, 1, '#94b0c2'); for (const x of [13, 28]) A.p(x, 4, 1, 21, '#566c86');
  for (let j = 0; j < 4; j++) { A.p(5, 10 + j * 4, 5, 2, j === 1 ? C.r : C.b); A.p(16, 10 + j * 4, 9 - j, 2, '#566c86'); A.p(31, 10 + j * 4, 6 + j, 2, j === 2 ? C.o : '#566c86'); } A.p(5, 6, 6, 2, C.w); A.p(16, 6, 9, 2, C.w); A.p(31, 6, 8, 2, C.w); }));

// ---------------- PEMICU EFEK ----------------
const addFx = f => { if (G.fx.length < 260) G.fx.push({ t: 0, seed: Math.random() * 999 | 0, ...f }); };
const addPart = q => { if (G.parts.length < 520) G.parts.push({ max: q.life, ...q }); };
function debris(x, y, cols, n, sp, floor = 10) { // serpihan yang terlempar lalu jatuh & memantul
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (.4 + Math.random() * .8); addPart({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - sp * .7, g: 260, fl: y + 4 + Math.random() * floor, life: .5 + Math.random() * .4, col: cols[i % cols.length], s: 1 + (Math.random() * 2.4 | 0) }); }
}
function bits(x, y, cols, n, spr = 10) { for (let i = 0; i < n; i++) addPart({ x: x + (Math.random() - .5) * spr * 2, y: y + (Math.random() - .5) * spr, vx: (Math.random() - .5) * 16, vy: -18 - Math.random() * 34, life: .5 + Math.random() * .5, col: cols[i % cols.length], ch: Math.random() < .5 ? '0' : '1' }); }
function boom(x, y, r, col = C.o, mark = true) { // ledakan bertahap + bekas hangus
  addFx({ k: 'boom', x, y, r, col, dur: .62 }); if (mark) addFx({ k: 'scorch', x, y: y + 3, r: r * .62, dur: 4 }); debris(x, y, [col, C.y, '#4a3a4a', '#2a2234'], Math.min(18, 6 + r / 3 | 0), 60 + r);
}
// percikan saat malware terkena serangan
function hitSpark(m, gt, tool, crit, from) {
  const h = LH(SPR.mon[m.type].r[0]), o = from || G.p, x = m.x + (Math.random() - .5) * 6, y = m.y - h * .42, a = Math.atan2(y - (o.y - 9), x - o.x), el = gt && gt.pas;
  const rp = el ? EL[el].rp : fxRamp(gt ? gt.col : (SKILLS[tool] || { col: C.w }).col);
  addFx({ k: 'hit', x, y, a, r: (crit ? 17 : 10) + (h > 40 ? 5 : 0), rp, crit, dur: crit ? .34 : .24, light: el ? EL[el].light : null });
  for (let i = 0; i < (crit ? 12 : 6); i++) { const j = a + (Math.random() - .5) * 1.5, v = 70 + Math.random() * 110; addPart({ x, y, vx: Math.cos(j) * v, vy: Math.sin(j) * v - 30, g: 240, fl: m.y + Math.random() * 6, life: .35 + Math.random() * .3, col: rp[1 + i % 3], s: i % 3 ? 1 : 2 }); }
  if (el) elemental(el, x, y, m.y);
}
function elemental(el, x, y, fl) {
  const rp = EL[el].rp;
  if (el === 'shock') addFx({ k: 'sparkle', x, y, r: 15, dur: .22, el });
  else if (el === 'frost') addFx({ k: 'spikes', x, y: fl, r: 12, dur: .5, rp });
  else if (el === 'poison') for (let i = 0; i < 7; i++) addPart({ x, y, vx: (Math.random() - .5) * 90, vy: -30 - Math.random() * 60, g: 220, fl: fl + Math.random() * 5, life: .8, col: rp[1 + i % 2], s: 2 + (i & 1) });
  else if (el === 'burn') for (let i = 0; i < 9; i++) addPart({ x: x + (Math.random() - .5) * 14, y: y + 6, vx: (Math.random() - .5) * 20, vy: -30 - Math.random() * 50, life: .3 + Math.random() * .35, col: rp[1 + i % 3], s: 2, fire: 1 });
  else if (el === 'overflow') bits(x, y, [rp[1], rp[2], C.w], 6, 8);
  else addFx({ k: 'glitch', x, y, r: 13, dur: .3, rp });
}
// malware tumbang: gambarnya dipecah jadi pixel lalu terurai menjadi angka biner
const CHUNKS = new WeakMap();
function chunksOf(img, st) {
  let L = CHUNKS.get(img); if (L) return L; L = []; const d = img.getContext('2d').getImageData(0, 0, img.width, img.height).data;
  for (let y = 0; y < img.height; y += st) for (let x = 0; x < img.width; x += st) { const i = ((y + (st >> 1)) * img.width + x + (st >> 1)) * 4; if (d[i + 3] > 100) L.push([x, y, `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`]); }
  CHUNKS.set(img, L); return L;
}
function shatter(m) {
  const set = SPR.mon[m.type], img = (m.face < 0 ? set.l : set.r)[Math.floor(m.anim * 7) % set.r.length], big = img.height > 40, st = big ? 3 : 2, a = Math.atan2(m.y - G.p.y, m.x - G.p.x);
  addFx({ k: 'shatter', x: m.x - img.width / 2, y: m.y - img.height + 2, w: img.width, h: img.height, L: chunksOf(img, st), st, a, dur: big ? .95 : .7 });
  addFx({ k: 'wave', x: m.x, y: m.y - img.height * .4, max: img.height * .9, col: C.c, dur: .35 });
  bits(m.x, m.y - img.height * .4, [C.lg, C.g, C.c], big ? 18 : 8, img.width * .4); if (big) boom(m.x, m.y - 14, 34, C.o);
}

// ---------------- GAMBAR EFEK ----------------
const hash = (s, i) => { const v = Math.sin(s * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
function drawFxGround(b, cx, cy) { // di bawah karakter
  for (const f of G.fx) {
    const k = f.t / f.dur, x = (f.p ? f.p.x : f.x) - cx, y = (f.p ? f.p.y : f.y) - cy;
    if (f.k === 'scorch') { b.globalAlpha = .42 * Math.min(1, (1 - k) * 2.5); pdisc(b, x, y, f.r, '#1a1018', .5); b.globalAlpha *= .8; for (let i = 0; i < 9; i++) { const a = i * .7 + f.seed, r = f.r * (.9 + hash(f.seed, i) * .5); px1(b, x + Math.cos(a) * r, y + Math.sin(a) * r * .5, 2, 1, '#1a1018'); } if (k < .3) { b.globalAlpha = 1 - k / .3; for (let i = 0; i < 6; i++) px1(b, x + (hash(f.seed, i) - .5) * f.r * 1.4, y + (hash(f.seed, i + 9) - .5) * f.r * .6, 1, 1, i % 2 ? C.o : C.y); } }
    else if (f.k === 'cast') { // lingkaran terminal di kaki
      const r = 20 * easeOut(Math.min(1, k * 3)), rp = fxRamp(f.col); b.globalAlpha = k > .6 ? (1 - k) / .4 : 1;
      pring(b, x, y, r, 2, rp[1], .45); pring(b, x, y, r * .66, 1, rp[2], .45);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + f.t * 4; px1(b, x + Math.cos(a) * r * .83 - 1, y + Math.sin(a) * r * .83 * .45, 2, 1, i % 2 ? rp[3] : rp[2]); }
    }
    b.globalAlpha = 1;
  }
}
function deco(b, el, x, y, a, k, i, s) { // hiasan elemen di sepanjang tebasan
  const rp = EL[el].rp, ux = Math.cos(a), uy = Math.sin(a), e = 1 - k;
  if (el === 'shock') { if (Math.random() < .6) bolt(b, x, y, x + ux * 13 + (Math.random() - .5) * 12, y + uy * 13 + (Math.random() - .5) * 12, rp[1], 3); }
  else if (el === 'frost') { const L = Math.round((4 + hash(s, i) * 7) * Math.sin(Math.min(1, k * 1.5) * Math.PI * .5)); pbar(b, x, y, x + ux * L, y + uy * L, 3, rp[1]); pbar(b, x, y, x + ux * L * 1.3, y + uy * L * 1.3, 1, rp[3]); }
  else if (el === 'poison') { const d = k * 16; pdisc(b, x + ux * 3, y + uy * 3 + d, 2.4 * e + .8, rp[1]); px1(b, x + ux * 3, y + uy * 3 + d - 1, 1, 1, rp[3]); }
  else if (el === 'burn') { const L = (5 + hash(s, i) * 9) * e, j = Math.sin(G.t * 30 + i) * 2; pdisc(b, x + ux * L * .4, y + uy * L * .4, 3 * e + 1, rp[1]); pdisc(b, x + ux * L + j, y + uy * L - k * 6, 2 * e + .6, rp[2]); px1(b, x + ux * 2, y + uy * 2, 2, 2, rp[3]); }
  else if (el === 'overflow') glyph(b, i % 3 === 2 ? 'F' : i % 2, x + ux * (4 + k * 14) - 1, y + uy * (4 + k * 14) - 2, i % 2 ? rp[2] : rp[1]);
  else { const w = 2 + (hash(s, i) * 6 | 0), j = Math.round((Math.random() - .5) * 6); px1(b, x + j, y, w + 2, 3, rp[0]); px1(b, x + j + 1, y + 1, w, 1, i % 2 ? rp[2] : C.c); }
}
// sprite efek disiapkan saat game dimuat supaya tidak tersendat waktu pertama dipakai
function warmFx() { domeSpr(C.lg); domeSpr(C.c); catSpr(); finSpr(); tableSpr(); for (const k in SPR.mon) for (const s of ['r', 'l']) for (const i of SPR.mon[k][s]) chunksOf(i, i.height > 40 ? 3 : 2); }
function drawFx(b, cx, cy, all) {
  let nl = 0; const lights = { push: l => { if (nl++ < 3) all.push(l); } }; // batasi cahaya bertumpuk supaya musuh tidak tertutup putih
  for (const f of G.fx) {
    const k = Math.min(1, f.t / f.dur), x = f.x - cx, y = f.y - cy, e = 1 - k;
    switch (f.k) {
      case 'scorch': break;
      case 'cast': { const p = f.p, rp = fxRamp(f.col); b.globalAlpha = e; for (let i = 0; i < 9; i++) { const u = (k * 1.4 + hash(f.seed, i)) % 1, h = 4 + hash(f.seed, i + 20) * 8; px1(b, p.x - cx + (hash(f.seed, i + 40) - .5) * 34, p.y - cy - u * 34, 1, h, rp[1 + i % 3]); } lights.push([p.x, p.y - 8, 'big']); break; }
      case 'arc': {
        const T = TIER_FX[f.tier] || TIER_FX.common, R = f.r || T.r, rp = f.el ? EL[f.el].rp : fxRamp(f.col), span = 1.5, h1 = easeOut(Math.min(1, k / .5)), h0 = Math.max(0, (k - .3) / .7) ** 1.3;
        const X = x, Y = y - 3;
        if (f.tier === 'mythic' && k > .12) { const q = (k - .12) / .88; crescent(b, X, Y, f.a, R + 5, 5, span + .25, Math.max(0, (q - .3) / .7), easeOut(Math.min(1, q / .6)), [rp[0], rp[0], rp[1], rp[2]], true); }
        crescent(b, X, Y, f.a, R * (.92 + k * .1), T.th * (1 - k * .35), span, h0, h1, rp, k > .78);
        if (T.th > 9) crescent(b, X, Y, f.a, R - T.th - 2, 2.4, span * .8, h0, h1, [rp[1], rp[1], rp[2], rp[2]], k > .5);
        if (f.el) for (let i = 0; i < 8; i++) { const u = (i + .5) / 8; if (u < h0 || u > h1) continue; const a = f.a - span + u * 2 * span; deco(b, f.el, X + Math.cos(a) * (R - 2), Y + Math.sin(a) * (R - 2), a, k, i, f.seed); }
        if (T.th > 9) lights.push([f.x + Math.cos(f.a) * R * .7, f.y + Math.sin(f.a) * R * .7, f.el ? EL[f.el].light : 'blue']); break;
      }
      case 'wave': { const r = f.max * easeOut(k), rp = fxRamp(f.col); b.globalAlpha = Math.min(1, e * 1.6); pring(b, x, y, r, Math.max(1, 5 * e), rp[1]); pring(b, x, y, r, Math.max(1, 2 * e), rp[3]); b.globalAlpha = e * .5; pring(b, x, y, r * .72, 1, rp[2]); break; }
      case 'hit': {
        const r = f.r * (.5 + .7 * easeOut(k)), n = f.crit ? 8 : 5;
        if (k < .4) { pdisc(b, x, y, f.r * .5 * (1 - k * 1.6), f.rp[2]); pdisc(b, x, y, f.r * .32 * (1 - k * 1.6), C.w); }
        for (let i = 0; i < n; i++) { const a = f.a + (i - (n - 1) / 2) * (f.crit ? .785 : .5), L = r * (i % 2 ? .75 : 1.15), q = L * (.35 + k * .6); pbar(b, x + Math.cos(a) * q, y + Math.sin(a) * q, x + Math.cos(a) * L, y + Math.sin(a) * L, k < .5 ? 3 : 1, f.rp[1]); pbar(b, x + Math.cos(a) * q, y + Math.sin(a) * q, x + Math.cos(a) * L, y + Math.sin(a) * L, 1, f.rp[3]); }
        if (f.crit) { b.globalAlpha = e; pring(b, x, y, r * 1.2, 2, C.y); } if (f.light && f.crit) lights.push([f.x, f.y, f.light]); break;
      }
      case 'sparkle': for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2; bolt(b, x, y, x + Math.cos(a) * f.r, y + Math.sin(a) * f.r, C.y, 4); } break;
      case 'spikes': for (let i = 0; i < 7; i++) { const u = i / 6 - .5, h = (1 - Math.abs(u) * 1.2) * 17 * Math.min(1, k * 6) * (k > .65 ? e / .35 : 1), X = x + u * f.r * 2.2, l = u * h * .7; pbar(b, X, y + 1, X + l, y - h, 3, f.rp[0]); pbar(b, X, y, X + l * .9, y - h * .9, 2, f.rp[1]); pbar(b, X, y, X + l, y - h, 1, f.rp[3]); } break;
      case 'glitch': for (let i = 0; i < 9; i++) { const X = x + (Math.random() - .5) * f.r * 2, Y = y + (Math.random() - .5) * f.r * 2, w = 3 + Math.random() * 9 | 0; px1(b, X - 1, Y, w, 2, C.r); px1(b, X + 1, Y, w, 2, C.c); px1(b, X, Y, w, 2, f.rp[i % 3]); } break;
      case 'boom': {
        const r = f.r, rp = fxRamp(f.col), n = Math.min(14, 7 + r / 8 | 0); if (k < .4) lights.push([f.x, f.y, 'lava']);
        if (k < .16) { pdisc(b, x, y, r * (.45 + k * 2), rp[2]); pdisc(b, x, y, r * (.3 + k * 2), C.w); break; }
        const u = (k - .16) / .84, puff = (r0, c, lift) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + f.seed, d = Math.sqrt((i + .5) / n) * r * (.45 + easeOut(u) * .4), q = Math.max(0, r0 * (.7 + hash(f.seed, i) * .6)); if (q > .7) pdisc(b, x + Math.cos(a) * d, y + Math.sin(a) * d * .8 - u * lift, q, c); } };
        b.globalAlpha = Math.min(1, (1 - u) * 1.8); puff(r * .3 * (1 - u * .3), '#3a2e40', 16); b.globalAlpha = 1;
        puff(r * .27 * (1 - u * 1.15), rp[0], 12); puff(r * .23 * (1 - u * 1.35), rp[1], 10); puff(r * .16 * (1 - u * 1.7), C.y, 8); puff(r * .09 * (1 - u * 2.1), C.w, 6);
        b.globalAlpha = 1 - u; pring(b, x, y + 2, r * (.7 + easeOut(u) * .5), Math.max(1, 3 * (1 - u)), rp[2], .7); break;
      }
      case 'shatter': {
        const fl = k < .14; for (let i = 0; i < f.L.length; i++) {
          const [px, py, c] = f.L[i], h = hash(f.seed, i), st = .1 + (py / f.h) * .28 + h * .12, u = Math.max(0, (k - st) / (1 - st)); if (u >= .98) continue; // terurai dari atas ke bawah
          const X = x + px + Math.cos(f.a) * u * (18 + h * 26) + (h - .5) * u * 34, Y = y + py - u * (14 + h * 40) + u * u * 20; b.globalAlpha = 1 - u * u;
          if (u > .35 && i % 5 === 0) glyph(b, i % 2, X, Y, h > .5 ? C.lg : C.g); else px1(b, X, Y, u > .55 ? 1 : f.st, u > .55 ? 1 : f.st, fl ? C.w : u > .3 && h > .6 ? C.lg : c);
        } break;
      }
      case 'muzzle': { const rp = fxRamp(f.col), r = 7 * e + 2; for (let i = -1; i <= 1; i++) pbar(b, x, y, x + Math.cos(f.a + i * .6) * r * (i ? 1 : 1.6), y + Math.sin(f.a + i * .6) * r * (i ? 1 : 1.6), i ? 1 : 3, rp[i ? 1 : 2]); pdisc(b, x, y, 2.6 * e + .6, C.w); break; }
      case 'zap': b.globalAlpha = e; pbar(b, f.x0 - cx, f.y0 - cy, f.x1 - cx, f.y1 - cy, 3, f.col); pbar(b, f.x0 - cx, f.y0 - cy, f.x1 - cx, f.y1 - cy, 1, C.w); lights.push([f.x1, f.y1, 'yel']); break;
      default: { const w = f.k === 'beam' ? Math.round(6 * e) + 1 : 3; b.globalAlpha = e; if (f.x1 === undefined) break; pbar(b, f.x0 - cx, f.y0 - cy, f.x1 - cx, f.y1 - cy, w, f.col); pbar(b, f.x0 - cx, f.y0 - cy, f.x1 - cx, f.y1 - cy, 1, C.w); }
    }
    b.globalAlpha = 1;
  }
}
function movePart(q, dt) { q.vy += q.g * dt; if (q.y > q.fl && q.vy > 0) { q.y = q.fl; q.vy *= -.4; q.vx *= .6; } }
function drawShot(b, s, cx, cy, lights) { // panah, paket ping, dan gelombang tebasan
  const l = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / l, uy = s.vy / l, x = s.x - cx, y = s.y - cy;
  if (s.wave !== undefined) {
    const k = 1 - s.left / 70, gt = GEAR[s.tool], el = gt && gt.pas, rp = el ? EL[el].rp : fxRamp(s.col);
    for (let i = 2; i; i--) { b.globalAlpha = .3 / i + .1; crescent(b, x - ux * i * 7 - ux * 10, y - uy * i * 7 - uy * 10, s.wave, 15 + k * 5, 5, 1.2, 0, 1, [rp[0], rp[0], rp[1], rp[1]], true); }
    b.globalAlpha = 1 - k * .5; crescent(b, x - ux * 10, y - uy * 10, s.wave, 16 + k * 5, 8, 1.25, 0, 1, rp, k > .8); b.globalAlpha = 1; lights.push([s.x, s.y, el ? EL[el].light : 'yel']); return;
  }
  if (s.arrow) {
    const t = s.tier || 'common', A = ARROW_LOOK[t], n = { common: 2, rare: 4, epic: 6, mythic: 8 }[t], rp = fxRamp(s.col);
    for (let i = n; i > 0; i--) { b.globalAlpha = .55 * (1 - i / (n + 1)); const d = 8 + i * 3, j = t === 'mythic' || t === 'epic' ? Math.sin(G.t * 40 + i) * 1.6 : 0; pdisc(b, x - ux * d - uy * j, y - uy * d + ux * j, Math.max(1, 3 - i * .3), rp[i < n / 2 ? 2 : 1]); }
    b.globalAlpha = 1; pbar(b, x - ux * 11, y - uy * 11, x, y, 3, C.k); pbar(b, x - ux * 10, y - uy * 10, x, y, 1, A.shaft);
    pbar(b, x - ux * 11 - uy * 2, y - uy * 11 + ux * 2, x - ux * 8, y - uy * 8, 1, A.fl); pbar(b, x - ux * 11 + uy * 2, y - uy * 11 - ux * 2, x - ux * 8, y - uy * 8, 1, A.fl);
    pdisc(b, x, y, 2.4, rp[1]); px1(b, x - 1, y - 1, 2, 2, A.head); px1(b, x + ux * 3, y + uy * 3, 1, 1, C.w); if (A.light) lights.push([s.x, s.y, A.light]); return;
  }
  const rp = fxRamp(s.col); for (let i = 4; i; i--) { b.globalAlpha = .6 - i * .12; px1(b, x - ux * i * 4 - 1, y - uy * i * 4 - 1, 3 - (i >> 1), 3 - (i >> 1), rp[1]); }
  b.globalAlpha = 1; const r = s.size > 2 ? 3.4 : 2.6; pdisc(b, x, y, r + 1, rp[0]); pdisc(b, x, y, r, rp[1]); px1(b, x - 1, y - 1, 2, 2, C.w); pring(b, x, y, r + 2 + Math.floor(G.t * 20) % 2, 1, rp[2]); lights.push([s.x, s.y, 'cyan']);
}
function drawEshot(b, s, cx, cy, lights) { // peluru boss: bola energi berekor
  if (s.panah) return drawPanahMusuh(b, s, cx, cy, lights);
  const l = Math.hypot(s.vx, s.vy) || 1, x = s.x - cx, y = s.y - cy, rp = fxRamp(s.col), p = Math.floor(G.t * 16) % 2;
  for (let i = 4; i; i--) { b.globalAlpha = .65 - i * .13; pdisc(b, x - s.vx / l * i * 4, y - s.vy / l * i * 4, 4 - i * .7, rp[1]); }
  b.globalAlpha = 1; pdisc(b, x, y, 5, C.k); pdisc(b, x, y, 4, rp[1]); pdisc(b, x - .5, y - .5, 2.4 + p * .5, rp[2]); px1(b, x - 1, y - 2, 2, 2, C.w); lights.push([s.x, s.y, s.light]);
}
function drawDome(b, x, y, col, hot) { const F = domeSpr(col), img = F[Math.floor(G.t * 14) % 12]; b.globalAlpha = hot ? 1 : .8 + Math.sin(G.t * 8) * .12; b.drawImage(img, Math.round(x - 18), Math.round(y - 35)); if (hot) { b.globalCompositeOperation = 'lighter'; b.drawImage(img, Math.round(x - 18), Math.round(y - 35)); b.globalCompositeOperation = 'source-over'; } b.globalAlpha = 1; }
// tanda ancang-ancang & pusing di atas malware
function drawTell(b, x, y) { const p = Math.floor(G.t * 14) % 2; px1(b, x - 2, y - 10 - p, 4, 9, C.k); px1(b, x - 1, y - 9 - p, 2, 4, p ? C.y : C.r); px1(b, x - 1, y - 4 - p, 2, 2, p ? C.y : C.r); }
function drawDizzy(b, x, y, w) { for (let i = 0; i < 3; i++) { const a = G.t * 6 + i * 2.1, X = x + Math.cos(a) * w, Y = y + Math.sin(a) * 2.5; px1(b, X - 1, Y, 3, 1, C.y); px1(b, X, Y - 1, 1, 3, i ? C.y : C.w); } }

// ---------------- TAMPILAN SKILL ----------------
// Pembuka semua skill: lingkaran terminal di kaki (fx 'cast'). Isi & penutupnya khas tiap skill.
const SKD = {
  nmap(b, cx, cy, a, ox, oy, rad) { // radar pixel: grid, sapuan, titik temuan
    const k = a.t / a.dur, r = rad * easeOut(Math.min(1, k * 1.3)), x = ox - cx, y = oy - cy, sw = a.t * 9; b.globalAlpha = .16 * (1 - k); pdisc(b, x, y, r, C.g);
    b.globalAlpha = 1 - k; pring(b, x, y, r, 3, C.lg); pring(b, x, y, r - 5, 1, C.g); pring(b, x, y, r * .66, 1, C.g); pring(b, x, y, r * .33, 1, C.g);
    for (let i = -r; i < r; i += 6) { px1(b, x + i, y, 3, 1, C.g); px1(b, x, y + i, 1, 3, C.g); }
    for (let i = 0; i < 7; i++) { b.globalAlpha = (1 - k) * (1 - i / 7); pbar(b, x, y, x + Math.cos(sw - i * .07) * r, y + Math.sin(sw - i * .07) * r, i ? 1 : 2, i ? C.g : '#e8ffc0'); } b.globalAlpha = 1;
    if (once(a, .7, 'end')) { for (const m of liveMons()) if (m.scan > 9) addFx({ k: 'wave', x: m.x, y: m.y - 8, max: 14, col: C.lg, dur: .3 }); bits(ox, oy, [C.lg, C.g], 14, 40); }
  },
  netcat(b, cx, cy, a, sx, sy, ex, ey) { // bayangan terminal + kabel koneksi berdenyut
    const k = a.t / a.dur, img = playerSpr()[G.p.dir][FR_WALK]; for (let i = 0; i < 5; i++) { b.globalAlpha = Math.max(0, .55 - k * .9) * (.4 + i * .14); b.drawImage(img, Math.round(sx + (ex - sx) * i / 5 - 12 - cx), Math.round(sy + (ey - sy) * i / 5 - 21 - cy)); }
    b.globalAlpha = 1 - k; pbar(b, sx - cx, sy - cy, ex - cx, ey - cy, 5, C.db); pbar(b, sx - cx, sy - cy, ex - cx, ey - cy, 3, C.lb); pbar(b, sx - cx, sy - cy, ex - cx, ey - cy, 1, C.w);
    for (let i = 0; i < 5; i++) { const u = (a.t * 3 + i / 5) % 1; glyph(b, i % 2, sx + (ex - sx) * u - cx - 1, sy + (ey - sy) * u - cy - 7, C.c); } b.globalAlpha = 1;
    if (once(a, 0, 'o')) addFx({ k: 'wave', x: sx, y: sy, max: 18, col: C.lb, dur: .3 }); if (once(a, .12, 'end')) { boom(ex, ey, 22, C.lb, false); addFx({ k: 'sparkle', x: ex, y: ey, r: 22, dur: .25 }); }
  },
  claws(b, cx, cy, a, a0, tx, ty) { // tiga cakaran raksasa, ditutup sayatan silang
    for (let i = 0; i < 3; i++) { const st = .1 + i * .12, u = (a.t - st) / .34; if (u <= 0 || u >= 1) continue; const s = i % 2 ? -1 : 1;
      for (let j = -1; j <= 1; j++) crescent(b, tx - cx - Math.cos(a0) * 14 + Math.cos(a0) * j * 7, ty - cy - Math.sin(a0) * 14 + Math.sin(a0) * j * 7, a0 + s * .3, 24, 5, 1.1, Math.max(0, (u - .35) / .65), easeOut(Math.min(1, u * 2.2)), ['#3a0c1c', '#b13e53', '#ff8a7a', C.w], u > .8); }
    if (once(a, .45, 'end')) { addFx({ k: 'hit', x: tx, y: ty, a: a0, r: 26, rp: fxRamp(C.r), crit: true, dur: .35 }); debris(tx, ty, [C.r, '#ff8a7a', C.w], 12, 90); }
  },
  fin(b, cx, cy, a, f, dx, dy) { // sirip hiu membelah air
    const x = f.x - cx, y = f.y - cy, d = dx < 0 ? 1 : 0; for (let i = 3; i; i--) { b.globalAlpha = .5 - i * .12; pdisc(b, x - dx * i * 11, y - dy * i * 11 + 2, 12 - i * 2, C.lb, .35); }
    b.globalAlpha = .75; pdisc(b, x, y + 2, 16, C.b, .35); pring(b, x, y + 2, 16 + Math.floor(a.t * 12) % 3, 2, C.c, .35); b.globalAlpha = 1; b.drawImage(finSpr()[d], Math.round(x - 15), Math.round(y - 21 + Math.sin(a.t * 14)));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = (a.t * 5 + i / 4) % 1; px1(b, x + s * (6 + u * 12) - dx * u * 10, y - Math.sin(u * Math.PI) * 9, 2, 2, u < .5 ? C.w : C.c); }
    if (a.t > a.dur - .06 && once(a, 0, 'end')) { boom(f.x, f.y - 4, 24, C.lb, false); debris(f.x, f.y, [C.c, C.w, C.lb], 16, 110); }
  },
  cat(b, cx, cy, a, x, y, h, dir, al) { // kucing GPU berekor api
    const img = catSpr()[Math.floor(a.t * 14) % 2]; b.globalAlpha = .35 * al; pdisc(b, x - cx, y + 5 - cy, 8, C.k, .35); b.globalAlpha = al; b.save(); b.translate(Math.round(x - cx), Math.round(y - h - 4 - cy)); if (dir < 0) b.scale(-1, 1); b.drawImage(img, -13, -10); b.restore(); b.globalAlpha = 1;
    if (al === 1) for (let i = 0; i < 2; i++) addPart({ x: x - dir * 9 + (Math.random() - .5) * 6, y: y - h + (Math.random() - .5) * 8, vx: -dir * 30, vy: -10 - Math.random() * 20, life: .35, col: [C.y, C.o, C.r][Math.random() * 3 | 0], s: 2, fire: 1 });
  },
  table(b, cx, cy, a, tx, ty, rad) { // tabel jatuh, retakan, baris data beterbangan
    const x = tx - cx, y = ty - cy, k = Math.min(1, a.t / .5), Y = y - 130 * (1 - k * k);
    if (a.t < .5) { b.globalAlpha = .25 + .3 * k; pdisc(b, x, y + 5, rad * k, '#0c2a1c', .5); b.globalAlpha = .9; pring(b, x, y + 5, rad, 1 + (Math.floor(a.t * 16) % 2), C.lg, .5); b.globalAlpha = .5; for (let i = -2; i <= 2; i++) px1(b, x + i * 9, Y - 34 - Math.abs(i) * 4, 1, 18, C.lg); }
    const u = Math.max(0, (a.t - .5) / .5); b.globalAlpha = 1;
    if (u > 0) for (let i = 0; i < 8; i++) { const q = i * .785 + .3, r = rad * (.5 + (i % 3) * .2) * Math.min(1, u * 6), m = [x + Math.cos(q + .15) * r * .5, y + 6 + Math.sin(q + .15) * r * .25]; b.globalAlpha = 1 - u; pbar(b, x, y + 6, ...m, 2, '#12101c'); pbar(b, ...m, x + Math.cos(q) * r, y + 6 + Math.sin(q) * r * .5, 1, i % 2 ? C.lg : '#12101c'); }
    b.globalAlpha = u > .5 ? (1 - u) * 2 : 1; b.drawImage(tableSpr(), Math.round(x - 24), Math.round(Y - 25 + (u > 0 && u < .2 ? 2 : 0))); b.globalAlpha = 1;
    if (once(a, .5, 'fx')) { addFx({ k: 'wave', x: tx, y: ty, max: rad * 1.3, col: C.lg, dur: .4 }); addFx({ k: 'wave', x: tx, y: ty, max: rad * .8, col: C.w, dur: .3 }); addFx({ k: 'scorch', x: tx, y: ty + 6, r: rad * .6, dur: 3 }); debris(tx, ty, ['#94b0c2', C.lbr, C.lg, C.w], 24, 120, 22); bits(tx, ty, [C.lg, C.w], 14, rad * .7); }
  },
  wifi(b, cx, cy, a, rad) { // menara sinyal + gelombang WiFi
    const x = G.p.x - cx, y = G.p.y - 10 - cy, tw = Math.sin(Math.min(1, a.t / a.dur) * Math.PI); b.globalAlpha = .28 * tw; px1(b, x - 6, y - 90, 12, 96, C.lb); b.globalAlpha = .6 * tw; px1(b, x - 2, y - 90, 4, 96, C.c); px1(b, x - 1, y - 90, 2, 96, C.w);
    for (const off of [0, .13, .26, .39]) { const k = (a.t - off) / .7; if (k <= 0 || k >= 1) continue; const r = rad * easeOut(k), n = Math.ceil(r * 5), w = Math.max(1, Math.round(5 * (1 - k))); b.globalAlpha = Math.min(1, (1 - k) * 1.5);
      for (let i = 0; i < n; i++) { const q = i / n * Math.PI * 2; if (Math.abs(((q + .785) % (Math.PI / 2)) - Math.PI / 4) > .58) continue; const X = x + Math.cos(q) * r, Y = y + Math.sin(q) * r; px1(b, X - w / 2, Y - w / 2, w, w, off ? C.lb : C.c); if (w > 2) px1(b, X, Y, 1, 1, C.w); } }
    b.globalAlpha = 1; if (once(a, .25, 'fx')) for (const m of liveMons()) if (Math.hypot(m.x - G.p.x, m.y - G.p.y) < rad) addFx({ k: 'sparkle', x: m.x, y: m.y - 10, r: 16, dur: .35 });
    if (once(a, .8, 'end')) addFx({ k: 'wave', x: G.p.x, y: G.p.y - 10, max: rad, col: C.c, dur: .25 });
  },
  exploit(b, cx, cy, a, ox, oy, x1, y1, dx, dy) { // segel berputar, lalu sinar raksasa berpilin
    const x = ox - cx, y = oy - 3 - cy, X = x1 - cx, Y = y1 - 3 - cy, L = Math.hypot(x1 - ox, y1 - oy);
    if (a.t < .4) { const k = a.t / .4, r = 24 - k * 8; pring(b, x, y, r, 2, C.r); pring(b, x, y, r * .65, 1, C.o); for (let i = 0; i < 6; i++) { const q = i * 1.047 + a.t * 12; pbar(b, x + Math.cos(q) * r, y + Math.sin(q) * r, x + Math.cos(q + 2.094) * r, y + Math.sin(q + 2.094) * r, 1, i % 2 ? C.o : C.r); } pdisc(b, x + dx * 10, y + dy * 10, 2 + k * 7, C.r); pdisc(b, x + dx * 10, y + dy * 10, 1 + k * 5, C.y); pdisc(b, x + dx * 10, y + dy * 10, k * 3, C.w); return; }
    const k = (a.t - .4) / .65, w = Math.max(1, Math.round(17 * (1 - k) * (.85 + Math.random() * .3))); b.globalAlpha = Math.min(1, (1 - k) * 2.5);
    pbar(b, x, y, X, Y, w + 8, '#5c1024'); pbar(b, x, y, X, Y, w + 4, C.r); pbar(b, x, y, X, Y, w, C.o); pbar(b, x, y, X, Y, Math.max(1, w * .55 | 0), C.y); pbar(b, x, y, X, Y, Math.max(1, w * .3 | 0), C.w);
    for (let d = 6; d < L; d += 3) { const s = Math.sin(d * .09 - a.t * 34) * (w * .7 + 4); px1(b, x + dx * d - dy * s, y + dy * d + dx * s, 2, 2, C.y); px1(b, x + dx * d + dy * s, y + dy * d - dx * s, 2, 2, '#ff8a7a'); }
    pdisc(b, x + dx * 8, y + dy * 8, w * .9, C.y); pdisc(b, x + dx * 8, y + dy * 8, w * .5, C.w); b.globalAlpha = 1;
    if (once(a, .4, 'fx')) { boom(x1, y1, 38, C.r); for (let i = 1; i < 5; i++) { addFx({ k: 'wave', x: ox + dx * L * i / 5, y: oy + dy * L * i / 5, max: 22, col: C.o, dur: .3 + i * .05 }); addFx({ k: 'scorch', x: ox + dx * L * i / 5, y: oy + dy * L * i / 5 + 8, r: 12, dur: 3 }); } }
    if (once(a, .85, 'end')) bits((ox + x1) / 2, (oy + y1) / 2, [C.r, C.o, C.y], 18, L * .4);
  },
};
