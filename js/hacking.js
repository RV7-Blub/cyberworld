'use strict';
// ============================================================
//  CYBERWORLD - hacking.js
//  Puzzle Locked Box: setelah memilih tool yang benar, pemain memecahkan puzzle singkat di jendela #hack.
//  port = baca hasil scan, password = deduksi dari profil, hash = kenali jenis & strategi, db = susun payload SQL.
//  Semua target fiktif dan dihitung di sini, tidak ada yang menyentuh jaringan. Dimuat setelah game.js.
// ============================================================

// ---------------- ALAT BANTU ----------------
const hkRi = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const hkPick = a => a[Math.floor(Math.random() * a.length)];
const hkSome = (a, n) => shuffle(a).slice(0, n);
const hkEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const hkChars = (cs, n) => { let s = ''; for (let i = 0; i < n; i++) s += cs[Math.floor(Math.random() * cs.length)]; return s; };
// tingkat 1..3 mengikuti level box (batasnya sesuai sebaran level tiap jenis gembok), 0 = box latihan Sensei
const HK_TIER = { password: [8, 18], port: [5, 8], hash: [15, 20], db: [20, 24] };
const hkTier = b => b.tut ? 0 : 1 + HK_TIER[b.lock].filter(l => b.lv >= l).length;
const HK_ARROW = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };

// ---------------- 1. PORT ----------------
// p = port bawaan, alt = port tidak lazim, fn = fungsi service, clue = petunjuk (tidak menyebut nama service)
const HK_SV = {
  ssh: { p: 22, alt: [2222, 8022], v: 'OpenSSH 9.6', fn: 'remote shell terenkripsi', clue: 'Pemilik box mengetik perintah dari jauh lewat remote shell yang terenkripsi.' },
  telnet: { p: 23, alt: [2323, 9023], v: 'Linux telnetd', fn: 'remote shell tanpa enkripsi', clue: 'Pemilik box masih memakai remote shell kuno yang mengirim semuanya sebagai teks polos.' },
  http: { p: 80, alt: [8000, 8081], v: 'nginx 1.24', fn: 'halaman web tanpa enkripsi', clue: 'Panel gembok berupa halaman web biasa, belum memakai TLS sama sekali.' },
  https: { p: 443, alt: [8443, 9443], v: 'nginx 1.24', fn: 'halaman web terenkripsi TLS', clue: 'Panel gembok berupa halaman web yang dilindungi sertifikat TLS.' },
  ftp: { p: 21, alt: [2121, 8021], v: 'vsftpd 3.0.5', fn: 'transfer berkas', clue: 'Kunci cadangan dititipkan di layanan transfer berkas klasik.' },
  smtp: { p: 25, alt: [2525, 8025], v: 'Postfix smtpd', fn: 'pengiriman email', clue: 'Gembok ini menerima kode lewat server pengirim email.' },
  domain: { p: 53, alt: [5300, 8053], v: 'dnsmasq 2.90', fn: 'penerjemah nama domain (DNS)', clue: 'Kodenya bocor dari server yang menerjemahkan nama domain menjadi alamat IP.' },
  mysql: { p: 3306, alt: [3307, 13306], v: 'MySQL 8.0', fn: 'database SQL', clue: 'Kombinasi gembok tersimpan di server database SQL.' },
  redis: { p: 6379, alt: [6380, 16379], v: 'Redis 7.2', fn: 'penyimpanan key-value di memori', clue: 'Kode gembok disimpan di memori, di layanan penyimpanan key-value.' },
};
// produk fiktif untuk tingkat 3
const HK_PROD = [['ssh', 'BoxSSH'], ['http', 'GerbangWeb'], ['ftp', 'KurirFTP'], ['mysql', 'LumbungDB'], ['smtp', 'PosKilat']];
const hkVer = s => s.split('.').map(Number);
const hkVerLt = (a, b) => { const x = hkVer(a), y = hkVer(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); return false; };
// satu-satunya penentu jawaban: dipakai puzzle dan tes
const hkPortOk = (d, r) => r.st === 'open' && r.sv === d.sv && (!d.fix || (r.prod === d.prod && hkVerLt(r.ver, d.fix)));
function hkGenPort(tier) {
  const names = Object.keys(HK_SV), used = new Set(), rows = [];
  const add = (sv, st, port, o) => { if (used.has(port)) return false; used.add(port); rows.push({ port, st, sv, txt: st === 'open' ? HK_SV[sv].v : '', ...o }); return true; };
  const odd = () => hkPick(['closed', 'filtered']), d = { rows };
  if (tier < 3) {
    d.sv = hkPick(names); const S0 = HK_SV[d.sv], rest = shuffle(names.filter(n => n !== d.sv));
    d.brief = S0.clue;
    if (tier === 2) { d.brief += ' Adminnya suka memindahkan service dari port bawaannya.'; add(d.sv, odd(), S0.p); add(d.sv, 'open', hkPick(S0.alt)); } else add(d.sv, 'open', S0.p);
    rest.slice(0, tier === 2 ? 5 : 4).forEach((n, i) => add(n, i === 0 ? odd() : 'open', tier === 2 && i > 2 ? hkPick(HK_SV[n].alt) : HK_SV[n].p));
  } else {
    const [a, c] = hkSome(HK_PROD, 2), mj = hkRi(1, 4), F = hkRi(10, 14), ports = shuffle([HK_SV[a[0]].p, ...HK_SV[a[0]].alt, HK_SV[a[0]].p + 4000]);
    d.sv = a[0]; d.prod = a[1]; d.fix = `${mj}.${F}`;
    const P = (q, ver, port) => add(q[0], 'open', port, { prod: q[1], ver, txt: `${q[1]} ${ver}` });
    P(a, `${mj}.${hkRi(2, 9)}`, ports[0]); // rentan: angka minor dibandingkan sebagai bilangan, jadi 2.9 lebih tua dari 2.10
    P(a, `${mj}.${F}`, ports[1]); P(a, hkPick([`${mj}.${F + hkRi(1, 5)}`, `${mj + 1}.${hkRi(0, 6)}`]), ports[2]);
    add(a[0], odd(), ports[3]);
    P(c, `${mj}.${hkRi(1, 9)}`, HK_SV[c[0]].p);
    for (const n of hkSome(names.filter(n => n !== a[0] && n !== c[0]), 2)) add(n, 'open', HK_SV[n].p);
    d.brief = `Buletin ${`BOX-20${hkRi(31, 39)}-0${hkRi(1, 9)}`} (fiktif): ${d.prod} sebelum versi ${d.fix} bisa dibuka tanpa login. Cari yang belum ditambal.`;
  }
  rows.sort((x, y) => x.port - y.port);
  d.ans = rows.findIndex(r => hkPortOk(d, r));
  return d;
}
function hkPortWhy(d, r) {
  if (r.st === 'closed') return `${r.port} closed: host-nya membalas, tapi tidak ada service yang mendengarkan di port itu.`;
  if (r.st === 'filtered') return `${r.port} filtered: firewall membuang paketnya, jadi kamu tidak bisa tersambung ke sana.`;
  if (r.sv !== d.sv || (d.prod && r.prod !== d.prod)) return d.prod ? `${r.txt} bukan ${d.prod}. Buletin itu tidak berlaku untuknya.` : `${r.sv} itu ${HK_SV[r.sv].fn}. Bukan itu yang dimaksud petunjuk.`;
  return `${r.txt} sudah ditambal. Bandingkan per bagian: ${r.ver} tidak lebih tua dari ${d.fix}.`;
}

