'use strict';
// ============================================================
//  CYBERWORLD - sprites.js
//  Semua pixel art dibuat lewat kode (tanpa file gambar).
//  Setiap sprite digambar pakai kotak (R), lalu diberi outline otomatis.
// ============================================================

const C = {
  k:'#1a1c2c', pu:'#5d275d', r:'#b13e53', o:'#ef7d57', y:'#ffcd75', lg:'#a7f070', g:'#38b764',
  dg:'#257179', db:'#29366f', b:'#3b5dc9', lb:'#41a6f6', c:'#73eff7', w:'#f4f4f4', lgr:'#94b0c2',
  gr:'#566c86', dgr:'#333c57', skin:'#f2c49b', skinD:'#d69a6e', br:'#8a5a3a', dbr:'#5c3a24',
  lbr:'#b07a4a', vio:'#9d65d8', lvio:'#d4a8ff'
};

function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function hexRGB(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0; let t = s;
    t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function addOutline(c, col) {
  const W = c.width, H = c.height, g = c.getContext('2d');
  const d = g.getImageData(0, 0, W, H), p = d.data;
  const a = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) a[i] = p[i * 4 + 3] > 0 ? 1 : 0;
  const [r, gg, b] = hexRGB(col);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (a[i]) continue;
    if ((x > 0 && a[i - 1]) || (x < W - 1 && a[i + 1]) || (y > 0 && a[i - W]) || (y < H - 1 && a[i + W])) {
      p[i * 4] = r; p[i * 4 + 1] = gg; p[i * 4 + 2] = b; p[i * 4 + 3] = 255;
    }
  }
  g.putImageData(d, 0, 0); return c;
}

function spr(w, h, fn, ol) {
  const c = mkCanvas(w, h), g = c.getContext('2d');
  const R = (x, y, ww, hh, col) => { g.fillStyle = col; g.fillRect(x, y, ww, hh); };
  fn(R, g);
  if (ol !== null) addOutline(c, ol || C.k);
  return c;
}

function flipH(c) {
  const o = mkCanvas(c.width, c.height), g = o.getContext('2d');
  g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); return o;
}

// ---------------- KANVAS PIXEL BER-SHADING (karakter & monster) ----------------
// Tiap bagian badan (elips, poligon, anggota badan) diberi cahaya dari kiri atas lalu dikunci ke ramp warna (gelap → terang).
// Bagian yang menimpa bagian lain otomatis diberi garis pemisah gelap, dan siluet luarnya diberi outline.
const mix = (a, b, t) => { const p = hexRGB(a), q = hexRGB(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const ramp5 = c => [mix(c, '#150c28', .68), mix(c, '#22164a', .38), c, mix(c, '#ffe6a8', .3), mix(c, '#ffffff', .62)];
const rampOf = P => [mix(P.d, '#120a20', .5), P.d, P.m, P.l, P.h];
function art(w, h, fn, ol) {
  const px = new Array(w * h).fill(null), seg = (x, y, a, b) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l));
    return [x - a[0] - dx * t, y - a[1] - dy * t, t];
  };
  const A = {
    part(inside, lum, rp, o = {}, B) { // B = kotak batas bentuk [x0, y0, x1, y1]: hanya pixel di sekitarnya yang diperiksa
      const M = new Uint8Array(w * h), n = rp.length;
      const X0 = B ? Math.max(0, Math.floor(B[0]) - 2) : 0, Y0 = B ? Math.max(0, Math.floor(B[1]) - 2) : 0, X1 = B ? Math.min(w, Math.ceil(B[2]) + 2) : w, Y1 = B ? Math.min(h, Math.ceil(B[3]) + 2) : h;
      for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (inside(x + .5, y + .5)) M[y * w + x] = 1;
      const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && M[y * w + x];
      if (o.sep !== false) for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
        const i = y * w + x; if (!M[i] && px[i] && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) px[i] = o.sep || rp[0];
      }
      for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) {
        if (!M[y * w + x]) continue;
        let L = lum(x + .5, y + .5) + (o.lum || 0);
        if (!at(x, y + 1) || !at(x + 1, y)) L -= .16; if (!at(x, y - 1)) L += .12;
        px[y * w + x] = rp[Math.max(0, Math.min(n - 1, Math.floor(L * n)))];
      }
    },
    ell(cx, cy, rx, ry, rp, o = {}) {
      const c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), N = (x, y) => { const a = x - cx, b = y - cy; return [(a * c + b * s) / rx, (b * c - a * s) / ry]; };
      A.part((x, y) => { const [a, b] = N(x, y); return a * a + b * b <= 1 && (!o.clip || o.clip(x, y)); }, (x, y) => {
        const a = (x - cx) / Math.max(rx, 1), b = (y - cy) / Math.max(ry, 1); return .5 - a * .22 - b * .36 + Math.sqrt(Math.max(0, 1 - Math.min(1, a * a + b * b))) * .08;
      }, rp, o, o.rot ? [cx - Math.max(rx, ry), cy - Math.max(rx, ry), cx + Math.max(rx, ry), cy + Math.max(rx, ry)] : [cx - rx, cy - ry, cx + rx, cy + ry]);
    },
    poly(pts, rp, o) {
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), W = Math.max(...xs) - x0 || 1, H = Math.max(...ys) - y0 || 1;
      A.part((x, y) => { let q = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) q = !q; } return q; },
        (x, y) => .82 - (x - x0) / W * .3 - (y - y0) / H * .4, rp, o, [x0, y0, Math.max(...xs), Math.max(...ys)]);
    },
    box(x, y, ww, hh, rp, o) { A.poly([[x, y], [x + ww, y], [x + ww, y + hh], [x, y + hh]], rp, o); },
    limb(pts, r0, r1, rp, o) { // anggota badan: garis patah dengan tebal r0 → r1
      const n = pts.length - 1, near = (x, y) => { let best = null; for (let i = 0; i < n; i++) { const [a, b, t] = seg(x, y, pts[i], pts[i + 1]), r = r0 + (r1 - r0) * (i + t) / n, d = Math.hypot(a, b) / r; if (!best || d < best[0]) best = [d, a / r, b / r]; } return best; };
      A.part((x, y) => near(x, y)[0] <= 1, (x, y) => { const [, a, b] = near(x, y); return .54 - a * .22 - b * .34; }, rp, o, [Math.min(...pts.map(p => p[0])) - Math.max(r0, r1), Math.min(...pts.map(p => p[1])) - Math.max(r0, r1), Math.max(...pts.map(p => p[0])) + Math.max(r0, r1), Math.max(...pts.map(p => p[1])) + Math.max(r0, r1)]);
    },
    p(x, y, ww, hh, col) { x = Math.round(x); y = Math.round(y); for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (i >= 0 && j >= 0 && i < w && j < h) px[j * w + i] = col; },
    on(x, y, ww, hh, col) { x = Math.round(x); y = Math.round(y); for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) if (i >= 0 && j >= 0 && i < w && j < h && px[j * w + i]) px[j * w + i] = col; }, // hanya di atas pixel yang sudah ada
    ln(x0, y0, x1, y1, col) { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) A.p(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, 1, 1, col); },
  };
  fn(A);
  const c = mkCanvas(w, h), g = c.getContext('2d');
  for (let i = 0; i < w * h; i++) if (px[i]) { g.fillStyle = px[i]; g.fillRect(i % w, i / w | 0, 1, 1); }
  return addOutline(c, ol || '#14101f');
}
const RP = {
  skin: ['#7a4030', '#b8704c', '#e8ae82', '#f8cfa4', '#ffe8cc'], hood: ['#141526', '#262b44', '#3a4466', '#566c86', '#94b0c2'],
  coat: ['#10163a', '#1f2c66', '#2f4699', '#3b6bd0', '#73b8f7'], cape: ['#2a0d30', '#4a1c4e', '#7a2c64', '#a83c6a', '#e0607a'], pants: ['#101222', '#1c2036', '#2c3354', '#434d78', '#5f6ea0'],
  boot: ['#1c0f28', '#3a1c48', '#5d2f6a', '#8a4f90', '#c090c0'], glove: ['#10121e', '#1e2234', '#333c57', '#566c86', '#94b0c2'], gold: ['#5c3410', '#a06a1c', '#e0a838', '#ffcd75', '#fff4c8'],
  steel: ['#1c2234', '#3c4864', '#6a7f9c', '#a4bccc', '#f4f8ff'], wood: ['#2c1810', '#5c3a24', '#8a5a3a', '#b8824e', '#e0b47c'], red: ['#3a0c1c', '#7a1c34', '#b13e53', '#ea6a5e', '#ffb090'],
};

// ---------------- PEMAIN & NPC (24x30) ----------------
// Satu rangka untuk semua manusia. dir: down/up/side. fr: indeks FRAMES. s: penampilan (jubah, rambut, topi, armor, ...).
const FRAMES = [
  { bob: 0, l: 0, r: 0, sw: 0, arm: 0 }, { bob: 1, l: 0, r: 0, sw: .5, arm: 0 }, // 0-1 diam (napas)
  { bob: 0, l: 2, r: 0, sw: -1.2, arm: 1.6, st: 3 }, { bob: -1, l: 0, r: 0, sw: -.4, arm: 0, st: .6 }, { bob: 0, l: 0, r: 2, sw: 1.2, arm: -1.6, st: -3 }, { bob: -1, l: 0, r: 0, sw: .4, arm: 0, st: -.6 }, // 2-5 jalan
  { bob: 0, l: 0, r: 0, sw: 1.6, arm: 0, st: 2.6, atk: 1 }, { bob: 1, l: 0, r: 0, sw: 2.6, arm: 0, st: 3.2, atk: 2 }, // 6-7 menyerang
];
const FR_WALK = 2, FR_ATK = 6;
function human(dir, fr, s) {
  const F = FRAMES[fr], side = dir === 'side', up = dir === 'up';
  return art(24, 30, A => {
    const y = F.bob, H = s.helm, B = s.body, Lg = s.legs, sk = s.skin ? ramp5(s.skin) : RP.skin;
    const coat = B ? rampOf(B) : s.coat, leg = Lg ? rampOf(Lg) : s.pants, boot = Lg ? [mix(Lg.d, '#0c0818', .6), mix(Lg.d, '#0c0818', .25), Lg.d, Lg.m, Lg.l] : s.boot || RP.boot, glove = B ? rampOf(B) : s.glove || sk;
    const cape = B ? B.cape : s.cape;
    const drawCape = () => {
      if (!cape) return;
      if (side) A.poly([[8, 16 + y], [12, 16 + y], [11, 25], [5 - F.sw, 27], [2 - Math.abs(F.sw) * 1.3, 25 - Math.abs(F.sw) * .7]], cape);
      else {
        A.poly([[6, 16 + y], [18, 16 + y], [20.5 + F.sw * .7, 25.5], [16 + F.sw, 27.4], [12 + F.sw, 26], [8 + F.sw, 27.4], [3.5 + F.sw * .7, 25.5]], cape);
        if (up) { A.ln(9, 18 + y, 8 + F.sw, 25, cape[1]); A.ln(15, 18 + y, 16 + F.sw, 25, cape[1]); A.on(4, 25, 17, 1, B ? B.a : s.capeTrim || cape[3]); }
      }
    };
    const legs = () => {
      if (s.robe) return;
      if (side) for (const k of [-1, 1]) { const f = (F.st || 0) * k, lift = k * (F.st || 0) < 0 && !F.atk ? 1 : 0;
        A.limb([[12, 22 + y], [12 + f, 26 - lift]], 2, 1.7, leg, { lum: k < 0 ? -.2 : 0 }); A.poly([[10 + f, 25.2 - lift], [13.6 + f, 25.2 - lift], [15.6 + f, 27 - lift], [15.6 + f, 29 - lift], [10 + f, 29 - lift]], boot, { lum: k < 0 ? -.15 : 0 }); }
      else for (const [x, l] of [[9, F.l], [15, F.r]]) {
        A.box(x - 2, 22 + y, 4, 5 - l - y, leg); A.box(x - 2, 26 - l, 4, 3, boot);
        if (Lg) { A.p(x - 1, 23 - (l >> 1), 2, 2, Lg.l); A.p(x - 1, 23 - (l >> 1), 1, 1, Lg.h); }
      }
      if (Lg && Lg.id === 'hon' || Lg && Lg.id === 'enc') { if (side) A.poly([[8, 21 + y], [16, 21 + y], [17, 25 + y], [7, 25 + y]], leg); else { A.poly([[6.4, 21 + y], [11, 21 + y], [10.5, 25.4 + y], [5, 24.6 + y]], leg); A.poly([[13, 21 + y], [17.6, 21 + y], [19, 24.6 + y], [13.5, 25.4 + y]], leg); } } // pelindung paha
      if (Lg && Lg.kaki) Lg.kaki(A, side, up, y, F);
    };
    const arm = (x0, x1, yy, far) => { A.limb([[x0, 18 + y], [x1, yy + y]], 1.9, 1.5, coat, { lum: far ? -.2 : .04 }); A.ell(x1, yy + 1.2 + y, 1.7, 1.6, glove, { lum: far ? -.15 : .05 }); };
    const pauldron = (x, dirx) => {
      if (!B) return; const rp = rampOf(B), yy = 17 + y; if (B.pundak) return B.pundak(A, x, yy, dirx, rp); // armor berfragmen (fragmenseni.js)
      if (B.id === 'av') A.ell(x, yy, 2.6, 2.1, rp, { lum: .1 });
      if (B.id === 'enc') { A.box(x - 2.8, yy - 2.6, 5.6, 5, rp, { lum: .06 }); A.p(x - 1, yy - 1, 1, 1, B.a); }
      if (B.id === 'hon') { A.poly([[x - 2.8, yy - 2], [x + 2.8, yy - 2], [x + 3 + dirx, yy + 1], [x - 3 + dirx, yy + 1]], rp, { lum: .1 }); A.poly([[x - 2.4 + dirx, yy + .6], [x + 2.4 + dirx, yy + .6], [x + 2 + dirx, yy + 3], [x - 2 + dirx, yy + 3]], ramp5(C.r)); }
      if (B.id === 'qt') { A.poly([[x - 2.4, yy + 2], [x + 2.4, yy + 2], [x + dirx * 4, yy - 5]], rp, { lum: .12 }); A.p(x, yy, 1, 1, B.v); }
    };
    // ---- belakang badan ----
    if (!up) drawCape();
    if (side) arm(13, 14 - F.arm * 1.8 + (F.atk ? 4 : 0), F.atk ? 19 : 21.5, true);
    legs();
    // ---- badan ----
    if (s.robe) {
      const sw = F.sw * .5;
      A.poly([[7, 16 + y], [17, 16 + y], [19.4 + sw, 28.6], [4.6 + sw, 28.6]], coat);
      A.ln(8, 21 + y, 7 + sw, 27, coat[1]); A.ln(16, 21 + y, 17 + sw, 27, coat[1]); A.on(4, 27, 16, 1, s.trim); A.on(4, 28, 16, 1, mix(s.trim, '#201020', .4)); A.p(11, 17 + y, 2, 10 - y, s.trim); A.p(12, 17 + y, 1, 10 - y, mix(s.trim, '#201020', .3));
      A.on(7, 21 + y, 10, 1, mix(s.trim, '#201020', .5));
    } else if (side) {
      A.poly([[8.4, 16 + y], [15.4, 16 + y], [16, 23.6 + y], [7.8, 23.6 + y]], coat, { lum: .12 }); A.on(8, 21 + y, 8, 1, B ? B.a : coat[0]); A.on(14, 21 + y, 2, 1, B ? C.w : C.c);
      if (!B && s.glow) A.p(14, 17 + y, 1, 4, s.glow);
    } else {
      A.poly([[6.6, 16 + y], [17.4, 16 + y], [17.8, 24 + y], [6.2, 24 + y]], coat, { lum: .14 });
      if (B) {
        A.on(6, 21 + y, 12, 1, B.d); A.p(11, 21 + y, 2, 1, B.a); if (B.id !== 'hon') { A.ln(8, 18 + y, 8, 20 + y, B.d); A.ln(15, 18 + y, 15, 20 + y, B.d); }
        if (!up) ARMOR_EMB_BIG[B.id]((x, yy, w, h, c) => A.p(x, yy, w, h, c), 10, 17 + y);
      } else if (!up) {
        if (s.glow) { A.poly([[10, 16 + y], [14, 16 + y], [12, 20 + y]], RP.steel, { sep: false }); A.p(11, 18 + y, 2, 6, coat[0]); A.p(12, 18 + y, 1, 6, s.glow); A.p(8, 19 + y, 1, 1, C.lg); A.p(8, 22 + y, 2, 1, coat[3]); A.p(14, 22 + y, 2, 1, coat[3]); }
        else { A.p(11, 17 + y, 1, 6, coat[1]); A.p(12, 18 + y, 1, 1, coat[4]); A.p(12, 20 + y, 1, 1, coat[4]); }
        A.on(6, 21 + y, 12, 1, s.belt || coat[0]); A.p(11, 21 + y, 2, 1, C.y);
      }
    }
    if (B && B.badan) { B.badan(A, side, up, y); if (!side && !up) B.dada((x, yy, w, h, c) => A.p(x, yy, w, h, c), 10, 17 + y); }
    if (up) drawCape();
    // ---- lengan ----
    if (side) { if (F.atk) arm(11, F.atk === 1 ? 15 : 18, F.atk === 1 ? 16 : 19); else arm(11, 11 + F.arm * 1.8, 21.8); pauldron(11, -1); }
    else {
      const a = F.atk;
      if (a) { arm(6, a === 1 ? 4 : 7, a === 1 ? 19 : 21); arm(18, a === 1 ? 20.4 : 18, a === 1 ? 16 : 21.6); } else { arm(6, 4.8, 21.6 + F.arm * .5); arm(18, 19.2, 21.6 - F.arm * .5); }
      pauldron(5.6, -1); pauldron(18.4, 1);
    }
    if (s.scarf) { A.poly([[6.5, 15.4 + y], [17.5, 15.4 + y], [16.5, 18.4 + y], [7.5, 18.4 + y]], s.scarf); if (!up) A.poly([[14, 17.6 + y], [17, 17.6 + y], [18 + F.sw, 23 + y], [15 + F.sw, 23.6 + y]], s.scarf); }
    // ---- kepala ----
    if (H) return helm(A, dir, H, y, F);
    if (s.hood) {
      A.ell(12, 9.6 + y, side ? 7 : 7.4, 7.3, s.hood);
      A.poly(side ? [[5, 6 + y], [8, 5 + y], [8, 14 + y], [2.6, 13 + y]] : [[9, 3.4 + y], [12, .8 + y], [15, 3.4 + y]], s.hood, { sep: false });
      if (up) { A.ln(12, 4 + y, 12, 14 + y, s.hood[1]); A.p(10, 9 + y, 4, 1, s.glow); A.p(9, 10 + y, 1, 2, s.glow); A.p(14, 10 + y, 1, 2, s.glow); A.p(11, 11 + y, 2, 2, C.lg); }
      else {
        const x = side ? 15.4 : 12, rx = side ? 4 : 5.3;
        A.ell(x, 11.2 + y, rx, 4.8, ['#0a0a14', '#0a0a14', '#12121f', '#1c1c30', '#1c1c30'], { sep: s.hood[3] });
        A.ell(x + (side ? .4 : 0), 12.4 + y, rx - .9, 3.4, [sk[1], sk[2], sk[2], sk[3], sk[3]], { sep: false, lum: .12 });
        const v0 = side ? 13 : 7, vw = side ? 6 : 10; // visor
        A.p(v0, 10 + y, vw, 1, '#1f5a3a'); A.p(v0, 11 + y, vw, 2, C.g); A.p(v0 + 1, 11 + y, 3, 1, C.lg); A.p(side ? v0 + 4 : 13, 11 + y, 2, 1, C.lg); A.p(v0 + 1, 11 + y, 1, 1, C.w);
        if (side) A.p(16, 15 + y, 2, 1, sk[1]); else A.p(11, 15 + y, 2, 1, sk[0]);
        A.p(side ? 9 : 4, 10 + y, 1, 3, C.c); if (!side) A.p(19, 10 + y, 1, 3, C.lb);
      }
      return;
    }
    if (s.long) A.poly([[5, 8 + y], [19, 8 + y], [19.6, 20 + y], [16, 19 + y], [8, 19 + y], [4.4, 20 + y]], s.hair);
    A.ell(12, 10.4 + y, 6, 6.2, [mix(sk[1], sk[2], .55), sk[2], sk[2], sk[3], sk[4]], { lum: .14, sep: sk[0] }); A.p(5, 11 + y, 1, 2, sk[2]); A.p(18, 11 + y, 1, 2, sk[1]);
    for (const x of [8, 14]) { A.p(x, 10 + y, 2, 3, C.w); A.p(x + (x === 8 ? 1 : 0), 10 + y, 1, 3, s.eye || '#24304e'); A.p(x, 9 + y, 2, 1, s.brow || (s.hair ? s.hair[1] : '#a0a0b0')); }
    A.p(11, 13 + y, 2, 1, sk[1]); A.p(7, 13 + y, 1, 1, '#f09a86'); A.p(16, 13 + y, 1, 1, '#f09a86'); if (!s.beard) A.p(11, 15 + y, 2, 1, sk[0]);
    if (s.hair) { A.ell(12, 7.4 + y, 7, 5.4, s.hair, { clip: (x, yy) => yy < 7.6 + y || x < 6.6 && yy < 12 + y || x > 17.4 && yy < 12 + y }); A.p(8, 7 + y, 2, 2, s.hair[2]); A.p(12, 7 + y, 3, 1, s.hair[2]); A.p(8, 4 + y, 4, 1, s.hair[4]); }
    if (s.bald) { A.p(5, 8 + y, 1, 5, s.bald[3]); A.p(18, 8 + y, 1, 5, s.bald[2]); A.p(9, 5 + y, 2, 1, sk[4]); }
    if (s.band) { A.on(5, 7 + y, 14, 2, s.band); A.on(5, 8 + y, 14, 1, mix(s.band, '#200818', .4)); A.p(11, 7 + y, 2, 2, C.y); }
    if (s.beard) { A.poly([[6, 13 + y], [18, 13 + y], [16, 20 + y], [12, 24 + y], [8, 20 + y]], s.beard); A.p(9, 14 + y, 6, 1, s.beard[4]); A.p(11, 15 + y, 2, 1, '#7a3a3a'); A.ln(10, 17 + y, 11, 21 + y, s.beard[2]); A.ln(14, 17 + y, 13, 21 + y, s.beard[2]); }
    if (s.mustache) { A.p(8, 14 + y, 8, 1, s.mustache); A.p(7, 13 + y, 2, 1, s.mustache); A.p(15, 13 + y, 2, 1, s.mustache); }
    if (s.glasses) { A.p(7, 10 + y, 4, 3, C.c); A.p(13, 10 + y, 4, 3, C.c); A.p(11, 10 + y, 2, 1, C.k); A.p(7, 10 + y, 2, 1, C.w); A.p(13, 10 + y, 2, 1, C.w); A.p(9, 12 + y, 1, 1, C.db); A.p(14, 12 + y, 1, 1, C.db); }
    if (s.monocle) { A.p(13, 9 + y, 4, 1, C.y); A.p(13, 13 + y, 4, 1, C.y); A.p(17, 10 + y, 1, 7, C.y); A.p(14, 10 + y, 2, 2, C.c); }
    if (s.hat) { A.ell(12, 5.6 + y, 6.4, 4.4, s.hat, { clip: (x, yy) => yy < 7 + y }); A.ell(12, 7.2 + y, 9.8, 1.7, s.hat); A.on(6, 5 + y, 12, 1, C.y); }
    if (s.tophat) { A.box(7, 1 + y, 10, 6.4, s.tophat); A.on(7, 5 + y, 10, 1, C.r); A.on(7, 4 + y, 10, 1, '#ea6a5e'); A.ell(12, 7.2 + y, 8.6, 1.5, s.tophat); }
    if (s.staff) { A.limb([[21, 7], [21, 28]], .9, .9, RP.wood); A.ell(21, 5, 2.6, 2.8, ['#12507a', '#2a8ac8', '#41a6f6', '#73eff7', '#ffffff']); A.p(18, 8, 1, 2, C.y); A.p(23, 8, 1, 2, C.y); }
  });
}
// helm tiap set punya siluet sendiri
function helm(A, dir, H, y, F) {
  const rp = rampOf(H), side = dir === 'side', up = dir === 'up', v = H.v, dark = '#0c0a18';
  const slit = (x, yy, w) => { A.p(x, yy, w, 2, dark); A.p(x + 1, yy, w - 2, 1, v); };
  if (H.helm) return H.helm(A, side, up, y, rp, F); // armor berfragmen (fragmenseni.js)
  if (H.id === 'av') { // Antivirus: helm bulat aerodinamis, sirip telinga & centang hijau
    A.poly(side ? [[8, 9 + y], [11, 9 + y], [6, 1 + y]] : [[3, 10 + y], [6, 9 + y], [3, 2 + y]], rp); if (!side) A.poly([[18, 9 + y], [21, 10 + y], [21, 2 + y]], rp);
    A.ell(12, 9.8 + y, 7.2, 7.2, rp);
    if (up) { A.p(11, 4 + y, 2, 11, H.d); A.p(9, 8 + y, 1, 4, C.g); A.p(14, 8 + y, 1, 4, C.g); }
    else if (side) { A.poly([[12, 9 + y], [19.4, 8.4 + y], [18.6, 14 + y], [13, 13 + y]], ['#0c3a4a', '#1f7a8a', '#41c0d8', '#73eff7', '#ffffff']); A.p(8, 9 + y, 3, 3, C.g); A.p(9, 10 + y, 1, 1, C.lg); }
    else { A.poly([[6, 8.6 + y], [18, 8.6 + y], [16.6, 13.6 + y], [12, 14.6 + y], [7.4, 13.6 + y]], ['#0c3a4a', '#1f7a8a', '#41c0d8', '#73eff7', '#ffffff']); A.p(11, 4 + y, 2, 3, C.g); A.p(12, 3 + y, 1, 2, C.lg); }
  } else if (H.id === 'enc') { // Enkripsi: helm ksatria kotak seperti gembok
    A.limb([[7.4, 8 + y], [7.4, 3 + y], [9, 1.8 + y], [15, 1.8 + y], [16.6, 3 + y], [16.6, 8 + y]], 1.2, 1.2, RP.steel);
    A.poly([[5, 5 + y], [19, 5 + y], [19.8, 9 + y], [18.6, 17 + y], [5.4, 17 + y], [4.2, 9 + y]], rp);
    A.on(5, 8 + y, 14, 1, H.d);
    if (up) { A.p(11, 6 + y, 2, 10, H.l); A.p(7, 14 + y, 10, 1, H.a); }
    else if (side) { slit(12, 10 + y, 8); A.p(8, 6 + y, 2, 10, H.a); for (const k of [0, 2, 4]) A.p(13 + k, 14 + y, 1, 2, dark); }
    else { slit(6, 10 + y, 12); A.p(11, 5 + y, 2, 11, H.a); A.p(12, 6 + y, 1, 10, H.a2); A.p(11, 13 + y, 2, 2, dark); for (const k of [7, 9, 14, 16]) A.p(k, 14 + y, 1, 2, dark); }
  } else if (H.id === 'hon') { // Honeypot: kabuto segi enam bertanduk lebah
    if (side) A.limb([[14, 5 + y], [17, 1.6 + y], [21, 1.6 + y]], 1.2, .6, RP.gold); else { A.limb([[8, 5 + y], [5, 1.6 + y], [2, 2 + y]], 1.3, .6, RP.gold); A.limb([[16, 5 + y], [19, 1.6 + y], [22, 2 + y]], 1.3, .6, RP.gold); }
    A.poly([[6, 5 + y], [12, 2 + y], [18, 5 + y], [21, 13 + y], [18, 16.6 + y], [6, 16.6 + y], [3, 13 + y]], rp);
    A.ln(12, 3 + y, 12, 8 + y, H.h); A.on(4, 12 + y, 17, 1, H.d);
    if (up) { A.on(4, 14 + y, 16, 1, H.d); A.poly([[10, 2 + y], [14, 2 + y], [15 + F.sw, 12 + y], [12 + F.sw, 14 + y]], ramp5(C.r)); }
    else {
      const x = side ? 13 : 7, w = side ? 7 : 10; A.p(x, 9 + y, w, 6, dark); A.p(x + 1, 10 + y, 2, 2, v); if (!side) A.p(14, 10 + y, 2, 2, v); else A.p(x + 4, 10 + y, 2, 2, v); A.p(x + 1, 10 + y, 1, 1, C.w);
      A.on(x, 13 + y, w, 2, C.r); for (let k = 0; k < w; k += 2) A.on(x + k, 13 + y, 1, 1, C.w);
      if (side) A.poly([[9, 2.6 + y], [12, 2.6 + y], [6, 10 + y], [2 - F.sw, 9 + y]], ramp5(C.r)); else A.poly([[10.6, 3.6 + y], [13.4, 3.6 + y], [12.4, .4 + y]], ramp5(C.r));
    }
  } else { // Quantum: mahkota kristal bertingkat dengan orbit cahaya
    const P = [[5, 7], [4, 1], [8, 4.4], [12, .2], [16, 4.4], [20, 1], [19, 7]];
    A.poly(P.map(([x, yy]) => [x, yy + y]), RP.gold);
    A.ell(12, 10.2 + y, 7, 6.8, rp); A.on(5, 7 + y, 14, 1, C.y); A.on(5, 6 + y, 14, 1, '#fff4c8');
    if (up) { A.p(11, 8 + y, 2, 7, H.l); A.p(11, 10 + y, 2, 2, v); A.ln(7, 13 + y, 16, 13 + y, H.d); }
    else if (side) { A.poly([[13, 9 + y], [19, 9 + y], [17.6, 16 + y], [14, 16 + y]], [dark, dark, '#1c1030', '#2a1848', '#2a1848']); A.p(15, 10 + y, 3, 2, v); A.p(16, 10 + y, 1, 1, C.w); A.p(9, 9 + y, 2, 5, H.h); }
    else { A.poly([[7, 9 + y], [17, 9 + y], [15.4, 15 + y], [12, 17 + y], [8.6, 15 + y]], [dark, dark, '#1c1030', '#2a1848', '#2a1848']); A.p(8, 10 + y, 3, 2, v); A.p(13, 10 + y, 3, 2, v); A.p(8, 10 + y, 1, 1, C.w); A.p(13, 10 + y, 1, 1, C.w); A.p(11, 13 + y, 2, 1, H.l); }
    A.p(11, 4 + y, 2, 2, v); A.p(11, 4 + y, 1, 1, C.w);
  }
}
const HACKER = { hood: RP.hood, coat: RP.coat, cape: RP.cape, pants: RP.pants, boot: RP.boot, glove: RP.glove, glow: C.c, capeTrim: C.o };
const playerFrame = (dir, fr, look = {}) => human(dir, fr, { ...HACKER, ...look });
const person = o => [0, 1, 2, 3, 4, 5, 6, 7].map(f => human('down', f, o));

