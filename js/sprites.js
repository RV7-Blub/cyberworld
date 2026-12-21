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
// look: palet armor yang dipakai { helm, body, legs } (lihat ARMOR_PAL). null = pakaian hacker biasa.
function playerFrame(dir, step, look = {}) {
  return spr(16, 16, R => {
    const H = look.helm, B = look.body, Lg = look.legs;
    const hood = H ? H.m : C.dgr, hoodL = H ? H.l : C.gr, coat = B ? B.m : C.db, coatL = B ? B.l : C.b, pants = Lg ? Lg.m : '#262b44', boot = Lg ? Lg.d : C.pu;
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
      if (Lg) { R(6, 12, 4, 1, Lg.l); }
      if (B) { R(5, 8, 3, 1, B.h); R(10, 9, 1, 2, B.d); R(5, 11, 6, 1, B.d); }
      if (H) { // helm dari samping: dahi logam, visor bercahaya, jambul
        R(8, 4, 4, 1, H.m); R(8, 5, 4, 1, H.d); R(10, 5, 2, 1, H.v); R(4, 2, 2, 1, H.h); R(11, 3, 1, 1, H.l); R(4, 7, 4, 1, H.d); R(3, 6, 1, 1, H.d);
        if (H.plume) { R(5, 0, 3, 1, H.plume); R(4, 1, 2, 1, H.plume); }
      }
    } else {
      const la = step === 1 ? 1 : 0, lb = step === 2 ? 1 : 0;
      R(5, 12, 2, 2 - la, pants); R(5, 14 - la, 2, 1, boot);
      R(9, 12, 2, 2 - lb, pants); R(9, 14 - lb, 2, 1, boot);
      R(4, 8, 8, 4, coat); R(5, 8, 6, 1, coatL);
      R(3, 9, 1, 3, coat); R(12, 9, 1, 3, coat); R(3, 12, 1, 1, C.skin); R(12, 12, 1, 1, C.skin);
      R(4, 2, 8, 6, hood); R(5, 1, 6, 1, hoodL); R(3, 3, 1, 4, hood); R(12, 3, 1, 4, hood); R(5, 2, 6, 1, hoodL);
      if (dir === 'down') {
        R(5, 4, 6, 4, C.skin); R(5, 4, 6, 1, C.skinD); R(5, 5, 6, 1, C.g); R(6, 5, 2, 1, C.lg);
        if (B) { R(4, 8, 2, 1, B.h); R(10, 8, 2, 1, B.h); R(4, 11, 8, 1, B.d); B.emb(R, 7, 9); } // bahu, sabuk, lambang dada
        else { R(6, 8, 1, 2, C.w); R(9, 8, 1, 2, C.w); R(8, 9, 1, 3, C.c); }
        if (H) { R(5, 4, 6, 1, H.m); R(5, 5, 6, 1, H.d); R(6, 5, 1, 1, H.v); R(9, 5, 1, 1, H.v); R(7, 1, 2, 2, H.h); R(4, 3, 1, 3, H.l); R(4, 7, 1, 1, H.d); R(11, 7, 1, 1, H.d); R(3, 6, 1, 1, H.d); R(12, 6, 1, 1, H.d); }
      } else {
        R(5, 7, 6, 1, hood); R(6, 3, 4, 1, hoodL);
        if (B) { R(4, 8, 2, 1, B.h); R(10, 8, 2, 1, B.h); R(7, 8, 2, 3, B.d); } else R(7, 9, 2, 2, C.lg);
        if (H) { R(7, 2, 2, 5, H.l); R(7, 1, 2, 1, H.h); R(4, 7, 8, 1, H.d); }
      }
      if (Lg) { R(5, 12, 2, 1, Lg.l); R(9, 12, 2, 1, Lg.l); }
      if (H && H.plume) { R(7, 0, 2, 1, H.plume); }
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
    const l = mkCanvas(w, h), g = l.getContext('2d');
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

// naga Kali: naga Eropa biru sedang terbang (sayap besar, leher melengkung, mulut terbuka, cakar depan menjulur,
// ekor melingkar berujung sekop), menghadap kanan. f = 0..3 fase kepakan sayap (0 = sayap di atas, 2 = di bawah)
const KALI_PAL = ['#101018', '#16255a', '#1f3a8a', '#2f5fcf', '#4c8af0', '#8cc4ff', '#dff0ff', '#ffffff', '#c8ccd8', '#8a8fa8', '#73eff7', '#b13e53', '#ff8fa0'];
function kaliDragon(f) {
  const ph = [0, .5, 1, .5][f];
  const L = (u, d) => [u[0] + (d[0] - u[0]) * ph, u[1] + (d[1] - u[1]) * ph];
  const WG = { S: [29, 19], E: L([24, 4.5], [19, 17]), T: L([8.5, 1.5], [2.5, 27]), F: [L([3.5, 12], [5, 34]), L([10, 18.5], [11.5, 37.5]), L([17, 22], [19, 34])], B: [24.5, 24] };
  return pxSpr(60, 46, layer => {
    const wing = (g, dx, dy, far) => {
      const t = ([x, y]) => [x + dx, y + dy], S = t(WG.S), E = t(WG.E), T = t(WG.T), F = WG.F.map(t), B = t(WG.B);
      g.beginPath(); g.moveTo(...S); g.lineTo(...E); g.lineTo(...T);
      let prev = T;
      for (const q of [...F, B]) { const mx = (prev[0] + q[0]) / 2, my = (prev[1] + q[1]) / 2; g.quadraticCurveTo(mx + (E[0] - mx) * .3, my + (E[1] - my) * .3, ...q); prev = q; }
      g.closePath();
      g.fillStyle = lgrad(g, E[0], E[1], F[1][0], F[1][1], far ? [[0, '#2f5fcf'], [1, '#1f3a8a']] : [[0, '#dff0ff'], [.3, '#8cc4ff'], [.75, '#4c8af0'], [1, '#2f5fcf']]); g.fill();
      const bone = far ? '#16255a' : '#1f3a8a';
      g.strokeStyle = bone; g.lineWidth = 2.4; g.beginPath(); g.moveTo(...S); g.lineTo(...E); g.stroke();
      g.lineWidth = 1.7; g.beginPath(); g.moveTo(...E); g.lineTo(...T); g.stroke();
      g.lineWidth = 1.2; for (const q of F) { g.beginPath(); g.moveTo(...E); g.lineTo(...q); g.stroke(); }
      poly(g, [[E[0] - 1, E[1] + .5], [E[0] - .5, E[1] - 3], [E[0] + 1.2, E[1]]], far ? '#8a8fa8' : '#ffffff'); // cakar sayap
    };
    const bodyG = g => lgrad(g, 0, 17, 0, 34, [[0, '#8cc4ff'], [.35, '#4c8af0'], [.7, '#2f5fcf'], [1, '#1f3a8a']]);
    const limb = (g, a, b, c, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(...b, ...c); g.stroke(); };
    const claws = (g, x, y, col, dir = 1) => { g.strokeStyle = col; g.lineWidth = 1; for (const k of [-1.5, 0, 1.5]) { g.beginPath(); g.moveTo(x, y + k * .7); g.lineTo(x + 2.6 * dir, y + k + .8); g.stroke(); } };
    layer(g => wing(g, 6, -3, true)); // sayap jauh
    layer(g => { limb(g, [24, 29], [23, 35], [27, 36], 2.4, '#1f3a8a'); claws(g, 27.5, 36.5, '#8a8fa8'); }); // kaki belakang jauh
    layer(g => { limb(g, [35, 25], [39, 27.5], [42, 27], 2.4, '#1f3a8a'); claws(g, 42.5, 27, '#8a8fa8'); }); // kaki depan jauh
    layer(g => { // ekor melingkar ke bawah lalu naik, berujung sekop
    tube(g, [18, 27], [6, 28], [3, 42], [15, 42.5], 3.8, 2, bodyG(g));
    tube(g, [15, 42.5], [23, 43.2], [29, 41.5], [31, 37.5], 2, 1, bodyG(g), 24);
    for (let i = 1; i < 8; i++) { const k = i / 8, [x, y] = bez([18, 27], [6, 28], [3, 42], [15, 42.5], k), [x2, y2] = bez([18, 27], [6, 28], [3, 42], [15, 42.5], k + .03), a = Math.atan2(y2 - y, x2 - x) + Math.PI / 2, r = 3.6 - k * 1.6;
      if (i % 2) poly(g, [[x + Math.cos(a) * r - Math.cos(a - 1.57) * .9, y + Math.sin(a) * r - Math.sin(a - 1.57) * .9], [x + Math.cos(a) * (r + 1.8), y + Math.sin(a) * (r + 1.8)], [x + Math.cos(a) * r + Math.cos(a - 1.57) * .9, y + Math.sin(a) * r + Math.sin(a - 1.57) * .9]], '#dff0ff'); }
    g.fillStyle = lgrad(g, 29, 32, 35, 39, [[0, '#dff0ff'], [1, '#4c8af0']]);
    g.beginPath(); g.moveTo(30.5, 38.6); g.lineTo(29, 35.5); g.lineTo(33.6, 31.6); g.lineTo(35, 36.4); g.closePath(); g.fill();
    });
    layer(g => { // badan & perut
    g.fillStyle = bodyG(g); g.beginPath(); g.ellipse(27, 25, 10.5, 6.8, -.3, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.ellipse(27, 25, 10.5, 6.8, -.3, 0, Math.PI * 2); g.clip();
    g.fillStyle = lgrad(g, 0, 25, 0, 33, [[0, '#dff0ff'], [1, '#8cc4ff']]); g.beginPath(); g.ellipse(29, 29.5, 9, 3.6, -.3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#4c8af0'; g.lineWidth = 1; for (let x = 22.5; x < 37; x += 3) { g.beginPath(); g.moveTo(x + 1.2, 25); g.lineTo(x - .3, 33); g.stroke(); }
    g.restore();
    for (let x = 18; x <= 34; x += 3.2) { const y = 25 - 6.8 * Math.sqrt(Math.max(0, 1 - ((x - 27) / 10.5) ** 2)) + (x - 27) * -.3; poly(g, [[x - 1.3, y + 1], [x - 2.2, y - 2.6], [x + 1.3, y + .8]], '#dff0ff'); }
    });
    layer(g => { g.fillStyle = bodyG(g); g.beginPath(); g.ellipse(21, 28.5, 4.2, 4.6, .3, 0, Math.PI * 2); g.fill(); }); // paha belakang
    layer(g => { limb(g, [20, 31], [17.5, 36.5], [22, 37.6], 2.8, '#2f5fcf'); claws(g, 22.5, 38, '#ffffff'); }); // kaki belakang dekat (dilipat)
    const hornG = g => lgrad(g, 36, 1, 48, 8, [[0, '#ffffff'], [.6, '#c8ccd8'], [1, '#8a8fa8']]);
    layer(g => { g.fillStyle = hornG(g); g.beginPath(); g.moveTo(47.2, 7.8); g.quadraticCurveTo(44.8, 3.4, 42.2, .9); g.quadraticCurveTo(47.4, 2.6, 49.4, 7.6); g.fill(); }); // tanduk jauh
    layer(g => { // leher ramping melengkung S & kepala lonjong bermulut terbuka
    const N = [[32, 22.5], [37.5, 23], [37.5, 14.5], [45.5, 11.5]];
    tube(g, ...N, 3, 2, bodyG(g), 30);
    g.strokeStyle = '#dff0ff'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(34.5, 24.6); g.bezierCurveTo(39.8, 24.2, 39.8, 16, 46, 13.4); g.stroke();
    for (let i = 1; i < 6; i++) { const [x, y] = bez(...N, i / 6); poly(g, [[x - 1.6, y - 1.6], [x - 3.6, y - 3], [x - 2, y - .1]], '#dff0ff'); }
    poly(g, [[44.5, 13.2], [40, 15.2], [45, 14.8]], '#1f3a8a'); // sirip pipi
    poly(g, [[50, 13.4], [57, 12.9], [56, 15.6], [48, 15]], '#b13e53'); // isi mulut
    g.fillStyle = lgrad(g, 0, 14, 0, 17, [[0, '#2f5fcf'], [1, '#1f3a8a']]);
    g.beginPath(); g.moveTo(46, 13.8); g.lineTo(56.5, 15.6); g.quadraticCurveTo(57.2, 16.4, 56, 16.9); g.lineTo(48.5, 16.4); g.quadraticCurveTo(45.6, 15.8, 46, 13.8); g.fill(); // rahang bawah tipis
    g.fillStyle = lgrad(g, 0, 7.4, 0, 14.6, [[0, '#8cc4ff'], [.35, '#4c8af0'], [.75, '#2f5fcf'], [1, '#1f3a8a']]);
    g.beginPath(); g.moveTo(43, 10.6); g.bezierCurveTo(44, 8, 47, 7.4, 50, 8.2); g.quadraticCurveTo(54.5, 9.2, 58.3, 11.4); g.quadraticCurveTo(58.7, 12.4, 57.8, 12.9);
    g.lineTo(51, 13.6); g.quadraticCurveTo(47.5, 14.6, 45, 14.4); g.quadraticCurveTo(42.6, 13.4, 43, 10.6); g.fill(); // tengkorak pipih, moncong panjang
    g.strokeStyle = '#1f3a8a'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(47.6, 9); g.quadraticCurveTo(49.8, 8.2, 52.2, 9.4); g.stroke(); // alis tajam
    g.fillStyle = '#73eff7'; g.beginPath(); g.ellipse(50, 10.3, 1.4, .8, .15, 0, Math.PI * 2); g.fill();
    });
    layer(g => { g.fillStyle = hornG(g); g.beginPath(); g.moveTo(45, 8.8); g.quadraticCurveTo(40, 3.8, 34.8, 1.6); g.quadraticCurveTo(41.4, 2.6, 48, 8.2); g.fill(); }); // tanduk dekat
    layer(g => { limb(g, [32.5, 27.5], [36.5, 31.8], [40.5, 31.6], 3, '#2f5fcf'); claws(g, 41, 31.6, '#ffffff'); }); // kaki depan dekat, menjulur
    layer(g => wing(g, 0, 0, false)); // sayap dekat
  }, KALI_PAL, R => {
    const E = WG.E;
    for (const q of WG.F) { const x = E[0] + (q[0] - E[0]) * .42, y = E[1] + (q[1] - E[1]) * .42; R(x + 2, y, 1, 1, '#ffffff'); R(x + 3, y + 1, 1, 1, '#dff0ff'); }
    R(50, 9, 1, 2, '#101018'); R(51, 9, 1, 1, '#ffffff'); // pupil & kilau mata
    R(57, 11, 1, 1, '#101018'); // lubang hidung
    R(55, 13, 1, 1, '#ffffff'); R(53, 13, 1, 1, '#ffffff'); R(54, 15, 1, 1, '#ffffff'); // gigi
    R(40, 3, 2, 1, '#ffffff'); R(45, 2, 1, 1, '#ffffff'); // kilau tanduk
    R(25, 20, 3, 1, '#dff0ff'); R(40, 15, 1, 1, '#8cc4ff'); // kilau badan & leher
  });
}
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
    ...swordIcons(),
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
for (const k in ARMOR_PAL) ARMOR_PAL[k].emb = ARMOR_EMB[k];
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
    const P = ARMOR_PAL[k];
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
  for (const d of ['down', 'up', 'side']) o[d] = [0, 1, 2].map(s => playerFrame(d, s, look));
  o.right = o.side; o.left = o.side.map(flipH);
  return LOOK_CACHE[key] = o;
}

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
  SPR.kali = { r: [0, 1, 2, 3].map(kaliDragon) }; SPR.kali.l = SPR.kali.r.map(flipH);
  SPR.badge = { kali: kaliBadge() };
  SPR.hydra = [hydraHead(false), hydraHead(true)];

  const mk = fn => { const a = [fn(0), fn(1)]; return { r: a, l: a.map(flipH) }; };
  SPR.mon = { slime: mk(slime), worm: mk(worm), bug: mk(bug), shade: mk(shade), frog: mk(frog), trojan: mk(trojan), golem: mk(golem), warden: mk(warden),
    wormking: mk(wormking), crystalroot: mk(crystalroot), phishqueen: mk(phishqueen), ransomlord: mk(ransomlord), author: mk(authorBoss) };
  SPR.monW = {};
  for (const k in SPR.mon) SPR.monW[k] = { r: SPR.mon[k].r.map(whiteOf), l: SPR.mon[k].l.map(whiteOf) };
  SPR.item = armorIcons(itemIcons());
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
  SPR.glow = { vio: makeGlow(C.vio, 22), cyan: makeGlow(C.c, 28), red: makeGlow(C.r, 18), green: makeGlow(C.lg, 18), yel: makeGlow(C.y, 16), blue: makeGlow(C.lb, 22), big: makeGlow(C.lvio, 40), lava: makeGlow(C.o, 30) };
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