// ---------------- 2. PASSWORD ----------------
const HK_ORG = { nama: ['Raka', 'Dewi', 'Bagas', 'Sinta', 'Yusuf', 'Laras', 'Galih', 'Nadia'], hewan: ['Miko', 'Oreo', 'Belang', 'Kimchi', 'Tofu', 'Pixel'], jenis: ['kucing', 'anjing', 'hamster', 'kelinci'],
  kota: ['Bandung', 'Malang', 'Solo', 'Padang', 'Ambon', 'Medan'], hobi: ['Futsal', 'Catur', 'Renang', 'Gitar', 'Badminton', 'Panahan'], anak: ['Arka', 'Zahra', 'Kenzo', 'Alya', 'Rara'] };
const hkPwText = c => c.map(o => o.v).join('');
function hkGenPw(tier) {
  if (tier === 0) { // box latihan: petunjuknya langsung menyebut jawabannya, percobaan tidak dibatasi
    const w = [{ v: 'Sudo', k: 'nama Sensei' }, { v: 'Kopi', k: 'minuman Sensei' }, { v: 'Desa', k: 'tempat tinggal' }], n = [{ v: '123', k: 'angka berurutan' }, { v: '2010', k: 'tahun buka dojo' }, { v: '99', k: 'angka kembar' }];
    return { parts: [w, n], label: ['KATA', 'ANGKA'], ans: [w[1], n[1]], marks: true, max: Infinity, live: true, rules: [], who: 'Sudo Sensei', facts: [['Minuman', 'Kopi'], ['Dojo buka', '2010']],
      notes: ['Sensei: "Password box latihanku itu minuman kesukaanku, disambung tahun dojo ini dibuka."'], cands: [[w[1], n[1]]] };
  }
  for (;;) {
    const nm = hkPick(HK_ORG.nama), ht = hkPick(HK_ORG.hewan), jn = hkPick(HK_ORG.jenis), kt = hkPick(HK_ORG.kota), hb = hkPick(HK_ORG.hobi), an = hkPick(HK_ORG.anak);
    const lahir = hkRi(1980, 1999), kerja = hkRi(2012, 2024), pg = hkRi(10, 98), dd = String(hkRi(1, 18)).padStart(2, '0') + String(hkRi(1, 12)).padStart(2, '0');
    const W0 = [{ v: nm, k: 'nama', c: 'Kata kuncinya cuma namanya sendiri.' }, { v: ht, k: 'nama ' + jn, c: `Kata kuncinya tertulis di mangkuk makan ${jn}-nya.` }, { v: kt, k: 'kota asal', c: 'Kata kuncinya tempat dia dibesarkan.' }, { v: hb, k: 'hobi', c: 'Kata kuncinya kegiatan yang dia lakukan tiap akhir pekan.' }];
    if (tier === 3) W0.push({ v: an, k: 'nama anak' });
    const N0 = [{ v: String(lahir), k: 'tahun lahir', yr: 1 }, { v: String(kerja), k: 'tahun masuk kerja', yr: 1 }, { v: String(pg), k: 'nomor punggung' }, { v: dd, k: 'tanggal lahir (DDMM)' }];
    const S0 = hkSome(['!', '@', '#', '_'], tier === 3 ? 4 : 3).map(v => ({ v, k: 'simbol' }));
    const parts = [shuffle(W0), shuffle(N0)], rules = [], notes = [], R = (t, ok) => rules.push({ t, ok });
    if (tier > 1) parts.push(S0);
    const noName = () => R('Tidak boleh memuat nama pemilik', c => c[0].k !== 'nama'), noYear = () => R('Tidak boleh memuat angka tahun', c => !c[1].yr);
    let hint = () => true;
    if (tier === 1) {
      const t = hkPick(W0); notes.push(t.c); hint = c => c[0] === t;
      if (t.k !== 'nama') noName();
      if (Math.random() < .5) noYear(); else { const L = t.v.length + 4; R(`Minimal ${L} karakter`, c => hkPwText(c).length >= L); }
    } else {
      const old = parts.map(hkPick);
      notes.push(`Password lamanya "${hkPwText(old)}" pernah bocor.`);
      R('Tidak boleh memakai bagian password lama', c => c.every((o, i) => o !== old[i]));
      if (old[0].k !== 'nama') noName();
      if (tier === 3 || Math.random() < .5) { const L = hkRi(8, 11); R(`Minimal ${L} karakter`, c => hkPwText(c).length >= L); }
      if (tier === 3 && Math.random() < .35) noYear();
    }
    let all = [[]]; for (const p of parts) all = all.flatMap(c => p.map(o => [...c, o]));
    const cands = all.filter(c => hint(c) && rules.every(r => r.ok(c)));
    if (cands.length < [0, 2, 5, 9][tier] || cands.length > [0, 4, 12, 18][tier]) continue;
    const facts = [['Nama', nm], ['Lahir', `${dd.slice(0, 2)}/${dd.slice(2)}/${lahir}`], ['Kerja sejak', kerja], ['Asal', kt], ['Peliharaan', `${jn} bernama ${ht}`], ['Hobi', `${hb} (punggung ${pg})`]];
    if (tier === 3) facts.push(['Anak', an]);
    return { parts, label: ['KATA', 'ANGKA', 'SIMBOL'], ans: hkPick(cands), marks: tier === 1, live: tier === 1, rules, notes, who: nm, facts, cands, max: Math.max(3, hkPwDepth(cands, tier === 1) + 1) };
  }
}
// umpan balik: tingkat 1 menandai tiap bagian, tingkat 2-3 hanya jumlah bagian yang benar
const hkPwFb = (g, a, marks) => marks ? g.map((o, i) => o === a[i] ? 1 : 0).join('') : String(g.filter((o, i) => o === a[i]).length);
// percobaan terbanyak yang dibutuhkan kalau pemain selalu menebak sesuai petunjuk dengan baik
function hkPwDepth(C, marks) {
  if (C.length < 2) return 1;
  let best = null, bn = Infinity;
  for (const g of C) { const m = {}; for (const a of C) if (a !== g) (m[hkPwFb(g, a, marks)] = m[hkPwFb(g, a, marks)] || []).push(a); const n = Math.max(...Object.values(m).map(x => x.length)); if (n < bn) { bn = n; best = m; } }
  return 1 + Math.max(...Object.values(best).map(x => hkPwDepth(x, marks)));
}