// ---------------- MONSTER BIASA (24x24, golem 36x36, warden 48x48) ----------------
// f = 0..3 fase gerak. Semua menghadap kanan.
const ph4 = f => Math.sin(f * Math.PI / 2), pc4 = f => Math.cos(f * Math.PI / 2);
function slime(f) {
  const q = ph4(f), G5 = ['#14503c', '#1f8a4c', '#4cc864', '#a7f070', '#e8ffc0'];
  return art(24, 24, A => {
    const top = 7 + q * 1.6, rx = 9.2 + q * .9;
    A.ell(12, 20, rx + 1.4, 2.6, G5, { lum: -.2, clip: (x, y) => y < 22.4 });
    A.part((x, y) => { const a = (x - 12) / rx, b = (y - 21) / (21 - top); return y < 22 && a * a * (1 - .15 * b) + b * b <= 1; }, (x, y) => .66 - (x - 12) / rx * .24 - (y - top) / 15 * .36, G5);
    A.ell(5 - q, 12 - q * 2, 1.4, 1.6, G5); A.ell(20 + q, 9 + q * 2, 1.1, 1.2, G5); // tetesan
    const y = Math.round(top);
    A.p(8, y + 2, 3, 1, C.w); A.p(7, y + 3, 2, 2, C.w); A.p(12, y + 2, 1, 1, '#e8ffc0'); // kilau
    for (const x of [7, 14]) { A.p(x, y + 5, 3, 3, C.w); A.p(x + 1, y + 6, 2, 2, C.k); A.p(x + 1, y + 6, 1, 1, C.r); }
    A.p(6, y + 4, 2, 1, G5[0]); A.p(8, y + 5, 2, 1, G5[0]); A.p(16, y + 4, 2, 1, G5[0]); A.p(14, y + 5, 2, 1, G5[0]);
    A.p(7, 15, 11, 7, G5[1]); A.p(8, 16, 9, 5, '#eef4f8'); A.ln(8, 16, 12, 19, '#7a8cac'); A.ln(16, 16, 12, 19, '#7a8cac'); A.p(12, 18, 1, 2, C.r); // surat spam bersegel
  }, '#0c2a24');
}
function worm(f) {
  const O = ['#4a1220', '#8e2a34', '#cc4c44', '#ef7d57', '#ffc48a'], O2 = ['#3a1030', '#6a1c40', '#9a3050', '#c84a5c', '#ff9f7a'];
  return art(24, 24, A => {
    const P = i => [2.6 + i * 3.5, 17 + Math.sin(i * 1.25 + f * Math.PI / 2) * 2.2 - (i > 3 ? (i - 3) * 2.6 : 0)];
    for (let i = 0; i < 5; i++) { const [x, y] = P(i), r = 2.2 + i * .42; A.poly([[x - 1.4, y - r + .6], [x - .6, y - r - 2.4], [x + 1.4, y - r + .6]], RP.gold); A.ell(x, y, r, r + .3, i % 2 ? O : O2); A.p(x - 1, y + 1, 2, 1, C.y); }
    const [x, y] = [18, P(5)[1] + 1.4];
    A.limb([[x - 1, y - 3], [x - 3, y - 7], [x - 1, y - 9]], .9, .6, RP.gold); A.limb([[x + 1, y - 3], [x + 2, y - 7], [x + 4, y - 8]], .9, .6, RP.gold);
    A.ell(x, y, 4.8, 4.5, O); A.p(x - 3, y - 3, 3, 1, O[4]);
    A.p(x, y - 2, 4, 3, C.w); A.p(x + 2, y - 1, 2, 2, C.k); A.p(x + 2, y - 1, 1, 1, C.r); A.p(x - 1, y - 3, 4, 1, O[0]);
    const j = f % 2; A.p(x - 1, y + 2, 5, 1 + j, '#2a0818'); A.p(x, y + 2, 1, 1, C.w); A.p(x + 2, y + 2, 1, 1, C.w); A.limb([[x + 3, y + 2], [x + 5, y + 3 + j]], .9, .6, RP.gold);
  });
}
function bug(f) {
  const B5 = ['#141a2e', '#2c3854', '#4c5f80', '#8098b4', '#d4e4f0'], a = ph4(f);
  return art(24, 24, A => {
    for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (i % 2 ? a : -a) * k; A.limb([[12 + k * 5, 14 + i * 2], [12 + k * 9, 11 + i * 4 + u], [12 + k * 10.4, 15 + i * 3.2 + u]], .9, .7, RP.steel, { lum: -.12 }); }
    A.limb([[10, 7], [7, 3], [5, 3 + a]], .7, .6, RP.steel); A.limb([[14, 7], [17, 3], [19, 3 - a]], .7, .6, RP.steel); A.p(4, 2 + a, 2, 2, f % 2 ? C.r : C.y); A.p(18, 2 - a, 2, 2, f % 2 ? C.y : C.r);
    A.ell(12, 15, 7.6, 7.2, B5); A.ln(12, 9, 12, 21, B5[0]); A.ln(7, 12, 9, 19, B5[1]); A.ln(17, 12, 15, 19, B5[1]);
    A.ell(12, 8, 5, 3.6, B5); A.p(8, 7, 3, 2, C.r); A.p(13, 7, 3, 2, C.r); A.p(8, 7, 1, 1, '#ffd0a0'); A.p(13, 7, 1, 1, '#ffd0a0'); A.limb([[9, 10], [8, 12]], .8, .5, RP.gold); A.limb([[15, 10], [16, 12]], .8, .5, RP.gold);
    A.ell(12, 15.4, 2.8, 2.8, ['#4a0c1c', '#8a1c34', f % 2 ? '#ea5a4e' : '#b13e53', '#ffb070', '#fff4c8']); A.p(8, 18, 1, 1, C.lg); A.p(15, 18, 1, 1, C.lg); A.p(8, 12, 2, 1, B5[4]); // inti botnet & LED
  });
}
function shade(f) {
  const V = ['#1a0a28', '#36164a', '#5d2a78', '#8a4aa8', '#c890e0'], a = ph4(f), c = pc4(f);
  return art(24, 24, A => {
    const n = 7, P = [[5, 10], [6, 4], [12, 1], [18, 4], [19, 10], [21 + a, 18]];
    for (let i = n; i >= 0; i--) P.push([3 - a * .6 + i * 18 / n, i % 2 ? 22.6 : 18 + ((i / 2 + f) % 2) * 1.6]);
    A.poly(P, V); A.ln(8, 13, 7 + a, 19, V[1]); A.ln(16, 13, 17 + a, 19, V[1]); A.ln(12, 15, 12 + a, 20, V[1]);
    A.limb([[5, 11], [2.4, 14 + c]], 1.8, 1.3, V); A.limb([[19, 11], [21.6, 14 - c]], 1.8, 1.3, V);
    for (const [x, y] of [[1, 15 + c], [20, 15 - c]]) for (let i = 0; i < 3; i++) A.p(x + i, y, 1, 2 + (i === 1 ? 1 : 0), '#d8f8ff'); // cakar
    A.ell(12, 8.4, 5, 5, ['#06020c', '#06020c', '#0e0618', '#160a24', '#160a24'], { sep: V[3] });
    A.p(8, 7, 3, 2, C.c); A.p(13, 7, 3, 2, C.c); A.p(9, 7, 1, 1, C.w); A.p(14, 7, 1, 1, C.w); A.p(8, 9, 1, 2, '#2a8ac8'); A.p(15, 9, 1, 2, '#2a8ac8'); // mata berair data
    for (let i = 0; i < 4; i++) A.p(9 + i * 2, 11 + (i + f) % 2, 1, 1, '#5d8ac8');
    A.p(11, 15, 2, 1, C.lvio); A.p(10, 16, 1, 2, C.lvio); A.p(13, 16, 1, 2, C.lvio); // rune
  }, '#0c0416');
}
function frog(f) {
  const T5 = ['#0c343c', '#175a62', '#257f84', '#4cb8a0', '#b0f0c8'], q = Math.max(0, ph4(f)) * 2;
  return art(24, 24, A => {
    for (const k of [-1, 1]) { A.ell(12 + k * 7, 18, 3.8, 3.6, T5, { lum: -.06 }); A.poly([[12 + k * 5, 20], [12 + k * 9.6, 20], [12 + k * 11.2, 22.6], [12 + k * 4, 22.6]], T5); }
    A.ell(12, 15.4 - q, 8, 6.4 + q * .3, T5); A.ell(12, 18 - q, 5.6, 3.6, ['#4c8a7c', '#7cc0a4', '#b8e8c4', '#dcf8dc', '#ffffff'], { sep: false });
    for (const x of [7, 17]) { A.ell(x, 8.6 - q, 3, 3, T5); A.p(x - 1, 7 - q, 3, 3, C.y); A.p(x, 7 - q, 1, 3, C.k); A.p(x - 1, 7 - q, 1, 1, C.w); }
    A.ln(6, 14 - q, 18, 14 - q, T5[0]); A.p(5, 13 - q, 1, 1, T5[0]); A.p(18, 13 - q, 1, 1, T5[0]); A.p(8, 15 - q, 1, 1, C.w); A.p(15, 15 - q, 1, 1, C.w);
    A.p(4, 14, 1, 1, T5[4]); A.p(6, 17, 1, 1, T5[4]); A.p(18, 16, 1, 1, T5[1]);
    A.limb([[12, 10 - q], [14, 3], [20, 1.4]], .9, .6, RP.wood); A.ln(20, 2, 20, 6 + f % 2, C.lgr); // joran umpan
    const y = 7 + f % 2; A.p(18, y, 5, 4, C.o); A.p(18, y, 5, 1, C.y); A.p(19, y + 2, 1, 1, C.w); A.p(21, y + 2, 1, 1, C.w); // kartu kredensial
  });
}
function sniper(f) { // pemanah bertudung: visor merah, busur menyala, tabung panah di punggung
  const K5 = ['#2a1410', '#5c2a1c', '#9a4a28', '#d07a3c', '#ffb870'], a = ph4(f), y = f % 2;
  return art(24, 24, A => {
    A.limb([[7, 10 + y], [4, 5 + y]], 1.7, 1.7, RP.wood); A.p(2, 3 + y, 1, 2, C.r); A.p(4, 2 + y, 1, 2, C.y); A.p(6, 3 + y, 1, 2, C.r);
    A.limb([[10, 17], [9 + a, 21.5]], 1.6, 1.4, RP.boot); A.limb([[13, 17], [14 - a, 21.5]], 1.6, 1.4, RP.boot);
    A.poly([[8, 9 + y], [15, 9 + y], [17, 18], [12, 19.6], [5 - a * .5, 18.6]], K5); A.p(8, 14 + y, 8, 1, RP.gold[3]);
    A.ell(11.6, 7 + y, 4.8, 4.9, K5); A.poly([[7, 6 + y], [5, 1.6 + y], [12, 2.6 + y]], K5);
    A.ell(13.2, 7.6 + y, 2.9, 2.9, ['#0a0610', '#0a0610', '#140c1c', '#1c1226', '#1c1226'], { sep: false }); A.p(12, 7 + y, 4, 1, C.r); A.p(14, 7 + y, 2, 1, '#ffd0a0');
    A.limb([[17, 5 + y], [20.6, 8 + y], [21, 12 + y], [20.6, 16 + y], [17, 19 + y]], 1, .8, RP.gold); A.ln(17, 5 + y, 17, 19 + y, C.w);
    A.limb([[13, 12 + y], [19.6, 12 + y]], 1.5, 1.2, K5, { lum: .08 }); A.ln(14, 11 + y, 22, 11 + y, C.lgr); A.p(22, 11 + y, 1, 1, C.r);
  });
}
function witch(f) { // penyihir sandi: topi runcing, jubah biru tua, tongkat berkristal
  const H5 = ['#2a0a30', '#561c58', '#8c3080', '#c850a0', '#ff9ad0'], J5 = ['#10142e', '#1e2854', '#34427c', '#5468a8', '#90a8e0'], a = ph4(f), y = f % 2;
  return art(24, 24, A => {
    A.poly([[8, 12 + y], [15, 12 + y], [18 + a * .6, 21], [15, 22.4], [12, 21.2], [8, 22.4], [4.6 + a * .6, 21]], J5); A.ln(11, 14 + y, 11, 20, C.lvio);
    A.p(8, 18, 1, 1, C.c); A.p(14, 17, 1, 1, C.c); A.p(9, 15 + y, 1, 1, C.y);
    A.ell(11.6, 10 + y, 3.9, 3.6, ['#4a7a6a', '#6aa88a', '#94d0a4', '#c0ecc0', '#e8ffe0']); A.p(12, 9 + y, 1, 2, C.k); A.p(14, 9 + y, 1, 2, C.k); A.p(7, 10 + y, 2, 4, H5[3]);
    A.poly([[3, 8 + y], [11.6, 5.6 + y], [20, 8 + y], [11.6, 9.2 + y]], H5); A.poly([[7.4, 7 + y], [9, 2.6 + y], [5, .4], [11, .4 + y * .6], [15.4, 7 + y]], H5); A.on(7, 6 + y, 9, 1, C.y);
    A.limb([[19.4, 9 + y], [19.4, 22]], .9, .9, RP.wood); A.limb([[14, 14 + y], [18.6, 14.6 + y]], 1.5, 1.2, J5, { lum: .08 });
    A.ell(19.4, 6.4 + y, 2.6, 2.8, f % 2 ? ['#1a5a8a', '#3a9ad0', '#73eff7', '#c8ffff', '#ffffff'] : ['#5a2a8a', '#8a4ad0', '#c890f7', '#ecc8ff', '#ffffff']);
  });
}
function trojan(f) {
  const W5 = RP.wood, y0 = f % 2, a = ph4(f);
  return art(24, 24, A => {
    A.limb([[4, 11 + y0], [1.8, 13 + y0 + a], [2, 17]], 1.4, .8, ramp5(C.r)); // ekor
    for (const [x, l] of [[6, -.2], [15, -.2], [8, 0], [13, 0]]) A.box(x - 1, 15, 3, 4.6, W5, { lum: l });
    A.box(2, 18.6, 19, 2, W5); for (const x of [6, 17]) { A.ell(x, 20.4, 2.6, 2.4, RP.steel); A.p(x - 1 + (f >> 1), 19 + f % 2, 1, 2, RP.steel[0]); A.p(x, 20, 1, 1, C.y); }
    A.ell(10, 12 + y0, 7, 4.8, W5); for (const x of [6, 10, 14]) A.ln(x, 9 + y0, x, 15 + y0, W5[1]); A.on(3, 13 + y0, 14, 1, C.y); // papan & sabuk emas
    A.p(7, 11 + y0, 5, 4, '#1c0c10'); A.p(8, 12 + y0, 1, 1, C.r); A.p(10, 12 + y0, 1, 1, C.r); A.p(7, 10 + y0, 5, 1, W5[4]); // pintu rahasia, ada yang mengintip
    A.poly([[12, 11 + y0], [14, 4 + y0], [19, 3 + y0], [18, 12 + y0]], W5);
    A.poly([[14, 3 + y0], [18.4, 2.4 + y0], [23, 6.6 + y0], [22.4, 9.4 + y0], [18, 8.6 + y0], [14.4, 7 + y0]], W5);
    A.poly([[14.4, 3.6 + y0], [16, .4 + y0], [17.4, 3.4 + y0]], W5); A.limb([[15, 3 + y0], [12, 6 + y0], [11, 10 + y0]], 1.3, 1, ramp5(C.r)); // telinga & surai
    A.p(17, 4 + y0, 3, 2, C.r); A.p(18, 4 + y0, 1, 1, '#fff4c8'); A.p(21, 7 + y0, 1, 1, W5[0]); A.ln(17, 8 + y0, 20, 4 + y0, C.y);
  });
}
function golem(f) {
  const S5 = ['#161c30', '#333f5c', '#566c86', '#8aa4b8', '#d8e8ec'], a = ph4(f) * 1.4, y = f % 2;
  return art(36, 36, A => {
    for (const [x, k] of [[12, a], [24, -a]]) { A.box(x - 3, 25, 6.4, 7 - Math.max(0, k), S5, { lum: -.12 }); A.box(x - 4, 31 - Math.max(0, k), 8, 3, S5); }
    A.limb([[7, 15 + y], [4, 21 + a]], 3.6, 3, S5, { lum: -.05 }); A.limb([[29, 15 + y], [32, 21 - a]], 3.6, 3, S5, { lum: -.05 });
    A.ell(4.4, 25.4 + a, 4, 3.8, S5); A.ell(31.6, 25.4 - a, 4, 3.8, S5); for (const [x, k] of [[2, a], [29, -a]]) { A.ln(x + 1, 27 + k, x + 1, 28 + k, S5[0]); A.ln(x + 3, 27 + k, x + 3, 28 + k, S5[0]); }
    A.poly([[8, 11 + y], [28, 11 + y], [30, 18 + y], [26, 27 + y], [10, 27 + y], [6, 18 + y]], S5);
    A.poly([[4, 11 + y], [11, 8.6 + y], [13, 14 + y], [6, 17 + y]], S5, { lum: .08 }); A.poly([[32, 11 + y], [25, 8.6 + y], [23, 14 + y], [30, 17 + y]], S5); // bahu batu
    A.poly([[11, 4 + y], [14, 1.6 + y], [22, 1.6 + y], [25, 4 + y], [25, 11 + y], [22, 13 + y], [14, 13 + y], [11, 11 + y]], S5, { lum: .05 });
    A.p(12, 6 + y, 12, 1, S5[0]); for (const x of [13, 20]) { A.p(x, 7 + y, 3, 2, C.r); A.p(x + 1, 7 + y, 1, 1, C.y); } A.p(14, 11 + y, 8, 1, S5[0]); for (let i = 0; i < 4; i++) A.p(14 + i * 2, 10 + y, 1, 1, S5[4]);
    for (const [x0, y0, x1, y1] of [[9, 19, 12, 22], [12, 22, 11, 25], [25, 15, 27, 19], [22, 3, 20, 5]]) A.ln(x0, y0 + y, x1, y1 + y, y ? C.o : C.r); // retakan menyala
    for (let i = 0; i < 9; i++) { A.p(7 + i, 15 + y + (i >> 1), 1, 1, i % 2 ? RP.gold[2] : RP.gold[4]); A.p(28 - i, 15 + y + (i >> 1), 1, 1, i % 2 ? RP.gold[1] : RP.gold[3]); } // rantai
    A.limb([[15, 18 + y], [15, 15 + y], [16.4, 13.8 + y], [19.6, 13.8 + y], [21, 15 + y], [21, 18 + y]], 1.1, 1.1, RP.steel); A.box(12.4, 17.6 + y, 11.2, 8, RP.gold); A.p(17, 20 + y, 2, 2, C.k); A.p(17, 22 + y, 2, 2, C.k); A.p(16, 20 + y, 4, 1, C.k);
    A.p(8, 10 + y, 2, 1, '#4c8a4c'); A.p(27, 11 + y, 2, 1, '#4c8a4c'); // lumut
  });
}
function warden(f) {
  const a = ph4(f), y = f % 2, R5 = RP.red, O5 = ['#5c1c10', '#a8401c', '#ef7d57', '#ffb860', '#fff4c8'], D5 = ['#0e0f1c', '#22263e', '#3a4466', '#5f7396', '#a8c0d4'];
  return art(48, 48, A => {
    A.poly([[13, 14 + y], [35, 14 + y], [41 + a, 42], [35 + a, 45], [29 + a, 42], [24 + a, 45], [18 + a, 42], [12 + a, 45], [7 + a, 42]], ramp5('#7a2234')); // jubah
    for (const x of [18, 30]) { A.box(x - 3.4, 32, 7, 10, D5); A.box(x - 4.4, 40, 9, 5.4, D5); A.p(x - 2, 34, 3, 2, C.o); A.p(x - 4, 41, 8, 1, D5[4]); }
    A.poly([[14, 16 + y], [34, 16 + y], [33, 28 + y], [31, 35 + y], [17, 35 + y], [15, 28 + y]], R5);
    for (let j = 0; j < 5; j++) { A.on(15, 19 + j * 3 + y, 19, 1, R5[1]); for (let i = 0; i < 4; i++) A.on(16 + i * 5 + (j % 2) * 2, 17 + j * 3 + y, 1, 2, R5[1]); } // zirah bata
    A.poly([[19, 34 + y], [29, 34 + y], [27, 40 + y], [24, 42 + y], [21, 40 + y]], RP.gold); A.ell(24, 23 + y, 4, 4, ['#7a1c10', '#c84020', '#ffa040', '#ffe080', '#ffffff']); // inti api
    A.limb([[36, 20 + y], [39, 28 + y]], 3.2, 2.6, D5); A.ell(12, 17 + y, 5.4, 4.6, O5); A.ell(36, 17 + y, 5.4, 4.6, O5); A.poly([[33, 15 + y], [40, 13 + y], [43, 7 + y]], RP.gold); A.poly([[8, 13 + y], [15, 15 + y], [5, 7 + y]], RP.gold);
    A.poly([[18, 6 + y], [22, 3 + y], [26, 3 + y], [30, 6 + y], [31, 13 + y], [27, 17 + y], [21, 17 + y], [17, 13 + y]], D5); A.p(18, 9 + y, 12, 2, '#0a0610'); A.p(19, 9 + y, 4, 2, f % 2 ? C.y : C.o); A.p(25, 9 + y, 4, 2, f % 2 ? C.y : C.o); A.p(23, 5 + y, 2, 11, RP.gold[3]); for (const x of [20, 22, 25, 27]) A.p(x, 13 + y, 1, 2, '#0a0610');
    A.poly([[20, 4 + y], [18, 1 + (f + 1) % 2], [22, 2 + y], [24 + a, 0], [26, 2 + y], [30, 1 + f % 2], [28, 4 + y]], O5); // jambul api
    A.poly([[41, 4], [44, 1], [46, 5], [45, 28], [41, 28]], RP.steel); A.ln(43, 5, 43, 26, C.o); A.p(43, 8, 1, 3, C.y); A.p(43, 16, 1, 3, C.y); A.box(37.4, 27, 10, 3, RP.gold); A.box(41.4, 30, 3.4, 6, RP.wood); A.ell(42, 31.6, 2.6, 2.4, D5); // pedang
    A.poly([[2, 16 + y], [11, 13 + y], [20, 16 + y], [20, 29 + y], [11, 38 + y], [2, 29 + y]], O5); A.poly([[4, 18 + y], [11, 15.4 + y], [18, 18 + y], [18, 28 + y], [11, 35 + y], [4, 28 + y]], R5); // perisai
    A.poly([[11, 18 + y], [15, 24 + y], [14, 29 + y], [11, 31 + y], [8, 29 + y], [7, 25 + y], [9.6, 23 + y]], O5); A.p(10, 27 + y, 2, 3, C.w);
  });
}

