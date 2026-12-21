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

// ---------------- PLAYER ----------------
function playerFrame(dir, step) {
  return spr(16, 16, R => {
    const hood = C.dgr, hoodL = C.gr, coat = C.db, coatL = C.b, pants = '#262b44', boot = C.pu;
    if (dir === 'side') {
      if (step === 1) { R(4, 12, 3, 2, pants); R(9, 12, 3, 2, pants); R(3, 14, 3, 1, boot); R(10, 14, 3, 1, boot); }
      else if (step === 2) { R(6, 12, 4, 2, pants); R(6, 14, 2, 1, boot); R(8, 14, 3, 1, boot); }
      else { R(6, 12, 2, 2, pants); R(8, 12, 2, 2, pants); R(6, 14, 2, 1, boot); R(8, 14, 3, 1, boot); }
      R(5, 8, 6, 4, coat); R(5, 8, 6, 1, coatL);
      R(4, 2, 7, 6, hood); R(5, 1, 5, 1, hoodL); R(5, 2, 5, 1, hoodL); R(3, 3, 1, 4, hood);
      R(8, 4, 4, 4, C.skin); R(8, 4, 4, 1, C.skinD); R(9, 5, 3, 1, C.g); R(10, 5, 1, 1, C.lg);
      if (step === 1) { R(9, 9, 2, 2, coatL); R(10, 11, 1, 1, C.skin); }
      else if (step === 2) { R(5, 9, 2, 2, coatL); R(5, 11, 1, 1, C.skin); }
      else { R(7, 9, 2, 3, coatL); R(7, 12, 1, 1, C.skin); }
    } else {
      const la = step === 1 ? 1 : 0, lb = step === 2 ? 1 : 0;
      R(5, 12, 2, 2 - la, pants); R(5, 14 - la, 2, 1, boot);
      R(9, 12, 2, 2 - lb, pants); R(9, 14 - lb, 2, 1, boot);
      R(4, 8, 8, 4, coat); R(5, 8, 6, 1, coatL);
      R(3, 9, 1, 3, coat); R(12, 9, 1, 3, coat); R(3, 12, 1, 1, C.skin); R(12, 12, 1, 1, C.skin);
      R(4, 2, 8, 6, hood); R(5, 1, 6, 1, hoodL); R(3, 3, 1, 4, hood); R(12, 3, 1, 4, hood); R(5, 2, 6, 1, hoodL);
      if (dir === 'down') {
        R(5, 4, 6, 4, C.skin); R(5, 4, 6, 1, C.skinD); R(5, 5, 6, 1, C.g); R(6, 5, 2, 1, C.lg);
        R(6, 8, 1, 2, C.w); R(9, 8, 1, 2, C.w); R(8, 9, 1, 3, C.c);
      } else {
        R(5, 7, 6, 1, hood); R(6, 3, 4, 1, hoodL); R(7, 9, 2, 2, C.lg);
      }
    }
  });
}

// ---------------- NPC ----------------
function person(o) {
  return spr(16, 16, R => {
    const sk = o.skin || C.skin;
    if (o.robe) {
      R(4, 8, 8, 7, o.shirt); R(3, 9, 1, 4, o.shirt); R(12, 9, 1, 4, o.shirt);
      R(4, 14, 8, 1, o.trim || C.y); R(7, 8, 2, 7, o.trim || C.y);
      R(3, 13, 1, 1, sk); R(12, 13, 1, 1, sk);
    } else {
      R(5, 13, 2, 2, o.pants); R(9, 13, 2, 2, o.pants);
      R(4, 8, 8, 5, o.shirt); R(3, 9, 1, 3, o.shirt); R(12, 9, 1, 3, o.shirt);
      R(5, 8, 6, 1, o.shirtL || o.shirt);
      R(3, 12, 1, 1, sk); R(12, 12, 1, 1, sk);
    }
    R(5, 2, 6, 6, sk); R(5, 7, 6, 1, C.skinD);
    R(6, 5, 1, 1, C.k); R(9, 5, 1, 1, C.k);
    if (o.hair) { R(5, 1, 6, 2, o.hair); R(4, 2, 1, 4, o.hair); R(11, 2, 1, 4, o.hair); if (o.long) { R(4, 6, 1, 4, o.hair); R(11, 6, 1, 4, o.hair); } }
    if (o.side) { R(4, 3, 1, 3, o.side); R(11, 3, 1, 3, o.side); }
    if (o.band) R(5, 3, 6, 1, o.band);
    if (o.beard) { R(5, 6, 6, 2, o.beard); R(6, 8, 4, 3, o.beard); R(7, 11, 2, 1, o.beard); }
    if (o.hat) { R(5, 1, 6, 2, o.hat); R(3, 3, 10, 1, o.hat); }
    if (o.glasses) { R(5, 5, 2, 1, C.c); R(9, 5, 2, 1, C.c); }
    if (o.staff) { R(13, 4, 1, 11, C.br); R(12, 1, 3, 3, C.c); R(13, 2, 1, 1, C.w); }
    if (o.tophat) { R(5, 0, 6, 3, o.tophat); R(5, 2, 6, 1, C.r); R(3, 3, 10, 1, o.tophat); }
    if (o.scarf) { R(4, 8, 8, 1, o.scarf); R(9, 9, 2, 3, o.scarf); }
    if (o.mustache) R(6, 7, 4, 1, o.mustache);
    if (o.monocle) { R(9, 4, 2, 1, C.y); R(10, 5, 1, 2, C.y); }
  });
}

