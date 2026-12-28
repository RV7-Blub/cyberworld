// ============================================================
//  CYBERWORLD - selatan.js
//  Wilayah Selatan: 80 baris tambahan di bawah peta asli (y 140-219), menyambung langsung dengan peta utara. Jalan utamanya dari ujung selatan desa.
//  Barat (region 6) = Kampung Open Source (js/kampung.js), timur (region 5) = Kerajaan Cipher (js/kerajaan.js).
//  Berkas ini membuat medan dasar, jalan utama, dan vegetasi; isi tiap pemukiman dibuat berkasnya sendiri.
// ============================================================

const SEL = { y0: OW_H0, gx: 90, jy: 150, bx: 64 }; // gx = jalan dari desa, jy = simpang jalan, bx = batas barat-timur
const KAM = { x: 32, y: 180, r: 22, mx: 57, my: 176 };                              // pusat kampung, dan ujung jalan masuk (sisi timur)
const KER = { x0: 80, y0: 158, x1: 168, y1: 213, gx: 121, gy: 158 };                // tembok kerajaan, dan gerbang utama (sisi utara)

function genWorld() {
  MH = OW_H0; const U = genUtara();
  MH = OW_H; return selatanBangun(U);
}
function selatanBangun(o) {
  const N = MW * MH, y0 = OW_H0;
  for (const k of ['tile', 'reg', 'solid', 'pathM', 'occ', 'reach']) { const a = new Uint8Array(N); a.set(o[k]); o[k] = a; } // baris baru di bawah: indeks petak lama tetap
  const { tile, reg, solid, pathM, occ, objects, npcs, boxes, signs, kiosks, doors, mons, decos } = o, kunci = new Uint8Array(N);
  o.h = MH;

  // 1) medan dasar
  for (let y = y0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const i = idx(x, y), n = fbm(x * .15, y * .15, 21);
    reg[i] = x < SEL.bx + (vnoise(x * .15, y * .15, 703) - .5) * 8 ? 6 : 5;
    tile[i] = x < 2 || x >= MW - 2 || y >= MH - 2 ? T.FIRE : n > .64 ? T.TALL : n < .3 && hash2(x, y, 5) < .6 ? T.FLOWER : T.GRASS_P;
  }

  // sambungan utara-selatan: tembok firewall di batas peta lama (2 baris) diganti tanah, dan ujung rawa serta sungai dibuat alami
  const b0 = y0 - 2, atas = tile.slice(idx(0, b0 - 1), idx(0, b0));
  const isi = (x, y, t) => { const i = idx(x, y); tile[i] = t; solid[i] = SOLID_T.has(t) ? 1 : 0; };
  for (let y = b0; y < y0; y++) for (let x = 2; x < MW - 2; x++) { const n = fbm(x * .15, y * .15, 21); isi(x, y, n > .64 ? T.TALL : n < .3 && hash2(x, y, 5) < .6 ? T.FLOWER : T.GRASS_P); }
  const air = t => t === T.STREAM || t === T.SWATER;
  for (let x = 2; x < MW - 2; x++) if (atas[x] === T.MUD || atas[x] === T.SWATER) for (let y = b0, d = 2 + vnoise(x * .22, 3, 811) * 6; y < b0 + d; y++) isi(x, y, T.MUD); // lumpur menjulur tidak rata
  for (let x = 2; x < MW - 2; x++) if (air(atas[x]) && atas[x - 1] !== atas[x]) { // aliran berakhir di kolam kecil
    let e = x; while (atas[e + 1] === atas[x]) e++;
    const cx = (x + e) / 2, rx = (e - x + 1) / 2 + 1.2;
    for (let y = b0; y <= b0 + 3; y++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) if (y === b0 ? i >= x && i <= e : ((i - cx) / rx) ** 2 + ((y - b0 - 1.4) / 2.2) ** 2 <= 1) isi(i, y, atas[x]);
  }

  // 2) alat untuk membangun pemukiman
  const S = {
    o, tile, reg, solid, pathM, occ, objects, npcs, boxes, signs, kiosks, doors, mons, decos,
    kunci: (ax, ay, bx, by) => { for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) if (inb(x, y)) kunci[idx(x, y)] = 1; }, // petak ini tidak ditumbuhi vegetasi otomatis
    ubin(x, y, t, jalan = false) { if (!inb(x, y)) return; const i = idx(x, y); tile[i] = t; solid[i] = SOLID_T.has(t) ? 1 : 0; pathM[i] = jalan ? 1 : 0; },
    kotak(ax, ay, bx, by, t, jalan) { for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) S.ubin(x, y, t, jalan); },
    jalan(ax, ay, bx, by, t = T.DIRT, amp = 0, seed = 0, lebar = 1) { // jalan bergelombang, tebal lebar * 2 + 1
      const dist = Math.hypot(bx - ax, by - ay) || 1, n = Math.ceil(dist * 2), nx = -(by - ay) / dist, ny = (bx - ax) / dist;
      for (let s = 0; s <= n; s++) {
        const k = s / n, off = Math.sin(k * Math.PI * 3 + seed) * amp * Math.sin(k * Math.PI), cx = Math.round(ax + (bx - ax) * k + nx * off), cy = Math.round(ay + (by - ay) * k + ny * off);
        for (let j = -lebar; j <= lebar; j++) for (let i = -lebar; i <= lebar; i++) if (Math.abs(i) + Math.abs(j) <= lebar) S.ubin(cx + i, cy + j, t, true);
      }
    },
    duduk(x, y, fw = 1, fh = 1) { for (let j = 0; j < fh; j++) for (let i = 0; i < fw; i++) { const k = idx(x + i, y + j); occ[k] = 1; solid[k] = 1; } },
    taruh(type, x, y, fw = 1, fh = 1, v = 0, extra) { const q = Object.assign({ type, x, y, fw, fh, v }, extra); objects.push(q); S.duduk(x, y, fw, fh); return q; },
    npc(id, name, x, y) { S.duduk(x, y); const n = { id, name, x, y, face: 'down' }; npcs.push(n); return n; },
    kiosk(x, y, label) { S.taruh('kiosk', x, y); kiosks.push({ x, y, label }); },
    papan(x, y, text) { S.taruh('sign', x, y); signs.push({ x, y, text }); },
    box(id, x, y, lock, lv) { S.duduk(x, y); boxes.push({ id, x, y, lock, lv, opened: false, code: (0x1000 + ((hash2(x, y, 9) * 0xEFFF) | 0)).toString(16) }); },
    mon(type, x, y, lv) { const X = x * TS + 8, Y = y * TS + 12; mons.push({ type, x: X, y: Y, hx: X, hy: Y, lv, t: hash2(x, y, 711) * 2, wx: 0, wy: 0, stun: 0, anim: hash2(x, y, 712) * 4, face: 1 }); },
    hias(k, x, y, v = 0, ox = 0, oy = 0) { decos.push({ k, v, x: x * TS + 8 + ox, y: (y + 1) * TS - 2 + oy, tx: x, ty: y, sw: 0 }); },
  };

  // 3) jalan dari desa, lalu jalan utama ke kedua pemukiman
  S.kotak(SEL.gx - 1, y0 - 3, SEL.gx + 1, y0 + 1, T.DIRT, true);
  S.jalan(SEL.gx, y0, SEL.gx, SEL.jy, T.DIRT);
  S.jalan(SEL.gx, SEL.jy, KAM.mx, KAM.my, T.DIRT, 3, 1);
  S.jalan(SEL.gx, SEL.jy, KER.gx, SEL.jy, T.DIRT, 1, 2); S.jalan(KER.gx, SEL.jy, KER.gx, KER.gy, T.DIRT);
  S.papan(SEL.gx + 3, SEL.jy - 3, 'WILAYAH SELATAN\nBarat: Kampung Open Source\nTimur: Kerajaan Cipher');

  // 4) isi pemukiman
  kampungBangun(S); kerajaanBangun(S);

  // 5) vegetasi di petak yang masih kosong
  const dekatJalan = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (pathM[idx(x + i, y + j)]) return true; return false; };
  const penting = [...signs, ...kiosks, ...npcs, ...boxes, ...doors, ...mons.map(m => ({ x: m.x / TS | 0, y: m.y / TS | 0 }))].filter(q => q.y >= y0 - 4), batang = new Uint8Array(N);
  for (let y = b0; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) {
    const i = idx(x, y); if (kunci[i] || occ[i] || solid[i] || pathM[i]) continue;
    const t = tile[i], h = hash2(x, y, 99), p = hash2(x, y, 63), np = dekatJalan(x, y), bebas = !penting.some(q => Math.abs(q.x - x) <= 1 && y - q.y >= -1 && y - q.y <= 3);
    let sela = true; for (let j = -1; j <= 1 && sela; j++) for (let k = -1; k <= 1; k++) if (batang[idx(x + k, y + j)]) { sela = false; break; }
    const pd = (k, v, s = 0) => decos.push({ k, v, x: x * TS + 8 + Math.round((hash2(x, y, 81 + s) - .5) * 9), y: (y + 1) * TS - 1 - Math.round(hash2(x, y, 82 + s) * 7), tx: x, ty: y, sw: 0 });
    if (bebas && sela && !np && ((fbm(x * .08, y * .08, 55) > .56 && h < .4) || h < .02)) { S.taruh('tree', x, y, 1, 1, hash2(x, y, 72) * 4 | 0); batang[i] = 1; }
    else if (!np && h > .994) S.taruh('rock', x, y, 1, 1, hash2(x, y, 72) * 3 | 0);
    else if (!bebas) continue;
    else if (t === T.TALL) { if (h < .72) pd('tall', p * 3 | 0); }
    else if (t === T.FLOWER) { if (h < .8) pd('flower', p * 4 | 0); }
    else if (h < .09) pd(p < .6 ? 'bush' : 'bushf', p * 3 | 0); else if (h < .16) pd('tall', p * 3 | 0); else if (h > .975) pd(p < .5 ? 'mush' : 'flower', p * 2 | 0);
  }

  // 6) jangkauan & indeks
  const reach = o.reach, q = [idx(VIL.x, VIL.y + 3)]; reach.fill(0); reach[q[0]] = 1;
  for (let h = 0; h < q.length; h++) for (const d of [1, -1, MW, -MW]) { const j = q[h] + d; if (j >= 0 && j < N && !reach[j] && !solid[j]) { reach[j] = 1; q.push(j); } }
  o.centers[5] = [(KER.x0 + KER.x1) / 2, (KER.y0 + KER.y1) / 2]; o.centers[6] = [KAM.x, KAM.y];
  o.label = { 5: [KER.gx + 3, KER.y1 + 2] }; // label peta besar di bawah kota, supaya istananya tidak tertutup
  o.decoAt = decoIndex(decos);
  return o;
}