// ---------------- MINI BOSS DUNGEON (48x48) ----------------
const crown = (A, x, y, w, h = 7) => { // mahkota emas berpermata
  A.poly([[x - w, y], [x - w - 1, y - h], [x - w * .45, y - h * .5], [x, y - h - 2], [x + w * .45, y - h * .5], [x + w + 1, y - h], [x + w, y]], RP.gold);
  A.on(x - w, y - 2, w * 2, 1, RP.gold[1]); A.p(x - 1, y - 4, 2, 2, C.r); A.p(x - 1, y - 4, 1, 1, '#ffb090'); A.p(x - w + 1, y - 3, 1, 1, C.c); A.p(x + w - 2, y - 3, 1, 1, C.c);
};
function wormking(f) { // cacing raksasa bermahkota
  const O = ['#4a1220', '#8e2a34', '#cc4c44', '#ef7d57', '#ffc48a'], O2 = ['#3a1030', '#6a1c40', '#9a3050', '#c84a5c', '#ff9f7a'], bl = ['#7a4030', '#b8704c', '#e8ae82', '#f8cfa4', '#ffe8cc'];
  return art(48, 48, A => {
    const P = i => i < 5 ? [5 + i * 5.4, 37 + Math.sin(i * 1.1 + f * Math.PI / 2) * 2.4] : [29 + (i - 5) * 1.6, 33 - (i - 5) * 6];
    for (let i = 0; i < 7; i++) { const [x, y] = P(i), r = 4.2 + i * .62; A.poly([[x - 5, y - r + 3], [x - 4, y - r - 4], [x + 1, y - r + 1.4]], RP.gold); A.ell(x, y, r, r, i % 2 ? O : O2); A.ell(x + 1.4, y + r * .5, r * .6, r * .36, bl, { sep: false }); A.p(x - 1, y - 1, 2, 2, f % 2 ? C.y : C.o); }
    const y = 17 + ph4(f), x = 34;
    A.ell(x, y, 10.4, 9.6, O); A.p(x - 6, y - 7, 6, 1, O[4]);
    A.ell(x + 4, y - 1.6, 3.8, 3.6, ['#8a9ab4', '#c8d4e0', '#ffffff', '#ffffff', '#ffffff']); A.p(x + 4, y - 3, 3, 3, C.r); A.p(x + 5, y - 2, 2, 2, C.k); A.ell(x - 4, y - 1.4, 2.6, 2.6, ['#8a9ab4', '#c8d4e0', '#ffffff', '#ffffff', '#ffffff']); A.p(x - 4, y - 2, 2, 2, C.k); A.p(x, y - 6, 8, 1, O[0]); A.p(x - 7, y - 5, 4, 1, O[0]);
    A.poly([[x - 5, y + 3], [x + 10, y + 2], [x + 8, y + 8], [x - 2, y + 8.6]], ['#1a0410', '#2a0818', '#4a1020', '#4a1020', '#6a1828']); for (let i = 0; i < 6; i++) { A.p(x - 4 + i * 2.4, y + 3, 1, 2, C.w); if (i % 2) A.p(x - 3 + i * 2, y + 6, 1, 2, C.w); }
    A.limb([[x + 8, y + 4], [x + 12, y + 7], [x + 10, y + 11]], 1.8, .8, RP.gold); A.limb([[x - 5, y + 6], [x - 6, y + 10], [x - 2, y + 12]], 1.8, .8, RP.gold);
    crown(A, x, y - 7, 7);
  });
}
function crystalroot(f) { // bayangan rootkit berbalut kristal hash
  const V = ['#150820', '#30144a', '#54267a', '#8444b0', '#c890f0'], a = ph4(f), K1 = ['#1c3a7a', '#2a6ac8', '#41a6f6', '#8ceeff', '#ffffff'], K2 = ['#3a1a6a', '#6a3ab0', '#9d65d8', '#d4a8ff', '#ffffff'];
  const shard = (A, x, y, w, h, t, rp) => { A.poly([[x - w, y], [x - w + t * .5, y - h * .7], [x + t, y - h], [x + w + t * .5, y - h * .62], [x + w, y]], rp); A.ln(x, y - 1, x + t * .8, y - h * .8, rp[4]); };
  return art(48, 48, A => {
    shard(A, 9, 26, 3.4, 20, -5, K2); shard(A, 39, 26, 3.4, 21, 5, K1); shard(A, 15, 16, 3, 13, -3, K1); shard(A, 33, 16, 3, 13, 3, K2);
    const P = [[10, 22], [13, 10], [24, 5], [35, 10], [38, 22], [43 + a, 36]]; for (let i = 9; i >= 0; i--) P.push([5 - a + i * 4.2, i % 2 ? 45.6 : 38 + ((i / 2 + f) % 2) * 2.4]);
    A.poly(P, V); for (const x of [14, 20, 28, 34]) A.ln(x, 28, x + (x - 24) * .3 + a, 40, V[1]);
    A.limb([[11, 23], [5, 29 + a]], 3.4, 2.4, V); A.limb([[37, 23], [43, 29 - a]], 3.4, 2.4, V);
    for (const [x, y] of [[3, 31 + a], [41, 31 - a]]) for (let i = 0; i < 4; i++) A.poly([[x + i * 1.7 - 1, y], [x + i * 1.7 + .8, y], [x + i * 1.7 - .4, y + 5]], K1);
    A.ell(24, 17, 9, 8.6, ['#05010a', '#05010a', '#0c0418', '#140822', '#140822'], { sep: V[4] });
    for (const x of [17, 26]) { A.p(x, 15, 5, 3, C.c); A.p(x + 1, 15, 2, 1, C.w); A.p(x + (x < 20 ? 0 : 4), 14, 1, 1, C.c); A.p(x + 2, 18, 1, 3, '#2a8ac8'); } for (let i = 0; i < 6; i++) A.p(19 + i * 2, 22 + (i + f) % 2, 1, 2, '#8ceeff');
    shard(A, 24, 9, 2.6, 9, 0, K2); shard(A, 19, 9, 1.8, 6, -2, K1); shard(A, 29, 9, 1.8, 6, 2, K1);
    A.poly([[24, 26], [28, 31], [24, 37], [20, 31]], K1); A.p(23, 29, 1, 3, C.w); for (const [x, y] of [[12, 34], [35, 33]]) shard(A, x, y, 2, 7, x < 24 ? -2 : 2, K2);
    A.p(6, 10 + a, 1, 1, C.w); A.p(42, 8 - a, 1, 1, C.w);
  }, '#0a0414');
}
function phishqueen(f) { // katak ratu dengan mahkota & umpan kail
  const T5 = ['#0a2c38', '#14525e', '#227a80', '#46b49c', '#a8f0c4'], q = Math.max(0, ph4(f)) * 1.6, a = f % 2;
  return art(48, 48, A => {
    A.poly([[8, 24 - q], [40, 24 - q], [46, 44], [2, 44]], ramp5('#8a2c6a')); A.on(2, 42, 44, 1, C.y); // jubah ratu
    for (const k of [-1, 1]) { A.ell(24 + k * 14, 36, 7, 6.6, T5); A.poly([[24 + k * 9, 40], [24 + k * 19, 40], [24 + k * 22, 45.4], [24 + k * 8, 45.4]], T5); for (let i = 0; i < 3; i++) A.p(24 + k * (12 + i * 3), 44, 1, 1, T5[4]); }
    A.ell(24, 31 - q, 15.4, 12.6 + q * .4, T5); A.ell(24, 36 - q, 10.6, 7.4, ['#4c8a7c', '#7cc0a4', '#b8e8c4', '#dcf8dc', '#ffffff'], { sep: false }); for (let i = 0; i < 3; i++) A.ln(17 + i, 34 + i * 3 - q, 31 - i, 34 + i * 3 - q, '#8ccca8');
    for (const x of [14, 34]) { A.ell(x, 18 - q, 5.4, 5.4, T5); A.ell(x, 18 - q, 3.5, 3.5, ['#a06a1c', '#e0a838', '#ffcd75', '#ffe8a8', '#ffffff']); A.p(x - 1, 15 - q, 2, 6, C.k); A.p(x - 2, 16 - q, 1, 1, C.w); A.p(x - 4, 14 - q, 9, 1, '#c84a9a'); A.p(x + (x < 24 ? -6 : 5), 13 - q, 2, 1, C.k); A.p(x + (x < 24 ? -5 : 4), 14 - q, 2, 1, C.k); }
    A.ln(12, 27 - q, 36, 27 - q, T5[0]); A.ln(12, 28 - q, 36, 28 - q, '#c83a5a'); A.p(11, 26 - q, 1, 2, T5[0]); A.p(36, 26 - q, 1, 2, T5[0]); for (const x of [15, 20, 27, 32]) A.p(x, 28 - q, 1, 2, C.w);
    for (const [x, y] of [[11, 31], [13, 35], [35, 32], [37, 35], [24, 21]]) A.p(x, y - q, 2, 1, T5[4]);
    A.on(14, 40 - q, 20, 1, C.y); A.p(23, 39 - q, 2, 3, C.c); crown(A, 24, 17 - q, 5.4, 7);
    A.limb([[40, 34], [42, 12], [38, 4], [44, 3]], 1.1, .7, RP.wood); A.ln(44, 3, 44, 11 + a, C.lgr); A.ell(43.4, 14 + a, 3, 3, ['#7a3c10', '#c86a20', '#ffa040', '#ffe080', '#ffffff']); A.ln(44, 17 + a, 42, 19 + a, C.lgr); // tongkat pancing
  });
}
function ransomlord(f) { // golem emas dengan gembok raksasa di dada
  const G5 = ['#2c2010', '#5c4420', '#947238', '#d0a850', '#ffe8a0'], D5 = ['#0e0f1c', '#22263e', '#3a4466', '#5f7396', '#a8c0d4'], a = ph4(f) * 1.6, y = f % 2, hot = f % 2 ? C.y : C.o;
  return art(48, 48, A => {
    A.poly([[10, 14 + y], [38, 14 + y], [44 + a, 42], [36, 45], [12, 45], [4 + a, 42]], ramp5('#5d1c3a'));
    for (const x of [17, 31]) { A.box(x - 4.6, 33, 9, 9, G5, { lum: -.1 }); A.box(x - 6, 40, 12, 5.4, D5); A.p(x - 5, 41, 10, 1, D5[4]); }
    A.limb([[9, 20 + y], [5.6, 30 + a]], 4.6, 3.8, G5); A.limb([[39, 20 + y], [42.4, 30 - a]], 4.6, 3.8, G5); A.ell(6, 35 + a, 5, 4.6, D5); A.ell(42, 35 - a, 5, 4.6, D5); for (const [x, k] of [[3, a], [39, -a]]) for (let i = 0; i < 3; i++) A.p(x + i * 2.4, 37 + k, 1, 3, C.y);
    A.poly([[10, 15 + y], [38, 15 + y], [40, 24 + y], [34, 37 + y], [14, 37 + y], [8, 24 + y]], G5);
    for (const k of [-1, 1]) { A.ell(24 + k * 15, 17 + y, 6.6, 5.6, D5); for (const d of [-3, 1, 5]) A.poly([[24 + k * (15 + d) - 1.6, 13 + y], [24 + k * (15 + d) + 1.6, 13 + y], [24 + k * (16 + d * 1.4), 6 + y + Math.abs(d)]], RP.steel); }
    A.poly([[16, 6 + y], [19, 3 + y], [29, 3 + y], [32, 6 + y], [31, 14 + y], [28, 18 + y], [20, 18 + y], [17, 14 + y]], D5); A.poly([[17, 6 + y], [12, 1 + y], [11, 8 + y], [17, 10 + y]], RP.steel); A.poly([[31, 6 + y], [36, 1 + y], [37, 8 + y], [31, 10 + y]], RP.steel);
    A.poly([[18, 9 + y], [23, 11 + y], [22, 13 + y], [18, 12 + y]], ['#7a1020', '#b13e53', hot, C.y, C.w], { sep: '#0a0610' }); A.poly([[30, 9 + y], [25, 11 + y], [26, 13 + y], [30, 12 + y]], ['#7a1020', '#b13e53', hot, C.y, C.w], { sep: '#0a0610' }); for (let i = 0; i < 4; i++) A.p(20 + i * 2.3, 15 + y, 1, 2, hot); A.p(23, 4 + y, 2, 5, C.y);
    for (let i = 0; i < 13; i++) { const c = i % 2 ? RP.steel[2] : RP.steel[4]; A.p(11 + i, 20 + (i >> 1) + y, 2, 1, c); A.p(35 - i, 20 + (i >> 1) + y, 2, 1, c); } // rantai
    A.limb([[19, 24 + y], [19, 21 + y], [21, 19 + y], [27, 19 + y], [29, 21 + y], [29, 24 + y]], 1.7, 1.7, RP.steel); A.box(15.4, 23.6 + y, 17.2, 12.4, RP.gold); A.p(16, 25 + y, 16, 1, '#fff4c8'); A.ell(24, 28.4 + y, 2.6, 2.4, ['#1a0410', '#1a0410', '#4a1020', hot, hot]); A.poly([[23, 29 + y], [25, 29 + y], [26, 34 + y], [22, 34 + y]], ['#1a0410', '#1a0410', '#2a0818', '#2a0818', '#4a1020'], { sep: false }); for (const [x, yy] of [[16, 34], [31, 34], [16, 26], [31, 26]]) A.p(x, yy + y, 1, 1, RP.gold[0]);
    for (const [p, q, r, s] of [[11, 27, 14, 31], [36, 26, 34, 32]]) A.ln(p, q + y, r, s + y, hot);
  });
}

