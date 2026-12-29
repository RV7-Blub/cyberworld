// ============================================================
//  CYBERWORLD - musik.js
//  Musik chiptune prosedural (WebAudio) dan efek suara khas.
//  Semua nada ditulis sebagai teks, dijadwalkan per 1/16 ketukan memakai jam AudioContext.
// ============================================================

const MUS_SKALA = { mayor: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10] };
// Drum: 16 langkah per bar. k = kick, s = snare, h = hi-hat, o = hi-hat panjang
const MUS_DRUM = {
  santai: { k: 'x.......x.x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
  jalan: { k: 'x.....x.x.......', s: '....x.......x..x', h: 'x.xxx.x.x.xxx.x.' },
  gua: { k: 'x.........x.....', s: '........x.......', h: '..x...x...x...x.' },
  rawa: { k: 'x..x......x.....', s: '....x.......x...', h: 'x..xx..xx..xx..x' },
  mars: { k: 'x...x...x...x...', s: '....x..x....x.xx', h: 'x.x.x.x.x.x.x.x.' },
  dungeon: { k: 'x.....x.........', s: '............x...', h: '....x.......x.x.' },
  sepi: { k: 'x...............', s: '', h: '....x.......x...' },
  kejar: { k: 'x.x...x.x.x...x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx' },
  perang: { k: 'x.xxx.x.x.xxx.x.', s: '....x.......x.x.', h: 'x.xxx.xxx.xxx.xx' },
  paruh: { k: 'x.........x.....', s: '........x.......', h: 'x...x...x...x...' },
};
// Bagian lagu: akor (derajat nada per bar, 'M' = terts dinaikkan) dan melodi (8 langkah per bar).
// Melodi: angka = derajat tangga nada (8 = oktaf), '#' naik setengah, '-' tahan, '.' diam.
const MUS_DUNGEON = {
  A: { akor: '1 1 6 6 4 4 5M 5M', nada: '1 - - . 3 . 2 .|1 - - - - - . .|1 - - . 3 . 4 .|3 - - - - - . .|4 - - . 6 . 5 .|4 - 3 - 1 - - .|2 - - - 4 - - -|2 - - - - - . .' },
  B: { akor: '1 7 6 5M 1 7 6 5M', nada: '8 - 5 - 3 - 5 -|7 - 4 - 2 - 4 -|6 - 3 - 1 - 3 -|5 - 7# - 9 - - -|10 - 8 - 5 - 8 -|9 - 7 - 4 - 7 -|8 - 6 - 3 - 6 -|7# - - - - - . .' },
  C: { akor: '1 1 4 4 6 6 5M 5M', nada: '. . . . . . . .|. . . . 5 - 8 -|. . . . . . . .|. . . . 6 - 8 -|. . . . . . . .|. . . . 8 - 10 -|9 - - - - - - -|7# - - - . . . .', drum: 'sepi' },
};
const MUS_LAGU = {
  judul: { bpm: 112, kunci: 57, skala: 'minor', duti: .25, bas: 'R.RO.R5O', arp: '0123210321012321', drum: 'jalan', gema: .3, pad: 1, urut: 'CAABBAB', bagian: {
    A: { akor: '1 6 3 7 1 6 4 5M', nada: '5 - - 3 4 5 8 -|6 - - 5 3 - . 3|5 - - 3 2 3 5 -|4 - 3 2 - - . 2|5 - - 3 4 5 8 -|10 - - 9 8 - 6 -|8 - 6 - 4 - 6 8|9 - - 8 7# - - -' },
    B: { akor: '6 7 1 1 6 7 3 5M', nada: '8 - 8 10 - 8 6 -|9 - 9 11 - 9 7 -|12 - - 10 8 - 10 -|12 - 11 10 9 - 8 -|8 - 8 10 - 8 6 -|9 - 9 11 - 12 11 -|10 - - - 9 - 7 -|9 - 8 - 7# - - -' },
    C: { akor: '1 6 3 7', nada: '. . . . . . . .|. . . . . . . .|7 - - - - - 5 -|9 - - - - - . .', drum: 'sepi' } } },
  desa: { bpm: 96, kunci: 60, skala: 'mayor', duti: .5, bas: 'R--5R--5', arp: '0.1.2.1.3.2.1.2.', drum: 'santai', gema: .22, pad: 1, urut: 'ABACAB', bagian: {
    A: { akor: '1 5 6 4 1 5 4 5', nada: '3 - 5 - 8 - 7 5|5 - - 4 2 - - .|1 - 3 - 6 - 5 3|4 - - 3 1 - - .|3 - 5 - 8 - 9 10|9 - 7 - 5 - - .|6 - 5 4 3 - 4 -|2 - - 3 2 - - .' },
    B: { akor: '4 5 3 6 4 5 1 1', nada: '6 - 8 6 - 5 4 -|5 - 7 5 - 4 2 -|3 - 5 7 - 5 3 -|6 - - - 3 - 1 -|4 - 6 8 - 6 4 -|5 - 7 9 - 8 7 -|8 - - - 5 - 3 -|1 - - - . . . .' },
    C: { akor: '6 3 4 1 2 5 1 5', nada: '8 - - 7 6 - - -|7 - - 5 3 - - -|6 - - 5 4 - 3 4|5 - - - 3 - - -|4 - - 3 2 - 4 -|7 - 6 - 5 - 2 -|3 - - - 1 - - -|2 - - - . . . .', drum: 'sepi' } } },
  padang: { bpm: 122, kunci: 62, skala: 'mayor', duti: .25, bas: 'R.RR5.O5', arp: '0.120.120.120.12', drum: 'jalan', gema: .22, pad: .7, urut: 'AABCAB', bagian: {
    A: { akor: '1 4 1 5 6 4 5 5', nada: '5 - 5 6 8 - 5 -|6 - 8 - 10 - 8 6|5 - 3 5 8 - - -|7 - 9 - 7 - 5 -|8 - 8 9 10 - 8 -|11 - 10 8 6 - 8 -|9 - - 8 7 - 5 -|9 - - - . . 5 7' },
    B: { akor: '4 5 1 6 2 5 1 1', nada: '8 - 6 - 8 10 - 8|9 - 7 - 9 11 - 9|10 - 8 - 10 12 - 10|10 - 9 8 6 - - -|9 - 8 6 4 - 6 8|9 - 10 9 7 - 5 -|8 - - - 5 - 8 -|8 - - - . . . .' },
    C: { akor: '6 4 1 5 6 4 5 5', nada: '6 - - - 8 - 6 -|4 - - - 6 - 8 -|8 - 7 - 5 - 3 -|5 - - - 2 - 5 -|6 - - - 8 - 10 -|11 - - 10 8 - 6 -|7 - - 8 9 - 7 -|9 - - - - - . .', drum: 'paruh' } } },
  gua: { bpm: 84, kunci: 62, skala: 'dorian', duti: .125, bas: 'R---5---', arp: '0123432101234321', drum: 'gua', gema: .45, pad: 1.2, urut: 'ABCAB', bagian: {
    A: { akor: '1 4 1 7 3 7 4 1', nada: '5 - - - 8 - - 7|6 - - - 4 - - .|5 - - - 3 - 4 5|4 - - - 2 - - .|5 - - - 7 - - 10|9 - - - 7 - - .|6 - 8 - 11 - 10 -|8 - - - - - . .' },
    B: { akor: '3 4 1 1 3 4 7 1', nada: '10 - - 9 7 - 5 -|8 - - 6 4 - - -|5 - 3 - 1 - 3 -|5 - - - - - . .|10 - - 12 10 - 7 -|11 - - 10 8 - 6 -|9 - 7 - 4 - 2 -|1 - - - - - . .' },
    C: { akor: '1 7 4 4', nada: '. . . . . . . .|. . . . 9 - 7 -|. . . . . . . .|. . . . 8 - 6 -', drum: 'sepi' } } },
  rawa: { bpm: 90, kunci: 64, skala: 'minor', duti: .25, bas: 'R..R.5O.', arp: '..1...2...1...3.', drum: 'rawa', gema: .3, pad: .8, ayun: .3, urut: 'ABAAB', bagian: {
    A: { akor: '1 1 4 1 6 5M 1 5M', nada: '1 . 3 . 5 . 4 3|1 . 3 . 5 - - .|4 . 6 . 8 . 6 4|5 - 4 3 1 - - .|6 . 8 . 10 . 8 6|9 - 8 7# 5 - - .|8 . 5 . 3 . 5 .|2 - - 3 2 - - .' },
    B: { akor: '4 1 7 3 4 1 5M 1', nada: '8 - - 6 4 - 6 -|5 - - 3 1 - - -|7 - - 9 7 - 4 -|5 - - - 3 - - -|6 - 8 - 11 - 10 8|10 - 8 - 5 - - -|9 - 7# - 5 - 4 2|1 - - - . . . .' } } },
  citadel: { bpm: 104, kunci: 60, skala: 'minor', duti: .5, bas: 'RRRRRRO5', arp: '0.2.1.2.3.2.1.2.', drum: 'mars', gema: .2, pad: 1, urut: 'AABAB', bagian: {
    A: { akor: '1 1 6 5M 1 4 6 5M', nada: '1 - 1 1 5 - - 4|3 - 2 1 5 - - -|6 - 6 6 10 - - 9|9 - 7# - 5 - - -|8 - 8 8 12 - - 11|11 - 10 - 8 - 6 -|8 - 10 - 8 - 6 -|7# - - - 9 - - -' },
    B: { akor: '6 7 1 1 4 1 5M 5M', nada: '10 - - - 8 - 6 -|9 - - - 7 - 4 -|8 - - - 10 - 12 -|12 - 11 10 8 - - -|11 - - - 8 - 6 -|10 - - - 8 - 5 -|9 - 7# - 9 - 12 -|11 - 9 - 7# - - -', drum: 'paruh' } } },
  // dungeon: satu dasar, tiap region beda kunci, tempo, warna suara, bas, dan drum
  dun1: { bpm: 100, kunci: 57, skala: 'minor', duti: .25, bas: 'R.R.O.5.', arp: '0.1.2.1.0.1.2.3.', drum: 'dungeon', gema: .35, pad: 1, urut: 'CABAB', bagian: MUS_DUNGEON },
  dun2: { bpm: 82, kunci: 62, skala: 'minor', duti: .125, bas: 'R-----5-', arp: '3.2.1.0.3.2.1.0.', drum: 'gua', gema: .5, pad: 1.3, urut: 'CABAB', bagian: MUS_DUNGEON },
  dun3: { bpm: 90, kunci: 59, skala: 'minor', duti: .5, bas: 'R..R..5.', arp: '....2...1...2...', drum: 'rawa', gema: .4, pad: 1, ayun: .25, urut: 'CABAB', bagian: MUS_DUNGEON },
  dun4: { bpm: 112, kunci: 55, skala: 'minor', duti: .25, bas: 'RRO.RR5.', arp: '0121012101210123', drum: 'mars', gema: .25, pad: 1, urut: 'CABAB', bagian: MUS_DUNGEON },
  mini: { bpm: 148, kunci: 59, skala: 'minor', duti: .25, bas: 'RRORRR5O', arp: '0.2.3.2.0.2.3.2.', drum: 'kejar', gema: .15, pad: .7, urut: 'AABAB', bagian: {
    A: { akor: '1 1 6 7 1 1 4 5M', nada: '8 8 . 8 10 - 9 8|8 - 7 - 5 - - .|6 6 . 6 8 - 10 8|9 - 7 - 4 - 7 9|8 8 . 8 10 - 9 8|12 - 11 10 8 - - .|11 - 10 8 6 - 8 -|9 - 8 - 7# - 9 -' },
    B: { akor: '6 6 7 7 1 1 5M 5M', nada: '10 - - 8 10 - 13 -|13 - 10 - 8 - - -|11 - - 9 11 - 14 -|14 - 11 - 9 - - -|12 - 10 12 15 - 12 -|10 - 8 - 5 - 8 -|9 - 9 8 7# - 5 -|7# 8 9 11 9 8 7# 5' } } },
  akhir: { bpm: 156, kunci: 60, skala: 'minor', duti: .25, bas: 'RRRORR5O', arp: '0121232101212321', drum: 'perang', gema: .2, pad: 1.2, urut: 'ABACAB', bagian: {
    A: { akor: '1 6 4 5M 1 6 7 5M', nada: '5 - 8 - 10 - 9 8|10 - - 8 6 - - 8|11 - 10 - 8 - 6 -|9 - - 8 7# - - -|12 - 10 - 8 - 10 12|13 - - 12 10 - 8 -|11 - 9 - 7 - 9 11|12 - 11 - 9 - 7# -' },
    B: { akor: '1 7 6 5M 1 7 6 5M', nada: '8 - - - - - 9 10|9 - - - - - 7 -|8 - - - 6 - 8 -|7# - - - 9 - - -|10 - - - 12 - 10 -|11 - - - 9 - 7 -|10 - 8 - 6 - 8 10|9 - - - 7# - - -', drum: 'paruh' },
    C: { akor: '4 1 5M 1 4 1 5M 5M', nada: '8 6 4 6 8 11 8 6|8 5 3 5 8 10 8 5|9 7# 5 7# 9 12 9 7#|10 8 5 8 10 12 - -|11 8 6 8 11 13 11 8|10 8 5 8 10 12 10 8|9 7# 5 7# 9 11 9 7#|12 - - - 14# - - -' } } },
};
for (const L of Object.values(MUS_LAGU)) for (const B of Object.values(L.bagian)) if (!B.bar) { // teks -> array, sekali di awal
  B.bar = B.nada.split('|').map(b => b.trim().split(/\s+/)); B.ak = B.akor.split(' ');
}

// ---------------- MESIN MUSIK ----------------
const MUS = { bus: null, lp: null, main: [], id: null, ingat: {}, nyala: false, tahan: 0, noise: null, duti: {}, lfo: null };
const MUS_DEPAN = .4, MUS_PUDAR = 1.6; // lookahead penjadwalan & lama crossfade (detik)

function musDerajat(L, d, naik = 0) { // derajat tangga nada -> nomor MIDI
  const k = d - 1, o = Math.floor(k / 7); return L.kunci + 12 * o + MUS_SKALA[L.skala][k - o * 7] + naik;
}
const musHz = m => 440 * 2 ** ((m - 69) / 12);
function musAkor(L, a) { const d = parseInt(a), M = a.endsWith('M') ? 1 : 0; return [musDerajat(L, d), musDerajat(L, d + 2, M), musDerajat(L, d + 4)]; }
const musLipat = (m, lo) => lo + ((m - lo) % 12 + 12) % 12; // geser oktaf ke rentang lo..lo+11

// sumber suara per AudioContext (dipisah supaya bisa dirender offline saat tes)
function musAlat(ac, X) {
  const n = ac.sampleRate, buf = ac.createBuffer(1, n, n), d = buf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  X.noise = buf;
  for (const q of [.125, .25, .5]) { // gelombang pulsa dengan lebar berbeda, harmoni dibatasi supaya tidak tajam
    const re = new Float32Array(20), im = new Float32Array(20); for (let k = 1; k < 20; k++) re[k] = 2 / (k * Math.PI) * Math.sin(Math.PI * k * q) * (1 - k / 26);
    X.duti[q] = ac.createPeriodicWave(re, im);
  }
  const l = ac.createOscillator(); X.lfo = ac.createGain(); l.frequency.value = 5.4; X.lfo.gain.value = 7; l.connect(X.lfo); l.start(); // vibrato
}
function musNada(ac, X, out, m, t, d, v, jenis, o = {}) {
  const s = ac.createOscillator(), g = ac.createGain();
  if (X.duti[jenis]) s.setPeriodicWave(X.duti[jenis]); else s.type = jenis;
  s.frequency.setValueAtTime(musHz(m), t);
  const a = o.a || .006, r = Math.min(.09, d * .4);
  g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.linearRampToValueAtTime(v * (o.tahan ?? .6), t + Math.max(a + .01, Math.min(d * .5, .16)));
  g.gain.setValueAtTime(v * (o.tahan ?? .6), t + Math.max(d - r, Math.min(d * .5, .16) + .012)); g.gain.linearRampToValueAtTime(0, t + d + .02);
  if (o.vib) X.lfo.connect(s.detune);
  s.connect(g); g.connect(out); s.start(t); s.stop(t + d + .04);
  if (o.vib) s.onended = () => { try { X.lfo.disconnect(s.detune); } catch (e) { } };
}
function musDerau(ac, X, out, t, d, v, f, tipe = 'highpass', f2) {
  const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = X.noise; q.type = tipe; q.frequency.setValueAtTime(f, t); if (f2) q.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.value = 0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  s.connect(q); q.connect(g); g.connect(out); s.start(t, Math.random() * .4); s.stop(t + d + .01);
}
function musTik(ac, X, out, t, v, f0, f1, d) { // kick & badan snare: nada yang meluncur turun
  const s = ac.createOscillator(), g = ac.createGain(); s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.value = 0; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g); g.connect(out); s.start(t); s.stop(t + d + .01);
}
function musPemain(ac, bus, id, t, u = 0) {
  const L = MUS_LAGU[id], P = { id, L, u, s: 0, t, kali: {}, out: ac.createGain(), gema: ac.createGain(), mati: 0 };
  const dl = ac.createDelay(1), fb = ac.createGain(), f = ac.createBiquadFilter(); // gema 3/16 ketukan untuk melodi
  dl.delayTime.value = 45 / L.bpm; fb.gain.value = .32; f.type = 'lowpass'; f.frequency.value = 2400; P.gema.gain.value = L.gema;
  P.gema.connect(dl); dl.connect(f); f.connect(fb); fb.connect(dl); f.connect(P.out);
  P.out.gain.value = 1; P.out.connect(bus);
  return P;
}
// jadwalkan satu langkah 1/16 lalu maju
function musLangkah(ac, X, P) {
  const L = P.L, nm = L.urut[P.u], B = L.bagian[nm], bar = P.s >> 4, s = P.s & 15, q = 15 / L.bpm, out = P.out;
  const ulang = (P.kali[nm] || 0) % 2, t = P.t + (L.ayun && s % 4 === 2 ? q * L.ayun * 2 : L.ayun && s % 4 === 3 ? q * L.ayun : 0);
  const ak = musAkor(L, B.ak[bar]), akhir = bar === B.bar.length - 1;
  if (s % 2 === 0) {
    const nada = B.bar[bar], i = s >> 1, x = nada[i];
    if (x !== '.' && x !== '-') {
      let n = 1; while (nada[i + n] === '-') n++;
      const m = musDerajat(L, parseInt(x), x.endsWith('#') ? 1 : 0), d = n * 2 * q * .94, o = { vib: n >= 3 };
      musNada(ac, X, out, m, t, d, .034, L.duti, o); musNada(ac, X, P.gema, m, t, d, .034, L.duti);
      if (ulang) { // putaran kedua: suara dua, nada akor terdekat di bawah melodi
        let h = 0; for (const c of ak) { let k = c; while (k > m - 3) k -= 12; while (k + 12 <= m - 3) k += 12; h = Math.max(h, k); }
        musNada(ac, X, out, h, t, d, .015, .5, o);
      }
    }
    const b = L.bas[i];
    if (b !== '.' && b !== '-') {
      let n = 1; while (L.bas[i + n] === '-') n++;
      const r = musLipat(ak[0], 34); musNada(ac, X, out, b === 'O' ? r + 12 : b === '5' ? r + 7 + (ak[2] - ak[0] - 7) : r, t, n * 2 * q * .9, .085, 'triangle', { tahan: .75 });
    }
  }
  if (s === 0 && L.pad) for (const c of ak) musNada(ac, X, out, musLipat(c, 55), t, 16 * q, .011 * L.pad, 'triangle', { a: .12, tahan: 1 });
  const ap = L.arp[ulang ? (s + 8) % 16 : s];
  if (ap !== '.') { const k = +ap, r = ak.map(c => musLipat(c, 64)).sort((a, b) => a - b); musNada(ac, X, out, r[k % 3] + 12 * Math.floor(k / 3), t, q * .8, .0095, .125, { tahan: .3 }); }
  const D = MUS_DRUM[B.drum || L.drum], isi = akhir && s >= 12; // isian snare di akhir bagian
  if (D.k[s] === 'x') musTik(ac, X, out, t, .13, 130, 42, .13);
  if (D.s[s] === 'x' || (isi && D.s)) { const v = isi && D.s[s] !== 'x' ? .025 + (s - 12) * .006 : .05; musDerau(ac, X, out, t, .12, v, 1800); musTik(ac, X, out, t, v * .8, 210, 120, .07); }
  if (D.h[s] === 'x') musDerau(ac, X, out, t, .035, s % 4 ? .013 : .02, 7500);
  P.t += q;
  if (++P.s >= B.bar.length * 16) { P.s = 0; P.kali[nm] = (P.kali[nm] || 0) + 1; P.u = (P.u + 1) % L.urut.length; }
}

