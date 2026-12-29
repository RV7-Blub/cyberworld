// ============================================================
//  CYBERWORLD - fragmen.js
//  Fragmen boss yang ditempel ke armor: tiap helm, badan, dan celana memuat satu fragmen dan mendapat pasif boss itu.
//  Dimuat setelah cerita.js dan sebelum game.js. game.js, boswilayah.js, dan bob.js memanggil fungsi di sini.
//  Gambar armornya ada di js/fragmenseni.js. Data disimpan lewat EXT.store('fragmen').
// ============================================================
const FRAG_MAKS = 3, FRAG_SLOT = ['helm', 'badan', 'celana'];
const pctF = v => Math.round(v * 100) + '%';
// v = angka per level, txt = penjelasan pasif
const FRAGMEN = {
  spambaron: { nama: 'Baron Spam', pas: 'SPAM', v: [.6, .8, 1], txt: v => `ping menembakkan 3 paket (damage tiap paket ${pctF(v)})` },
  rajatiruan: { nama: 'Raja Tiruan', pas: 'TIRUAN', v: [.08, .12, .16], txt: v => `${pctF(v)} serangan mengenai tiruanmu, bukan kamu` },
  keylogger: { nama: 'Keylogger', pas: 'REKAM', v: [8, 6, 4], txt: v => `Setelah berguling [Q], serangan berikutnya CRITICAL (jeda ${v} dtk)` },
  buaya: { nama: 'Buaya', pas: 'LAHAP', v: [.02, .03, .04], txt: v => `Malware yang tumbang memulihkan ${pctF(v)} Integrity` },
  sitengah: { nama: 'Si Tengah', pas: 'PANTUL', v: [.15, .25, .35], txt: v => `${pctF(v)} peluru musuh terpantul balik` },
  jenderal: { nama: 'Jenderal Botnet', pas: 'BARISAN', v: [.03, .04, .05], txt: v => `Damage +${pctF(v)} per malware di dekatmu (maksimal 5)` },
  bob: { nama: 'Bob', pas: 'REVERT', v: [.25, .35, .5], txt: v => `Integrity habis: pulih ${pctF(v)}, bukan crash (jeda 5 menit)` },
};
const FRAG_ID = Object.keys(FRAGMEN), FRAG_JEDA = 300, FRAG_DEKAT = 130;
const FRAG = { pasang: { helm: null, badan: null, celana: null }, lv: {}, siap: false, rekamCd: 0, revertAt: 0, buka: null, sel: 0 };

const fragPunya = k => !!G.flags[k === 'bob' ? 'bobDown' : 'pc_' + k];
const fragLv = k => fragPunya(k) ? Math.max(1, Math.min(FRAG_MAKS, FRAG.lv[k] || 1)) : 0;
const fragDi = slot => { const k = FRAG.pasang[slot]; return k && fragPunya(k) ? k : null; };
const fragNilai = k => { const lv = FRAG_SLOT.some(s => FRAG.pasang[s] === k && G.equip[s]) ? fragLv(k) : 0; return lv ? FRAGMEN[k].v[lv - 1] : 0; }; // 0 = tidak aktif
const fragTema = slot => { const k = fragDi(slot); return k && G.equip[slot] ? 'f_' + k : null; }; // dipakai playerSpr()
const fragIkonItem = n => { const a = ARMOR[n], k = a && a.slot !== 'shield' && G.equip[a.slot] === n && fragDi(a.slot); return k ? fragIkon(k, a.slot) : (ITEMS[n] || { icon: 'txt' }).icon; };