// ---------------- LAST BOSS & CERITA ----------------
function authorReal() { // Author asli: jas putih, kacamata, membawa laptop
  return spr(32, 32, R => {
    R(12, 26, 3, 4, C.dgr); R(17, 26, 3, 4, C.dgr); R(11, 30, 4, 2, C.k); R(17, 30, 4, 2, C.k);
    R(9, 14, 14, 13, C.w); R(9, 24, 14, 3, C.lgr); R(15, 14, 2, 12, C.lvio); R(9, 14, 14, 1, C.lgr);
    R(6, 15, 3, 9, C.w); R(23, 15, 3, 9, C.w); R(6, 22, 3, 2, C.lgr); R(23, 22, 3, 2, C.lgr);
    R(10, 13, 12, 2, C.vio);
    R(8, 19, 16, 7, C.gr); R(9, 20, 14, 5, C.dgr); R(10, 21, 12, 3, C.c); R(11, 21, 4, 1, C.w); R(8, 25, 16, 1, C.lgr);
    R(6, 24, 3, 2, C.skin); R(23, 24, 3, 2, C.skin);
    R(11, 3, 10, 10, C.skin); R(11, 12, 10, 1, C.skinD);
    R(10, 1, 12, 3, C.dbr); R(10, 3, 2, 5, C.dbr); R(20, 3, 2, 4, C.dbr); R(13, 0, 6, 1, C.dbr);
    R(12, 7, 3, 2, C.k); R(17, 7, 3, 2, C.k); R(15, 7, 2, 1, C.k); R(13, 7, 1, 1, C.c); R(18, 7, 1, 1, C.c);
    R(14, 11, 4, 1, C.skinD);
  });
}
// isi poligon per pixel (tanpa anti-alias) & garis pixel, untuk sayap naga
function fillPoly(R, pts, col) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
    const px = x + .5, py = y + .5; let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if ((yi > py) !== (yj > py) && px < (xj - xi) * (py - yi) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) R(x, y, 1, 1, col);
  }
}
function pline(R, x0, y0, x1, y1, col) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
  for (let i = 0; i <= n; i++) R(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1, col);
}
// ---------------- SPRITE PIXEL BERPALET (raja & naga) ----------------
// Bentuk digambar dengan kurva & gradasi di kanvas seukuran pixel game, lalu tiap pixel dikunci ke palet bertingkat
// (gelap → dasar → terang → highlight), diberi kilau pixel (post), dan outline hitam 1 pixel. Hasilnya pixel art ber-shading.
const LW = c => c.lw || c.width, LH = c => c.lh || c.height;
function drawSpr(b, img, x, y) { b.drawImage(img, Math.round(x), Math.round(y)); }
function pxSpr(w, h, fn, pal, post, ol) {
  const c = mkCanvas(w, h), cg = c.getContext('2d'), P = pal.map(hexRGB);
  const layer = draw => { // tiap bagian (sayap, badan, kepala, ...) dikunci ke palet dan diberi outline sendiri
    const l = mkCanvas(w, h), g = l.getContext('2d', { willReadFrequently: true }); // pixelnya sering dibaca: kanvas di CPU jauh lebih cepat
    g.lineJoin = 'round'; g.lineCap = 'round'; draw(g);
    const d = g.getImageData(0, 0, w, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 120) { p[i + 3] = 0; continue; }
      let best = P[0], bd = 1e9;
      for (const q of P) { const dr = p[i] - q[0], dg = p[i + 1] - q[1], db = p[i + 2] - q[2], dd = dr * dr * 3 + dg * dg * 4 + db * db * 2; if (dd < bd) { bd = dd; best = q; } }
      p[i] = best[0]; p[i + 1] = best[1]; p[i + 2] = best[2]; p[i + 3] = 255;
    }
    g.putImageData(d, 0, 0); addOutline(l, ol || '#101018'); cg.drawImage(l, 0, 0);
  };
  fn(layer);
  if (post) post((x, y, ww, hh, col) => { cg.fillStyle = col; cg.fillRect(Math.round(x), Math.round(y), ww, hh); });
  return c;
}
const lgrad = (g, x0, y0, x1, y1, stops) => { const q = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([t, c]) => q.addColorStop(t, c)); return q; };
const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
const dot = (g, x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
const poly = (g, pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(...pts[0]); for (const q of pts.slice(1)) g.lineTo(...q); g.closePath(); g.fill(); };
const tube = (g, a, b, c, d, r0, r1, fill, n = 40) => { for (let i = 0; i <= n; i++) { const k = i / n, [x, y] = bez(a, b, c, d, k); g.fillStyle = fill; g.beginPath(); g.arc(x, y, r0 + (r1 - r0) * k, 0, Math.PI * 2); g.fill(); } };

// naga Kali: naga legendaris berkaki empat (90x87), menghadap kanan. Leher melengkung S, moncong bersudut penuh taring, tanduk panjang
// menyapu ke belakang, duri tajam dari tengkuk sampai ekor, cakar depan terangkat, ekor melecut ke atas berujung api biru.
// Sisi sihirnya: zirah emas, inti cahaya, dan rasi bintang di selaput sayap. f = 0..15 satu kepakan penuh: turun cepat, naik pelan
// sambil sedikit melipat. Gerak merambat berurutan: lengan sayap → ujung jari → leher → kepala → ekor, jadi terlihat mengalir. roar = meraung
const KALI_PAL = ['#080a18', '#101a42', '#1a2f78', '#2750b8', '#3f7ce6', '#7ab8ff', '#cfe8ff', '#ffffff', '#b8bccb', '#747a94', '#73eff7', '#22a4d0', '#8a1f38', '#fff1b0', '#f0c050', '#a86c1c', '#26155e', '#4a2fa8'];
const KZ = .56, KOX = 21, KOY = 34, KALI_N = 16; // skala & geseran ruang gambar ke pixel sprite
function kaliDragon(f, roar) {
  const u0 = f / KALI_N, w = u0 * Math.PI * 2, wv = Math.sin(w * 3), sn = d => Math.sin(w - d), cs = d => Math.cos(w - d), ss = t => t * t * (3 - 2 * t);
  const frac = u => ((u % 1) + 1) % 1, beat = u => { u = frac(u); return u < .4 ? ss(u / .4) : 1 - ss((u - .4) / .6); }, fold = u => { u = frac(u); return u < .4 ? 0 : Math.sin((u - .4) / .6 * Math.PI); }; // 0 = sayap di atas, 1 = di bawah
  const L = (u, d, lag = 0, fo = 0) => { const k = beat(u0 - lag), E = [56 + (38 - 56) * beat(u0), -4 + (36 + 4) * beat(u0)], q = fo * fold(u0 - lag), x = u[0] + (d[0] - u[0]) * k, y = u[1] + (d[1] - u[1]) * k; return [x + (E[0] - x) * q, y + (E[1] - y) * q]; };
  const WG = { S: [62, 54], E: L([56, -4], [38, 36]), T: L([17, -30], [-13, 66], .06, .22), F: [L([1, -8], [-8, 92], .1, .24), L([6, 18], [10, 104], .13, .2), L([25, 37], [31, 97], .15, .12)], B: [50, 60] };
  const ro = roar ? 1 : 0, hr = sn(2.4) * .07 + ro * .1, jaw = roar ? .13 : -.19 + sn(2) * .06; // miring kepala & bukaan rahang
  const N = [[78, 61], [107 + sn(.8) * 2.5 + ro * 3, 51 + cs(.8) * 1.5], [61 + sn(1.5) * 4 - ro * 2, 31 + sn(1.2) * 2.5 + ro * 3], [93 + sn(2.1) * 3 + ro * 9, 9 + cs(2.1) * 3.4 + ro * 5]]; // sumbu leher: huruf S yang ikut berayun
  const TB = [[42, 67], [22 + cs(1) * 2, 87 + sn(1) * 3], [-7 + sn(1.8) * 4, 80 + sn(2) * 5], [13 + sn(2.7) * 7, 46 + cs(2.7) * 4]]; // sumbu ekor + gelombang yang merambat ke ujung
  const TL = k => { const [x, y] = bez(...TB, k), [a, b] = bez(...TB, Math.min(1, k + .03)), [c, d] = bez(...TB, Math.max(0, k - .03)), l = Math.hypot(a - c, b - d) || 1, q = Math.sin(k * 6.5 - w) * 3.4 * k; return [x - (b - d) / l * q, y + (a - c) / l * q]; };
  const at = (P, k) => typeof P === 'function' ? P(k) : bez(...P, k), hx = (x, y) => { const a = (x - 89) * .9, b = (y - 23) * .9; return [N[3][0] + a * Math.cos(hr) - b * Math.sin(hr), N[3][1] + a * Math.sin(hr) + b * Math.cos(hr)]; };
  const lg = d => [sn(d) * 2.8, cs(d) * 2], [f1, f2, f3, f4] = [lg(1.7), lg(1.2), lg(2.1), [sn(.9) * 3.4, sn(1.4) * 4.5 - ro * 5]]; // ayunan kaki
  const GOLD5 = [[0, '#fff1b0'], [.45, '#f0c050'], [1, '#a86c1c']];
  // titik & arah normal di kurva
  const nrm = (P, k) => { const [x, y] = at(P, k), [u, v] = at(P, Math.min(1, k + .02)), [s, t] = at(P, Math.max(0, k - .02)), l = Math.hypot(u - s, v - t) || 1; return [x, y, (u - s) / l, (v - t) / l]; };
  const spike = (g, P, k, r, side, len, wd, back) => { // duri runcing condong ke belakang
    const [x, y, tx, ty] = nrm(P, k), nx = -ty * side, ny = tx * side, bx = x + nx * r, by = y + ny * r;
    poly(g, [[bx - tx * wd, by - ty * wd], [bx + nx * len + tx * back, by + ny * len + ty * back], [bx + tx * wd, by + ty * wd]], '#22a4d0');
    poly(g, [[bx - tx * wd * .1, by - ty * wd * .1], [bx + nx * len + tx * back, by + ny * len + ty * back], [bx + tx * wd * .8, by + ty * wd * .8]], '#cfe8ff');
  };
  const out = pxSpr(90, 87, lay => {
    const layer = d => lay(g => { g.scale(KZ, KZ); g.translate(KOX, KOY); d(g); }), head = d => layer(g => { g.translate(...N[3]); g.rotate(hr); g.scale(.9, .9); g.translate(-89, -23); d(g); }); // kepala diletakkan di ujung leher
    const bodyG = g => lgrad(g, 66, 40, 58, 82, [[0, '#7ab8ff'], [.22, '#3f7ce6'], [.6, '#2750b8'], [1, '#1a2f78']]);
    const wing = (g, dx, dy, far) => {
      const t = ([x, y]) => [x + dx, y + dy], S = t(WG.S), E = t(WG.E), T0 = t(WG.T), F = WG.F.map(t), B = t(WG.B);
      g.beginPath(); g.moveTo(...S); g.lineTo(E[0] + 5, E[1] + 7); g.lineTo(...E); g.lineTo(...T0);
      let pv = T0; for (const q of [...F, B]) { const mx = (pv[0] + q[0]) / 2, my = (pv[1] + q[1]) / 2; g.quadraticCurveTo(mx + (E[0] - mx) * .42, my + (E[1] - my) * .42, ...q); pv = q; } // lekuk selaput dalam, ujung jari runcing
      g.closePath(); g.fillStyle = lgrad(g, E[0], E[1], F[1][0], F[1][1], far ? [[0, '#1a2f78'], [1, '#101a42']] : [[0, '#101a42'], [.35, '#26155e'], [.68, '#4a2fa8'], [.88, '#3f7ce6'], [1, '#73eff7']]); g.fill();
      if (!far) { g.save(); g.clip(); g.fillStyle = '#1a2f78'; for (let i = 0; i < F.length; i++) { const a = i ? F[i - 1] : T0, b = F[i]; g.beginPath(); g.moveTo(...E); g.lineTo(a[0] * .55 + b[0] * .45, a[1] * .55 + b[1] * .45); g.lineTo(...b); g.fill(); } g.globalAlpha = .55; g.fillStyle = lgrad(g, E[0], E[1], F[1][0], F[1][1], [[.4, '#26155e'], [.8, '#4a2fa8'], [1, '#22a4d0']]); g.fillRect(-20, -40, 180, 180); g.restore(); }
      const bone = (a, b, r, c) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * r, ny = (b[0] - a[0]) / l * r; poly(g, [[a[0] - nx, a[1] - ny], b, [a[0] + nx, a[1] + ny]], c); };
      for (const q of F) bone(E, q, 1.5, far ? '#101a42' : '#3f7ce6');
      poly(g, [[S[0] - 4, S[1] + 4], [E[0] + 1.5, E[1] + 5], [E[0] - 1, E[1] - 1], [E[0] + 4.5, E[1] + 2], [S[0] + 5, S[1] - 3]], far ? '#1a2f78' : '#2750b8'); if (!far) poly(g, [[S[0] + 1, S[1] - 2], [E[0] + 3, E[1] + 5], [E[0] + 1, E[1]], [E[0] + 4.5, E[1] + 2], [S[0] + 5, S[1] - 3]], '#7ab8ff'); // lengan sayap
      bone([E[0], E[1] + .5], T0, 2.4, far ? '#1a2f78' : '#3f7ce6'); if (!far) bone([E[0], E[1] - .8], T0, 1, '#cfe8ff');
      poly(g, [[E[0] - 2.5, E[1] + 2], [E[0] + 4, E[1] - 9], [E[0] + 4.5, E[1] + 3]], far ? '#a86c1c' : '#f0c050'); if (!far) poly(g, [[E[0] + 1, E[1] + 1], [E[0] + 4, E[1] - 9], [E[0] + 2.5, E[1] + 1]], '#fff1b0'); // cakar emas di siku sayap
    };
    const seg = (g, pts, col) => { g.fillStyle = col; g.beginPath(); const Lf = [], R = []; pts.forEach(([x, y, r], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * r, ny = (b[0] - a[0]) / l * r; Lf.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }); [...Lf, ...R].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); };
    const claws = (g, x, y, a, c, n = 3, len = 7) => { for (let i = 0; i < n; i++) { const o = i - (n - 1) / 2, b = a + o * .5, px = x + Math.cos(a + 1.57) * o * 3.6, py = y + Math.sin(a + 1.57) * o * 3.6, k = b + .55, mx = px + Math.cos(b) * len * .55, my = py + Math.sin(b) * len * .55, tx = mx + Math.cos(k) * len * .6, ty = my + Math.sin(k) * len * .6, sx = -Math.sin(b) * 1.5, sy = Math.cos(b) * 1.5; poly(g, [[px - sx, py - sy], [mx - sx * .8, my - sy * .8], [tx, ty], [mx + sx * .7, my + sy * .7], [px + sx, py + sy]], c); } };
    layer(g => wing(g, 13, -5, true));
    // kaki jauh
    layer(g => claws(g, 58 + f1[0], 97 + f1[1], .2, '#b8bccb', 3, 10)); layer(g => seg(g, [[46, 72, 6], [58, 82, 4.5], [50 + f1[0] * .6, 91 + f1[1] * .6, 3], [58 + f1[0], 99 + f1[1], 3.4]], '#1a2f78'));
    layer(g => claws(g, 92 + f2[0], 97 + f2[1], .3, '#b8bccb', 3, 10)); layer(g => seg(g, [[78, 72, 5.5], [90, 81, 4], [85 + f2[0] * .6, 91 + f2[1] * .6, 2.8], [92 + f2[0], 99 + f2[1], 3.2]], '#1a2f78'));
    // api ekor: tiga lidah api tajam
    layer(g => { const [x, y] = TL(1), fl = (sc, c, k) => poly(g, [[x + 1, y + 4], [x - 9 * sc, y - 3 * sc], [x - 5 * sc, y - 6 * sc], [x - 10 * sc + wv * k, y - 17 * sc], [x - 1 * sc, y - 11 * sc], [x + 3 * sc - wv * k, y - 25 * sc], [x + 5 * sc, y - 10 * sc], [x + 11 * sc, y - 15 * sc + wv], [x + 9 * sc, y - 3 * sc]], c); fl(1, '#2750b8', 2.5); fl(.78, '#22a4d0', 2); fl(.55, '#73eff7', 1.4); fl(.3, '#ffffff', .6); });
    layer(g => { for (let i = 1; i < 10; i++) { const k = .06 + i * .092; spike(g, TL, k, 6.6 * (1 - k) + 1.2, 1, (i % 2 ? 7.5 : 5) * (1 - k * .35), 2.4, 3.5); } });
    layer(g => { // ekor
      for (let i = 0; i <= 90; i++) { const k = i / 90, [x, y] = TL(k); dot(g, x, y, 8.4 * (1 - k) + 1.7, lgrad(g, 0, 52, 0, 90, [[0, '#3f7ce6'], [.55, '#2750b8'], [1, '#1a2f78']])); }
      for (let i = 0; i < 13; i++) { const k = .05 + i * .068, [x, y, tx, ty] = nrm(TL, k), r = 8.4 * (1 - k) + 1.7; g.strokeStyle = '#7ab8ff'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + ty * r * .45, y - tx * r * .45); g.lineTo(x + ty * r * .95 - tx, y - tx * r * .95 - ty); g.stroke(); }
      const [x, y, tx, ty] = nrm(TL, .9); g.strokeStyle = '#f0c050'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - ty * 3.4, y + tx * 3.4); g.lineTo(x + ty * 3.4, y - tx * 3.4); g.stroke();
    });
    // punggung berduri & badan bersudut
    layer(g => { for (const [x, y, l] of [[44, 58, 8], [51, 55, 10], [58, 53, 9], [65, 52, 11]]) { poly(g, [[x - 3.4, y + 3], [x - 7, y - l], [x + 3.6, y + 2]], '#22a4d0'); poly(g, [[x, y + 2], [x - 7, y - l], [x + 3.6, y + 2]], '#cfe8ff'); } });
    layer(g => {
      const B = () => { g.beginPath(); [[34, 62], [44, 57], [58, 54], [70, 50], [82, 48], [93, 58], [94, 67], [86, 78], [74, 80], [62, 74], [52, 73], [42, 79], [33, 74]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
      g.fillStyle = bodyG(g); B(); g.fill(); g.save(); B(); g.clip();
      const r = rng(9); for (let i = 0; i < 34; i++) { g.fillStyle = i % 3 ? '#1a2f78' : '#3f7ce6'; g.fillRect(34 + (r() * 27 | 0) * 2, 57 + (r() * 8 | 0) * 2, 3, 2); } // sisik
      poly(g, [[97, 56], [90, 64], [84, 72], [74, 74], [60, 69], [50, 70], [56, 84], [90, 86], [100, 70]], '#7ab8ff'); poly(g, [[97, 60], [91, 68], [84, 75], [74, 77], [60, 72], [58, 84], [92, 86], [100, 70]], '#cfe8ff');
      g.strokeStyle = '#3f7ce6'; g.lineWidth = 1.2; for (const [a, b, c, d] of [[88, 63, 97, 66], [85, 69, 94, 74], [79, 72, 84, 82], [72, 72, 74, 82], [65, 70, 65, 80], [58, 69, 56, 80]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.restore();
    });
    // paha & kaki belakang dekat
    layer(g => claws(g, 47 + f3[0], 102 + f3[1], .1, '#ffffff', 3, 11));
    layer(g => { seg(g, [[40, 66, 8.5], [50, 81, 6], [38 + f3[0] * .6, 91 + f3[1] * .6, 3.4], [46 + f3[0], 102 + f3[1], 4]], lgrad(g, 34, 58, 50, 104, [[0, '#3f7ce6'], [.5, '#2750b8'], [1, '#1a2f78']])); poly(g, [[37, 89], [29, 87], [38, 95]], '#cfe8ff'); poly(g, [[34, 62], [42, 59], [49, 70], [44, 68]], '#7ab8ff'); g.fillStyle = '#1a2f78'; for (const [x, y] of [[42, 72], [46, 76], [38, 70], [44, 82]]) g.fillRect(x, y, 3, 2); });
    // tanduk & pipi jauh
    const hornG = (g, x0, x1) => lgrad(g, x0, 0, x1, 0, [[0, '#ffffff'], [.45, '#b8bccb'], [1, '#747a94']]);
    head(g => { g.fillStyle = hornG(g, 78, 98); g.beginPath(); g.moveTo(94, 16); g.bezierCurveTo(88, 6, 80, 2, 72, -13); g.bezierCurveTo(82, -3, 95, 1, 101, 14); g.fill(); });
    // duri tengkuk
    layer(g => { for (let i = 0; i < 7; i++) { const k = .2 + i * .115; spike(g, N, k, 6.2 - k * 1.6, -1, i % 2 ? 15 : 10, 3.2, -6); } });
    layer(g => { // leher kekar
      for (let i = 0; i <= 70; i++) { const k = i / 70, [x, y] = bez(...N, k); dot(g, x, y, 7.4 - k * 2.2, lgrad(g, 68, 0, 96, 0, [[0, '#1a2f78'], [.35, '#2750b8'], [.75, '#3f7ce6'], [1, '#7ab8ff']])); }
      for (let i = 0; i <= 9; i++) { const k = .06 + i * .088, [x, y, tx, ty] = nrm(N, k), r = 7.4 - k * 2.2, nx = -ty, ny = tx; poly(g, [[x + nx * r * .3, y + ny * r * .3], [x + nx * r, y + ny * r], [x + nx * r * .98 + tx * 4, y + ny * r * .98 + ty * 4], [x + nx * r * .34 + tx * 3, y + ny * r * .34 + ty * 3]], i % 2 ? '#cfe8ff' : '#7ab8ff'); } // pelat leher depan
      const r = rng(4); g.fillStyle = '#1a2f78'; for (let i = 0; i < 9; i++) { const [x, y] = bez(...N, .15 + i * .085); g.fillRect(x - 4 + r() * 4, y - 2 + r() * 3, 3, 2); }
    });
    head(g => { for (const [a, b, c] of [[[86, 26], [71, 22], [86, 20]], [[88, 31], [73, 31], [87, 26]], [[92, 35], [79, 40], [89, 30]]]) { poly(g, [a, b, c], '#22a4d0'); poly(g, [[(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], b, c], '#73eff7'); } }); // sirip pipi runcing
    head(g => { // rahang bawah, berengsel di pipi
      g.translate(89, 29); g.rotate(jaw); g.translate(-89, -29);
      poly(g, [[90, 28], [118, 27], [111, 40], [92, 37]], '#8a1f38'); poly(g, [[95, 32], [112, 30], [107, 37], [96, 36]], '#73eff7'); poly(g, [[97, 32.5], [106, 32], [103, 35], [98, 35]], '#ffffff'); // bara sihir di kerongkongan
      poly(g, [[86, 27], [94, 36], [108, 41], [119, 41.5], [112, 46], [105, 46], [104, 54], [98, 45], [94, 48], [90, 40]], '#2750b8'); poly(g, [[94, 38.4], [108, 43], [114, 43.4], [105, 45], [95, 42]], '#1a2f78');
      for (const [x, y, l] of [[97, 37.6, 4], [102, 39.6, 4.5], [107, 41, 4.5], [114, 41.6, 8]]) poly(g, [[x - 1.6, y], [x + 1, y - l], [x + 1.6, y + .4]], '#ffffff');
    });
    head(g => { // tengkorak & moncong bersudut
      g.fillStyle = lgrad(g, 0, 11, 0, 32, [[0, '#7ab8ff'], [.3, '#3f7ce6'], [.75, '#2750b8'], [1, '#1a2f78']]);
      poly(g, [[81, 22], [88, 14], [97, 11], [105, 16.5], [114, 19.4], [118, 16], [121, 21], [127, 25], [128, 31], [123, 29], [116, 28.4], [110, 27], [104, 29.6], [96, 29.6], [91, 36], [84, 32]], g.fillStyle);
      poly(g, [[91, 17], [98, 13.5], [107, 20], [103, 21]], '#101a42'); poly(g, [[91, 16], [98, 12], [109, 19], [98, 15.5]], '#7ab8ff'); // alis menukik
      poly(g, [[106, 24], [124, 26], [118, 27], [106, 27]], '#1a2f78'); poly(g, [[86, 24], [95, 27], [90, 32]], '#1a2f78');
      poly(g, [[94, 17.4], [107, 21.6], [103, 25], [96, 23.6]], '#080a18'); poly(g, [[95.4, 18.8], [105.6, 22], [102, 24], [97, 22.8]], '#73eff7');
      for (const [x, y, l] of [[100, 29.6, 4], [105, 29, 4.5], [110, 27.6, 4], [115, 28, 5], [121, 28.6, 9]]) poly(g, [[x - 1.7, y - .6], [x - .4, y + l], [x + 1.7, y - .6]], '#ffffff'); // taring
    });
    head(g => { // tanduk dekat, panjang menyapu ke belakang
      g.fillStyle = hornG(g, 56, 94); g.beginPath(); g.moveTo(86, 20); g.bezierCurveTo(78, 13, 66, 10, 53, -7); g.bezierCurveTo(68, 4, 84, 4, 95, 14); g.fill();
      g.beginPath(); g.moveTo(85, 25); g.quadraticCurveTo(74, 21, 62, 13); g.quadraticCurveTo(76, 15, 89, 19); g.fill();
    });
    head(g => { poly(g, [[88, 18], [94, 9], [99, 3], [100, 10], [106, 15], [98, 14]], lgrad(g, 0, 3, 0, 18, GOLD5)); poly(g, [[95, 12], [98, 8.5], [100, 12], [97.4, 14]], '#22a4d0'); }); // zirah dahi emas berpermata
    // kaki depan dekat: terangkat, siap mencakar
    layer(g => claws(g, 111 + f4[0], 72 + f4[1], .1 + sn(1.8) * .12, '#ffffff', 3, 13));
    layer(g => { seg(g, [[84, 65, 8], [95, 79, 5.2], [104 + f4[0] * .7, 73 + f4[1] * .7, 3.8], [110 + f4[0], 73 + f4[1], 4.6]], lgrad(g, 80, 58, 108, 82, [[0, '#3f7ce6'], [.5, '#2750b8'], [1, '#1a2f78']])); poly(g, [[93, 82], [88, 91], [99, 82]], '#cfe8ff'); poly(g, [[99, 74], [105, 68.6], [107, 77], [102, 79]].map(([x, y]) => [x + f4[0] * .6, y + f4[1] * .6]), lgrad(g, 0, 68, 0, 80, GOLD5)); });
    layer(g => { // zirah dada: perisai runcing mengikuti dada membusung, berpermata inti cahaya
      poly(g, [[70, 49], [84, 55], [98, 47], [102, 56], [97, 66], [90, 82], [81, 68], [73, 61]], lgrad(g, 72, 46, 98, 80, GOLD5)); poly(g, [[76, 56], [86, 60], [97, 54], [95, 64], [90, 75], [83, 65]], '#101a42');
      poly(g, [[98, 47], [102, 56], [97, 66], [90, 82], [95, 64], [98, 55]], '#a86c1c'); poly(g, [[70, 49], [84, 55], [98, 47], [97, 51], [85, 58.5], [73, 53]], '#fff1b0');
      poly(g, [[88, 57], [93, 63], [89, 72], [84, 63]], '#22a4d0'); poly(g, [[88, 58.6], [91, 63], [88.6, 69], [85.6, 63]], '#73eff7'); poly(g, [[87.6, 60], [89.4, 62.6], [87.6, 64.6], [86, 62.6]], '#ffffff');
    });
    for (const [P, k] of [[[[72, 60], [84, 66], [82, 77], [72, 72], [57, 78], [64, 68]], 1], [[[68, 56], [81, 60], [80, 69], [70, 65], [52, 67], [61, 60]], 0]]) layer(g => { poly(g, P, lgrad(g, 0, 56 + k * 5, 0, 70 + k * 7, GOLD5)); poly(g, [P[0], P[1], [P[1][0] - 1, P[1][1] + 2.4], [P[0][0], P[0][1] + 2.4], P[4]], '#fff1b0'); }); // pelindung bahu: dua bilah emas bertumpuk
    layer(g => wing(g, 0, 0, false));
    layer(g => { for (const q of [WG.T, ...WG.F]) { const E = WG.E, l = Math.hypot(q[0] - E[0], q[1] - E[1]) || 1, u = (q[0] - E[0]) / l, v = (q[1] - E[1]) / l; poly(g, [[q[0] - u * 4 - v * 1.7, q[1] - v * 4 + u * 1.7], [q[0] + u * 3.5, q[1] + v * 3.5], [q[0] - u * 4 + v * 1.7, q[1] - v * 4 - u * 1.7]], '#f0c050'); } }); // ujung jari sayap: cakar emas
  }, KALI_PAL, R0 => {
    const R = (x, y, ww, hh, c) => R0((x + KOX) * KZ, (y + KOY) * KZ, ww, hh, c), H = (x, y, ww, hh, c) => R(...hx(x, y), ww, hh, c), P1 = (x, y) => [Math.round((x + KOX) * KZ), Math.round((y + KOY) * KZ)];
    const E = WG.E; WG.F.forEach((q, i) => [.38, .58, .78].forEach((k, j) => { const a = i ? WG.F[i - 1] : WG.T, m = [q[0] * .6 + a[0] * .4, q[1] * .6 + a[1] * .4], x = E[0] + (m[0] - E[0]) * k * .9, y = E[1] + (m[1] - E[1]) * k * .9; const [u, v] = P1(x, y); if ((i + j) % 2) { R0(u - 1, v, 3, 1, '#7ab8ff'); R0(u, v - 1, 1, 3, '#7ab8ff'); } R0(u, v, 1, 1, '#ffffff'); })); // rasi bintang
    H(98.4, 21.4, 5, 1, '#ffffff'); H(101, 20.6, 1, 3, '#080a18'); H(122, 22.6, 2, 1, '#080a18'); // mata celah & lubang hidung
    for (const [x, y] of [[79, 8], [72, 4]]) { H(x, y, 1, 4, '#fff1b0'); H(x + 1.3, y, 1, 4, '#a86c1c'); } // cincin tanduk
    H(98, 6, 1, 2, '#ffffff');
  }, '#080a18');
  const px = ([x, y]) => [Math.round((x + KOX) * KZ - 45), Math.round((y + KOY) * KZ - 43.5)]; // titik penting relatif ke tengah sprite
  out.mouth = px(hx(122, 34)); out.tip = px([TL(1)[0], TL(1)[1] - 12]); out.gem = px([88, 63]);
  return out;
}
// frame naga, dibuat saat pertama dibutuhkan. set: r / l = terbang (kanan / kiri), R / L = meraung. ghost = siluet biru untuk aura & jejak
const KALI_FR = {};
function kaliSpr(set, f, ghost) {
  const k = set + f + (ghost ? 'g' : ''); if (KALI_FR[k]) return KALI_FR[k];
  const right = set === 'r' || set === 'R';
  return (KALI_FR[k] = ghost ? ghostOf(kaliSpr(set, f), C.lb) : right ? kaliDragon(f, set === 'R') : flipH(kaliSpr(set === 'l' ? 'r' : 'R', f)));
}
const ghostOf = (c, col) => { const o = mkCanvas(c.width, c.height), g = o.getContext('2d'); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return o; };
// "Author?": raja penyihir raksasa berjubah ungu (mahkota emas, wajah gelap bermata ungu, tongkat orb). Seukuran naga Kali.
const AUTHOR_PAL = ['#101018', '#0a0410', '#2a0d40', '#3a1466', '#5d2a9a', '#8a4fd0', '#b88cf0', '#e6d4ff', '#ffffff', '#fff1b0', '#f0c050', '#b07820', '#6b4410', '#e0405a', '#7a1f4f', '#c0b0e0'];
function authorBoss(f) {
  return pxSpr(56, 63, layer0 => {
    const layer = d => layer0(g => { g.translate(0, 1.2); d(g); });
    const sw = f ? 1 : -1;
    layer(g => { // jubah luar (cape) dengan lapisan merah tua di tepinya
    g.fillStyle = lgrad(g, 3, 0, 53, 0, [[0, '#2a0d40'], [.5, '#5d2a9a'], [1, '#2a0d40']]);
    g.beginPath(); g.moveTo(15, 19); g.bezierCurveTo(8, 30, 4, 45, 3 + sw * .6, 59);
    for (let i = 0; i < 6; i++) { const x0 = 3 + i * 8.33; g.quadraticCurveTo(x0 + 4.2, 60.5 + ((i + f) % 2 ? 1.4 : -.6), x0 + 8.33, 59); }
    g.bezierCurveTo(52, 45, 48, 30, 41, 19); g.closePath(); g.fill();
    g.strokeStyle = '#7a1f4f'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(15, 19.5); g.bezierCurveTo(8.5, 30, 4.5, 45, 3.8 + sw * .6, 58.5); g.moveTo(41, 19.5); g.bezierCurveTo(47.5, 30, 51.5, 45, 52.2, 58.5); g.stroke();
    });
    layer(g => { // jubah dalam dengan lipatan, pita emas, lambang </>, sabuk
    g.fillStyle = lgrad(g, 10, 0, 46, 0, [[0, '#3a1466'], [.3, '#5d2a9a'], [.45, '#8a4fd0'], [.55, '#8a4fd0'], [.7, '#5d2a9a'], [1, '#3a1466']]);
    g.beginPath(); g.moveTo(19, 21); g.bezierCurveTo(16, 34, 12, 48, 10, 58); g.quadraticCurveTo(28, 61.5, 46, 58); g.bezierCurveTo(44, 48, 40, 34, 37, 21); g.closePath(); g.fill();
    g.lineWidth = 1.1; g.strokeStyle = '#2a0d40';
    for (const [a, b, c] of [[[22, 30], [19, 44], [16.5, 58]], [[34, 30], [37, 44], [39.5, 58]]]) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); }
    g.strokeStyle = '#b88cf0'; g.lineWidth = 1;
    for (const [a, b, c] of [[[23.5, 31], [20.8, 44], [18.6, 57]], [[32.5, 31], [35.2, 44], [37.4, 57]]]) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); }
    // pita emas bermotif kode di tengah jubah
    g.fillStyle = lgrad(g, 0, 36, 0, 60, [[0, '#fff1b0'], [.45, '#f0c050'], [1, '#b07820']]);
    g.beginPath(); g.moveTo(25.8, 37); g.lineTo(24.4, 60); g.lineTo(31.6, 60); g.lineTo(30.2, 37); g.closePath(); g.fill();
    for (let i = 0; i < 5; i++) { const y = 40 + i * 4; g.fillStyle = i % 2 ? '#7a1f4f' : '#3a1466'; g.fillRect(26.5, y, 1.2, 2); g.fillRect(28.8, y + .5, 1, 1.2); }
    g.strokeStyle = '#f0c050'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 57.6); g.quadraticCurveTo(28, 61, 46, 57.6); g.stroke();
    // lambang </> di dada
    g.strokeStyle = '#e6d4ff'; g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(24.4, 27); g.lineTo(22.4, 29.4); g.lineTo(24.4, 31.8); g.moveTo(31.6, 27); g.lineTo(33.6, 29.4); g.lineTo(31.6, 31.8); g.moveTo(29.2, 26.6); g.lineTo(26.8, 32.2); g.stroke();
    // sabuk & permata
    g.fillStyle = '#2a0d40'; g.beginPath(); g.moveTo(19.6, 34.4); g.quadraticCurveTo(28, 36, 36.4, 34.4); g.lineTo(36.8, 37.6); g.quadraticCurveTo(28, 39.2, 19.2, 37.6); g.closePath(); g.fill();
    poly(g, [[28, 33.8], [30.6, 36.6], [28, 39.4], [25.4, 36.6]], '#f0c050'); poly(g, [[28, 35], [29.3, 36.6], [28, 38.2], [26.7, 36.6]], '#8a4fd0');
    });
    const sleeve = (g, s) => { // lengan lonceng & tangan bercakar
      const X = x => 28 + (x - 28) * s;
      g.fillStyle = lgrad(g, X(22), 22, X(8), 42, [[0, '#8a4fd0'], [.5, '#5d2a9a'], [1, '#3a1466']]);
      g.beginPath(); g.moveTo(X(19.5), 21.5); g.quadraticCurveTo(X(12), 28, X(7.6), 41); g.quadraticCurveTo(X(11.5), 43.6, X(15.6), 42.6); g.quadraticCurveTo(X(17), 32, X(22.5), 27); g.closePath(); g.fill();
      g.strokeStyle = '#f0c050'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(X(7.8), 41.2); g.quadraticCurveTo(X(11.5), 43.4, X(15.4), 42.4); g.stroke();
      g.fillStyle = '#0a0410'; g.beginPath(); g.ellipse(X(11.6), 44.6, 2.4, 2, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#0a0410'; g.lineWidth = 1.1; for (const k of [-1.6, 0, 1.6]) { g.beginPath(); g.moveTo(X(11.6 + k), 45.6); g.lineTo(X(11.6 + k * 1.3), 48.4); g.stroke(); }
    };
    layer(g => sleeve(g, 1)); layer(g => sleeve(g, -1));
    layer(g => { // api sihir ungu di tangan kiri
    g.fillStyle = '#b88cf0'; g.beginPath(); g.moveTo(9.6, 53.4); g.quadraticCurveTo(5.8, 50, 8.8 + (f ? 1 : -.4), 45.4); g.quadraticCurveTo(10.4, 48.4, 11.8, 47.2); g.quadraticCurveTo(13.6, 50.6, 9.6, 53.4); g.fill();
    g.fillStyle = '#e6d4ff'; g.beginPath(); g.ellipse(9.8, 51, 1.3, 1.8, 0, 0, Math.PI * 2); g.fill();
    });
    layer(g => { // tongkat kerajaan di tangan kanan
    g.strokeStyle = lgrad(g, 44, 0, 47.5, 0, [[0, '#fff1b0'], [.5, '#f0c050'], [1, '#b07820']]); g.lineWidth = 2; g.beginPath(); g.moveTo(46.2, 9.8); g.lineTo(44.6, 59); g.stroke();
    g.strokeStyle = '#f0c050'; g.lineWidth = 1.2; g.beginPath(); g.arc(46.3, 6.8, 3.6, .35, Math.PI - .35, true); g.stroke();
    poly(g, [[42.8, 7.8], [42.2, 3.8], [44.2, 6.4]], '#f0c050'); poly(g, [[49.8, 7.8], [50.4, 3.8], [48.4, 6.4]], '#f0c050');
    const orb = g.createRadialGradient(45.4, 5.9, .2, 46.3, 6.8, 2.8); orb.addColorStop(0, '#ffffff'); orb.addColorStop(.4, f ? '#e6d4ff' : '#b88cf0'); orb.addColorStop(1, '#5d2a9a');
    g.fillStyle = orb; g.beginPath(); g.arc(46.3, 6.8, 2.7, 0, Math.PI * 2); g.fill();
    });
    layer(g => { // kerah bulu
    g.fillStyle = lgrad(g, 0, 17, 0, 25, [[0, '#ffffff'], [.5, '#e6d4ff'], [1, '#c0b0e0']]); g.beginPath(); g.ellipse(28, 21, 12, 4.4, 0, 0, Math.PI * 2); g.fill();
    });
    for (const s of [1, -1]) layer(g => { // pelindung bahu berduri
      const X = x => 28 + (x - 28) * s;
      poly(g, [[X(14.2), 19.6], [X(11.8), 12.6], [X(17.6), 18.6]], '#3a1466'); poly(g, [[X(17.4), 18.4], [X(17), 14.2], [X(20), 18.8]], '#3a1466');
      g.fillStyle = lgrad(g, 0, 18, 0, 25, [[0, '#b88cf0'], [.5, '#8a4fd0'], [1, '#5d2a9a']]); g.beginPath(); g.ellipse(X(16.4), 21.4, 4.8, 3.3, -.25 * s, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#f0c050'; g.lineWidth = 1.1; g.beginPath(); g.ellipse(X(16.4), 21.4, 4.8, 3.3, -.25 * s, Math.PI * .95, Math.PI * 2.05); g.stroke();
    });
    layer(g => { // tudung, wajah gelap
    g.fillStyle = lgrad(g, 0, 6, 0, 21, [[0, '#5d2a9a'], [.5, '#3a1466'], [1, '#2a0d40']]);
    g.beginPath(); g.moveTo(20, 21); g.bezierCurveTo(19, 12, 22, 7, 28, 6.6); g.bezierCurveTo(34, 7, 37, 12, 36, 21); g.closePath(); g.fill();
    g.strokeStyle = '#8a4fd0'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(21.8, 19.6); g.bezierCurveTo(21.4, 13, 23.6, 9.6, 28, 9.4); g.bezierCurveTo(32.4, 9.6, 34.6, 13, 34.2, 19.6); g.stroke();
    g.fillStyle = '#0a0410'; g.beginPath(); g.ellipse(28, 15.4, 5, 5.4, 0, 0, Math.PI * 2); g.fill();
    });
    layer(g => { // mahkota emas berpermata
    g.fillStyle = lgrad(g, 0, 0, 0, 10, [[0, '#fff1b0'], [.5, '#f0c050'], [1, '#b07820']]);
    g.beginPath(); g.moveTo(21, 9.6); g.lineTo(20.6, 4.6); g.lineTo(23, 7); g.lineTo(24.5, 2.2); g.lineTo(26.3, 6.2); g.lineTo(28, .4); g.lineTo(29.7, 6.2); g.lineTo(31.5, 2.2); g.lineTo(33, 7); g.lineTo(35.4, 4.6); g.lineTo(35, 9.6); g.quadraticCurveTo(28, 11, 21, 9.6); g.closePath(); g.fill();
    g.strokeStyle = '#6b4410'; g.lineWidth = 1; g.beginPath(); g.moveTo(21.2, 10); g.quadraticCurveTo(28, 11.4, 34.8, 10); g.stroke();
    });
    layer(g => { // kode yang melayang di sekitar raja
    g.font = 'bold 6px monospace'; g.textAlign = 'center'; g.fillStyle = '#b88cf0';
    for (const [c, x, y] of f ? [['1', 3.5, 17], ['0', 52.5, 22], ['{', 3, 33]] : [['0', 3.5, 15], ['1', 52.5, 24], ['}', 53, 35]]) g.fillText(c, x, y);
    });
  }, AUTHOR_PAL, R => {
    const y = 1;
    R(25, 14 + y, 2, 1, '#ffffff'); R(30, 14 + y, 2, 1, '#ffffff'); R(24, 13 + y, 1, 1, '#b88cf0'); R(32, 13 + y, 1, 1, '#b88cf0'); // mata menyala
    R(27, 7 + y, 2, 2, '#8a4fd0'); R(27, 7 + y, 1, 1, '#e6d4ff'); R(24, 8 + y, 1, 1, '#e0405a'); R(31, 8 + y, 1, 1, '#e0405a'); // permata mahkota
    for (const x of [21, 25, 28, 31, 35]) R(x, x === 28 ? 1 : x === 21 || x === 35 ? 5 : 3, 1, 1, '#ffffff');
    for (const [x, yy] of [[19, 22], [23, 24], [28, 25], [33, 24], [37, 22], [25, 20], [31, 20]]) R(x, yy + y, 1, 1, '#101018'); // bintik bulu
    R(45, 5 + y, 1, 1, '#ffffff'); R(27, 36 + y, 1, 1, '#e6d4ff'); // kilau orb & sabuk
    for (const s of [1, -1]) { const X = x => Math.round(28 + (x - 28) * s); for (const k of [-2, 0, 2]) R(X(11.6 + k * 1.3) - (s < 0 ? 1 : 0), 49 + y, 1, 1, '#b88cf0'); } // kuku bercahaya
  });
}
// kepala naga hydra (skill): kepala naga hijau menghadap kanan, leher menempel di titik (2.5, 8.5). open = rahang terbuka
const HYDRA_PAL = ['#101018', '#0f3d2a', '#1d6b3a', '#38b764', '#a7f070', '#e8ffd0', '#ffffff', '#c8ccd8', '#8a8fa8', '#b13e53', '#ffcd75'];
function hydraHead(open) {
  return pxSpr(18, 15, layer => {
    const L = d => layer(g => { g.translate(0, 1); d(g); });
    const horn = g => lgrad(g, 0, 0, 8, 5, [[0, '#ffffff'], [1, '#8a8fa8']]);
    L(g => { g.fillStyle = horn(g); g.beginPath(); g.moveTo(7.6, 3.6); g.quadraticCurveTo(6, 1.2, 4, .2); g.quadraticCurveTo(7.2, .8, 9.2, 3.4); g.fill(); }); // tanduk jauh
    L(g => {
      if (open) poly(g, [[6, 7.4], [16, 6.8], [14.6, 11], [5, 9.2]], '#b13e53'); // isi mulut
      g.fillStyle = lgrad(g, 0, 7.5, 0, 12, [[0, '#38b764'], [1, '#1d6b3a']]); g.beginPath(); // rahang bawah
      if (open) { g.moveTo(4, 8.2); g.lineTo(15, 10.8); g.quadraticCurveTo(15.6, 11.7, 14.6, 12); g.lineTo(6, 11); g.quadraticCurveTo(3.6, 10.4, 4, 8.2); }
      else { g.moveTo(4, 8); g.lineTo(15.8, 7.4); g.quadraticCurveTo(16.4, 8.2, 15.4, 8.8); g.lineTo(6, 9.6); g.quadraticCurveTo(3.6, 9.6, 4, 8); }
      g.fill();
      g.fillStyle = lgrad(g, 0, 2.4, 0, 9, [[0, '#a7f070'], [.4, '#38b764'], [1, '#1d6b3a']]); g.beginPath(); // tengkorak & moncong
      g.moveTo(2, 4.8); g.bezierCurveTo(3, 2.6, 6, 2.2, 9, 3); g.quadraticCurveTo(13, 4, 16.6, 5.8); g.quadraticCurveTo(17.2, 6.8, 16.4, 7.2);
      g.lineTo(10, 7.6); g.quadraticCurveTo(6, 8.4, 3.5, 8.8); g.quadraticCurveTo(1.5, 7.8, 2, 4.8); g.fill();
      g.strokeStyle = '#0f3d2a'; g.lineWidth = 1; g.beginPath(); g.moveTo(6.6, 3.6); g.quadraticCurveTo(8.4, 3, 10.4, 4.2); g.stroke(); // alis
      poly(g, [[3, 8], [.4, 10.4], [3.8, 9.6]], '#1d6b3a'); // sirip pipi
    });
    L(g => { g.fillStyle = horn(g); g.beginPath(); g.moveTo(5.6, 4.2); g.quadraticCurveTo(3.4, 1.8, .6, .6); g.quadraticCurveTo(4.4, 1, 7.4, 3.8); g.fill(); }); // tanduk dekat
  }, HYDRA_PAL, R => {
    R(8, 5, 2, 1, '#ffcd75'); R(9, 5, 1, 1, '#101018'); // mata kuning
    R(15, 6, 1, 1, '#101018'); // lubang hidung
    if (open) { R(11, 8, 1, 1, '#ffffff'); R(13, 8, 1, 1, '#ffffff'); R(12, 10, 1, 1, '#ffffff'); R(14, 11, 1, 1, '#ffffff'); }
    else { R(10, 9, 1, 1, '#ffffff'); R(13, 8, 1, 1, '#ffffff'); }
  });
}
// ikon Lencana Kali (16x16): lencana bundar biru dengan siluet naga
function kaliBadge() {
  return spr(16, 16, R => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const r = Math.hypot(x - 7.5, y - 7.5);
      if (r < 7.4) R(x, y, 1, 1, r > 6 ? C.b : r > 5.3 ? C.lb : C.db);
    }
    const c = C.c;
    R(4, 8, 5, 2, c); R(3, 10, 2, 1, c); R(2, 9, 1, 1, c); R(5, 10, 1, 2, c); R(8, 10, 1, 2, c);
    R(8, 6, 2, 3, c); R(9, 5, 3, 2, c); R(12, 6, 1, 1, c); R(9, 4, 1, 1, C.w); R(11, 5, 1, 1, C.k);
    R(5, 5, 1, 3, c); R(6, 4, 1, 4, c); R(7, 6, 1, 2, c); R(4, 4, 1, 1, C.w);
  }, '#0d1a3a');
}

