// ============================================================
//  CYBERWORLD - peta.js
//  Peta besar [M]: zoom ke arah kursor, geser, dan titik yang bisa diklik.
//  Isi petanya digambar game.js (gambarPeta, gambarPetaDungeon). Ikon dan tulisan berukuran tetap di semua tingkat zoom.
// ============================================================
const PETA_Z = [1, 1.5, 2, 3, 4, 6]; // kelipatan yang membuat pixel peta tetap rapi
const PETA = { z: 1, x: 0, y: 0, kb: 4, f: null, ulang: false, titik: [], hover: null, tarik: null, minta: false }; // x, y = pojok kiri atas layar peta, kb = pixel per petak di zoom 1x
// titik = [{ x, y (petak), r (pixel), nama, klik }], diisi ulang setiap kali peta digambar

function petaBuka(f, kb) {
  const c = document.getElementById('bigCv'); c.width = MW * kb; c.height = MH * kb;
  Object.assign(PETA, { z: 1, x: 0, y: 0, kb, f, ulang: false, titik: [], hover: null, tarik: null });
  petaGambar(); PETA.ulang = true; // legenda cukup ditulis sekali, saat peta dibuka
}
function petaTutup() { PETA.f = null; PETA.titik = []; PETA.hover = PETA.tarik = null; }
function petaGambar() {
  if (!PETA.f) return;
  const c = document.getElementById('bigCv'), g = c.getContext('2d');
  PETA.titik = [];
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#05030a'; g.fillRect(0, 0, c.width, c.height);
  g.translate(-PETA.x, -PETA.y); PETA.f(g, PETA.kb * PETA.z); g.setTransform(1, 0, 0, 1, 0, 0);
  document.getElementById('mapZoom').textContent = String(PETA.z).replace('.', ',') + 'x';
  c.style.cursor = PETA.tarik && PETA.tarik.geser ? 'grabbing' : PETA.hover ? 'pointer' : PETA.z > 1 ? 'grab' : 'default';
}
function petaSegar() { if (PETA.minta) return; PETA.minta = true; requestAnimationFrame(() => { PETA.minta = false; petaGambar(); }); }
function petaGeser(x, y) {
  const c = document.getElementById('bigCv'), nx = Math.round(Math.max(0, Math.min(c.width * (PETA.z - 1), x))), ny = Math.round(Math.max(0, Math.min(c.height * (PETA.z - 1), y)));
  if (nx === PETA.x && ny === PETA.y) return;
  PETA.x = nx; PETA.y = ny; petaSegar();
}
// (mx, my) = titik kanvas yang tetap di tempatnya selama zoom
function petaZoom(d, mx, my) {
  const c = document.getElementById('bigCv'), i = d === 0 ? 0 : Math.max(0, Math.min(PETA_Z.length - 1, PETA_Z.indexOf(PETA.z) + d)), z = PETA_Z[i], q = z / PETA.z;
  if (!PETA.f || q === 1) return;
  if (mx == null) { mx = c.width / 2; my = c.height / 2; }
  const x = (PETA.x + mx) * q - mx, y = (PETA.y + my) * q - my;
  PETA.z = z; PETA.hover = null; petaGeser(x, y); petaSegar(); beep(d > 0 ? 760 : 560, .03);
}

// ---------------- INPUT ----------------
{
  const c = document.getElementById('bigCv');
  const pos = e => { const r = c.getBoundingClientRect(), b = c.clientLeft; return [(e.clientX - r.left - b) * c.width / c.clientWidth, (e.clientY - r.top - b) * c.height / c.clientHeight]; };
  const kena = ([mx, my]) => { // titik terdekat di bawah kursor
    const k = PETA.kb * PETA.z; let t = null, bd = 1e9;
    for (const q of PETA.titik) { const d = Math.hypot(q.x * k - PETA.x - mx, q.y * k - PETA.y - my); if (d < q.r && d < bd) { bd = d; t = q; } }
    return t;
  };
  let putar = 0;
  c.addEventListener('wheel', e => {
    e.preventDefault(); const now = performance.now(); if (!e.deltaY || now - putar < 60) return;
    putar = now; petaZoom(e.deltaY < 0 ? 1 : -1, ...pos(e));
  }, { passive: false });
  c.addEventListener('pointerdown', e => { if (e.button !== 0 || !PETA.f) return; const [mx, my] = pos(e); PETA.tarik = { mx, my, x: PETA.x, y: PETA.y, geser: false }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => {
    if (!PETA.f) return;
    const [mx, my] = pos(e), T0 = PETA.tarik;
    if (T0) {
      if (!T0.geser && Math.hypot(mx - T0.mx, my - T0.my) < 6) return;
      T0.geser = true; petaGeser(T0.x - (mx - T0.mx), T0.y - (my - T0.my)); return;
    }
    const h = kena([mx, my]), nama = h ? h.nama : null; if (nama !== PETA.hover) { PETA.hover = nama; petaSegar(); }
  });
  c.addEventListener('pointerup', e => {
    const T0 = PETA.tarik; PETA.tarik = null; if (!T0 || !PETA.f) return;
    if (T0.geser) return petaSegar();
    const h = kena(pos(e)); if (h) h.klik();
  });
  c.addEventListener('pointercancel', () => { PETA.tarik = null; });
  c.addEventListener('pointerleave', () => { if (PETA.hover) { PETA.hover = null; petaSegar(); } });
}
EXT.on('key', (code, e) => {
  if (G.mode !== 'map' || !PETA.f || e.ctrlKey || e.metaKey) return;
  const d = { Equal: 1, NumpadAdd: 1, Minus: -1, NumpadSubtract: -1, Digit0: 0, Numpad0: 0 }[code];
  if (d != null) { petaZoom(d); return true; }
});
EXT.on('update', dt => { // WASD / panah menggeser selama ditahan
  if (G.mode !== 'map' || !PETA.f || PETA.z === 1) return;
  const ix = (down('ArrowRight', 'KeyD') ? 1 : 0) - (down('ArrowLeft', 'KeyA') ? 1 : 0), iy = (down('ArrowDown', 'KeyS') ? 1 : 0) - (down('ArrowUp', 'KeyW') ? 1 : 0);
  if (ix || iy) petaGeser(PETA.x + ix * 620 * dt, PETA.y + iy * 620 * dt);
});