function fragPasang(slot, k) {
  if (k && !fragPunya(k)) { beep(140, .08); return; }
  const dari = k && FRAG_SLOT.find(s => s !== slot && FRAG.pasang[s] === k); if (dari) FRAG.pasang[dari] = null; // satu fragmen hanya di satu tempat
  FRAG.pasang[slot] = k; if (!fragNilai('keylogger')) FRAG.siap = false;
  refreshAvatar(); updateBars(); if (k) chime(); else beep(400, .04);
  toast(k ? `Fragmen ${FRAGMEN[k].nama} terpasang di ${EQ_NAME[slot]}` : `Fragmen ${EQ_NAME[slot]} dilepas`, k ? FRAGMEN[k].txt(FRAGMEN[k].v[fragLv(k) - 1]) : '', 2400);
}
function fragNaik(k) { // menang lagi melawan boss yang sama
  const lv = fragLv(k); if (!lv || lv >= FRAG_MAKS) return;
  FRAG.lv[k] = lv + 1; setTimeout(() => { toast(`Fragmen ${FRAGMEN[k].nama} naik ke Lv ${lv + 1}`, FRAGMEN[k].txt(FRAGMEN[k].v[lv]), 4200); chime(); }, 2600);
}
const fragBaru = k => setTimeout(() => toast(`Fragmen ${FRAGMEN[k].nama} didapat`, 'Tempel ke armor: buka inventory [I], pilih armor yang dipakai, tekan [F].', 5200), 2600);

// ---------------- PASIF ----------------
function fragTiruan() { // true = serangan mengenai tiruan
  const v = fragNilai('rajatiruan'); if (!v || Math.random() >= v) return false;
  const p = G.p; p.inv = .6; floatText(p.x, p.y - 42, 'ITU TIRUAN!', C.c); beep(1300, .1, 'triangle', .04);
  burst(p.x - 10, p.y - 12, [C.c, C.w, C.lb], 16, 60); return true;
}
function fragGuling() { if (fragNilai('keylogger') && FRAG.rekamCd <= 0 && !FRAG.siap) { FRAG.siap = true; floatText(G.p.x, G.p.y - 44, 'TEREKAM', C.r); } }
function fragCrit(tool) { // dipanggil hurt() untuk serangan pemain
  if (!FRAG.siap || !(GEAR[tool] || SKILLS[tool])) return false;
  const v = fragNilai('keylogger'); FRAG.siap = false; if (!v) return false; FRAG.rekamCd = v; return true;
}
function fragBarisan(tool) {
  const v = fragNilai('jenderal'); if (!v || !(GEAR[tool] || SKILLS[tool])) return 1;
  return 1 + v * Math.min(5, liveMons().filter(m => !m.disguised && Math.hypot(m.x - G.p.x, m.y - G.p.y) < FRAG_DEKAT).length);
}
function fragPantul(s) { // true = peluru musuh berbalik jadi peluru pemain
  const v = fragNilai('sitengah'), p = G.p; if (!v || p.inv > 0 || p.roll || Math.random() >= v) return false;
  let t = null, d0 = 320; for (const m of liveMons()) { const d = Math.hypot(m.x - s.x, m.y - s.y); if (!m.disguised && d < d0) { d0 = d; t = m; } }
  const a = t ? Math.atan2(t.y - hitH(t) * .4 - s.y, t.x - s.x) : Math.atan2(-s.vy, -s.vx);
  G.shots.push({ x: s.x, y: s.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, left: 320, dmg: s.dmg * 1.2 / atk(), col: C.lb, size: 3, tool: 'pantul', noKb: true, pierce: 0, hits: null });
  floatText(p.x, p.y - 42, 'DIPANTULKAN!', C.lb); beep(1000, .08, 'triangle', .04); return true;
}
function fragRevert() { // Integrity habis: true = batal crash
  const v = fragNilai('bob'); if (!v || G.playT < FRAG.revertAt) return false;
  FRAG.revertAt = G.playT + FRAG_JEDA; G.hp = Math.round(maxHP() * v); G.p.inv = 2; for (const k in STATUS) G.ps[k] = 0;
  floatText(G.p.x, G.p.y - 48, 'git revert HEAD', C.lvio); G.fx.push({ k: 'wave', x: G.p.x, y: G.p.y - 8, max: 70, col: C.lvio, t: 0, dur: .6 }); burst(G.p.x, G.p.y - 10, [C.lvio, C.y, C.w], 40, 110);
  flash(); chime(); updateBars(); return true;
}
EXT.on('kill', () => {
  const v = fragNilai('buaya'); if (!v || G.hp <= 0 || G.hp >= maxHP()) return;
  const n = Math.min(maxHP() - G.hp, Math.max(1, Math.round(maxHP() * v))); G.hp += n; floatText(G.p.x, G.p.y - 38, `+${Math.round(n)}`, C.lg);
});
EXT.on('update', dt => { if (G.mode === 'play' && FRAG.rekamCd > 0) FRAG.rekamCd -= dt; });
EXT.on('crash', () => { FRAG.siap = false; FRAG.rekamCd = 0; });
function fragHud() { // baris status di HUD
  const L = [], q = fragNilai('keylogger') ? FRAG.siap ? '⌨ REKAM: serangan berikutnya CRITICAL' : FRAG.rekamCd > 0 ? `⌨ REKAM: ${Math.ceil(FRAG.rekamCd)} dtk` : '' : '';
  if (q) L.push(q); if (fragNilai('bob')) L.push(G.playT < FRAG.revertAt ? `⟲ REVERT: ${mmss(FRAG.revertAt - G.playT)}` : '⟲ REVERT: SIAP'); return L;
}