// ---------------- OBJEK DUNGEON ----------------
const DCOL = [C.c, C.vio, C.lg, C.r]; // warna aksen per tema dungeon
const DRAMP = [['#06222e', '#0e4a66', '#1f8fb8', C.c, '#eaffff'], ['#1c0a38', '#43207a', C.vio, C.lvio, '#fbf0ff'], ['#0a2a1c', '#1a5a34', C.g, C.lg, '#f4ffe0'], ['#3a0a10', '#8a1f24', C.o, C.y, '#fff8dc']];
const DSTONE = [['#1f1a1c', '#43352e', '#6b5442', '#94785c', '#c0a27e'], ['#130d20', '#2c2142', '#4a3868', '#6e5892', '#9c86c0'], ['#101c18', '#263c32', '#43604e', '#668a6c', '#96b88e'], ['#0d0e18', '#23263a', '#3e4258', '#666c86', '#9aa2b8']];
// Gerbang dungeon 60x66: lengkungan batu bertema dengan portal berputar (6 frame). Hanya petak tengah + pilarnya yang padat.
function dgate(v) {
  const S = DSTONE[v], G5 = DRAMP[v];
  const base = art(60, 66, A => {
    A.ell(30, 61, 27, 4.6, S); A.box(9, 57, 42, 5, S); A.box(14, 54, 32, 4, S); // undakan
    for (const x of [9, 42]) { A.box(x, 33, 9, 23, S); for (const y of [39, 45, 51]) A.on(x, y, 9, 1, S[1]); A.box(x - 2, 53, 13, 6, S); A.box(x - 1, 31, 11, 4, S); }
    for (let i = 0; i < 7; i++) { const a0 = Math.PI + i * Math.PI / 7, a1 = a0 + Math.PI / 7, P = (r, a) => [30 + Math.cos(a) * r, 32 + Math.sin(a) * r]; A.poly([P(11.5, a0), P(21, a0), P(21, a1), P(11.5, a1)], S); }
    if (v === 0) { // kabel jaringan melilit, lampu LED, papan router
      const K = ['#0e1a30', '#1c3a6a', C.b, C.lb, C.c]; A.limb([[10, 58], [7, 44], [13, 36], [8, 26], [17, 14], [30, 9]], 1.7, 1.7, K); A.limb([[50, 58], [53, 47], [46, 40], [52, 28], [44, 15]], 1.7, 1.7, ['#30200a', '#7a4a18', C.o, C.y, '#fff0b0']);
      A.box(22, 3, 16, 10, IRON); for (let i = 0; i < 4; i++) A.p(24 + i * 3, 9, 2, 1, i % 2 ? C.lg : C.c); A.p(24, 5, 12, 2, '#0c1a24'); A.p(25, 5, 5, 1, C.c); A.ln(25, 2, 23, 0, IRON[3]); A.ln(35, 2, 37, 0, IRON[3]);
    } else if (v === 1) { // geode: kristal menembus batu
      const gem = (x, y, dx, dy, w, c) => { const r = c ? ['#16265e', '#2a55b0', C.lb, C.c, '#e6fdff'] : ['#36185a', '#6a3aa8', C.vio, C.lvio, '#f8ecff'], n = Math.hypot(dx, dy), px = -dy / n * w, py = dx / n * w; A.poly([[x - px, y - py], [x + dx * .7 - px, y + dy * .7 - py], [x + dx, y + dy], [x, y]], r); A.poly([[x, y], [x + dx, y + dy], [x + dx * .7 + px, y + dy * .7 + py], [x + px, y + py]], [r[0], r[0], r[1], r[2], r[3]], { sep: false }); };
      gem(14, 20, -9, -10, 3, 1); gem(46, 20, 9, -10, 3, 0); gem(20, 14, -5, -11, 3, 0); gem(40, 14, 5, -11, 3, 1); gem(30, 12, 0, -12, 4, 0); gem(9, 50, -6, -9, 2.4, 0); gem(51, 50, 6, -9, 2.4, 1); gem(12, 58, -6, -7, 2.4, 1); gem(49, 58, 5, -7, 2, 0);
    } else if (v === 2) { // batu berlumut, tabung database, sulur
      A.box(23, 2, 14, 13, ['#1c3a34', '#2f5a4c', '#4f8a72', '#86c0a0', '#d0f0d8']); A.ell(30, 3, 7, 2.6, ['#2f5a4c', '#4f8a72', '#86c0a0', '#b0dcc0', '#e8fff0']); A.on(23, 7, 14, 1, '#1c3a34'); A.on(23, 11, 14, 1, '#1c3a34'); A.p(26, 9, 2, 1, C.lg); A.p(29, 9, 2, 1, C.lg); A.p(26, 13, 1, 1, C.lg);
      for (const [x, y, l] of [[10, 22, 13], [15, 15, 9], [45, 16, 12], [50, 24, 16], [38, 12, 7], [21, 12, 6]]) for (let i = 0; i < l; i++) A.p(x + Math.round(Math.sin(i * .8) * .8), y + i, i % 3 ? 1 : 2, 1, i % 3 ? '#3f8a4a' : '#86c860');
      for (const [x, y, w] of [[8, 53, 7], [43, 53, 8], [12, 31, 5], [16, 57, 6], [36, 57, 7], [24, 61, 8]]) { A.on(x, y, w, 2, '#4a8a44'); A.on(x + 1, y, w - 3, 1, '#8cc860'); }
    } else { // besi kernel: duri, retakan lava, tengkorak
      for (const [x, y, dx, dy] of [[10, 25, -8, -6], [15, 17, -7, -9], [45, 17, 7, -9], [50, 25, 8, -6], [22, 13, -3, -9], [38, 13, 3, -9]]) A.poly([[x - 2, y + 2], [x + dx, y + dy], [x + 2.5, y - 1.5]], S);
      const lv = (pts) => { for (let i = 0; i < pts.length - 1; i++) A.ln(...pts[i], ...pts[i + 1], C.o); A.p(...pts[1], 1, 1, C.y); }; lv([[12, 36], [14, 41], [11, 46], [14, 52]]); lv([[47, 35], [45, 41], [48, 46], [46, 52]]); lv([[15, 27], [18, 23], [17, 19]]); lv([[45, 27], [42, 23], [44, 19]]); lv([[20, 59], [28, 60], [33, 59], [41, 60]]);
      A.ell(30, 8, 6.5, 6, ['#4a4048', '#8a7a78', '#c8b8a8', '#ece0c8', '#ffffff']); A.box(27, 12, 6, 4, ['#4a4048', '#8a7a78', '#c8b8a8', '#ece0c8', '#ffffff']); A.p(26, 7, 3, 3, '#2a0a10'); A.p(31, 7, 3, 3, '#2a0a10'); A.p(27, 8, 1, 1, C.o); A.p(32, 8, 1, 1, C.o); A.p(29, 14, 1, 2, '#2a0a10'); A.p(31, 14, 1, 2, '#2a0a10');
    }
  });
  return Array.from({ length: 6 }, (_, f) => {
    const c = mkCanvas(60, 66), g = c.getContext('2d'); g.drawImage(base, 0, 0);
    for (let y = 19; y < 55; y++) for (let x = 18; x < 42; x++) {
      const dx = x + .5 - 30, dy = y + .5 - 32; if (y < 32 ? Math.hypot(dx, dy) > 11 : Math.abs(dx) > 11.5) continue;
      const yy = y + .5 - 37, r = Math.hypot(dx, yy * .72), a = Math.atan2(yy, dx), edge = y < 32 ? 11 - Math.hypot(dx, dy) : 11.5 - Math.abs(dx);
      let q = .2 + r / 15 * .34 + Math.sin(a * 2 + r * .75 - f / 6 * Math.PI * 2) * .2 + (edge < 1.6 ? .3 : 0); if (r < 2.4) q = .95; else if (r < 4) q += .2;
      const st = y - 45; if (st >= 0) { const k = st / 3 | 0, w = 6 + k * 2.2; if (Math.abs(dx) < w) { g.fillStyle = st % 3 === 0 ? mix(S[4], G5[3], .4) : S[k > 1 ? 2 : 1]; g.fillRect(x, y, 1, 1); continue; } q -= .15; } // tangga menurun
      g.fillStyle = G5[Math.max(0, Math.min(4, Math.floor(q * 5)))]; g.fillRect(x, y, 1, 1);
    }
    return c;
  });
}
function stairup(f) { // pintu keluar: tangga naik ke cahaya matahari
  const S = STONE, c = art(38, 46, A => {
    A.box(2, 40, 34, 5, S); for (const x of [2, 28]) { A.box(x, 18, 8, 23, S); A.on(x, 25, 8, 1, S[1]); A.on(x, 33, 8, 1, S[1]); A.p(x + 3, 21, 2, 3, C.lg); A.p(x + 3, 29, 2, 3, C.g); }
    for (let i = 0; i < 5; i++) { const a0 = Math.PI + i * Math.PI / 5, a1 = a0 + Math.PI / 5, P = (r, a) => [19 + Math.cos(a) * r, 18 + Math.sin(a) * r]; A.poly([P(9.5, a0), P(17, a0), P(17, a1), P(9.5, a1)], S); }
    A.poly([[19, 1], [23, 6], [19, 10], [15, 6]], ['#14532d', C.g, C.lg, '#d8ffb0', C.w]);
  }), g = c.getContext('2d'), L = ['#4a8a58', '#8fd060', '#d8f8a0', '#fbffe4', '#ffffff'];
  for (let y = 9; y < 41; y++) for (let x = 9; x < 29; x++) { const dx = x + .5 - 19, dy = y + .5 - 18; if (y < 18 ? Math.hypot(dx, dy) > 9 : Math.abs(dx) > 9) continue;
    const st = y - 22, k = st / 4 | 0; let q = 4.4 - (y - 9) / 32 * 2.6 + Math.sin(x * .9 + f * 1.57) * .5; g.fillStyle = st >= 0 && Math.abs(dx) < 4 + k * 1.2 ? (st % 4 === 0 ? '#ffffff' : st % 4 === 3 ? '#5f7a68' : mix('#b8d0a8', '#6a8a70', k / 5)) : L[Math.max(0, Math.min(4, q | 0))]; g.fillRect(x, y, 1, 1); }
  return c;
}
function torch(v, f) { // tungku api berdiri
  const F = DRAMP[v], w = [0, 1, 0, -1][f];
  return art(20, 34, A => {
    A.box(5, 30, 10, 3, IRON); A.box(9, 18, 2.5, 13, IRON); A.limb([[10, 26], [5, 31]], 1, 1, IRON); A.limb([[10, 26], [15, 31]], 1, 1, IRON); A.poly([[3, 14], [17, 14], [14, 20], [6, 20]], IRON); A.p(5, 17, 10, 1, F[2]);
    const o = { sep: false }; A.poly([[4, 14], [5, 8 + (f & 1)], [8, 9], [10 + w, 1 + (f & 1)], [12, 8], [15, 7 + ((f + 1) & 1)], [16, 14]], [F[1], F[2], F[2], F[2], F[2]], { sep: F[1] }); A.poly([[6, 14], [7.5, 9], [10 + w, 4 + (f & 1)], [12.5, 9.5], [14, 14]], [F[2], F[3], F[3], F[3], F[3]], o); A.ell(10, 12.4, 2.6, 2.8, [F[4], F[4], F[4], F[4], F[4]], o);
    A.p(13 - w * 3, 3 + f, 1, 1, F[3]); A.box(3, 13, 14, 2, IRON);
  });
}
function spool() { // gulungan kabel jaringan
  return art(22, 22, A => { const K = ['#0e1a30', '#1c3a6a', C.b, C.lb, '#a8dcff']; A.ell(11, 17, 10, 4, PLANK); A.box(4, 8, 14, 9, K); for (const y of [10, 12, 14]) A.on(4, y, 14, 1, K[1]); A.ell(11, 6, 10, 4.5, PLANK); A.ell(11, 6, 3, 1.4, [PLANK[0], PLANK[0], PLANK[0], PLANK[1], PLANK[1]]); A.on(5, 5, 4, 1, PLANK[1]); A.on(14, 7, 4, 1, PLANK[1]); A.limb([[17, 14], [20, 17], [18, 20]], 1, 1, K); A.p(17, 20, 3, 1, C.y); });
}
function barrel() { // tabung database bocor
  const M = ['#13261f', '#264a3c', '#417a60', '#6fb08a', '#b8ecc8'];
  return art(20, 25, A => { A.ell(10, 22, 9, 2.6, ['#1a5a2a', C.g, C.lg, C.lg, '#e0ffc0']); A.box(3, 5, 14, 17, M); A.ell(10, 21, 7, 2.4, M); A.on(3, 10, 14, 1, M[0]); A.on(3, 15, 14, 1, M[0]); A.ell(10, 5, 7, 2.8, M); A.ell(10, 5, 4.6, 1.6, ['#1a5a2a', C.g, C.lg, C.lg, '#e0ffc0']); for (const y of [12, 17]) { A.p(6, y, 1, 1, C.lg); A.p(8, y, 1, 1, C.y); } A.p(13, 7, 2, 9, C.lg); A.p(13, 7, 1, 7, '#e0ffc0'); });
}
const GOLD = ['#5a3410', '#a06a1c', '#e0a83c', C.y, '#fff4c0'];
function chestSpr(open) { // peti biasa (tanpa gembok): 0 tutup, 1 terbuka
  const W5 = ['#3a1a18', '#6e3326', '#a8573a', '#d08050', '#f0b080'];
  return art(20, 20, A => {
    if (!open) { A.box(1, 9, 18, 10, W5); A.poly([[1, 10], [2, 5], [5, 2], [15, 2], [18, 5], [19, 10]], W5); A.on(3, 6, 14, 1, W5[1]); A.on(2, 14, 16, 1, W5[1]); for (const x of [2, 15]) A.box(x, 3, 3, 16, GOLD); A.box(1, 9, 18, 2, GOLD); A.box(7, 8, 6, 6, GOLD); A.p(9, 10, 2, 3, '#3a1a18'); A.p(8, 9, 1, 1, C.w); }
    else { A.poly([[1, 8], [2, 1], [18, 1], [19, 8]], W5); A.on(3, 3, 14, 4, W5[0]); A.p(2, 8, 16, 4, '#2a0f10'); A.p(4, 9, 3, 1, C.y); A.p(11, 10, 4, 1, C.y); A.box(1, 11, 18, 8, W5); A.on(2, 15, 16, 1, W5[1]); for (const x of [2, 15]) { A.box(x, 1, 3, 7, GOLD); A.box(x, 11, 3, 8, GOLD); } A.box(1, 11, 18, 2, GOLD); }
  });
}
function epicSpr(st) { // Kotak Epic: 0 dirantai (boss masih hidup), 1 siap dibuka, 2 terbuka
  const V = ['#1c0a34', '#43207a', '#7a48c0', '#a878e8', '#e6d4ff'], K = ['#1a1d2b', '#3e4560', '#7a86a4', '#b8c4d8', '#f0f6ff'];
  return art(30, 28, A => {
    A.box(1, 23, 28, 4, IRON);
    if (st < 2) {
      A.box(3, 12, 24, 12, V); A.poly([[3, 13], [4, 6], [8, 3], [22, 3], [26, 6], [27, 13]], V); A.on(5, 8, 20, 1, V[1]); A.on(4, 18, 22, 1, V[1]);
      for (const x of [4, 13, 23]) A.box(x, 3, 3.5, 21, GOLD); A.box(3, 12, 24, 2.5, GOLD); A.poly([[15, 7], [20, 12], [15, 18], [10, 12]], GOLD); A.poly([[15, 9], [18, 12.5], [15, 16], [12, 12.5]], st ? DRAMP[0] : DRAMP[3]);
      if (!st) { for (let i = 0; i < 9; i++) for (const s of [0, 1]) { const x = s ? 26 - i * 2.8 : 1 + i * 2.8, y = 3 + i * 2.3; A.box(x, y, 3, 2.4, K); } A.box(11, 11, 8, 8, K); A.p(14, 13, 2, 4, '#2a0a14'); A.p(14, 13, 2, 1, C.r); }
    } else { A.poly([[3, 10], [4, 1], [26, 1], [27, 10]], V); A.on(6, 3, 18, 6, V[0]); A.p(4, 10, 22, 5, '#180828'); A.p(6, 12, 18, 1, C.lvio); A.p(10, 11, 3, 1, C.w); A.box(3, 14, 24, 10, V); A.on(4, 19, 22, 1, V[1]); for (const x of [4, 13, 23]) { A.box(x, 1, 3.5, 9, GOLD); A.box(x, 14, 3.5, 10, GOLD); } A.box(3, 14, 24, 2, GOLD); }
  });
}
// hiasan yang menempel di muka dinding (16x14 / 32x14), di-bake ke tanah
function wallDecos() {
  const S = (w, fn) => spr(w, 14, fn, '#0d0e18');
  return [
    [S(16, R => { R(2, 1, 12, 11, '#262a3e'); for (let y = 2; y < 11; y += 3) { R(3, y, 10, 2, '#12141f'); R(4, y, 1, 1, C.lg); R(6, y, 1, 1, C.c); R(9, y, 3, 1, '#3f465f'); } }), S(16, R => { for (const [x, c, l] of [[3, C.b, 11], [6, C.o, 8], [9, C.lb, 12], [12, C.g, 7]]) { R(x, 1, 2, l, c); R(x, 1, 1, l, mix(c, '#ffffff', .35)); R(x, l, 2, 2, '#c8ccd8'); } }), S(16, R => { R(2, 3, 12, 7, '#3f465f'); R(3, 4, 10, 5, '#0c1a24'); R(4, 5, 5, 1, C.c); R(4, 7, 7, 1, '#1f8fb8'); })],
    [S(16, R => { for (const [x, y, h, c, l] of [[3, 5, 7, C.vio, C.lvio], [7, 1, 11, '#7a48c0', C.lvio], [11, 6, 6, C.lb, C.c]]) { R(x, y, 3, h, c); R(x, y + 1, 1, h - 1, l); R(x + 1, y - 1, 1, 1, l); } }), S(16, R => { for (let i = 0; i < 12; i++) R(2 + i, 5 + Math.round(Math.sin(i * .9) * 2), 1, 2, i % 3 ? C.vio : C.lvio); }), S(16, R => { R(2, 1, 2, 12, '#5a4030'); R(12, 1, 2, 12, '#5a4030'); R(1, 1, 14, 2, '#7a5840'); R(7, 3, 2, 2, '#c8ccd8'); R(6, 5, 4, 5, C.y); R(7, 6, 2, 3, '#fff4c0'); })],
    [S(16, R => { for (let y = 1; y < 12; y++) { const w = Math.round(Math.sqrt(30 - (y - 6.5) ** 2)); R(8 - w, y, w * 2, 1, '#43604e'); if (w > 2) R(9 - w, y, w * 2 - 2, 1, '#0a1210'); } R(5, 2, 1, 9, '#668a6c'); R(8, 2, 1, 9, '#668a6c'); R(11, 2, 1, 9, '#668a6c'); R(6, 9, 4, 4, '#3f8a6a'); R(7, 9, 1, 5, C.lg); }), S(16, R => { for (const [x, l] of [[2, 9], [4, 5], [7, 12], [10, 7], [13, 10]]) { R(x, 0, 1, l, '#3f8a4a'); R(x + 1, l >> 1, 1, 2, '#86c860'); R(x - 1, l - 2, 1, 2, '#5aa050'); } }), S(16, R => { R(0, 4, 16, 4, '#4f8a72'); R(0, 4, 16, 1, '#86c0a0'); R(4, 3, 2, 6, '#264a3c'); R(11, 3, 2, 6, '#264a3c'); R(8, 8, 1, 4, C.lg); })],
    [S(16, R => { R(2, 2, 12, 9, '#1a1d2b'); for (let i = 0; i < 4; i++) { R(3, 3 + i * 2, 10, 1, i % 2 ? C.o : C.r); } }), S(16, R => { for (const [x, y, w, h] of [[7, 0, 2, 5], [5, 4, 3, 2], [4, 6, 2, 4], [8, 5, 4, 2], [11, 7, 2, 5]]) { R(x, y, w, h, C.r); R(x, y, 1, h, C.o); } R(7, 4, 1, 2, C.y); }), S(16, R => { R(3, 1, 10, 9, '#3e4258'); R(4, 2, 8, 7, '#2a0a14'); R(5, 4, 2, 2, C.o); R(9, 4, 2, 2, C.o); R(6, 7, 4, 1, C.r); })],
  ];
}

// ---------------- BOX ----------------
const LOCK_COL = { password: C.y, hash: '#b55dd6', port: C.c, db: C.lg };
function boxSpr(col, open) {
  const lock = [mix(col, '#120a20', .65), mix(col, '#22164a', .35), col, mix(col, '#ffffff', .35), '#ffffff'];
  return art(20, 19, A => {
    if (!open) {
      A.box(1, 8, 18, 10, PLANK); A.poly([[1, 9], [3, 3], [17, 3], [19, 9]], PLANK); A.on(1, 8, 18, 1, PLANK[0]); A.on(2, 13, 16, 1, PLANK[1]); A.on(4, 6, 12, 1, PLANK[1]);
      for (const x of [3, 14]) { A.box(x, 3, 3, 15, STONE); A.on(x + 1, 15, 1, 1, C.c); }
      A.box(7, 7, 6, 7, lock); A.p(9, 9, 2, 2, '#14101f'); A.p(9, 11, 1, 1, '#14101f');
    } else {
      A.poly([[1, 7], [2, 1], [18, 1], [19, 7]], PLANK); A.p(2, 7, 16, 4, '#1d1016'); A.p(4, 9, 12, 1, C.y); A.p(7, 8, 2, 1, C.w);
      A.box(1, 10, 18, 8, PLANK); A.on(2, 14, 16, 1, PLANK[1]); for (const x of [3, 14]) { A.box(x, 1, 3, 5, STONE); A.box(x, 10, 3, 8, STONE); } A.box(7, 11, 6, 4, lock);
    }
  });
}

// ---------------- DAUN ----------------
// Gumpalan daun (pohon & semak): tiap gumpalan = bola [cx, cy, rx, ry] dengan tepi bergerigi, cahaya dari kiri atas,
// lalu diberi pola daun 3x2 pixel dan dikunci ke ramp 5 warna. dots: [jumlah, warna, kilau] untuk bunga / buah.
function foliage(w, h, clumps, rp, seed, dots) {
  const c = mkCanvas(w, h), g = c.getContext('2d'), r = rng(seed), leaf = Array.from({ length: 1024 }, r), lv = new Int8Array(w * h).fill(-1);
  const top = Math.min(...clumps.map(q => q[1] - q[3])), bot = Math.max(...clumps.map(q => q[1] + q[3]));
  for (const [cx, cy, rx, ry] of clumps) {
    const p1 = r() * 6, p2 = r() * 6;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry, a = Math.atan2(ny, nx), d = Math.hypot(nx, ny) / (1 + .07 * Math.sin(a * 5 + p1) + .06 * Math.sin(a * 9 + p2));
      if (d > 1) continue;
      const ly = y >> 1, lx = (x + (ly % 2) * 2) / 3 | 0, n = leaf[(ly * 31 + lx * 7) & 1023];
      let L = .66 - nx * .19 - ny * .3 - (y - top) / (bot - top) * .26 + (n - .5) * .3;
      if (d > .84) L += ny > .1 ? -.2 : .06;
      lv[y * w + x] = Math.max(0, Math.min(4, Math.floor(L * 5)));
    }
  }
  for (let i = 0; i < w * h; i++) if (lv[i] >= 0) { g.fillStyle = rp[lv[i]]; g.fillRect(i % w, i / w | 0, 1, 1); }
  if (dots) for (let k = 0, t = 0; k < dots[0] && t < 900; t++) {
    const x = 2 + (r() * (w - 4) | 0), y = 2 + (r() * (h - 4) | 0); if (lv[y * w + x] < 1 || lv[(y + 1) * w + x + 1] < 0 || lv[(y - 1) * w + x - 1] < 0) continue;
    g.fillStyle = dots[1]; g.fillRect(x, y, 2, 2); g.fillStyle = dots[2]; g.fillRect(x, y, 1, 1); k++;
  }
  return addOutline(c, mix(rp[0], '#0a0818', .55));
}
const LEAF = [
  ['#17463c', '#226b46', '#36924e', '#66ba58', '#aee276'], // hijau cerah
  ['#133a3a', '#1b5745', '#28774c', '#459a5a', '#80c877'], // hijau tua
  ['#143d4c', '#1d5d62', '#2d8372', '#55b08b', '#9ce0b2'], // hijau kebiruan
  ['#28481f', '#43702b', '#659a38', '#94c14c', '#d3e97c'], // hijau zaitun
];
const BARK = ['#24161c', '#452c2a', '#6b4836', '#92694a', '#bb9063'], ROT = ['#1f1c20', '#38332f', '#575044', '#7a705a', '#a0957a'];
const STONE = ['#23273a', '#3b435b', '#5b6a84', '#8597ad', '#b9c8d4'], IRON = ['#12141f', '#262a3e', '#3f465f', '#646d88', '#98a4ba'], PLANK = ['#2e1b18', '#573726', '#855837', '#ac794c', '#d3a56f'];