// ---------------- MONSTERS ----------------
function slime(f) {
  return spr(16, 16, R => {
    const top = f ? 7 : 5, L = f ? 1 : 2, Wd = f ? 14 : 12;
    R(L + 2, top, Wd - 4, 1, C.lg); R(L + 1, top + 1, Wd - 2, 1, C.lg); R(L, top + 2, Wd, 12 - top, C.lg);
    R(L, 12, Wd, 2, C.g); R(L + 2, top + 1, 2, 2, C.w);
    R(L + 3, top + 3, 1, 2, C.k); R(L + Wd - 4, top + 3, 1, 2, C.k);
    const ex = L + (Wd >> 1) - 3, ey = f ? 10 : 9;
    R(ex, ey, 6, 3, C.w); R(ex + 1, ey, 1, 1, C.gr); R(ex + 2, ey + 1, 2, 1, C.gr); R(ex + 4, ey, 1, 1, C.gr);
  });
}
function worm(f) {
  return spr(16, 16, R => {
    for (let i = 0; i < 3; i++) {
      const x = 1 + i * 3, y = 8 + Math.round(Math.sin(i * 1.3 + f * Math.PI) * 1.5);
      R(x, y, 4, 4, i % 2 ? C.o : C.r); R(x + 1, y, 2, 1, '#ff9f7a');
    }
    const hy = 7 + Math.round(Math.sin(3 * 1.3 + f * Math.PI) * 1.5);
    R(10, hy, 5, 5, C.o); R(11, hy, 3, 1, '#ff9f7a'); R(12, hy + 1, 2, 2, C.w); R(13, hy + 1, 1, 1, C.k);
    R(11, hy - 2, 1, 2, C.r); R(13, hy - 2, 1, 2, C.r); R(11, hy + 4, 3, 1, C.r);
  });
}
function bug(f) {
  return spr(16, 16, R => {
    const lo = f ? 1 : 0;
    R(2, 8 + lo, 2, 1, C.dgr); R(2, 11 - lo, 2, 1, C.dgr); R(12, 8 + lo, 2, 1, C.dgr); R(12, 11 - lo, 2, 1, C.dgr);
    R(4, 6, 8, 7, C.gr); R(5, 5, 6, 1, C.lgr); R(4, 6, 8, 3, C.dgr); R(5, 6, 6, 1, C.gr);
    R(7, 9, 2, 2, C.r); R(7, 9, 1, 1, C.o); R(5, 12, 6, 1, C.dgr);
    R(5, 3, 1, 2, C.lgr); R(10, 3, 1, 2, C.lgr); R(5, 2, 1, 1, f ? C.r : C.o); R(10, 2, 1, 1, f ? C.o : C.r);
  });
}
function shade(f) {
  return spr(16, 16, R => {
    const p = C.pu, pd = '#3a1840';
    R(5, 2, 6, 1, p); R(4, 3, 8, 1, p); R(3, 4, 10, 8, p); R(2, 6, 12, 5, p);
    for (let i = 0; i < 5; i++) R(3 + i * 2, 12, 2, ((i + f) % 2) ? 2 : 1, p);
    R(4, 5, 8, 5, pd); R(5, 7, 2, 1, C.c); R(9, 7, 2, 1, C.c); R(6, 9, 4, 1, '#1a0d20');
  }, '#1a0d20');
}
function frog(f) {
  return spr(16, 16, R => {
    const y0 = f ? -1 : 0, b = C.dg, bl = '#9fd8c8';
    R(3, 8 + y0, 10, 5, b); R(4, 7 + y0, 8, 1, b); R(2, 10 + y0, 12, 3, b); R(5, 10 + y0, 6, 3, bl);
    R(4, 5 + y0, 3, 3, b); R(9, 5 + y0, 3, 3, b); R(5, 6 + y0, 1, 1, C.k); R(10, 6 + y0, 1, 1, C.k);
    R(2, 13, 3, 1, b); R(11, 13, 3, 1, b);
    R(8, 3 + y0, 1, 4, C.lgr); R(8, 2 + y0, 3, 1, C.lgr); R(10, 3 + y0, 2, 2, C.y);
  });
}
function trojan(f) {
  return spr(16, 16, R => {
    const y0 = f ? 1 : 0;
    R(2, 13, 12, 1, C.dbr); R(3, 14, 2, 1, C.dgr); R(11, 14, 2, 1, C.dgr);
    R(4, 11, 1, 2, C.br); R(6, 11, 1, 2, C.br); R(9, 11, 1, 2, C.br); R(11, 11, 1, 2, C.br);
    R(3, 6 + y0, 9, 5, C.br); R(3, 6 + y0, 9, 1, C.lbr);
    R(10, 3 + y0, 3, 5, C.br); R(11, 2 + y0, 4, 3, C.br); R(12, 3 + y0, 1, 1, C.r); R(9, 2 + y0, 1, 5, C.dbr);
    R(2, 7 + y0, 1, 3, C.dbr); R(5, 8 + y0, 3, 2, C.dbr); R(6, 8 + y0, 1, 1, C.r);
  });
}
function golem(f) {
  return spr(24, 24, R => {
    const a = f ? 1 : 0, s = C.gr, sd = C.dgr, sl = C.lgr;
    R(6, 18, 4, 4, sd); R(14, 18, 4, 4, sd);
    R(4, 9, 16, 10, s); R(4, 17, 16, 2, sd); R(5, 9, 14, 1, sl);
    R(1, 10 + a, 3, 8, s); R(20, 10 + a, 3, 8, s); R(1, 17 + a, 3, 2, sd); R(20, 17 + a, 3, 2, sd);
    R(7, 2, 10, 7, s); R(8, 2, 8, 1, sl); R(9, 5, 2, 2, C.r); R(13, 5, 2, 2, C.r);
    R(10, 9, 1, 3, sl); R(13, 9, 1, 3, sl); R(10, 8, 4, 1, sl); R(9, 11, 6, 5, C.y); R(11, 13, 2, 2, C.k);
    R(6, 13, 1, 2, sd); R(17, 11, 1, 3, sd);
  });
}
function warden(f) {
  return spr(32, 32, R => {
    R(10, 23, 5, 6, C.dgr); R(17, 23, 5, 6, C.dgr); R(9, 28, 6, 2, '#262b44'); R(17, 28, 6, 2, '#262b44');
    R(8, 11, 16, 13, C.r); R(10, 12, 12, 10, '#7a2234'); R(15, 12, 2, 10, C.o);
    R(6, 10, 6, 4, C.o); R(20, 10, 6, 4, C.o);
    R(11, 2, 10, 9, C.dgr); R(12, 3, 8, 1, C.gr); R(13, 6, 6, 1, f ? C.y : C.o);
    R(14, 1, 4, 2, C.o); R(15, 1, 2, 1, C.y);
    R(1, 11, 8, 12, C.o); R(2, 12, 6, 10, C.r); R(4, 14, 2, 6, C.y); R(3, 16, 4, 2, C.y);
    R(27, 3, 2, 19, C.lgr); R(27, 3, 1, 19, C.w); R(25, 21, 6, 2, C.y); R(27, 23, 2, 3, C.br);
  });
}