// tema yang cocok dengan keadaan sekarang. undefined = biarkan yang sedang main, null = hening
function musTema() {
  if (G.mode === 'title') return 'judul';
  if (W.arena) { if ((G.flags.bobDown && !W.rekaman) || W.mons.some(m => m.type === 'author' && (m.dying || m.dead))) return null; return G.bossM || W.mons.some(m => m.fight) ? 'akhir' : 'dun4'; }
  if (G.bossM && !G.bossM.dead) return 'mini';
  if (W.home) return W.takhta && MUS_LAGU.takhta ? 'takhta' : 'desa';
  if (G.dun) return 'dun' + Math.max(1, Math.min(4, W.theme.region));
  return ['desa', 'padang', 'gua', 'rawa', 'citadel', MUS_LAGU.kerajaan ? 'kerajaan' : 'desa', MUS_LAGU.kampung ? 'kampung' : 'desa'][G.region]; // region -1 (baru keluar dungeon): tunggu
}
function musGanti(id) {
  const now = AC.currentTime;
  for (const P of MUS.main) if (!P.mati) {
    P.mati = now + MUS_PUDAR; MUS.ingat[P.id] = P.u; // kalau tema ini kembali, lanjut dari bagian terakhir
    P.out.gain.cancelScheduledValues(now); P.out.gain.setValueAtTime(P.out.gain.value, now); P.out.gain.linearRampToValueAtTime(0, P.mati);
  }
  MUS.id = id; if (!id) return;
  const P = musPemain(AC, MUS.bus, id, now + .08, MUS.ingat[id] || 0);
  P.out.gain.setValueAtTime(.0001, now); P.out.gain.linearRampToValueAtTime(1, now + (id === 'mini' || id === 'akhir' ? .25 : MUS_PUDAR)); MUS.main.push(P);
}
function musTick() {
  if (!MUS.nyala || AC.state !== 'running') return;
  const now = AC.currentTime, id = musTema(), vol = SYS_SET.bisu ? 0 : (SYS_SET.musik / 5) ** 2 * .55, jeda = G.mode === 'pause';
  if (id === undefined || id === MUS.id) MUS.tahan = 0;
  else { // tema boss langsung; keluar ruangan boss sebentar tidak langsung mengganti musik
    MUS.tahan = MUS.tahan || now;
    if (now - MUS.tahan >= (id === null || id === 'mini' || id === 'akhir' || !MUS.id ? 0 : MUS.id === 'mini' ? 2 : .4)) { MUS.tahan = 0; musGanti(id); }
  }
  MUS.bus.gain.setTargetAtTime(vol * (jeda ? .3 : G.mode === 'crash' || G.mode === 'cine' ? .25 : G.mode === 'hack' ? .6 : 1), now, .12);
  MUS.lp.frequency.setTargetAtTime(jeda ? 900 : 16000, now, .1);
  for (const P of MUS.main) {
    if (P.t < now - .05) P.t = now + .03; // tab sempat tertahan: lewati, jangan menumpuk nada
    while (P.t < now + MUS_DEPAN && (!P.mati || P.t < P.mati)) musLangkah(AC, MUS, P);
  }
  MUS.main = MUS.main.filter(P => { if (P.mati && now > P.mati + .6) { P.out.disconnect(); P.gema.disconnect(); return false; } return true; });
}
// aturan autoplay browser: AudioContext baru boleh berbunyi setelah interaksi pertama
function musMulai() {
  try {
    const ac = audioCtx(); if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => { });
    if (MUS.nyala) return;
    musAlat(ac, MUS); MUS.bus = ac.createGain(); MUS.bus.gain.value = 0; MUS.lp = ac.createBiquadFilter(); MUS.lp.type = 'lowpass'; MUS.lp.frequency.value = 16000;
    MUS.bus.connect(MUS.lp); MUS.lp.connect(ac.destination); MUS.nyala = true; setInterval(musTick, 80);
  } catch (e) { }
}
addEventListener('pointerdown', musMulai, true); addEventListener('keydown', musMulai, true);
document.addEventListener('visibilitychange', () => { if (AC && MUS.nyala) (document.hidden ? AC.suspend() : AC.resume()).catch(() => { }); });