// ---------------- OBJEK DUNIA ----------------
// Pohon 52x62, dua gambar terpisah: batang (selalu utuh) dan tajuk (memudar saat ada yang lewat di baliknya)
const CROWN = [
  [[13, 29, 11, 9], [39, 29, 11, 9], [26, 32, 13, 9], [14, 19, 11, 10], [38, 19, 11, 10], [26, 22, 14, 12], [25, 13, 13, 10]],
  [[12, 32, 10, 8], [40, 32, 10, 8], [26, 34, 14, 8], [18, 24, 12, 9], [35, 24, 11, 9], [26, 15, 12, 9], [26, 9, 7, 7]],
  [[11, 25, 9, 9], [41, 23, 9, 9], [27, 31, 14, 9], [20, 17, 13, 11], [34, 15, 11, 10], [24, 25, 13, 9]],
  [[15, 30, 12, 9], [37, 31, 12, 8], [12, 21, 9, 9], [40, 20, 9, 10], [26, 24, 14, 11], [20, 13, 11, 9], [32, 12, 11, 9]],
];
function tree(v) {
  const crown = foliage(52, 62, CROWN[v], LEAF[v], 71 + v * 13, v === 3 ? [13, '#f08aa8', '#ffe0e6'] : v === 0 ? [5, '#e0584e', '#ffc08a'] : v === 2 ? [4, C.lb, C.c] : null);
  const trunk = art(52, 62, A => {
    A.limb([[26, 56], [18, 60]], 2.6, 1.2, BARK); A.limb([[26, 56], [34, 60]], 2.6, 1.2, BARK);
    A.limb([[25, 40], [16, 28]], 2.2, 1.3, BARK, { sep: false }); A.limb([[27, 38], [36, 27]], 2.2, 1.3, BARK, { sep: false });
    A.limb([[26, 58], [v % 2 ? 27 : 25, 44], [26, 24]], 5, 3.4, BARK, { sep: false });
    A.on(24, 45, 1, 6, BARK[1]); A.on(27, 49, 1, 6, BARK[1]); A.on(25, 54, 1, 4, BARK[1]); A.on(23, 47, 1, 4, BARK[4]); A.on(28, 42, 1, 3, BARK[1]);
    if (v === 1) { A.on(23, 53, 3, 2, LEAF[1][3]); A.on(22, 55, 2, 2, LEAF[1][2]); } // lumut
  });
  return { trunk, crown };
}
function deadtree(v) {
  return art(44, 54, A => {
    const m = v === 1 ? -1 : 1, X = x => 22 + (x - 22) * m, b = (p, r0, r1) => A.limb(p.map(([x, y]) => [X(x), y]), r0, r1, ROT, { sep: false });
    b([[22, 49], [14, 52]], 2.4, 1); b([[22, 49], [31, 52]], 2.4, 1);
    b([[23, 28], [32, 20], [36, 9]], 2, .8); b([[33, 18], [40, 16]], 1.2, .7); b([[21, 24], [12, 17], [9, 7]], 2, .8); b([[12, 17], [5, 16]], 1.1, .7);
    if (v === 2) b([[22, 34], [31, 32], [37, 27]], 1.6, .7);
    b([[22, 51], [20, 38], [23, 26], [20, 14], [23, 4]], 4.4, .9);
    A.on(X(20), 40, 1, 6, ROT[0]); A.on(X(22), 32, 1, 5, ROT[1]); A.on(X(21), 37, 3, 3, ROT[0]); A.on(X(22), 38, 1, 1, '#9fd8c8');
    for (const [x, y, l] of [[32, 21, 8], [12, 18, 7], [6, 17, 5], [39, 17, 6], [26, 27, 5]]) for (let i = 0; i < l; i++) A.p(X(x) + (i > l / 2 ? 1 : 0), y + i, 1, 1, i % 3 ? '#4f7a4a' : '#78a060');
  });
}
function crystal(v) {
  const rp = v ? ['#16265e', '#2a55b0', C.lb, C.c, '#e6fdff'] : ['#36185a', '#6a3aa8', C.vio, C.lvio, '#f8ecff'];
  return art(28, 38, A => {
    A.ell(14, 34, 12, 3.4, ['#17122a', '#2a2140', '#3d3156', '#54456e', '#6d5c88']);
    const gem = (x, y, w, h, k) => { // bilah kristal: sisi terang & sisi gelap
      A.poly([[x + k, y], [x + w / 2 + k * .4, y + w * .7], [x + w / 2, y + h], [x, y + h + 1]], [rp[0], rp[0], rp[1], rp[1], rp[2]]);
      A.poly([[x + k, y], [x - w / 2 + k * .4, y + w * .7], [x - w / 2, y + h], [x + .6, y + h + 1]], [rp[1], rp[2], rp[2], rp[3], rp[4]], { sep: false });
      A.on(x - w / 4, y + w * .8, 1, h * .4, rp[4]);
    };
    gem(7, 17, 6, 16, -2); gem(21, 14, 7, 19, 2.5); gem(14, 3, 9, 30, 0); gem(10, 25, 5, 9, -1); gem(19, 26, 4, 8, 1);
  });
}
function pillar() {
  return art(22, 46, A => {
    A.box(2, 39, 18, 6, IRON); A.box(4, 36, 14, 4, IRON); A.box(5, 9, 12, 28, IRON); A.box(3, 5, 16, 5, IRON); A.box(1, 1, 20, 5, IRON);
    for (const y of [15, 25]) { A.box(8, y, 6, 6, ['#2a0a14', '#5a1626', C.r, C.o, C.y]); A.on(9, y + 1, 1, 1, C.w); }
    A.on(6, 11, 1, 25, IRON[4]); A.on(15, 11, 1, 25, IRON[0]); A.on(7, 22, 8, 1, IRON[0]); A.on(7, 33, 8, 1, IRON[0]); A.on(3, 3, 16, 1, IRON[1]); A.on(10, 3, 2, 1, C.o);
  });
}
function rock(v) {
  return art(22, 20, A => {
    if (v === 1) { A.ell(7, 14, 6, 5, STONE); A.ell(15, 15, 6, 4, STONE); A.ell(12, 9, 6, 6, STONE); }
    else if (v === 2) { A.poly([[2, 18], [4, 9], [10, 3], [16, 6], [20, 18]], STONE); A.ln(10, 5, 12, 12, STONE[1]); A.ln(12, 12, 9, 17, STONE[1]); }
    else { A.ell(11, 12, 9.5, 7, STONE); A.ln(13, 7, 15, 12, STONE[1]); A.on(6, 8, 3, 1, STONE[4]); }
    for (const [x, y, w] of [[4, 15, 4], [7, 16, 5], [14, 16, 3]]) A.on(x, y, w, 1, '#4a8a50'); A.on(5, 14, 2, 1, '#78b860');
  });
}
function house(rf, rd) {
  const wall = ['#4a4c68', '#7d86a0', '#adb7c8', '#d3dae2', '#f0f2f0'], roof = [mix(rd, '#120a20', .5), rd, mix(rf, rd, .35), rf, mix(rf, '#ffe6b0', .4)];
  return art(62, 68, A => {
    A.box(43, 5, 7, 15, STONE); A.box(42, 3, 9, 4, STONE); // cerobong
    A.box(8, 34, 46, 32, wall); A.box(7, 61, 48, 6, STONE);
    for (let x = 9; x < 54; x += 7) A.on(x, 62, 1, 4, STONE[1]);
    for (const [x, y] of [[10, 45], [16, 57], [48, 43], [41, 58], [22, 42]]) { A.on(x, y, 4, 1, wall[1]); A.on(x + 1, y + 2, 4, 1, wall[1]); }
    A.on(8, 38, 46, 3, wall[0]); // bayangan atap
    A.poly([[1, 39], [12, 11], [50, 11], [61, 39]], roof);
    for (let y = 14, k = 0; y < 38; y += 5, k++) { for (let x = 1; x < 61; x++) { const q = (x + k * 3) % 6; A.on(x, y + (q === 0 ? 0 : 1), 1, 1, q === 0 ? roof[4] : roof[1]); if (q === 0) A.on(x, y + 2, 1, 3, roof[1]); } }
    A.box(11, 8, 40, 4, roof); A.on(1, 37, 60, 2, roof[0]); A.on(2, 36, 58, 1, roof[4]);
    A.box(23, 43, 16, 23, PLANK); A.box(25, 46, 12, 20, [PLANK[0], PLANK[1], mix(PLANK[1], PLANK[2], .5), PLANK[2], PLANK[3]]); A.on(29, 47, 1, 19, PLANK[0]); A.on(33, 47, 1, 19, PLANK[0]); A.p(35, 56, 1, 2, C.y);
    A.box(21, 41, 20, 3, roof); A.box(22, 65, 18, 3, STONE);
    for (const x of [10, 43]) { A.box(x, 44, 10, 11, PLANK); A.p(x + 1, 45, 8, 9, '#ffb85a'); A.p(x + 1, 45, 8, 4, C.y); A.p(x + 2, 46, 2, 2, '#fff7d0'); A.p(x + 5, 45, 1, 9, PLANK[1]); A.p(x + 1, 49, 8, 1, PLANK[1]); A.p(x - 1, 55, 12, 2, PLANK[2]); for (let i = 0; i < 10; i += 2) A.p(x + i, 53 + (i % 4 ? 1 : 0), 2, 2, i % 4 ? '#ff8fb0' : LEAF[0][3]); }
    A.ln(17, 9, 17, 1, STONE[3]); A.p(14, 2, 7, 1, STONE[3]); A.p(15, 4, 5, 1, STONE[2]); A.p(17, 0, 1, 1, C.r); // antena
    A.box(27, 21, 8, 8, IRON); A.p(28, 22, 6, 6, '#16301f'); A.p(29, 24, 2, 1, C.lg); A.p(31, 26, 2, 1, C.lg); // layar kecil di atap
  });
}
function fountain(f) {
  const W1 = ['#1a3a78', '#2a6fb5', C.lb, C.c, '#e6fdff'];
  return art(44, 48, A => {
    A.ell(22, 36, 20.5, 10.5, STONE); A.ell(22, 33, 20.5, 10, STONE); A.ell(22, 33, 17, 7.5, W1, { lum: -.12 });
    for (let i = 0; i < 9; i++) { const a = i * .7 + f * .4; A.on(22 + Math.cos(a) * 13, 34 + Math.sin(a) * 5, 3, 1, i % 2 ? W1[4] : W1[3]); }
    for (let x = 4; x < 42; x += 7) A.on(x, 41 - Math.abs(x - 22) * .16, 1, 4, STONE[1]);
    A.box(19, 17, 6, 17, STONE); A.ell(22, 19, 10, 4, STONE); A.ell(22, 18, 8, 2.4, W1);
    A.box(20, 8, 4, 10, STONE); A.ell(22, 7, 3.6, 3.6, W1); A.on(20, 5, 2, 2, C.w);
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const t = (i + f / 4) / 7; A.p(22 + s * (8.5 + t * 2.5), 20 + t * 12, 1, 2, (i + f) % 2 ? W1[4] : W1[3]); A.p(22 + s * (2 + t * 6), 5 + t * t * 12, 1, 1, W1[4]); }
  });
}
function kiosk() {
  return art(22, 38, A => {
    A.box(2, 33, 18, 5, IRON); A.box(5, 25, 12, 9, IRON); A.box(3, 8, 16, 18, IRON); A.box(1, 24, 20, 4, IRON);
    A.p(5, 10, 12, 12, '#0c1a14'); A.p(5, 10, 12, 1, '#1c3a28'); A.p(6, 12, 6, 1, C.lg); A.p(6, 14, 4, 1, C.g); A.p(11, 14, 3, 1, C.lg); A.p(6, 16, 8, 1, C.g); A.p(6, 18, 3, 1, C.lg); A.p(10, 18, 2, 2, C.lg);
    for (let x = 4; x < 18; x += 3) A.p(x, 25, 2, 1, IRON[4]);
    A.p(8, 29, 6, 1, IRON[0]); A.p(8, 31, 6, 1, IRON[0]); A.p(15, 29, 1, 1, C.o);
    A.ln(11, 7, 11, 2, IRON[4]); A.ell(11, 2.5, 2, 2, ['#14532d', C.g, C.lg, C.lg, C.w]); A.on(4, 9, 1, 16, IRON[4]);
  });
}
function sign() {
  return art(22, 24, A => {
    A.box(9, 11, 4, 12, PLANK); A.poly([[1, 3], [18, 2], [21, 7], [18, 13], [1, 13]], PLANK);
    A.on(2, 8, 17, 1, PLANK[1]); A.on(4, 5, 10, 1, PLANK[0]); A.on(4, 10, 8, 1, PLANK[0]); A.on(2, 4, 1, 1, STONE[4]); A.on(17, 11, 1, 1, STONE[4]);
    A.p(6, 21, 3, 2, LEAF[0][2]); A.p(13, 20, 3, 3, LEAF[0][3]);
  });
}