// ---------------- MINI BOSS DUNGEON (32x32) ----------------
function wormking(f) { // cacing raksasa bermahkota
  return spr(32, 32, R => {
    for (let i = 0; i < 4; i++) {
      const x = 1 + i * 5, y = 16 + Math.round(Math.sin(i * 1.2 + f * Math.PI) * 2);
      R(x, y, 8, 9, i % 2 ? C.o : C.r); R(x + 1, y, 6, 2, '#ff9f7a'); R(x + 2, y + 8, 4, 1, '#7a2234');
      R(x + 3, y + 3, 2, 2, C.y);
    }
    const hy = 10 + Math.round(Math.sin(4.8 + f * Math.PI) * 2);
    R(19, hy, 12, 12, C.o); R(20, hy, 10, 2, '#ff9f7a'); R(19, hy + 10, 12, 2, C.r);
    R(24, hy + 3, 4, 4, C.w); R(26, hy + 4, 2, 2, C.k); R(21, hy + 3, 2, 2, C.w); R(22, hy + 4, 1, 1, C.k);
    R(21, hy + 8, 9, 2, C.k); for (let i = 0; i < 4; i++) R(22 + i * 2, hy + 8, 1, 1, C.w);
    R(20, hy - 4, 10, 3, C.y); R(20, hy - 6, 2, 2, C.y); R(24, hy - 7, 2, 3, C.y); R(28, hy - 6, 2, 2, C.y); R(25, hy - 3, 1, 1, C.r);
  });
}
function crystalroot(f) { // bayangan rootkit berbalut kristal hash
  return spr(32, 32, R => {
    const p = C.pu, pd = '#2a1030';
    R(9, 4, 14, 2, p); R(7, 6, 18, 2, p); R(5, 8, 22, 16, p); R(4, 12, 24, 10, p);
    for (let i = 0; i < 6; i++) R(5 + i * 4, 24, 3, ((i + f) % 2) ? 5 : 3, p);
    R(8, 9, 16, 11, pd); R(10, 12, 4, 2, C.c); R(18, 12, 4, 2, C.c); R(11, 12, 1, 1, C.w); R(19, 12, 1, 1, C.w);
    R(12, 17, 8, 1, '#120814');
    const cr = (x, y, h, c, l) => { R(x, y, 3, h, c); R(x, y, 1, h, l); R(x + 1, y - 1, 1, 1, l); };
    cr(3, 4 - f, 9, C.vio, C.lvio); cr(26, 3 + f, 10, C.lb, C.c); cr(14, -0 + f, 6, C.lvio, C.w); cr(1, 15, 6, C.lb, C.c); cr(28, 15, 6, C.vio, C.lvio);
  }, '#120814');
}
function phishqueen(f) { // katak ratu dengan mahkota & umpan kail
  return spr(32, 32, R => {
    const y0 = f ? -1 : 0, b = C.dg, bl = '#9fd8c8', bd = '#164a4f';
    R(5, 15 + y0, 22, 12, b); R(7, 13 + y0, 18, 2, b); R(3, 19 + y0, 26, 8, b); R(9, 19 + y0, 14, 8, bl); R(3, 26, 26, 2, bd);
    R(6, 9 + y0, 7, 7, b); R(19, 9 + y0, 7, 7, b); R(8, 11 + y0, 3, 3, C.w); R(21, 11 + y0, 3, 3, C.w); R(9, 12 + y0, 2, 2, C.k); R(22, 12 + y0, 2, 2, C.k);
    R(10, 17 + y0, 12, 1, C.k); R(4, 28, 6, 2, b); R(22, 28, 6, 2, b);
    R(10, 5 + y0, 12, 3, C.y); R(10, 3 + y0, 2, 2, C.y); R(15, 2 + y0, 2, 3, C.y); R(20, 3 + y0, 2, 2, C.y); R(15, 6 + y0, 2, 1, C.r);
    R(26, 4 + y0, 1, 12, C.lgr); R(26, 3 + y0, 5, 1, C.lgr); R(30, 4 + y0, 1, 3, C.lgr); R(29, 7 + y0, 3, 3, f ? C.o : C.y); R(30, 8 + y0, 1, 1, C.w);
  });
}
function ransomlord(f) { // golem emas dengan gembok raksasa di dada
  return spr(32, 32, R => {
    const a = f ? 1 : 0, s = '#8a7a52', sd = '#5c5034', sl = C.y;
    R(8, 24, 6, 6, sd); R(18, 24, 6, 6, sd); R(7, 29, 8, 2, C.k); R(17, 29, 8, 2, C.k);
    R(5, 11, 22, 14, s); R(5, 23, 22, 2, sd); R(6, 11, 20, 1, sl);
    R(0, 12 + a, 5, 11, s); R(27, 12 + a, 5, 11, s); R(0, 21 + a, 5, 3, sd); R(27, 21 + a, 5, 3, sd); R(0, 12 + a, 5, 1, sl); R(27, 12 + a, 5, 1, sl);
    R(9, 2, 14, 9, s); R(10, 2, 12, 1, sl); R(11, 5, 3, 3, C.r); R(18, 5, 3, 3, C.r); R(12, 6, 1, 1, f ? C.y : C.o); R(19, 6, 1, 1, f ? C.y : C.o); R(12, 9, 8, 1, C.k);
    R(12, 13, 8, 3, C.lgr); R(13, 14, 6, 2, C.k); R(11, 16, 10, 8, C.y); R(11, 16, 10, 1, C.w); R(15, 18, 2, 3, C.k); R(14, 18, 4, 1, C.k);
    R(7, 13, 2, 2, C.r); R(23, 13, 2, 2, C.r);
  });
}