// ---------------- 3. HASH ----------------
const HK_HEX = '0123456789abcdef', HK_B64 = './ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789', HK_C64 = './0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
// m = mode hashcat, j = format john. Panjang dan awalan mengikuti format aslinya (karakter terakhir bcrypt & crypt hanya memuat sisa bit).
const HK_HASH = {
  md5: { n: 'MD5', m: 0, j: 'Raw-MD5', mk: () => hkChars(HK_HEX, 32), src: ['database forum web lama di server Linux', 'tabel user aplikasi PHP lama'], sign: '32 karakter hex dari aplikasi web, tanpa salt' },
  ntlm: { n: 'NTLM', m: 1000, j: 'NT', mk: () => hkChars(HK_HEX, 32), src: ['dump SAM dari komputer Windows', 'dump akun domain Active Directory'], sign: '32 karakter hex, tapi asalnya dari Windows' },
  sha1: { n: 'SHA-1', m: 100, j: 'Raw-SHA1', mk: () => hkChars(HK_HEX, 40), src: ['database aplikasi web tahun 2008', 'file konfigurasi aplikasi lama'], sign: '40 karakter hex' },
  sha256: { n: 'SHA-256', m: 1400, j: 'Raw-SHA256', mk: () => hkChars(HK_HEX, 64), src: ['database aplikasi internal', 'file konfigurasi service'], sign: '64 karakter hex' },
  bcrypt: { n: 'bcrypt', m: 3200, j: 'bcrypt', salt: true, mk: () => `$2b$${hkPick(['10', '12'])}$${hkChars(HK_B64, 21)}${hkChars('.Oeu', 1)}${hkChars(HK_B64, 30)}${hkChars([...HK_B64].filter((c, i) => i % 4 === 0), 1)}`, src: ['database aplikasi web modern'], sign: 'awalan $2b$, diikuti cost dan salt' },
  sha512crypt: { n: 'SHA-512 crypt', m: 1800, j: 'sha512crypt', salt: true, mk: () => `$6$${hkChars(HK_C64, 16)}$${hkChars(HK_C64, 85)}${hkChars('./01', 1)}`, src: ['/etc/shadow sebuah server Linux'], sign: 'awalan $6$, diikuti salt' },
};
const HK_WORDS = ['dragon', 'sunshine', 'monkey', 'football', 'princess', 'shadow', 'welcome', 'superman'];
const HK_CS = { u: 'ABCDEFGHJKLMNPQRSTUVWXYZ', l: 'abcdefghijkmnopqrstuvwxyz', d: '0123456789' };
const hkMask = a => a.map(([c, n]) => ('?' + c).repeat(n)).join('');
function hkGenHash(tier, tool) {
  const hc = tool === 'hashcat', all = Object.keys(HK_HASH);
  let scen = tier < 2 ? null : hkPick(['word', 'rule', 'mask']);
  const type = hkPick(tier < 2 ? ['md5', 'sha1', 'sha256', 'bcrypt'] : all.filter(k => scen !== 'mask' || !HK_HASH[k].salt)), H = HK_HASH[type];
  const pool = tier < 2 ? ['md5', 'sha1', 'sha256', 'bcrypt'] : all, hash = H.mk();
  const d = { type, hash, src: hkPick(H.src), scen, hc, step: 0, steps: [] };
  d.steps.push({ q: `Jenis hash apa ini? Pilih ${hc ? 'mode hashcat' : 'format john'} yang cocok.`, ans: type, opts: pool.slice().sort((a, b) => HK_HASH[a].m - HK_HASH[b].m).map(k => ({ id: k, a: hc ? `-m ${HK_HASH[k].m}` : `--format=${HK_HASH[k].j}`, b: HK_HASH[k].n })) });
  d.pw = hkPick(HK_WORDS);
  if (!scen) { d.args = hc ? '-a 0 box.hash rockyou.txt' : '--wordlist=rockyou.txt box.hash'; return d; }
  const U = hkRi(1, 2), L = hkRi(3, 4), D = hkRi(2, 3), good = [['u', U], ['l', L], ['d', D]];
  if (scen === 'word') d.intel = 'Password pemiliknya termasuk 100 password paling umum di dunia, tidak diubah sedikit pun.';
  if (scen === 'rule') { d.intel = 'Pemiliknya mengambil satu kata umum, membesarkan huruf pertamanya, lalu menempelkan tahun di belakang.'; d.pw = d.pw[0].toUpperCase() + d.pw.slice(1) + hkRi(2015, 2029); }
  if (scen === 'mask') { d.intel = `Password dibuat generator acak dengan pola tetap: ${U} huruf besar, ${L} huruf kecil, lalu ${D} angka.`; d.pw = good.map(([c, n]) => hkChars(HK_CS[c], n)).join(''); }
  const O = {
    word: { a: hc ? '-a 0 rockyou.txt' : '--wordlist=rockyou.txt', b: 'kata dari daftar password bocor, apa adanya' },
    rule: { a: hc ? '-a 0 rockyou.txt -r tahun.rule' : '--wordlist=rockyou.txt --rules', b: 'kata dari daftar, lalu diubah dengan aturan (kapital, tempel angka)' },
    brute: { a: hc ? '-a 3 ?a?a?a?a?a?a?a?a?a?a' : '--incremental', b: 'semua kombinasi karakter' },
    rainbow: { a: 'rainbow table', b: 'tabel hash siap pakai yang dihitung sebelumnya' },
  };
  const M = a => ({ a: (hc ? '-a 3 ' : '--mask=') + hkMask(a), b: '?u huruf besar, ?l huruf kecil, ?d angka' });
  let ids = ['word', 'rule', 'mask', 'brute'];
  if (scen === 'mask') O.mask = M(good); else O.mask = M([['d', 8]]);
  if (tier === 3 && scen === 'mask') { O.m2 = M([['l', L], ['u', U], ['d', D]]); O.m3 = M([['u', U], ['l', L + 1], ['d', D - 1]]); ids = ['word', 'mask', 'm2', 'm3', 'brute']; } // hanya satu mask yang urutan dan panjangnya pas
  if (H.salt) ids = tier === 3 ? [...ids, 'rainbow'] : ['word', 'rule', 'mask', 'rainbow'];
  d.steps.push({ q: 'Strategi mana yang paling efisien?', ans: scen, opts: shuffle(ids).map(id => ({ id, ...O[id] })) });
  d.args = hc ? O[scen].a.replace(/^(-a \d) /, '$1 box.hash ') : O[scen].a + ' box.hash';
  return d;
}
function hkHashWhy(d, id) { // penjelasan pilihan yang salah
  if (d.step === 0) {
    const a = HK_HASH[id], h = d.hash, c = h[0] === '$' ? `Hash ini diawali ${h.slice(0, h.indexOf('$', 1) + 1)}, tanda format crypt.` : `Hash ini ${h.length} karakter hex.`;
    if (h.length === 32 && (id === 'md5' || id === 'ntlm')) return `MD5 dan NTLM sama-sama 32 hex, jadi lihat asalnya: ${d.src}.`;
    return `${c} Ciri ${a.n}: ${a.sign}.`;
  }
  if (id === 'rainbow') return 'Hash ini memakai salt, jadi tabel yang dihitung sebelumnya tidak berguna.';
  if (id === 'brute') return 'Mencoba semua kombinasi bisa bertahun-tahun. Informasi tentang pemiliknya mempersempit pencarian.';
  if (id === 'word') return 'Password-nya tidak ada di daftar dalam bentuk persis seperti itu.';
  if (id === 'rule') return d.scen === 'word' ? 'Password-nya tidak diubah, jadi aturan hanya melipatgandakan pekerjaan.' : 'Password acak tidak berasal dari kata mana pun, jadi aturan kata tidak menolong.';
  return d.scen === 'mask' ? 'Urutan atau jumlah karakter di mask itu tidak sama dengan polanya.' : 'Mask itu hanya mencoba 8 angka, sedangkan password-nya berupa kata.';
}