// ---------------- DEKORASI (bisa dilewati) ----------------
function decoSprites() {
  const bush = (w, h, L, s, dots) => foliage(w, h, w > 24 ? [[7, h - 7, 6, 6], [w - 7, h - 7, 6, 6], [w / 2, h - 7, 9, 6], [w / 2 - 4, h - 12, 7, 6], [w / 2 + 5, h - 11, 6, 6]] : [[6, h - 6, 5, 5], [w - 6, h - 6, 5, 5], [w / 2, h - 8, w * .32, 6]], L, s, dots);
  const blades = (w, h, n, cols, s, tip) => spr(w, h, R => { // rumpun bilah rumput / alang-alang
    const r = rng(s); for (let i = 0; i < n; i++) {
      const x0 = w / 2 + (i / (n - 1) - .5) * w * .5, len = h * (.55 + r() * .4), bend = (i / (n - 1) - .5) * w * .42, col = cols[i % cols.length];
      for (let k = 0; k < len; k++) { const t = k / len; R(Math.round(x0 + bend * t * t), h - 2 - k, t < .45 && w > 11 ? 2 : 1, 1, t > .72 ? cols[cols.length - 1] : col); }
      if (tip && i % 2 === 0) R(Math.round(x0 + bend) - 1, Math.round(h - 2 - len), 2, 5, tip);
    } }, mix(cols[0], '#0a0818', .4));
  const flower = (col, s) => spr(12, 13, R => { const r = rng(s); for (let i = 0; i < 3; i++) { const x = 2 + i * 4, y = 2 + (r() * 5 | 0); R(x, y, 1, 11 - y, LEAF[0][1]); R(x - 1, y - 1, 3, 1, col); R(x, y - 2, 1, 3, col); R(x, y - 1, 1, 1, '#fff7d0'); R(x + 1, 9, 1, 1, LEAF[0][3]); R(x - 1, 10, 3, 1, '#2c6540'); } }, null);
  const mush = cap => art(19, 17, A => { // satu jamur besar, satu anakan
    const m = (x, y, k) => { A.limb([[x, y], [x, y - 6 * k]], 1.9 * k, 1.5 * k, ['#6a5a6a', '#a8988f', '#d8cdb8', '#f0e8d4', '#ffffff']); A.ell(x, y - 6 * k, 5.6 * k, 6 * k, cap, { clip: (px, py) => py < y - 5 * k }); A.on(x - 3 * k, y - 8.5 * k, k > .8 ? 2 : 1, 1, '#fff4e0'); if (k > .8) { A.on(x + 1, y - 10, 1, 1, '#fff4e0'); A.on(x + 2, y - 7, 2, 1, '#fff4e0'); } };
    m(15, 15, .5); m(7, 15, 1);
  });
  const RED = ramp5('#c8483e'), CY = ['#10405a', '#1c7a96', '#3ec4d8', C.c, '#eaffff'], PU = ['#36185a', '#6a3aa8', C.vio, C.lvio, '#f8ecff'];
  return {
    bush: [bush(24, 20, LEAF[0], 11), bush(32, 25, LEAF[1], 12), bush(32, 25, LEAF[0], 13), bush(24, 20, LEAF[2], 14)],
    bushf: [bush(32, 25, LEAF[0], 21, [9, '#ff8fb0', '#fff0f4']), bush(24, 20, LEAF[1], 22, [7, '#ffe08a', '#ffffff']), bush(32, 25, LEAF[2], 23, [9, '#c8a0ff', '#ffffff'])],
    bushb: [bush(32, 25, LEAF[1], 31, [8, '#d04a58', '#ffb0a0']), bush(24, 20, LEAF[3], 32, [6, '#5a6ae0', '#c0d0ff'])],
    tall: [blades(18, 17, 6, ['#2a7040', '#3c8f46', '#8fd866'], 41), blades(16, 14, 5, ['#2f7a40', '#4aa04c', '#a4e070'], 42), blades(20, 19, 7, ['#256a44', '#38884a', '#7ccc62'], 43)],
    reed: [blades(18, 28, 6, ['#2f6a44', '#4a8a4e', '#8fc060'], 51, '#7a4a30'), blades(16, 24, 5, ['#38704a', '#55904e', '#a0c868'], 52, '#8a5a3a')],
    sreed: [blades(18, 26, 6, ['#3a4a2c', '#5a6a38', '#94985a'], 53, '#5a3a2c'), blades(16, 21, 5, ['#34482e', '#50683c', '#8a9a58'], 54, '#6a4432')],
    flower: ['#ff8fb0', '#ffd060', '#8fe8f4', '#f4f4f4'].map((c, i) => flower(c, 61 + i)),
    mush: [mush(RED), mush(ramp5('#b07a4a'))],
    gmush: [mush(CY), mush(PU)],
    smush: [mush(ramp5('#6f9a58'))],
    stump: [art(20, 17, A => { A.limb([[5, 13], [2, 15]], 2, 1, BARK); A.limb([[14, 13], [18, 15]], 2, 1, BARK); A.box(4, 6, 12, 10, BARK); A.ell(10, 6, 6.5, 3.6, PLANK); A.on(8, 5, 5, 1, PLANK[1]); A.on(7, 7, 6, 1, PLANK[1]); A.on(10, 6, 1, 1, PLANK[0]); A.p(5, 13, 3, 2, LEAF[1][3]); })],
    log: [art(34, 17, A => { A.limb([[6, 10], [28, 10]], 5.4, 5.4, BARK); A.ell(28, 10, 4, 5.4, PLANK); A.on(27, 8, 3, 1, PLANK[1]); A.on(27, 12, 3, 1, PLANK[1]); for (const [x, y] of [[8, 8], [14, 12], [19, 9]]) A.on(x, y, 5, 1, BARK[1]); A.on(7, 4, 8, 2, LEAF[0][2]); A.on(8, 4, 5, 1, LEAF[0][4]); A.limb([[18, 5], [21, 1]], 1.4, 1, BARK); })],
    pot: ['#ff8fb0', '#ffd060', '#c8a0ff'].map((c, i) => { const f = foliage(16, 20, [[5, 8, 4, 4], [11, 8, 4, 4], [8, 6, 4.5, 4.5]], LEAF[0], 81 + i, [5, c, '#ffffff']), p = art(16, 20, A => { A.poly([[3, 11], [13, 11], [11.5, 19], [4.5, 19]], ramp5('#b5623e')); A.box(2, 10, 12, 3, ramp5('#c8764a')); }); p.getContext('2d').drawImage(f, 0, 0); return p; }),
    fence: [art(20, 16, A => { A.box(0, 5, 20, 3, PLANK); A.box(0, 10, 20, 3, PLANK); for (const x of [2, 13]) A.poly([[x, 4], [x + 2, 1], [x + 4, 4], [x + 4, 15], [x, 15]], PLANK); })],
    lamp: [art(18, 42, A => { A.box(5, 37, 8, 4, IRON); A.box(8, 13, 3, 25, IRON); A.box(6, 12, 7, 2, IRON); A.box(5, 5, 8, 8, ['#b06a28', C.o, C.y, '#fff0b0', '#ffffff']); A.on(9, 5, 1, 8, IRON[1]); A.poly([[3, 6], [9, 1], [15, 6]], IRON); })],
    shard: [C.vio, C.lb].map(col => art(18, 15, A => { const rp = col === C.vio ? PU : CY; A.poly([[3, 13], [2, 7], [5, 4], [8, 13]], rp); A.poly([[7, 14], [9, 2], [12, 5], [12, 14]], rp); A.poly([[12, 14], [15, 7], [16, 13]], rp); A.on(9, 5, 1, 5, C.w); })),
    stalag: [0, 1].map(k => art(20, 24, A => { const rp = ['#1a1230', '#33264c', '#4c3b6a', '#6b578c', '#9480b4']; A.poly([[11, 22], [14, k ? 10 : 8], [18, 22]], rp); A.poly([[2, 22], [8, k ? 6 : 2], [13, 22]], rp); A.on(7, 11, 1, 6, rp[4]); A.on(5, 17, 7, 1, rp[1]); })),
    cable: [art(26, 16, A => { A.limb([[1, 13], [8, 14], [12, 9], [18, 10], [20, 5]], 1.6, 1.6, ['#101522', '#1f2a44', '#334a78', '#5478b8', '#9cc0ff']); A.p(19, 2, 1, 3, C.o); A.p(21, 2, 1, 3, C.y); A.p(20, 1, 1, 3, C.lbr); })],
    panel: [0, 1].map(k => art(18, 20, A => { A.box(2, 14, 14, 5, IRON); A.poly([[2, 14], [4, 3], [16, 3], [16, 14]], IRON); A.p(6, 5, 8, 4, '#2a0a14'); A.p(7, 6, k ? 5 : 3, 1, C.r); A.p(7, 8, k ? 2 : 5, 1, C.o); for (let i = 0; i < 4; i++) A.p(5 + i * 3, 11, 1, 1, (i + k) % 2 ? C.lg : C.r); })),
    rubble: [0, 1].map(k => art(24, 16, A => { A.poly([[2, 14], [5, 7], [11, 6], [13, 14]], IRON); A.poly([[11, 15], [k ? 14 : 16, 3], [21, 6], [22, 14]], IRON); A.box(7, 11, 7, 4, IRON); A.p(16, 9, 2, 1, C.r); A.p(8, 13, 1, 1, C.lg); A.ln(3, 14, 0, 15, C.r); })),
    // ---- benda datar: di-bake ke tanah ----
    pebble: [['#4c5a50', '#8fa096'], ['#2c2142', '#6b5a88'], ['#2c3324', '#7a8460'], ['#1c1f2e', '#5a617a']].map(([d, l]) => spr(14, 9, R => { for (const [x, y, w] of [[1, 3, 4], [7, 1, 3], [9, 5, 4], [4, 6, 2]]) { R(x, y, w, 2, l); R(x, y + 2, w, 1, d); } }, null)),
    root: [spr(26, 14, R => { const c = '#2e2c20', l = '#6a6248'; for (let i = 0; i < 24; i++) { const y = Math.round(7 + Math.sin(i * .35) * 3); R(1 + i, y, 1, 2, l); R(1 + i, y + 2, 1, 1, c); if (i % 9 === 4) { R(1 + i, y - 3, 1, 3, l); R(2 + i, y - 4, 1, 1, l); } } }, null)],
    vent: [spr(28, 18, R => { R(0, 0, 28, 18, '#1b1e2a'); R(1, 1, 26, 1, '#565c75'); R(1, 1, 1, 16, '#565c75'); for (let i = 0; i < 6; i++) { R(4, 3 + i * 2, 20, 1, '#0e0f18'); R(4, 4 + i * 2, 20, 1, '#3e4359'); } R(8, 8, 12, 1, '#7a2a3a'); }, null)],
    wire: [0, 1].map(k => spr(32, 16, R => { for (let i = 0; i < 32; i++) for (const [o, c] of [[0, '#7a2a3a'], [3, '#2a4a70']]) { const y = Math.round(6 + o + Math.sin(i * .2 + k * 2) * 3); R(i, y + 1, 1, 1, '#14161f'); R(i, y, 1, 1, c); } R(k ? 4 : 26, 4, 3, 5, '#464b62'); R(k ? 5 : 27, 5, 1, 1, C.o); }, null)),
    puddle: [['#12303e', '#1f6f8f', C.c], ['#1c0f34', '#4a2a7a', C.lvio], ['#143020', '#2f7a48', C.lg], ['#4a1014', '#c04a30', C.y]].map(([d, m, l]) => spr(30, 15, R => { // genangan tak beraturan
      const E = [[11, 6, 9, 4.4], [19, 9, 9, 4], [8, 10, 6, 3]], at = (x, y, k) => E.some(([a, b, p, q]) => ((x + .5 - a) / (p - k)) ** 2 + ((y + .5 - b) / (q - k * .7)) ** 2 < 1);
      for (let y = 0; y < 15; y++) for (let x = 0; x < 30; x++) if (at(x, y, 0)) R(x, y, 1, 1, at(x, y, 1.3) ? m : d);
      R(7, 4, 5, 1, l); R(6, 5, 2, 1, l); R(18, 7, 4, 1, l); R(21, 11, 2, 1, mix(m, l, .5)); }, null)),
    grate: [['#0c1016', '#3d4a5c'], ['#0c0814', '#4a3868'], ['#0a1210', '#4f6a58'], ['#1a0a10', '#565c75']].map(([d, l]) => spr(26, 16, R => { R(0, 0, 26, 16, l); R(1, 1, 24, 14, d); for (let x = 3; x < 25; x += 3) { R(x, 1, 1, 14, l); } R(1, 7, 24, 1, l); }, null)),
    crack: [C.c, C.vio, C.lg, C.o].map(c => spr(28, 14, R => { let y = 7; const r = rng(5); for (let i = 0; i < 26; i++) { R(1 + i, y, 1, 2, i % 5 === 2 ? '#fff4c0' : c); R(1 + i, y + 2, 1, 1, '#0a0610'); if (i % 7 === 4) for (let k = 1; k < 5; k++) R(1 + i + (k >> 1), y + (i % 2 ? -k : k), 1, 1, c); y = Math.max(4, Math.min(9, y + (r() * 3 | 0) - 1)); } }, null)),
    bone: [spr(18, 11, R => { const b = '#cfc4b0', d = '#7a6e66'; R(2, 1, 6, 5, b); R(3, 3, 1, 2, '#1a1420'); R(6, 3, 1, 2, '#1a1420'); R(3, 6, 4, 1, d); R(9, 7, 7, 1, b); R(8, 6, 1, 1, b); R(8, 8, 1, 1, b); R(16, 6, 1, 1, b); R(16, 8, 1, 1, b); R(9, 8, 7, 1, d); }, null)],
    router: [0, 1].map(k => art(20, 20, A => { A.box(2, 11, 16, 7, IRON); A.ln(5, 11, 3, 2, IRON[3]); A.ln(15, 11, 17, 2, IRON[3]); for (let i = 0; i < 4; i++) A.p(4 + i * 3, 14, 2, 1, (i + k) % 3 ? C.lg : C.o); A.p(4, 16, 9, 1, IRON[0]); })),
    crate: [0, 1].map(k => art(20, 20, A => { A.box(1, 5, 18, 14, PLANK); A.box(1, 3, 18, 4, PLANK); A.on(2, 10, 16, 1, PLANK[1]); A.on(2, 14, 16, 1, PLANK[1]); for (let i = 0; i < 9; i++) A.on(5 + i, 8 + i, 2, 1, PLANK[k ? 1 : 4]); A.box(1, 5, 3, 14, PLANK); A.box(16, 5, 3, 14, PLANK); })),
    lily: [0, 1, 2].map(k => spr(20, 13, R => { const pad = (x, y, w) => { R(x + 1, y, w - 2, 5, '#3f7a48'); R(x, y + 1, w, 3, '#3f7a48'); R(x + 1, y, w - 3, 1, '#7ab860'); R(x + 1, y + 1, 2, 1, '#5a9a50'); R(x + w - 3, y + 1, 3, 1, '#1d3a36'); }; pad(1, 2, 9); if (k) pad(10, 6, 8); if (k === 2) { R(4, 1, 3, 3, '#ffb0c8'); R(5, 0, 1, 1, '#ffb0c8'); R(5, 2, 1, 1, '#fff0a0'); } }, '#17302e')),
  };
}
function whiteOf(c) {
  const o = mkCanvas(c.width, c.height), g = o.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); return o;
}
// Pembuat ikon pedang diagonal (gagang kiri bawah, ujung kanan atas), dipakai untuk pedang-pedang baru.
// len: panjang bilah, w: lebar bilah, guard/grip/pom: pelindung/gagang/pangkal, vein: [warna, jarak] urat di bilah, extra: detail tambahan.
function bladeIcon(o) {
  return spr(16, 16, (R, g) => {
    const L = o.len || 9, w = o.w || 3;
    for (let i = 0; i < L; i++) { R(5 + i, 9 - i, w, 2, o.blade); R(6 + i, 9 - i, 1, 1, o.edge); if (w > 2) R(5 + i, 10 - i, 1, 1, o.shade); }
    if (o.vein) for (let i = 1; i < L - 1; i += o.vein[1]) R(7 + i, 8 - i, 1, 1, o.vein[0]);
    R(5 + L, 9 - L, 1, 1, o.tip || C.w);
    const gl = o.guardLen == null ? 6 : o.guardLen;
    if (gl) for (let i = -1; i < gl - 1; i++) R(3 + i, 8 + i, 2, 1, o.guard);
    if (o.gem) R(5, 10, 2, 1, o.gem);
    R(3, 11, 2, 2, o.grip); R(2, 12, 2, 2, o.grip2 || o.grip); R(0, 14, 2, 2, o.pom);
    if (o.extra) o.extra(R, g);
  }, o.ol);
}
function swordIcons() {
  return {
    // ---- Common ----
    swordBit: bladeIcon({ len: 5, w: 2, blade: C.lgr, edge: C.w, guard: C.gr, guardLen: 4, grip: C.br, grip2: C.dbr, pom: C.gr }), // Pisau Bit: pisau pendek
    swordNib: bladeIcon({ len: 7, w: 2, blade: C.lg, edge: C.w, guard: C.lgr, guardLen: 5, grip: C.dg, grip2: C.dgr, pom: C.lg }), // Pedang Nibble: 4 bit, bilah hijau
    swordCache: bladeIcon({ len: 6, w: 2, blade: C.c, edge: C.w, guard: C.b, guardLen: 5, grip: C.db, grip2: C.dgr, pom: C.c, // Belati Cache
      extra: R => { R(8, 6, 1, 1, C.lb); R(10, 4, 1, 1, C.lb); } }),
    swordCookie: bladeIcon({ len: 8, w: 4, blade: C.lbr, edge: C.y, shade: C.br, guard: C.dbr, grip: C.dbr, grip2: C.br, pom: C.lbr, // Golok Cookie: bilah lebar cokelat bertabur choco chip
      extra: R => { R(8, 6, 1, 1, C.dbr); R(11, 4, 1, 1, C.dbr); R(10, 6, 1, 1, C.dbr); } }),
    swordPixel: bladeIcon({ len: 9, w: 3, blade: C.b, edge: C.lb, shade: C.db, guard: C.r, grip: C.dgr, grip2: C.k, pom: C.y, // Parang Pixel: kotak-kotak warna
      extra: R => { R(8, 6, 1, 1, C.r); R(10, 4, 1, 1, C.lg); R(12, 2, 1, 1, C.y); } }),
    // ---- Rare ----
    swordM: bladeIcon({ len: 9, w: 3, blade: C.lb, edge: C.w, shade: C.b, guard: C.lgr, gem: C.lg, grip: C.dg, grip2: C.db, pom: C.lgr, vein: [C.c, 3] }), // Pedang Megabyte
    swordEth: bladeIcon({ len: 10, w: 2, blade: C.lgr, edge: C.w, guardLen: 0, grip: C.y, grip2: C.o, pom: C.y, tip: C.lb, // Katana Ethernet: tsuba bulat, gagang kabel kuning
      extra: R => { R(4, 9, 3, 3, C.dgr); R(5, 10, 1, 1, C.y); R(1, 14, 1, 1, C.lg); R(0, 15, 1, 1, C.lg); } }),
    swordRouter: bladeIcon({ len: 9, w: 4, blade: C.gr, edge: C.lgr, shade: C.dgr, guard: C.dgr, gem: C.lg, grip: C.k, grip2: C.dgr, pom: C.gr, // Pedang Router: bilah gelap berlampu LED
      extra: R => { R(9, 5, 1, 1, C.lg); R(11, 3, 1, 1, C.lg); R(13, 1, 1, 1, C.o); } }),
    swordProxy: bladeIcon({ len: 10, w: 1, blade: C.w, edge: C.w, guard: C.lvio, guardLen: 4, gem: C.vio, grip: C.pu, grip2: C.dgr, pom: C.lvio, // Rapier Proxy: bilah tipis, pelindung keranjang
      extra: R => { R(2, 9, 1, 3, C.lvio); R(4, 13, 3, 1, C.lvio); } }),
    // ---- Epic regional ----
    swordHash: bladeIcon({ len: 9, w: 3, blade: C.c, edge: C.w, shade: C.lb, guard: C.lvio, gem: C.vio, grip: C.db, grip2: C.pu, pom: C.lvio, ol: '#132040', // Kristal Hash: bilah kristal es
      extra: R => { R(8, 5, 1, 1, C.w); R(12, 2, 1, 1, C.w); R(15, 1, 1, 1, C.c); R(1, 1, 1, 3, C.c); R(0, 2, 3, 1, C.c); } }),
    swordSwamp: bladeIcon({ len: 9, w: 3, blade: C.g, edge: C.lg, shade: C.dg, guard: C.dbr, gem: C.lg, grip: C.dg, grip2: C.dbr, pom: C.g, vein: [C.pu, 3], ol: '#10261c', // Rawa Injeksi: bilah beracun meneteskan cairan
      extra: R => { R(9, 7, 1, 2, C.lg); R(12, 4, 1, 2, C.lg); R(12, 7, 1, 1, C.lg); } }),
    swordPanic: bladeIcon({ len: 9, w: 3, blade: C.o, edge: C.y, shade: C.r, guard: C.dgr, gem: C.y, grip: C.k, grip2: C.r, pom: C.o, vein: [C.w, 3], ol: '#3a1010', // Kernel Panic: bilah lava menyala
      extra: R => { R(15, 0, 1, 1, C.y); R(13, 0, 1, 1, C.o); R(2, 2, 1, 1, C.o); R(1, 4, 1, 1, C.y); } }),
    // ---- Mythic ----
    swordNull: bladeIcon({ len: 9, w: 3, blade: C.k, edge: C.vio, shade: C.pu, guard: C.lvio, gem: C.w, grip: C.dgr, grip2: C.k, pom: C.lvio, tip: C.lvio, vein: [C.lvio, 2], ol: '#5d275d', // /dev/null: bilah hampa
      extra: R => { R(1, 1, 1, 1, C.lvio); R(3, 3, 1, 1, C.vio); R(14, 4, 1, 1, C.vio); } }),
  };
}
function headIcon(c) { const o = mkCanvas(16, 16); o.getContext('2d').drawImage(c, -4, -1); return o; } // potret kepala 16x16 dari sprite NPC
function itemIcons() {
  const paper = (R, line) => { R(3, 1, 10, 14, C.w); R(10, 1, 3, 3, C.lgr); R(5, 5, 6, 1, line); R(5, 8, 6, 1, line); R(5, 11, 4, 1, line); };
  return {
    john: headIcon(SPR.npc.john),
    txt: spr(16, 16, R => paper(R, C.gr)),
    txt2: spr(16, 16, R => paper(R, C.lb)),
    py: spr(16, 16, R => { R(3, 1, 10, 14, C.w); R(10, 1, 3, 3, C.lgr); R(5, 5, 4, 4, C.b); R(7, 8, 4, 4, C.y); R(6, 6, 1, 1, C.w); R(9, 10, 1, 1, C.w); }),
    zero: spr(16, 16, R => { R(7, 1, 2, 1, C.o); R(6, 2, 4, 10, C.r); R(6, 2, 1, 10, C.o); R(9, 4, 1, 8, '#7a2234'); R(4, 9, 2, 5, C.r); R(10, 8, 2, 6, C.r); R(3, 13, 10, 1, C.dgr); }),
    chain: spr(16, 16, (R, g) => { for (const x of [1, 6, 10]) { R(x, 5, 5, 5, C.lgr); g.clearRect(x + 1, 6, 3, 3); } R(6, 6, 1, 1, C.w); }),
    key: spr(16, 16, (R, g) => { R(1, 4, 6, 6, C.y); g.clearRect(3, 6, 2, 2); R(7, 6, 8, 2, C.y); R(11, 8, 1, 2, C.y); R(13, 8, 1, 3, C.y); }),
    cpu: spr(16, 16, R => { for (let i = 0; i < 4; i++) { R(4 + i * 2, 1, 1, 2, C.lgr); R(4 + i * 2, 13, 1, 2, C.lgr); R(1, 4 + i * 2, 2, 1, C.lgr); R(13, 4 + i * 2, 2, 1, C.lgr); } R(3, 3, 10, 10, C.dg); R(5, 5, 6, 6, C.k); R(6, 6, 4, 4, C.lg); }),
    // ---- ikon item combat ----
    ping: spr(16, 16, R => { // pinger genggam: antena + gelombang sinyal
      R(7, 2, 2, 5, C.lgr); R(6, 1, 4, 1, C.w); R(5, 7, 6, 8, C.dgr); R(6, 8, 4, 3, C.c); R(7, 9, 1, 1, C.w);
      R(6, 12, 1, 1, C.lg); R(9, 12, 1, 1, C.r); R(3, 3, 1, 3, C.c); R(12, 3, 1, 3, C.c); R(1, 2, 1, 5, C.lb); R(14, 2, 1, 5, C.lb);
    }),
    sword: spr(16, 16, R => { // pedang diagonal (Common: Pedang Byte)
      for (let i = 0; i < 8; i++) { R(6 + i, 8 - i, 2, 2, C.lb); R(7 + i, 8 - i, 1, 1, C.c); }
      R(14, 0, 1, 1, C.w);
      for (let i = 0; i < 5; i++) R(3 + i, 8 + i, 1, 1, C.y);
      R(3, 11, 2, 2, C.br); R(2, 12, 2, 2, C.dbr); R(1, 14, 1, 1, C.y);
    }),
    // Rare: Pedang Kilobyte. Bilah baja lebih lebar, pelindung perak, permata biru
    swordK: spr(16, 16, R => {
      for (let i = 0; i < 9; i++) { R(5 + i, 9 - i, 3, 2, C.lgr); R(6 + i, 9 - i, 1, 1, C.w); R(5 + i, 10 - i, 1, 1, C.gr); }
      R(14, 0, 1, 1, C.w); R(15, 0, 1, 1, C.lgr);
      for (let i = -1; i < 6; i++) R(3 + i, 8 + i, 2, 1, C.lgr);
      R(5, 10, 2, 1, C.lb);
      R(3, 11, 2, 2, C.db); R(2, 12, 2, 2, C.b); R(0, 14, 2, 2, C.lgr);
    }),
    // Epic: Pedang Gigabyte. Bilah ungu bercahaya, pelindung emas melengkung, permata merah
    swordG: spr(16, 16, R => {
      for (let i = 0; i < 9; i++) { R(5 + i, 9 - i, 3, 2, C.vio); R(6 + i, 9 - i, 1, 1, C.lvio); R(5 + i, 10 - i, 1, 1, C.pu); }
      for (let i = 1; i < 8; i += 2) R(7 + i, 8 - i, 1, 1, C.w); // urat data di bilah
      R(14, 0, 1, 1, C.w); R(15, 0, 1, 1, C.lvio);
      for (let i = -1; i < 6; i++) R(3 + i, 8 + i, 2, 1, C.y);
      R(0, 7, 1, 1, C.y); R(9, 14, 1, 1, C.y); // ujung pelindung melengkung
      R(5, 10, 2, 1, C.r);
      R(3, 11, 2, 2, C.pu); R(2, 12, 2, 2, C.dgr); R(0, 14, 2, 2, C.y);
    }),
    // Mythic: Pedang Zettabyte. Bilah emas-putih menyala dengan rune merah, pelindung bersayap
    swordZ: spr(16, 16, R => {
      for (let i = 0; i < 9; i++) { R(5 + i, 9 - i, 3, 2, C.y); R(6 + i, 9 - i, 1, 1, C.w); R(5 + i, 10 - i, 1, 1, C.o); }
      for (let i = 1; i < 8; i += 3) R(7 + i, 8 - i, 1, 1, C.r); // rune
      R(14, 0, 2, 1, C.w); R(15, 1, 1, 1, C.y);
      for (let i = -1; i < 6; i++) R(3 + i, 8 + i, 2, 1, C.r);
      R(1, 6, 1, 1, C.y); R(0, 5, 2, 1, C.y); R(9, 13, 1, 1, C.y); R(9, 14, 2, 1, C.y); // ujung pelindung bersayap emas
      R(5, 10, 2, 1, C.c);
      R(3, 11, 2, 2, C.dbr); R(2, 12, 2, 2, C.r); R(0, 14, 2, 2, C.y);
      R(2, 1, 1, 3, C.w); R(1, 2, 3, 1, C.w); // kilau
    }, '#3a1020'),
    ...swordIcons(),
    bow: spr(16, 16, R => { // busur + panah menghadap kanan: tali di kiri (sisi pemain), lengkungan di depan
      R(5, 1, 2, 1, C.br); R(7, 2, 1, 2, C.br); R(8, 4, 1, 8, C.br); R(7, 12, 1, 2, C.br); R(5, 14, 2, 1, C.br); R(7, 5, 1, 6, C.lbr);
      R(4, 2, 1, 12, C.lgr); R(3, 7, 10, 1, C.y); R(12, 6, 1, 3, C.w); R(13, 7, 2, 1, C.w); R(3, 6, 1, 1, C.r); R(3, 8, 1, 1, C.r);
    }),
    // Rare: Busur Megabit. Busur baja, tali serat optik, mata panah biru
    bowM: spr(16, 16, R => {
      R(5, 1, 2, 1, C.lgr); R(7, 2, 1, 2, C.lgr); R(8, 4, 1, 8, C.gr); R(7, 12, 1, 2, C.lgr); R(5, 14, 2, 1, C.lgr); R(7, 5, 1, 6, C.lgr);
      R(5, 0, 1, 1, C.lb); R(5, 15, 1, 1, C.lb); R(9, 6, 1, 3, C.db);
      R(4, 2, 1, 12, C.c); R(3, 7, 10, 1, C.lgr); R(12, 6, 1, 3, C.lb); R(13, 7, 2, 1, C.w); R(3, 6, 1, 1, C.b); R(3, 8, 1, 1, C.b);
    }),
    // Epic: Busur Gigabit. Busur ungu bercahaya, ujung emas, permata merah, panah dialiri data
    bowG: spr(16, 16, R => {
      R(5, 1, 2, 1, C.vio); R(7, 2, 1, 2, C.vio); R(8, 4, 1, 8, C.pu); R(7, 12, 1, 2, C.vio); R(5, 14, 2, 1, C.vio); R(7, 5, 1, 6, C.lvio);
      R(4, 0, 2, 1, C.y); R(4, 15, 2, 1, C.y); R(9, 6, 1, 3, C.r);
      R(4, 2, 1, 12, C.lvio); R(3, 7, 10, 1, C.lgr); R(6, 7, 1, 1, C.w); R(9, 7, 1, 1, C.w);
      R(11, 6, 2, 3, C.lvio); R(12, 7, 1, 1, C.w); R(13, 7, 2, 1, C.w); R(3, 6, 1, 1, C.pu); R(3, 8, 1, 1, C.pu);
    }),
    // Mythic: Busur Terabit. Busur emas bersayap, tali cahaya, panah ber-rune, kilau
    bowT: spr(16, 16, R => {
      R(5, 1, 2, 1, C.y); R(7, 2, 1, 2, C.y); R(8, 4, 1, 8, C.o); R(7, 12, 1, 2, C.y); R(5, 14, 2, 1, C.y); R(7, 5, 1, 6, C.y);
      R(3, 0, 3, 1, C.w); R(3, 1, 1, 1, C.y); R(3, 15, 3, 1, C.w); R(3, 14, 1, 1, C.y); R(9, 6, 1, 3, C.r);
      R(4, 2, 1, 12, C.w); R(3, 7, 10, 1, C.y); R(6, 7, 1, 1, C.r); R(9, 7, 1, 1, C.r);
      R(12, 5, 1, 5, C.y); R(13, 6, 1, 3, C.w); R(14, 7, 2, 1, C.w); R(3, 6, 1, 1, C.c); R(3, 8, 1, 1, C.c);
      R(14, 1, 1, 3, C.w); R(13, 2, 3, 1, C.w); // kilau
    }, '#3a1020'),
    bomb: spr(16, 16, R => { // bom logika dengan sumbu menyala
      R(5, 5, 6, 10, C.dgr); R(4, 6, 8, 8, C.dgr); R(3, 7, 10, 6, C.dgr); R(5, 7, 2, 2, C.gr); R(7, 9, 2, 3, C.o); R(8, 10, 1, 1, C.y);
      R(7, 4, 2, 1, C.lgr); R(8, 2, 1, 2, C.lbr); R(9, 1, 2, 1, C.lbr); R(11, 0, 1, 1, C.y); R(12, 1, 1, 1, C.o); R(10, 0, 1, 1, C.o);
    }),
    shield: spr(16, 16, R => { // perisai bergambar dinding api (firewall)
      R(3, 1, 10, 2, C.g); R(2, 2, 12, 8, C.g); R(3, 10, 10, 2, C.g); R(5, 12, 6, 1, C.g); R(7, 13, 2, 1, C.g); R(3, 2, 10, 1, C.lg);
      R(4, 4, 8, 7, C.r); R(4, 6, 8, 1, C.o); R(4, 8, 8, 1, C.o); R(7, 4, 1, 2, C.o); R(5, 7, 1, 1, C.o); R(10, 7, 1, 1, C.o); R(8, 9, 1, 2, C.o);
    }),
    patch: spr(16, 16, R => { R(6, 2, 4, 2, C.lgr); R(2, 4, 12, 9, C.w); R(2, 11, 12, 2, C.lgr); R(7, 5, 2, 6, C.g); R(5, 7, 6, 2, C.g); }),
    // ---- ikon mata uang ----
    alk: spr(16, 16, R => { // Alkoin: koin perak, huruf A
      coin(R, C.gr, C.lgr, C.w);
      R(7, 5, 2, 1, C.db); R(6, 6, 1, 5, C.db); R(9, 6, 1, 5, C.db); R(7, 8, 2, 1, C.db);
    }),
    btc: spr(16, 16, R => { // Botcoin: koin emas, huruf B bergaris
      coin(R, C.o, C.y, C.w);
      const d = '#a8552e';
      R(7, 4, 1, 1, d); R(9, 4, 1, 1, d); R(7, 11, 1, 1, d); R(9, 11, 1, 1, d);
      R(6, 5, 1, 6, d); R(7, 5, 2, 1, d); R(9, 6, 1, 1, d); R(7, 7, 2, 1, d); R(9, 8, 1, 2, d); R(7, 10, 2, 1, d);
    }),
  };
}
// koin bulat 12px: pinggiran gelap, muka terang, kilau di kiri atas
function coin(R, rim, face, shine) {
  R(5, 2, 6, 1, rim); R(4, 3, 8, 1, rim); R(3, 4, 10, 1, rim); R(2, 5, 12, 6, rim); R(3, 11, 10, 1, rim); R(4, 12, 8, 1, rim); R(5, 13, 6, 1, rim);
  R(5, 3, 6, 1, face); R(4, 4, 8, 1, face); R(3, 5, 10, 6, face); R(4, 11, 8, 1, face); R(5, 12, 6, 1, face);
  R(12, 6, 1, 5, rim); R(11, 11, 1, 1, rim); R(6, 12, 5, 1, rim); // bayangan kanan bawah, biar terlihat tebal
  R(3, 6, 1, 3, shine); R(5, 3, 2, 1, shine); R(4, 4, 1, 1, shine);
}
// ---------------- IKON SKILL (tools) ----------------
// ikon skill tools: "lencana tool" terminal 16x16 (bingkai warna khas tool, latar gelap), simbolnya mewakili fungsi asli tool
function skillIcons() {
  const K = '#101018', BG = '#161a2b', BGH = '#1f2438';
  const badge = (col, colD, fn) => spr(16, 16, R => {
    R(1, 0, 14, 1, K); R(1, 15, 14, 1, K); R(0, 1, 1, 14, K); R(15, 1, 1, 14, K); // outline, sudut membulat
    R(1, 1, 14, 1, col); R(1, 1, 1, 14, col); R(1, 14, 14, 1, colD); R(14, 2, 1, 13, colD); // bingkai
    R(2, 2, 12, 12, BG); R(2, 2, 12, 1, BGH);
    const P = (x, y, c) => { if (x >= 2 && x <= 13 && y >= 2 && y <= 13) R(x, y, 1, 1, c); };
    fn(R, P);
  }, null);
  const ring = (P, cx, cy, r, col, keep = () => true) => { for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) if (Math.abs(Math.hypot(x - cx, y - cy) - r) < .55 && keep(x, y)) P(x, y, col); };
  return {
    ping: badge(C.c, '#2a8a96', (R, P) => { // ICMP echo: titik sinyal dengan gelombang yang memantul
      ring(P, 7.5, 7.5, 5.3, '#2f56b8'); ring(P, 7.5, 7.5, 3.2, C.c);
      R(7, 7, 2, 2, C.w); R(8, 7, 1, 1, C.c);
    }),
    nmap: badge(C.lg, '#38b764', (R, P) => { // mata pemindai dengan crosshair
      R(7, 2, 2, 2, C.lg); R(7, 12, 2, 2, C.lg); R(2, 7, 1, 2, C.lg); R(13, 7, 1, 2, C.lg);
      const eye = [[5, 4, 10], [4, 5, 11], [3, 6, 12], [3, 7, 12], [3, 8, 12], [3, 9, 12], [4, 10, 11], [5, 11, 10]];
      for (const [x0, y, x1] of eye) R(x0, y, x1 - x0 + 1, 1, '#d8e4e8');
      R(5, 4, 6, 1, '#1d6b3a'); R(4, 5, 1, 1, '#1d6b3a'); R(11, 5, 1, 1, '#1d6b3a'); // kelopak
      for (let y = 5; y <= 10; y++) for (let x = 5; x <= 10; x++) { const d = Math.hypot(x - 7.5, y - 7.5); if (d < 2.6) R(x, y, 1, 1, d < 1.2 ? K : d < 2 ? C.g : '#1d6b3a'); }
      R(6, 6, 1, 1, C.w); // kilau
    }),
    netcat: badge(C.lb, C.b, (R, P) => { // dua ujung kabel tersambung + panah dua arah (koneksi TCP mentah)
      R(5, 3, 5, 1, C.c); P(9, 2, C.c); P(10, 3, C.c); P(9, 4, C.c); // panah kanan
      R(6, 12, 5, 1, C.c); P(6, 11, C.c); P(5, 12, C.c); P(6, 13, C.c); // panah kiri
      R(2, 6, 3, 4, C.lgr); R(2, 6, 3, 1, C.w); R(2, 9, 3, 1, C.gr); R(5, 6, 2, 1, C.y); R(5, 9, 2, 1, C.y); // colokan
      R(10, 6, 4, 4, C.gr); R(10, 6, 4, 1, C.lgr); R(10, 7, 1, 1, K); R(10, 8, 1, 1, K); // soket
      P(8, 7, C.w); P(7, 8, C.c); P(9, 8, C.c); // percikan koneksi
    }),
    hydra: badge(C.g, '#1d6b3a', (R, P) => { // tiga kepala naga dari satu badan (brute force paralel)
      const neck = (x0, y0, x1, y1) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); P(x, y, '#1d6b3a'); P(x + 1, y, C.g); } };
      R(2, 11, 3, 3, '#1d6b3a'); R(3, 11, 2, 2, C.g); P(2, 10, C.w); // badan berduri
      neck(3, 11, 6, 5); neck(4, 11, 7, 9); neck(4, 12, 5, 12);
      const head = (x, y) => {
        R(x + 1, y, 3, 1, C.lg); R(x, y + 1, 6, 1, C.g); P(x + 2, y + 1, C.y); P(x + 5, y + 1, C.lg);
        R(x + 1, y + 2, 3, 1, '#1d6b3a'); P(x + 4, y + 2, '#b13e53'); P(x + 5, y + 2, C.w); // rahang terbuka + gigi
        P(x, y, C.w); P(x - 1, y - 1, C.w); // tanduk
      };
      head(7, 3); head(8, 7); head(6, 11);
    }),
    john: badge(C.r, '#7a2234', (R, P) => { // kunci membobol password ***
      for (const x of [3, 7, 11]) { const c = x === 7 ? C.r : C.w; for (const [dx, dy] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) P(x + dx, 3 + dy, c); } // *** (yang merah sudah ketemu)
      for (let y = 7; y <= 12; y++) for (let x = 2; x <= 7; x++) { const d = Math.hypot(x - 4.5, y - 9.5); if (d < 2.8) R(x, y, 1, 1, d < 1.2 ? BG : d < 2 ? C.y : '#b07820'); }
      R(7, 9, 6, 1, C.y); R(7, 10, 6, 1, '#b07820'); R(10, 11, 1, 2, C.y); R(12, 11, 1, 2, C.y); // batang & gigi kunci
      P(3, 8, C.w);
    }),
    wireshark: badge(C.lb, '#29366f', (R, P) => { // sirip hiu di atas aliran paket
      for (let y = 3; y <= 9; y++) { const w = y - 2; R(10 - w, y, w, 1, '#94b0c2'); R(10, y, 1, 1, y < 9 ? '#5d7590' : '#94b0c2'); P(10 - w, y, C.w); }
      R(4, 9, 7, 1, '#5d7590');
      const wv = [11, 10, 10, 11, 12, 12, 11, 10, 10, 11, 12, 12];
      wv.forEach((y, i) => { P(2 + i, y, C.c); if (i % 4 === 1) P(2 + i, 13, C.lb); });
    }),
    hashcat: badge(C.o, '#b13e53', (R, P) => { // kepala kucing bersudut dengan tanda # (cracking hash)
      const o = '#c8622e', ol = C.o, od = '#8a3a1c';
      R(3, 2, 2, 3, o); P(3, 2, ol); R(11, 2, 2, 3, o); P(12, 2, ol); P(4, 3, od); P(11, 3, od);
      R(3, 4, 10, 7, o); R(4, 11, 8, 1, o); R(5, 12, 6, 1, od); R(3, 4, 10, 1, ol); R(3, 10, 1, 1, od); R(12, 10, 1, 1, od);
      R(6, 4, 1, 4, C.w); R(9, 4, 1, 4, C.w); R(5, 5, 6, 1, C.w); R(5, 7, 6, 1, C.w); // #
      R(4, 9, 2, 1, C.y); R(10, 9, 2, 1, C.y); P(5, 9, K); P(10, 9, K); // mata sipit
      P(7, 10, '#b13e53'); P(8, 10, '#b13e53'); P(7, 11, od); P(8, 11, od); // hidung
      P(2, 8, C.w); P(13, 8, C.w); P(2, 9, C.lgr); P(13, 9, C.lgr); // kumis
    }),
    sqlmap: badge(C.y, '#b07820', (R, P) => { // tabung database ditusuk jarum suntik (SQL injection)
      R(3, 5, 7, 8, C.b); R(4, 4, 5, 1, C.lb); R(3, 5, 7, 1, C.lb); R(3, 5, 1, 8, '#29366f'); R(8, 6, 1, 6, C.lb);
      R(3, 8, 7, 1, '#29366f'); R(3, 11, 7, 1, '#29366f'); R(4, 13, 5, 1, '#29366f');
      for (let i = 0; i < 4; i++) { P(10 + i, 5 - i, C.w); P(11 + i, 5 - i, C.lgr); P(11 + i, 6 - i, '#b13e53'); } // tabung suntik
      P(13, 2, C.lgr); P(9, 6, C.lgr); P(8, 7, C.w); P(7, 8, '#b13e53'); P(6, 9, '#b13e53'); // jarum & cairan masuk
    }),
    'aircrack-ng': badge(C.c, '#2a8a96', (R, P) => { // sinyal WiFi retak tersambar petir
      const crack = [[9, 2], [9, 3], [8, 4], [8, 5], [9, 6], [9, 7], [8, 8], [8, 9]];
      const safe = (x, y) => !crack.some(([cx, cy]) => cx === x && Math.abs(cy - y) <= 0) && y <= 11;
      ring(P, 7.5, 12, 7.4, '#2f56b8', safe); ring(P, 7.5, 12, 5.2, C.lb, safe); ring(P, 7.5, 12, 3, C.c, safe);
      R(7, 11, 2, 2, C.w);
      for (const [x, y] of crack) P(x, y, C.r); P(10, 3, C.y); P(7, 5, C.y);
    }),
    metasploit: badge(C.r, '#7a2234', (R, P) => { // perisai ditembus petir merah (exploit + payload)
      const sh = [[4, 3, 11], [3, 4, 12], [3, 5, 12], [3, 6, 12], [3, 7, 12], [3, 8, 12], [4, 9, 11], [5, 10, 10], [6, 11, 9], [7, 12, 8]];
      for (const [x0, y, x1] of sh) { R(x0, y, x1 - x0 + 1, 1, '#2e3450'); P(x0, y, C.lgr); P(x1, y, C.gr); }
      R(4, 3, 8, 1, C.lgr);
      const bolt = [[10, 2], [9, 3], [9, 4], [8, 4], [8, 5], [7, 6], [8, 6], [9, 6], [8, 7], [8, 8], [7, 9], [7, 10], [6, 11], [6, 12]];
      for (const [x, y] of bolt) { P(x - 1, y, C.r); P(x, y, C.y); }
      P(10, 2, C.w);
    }),
  };
}
function makeGlow(col, rad) {
  const c = mkCanvas(rad * 2, rad * 2), g = c.getContext('2d');
  const [r, gg, b] = hexRGB(col);
  const gr = g.createRadialGradient(rad, rad, 0, rad, rad, rad);
  gr.addColorStop(0, `rgba(${r},${gg},${b},.55)`); gr.addColorStop(.4, `rgba(${r},${gg},${b},.18)`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, rad * 2, rad * 2); return c;
}

// ---------------- TILE ----------------
function tileC(seed, fn) {
  const c = mkCanvas(16, 16), g = c.getContext('2d'), r = rng(seed);
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  fn(R, r); return c;
}
function speck(R, r, n, cols) { for (let i = 0; i < n; i++) R(r() * 16 | 0, r() * 16 | 0, 1, 1, cols[r() * cols.length | 0]); }