// ---------------- EFEK SUARA KHAS ----------------
const MUS_SFX = { langkah: 0, item: 0, level: 0, w: OW };
const musSiap = () => MUS.nyala && AC.state === 'running' && !SYS_SET.bisu;
EXT.on('update', () => {
  if (W !== MUS_SFX.w) { MUS_SFX.w = W; if (musSiap()) musPintu(); }
  const p = G.p;
  if (G.mode !== 'play' || !p.moving || p.roll) { MUS_SFX.langkah = .1; return; }
  if (p.anim - MUS_SFX.langkah < .27 && p.anim >= MUS_SFX.langkah) return;
  MUS_SFX.langkah = p.anim; if (!musSiap()) return;
  const keras = W.home || W.dun || G.region === 4; // lantai batu/papan lebih nyaring dari rumput
  musDerau(AC, MUS, SFX, AC.currentTime, keras ? .045 : .06, keras ? .03 : .022, (keras ? 1500 : 750) * (.85 + Math.random() * .3), 'bandpass');
});
function musPintu() { // pintu & portal: embusan naik turun + dua nada
  const t = AC.currentTime, turun = W !== OW;
  musDerau(AC, MUS, SFX, t, .45, .05, turun ? 1800 : 350, 'bandpass', turun ? 250 : 2200);
  if (W.home) musTik(AC, MUS, SFX, t, .07, 170, 70, .09);
}
EXT.on('slash', (tier, crit) => {
  if (!musSiap()) return;
  const t = AC.currentTime, besar = tier === 'epic' || tier === 'mythic', f = (besar ? 2600 : 3400) * (.9 + Math.random() * .2);
  musDerau(AC, MUS, SFX, t, besar ? .17 : .11, .075, f, 'bandpass', f * .22);
  musNada(AC, MUS, SFX, besar ? 76 : 71, t, .05, .012, .125, { tahan: .2 });
  if (besar) musNada(AC, MUS, SFX, tier === 'mythic' ? 95 : 88, t + .03, .16, .014, 'triangle', { tahan: .3 });
  if (crit) musTik(AC, MUS, SFX, t, .09, 320, 70, .12);
  return true; // menggantikan beep bawaan
});
EXT.on('item', () => {
  if (!musSiap() || G.mode === 'shop' || AC.currentTime - MUS_SFX.item < .15) return; // toko sudah punya bunyinya sendiri
  const t = MUS_SFX.item = AC.currentTime;
  [76, 83].forEach((m, i) => musNada(AC, MUS, SFX, m, t + i * .06, .1, .022, .25, { tahan: .4 }));
});
EXT.on('level', () => {
  if (!musSiap() || AC.currentTime - MUS_SFX.level < 1) return;
  const t = MUS_SFX.level = AC.currentTime; // mengiringi chime bawaan yang berbunyi 0,3 detik kemudian
  [48, 60, 64, 67].forEach(m => musNada(AC, MUS, SFX, m, t + .3, .9, .02, 'triangle', { tahan: .7 }));
  [72, 76, 79, 84, 88].forEach((m, i) => musNada(AC, MUS, SFX, m, t + .64 + i * .07, i === 4 ? .5 : .1, .022, .25, { vib: i === 4 }));
});