// ---------------- LAST BOSS & CERITA ----------------
function authorBoss(f) { // "Author?": sosok raksasa berjubah ungu, wajah gelap, mahkota kode
  return spr(48, 48, R => {
    const p = C.pu, pd = '#3a1840', v = C.vio, lv = C.lvio, dk = '#140a1f', y = f ? 1 : 0;
    // jubah
    R(12, 18 + y, 24, 26 - y, p); R(10, 26 + y, 28, 18 - y, p); R(8, 34, 32, 10, p);
    R(8, 42, 32, 2, pd); for (let i = 0; i < 8; i++) R(8 + i * 4, 44, 3, (i + f) % 2 ? 3 : 2, pd);
    R(14, 22 + y, 3, 20, pd); R(31, 22 + y, 3, 20, pd); R(23, 20 + y, 2, 24 - y, v);
    // lambang </> di dada
    R(17, 29, 1, 1, lv); R(16, 30, 1, 1, lv); R(17, 31, 1, 1, lv);
    R(25, 28, 1, 1, lv); R(24, 30, 1, 1, lv); R(23, 32, 1, 1, lv); R(24, 29, 1, 1, lv); R(23, 31, 1, 1, lv);
    R(30, 29, 1, 1, lv); R(31, 30, 1, 1, lv); R(30, 31, 1, 1, lv);
    // bahu berduri
    R(6, 18 + y, 10, 6, v); R(32, 18 + y, 10, 6, v); R(6, 18 + y, 10, 1, lv); R(32, 18 + y, 10, 1, lv);
    R(6, 14 + y, 3, 4, v); R(39, 14 + y, 3, 4, v); R(7, 12 + y, 1, 2, lv); R(40, 12 + y, 1, 2, lv);
    // lengan & tangan cakar
    R(3, 24 + y, 6, 12, p); R(39, 24 + y, 6, 12, p); R(3, 24 + y, 1, 12, v); R(44, 24 + y, 1, 12, v);
    R(3, 36 + y, 2, 3, dk); R(6, 36 + y, 2, 3, dk); R(40, 36 + y, 2, 3, dk); R(43, 36 + y, 2, 3, dk);
    // kepala bertudung, wajah gelap, mata ungu terang
    R(15, 5 + y, 18, 15, p); R(13, 8 + y, 22, 11, p); R(16, 5 + y, 16, 1, v);
    R(17, 9 + y, 14, 10, dk);
    R(19, 12 + y, 3, 2, lv); R(26, 12 + y, 3, 2, lv); R(20, 12 + y, 1, 1, C.w); R(27, 12 + y, 1, 1, C.w);
    R(20, 16 + y, 8, 1, f ? v : pd);
    // mahkota kode
    R(16, 2 + y, 2, 3, lv); R(22, 1 + y, 4, 4, lv); R(30, 2 + y, 2, 3, lv); R(23, 2 + y, 2, 1, C.w); R(16, 4 + y, 16, 1, v);
    // orb data melayang
    R(0, 9 + (f ? 2 : 0), 4, 4, lv); R(1, 10 + (f ? 2 : 0), 1, 1, C.w);
    R(44, 9 + (f ? 0 : 2), 4, 4, lv); R(45, 10 + (f ? 0 : 2), 1, 1, C.w);
  }, '#120814');
}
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
// naga Kali: naga Eropa biru (4 kaki, sayap kelelawar, tanduk, ekor berujung sekop), menghadap kanan. f = kepakan sayap
function kaliDragon(f) {
  return spr(50, 38, R0 => {
    const R = (x, y, w, h, c) => R0(x + 1, y + 1, w, h, c);
    const b = C.b, d = C.db, l = C.lb, m = '#2b4a9e', bel = '#9fc8ff', hn = C.lgr;
    const wing = (dx, dy, col, bone) => {
      const P = f ? [[27, 18], [22, 6], [12, 0], [14, 8], [16, 14], [18, 12], [20, 16], [22, 14], [24, 18]]
                  : [[27, 18], [18, 11], [5, 13], [8, 19], [12, 21], [15, 20], [18, 23], [21, 21], [24, 21]];
      const pts = P.map(([x, y]) => [x + dx + 1, y + dy + 1]);
      fillPoly(R0, pts, col);
      const [s0, w0, t0] = pts;
      pline(R0, s0[0], s0[1], w0[0], w0[1], bone); pline(R0, w0[0], w0[1], t0[0], t0[1], bone);
      for (const k of [3, 5, 7]) pline(R0, w0[0], w0[1], pts[k][0], pts[k][1], bone);
    };
    wing(5, -1, d, '#1e2a55'); // sayap jauh (di belakang badan)
    // kaki sisi jauh (lebih gelap)
    R(20, 28, 3, 5, d); R(20, 33, 4, 2, d); R(31, 28, 3, 5, d); R(31, 33, 4, 2, d);
    // ekor melengkung + ujung sekop
    R(10, 24, 6, 4, b); R(5, 25, 6, 3, b); R(2, 23, 4, 3, b); R(1, 20, 2, 4, b); R(5, 27, 6, 1, d);
    fillPoly(R0, [[1, 17], [6, 20], [2, 24]], l);
    // badan
    R(15, 19, 18, 10, b); R(14, 21, 20, 7, b); R(17, 26, 14, 3, bel); R(15, 19, 18, 1, l);
    for (let x = 15; x <= 30; x += 3) R(x, 17, 2, 2, hn);
    // kaki sisi dekat + cakar
    R(15, 27, 4, 6, b); R(14, 33, 5, 2, b); R(27, 27, 3, 6, b); R(27, 33, 4, 2, b); R(16, 27, 2, 3, m);
    for (const x of [14, 16, 18, 27, 29, 30, 20, 23, 31, 34]) R(x, 35, 1, 1, C.w);
    // leher
    R(31, 14, 4, 7, b); R(33, 11, 4, 5, b); R(35, 9, 3, 4, b); R(34, 14, 2, 6, bel); R(36, 11, 1, 3, bel);
    R(31, 13, 2, 2, hn); R(34, 10, 2, 1, hn);
    // kepala: moncong, rahang, mata, lubang hidung, dua tanduk melengkung ke belakang
    R(36, 6, 8, 6, b); R(43, 8, 4, 4, b); R(40, 11, 6, 2, d); R(36, 6, 7, 1, l);
    R(38, 8, 2, 1, C.c); R(39, 8, 1, 1, C.w); R(45, 8, 1, 1, C.k); R(42, 11, 4, 1, C.k); R(45, 12, 1, 1, C.w);
    R(36, 4, 2, 2, hn); R(34, 3, 2, 1, hn); R(33, 2, 1, 1, hn); R(39, 4, 2, 2, hn); R(38, 2, 1, 2, hn);
    wing(0, 0, l, d); // sayap dekat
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
function dhole(v) { // lubang tangga turun di overworld
  return spr(16, 16, R => {
    const a = DCOL[v];
    R(1, 4, 14, 11, C.gr); R(1, 4, 14, 1, C.lgr); R(1, 14, 14, 1, C.dgr);
    R(3, 6, 10, 8, C.k); R(3, 6, 10, 1, '#0d0b16');
    R(4, 8, 8, 1, C.dgr); R(5, 10, 6, 1, '#262b44'); R(6, 12, 4, 1, '#1f2233');
    R(2, 5, 1, 1, a); R(13, 5, 1, 1, a); R(7, 2, 2, 2, a); R(7, 1, 2, 1, C.w);
  });
}
function stairup() {
  return spr(16, 16, R => {
    for (let i = 0; i < 4; i++) { const y = 2 + i * 3; R(2 + i, y, 12 - i * 2, 3, i % 2 ? C.gr : C.lgr); R(2 + i, y + 2, 12 - i * 2, 1, C.dgr); }
    R(7, 0, 2, 2, C.lg); R(6, 0, 4, 1, C.w);
  });
}
function torch(v) {
  return spr(16, 16, R => {
    const a = DCOL[v];
    R(7, 7, 2, 8, C.dgr); R(7, 7, 1, 8, C.gr); R(5, 6, 6, 2, C.gr); R(5, 14, 6, 1, C.dgr);
    R(6, 3, 4, 3, a); R(7, 1, 2, 3, C.w); R(6, 2, 1, 1, a); R(9, 1, 1, 2, a);
  });
}
function spool() { // gulungan kabel jaringan
  return spr(16, 16, R => {
    R(2, 4, 12, 10, C.br); R(2, 4, 12, 1, C.lbr); R(4, 6, 8, 6, C.b); R(4, 7, 8, 1, C.lb); R(4, 9, 8, 1, C.lb); R(4, 11, 8, 1, C.db);
    R(7, 8, 2, 2, C.dbr); R(12, 10, 3, 1, C.lb); R(14, 11, 1, 3, C.lb);
  });
}
function barrel() { // tabung database bocor
  return spr(16, 16, R => {
    R(3, 3, 10, 11, '#3c5a4a'); R(3, 3, 10, 2, '#6b8f74'); R(4, 4, 8, 1, '#9fd8c8');
    R(3, 7, 10, 1, '#26392f'); R(3, 10, 10, 1, '#26392f'); R(5, 8, 1, 1, C.lg); R(5, 11, 1, 1, C.lg); R(3, 13, 10, 1, '#1f2e27');
    R(10, 14, 4, 1, C.lg); R(12, 13, 1, 1, '#6b8250');
  });
}
// peti biasa (tanpa gembok): 0 tutup, 1 terbuka
function chestSpr(open) {
  return spr(16, 16, R => {
    if (!open) {
      R(2, 5, 12, 4, C.br); R(2, 5, 12, 1, C.lbr); R(2, 9, 12, 5, C.dbr); R(2, 9, 12, 1, C.y);
      R(2, 5, 1, 9, C.y); R(13, 5, 1, 9, C.y); R(7, 8, 2, 3, C.y); R(7, 9, 2, 1, C.w);
    } else {
      R(2, 2, 12, 4, C.br); R(2, 2, 12, 1, C.lbr); R(2, 2, 1, 4, C.y); R(13, 2, 1, 4, C.y);
      R(2, 6, 12, 3, '#2a1a10'); R(2, 9, 12, 5, C.dbr); R(2, 9, 12, 1, C.y); R(2, 9, 1, 5, C.y); R(13, 9, 1, 5, C.y);
    }
  });
}
// Kotak Epic: 0 dirantai (boss masih hidup), 1 siap dibuka, 2 terbuka
function epicSpr(st) {
  return spr(16, 16, R => {
    const v = C.vio, vl = C.lvio, vd = C.pu;
    if (st < 2) {
      R(1, 4, 14, 5, v); R(1, 4, 14, 1, vl); R(1, 9, 14, 6, vd); R(1, 9, 14, 1, C.y);
      R(1, 4, 1, 11, C.y); R(14, 4, 1, 11, C.y); R(4, 4, 1, 11, C.y); R(11, 4, 1, 11, C.y);
      R(6, 7, 4, 5, C.y); R(7, 8, 2, 2, st ? C.c : C.r); R(7, 6, 2, 1, C.w);
      if (st === 0) { for (let i = 0; i < 7; i++) { R(1 + i * 2, 3 + i, 2, 2, C.lgr); R(13 - i * 2, 3 + i, 2, 2, C.gr); } R(6, 9, 4, 4, C.r); R(7, 10, 2, 1, C.k); }
    } else {
      R(1, 1, 14, 4, v); R(1, 1, 14, 1, vl); R(1, 1, 1, 4, C.y); R(14, 1, 1, 4, C.y);
      R(1, 5, 14, 4, '#1a0d20'); R(3, 6, 10, 1, C.lvio); R(1, 9, 14, 6, vd); R(1, 9, 14, 1, C.y); R(1, 9, 1, 6, C.y); R(14, 9, 1, 6, C.y);
    }
  });
}

// ---------------- BOX ----------------
const LOCK_COL = { password: C.y, hash: '#b55dd6', port: C.c, db: C.lg };
function boxSpr(col, open) {
  return spr(16, 16, R => {
    if (!open) {
      R(2, 5, 12, 4, C.br); R(3, 5, 10, 1, C.lbr);
      R(2, 9, 12, 5, C.dbr); R(2, 9, 12, 1, C.gr);
      R(4, 5, 1, 9, C.gr); R(11, 5, 1, 9, C.gr);
      R(6, 7, 4, 4, col); R(7, 8, 2, 2, C.k);
      R(3, 12, 1, 1, C.c); R(12, 12, 1, 1, C.c);
    } else {
      R(2, 2, 12, 4, C.br); R(3, 2, 10, 1, C.lbr); R(4, 2, 1, 4, C.gr); R(11, 2, 1, 4, C.gr);
      R(2, 6, 12, 3, '#2a1a10'); R(4, 7, 8, 1, C.y); R(6, 6, 1, 1, C.w);
      R(2, 9, 12, 5, C.dbr); R(2, 9, 12, 1, C.gr); R(4, 9, 1, 5, C.gr); R(11, 9, 1, 5, C.gr);
      R(6, 10, 4, 3, col);
    }
  });
}

// ---------------- OBJEK DUNIA ----------------
function tree(v) {
  return spr(16, 32, R => {
    const g1 = v ? '#2f8f4e' : C.g, gd = v ? '#1f6b3e' : C.dg, gl = v ? '#6fd18a' : C.lg;
    R(6, 22, 4, 8, C.br); R(7, 22, 1, 8, C.lbr); R(5, 29, 6, 1, C.dbr);
    R(4, 4, 8, 2, g1); R(2, 6, 12, 4, g1); R(1, 10, 14, 8, g1); R(2, 18, 12, 3, g1); R(4, 21, 8, 1, g1);
    R(1, 15, 14, 3, gd); R(2, 18, 12, 3, gd); R(4, 21, 8, 1, gd);
    R(4, 5, 5, 2, gl); R(3, 7, 3, 3, gl); R(2, 11, 2, 2, gl);
    R(5, 12, 1, 1, C.c); R(10, 8, 1, 1, C.c); R(9, 16, 1, 1, C.y); R(12, 12, 1, 1, C.c);
  });
}
function deadtree() {
  return spr(16, 32, R => {
    const t = '#5a5040', tl = '#73684f';
    R(7, 10, 3, 20, t); R(7, 10, 1, 20, tl); R(5, 29, 7, 1, t);
    R(4, 12, 3, 1, t); R(3, 8, 1, 5, t); R(10, 14, 3, 1, t); R(12, 9, 1, 6, t); R(8, 4, 1, 7, t); R(9, 6, 2, 1, t);
    R(7, 18, 1, 3, C.dg); R(9, 23, 1, 2, C.dg); R(12, 15, 1, 4, C.dgr); R(12, 19, 1, 1, C.r);
  });
}
function crystal(v) {
  return spr(16, 32, R => {
    const m = v ? C.lb : C.vio, l = v ? C.c : C.lvio, d = v ? C.db : C.pu;
    R(7, 6, 2, 1, l); R(6, 7, 4, 22, m); R(6, 7, 1, 22, l); R(9, 9, 1, 20, d);
    R(3, 17, 1, 1, l); R(2, 18, 3, 11, m); R(2, 18, 1, 11, l); R(4, 19, 1, 10, d);
    R(12, 14, 1, 1, l); R(11, 15, 3, 14, m); R(11, 15, 1, 14, l); R(13, 16, 1, 13, d);
    R(1, 28, 14, 2, C.dgr);
  });
}
function pillar() {
  return spr(16, 32, R => {
    R(4, 6, 8, 23, C.dgr); R(5, 6, 2, 23, C.gr); R(10, 6, 1, 23, '#262b44');
    R(3, 3, 10, 3, C.gr); R(3, 3, 10, 1, C.lgr); R(3, 28, 10, 2, C.gr);
    R(7, 11, 2, 2, C.r); R(7, 19, 2, 2, C.r); R(7, 11, 1, 1, C.o);
  });
}
function rock() {
  return spr(16, 16, R => { R(3, 8, 10, 6, C.gr); R(4, 7, 8, 1, C.gr); R(5, 6, 5, 1, C.gr); R(4, 8, 4, 2, C.lgr); R(3, 12, 10, 2, C.dgr); });
}
function house(rf, rd) {
  return spr(48, 48, R => {
    R(4, 22, 40, 24, '#c2c9d6'); R(4, 22, 40, 2, '#8b95a8'); R(4, 34, 40, 1, '#a7b0c0'); R(4, 44, 40, 2, '#7a8396');
    R(20, 32, 8, 14, C.dbr); R(21, 33, 6, 13, C.br); R(25, 39, 1, 1, C.y);
    for (const [x, y] of [[8, 27], [32, 27]]) { R(x, y, 8, 7, C.dgr); R(x + 1, y + 1, 6, 5, C.c); R(x + 1, y + 1, 6, 1, C.w); R(x + 4, y + 1, 1, 5, C.dgr); }
    R(30, 36, 6, 8, C.dgr); R(31, 37, 1, 1, C.lg); R(33, 37, 1, 1, C.lg); R(31, 39, 1, 1, C.o); R(33, 41, 1, 1, C.lg);
    R(2, 12, 44, 10, rf); R(6, 8, 36, 4, rf); R(10, 5, 28, 3, rf);
    R(2, 20, 44, 2, rd); R(2, 16, 44, 1, rd); R(6, 11, 36, 1, rd); R(10, 7, 28, 1, rd);
    R(36, 0, 1, 5, C.lgr); R(34, 1, 5, 1, C.lgr); R(36, 0, 1, 1, C.r);
  });
}
function fountain() {
  return spr(32, 32, R => {
    R(2, 18, 28, 11, C.gr); R(2, 18, 28, 2, C.lgr); R(4, 20, 24, 7, C.lb); R(4, 20, 24, 1, C.c); R(2, 27, 28, 2, C.dgr);
    R(13, 7, 6, 12, C.lgr); R(14, 7, 1, 12, C.w); R(11, 15, 10, 3, C.gr);
    R(12, 2, 8, 6, C.c); R(13, 1, 6, 1, C.c); R(13, 3, 2, 2, C.w);
  });
}
function kiosk() {
  return spr(16, 32, R => {
    R(3, 10, 10, 19, C.dgr); R(3, 10, 10, 1, C.gr); R(4, 12, 8, 7, C.k);
    R(5, 13, 5, 1, C.lg); R(5, 15, 3, 1, C.lg); R(5, 17, 6, 1, C.g);
    R(4, 21, 8, 2, C.gr); R(5, 24, 6, 1, C.gr); R(2, 28, 12, 2, C.gr); R(7, 6, 1, 4, C.lgr); R(6, 5, 3, 1, C.lg);
  });
}
function sign() {
  return spr(16, 16, R => { R(7, 8, 2, 7, C.br); R(2, 2, 12, 7, C.lbr); R(2, 2, 12, 1, '#d09a68'); R(4, 4, 8, 1, C.dbr); R(4, 6, 6, 1, C.dbr); });
}
function whiteOf(c) {
  const o = mkCanvas(c.width, c.height), g = o.getContext('2d');
  g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); return o;
}
function itemIcons() {
  const paper = (R, line) => { R(3, 1, 10, 14, C.w); R(10, 1, 3, 3, C.lgr); R(5, 5, 6, 1, line); R(5, 8, 6, 1, line); R(5, 11, 4, 1, line); };
  return {
    john: SPR.npc.john,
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
    bow: spr(16, 16, R => { // busur + panah
      R(5, 1, 2, 1, C.br); R(4, 2, 1, 2, C.br); R(3, 4, 1, 8, C.br); R(4, 12, 1, 2, C.br); R(5, 14, 2, 1, C.br); R(4, 5, 1, 6, C.lbr);
      R(7, 2, 1, 12, C.lgr); R(3, 7, 10, 1, C.y); R(12, 6, 1, 3, C.w); R(13, 7, 2, 1, C.w); R(3, 6, 1, 1, C.r); R(3, 8, 1, 1, C.r);
    }),
    // Rare: Busur Megabit. Busur baja, tali serat optik, mata panah biru
    bowM: spr(16, 16, R => {
      R(5, 1, 2, 1, C.lgr); R(4, 2, 1, 2, C.lgr); R(3, 4, 1, 8, C.gr); R(4, 12, 1, 2, C.lgr); R(5, 14, 2, 1, C.lgr); R(4, 5, 1, 6, C.lgr);
      R(6, 0, 1, 1, C.lb); R(6, 15, 1, 1, C.lb); R(2, 6, 1, 3, C.db);
      R(7, 2, 1, 12, C.c); R(3, 7, 10, 1, C.lgr); R(12, 6, 1, 3, C.lb); R(13, 7, 2, 1, C.w); R(3, 6, 1, 1, C.b); R(3, 8, 1, 1, C.b);
    }),
    // Epic: Busur Gigabit. Busur ungu bercahaya, ujung emas, permata merah, panah dialiri data
    bowG: spr(16, 16, R => {
      R(5, 1, 2, 1, C.vio); R(4, 2, 1, 2, C.vio); R(3, 4, 1, 8, C.pu); R(4, 12, 1, 2, C.vio); R(5, 14, 2, 1, C.vio); R(4, 5, 1, 6, C.lvio);
      R(6, 0, 2, 1, C.y); R(6, 15, 2, 1, C.y); R(2, 7, 1, 1, C.r);
      R(7, 2, 1, 12, C.lvio); R(3, 7, 10, 1, C.lgr); R(6, 7, 1, 1, C.w); R(9, 7, 1, 1, C.w);
      R(11, 6, 2, 3, C.lvio); R(12, 7, 1, 1, C.w); R(13, 7, 2, 1, C.w); R(3, 6, 1, 1, C.pu); R(3, 8, 1, 1, C.pu);
    }),
    // Mythic: Busur Terabit. Busur emas bersayap, tali cahaya, panah ber-rune, kilau
    bowT: spr(16, 16, R => {
      R(5, 1, 2, 1, C.y); R(4, 2, 1, 2, C.y); R(3, 4, 1, 8, C.o); R(4, 12, 1, 2, C.y); R(5, 14, 2, 1, C.y); R(4, 5, 1, 6, C.y);
      R(6, 0, 3, 1, C.w); R(8, 1, 1, 1, C.y); R(6, 15, 3, 1, C.w); R(8, 14, 1, 1, C.y); R(2, 6, 1, 3, C.r);
      R(7, 2, 1, 12, C.w); R(3, 7, 10, 1, C.y); R(6, 7, 1, 1, C.r); R(9, 7, 1, 1, C.r);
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
function skillIcons() {
  const HAT = '#2e2440';
  return {
    ping: spr(16, 16, R => { // sinyal memancar
      R(7, 7, 2, 2, C.w);
      R(5, 4, 6, 1, C.c); R(5, 11, 6, 1, C.c); R(4, 5, 1, 6, C.c); R(11, 5, 1, 6, C.c);
      R(4, 1, 8, 1, C.lb); R(4, 14, 8, 1, C.lb); R(1, 4, 1, 8, C.lb); R(14, 4, 1, 8, C.lb);
      for (const [x, y] of [[3, 2], [2, 3], [12, 2], [13, 3], [2, 12], [3, 13], [12, 13], [13, 12]]) R(x, y, 1, 1, C.lb);
    }),
    nmap: spr(16, 16, R => { // radar
      R(4, 1, 8, 14, C.dg); R(1, 4, 14, 8, C.dg); R(2, 2, 12, 12, C.dg);
      R(8, 2, 1, 12, C.g); R(2, 8, 12, 1, C.g);
      for (let i = 0; i < 6; i++) R(8 + i, 8 - i, 1, 1, C.lg);
      R(5, 5, 1, 1, C.y); R(11, 10, 1, 1, C.r); R(4, 11, 1, 1, C.y);
    }),
    netcat: spr(16, 16, R => { // kepala kucing biru + kabel
      R(3, 2, 2, 3, C.lb); R(10, 2, 2, 3, C.lb); R(3, 5, 9, 7, C.lb); R(4, 4, 7, 1, C.lb);
      R(5, 7, 2, 2, C.k); R(8, 7, 2, 2, C.k); R(5, 7, 1, 1, C.c); R(8, 7, 1, 1, C.c); R(7, 10, 1, 1, C.r);
      R(12, 9, 2, 1, C.lgr); R(13, 10, 1, 4, C.lgr); R(12, 13, 3, 2, C.y);
    }),
    hydra: spr(16, 16, R => { // tiga kepala naga
      R(2, 13, 12, 3, C.dg);
      R(3, 8, 2, 6, C.g); R(7, 5, 2, 9, C.g); R(11, 8, 2, 6, C.g);
      for (const [x, y] of [[1, 5], [6, 2], [10, 5]]) { R(x, y, 4, 3, C.g); R(x + 4, y + 1, 1, 2, C.lg); R(x + 2, y, 1, 1, C.y); R(x, y - 1, 1, 1, C.lg); }
    }),
    john: spr(16, 16, R => { // topi tinggi John + bekas cakaran
      R(4, 2, 8, 8, HAT); R(2, 10, 12, 2, HAT); R(4, 8, 8, 1, C.r); R(5, 3, 1, 5, '#4a3b66');
      for (const k of [0, 3, 6]) for (let i = 0; i < 10; i++) R(4 + k + ((9 - i) >> 1), 3 + i, 1, 1, i % 3 ? C.r : C.w);
    }),
    wireshark: spr(16, 16, R => { // sirip hiu di atas ombak
      for (let i = 0; i < 9; i++) { const w = Math.round(i * .7) + 1; R(10 - w + 1, 2 + i, w, 1, C.lgr); }
      R(10, 2, 1, 9, C.w);
      R(0, 11, 16, 5, C.b); R(0, 11, 16, 1, C.lb); R(2, 10, 2, 1, C.lb); R(12, 10, 3, 1, C.lb); R(6, 13, 3, 1, C.lb);
    }),
    hashcat: spr(16, 16, R => { // kucing oranye bertanda #
      R(3, 2, 2, 2, C.o); R(9, 2, 2, 2, C.o); R(3, 4, 8, 5, C.o); R(4, 6, 1, 1, C.k); R(9, 6, 1, 1, C.k); R(6, 7, 2, 1, C.r);
      R(4, 9, 8, 6, C.o); R(12, 11, 2, 1, C.o); R(13, 8, 1, 3, C.o);
      R(6, 10, 1, 4, C.w); R(9, 10, 1, 4, C.w); R(5, 11, 5, 1, C.w); R(5, 13, 5, 1, C.w);
    }),
    sqlmap: spr(16, 16, R => { // database + jarum injeksi
      R(2, 4, 10, 10, C.g); R(3, 3, 8, 1, C.lg); R(2, 4, 10, 1, C.lg); R(2, 7, 10, 1, C.dg); R(2, 10, 10, 1, C.dg); R(3, 14, 8, 1, C.g);
      for (let i = 0; i < 5; i++) R(10 + i, 5 - i, 1, 1, C.lgr); R(14, 0, 2, 1, C.lgr); R(9, 6, 1, 1, C.r); R(8, 7, 1, 1, C.r);
    }),
    'aircrack-ng': spr(16, 16, R => { // sinyal WiFi yang retak
      R(7, 12, 2, 2, C.w);
      R(5, 10, 6, 1, C.w); R(4, 11, 1, 1, C.w); R(11, 11, 1, 1, C.w);
      R(4, 7, 8, 1, C.c); R(3, 8, 1, 1, C.c); R(12, 8, 1, 1, C.c); R(2, 9, 1, 1, C.c); R(13, 9, 1, 1, C.c);
      R(3, 4, 10, 1, C.lb); R(2, 5, 1, 1, C.lb); R(13, 5, 1, 1, C.lb); R(1, 6, 1, 1, C.lb); R(14, 6, 1, 1, C.lb);
      R(9, 2, 1, 2, C.r); R(8, 4, 1, 2, C.r); R(9, 6, 1, 2, C.r); R(8, 8, 1, 2, C.r);
    }),
    metasploit: spr(16, 16, R => { // ledakan exploit
      R(6, 1, 4, 14, C.r); R(1, 6, 14, 4, C.r); R(3, 3, 10, 10, C.r);
      R(5, 5, 6, 6, C.o); R(7, 7, 2, 2, C.y); R(7, 2, 2, 2, C.o); R(2, 7, 2, 2, C.o); R(12, 7, 2, 2, C.o); R(7, 12, 2, 2, C.o);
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

const SPR = {};
const TIMG = {};
function buildSprites() {
  SPR.player = {};
  for (const d of ['down', 'up', 'side']) SPR.player[d] = [0, 1, 2].map(s => playerFrame(d, s));
  SPR.player.right = SPR.player.side;
  SPR.player.left = SPR.player.side.map(flipH);

  SPR.npc = {
    sensei: person({ shirt: C.pu, trim: C.y, robe: true, side: C.w, beard: C.w, band: C.r, staff: true }),
    proxy: person({ shirt: C.o, shirtL: C.y, pants: C.dbr, hair: C.dbr, hat: C.dgr }),
    ani: person({ shirt: C.dg, shirtL: C.c, pants: C.dgr, hair: C.k, long: true, glasses: true }),
    bit: person({ shirt: C.r, shirtL: C.o, pants: C.db, hair: C.br }),
    byte: person({ shirt: C.b, shirtL: C.lb, pants: C.dgr, hair: C.y }),
    john: person({ shirt: '#262b44', shirtL: C.dgr, pants: C.dgr, hair: C.dbr, tophat: '#2e2440', scarf: C.r, mustache: C.dbr, monocle: true }),
    author: authorReal(),
  };
  SPR.kali = { r: [kaliDragon(0), kaliDragon(1)] }; SPR.kali.l = SPR.kali.r.map(flipH);
  SPR.badge = { kali: kaliBadge() };

  const mk = fn => { const a = [fn(0), fn(1)]; return { r: a, l: a.map(flipH) }; };
  SPR.mon = { slime: mk(slime), worm: mk(worm), bug: mk(bug), shade: mk(shade), frog: mk(frog), trojan: mk(trojan), golem: mk(golem), warden: mk(warden),
    wormking: mk(wormking), crystalroot: mk(crystalroot), phishqueen: mk(phishqueen), ransomlord: mk(ransomlord), author: mk(authorBoss) };
  SPR.monW = {};
  for (const k in SPR.mon) SPR.monW[k] = { r: SPR.mon[k].r.map(whiteOf), l: SPR.mon[k].l.map(whiteOf) };
  SPR.item = itemIcons();
  SPR.skill = skillIcons();

  SPR.box = {};
  for (const k in LOCK_COL) SPR.box[k] = [boxSpr(LOCK_COL[k], false), boxSpr(LOCK_COL[k], true)];

  SPR.obj = {
    tree: [tree(0), tree(1)], deadtree: [deadtree()], crystal: [crystal(0), crystal(1)], pillar: [pillar()], rock: [rock()],
    house: [house(C.b, C.db), house(C.r, '#7a2234'), house(C.g, C.dg), house(C.pu, '#3a1840'), house(C.o, C.r)],
    fountain: [fountain()], kiosk: [kiosk()], sign: [sign()],
    dhole: [0, 1, 2, 3].map(dhole), stairup: [stairup()], torch: [0, 1, 2, 3].map(torch), spool: [spool()], barrel: [barrel()],
  };
  SPR.chest = [chestSpr(false), chestSpr(true)];
  SPR.epic = [0, 1, 2].map(epicSpr);
  SPR.glow = { vio: makeGlow(C.vio, 22), cyan: makeGlow(C.c, 28), red: makeGlow(C.r, 18), green: makeGlow(C.lg, 18), yel: makeGlow(C.y, 16), blue: makeGlow(C.lb, 22), big: makeGlow(C.lvio, 40) };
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