// ---------------- 4. DATABASE ----------------
// Mesin SQL mini bergaya MySQL: cukup untuk menilai apa yang benar-benar terjadi pada query hasil susunan pemain.
function hkSqlTok(q) {
  const T0 = []; let i = 0;
  while (i < q.length) {
    const c = q[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#' || (c === '-' && q[i + 1] === '-' && (i + 2 >= q.length || /\s/.test(q[i + 2])))) break; // komentar sampai akhir baris
    if (c === "'" || c === '"') {
      const j = q.indexOf(c, i + 1); if (j < 0) throw { k: 'quote' };
      T0.push({ k: 'str', v: q.slice(i + 1, j) }); i = j + 1; continue;
    }
    const m = /^(\d+|\w+|[=(),*\-])/.exec(q.slice(i)); if (!m) throw { k: 'syntax', near: q.slice(i, i + 14) };
    T0.push(/^\d/.test(m[0]) ? { k: 'num', v: +m[0] } : /^\w/.test(m[0]) ? { k: 'id', v: m[0] } : { k: m[0], v: m[0] }); i += m[0].length;
  }
  return T0;
}
const hkNum = v => typeof v === 'number' ? v : parseFloat(v) || 0;
const hkSqlEq = (a, b) => typeof a === 'string' && typeof b === 'string' ? a.toLowerCase() === b.toLowerCase() : hkNum(a) === hkNum(b);
function hkSqlRun(q, db) {
  try {
    const T0 = hkSqlTok(q); let i = 0;
    const kw = w => T0[i] && T0[i].k === 'id' && T0[i].v.toUpperCase() === w, bad = () => { throw { k: 'syntax', near: T0[i] ? T0.slice(i, i + 3).map(t => t.v).join(' ') : 'akhir query' }; };
    const eat = w => { if (kw(w) || (T0[i] && T0[i].k === w)) i++; else bad(); };
    const prim = () => {
      const t = T0[i]; if (!t) bad();
      if (t.k === '(') { i++; const e = or(); eat(')'); return e; }
      if (t.k === 'num') { i++; return () => t.v; }
      if (t.k === 'str') { let s = ''; while (T0[i] && T0[i].k === 'str') s += T0[i++].v; return () => s; }
      if (t.k === 'id' && !/^(AND|OR|UNION|SELECT|FROM|WHERE)$/i.test(t.v)) { i++; return r => { if (!(t.v in r)) throw { k: 'col', near: t.v }; return r[t.v]; }; }
      bad();
    };
    const eq = () => { let a = prim(); while (T0[i] && T0[i].k === '=') { i++; const l = a, r = prim(); a = x => { const p = l(x), s = r(x); return hkSqlEq(p, s) ? 1 : 0; }; } return a; };
    const and = () => { let a = eq(); while (kw('AND')) { i++; const l = a, r = eq(); a = x => { const p = hkNum(l(x)), s = hkNum(r(x)); return p && s ? 1 : 0; }; } return a; };
    const or = () => { let a = and(); while (kw('OR')) { i++; const l = a, r = and(); a = x => { const p = hkNum(l(x)), s = hkNum(r(x)); return p || s ? 1 : 0; }; } return a; };
    const sel = () => {
      eat('SELECT'); let cols = [];
      if (T0[i] && T0[i].k === '*') { i++; cols = null; } else for (;;) { if (!T0[i] || T0[i].k !== 'id') bad(); cols.push(T0[i++].v); if (T0[i] && T0[i].k === ',') i++; else break; }
      eat('FROM'); const tb = T0[i] && db[T0[i].v]; if (!tb) bad(); const name = T0[i++].v;
      let w = () => 1; if (kw('WHERE')) { i++; w = or(); }
      cols = cols || Object.keys(tb[0]);
      return { n: cols.length, rows: tb.filter(r => hkNum(w(r))).map(r => ({ from: name, vals: cols.map(c => { if (!(c in r)) throw { k: 'col', near: c }; return r[c]; }), row: r })) };
    };
    const A = sel();
    while (kw('UNION')) { i++; const B = sel(); if (B.n !== A.n) throw { k: 'union', a: A.n, b: B.n }; A.rows.push(...B.rows); }
    if (i < T0.length) bad();
    return A;
  } catch (e) { if (e && e.k) return { err: e }; throw e; }
}
const HK_FIX = 'Pencegahan: prepared statement memisahkan perintah dari data, jadi input tidak pernah dibaca sebagai SQL.';
// kerangka soal: pre/post = query di kiri-kanan input, k = jumlah slot, good = susunan yang dimaksud
function hkDbTpl(tier) {
  const tb = hkPick(['users', 'akun', 'penjaga']), u = hkPick(['user', 'nama', 'login']), adm = hkPick(['admin', 'root', 'kepala']), item = hkPick(['barang', 'loot', 'arsip']);
  const q = hkPick(["'", "'", '"']), dq = q === "'" ? '"' : "'", cm = hkPick(['-- ', '-- ', '#']), x = q + 'bebas' + q;
  const users = [['tamu', 'tamu99'], [adm, 'x7#Qk2'], ['kurir', 'paket1']].map(([n, p], i) => ({ id: i + 1, [u]: n, pass: p }));
  const db = { [tb]: users, [item]: [['Patch Kit', 25], ['SSH key', 40], ['ransum CPU', 10]].map(([nama, harga], i) => ({ id: i + 1, nama, harga })) };
  const base = { db, tb, u, adm, par: u, strip: false }, komentar = `${q} menutup teks, lalu ${cm.trim()} membuat sisa query (termasuk cek password) jadi komentar.`;
  const T0 = {
    login: { pre: `SELECT * FROM ${tb} WHERE ${u} = ${q}`, post: `${q} AND pass = ${x}`, goal: 'admin', good: [adm, q, cm], decoy: [dq, ' OR '], why: komentar },
    angka: { par: 'id', pre: `SELECT * FROM ${item} WHERE id = `, post: '', goal: 'all', from: item, good: ['0', ' OR ', '1=1'], decoy: ['1=2', q], why: 'Input angka tanpa kutip bisa langsung ditambahi OR 1=1, syarat yang selalu benar.' },
    semua: { pre: `SELECT * FROM ${tb} WHERE ${u} = ${q}`, post: `${q} AND pass = ${x}`, goal: 'all', from: tb, good: [q, ' OR ', '1=1', cm], decoy: ['1=2', dq], why: `${q} menutup teks, OR 1=1 selalu benar, dan ${cm.trim()} membuang cek password.` },
    kurung: { pre: `SELECT * FROM ${tb} WHERE (${u} = ${q}`, post: `${q} AND pass = ${x})`, goal: 'admin', good: [adm, q, ')', cm], decoy: [dq, ' OR '], why: `Kurung yang dibuka query harus ditutup juga, baru ${cm.trim()} membuang sisanya.` },
    kurung2: { pre: `SELECT * FROM ${tb} WHERE ((${u} = ${q}`, post: `${q}) AND pass = ${x})`, goal: 'admin', good: [adm, q, '))', '-- '], decoy: [')', '--'], why: 'Dua kurung harus ditutup, dan di MySQL komentar -- wajib diikuti spasi.' },
    saring: { par: 'pass', strip: true, pre: `SELECT * FROM ${tb} WHERE ${u} = ${q}${adm}${q} AND pass = ${q}`, post: q, goal: 'all', from: tb, good: [q, ' OR ', `${q}1${q}`, `=${q}1`], decoy: [`=${q}2`, '-- '], why: `Tanpa komentar pun bisa: ${q}1${q}=${q}1${q} selalu benar, dan kutip penutup bawaan query melengkapinya.` },
    union: { par: 'nama', pre: `SELECT nama, harga FROM ${item} WHERE nama = ${q}`, post: q, goal: 'dump', good: [q, ` UNION SELECT ${u}, pass FROM ${tb} `, cm], decoy: [` UNION SELECT pass FROM ${tb} `, ` UNION SELECT id, ${u}, pass FROM ${tb} `, dq], why: 'UNION menempelkan hasil SELECT lain, asal jumlah kolomnya sama (di sini 2).' },
  };
  const id = hkPick([['login', 'angka'], ['login', 'angka'], ['semua', 'kurung'], ['kurung2', 'saring', 'union']][tier]);
  return { ...base, id, ...T0[id] };
}
const hkDbQuery = (d, idx) => { const p = idx.map(i => d.pcs[i]).join(''); return d.pre + (d.strip ? p.replace(/--|#/g, '') : p) + d.post; };
function hkDbCheck(d, idx) {
  const r = hkSqlRun(hkDbQuery(d, idx), d.db); if (r.err) return { ok: false, r };
  if (d.goal === 'admin') return { ok: r.rows.length > 0 && r.rows[0].row[d.u] === d.adm, r };
  if (d.goal === 'all') return { ok: r.rows.length === d.db[d.from].length, r };
  return { ok: r.rows.some(x => x.from === d.tb && x.vals.includes('x7#Qk2')), r };
}
function hkDbSolve(d) { // semua susunan yang mengisi tepat k slot dan berhasil
  const out = [], go = a => { if (a.length === d.k) { if (hkDbCheck(d, a).ok) out.push(a); return; } for (let i = 0; i < d.pcs.length; i++) if (!a.includes(i)) go([...a, i]); };
  go([]); return out;
}
function hkGenDb(tier) {
  for (;;) { const d = hkDbTpl(tier); d.k = d.good.length; d.pcs = shuffle([...d.good, ...d.decoy]); d.sols = hkDbSolve(d); if (d.sols.length === 1) return d; }
}
const HK_GOAL = { admin: d => `Masuk sebagai "${d.adm}" tanpa tahu password-nya (baris pertama hasil query = akun yang masuk).`, all: d => `Buat query mengembalikan semua baris tabel ${d.from}.`, dump: d => `Bocorkan kolom pass dari tabel ${d.tb} lewat pencarian barang.` };
function hkDbWhy(d, idx) {
  const c = hkDbCheck(d, idx), e = c.r.err, p = idx.map(i => d.pcs[i]).join(''), q = (d.pre.match(/['"]/) || [])[0];
  if (e) {
    if (e.k === 'quote') return 'Error: ada tanda kutip yang dibuka tapi tidak pernah ditutup.';
    if (e.k === 'col') return `Error: tidak ada kolom bernama ${e.near}. Teks tanpa kutip dianggap nama kolom.`;
    if (e.k === 'union') return `Error: UNION butuh jumlah kolom yang sama. SELECT pertama ${e.a} kolom, yang kedua ${e.b}.`;
    return `Error sintaks di dekat "${e.near}".` + (/--$|--\S/.test(p) && !/-- /.test(p) ? ' Di MySQL, -- baru jadi komentar kalau diikuti spasi.' : '');
  }
  if (q && d.id !== 'angka' && !p.includes(q)) return `0 baris. Seluruh input masih di dalam tanda ${q}, jadi hanya dianggap teks biasa.`;
  if (!c.r.rows.length) return '0 baris. Query-nya sah, tapi syaratnya tidak terpenuhi oleh baris mana pun.';
  if (d.goal === 'admin') return `Kamu masuk sebagai "${c.r.rows[0].row[d.u]}", bukan "${d.adm}".`;
  return `Hanya ${c.r.rows.length} baris yang keluar. Targetnya belum tercapai.`;
}
// query dengan warna: teks dalam kutip, komentar, dan bagian yang berasal dari input pemain
function hkSqlHtml(d, idx) {
  const q = hkDbQuery(d, idx), a = d.pre.length, z = q.length - d.post.length; let st = '', out = '', cur = null, run = '';
  const flush = () => { if (run) out += `<span class="${cur}">${hkEsc(run)}</span>`; run = ''; };
  for (let i = 0; i < q.length; i++) {
    const c = q[i]; let k;
    if (st === 'c') k = 'q-c'; else if (st) { k = 'q-s'; if (c === st) st = ''; }
    else if (c === '#' || (c === '-' && q[i + 1] === '-' && (i + 2 >= q.length || q[i + 2] === ' '))) { st = 'c'; k = 'q-c'; }
    else if (c === "'" || c === '"') { st = c; k = 'q-s'; } else k = 'q-n';
    if (i >= a && i < z) k += ' q-in';
    if (k !== cur) { flush(); cur = k; } run += c;
    if (i === a - 1 && !idx.length) { flush(); out += '<span class="q-cur">[ input ]</span>'; }
  }
  flush(); return out;
}

// ---------------- MESIN PUZZLE ----------------
// HKP = puzzle yang sedang dimainkan. Hasil: { win, perfect, why } atau null kalau keluar dengan Esc.
let HKP = null;
const HK_HELP = { port: '↑↓ / angka pilih · Enter serang · Esc keluar', hash: '↑↓ / angka pilih · Enter jawab · Esc keluar', password: '↑↓ bagian · ←→ / angka pilih · Enter coba · Esc keluar', db: 'panah / angka pilih · Enter pasang · Backspace hapus · Esc keluar' };
function hkPuzzle(tool, b) {
  const tier = hkTier(b), kind = b.lock, P = HKP = { kind, tool, b, tier, sel: 0, bad: 0, off: new Set(), msg: null, perfect: true };
  if (kind === 'port') { P.d = hkGenPort(tier); P.max = 2; }
  else if (kind === 'hash') { P.d = hkGenHash(tier, tool); P.max = 2; }
  else if (kind === 'db') { P.d = hkGenDb(tier); P.max = 3; P.put = []; }
  else { P.d = hkGenPw(tier); P.max = P.d.max; P.pick = P.d.parts.map(() => 0); P.log = []; P.left = P.d.cands; }
  $('hack').classList.add('hk-on'); $('hkPz').hidden = false; $('hkPz').scrollTop = 0;
  $('hfoot').textContent = HK_HELP[kind];
  hkRender();
  return new Promise(res => { P.res = res; });
}
function hkEnd(r) {
  const P = HKP; if (!P) return;
  HKP = null; $('hkPz').hidden = true; $('hkPz').innerHTML = ''; $('hack').classList.remove('hk-on');
  P.res(r);
}
// Esc: keluar tanpa penalti, box tetap terkunci
function hkCancel() {
  runHack.n++; G.hackCb = null; G.hackDone = false;
  hkEnd(null); $('hack').hidden = true; G.mode = 'play'; beep(300, .06);
}
function hkWin(why, hk) { const P = HKP; P.b.hk = hk; beep(900, .08); hkEnd({ win: true, perfect: P.perfect && !P.bad, why, kind: P.kind }); }
function hkMiss(msg, lose) { // jawaban salah: penjelasan, lalu gagal kalau percobaan habis
  const P = HKP; P.bad++; P.perfect = false; beep(140, .12, 'sawtooth', .03);
  if (P.bad >= P.max) return hkEnd({ win: false, why: msg + ' ' + lose, kind: P.kind });
  P.msg = ['bad', msg]; hkRender();
}
function hkList() { const P = HKP; return P.kind === 'port' ? P.d.rows.length : P.kind === 'hash' ? P.d.steps[P.d.step].opts.length : P.d.pcs.length + 1; }
function hkSubmit() {
  const P = HKP, d = P.d;
  if (P.kind === 'port') {
    const r = d.rows[P.sel], a = d.rows[d.ans];
    if (P.off.has(P.sel)) return hkSay('Port itu sudah kamu coba. Pilih yang lain.');
    if (P.sel === d.ans) return hkWin(d.fix ? `${r.prod} ${r.ver} lebih tua dari ${d.fix}, jadi celahnya masih ada. Pencegahan: rajin memasang patch.` : `Port ${r.port} open dan menjalankan ${r.sv}: ${HK_SV[r.sv].fn}.` + (r.port !== HK_SV[r.sv].p ? ' Memindahkan port tidak menyembunyikan service dari scan.' : ''), { ports: shuffle(d.rows.filter(x => x !== r)).map(x => [x.port, x.sv, x.st.padEnd(8)]), open: `${String(r.port).padEnd(5)}/tcp  open      ${r.sv}  ${r.txt}` });
    P.off.add(P.sel);
    return hkMiss(hkPortWhy(d, r), `Yang benar: port ${a.port} (${a.sv}${d.fix ? ', ' + a.txt : ''}).`);
  }
  if (P.kind === 'hash') {
    const s = d.steps[d.step], o = s.opts[P.sel], H = HK_HASH[d.type];
    if (P.off.has(P.sel)) return hkSay('Pilihan itu sudah kamu coba.');
    if (o.id !== s.ans) { P.off.add(P.sel); const g = s.opts.find(x => x.id === s.ans); return hkMiss(hkHashWhy(d, o.id), `Yang benar: ${g.b && !d.step ? g.b : g.a}.`); }
    if (d.step < d.steps.length - 1) { d.step++; P.sel = 0; P.off.clear(); beep(700, .06); P.msg = ['ok', `Benar, ${H.n}: ${H.sign}.`]; return hkRender(); }
    const more = d.scen === 'mask' ? 'Polanya diketahui, jadi mask hanya mencoba bentuk yang mungkin.' : d.scen === 'rule' ? 'Kata umum yang dimodifikasi tetap jatuh oleh wordlist + aturan.' : d.scen === 'word' ? 'Password umum langsung ketemu di wordlist.' : 'Kenali ciri hash dulu, baru pilih formatnya.';
    return hkWin(`${H.n} = ${H.sign}. ${more}`, { pw: d.pw, mode: H.m, name: H.n, fmt: H.j, cmd: d.hc ? `hashcat -m ${H.m} ${d.args}` : `john --format=${H.j} ${d.args}` });
  }
  if (P.kind === 'db') {
    const pay = P.put.map(i => d.pcs[i]).join('');
    if (P.put.length < d.k) return hkSay(`Isi dulu ${d.k} slotnya.`);
    if (hkDbCheck(d, P.put).ok) return hkWin(d.why + ' ' + HK_FIX, { payload: pay, par: d.par });
    const m = hkDbWhy(d, P.put);
    return hkMiss(m, `Payload yang benar: ${d.sols[0].map(i => d.pcs[i]).join('').trim()}`);
  }
  // password
  const g = P.pick.map((k, i) => d.parts[i][k]), txt = hkPwText(g), broke = d.rules.find(r => !r.ok(g));
  if (P.log.some(l => l.txt === txt)) return hkSay('Password itu sudah kamu coba.');
  if (d.live && broke) return hkSay(`Melanggar kebijakan: ${broke.t.toLowerCase()}. Pemiliknya tidak mungkin memakai itu.`);
  const names = g.map(o => o.k).join(' + ');
  if (g.every((o, i) => o === d.ans[i])) return hkWin(`"${txt}" = ${names}. Data pribadi mudah disimpulkan; pakai frasa acak dan password manager.`, { pw: txt });
  if (!P.left.some(c => c.every((o, i) => o === g[i]))) P.perfect = false; // tebakan yang sudah pasti salah menurut petunjuk
  const fb = hkPwFb(g, d.ans, d.marks); P.left = P.left.filter(c => hkPwFb(g, c, d.marks) === fb);
  P.log.push({ txt, g, fb }); P.bad++; beep(140, .12, 'sawtooth', .03);
  if (P.bad >= P.max) return hkEnd({ win: false, kind: 'password', why: `Akun terkunci setelah ${P.max} percobaan. Password-nya "${hkPwText(d.ans)}" (${d.ans.map(o => o.k).join(' + ')}). Coret kandidat yang bertentangan dengan tiap umpan balik.` });
  const n = g.filter((o, i) => o === d.ans[i]).length;
  P.msg = ['bad', P.tier === 0 ? 'Belum tepat. Lihat DATA PEMILIK: pilih Kopi (minuman), lalu 2010 (tahun dojo dibuka).' : broke ? `Melanggar kebijakan: ${broke.t.toLowerCase()}. Tetap terhitung: ${n} dari ${g.length} bagian benar.` : `${n} dari ${g.length} bagian benar.`];
  hkRender();
}
function hkSay(t) { HKP.msg = ['info', t]; beep(300, .05); hkRender(); }
function hkPut(i) { // pasang atau lepas satu potongan payload
  const P = HKP, k = P.put.indexOf(i); P.msg = null;
  if (k >= 0) P.put.splice(k, 1); else if (P.put.length < P.d.k) P.put.push(i); else return hkSay('Slot penuh. Klik potongan terpasang atau tekan Backspace untuk melepas.');
  P.sel = P.put.length === P.d.k ? P.d.pcs.length : i; beep(600, .04); hkRender();
}
function hkAct(a, n, m) { // klik mouse dan tombol angka lewat jalur yang sama
  const P = HKP; if (!P) return;
  if (a === 'esc') return hkCancel();
  if (a === 'go') return hkSubmit();
  if (a === 'del') { P.put.pop(); P.msg = null; P.sel = 0; return hkRender(); }
  if (a === 'part') { P.sel = n; if (m < P.d.parts[n].length) P.pick[n] = m; }
  else if (n >= hkList()) return;
  else if (P.kind === 'db') return n === P.d.pcs.length ? hkSubmit() : hkPut(n);
  else P.sel = n;
  beep(700, .03); hkRender();
}
function hkKey(code) {
  const P = HKP, dir = HK_ARROW[code], pw = P.kind === 'password';
  if (code === 'Escape') return hkCancel();
  if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'KeyE') return P.kind === 'db' && P.sel < P.d.pcs.length ? hkPut(P.sel) : hkSubmit();
  if (code === 'Backspace' && P.kind === 'db') return hkAct('del');
  const dg = /^(?:Digit|Numpad)([1-9])$/.exec(code);
  if (dg) return pw ? hkAct('part', P.sel, dg[1] - 1) : hkAct('pick', dg[1] - 1);
  if (!dir) return;
  if (pw && (dir === 'left' || dir === 'right')) { const n = P.d.parts[P.sel].length; P.pick[P.sel] = (P.pick[P.sel] + (dir === 'left' ? n - 1 : 1)) % n; }
  else { const n = pw ? P.d.parts.length : hkList(); P.sel = (P.sel + (dir === 'up' || dir === 'left' ? n - 1 : 1)) % n; }
  beep(700, .03); hkRender();
}
EXT.on('key', code => {
  if (G.mode !== 'hack') return;
  if (HKP) { hkKey(code); return true; }
  if (G.hackDone && code === 'Escape') { closeHack(); return true; }
});
$('hkPz').onclick = e => { const t = e.target.closest('[data-act]'); if (t && HKP) hkAct(t.dataset.act, +t.dataset.n, +t.dataset.m); };
$('hfoot').onclick = () => { if (G.mode === 'hack' && G.hackDone) closeHack(); };

// ---------------- TAMPILAN ----------------
const HK_VIEW = {
  port(P) {
    return `<div class="hk-brief">${hkEsc(P.d.brief)}</div><div class="hk-cap">Pilih satu port untuk diserang:</div><div class="hk-list hk-ports"><div class="hk-row head"><i></i><span>PORT</span><span>STATE</span><span>SERVICE</span><span>VERSION</span></div>` +
      P.d.rows.map((r, i) => `<div class="hk-row${i === P.sel ? ' sel' : ''}${P.off.has(i) ? ' off' : ''}" data-act="pick" data-n="${i}"><i>${i + 1}</i><span>${r.port}/tcp</span><span class="st-${r.st}">${r.st}</span><span>${r.sv}</span><span>${hkEsc(r.txt)}</span></div>`).join('') + '</div>';
  },
  hash(P) {
    const d = P.d, s = d.steps[d.step];
    return `<div class="hk-brief">Sumber: ${hkEsc(d.src)}.${d.intel && d.step ? ' ' + d.intel : ''}</div><div class="hk-hash">${hkEsc(d.hash)}</div><div class="hk-cap">panjang: ${d.hash.length} karakter</div>` +
      (P.tier < 2 ? '<div class="hk-note">Catatan: MD5 = 32 hex · SHA-1 = 40 hex · SHA-256 = 64 hex · bcrypt diawali $2b$</div>' : '') +
      `<div class="hk-cap b">${d.steps.length > 1 ? `Langkah ${d.step + 1}/${d.steps.length}. ` : ''}${s.q}</div><div class="hk-list hk-opts">` +
      s.opts.map((o, i) => `<div class="hk-row${i === P.sel ? ' sel' : ''}${P.off.has(i) ? ' off' : ''}" data-act="pick" data-n="${i}"><i>${i + 1}</i><b>${hkEsc(o.a)}</b><span>${hkEsc(o.b)}</span></div>`).join('') + '</div>';
  },
  password(P) {
    const d = P.d, g = P.pick.map((k, i) => d.parts[i][k]);
    return `<div class="hk-cols"><div class="hk-side"><div class="hk-cap b">DATA PEMILIK</div>${d.facts.map(([a, b]) => `<div class="hk-fact"><span>${a}</span>${hkEsc(b)}</div>`).join('')}` +
      `<div class="hk-cap b">PETUNJUK</div>${d.notes.map(t => `<div class="hk-li">${hkEsc(t)}</div>`).join('')}` +
      (d.rules.length ? `<div class="hk-cap b">KEBIJAKAN PASSWORD</div>${d.rules.map(r => `<div class="hk-li${d.live ? r.ok(g) ? ' yes' : ' no' : ''}">${r.t}</div>`).join('')}` : '') + '</div><div class="hk-main">' +
      d.parts.map((p, i) => `<div class="hk-part${i === P.sel ? ' cur' : ''}"><span class="hk-pl">${d.label[i]}</span>${p.map((o, k) => `<div class="hk-chip${k === P.pick[i] ? ' on' : ''}" data-act="part" data-n="${i}" data-m="${k}">${hkEsc(o.v)}</div>`).join('')}</div>`).join('') +
      `<div class="hk-pw">${hkEsc(hkPwText(g))}</div><div class="hk-log">` +
      (P.log.length ? P.log.slice(-6).map(l => `<div>${d.marks ? l.g.map((o, i) => `<span class="${l.fb[i] === '1' ? 'yes' : 'no'}">${hkEsc(o.v)}</span>`).join('') : hkEsc(l.txt)}<em>${d.marks ? l.fb.replace(/0/g, '').length : l.fb}/${l.g.length} benar</em></div>`).join('') : `<div class="dim">${d.marks ? 'Hijau = bagian itu benar, merah = salah.' : 'Tiap percobaan hanya memberi tahu jumlah bagian yang benar.'}</div>`) + '</div></div></div>';
  },
  db(P) {
    const d = P.d, sp = s => hkEsc(s.replace(/^ | $/g, '␣'));
    return `<div class="hk-brief">${hkEsc(HK_GOAL[d.goal](d))}${d.strip ? ' Filter di server menghapus -- dan # dari input.' : ''}</div><div class="hk-cap">Query di server (MySQL), berubah mengikuti susunanmu:</div><div class="hk-sql">${hkSqlHtml(d, P.put)}</div>` +
      `<div class="hk-slots">${Array.from({ length: d.k }, (_, i) => P.put[i] === undefined ? '<div class="hk-slot"></div>' : `<div class="hk-slot on" data-act="pick" data-n="${P.put[i]}">${sp(d.pcs[P.put[i]])}</div>`).join('')}</div>` +
      `<div class="hk-cap">Potongan payload (␣ = spasi), isi tepat ${d.k} slot:</div><div class="hk-pcs">${d.pcs.map((s, i) => `<div class="hk-chip${i === P.sel ? ' cur' : ''}${P.put.includes(i) ? ' used' : ''}" data-act="pick" data-n="${i}"><i>${i + 1}</i>${sp(s)}</div>`).join('')}</div>`;
  },
};
const HK_GO = { port: 'SERANG PORT INI', hash: 'JAWAB', password: 'COBA PASSWORD', db: 'JALANKAN QUERY' };
function hkRender() {
  const P = HKP, left = P.max - P.bad, ready = P.kind !== 'db' || P.sel === P.d.pcs.length;
  $('hkPz').innerHTML = `<div class="hk-top"><span>${P.tier ? 'TINGKAT ' + P.tier : 'LATIHAN'}</span><span class="${left === 1 ? 'low' : ''}">${P.max === Infinity ? 'percobaan bebas' : `sisa percobaan ${'■'.repeat(left)}${'□'.repeat(P.bad)}`}</span></div>` + HK_VIEW[P.kind](P) +
    `<div class="hk-msg ${P.msg ? P.msg[0] : ''}">${P.msg ? hkEsc(P.msg[1]) : ''}</div><div class="hk-btns"><div class="hk-go${ready ? ' cur' : ''}" data-act="go">${HK_GO[P.kind]}</div>${P.kind === 'db' ? '<div data-act="del">HAPUS</div>' : ''}<div data-act="esc">KELUAR</div></div>`;
}
// baris akhir di terminal; baris lama dibuang supaya penjelasannya selalu terlihat utuh
function hkTell(t, cls) { tline(t, cls); while (term.children.length > 1 && term.scrollHeight > term.clientHeight) term.removeChild(term.firstChild); }
const HK_LOSE = { port: ['Connection failed. IDS memblokir alamatmu.'], hash: ['0 password hashes cracked.'], password: ['[ERROR] account locked: terlalu banyak percobaan'], db: ['[CRITICAL] WAF memblokir permintaanmu'] };
async function hkLose(r) {
  for (const t of HK_LOSE[r.kind]) { tline(t, 'bad'); shakeLock(); await sleep(300); }
}
const hkBonusOf = (b, r) => r.perfect && !b.tut ? 5 + b.lv * 2 : 0;
const hkFoot = (b, r) => !r.win ? 'GAGAL! Box masih terkunci.  [E] tutup' : (hkBonusOf(b, r) ? `SEMPURNA! Bonus +${hkBonusOf(b, r)} ALK.  ` : 'BOX TERBUKA!  ') + '[E] ambil isinya';
function hkBonus(b, r) { const n = hkBonusOf(b, r); if (n) addCoin('alk', n, b.x * TS + 8, b.y * TS - 26); }
// petunjuk John kalau tool-nya sudah benar tapi puzzlenya gagal terus
const HK_JOHN = {
  port: ['Tool-mu sudah benar. Cuma port open yang bisa dimasuki: coret dulu yang closed dan filtered, baru cocokkan service-nya dengan petunjuk.', 'Nomor port cuma kebiasaan, yang penting kolom SERVICE dan VERSION. Ingat, versi 2.9 lebih tua dari 2.10.'],
  password: ['Baca kebijakannya dulu dan coret bagian yang dilarang. Baru menebak dari sisanya.', 'Ganti satu bagian saja tiap percobaan. Dari perubahan jumlahnya, kamu tahu bagian mana yang benar.'],
  hash: ['Lihat awalannya dulu: $2b$ itu bcrypt, $6$ itu SHA-512 crypt. Kalau hex polos, hitung panjangnya: 32, 40, atau 64.', 'MD5 dan NTLM sama panjangnya. Bedakan dari asalnya: NTLM selalu dari Windows. Lalu cocokkan strategi dengan kebiasaan pemiliknya.'],
  db: ['Tutup dulu tanda kutipnya, dan kurungnya kalau ada. Setelah itu baru perintahmu dibaca sebagai SQL.', 'Sisa query setelah inputmu juga harus beres: buang dengan komentar, atau buat kutipnya berpasangan.'],
};