// ---------------- INVENTORY ----------------
// [F] pada armor yang dipakai membuka daftar fragmen di panel detail
function fragDetail(d, name, add) { // true = daftar fragmen menggantikan detail biasa
  const a = ARMOR[name]; if (!a || a.slot === 'shield' || G.equip[a.slot] !== name) { FRAG.buka = null; if (a && a.slot !== 'shield') add('dt', 'Fragmen boss bisa ditempel setelah armor ini dipasang'); return false; }
  if (FRAG.buka !== a.slot) {
    FRAG.buka = null; const k = fragDi(a.slot), lv = k && fragLv(k);
    if (k) add('dstat', `FRAGMEN ${FRAGMEN[k].nama.toUpperCase()} Lv ${lv}\n${FRAGMEN[k].pas}: ${FRAGMEN[k].txt(FRAGMEN[k].v[lv - 1])}`);
    const t = document.createElement('div'), ada = FRAG_ID.some(fragPunya); t.className = 'fragt' + (ada ? '' : ' kunci'); // tombol di atas deskripsi supaya langsung terlihat
    t.textContent = ada ? k ? `[F] Fragmen ${FRAGMEN[k].nama} · ganti` : '[F] Pasang fragmen boss: ubah tampilan + pasif' : 'Fragmen boss: kalahkan boss wilayah dulu';
    if (ada) t.onclick = () => fragBuka(a.slot); d.insertBefore(t, d.querySelector('.dd')); return false;
  }
  d.innerHTML = ''; add('dn', `Fragmen · ${EQ_NAME[a.slot]}`); add('dd', `Satu fragmen untuk ${name}. Tampilan armornya ikut berubah.`);
  const box = document.createElement('div'); box.className = 'fragl'; d.appendChild(box);
  [...FRAG_ID, null].forEach((k, i) => {
    const e = document.createElement('div'), lv = k ? fragLv(k) : 0, di = k && FRAG_SLOT.find(s => FRAG.pasang[s] === k);
    e.className = 'fragb' + (i === FRAG.sel ? ' sel' : '') + (k && !lv ? ' kunci' : ''); e.dataset.i = i;
    if (k && lv) { const c = mkCanvas(16, 16); c.getContext('2d').drawImage(SPR.item[fragIkon(k, a.slot)], 0, 0); e.appendChild(c); }
    const t = document.createElement('div'), n = document.createElement('b'), s = document.createElement('span');
    n.textContent = !k ? 'Kosongkan slot' : lv ? `${FRAGMEN[k].nama} · Lv ${lv}` + (di ? ` · ${di === a.slot ? 'terpasang di sini' : 'di ' + EQ_NAME[di]}` : '') : '???';
    s.textContent = !k ? 'Armor kembali ke tampilan aslinya' : lv ? FRAGMEN[k].txt(FRAGMEN[k].v[lv - 1]) : 'Belum didapat';
    t.append(n, s); e.appendChild(t); e.onclick = () => { FRAG.sel = i; fragPilih(); }; box.appendChild(e);
  });
  add('da', 'Panah pilih · [E] pasang · [F] kembali'); const el = box.children[FRAG.sel]; if (el) el.scrollIntoView({ block: 'nearest' });
  return true;
}
function fragBuka(slot) { FRAG.buka = slot; FRAG.sel = Math.max(0, FRAG_ID.indexOf(fragDi(slot))); if (!fragDi(slot)) FRAG.sel = Math.max(0, FRAG_ID.findIndex(fragPunya)); beep(700, .03); renderInv(); }
function fragPilih() {
  const slot = FRAG.buka, k = FRAG_ID[FRAG.sel] || null; if (k && !fragPunya(k)) { beep(140, .08); return renderInv(); }
  fragPasang(slot, k); FRAG.buka = null; renderInv();
}
function fragKey(code) { // true = tombol sudah dipakai daftar fragmen
  const cur = invList()[G.invSel], a = ARMOR[cur];
  if (!FRAG.buka) {
    if (code !== 'KeyF') return false;
    if (!a || a.slot === 'shield') { beep(140, .08); return true; }
    if (G.equip[a.slot] !== cur) { beep(140, .08); toast('Pasang dulu armornya', 'Fragmen menempel pada armor yang sedang dipakai.', 2000); return true; }
    if (!FRAG_ID.some(fragPunya)) { beep(140, .08); toast('Belum punya fragmen', 'Kalahkan boss wilayah untuk mendapat fragmennya.', 2400); return true; }
    fragBuka(a.slot); return true;
  }
  const n = FRAG_ID.length + 1;
  if (code === 'KeyF' || code === 'Escape' || code === 'KeyX') { FRAG.buka = null; beep(500, .03); renderInv(); }
  else if (code === 'KeyE' || code === 'Enter' || code === 'Space') fragPilih();
  else if (code === 'ArrowUp' || code === 'KeyW' || code === 'ArrowDown' || code === 'KeyS') { FRAG.sel = (FRAG.sel + (code === 'ArrowUp' || code === 'KeyW' ? n - 1 : 1)) % n; beep(700, .02); renderInv(); }
  else if (code === 'KeyI') { FRAG.buka = null; return false; }
  return true;
}
const fragTitik = slot => { const k = fragDi(slot); return k && G.equip[slot] ? `<i class="fdot" style="background:${FRAG_PAL[k].l};border-color:${FRAG_PAL[k].h}" title="Fragmen ${FRAGMEN[k].nama}"></i>` : ''; };
const fragRingkas = () => { const L = FRAG_SLOT.map(s => G.equip[s] && fragDi(s)).filter(Boolean).map(k => FRAGMEN[k].pas); return L.length ? ' · ' + L.join(' + ') : ''; };

// ---------------- SAVE ----------------
EXT.store('fragmen', () => ({ pasang: FRAG.pasang, lv: FRAG.lv, revertAt: FRAG.revertAt }), s => {
  const o = s && typeof s === 'object' ? s : {}, P = o.pasang && typeof o.pasang === 'object' ? o.pasang : {}, L = o.lv && typeof o.lv === 'object' ? o.lv : {}, ada = new Set();
  for (const q of FRAG_SLOT) { const k = FRAG_ID.includes(P[q]) && !ada.has(P[q]) ? P[q] : null; if (k) ada.add(k); FRAG.pasang[q] = k; }
  FRAG.lv = {}; for (const k of FRAG_ID) if (Number.isInteger(L[k])) FRAG.lv[k] = Math.max(1, Math.min(FRAG_MAKS, L[k]));
  FRAG.revertAt = Number.isFinite(o.revertAt) ? Math.min(o.revertAt, G.playT + FRAG_JEDA) : 0; FRAG.siap = false; FRAG.rekamCd = 0; FRAG.buka = null;
});