const TILE_DRAW = {
  GRASS_V: (R, r) => { R(0, 0, 16, 16, '#3e8948'); speck(R, r, 22, ['#347a3d', '#4b9c52']);
    if (r() < .35) { const x = 2 + (r() * 9 | 0), y = 2 + (r() * 9 | 0); R(x, y, 4, 1, '#52b05a'); R(x + 3, y, 1, 3, '#52b05a'); R(x + 3, y + 3, 1, 1, C.lg); } },
  GRASS_P: (R, r) => { R(0, 0, 16, 16, '#4fa84a'); speck(R, r, 20, ['#45973f', '#5cbb55']); for (let i = 0; i < 4; i++) R(r() * 15 | 0, r() * 14 | 0, 1, 2, '#69c95e'); },
  TALL: (R, r) => { TILE_DRAW.GRASS_P(R, r); for (let i = 0; i < 3; i++) { const x = r() * 12 | 0, y = r() * 11 | 0; R(x, y + 2, 1, 3, '#2f7a3a'); R(x + 1, y, 1, 5, '#3c8f43'); R(x + 2, y + 1, 1, 4, '#7be06a'); } },
  FLOWER: (R, r) => { TILE_DRAW.GRASS_P(R, r); const cs = ['#ff8fb0', C.y, C.c, C.w];
    for (let i = 0; i < 3; i++) { const x = 1 + (r() * 13 | 0), y = 1 + (r() * 13 | 0), col = cs[r() * 4 | 0];
      R(x, y - 1, 1, 1, col); R(x - 1, y, 1, 1, col); R(x + 1, y, 1, 1, col); R(x, y + 1, 1, 1, col); R(x, y, 1, 1, '#fff7d0'); } },
  PATH_V: (R, r) => { R(0, 0, 16, 16, '#7f8a99');
    for (let row = 0; row < 4; row++) { R(0, row * 4, 16, 1, '#666f7d'); for (let bx = row % 2 ? 4 : 0; bx < 16; bx += 8) R(bx, row * 4, 1, 4, '#666f7d'); }
    speck(R, r, 8, ['#8f9aa8', '#737e8c']); },
  PLAZA: (R, r) => { for (let i = 0; i < 4; i++) R((i % 2) * 8, (i >> 1) * 8, 8, 8, (i === 0 || i === 3) ? '#aab5c4' : '#98a4b4');
    R(0, 0, 16, 1, '#7f8a99'); R(0, 8, 16, 1, '#7f8a99'); R(0, 0, 1, 16, '#7f8a99'); R(8, 0, 1, 16, '#7f8a99'); speck(R, r, 5, ['#b9c3d0']); },
  DIRT: (R, r) => { R(0, 0, 16, 16, '#a8714e'); speck(R, r, 25, ['#966343', '#b98160']); for (let i = 0; i < 2; i++) R(r() * 14 | 0, r() * 15 | 0, 2, 1, '#c9a080'); },
  CFLOOR: (R, r) => { R(0, 0, 16, 16, '#2e2440'); speck(R, r, 25, ['#382c4e', '#261e36']); if (r() < .35) R(r() * 16 | 0, r() * 16 | 0, 1, 1, C.vio); },
  CPATH: (R, r) => { R(0, 0, 16, 16, '#43365c'); speck(R, r, 18, ['#4d3f68', '#3b304f']); },
  CWALL: (R, r) => { R(0, 0, 16, 16, '#1c1428'); speck(R, r, 20, ['#271d38', '#150f1f']); },
  CWALL_F: (R, r) => { R(0, 0, 16, 16, '#4a3566'); R(0, 0, 16, 2, '#5c4580'); R(0, 6, 16, 1, '#3b2a52'); R(0, 11, 16, 1, '#3b2a52');
    speck(R, r, 10, ['#55407a', '#3f2d58']); if (r() < .6) { const x = r() * 14 | 0, y = 3 + (r() * 8 | 0); R(x, y, 1, 2, C.vio); R(x + 1, y, 1, 1, C.lvio); } R(0, 15, 16, 1, '#251a36'); },
  MUD: (R, r) => { R(0, 0, 16, 16, '#3f4a2e'); speck(R, r, 25, ['#4a5736', '#343e26']); if (r() < .4) { const x = r() * 13 | 0, y = r() * 13 | 0; R(x, y, 2, 2, '#566b3e'); R(x, y, 1, 1, '#6b8250'); } },
  BOARD: (R, r) => { for (let i = 0; i < 4; i++) { const y = i * 4; R(0, y, 16, 4, i % 2 ? '#8a5a3a' : '#7d5034'); R(0, y, 16, 1, '#5c3a24'); R(2, y + 2, 1, 1, '#3a2416'); R(13, y + 2, 1, 1, '#3a2416'); R(r() * 14 | 0, y + 1, 1, 3, '#5c3a24'); } },
  METAL: (R, r) => { R(0, 0, 16, 16, '#2e3244'); R(0, 0, 16, 1, '#3e4359'); R(0, 0, 1, 16, '#3e4359'); R(15, 0, 1, 16, '#22252f'); R(0, 15, 16, 1, '#22252f');
    for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) R(x, y, 1, 1, C.gr);
    if (r() < .35) { R(4, 8, 8, 1, '#7a2a3a'); R(11, 8, 1, 4, '#7a2a3a'); R(11, 11, 1, 1, C.o); } },
  MPATH: (R, r) => { R(0, 0, 16, 16, '#464b62'); R(0, 0, 16, 1, '#565c75'); R(0, 0, 1, 16, '#565c75'); R(3, 3, 10, 10, '#4c5269'); speck(R, r, 4, ['#5a6080']); },
  BRIDGE: (R, r) => { for (let i = 0; i < 4; i++) { const y = i * 4; R(0, y, 16, 4, i % 2 ? '#9b6a44' : '#8a5a3a'); R(0, y, 16, 1, '#5c3a24'); R(1, y + 2, 1, 1, '#3a2416'); R(14, y + 2, 1, 1, '#3a2416'); } R(0, 0, 1, 16, C.c); R(15, 0, 1, 16, C.c); },

  // ---- dungeon: 0 Terowongan Kabel, 1 Tambang Hash, 2 Saluran Database, 3 Inti Kernel ----
  DFLOOR0: (R, r) => { R(0, 0, 16, 16, '#5a4636'); speck(R, r, 24, ['#4f3d2f', '#665040']); if (r() < .3) { const y = r() * 14 | 0; R(0, y, 16, 1, '#3d4a5c'); R(r() * 15 | 0, y, 1, 1, C.c); } if (r() < .25) R(r() * 14 | 0, r() * 14 | 0, 2, 2, '#4a3a2c'); },
  DFLOOR1: (R, r) => { R(0, 0, 16, 16, '#241c34'); speck(R, r, 26, ['#2e2442', '#1c1529']); if (r() < .45) { const x = r() * 14 | 0, y = r() * 14 | 0; R(x, y, 2, 1, C.vio); R(x, y, 1, 1, C.lvio); } },
  DFLOOR2: (R, r) => { R(0, 0, 16, 16, '#33433a'); for (let y = 0; y < 16; y += 4) { R(0, y, 16, 1, '#26322b'); for (let x = (y / 4) % 2 ? 4 : 0; x < 16; x += 8) R(x, y, 1, 4, '#26322b'); }
    speck(R, r, 8, ['#3e5146', '#2c3a32']); if (r() < .35) { const x = r() * 12 | 0, y = r() * 13 | 0; R(x, y, 4, 2, '#3f5a3a'); R(x + 1, y, 2, 1, '#5a8a4a'); } },
  DFLOOR3: (R, r) => { R(0, 0, 16, 16, '#262a3a'); R(0, 0, 16, 1, '#333850'); R(0, 0, 1, 16, '#333850'); R(15, 0, 1, 16, '#1b1e2a'); R(0, 15, 16, 1, '#1b1e2a');
    if (r() < .5) { const y = 3 + (r() * 9 | 0); R(2, y, 12, 1, '#5a1e2c'); R(r() < .5 ? 2 : 13, y, 1, 1, C.o); } speck(R, r, 4, ['#30354a']); },
  DWALL0: (R, r) => { R(0, 0, 16, 16, '#2a2018'); speck(R, r, 18, ['#33281e', '#211912']); },
  DWALL1: (R, r) => { R(0, 0, 16, 16, '#160f22'); speck(R, r, 18, ['#1f1630', '#100a19']); },
  DWALL2: (R, r) => { R(0, 0, 16, 16, '#1a2620'); speck(R, r, 18, ['#22302a', '#141d18']); },
  DWALL3: (R, r) => { R(0, 0, 16, 16, '#1b1e2a'); R(0, 8, 16, 1, '#242838'); R(8, 0, 1, 16, '#242838'); },
  DWALL0_F: (R, r) => { R(0, 0, 16, 16, '#6b5440'); R(0, 0, 16, 2, '#7d6450'); speck(R, r, 14, ['#5e4a38', '#7a604a']); R(0, 8, 16, 2, '#2d3a4c'); R(0, 8, 16, 1, '#3d4a5c');
    if (r() < .7) R(2 + (r() * 12 | 0), 8, 2, 1, r() < .5 ? C.c : C.lg); R(0, 15, 16, 1, '#3a2c20'); },
  DWALL1_F: (R, r) => { R(0, 0, 16, 16, '#3d2c58'); R(0, 0, 16, 2, '#4d3a6e'); R(0, 7, 16, 1, '#2e2044'); R(0, 12, 16, 1, '#2e2044'); speck(R, r, 10, ['#46345f', '#33254a']);
    for (let i = 0; i < 2; i++) if (r() < .7) { const x = r() * 14 | 0, y = 2 + (r() * 9 | 0), c = r() < .5; R(x, y, 2, 3, c ? C.vio : C.lb); R(x, y, 1, 1, c ? C.lvio : C.c); } R(0, 15, 16, 1, '#1c1428'); },
  DWALL2_F: (R, r) => { R(0, 0, 16, 16, '#3b4a40'); R(0, 0, 16, 2, '#4a5c50'); for (let y = 2; y < 16; y += 4) { R(0, y, 16, 1, '#2a362f'); for (let x = (y >> 2) % 2 ? 4 : 0; x < 16; x += 8) R(x, y, 1, 4, '#2a362f'); }
    if (r() < .6) { const x = r() * 15 | 0; R(x, 2, 1, 6 + (r() * 6 | 0), '#5a8a4a'); } R(0, 15, 16, 1, '#1f2a24'); },
  DWALL3_F: (R, r) => { R(0, 0, 16, 16, '#3a3f55'); R(0, 0, 16, 2, '#4f556e'); R(7, 2, 1, 14, '#2e3244'); R(3, 6, 2, 1, C.r); R(11, 6, 2, 1, r() < .5 ? C.o : C.y);
    R(2, 10, 4, 3, '#2e3244'); R(3, 11, 2, 1, C.lg); R(0, 15, 16, 1, '#22252f'); },
  DVOID: (R, r) => { R(0, 0, 16, 16, '#07050c'); if (r() < .2) R(r() * 16 | 0, r() * 16 | 0, 1, 1, '#120e1c'); },
  DPIT: (R, r) => { R(0, 0, 16, 16, '#05030a'); R(0, 0, 16, 2, '#1c1428'); speck(R, r, 5, ['#2e2440']); if (r() < .5) R(r() * 16 | 0, 4 + (r() * 11 | 0), 1, 1, C.vio); },
  CWALL2: (R, r) => { R(0, 0, 16, 16, '#1f2233'); R(0, 8, 16, 1, '#2b2f44'); R(8, 0, 1, 16, '#2b2f44'); },
  CWALL2_F: (R, r) => { R(0, 0, 16, 16, '#3a3f55'); R(0, 0, 16, 2, '#4f556e'); R(7, 2, 1, 14, '#2e3244'); R(3, 6, 2, 1, C.r); R(11, 6, 2, 1, C.o); R(0, 15, 16, 1, '#22252f'); },
};
// Tile animasi: fungsi (R, rng, frame)
const ANIM_DRAW = {
  STREAM: (R, r, f) => { R(0, 0, 16, 16, '#10284f'); R(0, 0, 16, 1, '#173866');
    for (let i = 0; i < 10; i++) { const x = r() * 16 | 0, y = r() * 16 | 0, cl = [C.c, C.lb, '#2a6fb5'][r() * 3 | 0];
      R((x + f * 2) % 16, (y + f * 4) % 16, r() < .5 ? 2 : 1, 1, cl); } },
  SWATER: (R, r, f) => { R(0, 0, 16, 16, '#22403a');
    for (let i = 0; i < 4; i++) { const x = r() * 16 | 0, y = r() * 16 | 0; R((x + f) % 16, y, 3, 1, '#2f5a4e'); }
    const gx = r() * 16 | 0, gy = r() * 16 | 0; if (f % 2) R(gx, gy, 1, 1, '#5a8a4a'); },
  FIRE: (R, r, f) => { R(0, 0, 16, 16, '#4a0d1c'); for (let i = 0; i < 16; i += 4) { R(i, 0, 1, 16, '#6a1428'); R(0, i, 16, 1, '#6a1428'); }
    const q = rng(f * 77 + 5); for (let i = 0; i < 10; i++) R(q() * 16 | 0, q() * 16 | 0, 1, 1, [C.o, C.y, C.r][q() * 3 | 0]); },
  GATE: (R, r, f) => { R(0, 0, 16, 16, C.k); for (let b = 0; b < 4; b++) { const x = 1 + b * 4; R(x, 0, 2, 16, C.r); R(x, (f * 4 + b * 3) % 16, 2, 4, C.o); } R(0, 0, 16, 2, C.dgr); },
};

// ---------------- ARMOR (ikon + palet karakter) ----------------
// Palet tiap set: d gelap · m utama · l terang · h kilau · v visor · a/a2 aksen lambang · plume jambul helm (Epic ke atas)
const ARMOR_PAL = {
  av: { d: '#29366f', m: '#3b5dc9', l: '#41a6f6', h: '#73eff7', v: '#73eff7', a: C.g, a2: '#1f5a3a' },
  enc: { d: '#333c57', m: '#566c86', l: '#94b0c2', h: '#f4f4f4', v: '#41a6f6', a: C.y, a2: '#b07820' },
  hon: { d: '#8a3c1c', m: '#ef7d57', l: '#ffcd75', h: '#fff1b0', v: '#ffcd75', a: '#ffcd75', a2: '#b07820', plume: C.r },
  qt: { d: '#2a0d40', m: '#7a3fb8', l: '#b88cf0', h: '#e6d4ff', v: '#73eff7', a: C.y, a2: '#ef7d57', plume: '#ffcd75', glow: true },
};
// lambang 3x3 / 4x4 tiap set (dipakai di ikon dan di dada karakter)
const ARMOR_EMB = {
  av: (R, x, y) => { R(x, y, 2, 2, C.g); R(x, y + 1, 1, 1, C.lg); R(x + 1, y, 1, 1, C.w); }, // centang hijau
  enc: (R, x, y) => { R(x, y, 2, 2, C.y); R(x, y, 2, 1, '#94b0c2'); R(x + 1, y + 1, 1, 1, C.k); }, // gembok
  hon: (R, x, y) => { R(x, y, 2, 2, C.y); R(x + 1, y + 1, 1, 1, '#b07820'); }, // sel madu
  qt: (R, x, y) => { R(x, y, 2, 2, C.c); R(x, y, 1, 1, C.w); R(x + 1, y + 1, 1, 1, C.y); }, // inti atom
};
const ARMOR_EMB_BIG = {
  av: (R, x, y) => { R(x, y, 4, 4, '#1f5a3a'); R(x, y + 1, 1, 1, C.lg); R(x + 1, y + 2, 1, 1, C.lg); R(x + 2, y + 1, 1, 1, C.lg); R(x + 3, y, 1, 1, C.lg); },
  enc: (R, x, y) => { R(x + 1, y, 2, 1, '#f4f4f4'); R(x, y + 1, 1, 1, '#f4f4f4'); R(x + 3, y + 1, 1, 1, '#f4f4f4'); R(x, y + 2, 4, 2, C.y); R(x + 1, y + 2, 2, 1, '#fff1b0'); R(x + 2, y + 3, 1, 1, C.k); },
  hon: (R, x, y) => { R(x + 1, y, 2, 1, C.y); R(x, y + 1, 4, 2, C.y); R(x + 1, y + 3, 2, 1, C.y); R(x + 1, y + 1, 2, 2, '#b07820'); R(x + 1, y + 1, 1, 1, '#fff1b0'); },
  qt: (R, x, y) => { R(x, y, 1, 1, C.y); R(x + 3, y, 1, 1, C.y); R(x, y + 3, 1, 1, C.y); R(x + 3, y + 3, 1, 1, C.y); R(x + 1, y + 1, 2, 2, C.c); R(x + 1, y + 1, 1, 1, C.w); R(x + 2, y, 1, 1, '#ef7d57'); R(x + 1, y + 3, 1, 1, '#ef7d57'); },
};
const ARMOR_CAPE = { av: ramp5('#1f8a5a'), enc: ramp5('#3a4a7a'), hon: ramp5('#b13e53'), qt: ['#1c0a3a', '#3a1a7a', '#5a3ac8', '#41a6f6', '#a8f8ff'] };
for (const k in ARMOR_PAL) { ARMOR_PAL[k].id = k; ARMOR_PAL[k].emb = ARMOR_EMB[k]; ARMOR_PAL[k].cape = ARMOR_CAPE[k]; }
const twinkle = R => { R(13, 0, 1, 3, C.w); R(12, 1, 3, 1, C.w); }; // kilau Mythic
// helm ksatria: kubah berkilau, jambul tengah, pelindung pipi, celah visor bercahaya
function helmIcon(P) {
  return spr(16, 16, R => {
    R(5, 1, 6, 1, P.m); R(4, 2, 8, 1, P.m); R(3, 3, 10, 8, P.m); R(4, 11, 8, 1, P.d);
    R(3, 10, 3, 3, P.d); R(10, 10, 3, 3, P.d); R(3, 10, 2, 1, P.m); R(11, 10, 2, 1, P.m); // pelindung pipi
    R(12, 3, 1, 7, P.d); R(11, 4, 1, 3, P.d); // bayangan kanan
    R(4, 3, 1, 4, P.l); R(5, 2, 2, 1, P.l); R(4, 2, 1, 1, P.h); R(5, 3, 1, 2, P.h); // kilau kiri atas
    R(7, 1, 2, 6, P.l); R(7, 1, 2, 1, P.h); // jambul logam
    R(4, 7, 8, 2, P.d); R(5, 8, 2, 1, P.v); R(9, 8, 2, 1, P.v); R(7, 9, 2, 2, P.d); // visor
    if (P.plume) { R(6, 0, 4, 1, P.plume); R(9, 1, 3, 1, P.plume); R(11, 2, 2, 1, P.plume); }
    if (P.glow) twinkle(R);
  });
}
// zirah badan: bahu (pauldron) besar, pelat dada, sabuk, lambang set di dada
function bodyIcon(P, k) {
  return spr(16, 16, R => {
    R(4, 2, 8, 11, P.m); R(5, 13, 6, 1, P.d); R(5, 2, 6, 1, P.d); R(6, 3, 4, 1, P.d); // badan + kerah
    R(1, 3, 4, 4, P.m); R(11, 3, 4, 4, P.m); R(1, 3, 4, 1, P.l); R(11, 3, 4, 1, P.l); R(1, 3, 1, 1, P.h); R(11, 3, 1, 1, P.h);
    R(1, 6, 4, 1, P.d); R(11, 6, 4, 1, P.d); R(2, 7, 2, 2, P.d); R(12, 7, 2, 2, P.d); // tepi bahu + lengan
    R(4, 7, 1, 4, P.l); R(5, 7, 1, 2, P.h); R(11, 7, 1, 6, P.d); // kilau kiri, bayangan kanan
    R(4, 11, 8, 1, P.d); R(7, 11, 2, 1, P.a); // sabuk + gesper
    ARMOR_EMB_BIG[k](R, 6, 6);
    if (P.glow) twinkle(R);
  });
}
// celana zirah: sabuk, dua kaki berlapis, pelindung lutut, sepatu besi
function legsIcon(P) {
  return spr(16, 16, R => {
    R(3, 1, 10, 2, P.d); R(4, 1, 8, 1, P.m); R(7, 1, 2, 2, P.a); // sabuk + gesper
    R(3, 3, 4, 10, P.m); R(9, 3, 4, 10, P.m); R(7, 3, 2, 2, P.m);
    R(3, 3, 1, 5, P.l); R(9, 3, 1, 5, P.l); R(6, 4, 1, 9, P.d); R(12, 4, 1, 9, P.d); // kilau & bayangan
    R(3, 7, 4, 2, P.l); R(9, 7, 4, 2, P.l); R(4, 7, 2, 1, P.h); R(10, 7, 2, 1, P.h); R(3, 9, 4, 1, P.d); R(9, 9, 4, 1, P.d); // lutut
    R(2, 13, 5, 2, P.d); R(9, 13, 5, 2, P.d); R(2, 13, 4, 1, P.m); R(10, 13, 4, 1, P.m); // sepatu besi
    if (P.glow) twinkle(R);
  });
}
// perisai heater: bingkai terang, muka dibelah dua warna, lambang di tengah
function shieldIcon(P, emb) {
  return spr(16, 16, R => {
    R(2, 1, 12, 8, P.l); R(3, 9, 10, 2, P.l); R(4, 11, 8, 1, P.l); R(5, 12, 6, 1, P.l); R(6, 13, 4, 1, P.l); R(7, 14, 2, 1, P.l);
    R(3, 2, 10, 7, P.m); R(4, 9, 8, 2, P.m); R(5, 11, 6, 1, P.m); R(6, 12, 4, 1, P.m); R(7, 13, 2, 1, P.m);
    R(8, 2, 5, 7, P.d); R(8, 9, 4, 2, P.d); R(8, 11, 3, 1, P.d); R(8, 12, 2, 1, P.d); // belahan gelap kanan
    R(2, 1, 12, 1, P.h); R(3, 2, 1, 4, P.h); // kilau tepi
    emb(R, 6, 5);
    if (P.glow) twinkle(R);
  });
}
const SANDBOX_EMB = (R, x, y) => { R(x, y, 4, 4, '#b07a4a'); R(x + 1, y + 1, 2, 2, C.y); R(x + 1, y + 2, 1, 1, C.r); R(x + 2, y + 1, 1, 1, C.r); };
function armorIcons(o) {
  for (const k in ARMOR_PAL) {
    const P = ARMOR_PAL[k]; if (P.helm) continue; // ikon armor berfragmen dibuat fragIkon()
    o['arm_' + k + '_helm'] = helmIcon(P); o['arm_' + k + '_badan'] = bodyIcon(P, k); o['arm_' + k + '_celana'] = legsIcon(P);
    o['arm_' + k + '_shield'] = shieldIcon(P, k === 'av' ? SANDBOX_EMB : ARMOR_EMB_BIG[k]);
  }
  return o;
}
// frame karakter untuk kombinasi armor tertentu (di-cache per kombinasi)
const LOOK_CACHE = {};
function playerLook(helm, body, legs) {
  const key = (helm || '-') + '|' + (body || '-') + '|' + (legs || '-');
  if (LOOK_CACHE[key]) return LOOK_CACHE[key];
  const look = { helm: helm && ARMOR_PAL[helm], body: body && ARMOR_PAL[body], legs: legs && ARMOR_PAL[legs] }, o = {};
  for (const d of ['down', 'up', 'side']) o[d] = FRAMES.map((_, s) => playerFrame(d, s, look));
  o.right = o.side; o.left = o.side.map(flipH);
  return LOOK_CACHE[key] = o;
}

const SPR = {};
const TIMG = {};
function buildSprites() {
  SPR.player = {};
  for (const d of ['down', 'up', 'side']) SPR.player[d] = FRAMES.map((_, s) => playerFrame(d, s));
  SPR.player.right = SPR.player.side;
  SPR.player.left = SPR.player.side.map(flipH);

  // semua frame NPC (0-1 diam, 2-5 jalan, 6-7 menyerang); SPR.npc = frame diam untuk potret & cutscene
  SPR.npcF = {
    sensei: person({ coat: ramp5('#6a2f7a'), trim: C.y, robe: true, bald: RP.steel, beard: ['#7a86a0', '#a8b8cc', '#d8e4ec', '#f4f4f4', '#ffffff'], band: C.r, staff: true, brow: '#e8f0f4' }),
    proxy: person({ coat: ramp5(C.o), pants: ramp5(C.dbr), hair: ramp5(C.dbr), hat: ramp5(C.gr), scarf: ramp5(C.g), boot: RP.wood, cape: ramp5(C.br), belt: C.dbr }),
    ani: person({ coat: ramp5(C.dg), pants: RP.pants, hair: ramp5('#3a3050'), long: true, glasses: true, cape: ramp5('#4cb8c8') }),
    bit: person({ coat: ramp5(C.r), pants: ramp5(C.db), hair: ramp5(C.br), scarf: ramp5(C.y), boot: RP.wood }),
    byte: person({ coat: ramp5(C.b), pants: RP.pants, hair: ramp5('#e8b050'), belt: C.w, eye: C.b }),
    john: person({ coat: ramp5('#3c3a5e'), pants: RP.pants, boot: RP.glove, glove: ramp5('#f4f4f4'), hair: ramp5(C.dbr), tophat: ramp5('#4a3a68'), scarf: ramp5(C.r), cape: ramp5('#3a2050'), mustache: C.dbr, monocle: true }),
    author: [authorReal()],
  };
  SPR.npc = {}; for (const k in SPR.npcF) SPR.npc[k] = SPR.npcF[k][0];
  { let i = 0; const fill = () => { kaliSpr(i < KALI_N ? 'r' : 'R', i % KALI_N, true); if (++i < KALI_N * 2) setTimeout(fill, 40); }; setTimeout(fill, 600); } // naga dicicil di latar belakang supaya game cepat terbuka
  SPR.badge = { kali: kaliBadge() };
  SPR.hydra = [hydraHead(false), hydraHead(true)];

  const mk = fn => { const a = [0, 1, 2, 3].map(fn); return { r: a, l: a.map(flipH) }; };
  SPR.mon = { slime: mk(slime), worm: mk(worm), bug: mk(bug), shade: mk(shade), frog: mk(frog), trojan: mk(trojan), golem: mk(golem), sniper: mk(sniper), witch: mk(witch), warden: mk(warden),
    wormking: mk(wormking), crystalroot: mk(crystalroot), phishqueen: mk(phishqueen), ransomlord: mk(ransomlord), author: mk(f => authorBoss(f >> 1)) };
  SPR.monW = {};
  for (const k in SPR.mon) SPR.monW[k] = { r: SPR.mon[k].r.map(whiteOf), l: SPR.mon[k].l.map(whiteOf) };
  SPR.item = armorIcons(itemIcons());
  SPR.skill = skillIcons();

  SPR.box = {};
  for (const k in LOCK_COL) SPR.box[k] = [boxSpr(LOCK_COL[k], false), boxSpr(LOCK_COL[k], true)];

  SPR.obj = {
    deadtree: [0, 1, 2].map(deadtree), crystal: [crystal(0), crystal(1)], pillar: [pillar()], rock: [0, 1, 2].map(rock),
    house: [house(C.b, C.db), house(C.r, '#7a2234'), house(C.g, C.dg), house(C.pu, '#3a1840'), house(C.o, C.r)],
    fountain: [0, 1, 2, 3].map(fountain), kiosk: [kiosk()], sign: [sign()],
    stairup: [0, 1, 2, 3].map(stairup), spool: [spool()], barrel: [barrel()],
  };
  SPR.tree = [0, 1, 2, 3].map(tree);
  SPR.deco = decoSprites();
  SPR.gate = [0, 1, 2, 3].map(dgate);
  SPR.torch = [0, 1, 2, 3].map(v => [0, 1, 2, 3].map(f => torch(v, f)));
  SPR.wall = wallDecos();
  SPR.chest = [chestSpr(false), chestSpr(true)];
  SPR.epic = [0, 1, 2].map(epicSpr);
  SPR.glow = { vio: makeGlow(C.vio, 22), cyan: makeGlow(C.c, 28), red: makeGlow(C.r, 18), green: makeGlow(C.lg, 18), yel: makeGlow(C.y, 16), blue: makeGlow(C.lb, 22), big: makeGlow(C.lvio, 40), dragon: makeGlow(C.lb, 54), lava: makeGlow(C.o, 30) };
}

function buildTiles() {
  const order = Object.keys(T);
  for (const name of order) {
    const id = T[name];
    if (ANIM_DRAW[name]) {
      TIMG[id] = [0, 1, 2, 3].map(f => tileC(1000 + id * 31, (R, r) => ANIM_DRAW[name](R, r, f)));
    } else if (TILE_DRAW[name]) {
      TIMG[id] = [0, 1, 2, 3].map(v => tileC(id * 131 + v * 17 + 3, TILE_DRAW[name]));
    }
  }
  TIMG.CWALL_F = [0, 1, 2, 3].map(v => tileC(900 + v, TILE_DRAW.CWALL_F));
  TIMG.CWALL2_F = [0, 1, 2, 3].map(v => tileC(950 + v, TILE_DRAW.CWALL2_F));
  for (const k of ['DWALL0_F', 'DWALL1_F', 'DWALL2_F', 'DWALL3_F', 'DVOID']) TIMG[k] = [0, 1, 2, 3].map(v => tileC(1500 + k.length * 7 + k.charCodeAt(5) * 13 + v, TILE_DRAW[k]));
}
