'use strict';
// ============================================================
//  CYBERWORLD - keluarga.js
//  Setelah Bob kalah dan pemain punya rumah: cutscene alun-alun, tiga calon istri, pernikahan,
//  pilihan punya anak, lalu istri (kebun) dan anak (beres-beres) bekerja sendiri dan mengisi peti.
//  Dimuat paling akhir. Peti ada di js/peti.js.
// ============================================================

// ---------------- DATA ----------------
// tahap: 0 belum, 1 calon menunggu di alun-alun, 2 sudah menikah
const KEL = { tahap: 0, tunda: false, hint: false, kenal: {}, istri: null, nikahT: 0, tanya: false, anak: null, libur: false, bekalT: 0, anakT: 0, novaT: 0, hasil: {}, obrol: 0 };
const KEL_ANAK = { l: { nama: 'Kilo', sebut: 'anak laki-laki' }, p: { nama: 'Nanda', sebut: 'anak perempuan' } };
const KEL_ID = ['ruby', 'selena', 'nova'];
const CALON = {
  ruby: {
    nama: 'Ruby', asal: 'Kampung Open Source', kerja: 'petani', bonus: 'Hasil panennya selalu lebih 1.',
    kenal: ['Hai! Aku Ruby, petani dari Kampung Open Source. Maaf tanganku kotor, tadi mampir mencabut rumput alun-alun.', 'Di kampungku semua resep dibagikan. Resep sambalku sudah di-fork empat puluh kali. Yang asli tetap paling pedas.'],
    topik: ['Tanaman itu jujur. Disiram, dia tumbuh. Dilupakan, dia kering. Tidak ada yang namanya "di laptopku tumbuh kok".', 'Aku pernah menanam jagung di tengah badai. Panennya sedikit, ceritanya banyak.', 'Kalau punya kebun sendiri, aku mau satu petak khusus untuk gagal. Dari situ biasanya aku belajar.'],
    terima: ['Kamu serius? ...Serius ya.', 'Aku mau. Tapi aku ikut bawa cangkul, dan kamu tidak boleh protes soal tanah di lantai.'],
    janji: 'Aku janji menjaga kebun kita, juga orang yang sering lupa makan di dalamnya.',
    malam: ['Kebunnya sudah tidur. Kamu juga harusnya.', 'Dengar jangkrik itu? Di kampung, itu artinya build malam sudah hijau.'],
    rumah: ['Aku memindahkan pot di pojok tiga sentimeter. Rasanya jauh lebih benar.', 'Sambal ada di meja. Labelnya "aman". Labelnya bohong.', 'Kalau kamu masak Sambal Overclock, panggil aku. Takaranku bikin pedasnya tahan lebih lama.'],
  },
  selena: {
    nama: 'Selena', asal: 'Kerajaan Cipher', kerja: 'pustakawan', bonus: 'Menyiapkan bekal pemulih untukmu tiap 5 menit.',
    kenal: ['Selamat siang. Selena, pustakawan Kerajaan Cipher. Aku sudah membaca tentangmu. Tiga jilid.', 'Jilid ketiga berisi daftar box yang gagal kamu buka. Itu jilid yang paling tebal.'],
    topik: ['Rahasia yang baik itu bukan yang disembunyikan. Rahasia yang baik itu yang kuncinya dipegang orang yang tepat.', 'Aku menata buku menurut hash judulnya. Rapi sekali, dan tidak ada yang bisa menemukan apa pun.', 'Orang mengira aku pendiam. Sebenarnya aku cuma menunggu orang lain selesai mengirim.'],
    terima: ['Pertanyaanmu sudah kuverifikasi. Pengirimnya asli, isinya utuh.', 'Jawabanku: ya. Tanpa enkripsi, supaya semua orang bisa membacanya.'],
    janji: 'Aku janji menyimpan rahasiamu, dan mengingatkanmu makan sebelum berangkat.',
    malam: ['Satu bab lagi, lalu tidur. Aku sudah bilang begitu empat bab yang lalu.', 'Lampunya kubiarkan menyala. Kamu suka menabrak meja.'],
    rumah: ['Rak bukumu kususun ulang. Jangan khawatir, ada indeksnya. Indeksnya dua ratus halaman.', 'Aku menemukan catatan kakimu dari zaman Script Kiddie. Tulisannya "jangan panik". Manis sekali.', 'Sop Regenerasi itu resep dari jilid ketujuh. Kubantu mengaduk, ya. Khasiatnya jadi lebih lama.'],
  },
  nova: {
    nama: 'Nova', asal: 'Localhost Village', kerja: 'teknisi', bonus: 'Sesekali menaruh material sisa proyeknya di peti.',
    kenal: ['Yo! Nova. Teknisi desa. Kalau lampu alun-alun berkedip, itu aku yang sedang memperbaiki. Atau aku yang merusak.', 'Air mancur data itu juga aku yang rawat. Kemarin sempat menyembur ke atas sejauh dua atap. Itu fitur.'],
    topik: ['Semua barang bisa diperbaiki. Kecuali printer. Printer itu punya dendam.', 'Mandor Make bilang aku terlalu banyak sekrup sisa. Aku bilang dia terlalu sedikit imajinasi.', 'Waktu kamu melawan Bob, seluruh lampu desa redup. Aku berdiri di gardu semalaman supaya tidak padam.'],
    terima: ['Tunggu, tunggu. Ulangi. Aku mau merekamnya buat nada dering.', 'Iya! Aku mau! Tapi garasinya punyaku. Kita tidak punya garasi? Nanti kubuat.'],
    janji: 'Aku janji memperbaiki apa saja yang rusak di rumah kita, termasuk yang kurusak sendiri.',
    malam: ['Jangan kaget kalau ada bunyi "bzzt". Kaget kalau bunyinya berhenti.', 'Aku baru tidur kalau semua lampu indikator hijau. Punyamu masih kuning.'],
    rumah: ['Kompornya sekarang punya Bluetooth. Jangan tanya untuk apa.', 'Ada tiga sekrup sisa setelah aku membongkar pintu. Pintunya baik-baik saja. Mungkin.', 'Popcorn Cache itu keahlianku. Rahasianya di voltase kompor. Jangan ditiru.'],
  },
};
const kelIstri = () => CALON[KEL.istri];
const kelMalam = () => (G.night || 0) > .5;
const kelHujan = () => { if (HOME.x == null) return false; const w = CU.r[OW.reg[oat(HOME.x + 1, HOME.y)]]; return !!w && w.k === 'hujan'; };
const kelTamat = () => !!(G.flags.bobDown && G.flags.authorTalked);
const kelAcak = L => L[Math.random() * L.length | 0];

// ---------------- SPRITE ----------------
(() => {
  const R0 = { ruby: { hair: ramp5('#b8442c'), long: true, brow: '#6a2018', eye: '#2a6a3a' }, selena: { hair: ramp5('#5a4aa0'), long: true, brow: '#2a2050', eye: '#5a3a9a', glasses: true }, nova: { hair: ramp5('#28a0a0'), long: true, brow: '#10505a', eye: '#a05a18', band: C.o } };
  const baju = {
    ruby: { coat: ramp5('#4a9a4c'), pants: ramp5('#7a5030'), hat: ramp5('#e0b85a'), glove: ramp5(C.br), boot: RP.wood, belt: C.r },
    selena: { coat: ramp5('#4a5ab8'), pants: ramp5('#2c3260'), scarf: ramp5('#e8d8a0'), belt: C.y, robe: true, trim: C.y },
    nova: { coat: ramp5('#e08038'), pants: ramp5('#3a4a68'), glove: ramp5(C.gr), belt: C.c },
  };
  SPR.kelNikah = {};
  for (const id of KEL_ID) {
    SPR.npcF['kel_' + id] = person({ ...baju[id], ...R0[id] }); SPR.npc['kel_' + id] = SPR.npcF['kel_' + id][0];
    SPR.kelNikah[id] = person({ ...R0[id], band: '#ffb0c8', robe: true, coat: ['#8a7a9a', '#c8c0d8', '#ece8f4', '#ffffff', '#ffffff'], trim: '#ffb0c8', pants: RP.pants });
  }
  // anak: kepala besar, badan pendek. Urutan frame sama dengan person(): 0-1 napas, 2-5 jalan, 6-7 menyapu
  const kecil = (hair, coat, p) => [0, 1, 2, 3, 4, 5, 6, 7].map(f => art(20, 22, A => {
    const y = f === 1 || f === 3 || f === 5 ? 1 : 0, l = f === 2 ? 2 : 0, r = f === 4 ? 2 : 0, a = f > 5 ? (f === 6 ? -1 : 1) : 0, sk = RP.skin;
    if (p) for (const s of [-1, 1]) A.ell(10 + s * 7.4, 9 + y, 2, 3, hair); // kuncir dua
    A.box(6, 16, 3, 4 - l, ramp5('#3a4a70')); A.box(11, 16, 3, 4 - r, ramp5('#3a4a70')); A.p(6, 19 - l, 3, 2, C.dbr); A.p(11, 19 - r, 3, 2, C.dbr);
    A.poly([[6, 12 + y], [14, 12 + y], [15, 17 + y], [5, 17 + y]], coat); A.on(5, 15 + y, 10, 1, coat[4]);
    for (const s of [-1, 1]) { A.limb([[10 + s * 4, 13 + y], [10 + s * 6 + a * 2, 16 + y]], 1.3, 1.1, coat); A.p(10 + s * 6 + a * 2 - 1, 16 + y, 2, 2, sk[2]); }
    A.ell(10, 7.6 + y, 6, 5.6, [mix(sk[1], sk[2], .55), sk[2], sk[2], sk[3], sk[4]], { lum: .14, sep: sk[0] });
    for (const x of [6, 12]) { A.p(x, 7 + y, 2, 3, C.w); A.p(x + (x === 6 ? 1 : 0), 7 + y, 1, 3, '#24304e'); }
    A.p(5, 10 + y, 1, 1, '#f09a86'); A.p(14, 10 + y, 1, 1, '#f09a86'); A.p(9, 11 + y, 2, 1, sk[0]);
    A.ell(10, 5 + y, 6.8, 4.6, hair, { clip: (x, yy) => yy < 5.4 + y || x < 5 && yy < 9 + y || x > 15 && yy < 9 + y }); A.p(8, 2 + y, 3, 1, hair[4]);
    if (p) { A.p(2, 7 + y, 2, 1, C.r); A.p(16, 7 + y, 2, 1, C.r); } else A.p(10, y, 1, 1, hair[3]);
  }));
  // warna rambut anak mengikuti ibunya
  SPR.kelAnak = {}; for (const id of KEL_ID) SPR.kelAnak[id] = { l: kecil(R0[id].hair, ramp5('#3b8bd0'), false), p: kecil(R0[id].hair, ramp5('#e8a03c'), true) };
  SPR.item.sapu = spr(16, 16, R => { for (let i = 0; i < 9; i++) R(4 + i, 11 - i, 1, 2, C.lbr); R(1, 11, 5, 4, '#e0b85a'); R(1, 14, 5, 1, '#a8782c'); R(4, 10, 2, 2, C.r); });
  // gapura bunga pernikahan
  SPR.kelGapura = spr(72, 60, R => {
    for (const x of [4, 64]) { R(x, 14, 4, 46, C.br); R(x, 14, 1, 46, C.lbr); }
    for (let i = 0; i < 60; i++) { const u = i / 59, x = 6 + u * 60, y = 16 - Math.sin(u * Math.PI) * 12; R(Math.round(x), Math.round(y), 3, 3, LEAF[0][1 + i % 3]); }
    for (let i = 0; i < 13; i++) { const u = i / 12, x = Math.round(5 + u * 60), y = Math.round(15 - Math.sin(u * Math.PI) * 12), c = ['#ffb0c8', C.w, C.r, C.y][i % 4]; R(x, y, 4, 4, c); R(x + 1, y + 1, 2, 2, C.y); }
    for (const x of [3, 63]) for (let i = 0; i < 5; i++) { R(x + i % 2 * 3, 20 + i * 8, 3, 3, i % 2 ? '#ffb0c8' : C.w); R(x + 2 - i % 2 * 2, 24 + i * 8, 3, 2, LEAF[0][3]); }
  });
})();
const kelCermin = new Map(), kelBalik = F => { if (!kelCermin.has(F)) kelCermin.set(F, F.map(flipH)); return kelCermin.get(F); };

// ---------------- ADEGAN DI ALUN-ALUN ----------------
// ADG = { orang: [{ F, x, y }], pesta, gapura }. Hanya gambar, tidak padat, dan tidak ikut tersimpan.
let ADG = null;
const KEL_PANGGUNG = [VIL.x + 3, VIL.y]; // tepat di depan Sudo Sensei
const KEL_WARGA = [['cr_pos', -4, -1], ['cr_mirror', -3, 1], ['cr_tambang', 4, -1], ['cr_tabel', 3, 1], ['cr_kurir', -2, 3], ['cr_dimas', 2, 3]];
function kelKerumunan() {
  const [X, Y] = KEL_PANGGUNG;
  return KEL_WARGA.filter(([, x, y]) => !OW.solid[oat(X + x, Y + y)] && !OW.npcs.some(n => !n.gone && Math.abs(n.x - X - x) < 1 && Math.abs(n.y - Y - y) < 2)).map(([id, x, y]) => ({ F: SPR.npcF[id], x: (X + x) * TS + 8, y: (Y + y) * TS + 12 }));
}
function kelKePanggung(dir) {
  const p = G.p, [X, Y] = KEL_PANGGUNG, cari = [[0, 0], [0, 1], [-1, 0], [1, 1], [-1, 1], [0, 2]].map(([a, b]) => [(X + a) * TS + 8, (Y + b) * TS + 10]);
  [p.x, p.y] = cari.find(([x, y]) => !hitP(x, y)) || [VIL.x * TS + 8, (VIL.y + 3) * TS + 10]; p.dir = dir; p.moving = false; p.roll = null; p.inv = 0; // inv > 0 membuat pemain berkedip, dan hitungannya berhenti selama dialog
  if (JF) johnToPlayer();
  G.cam.x = p.x - VW / 2; G.cam.y = p.y - VH / 2; G.region = -1; G.regPend = -1; G.shots = []; G.eshots = []; G.bombs = []; G.lock = null;
}
const kelBisaAdegan = () => G.mode === 'play' && !G.place && !G.cine && !KD && !ADG && !patungHalangan();
const S_ = text => ({ who: 'Sudo Sensei', text });
function kelMulai() {
  cinema('BEBERAPA HARI KEMUDIAN...', 'Warga desa berkumpul di alun-alun.', () => { kelKePanggung('up'); ADG = { orang: kelKerumunan() }; }, () => dialog([
    S_('Ah, kamu datang juga. Tenang, tidak ada boss. Aku cuma memanggil warga supaya kelihatan resmi.'),
    S_('Dulu kamu bangun di desa ini tanpa apa-apa. Bahkan box latihan saja kamu tatap lama sekali.'),
    S_('Sekarang Bob sudah kalah, desa sudah aman, dan kamu sudah membangun rumahmu sendiri.\nRumah yang, kalau boleh jujur, sepi sekali.'),
    ...(G.flags.john ? [{ who: 'John the Ripper', text: 'Aku sering di sana, Sensei.' }, S_('Justru itu maksudku, John.')] : []),
    S_('Nak, server yang hebat pun butuh jaringan. Menurutku kamu sudah layak punya keluarga.'),
    { who: 'Sudo Sensei', text: 'Ada tiga orang yang ingin mengenalmu. Mereka datang atas kemauan sendiri, aku tidak memaksa siapa pun. Kamu siap bertemu mereka?', choices: ['Aku siap', 'Nanti dulu'], choose: kelJawab },
  ]));
}
function kelJawab(i) {
  ADG = null; G.iris = performance.now();
  if (i) { KEL.tunda = true; save(); return dialog([S_('Tidak apa-apa. Yang seperti ini jangan di-deploy hari Jumat.\nKalau sudah siap, bicaralah padaku.')]); }
  KEL.tunda = false; KEL.tahap = 1; kelCalonPasang(); save();
  dialog([S_('Bagus. Ruby, Selena, dan Nova menunggu di sekitar alun-alun.\nMengobrollah dengan ketiganya dulu. Jangan memilih dari ikonnya saja.')], () => { toast('Temui Ruby, Selena, dan Nova', 'Mereka ada di alun-alun Localhost Village.', 4500); chime(); });
}
// Sudo Sensei: dialog keluarga lebih dulu, lalu kembali ke tips biasa
const kelSenseiLama = NPC_TALK.sensei;
NPC_TALK.sensei = () => {
  if (kelTamat() && KEL.tahap === 0) {
    if (!(G.home.lv > 0)) { if (!KEL.hint) { KEL.hint = true; return dialog([S_('Desa sudah aman, Nak. Sekarang giliran hidupmu sendiri yang dibereskan.'), S_('Bangunlah rumah dulu. Temui Mandor Make, tab BANGUN. Setelah rumahmu berdiri, ada hal penting yang ingin kubicarakan.')]); } }
    else if (KEL.tunda) return dialog([{ who: 'Sudo Sensei', text: 'Soal keluarga itu, kamu sudah siap bertemu mereka?', choices: ['Aku siap', 'Nanti dulu'], choose: i => i ? say('Sudo Sensei', 'Baik. Tidak ada tenggat waktunya.') : kelJawab(0) }]);
  }
  if (KEL.tahap === 1 && !(NPC_TALK.sensei.n = !NPC_TALK.sensei.n)) return say('Sudo Sensei', KEL_ID.every(k => KEL.kenal[k]) ? 'Sudah mengobrol dengan ketiganya? Kalau hatimu sudah memilih, katakan langsung pada orangnya.' : 'Kenalan dulu dengan Ruby, Selena, dan Nova. Mereka ada di sekitar sini.');
  if (KEL.tahap === 2 && Math.random() < .3) return say('Sudo Sensei', KEL.anak ? `${KEL.anak.nama} kemarin bertanya kenapa jenggotku putih. Kubilang itu mode terang. Dia percaya.` : `Bagaimana kabar ${kelIstri().nama}? Ingat, komunikasi itu dua arah. Jangan cuma ping, balas juga.`);
  kelSenseiLama();
};

// ---- tiga calon ----
function kelCalonPasang() {
  const bebas = (x, y) => { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (OW.solid[oat(x + i, y + j)]) return false; return !inYard(x, y) && !plotAt(x, y) && !OW.npcs.some(n => Math.abs(n.x - x) < 3 && Math.abs(n.y - y) < 3) && Math.hypot(x * TS + 8 - G.p.x, y * TS + 8 - G.p.y) > 26; };
  [[-4, -4], [6, 3], [0, 5]].forEach(([a, b], k) => {
    const id = 'kel_' + KEL_ID[k]; if (OW.npcs.some(n => n.id === id)) return;
    for (let r = 0; r < 16; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const x = VIL.x + a + i, y = VIL.y + b + j; if (Math.max(Math.abs(i), Math.abs(j)) !== r || !bebas(x, y)) continue;
      OW.npcs.push({ id, name: CALON[KEL_ID[k]].nama, x, y, face: 'down' }); OW.solid[oat(x, y)] = 1; return;
    }
    console.warn('calon tidak mendapat tempat:', id);
  });
  if (W === OW) buildInter();
}
function kelCalonPergi() {
  for (const n of OW.npcs) if (n.id.startsWith('kel_')) OW.solid[oat(n.x, n.y)] = 0;
  OW.npcs = OW.npcs.filter(n => !n.id.startsWith('kel_')); if (W === OW) buildInter();
}
for (const id of KEL_ID) NPC_TALK['kel_' + id] = () => kelCalonBicara(id);
function kelCalonBicara(id) {
  const q = CALON[id], T0 = text => ({ who: q.nama, text });
  const menu = awal => dialog([...awal, { who: q.nama, text: KEL.kenal[id] > 1 ? 'Ada yang ingin kamu bicarakan lagi?' : 'Jadi, mau mengobrol apa?', choices: ['Mengobrol', 'Ajak menikah', 'Sampai nanti'], choose: i => {
    if (i === 0) { const k = KEL.kenal[id] || 1; KEL.kenal[id] = k + 1; return menu([T0(q.topik[(k - 1) % q.topik.length])]); }
    if (i === 1) kelLamar(id);
  } }]);
  if (KEL.kenal[id]) return menu([]);
  KEL.kenal[id] = 1; menu(q.kenal.map(T0));
}
function kelLamar(id) {
  const q = CALON[id], belum = KEL_ID.filter(k => !KEL.kenal[k]);
  if (belum.length) return say(q.nama, `Kamu bahkan belum mengobrol dengan ${belum.map(k => CALON[k].nama).join(' dan ')}. Kenalan dulu. Aku tidak ke mana-mana.`);
  dialog([{ who: 'SYSTEM', text: `${q.nama}, ${q.kerja} dari ${q.asal}.\n${q.bonus}\n> Menikah dengan ${q.nama}? Pilihan ini permanen.`, choices: ['Ya, aku yakin', 'Pikir dulu'], choose: i => {
    if (i) return say(q.nama, 'Pikirkan baik-baik. Aku lebih suka jawaban yang lambat tapi benar.');
    dialog(q.terima.map(text => ({ who: q.nama, text })), () => kelNikah(id));
  } }]);
}

// ---- pernikahan ----
function kelNikah(id) {
  const q = CALON[id];
  cinema('HARI PERNIKAHAN', `Seluruh Localhost Village datang. Beberapa lewat VPN.`, () => {
    kelCalonPergi(); kelKePanggung('down');
    ADG = { orang: [...kelKerumunan(), { F: SPR.kelNikah[id], x: G.p.x + 18, y: G.p.y + 1 }], pesta: true, gapura: [G.p.x + 9, G.p.y - 5] };
  }, () => dialog([
    S_('Warga sekalian! Hari ini dua proses yang berjalan sendiri-sendiri akan berbagi memori yang sama.'),
    { who: q.nama, text: q.janji },
    S_('Dan kamu, ROOT. Kamu berjanji menjaganya, mendengarkannya, dan tidak menjawab "nanti" untuk ketiga kalinya?'),
    { who: 'SYSTEM', text: '> ya' },
    ...(G.flags.john ? [{ who: 'John the Ripper', text: 'Aku tidak menangis. Ada debu di hash-ku.' }] : []),
    S_('Dengan ini kalian resmi terhubung. Koneksinya permanen, jadi rawat kabelnya baik-baik.'),
    S_('Ini hadiah dariku: sebuah PETI. Pasang di dalam rumahmu.\nHasil kebun dan barang yang dibereskan keluargamu akan disimpan di sana.'),
  ], () => {
    KEL.tahap = 2; KEL.istri = id; KEL.nikahT = KEL.bekalT = KEL.novaT = G.playT; ADG = null; kelReset();
    addItem('Peti'); save(); chime(); G.iris = performance.now();
    banner('SELAMAT MENEMPUH HIDUP BARU', `${q.nama} sekarang tinggal di rumahmu`, '#ffb0c8');
    setTimeout(() => toast('Peti didapat', `Pegang di hotbar, lalu pakai di lantai rumah. Taruh biji di dalamnya supaya ${q.nama} bisa menanam.`, 6500), 2600);
  }));
}

// ---------------- ANAK ----------------
function kelTanyaAnak() {
  const q = kelIstri(), T0 = text => ({ who: q.nama, text });
  dialog([T0('Hei, duduk sebentar. Aku mau membicarakan sesuatu.'), T0('Rumah ini sudah hangat. Kadang aku membayangkan ada suara kaki kecil berlarian di papan lantainya.'),
    { who: q.nama, text: 'Menurutmu bagaimana? Kamu mau kita punya anak? Aku bahagia apa pun jawabanmu.', choices: ['Ya, aku mau', 'Tidak, kita berdua saja', 'Nanti kita bicarakan'], choose: i => {
      KEL.tanya = true;
      if (i === 1) return dialog([T0('Berdua saja juga keluarga yang lengkap. Artinya jatah kuenya lebih besar.'), T0('Kalau suatu hari kamu berubah pikiran, bilang saja.')], save);
      if (i === 2) return dialog([T0('Tentu. Tidak perlu buru-buru. Bicaralah padaku kalau kamu sudah siap.')], save);
      dialog([{ who: q.nama, text: 'Sungguh? Aku senang sekali! Dalam hatimu, kamu membayangkan anak laki-laki atau perempuan?', choices: ['Laki-laki', 'Perempuan'], choose: k => kelLahir(k ? 'p' : 'l') }]);
    } }]);
}
function kelLahir(jk) {
  const q = kelIstri(), a = KEL_ANAK[jk];
  cinema('BEBERAPA TAHUN KEMUDIAN...', `Rumahmu tidak pernah sepi lagi.`, () => {
    KEL.anak = { jk, nama: a.nama }; KEL.anakT = G.playT; kelReset(); G.hp = maxHP(); G.cpu = maxCPU();
    if (W.home) { const [x, y] = kelDepan(1), [u, v] = kelDepan(-1); Object.assign(IST, { x, y, tunggu: 6 }); Object.assign(ANK, { x: u, y: v, tunggu: 6 }); }
  }, () => dialog([
    { who: a.nama, text: jk === 'l' ? 'AYAH PULANG! Ayah, lihat! Aku sudah bisa buka box! Isinya kaus kaki!' : 'Ayah! Aku membuat daftar semua barang di rumah. Ada 214. Yang hilang 3, semuanya punya Ayah.' },
    { who: q.nama, text: `Kami menamainya ${a.nama}, ingat? ${jk === 'l' ? 'Karena waktu lahir beratnya pas tiga kilo, dan dia baru belajar seribu kata.' : 'Diambil dari gerbang NAND. Dari satu gerbang itu, semua yang lain bisa dibangun.'}` },
    { who: a.nama, text: 'Mulai sekarang aku yang beres-beres rumah! Barang yang kutemukan kumasukkan ke peti, ya!' },
  ], () => { save(); banner('KELUARGA BERTAMBAH', `${a.nama} sekarang membantu di rumah`, '#ffcd75'); chime(); }));
}

// ---------------- GERAK ----------------
// Satu entitas bisa ada di luar (kebun) atau di dalam rumah. x / y berlaku untuk dunia tempat dia berada.
const kelBaru = () => ({ di: 'dalam', x: 0, y: 0, face: 1, anim: 0, moving: false, jalur: null, i: 0, aksi: null, tunggu: 0, diam: 0 });
let IST = kelBaru(), ANK = kelBaru(), kelDunia = null, kelScan = 0, kelTugas = null, kelJeda = 0, kelMasukT = 0, kelSiapT = 0, kelTegurT = -999;
function kelReset() { IST = kelBaru(); ANK = kelBaru(); kelDunia = null; kelTugas = null; }
const kelAda = E => KEL.tahap === 2 && (E === IST || !!KEL.anak) && (W === OW ? E.di === 'luar' : !!W.home && E.di === 'dalam');
const kelPintuLuar = () => [(HOME.x + 1) * TS + 8, (HOME.y + 2) * TS + 12];
function kelDepan(s) { // petak kosong di samping pemain
  const X = Math.floor(G.p.x / TS), Y = Math.floor((G.p.y - 2) / TS);
  for (const [i, j] of [[s, 0], [s, -1], [2 * s, 0], [s, 1], [0, -1], [0, 1], [-s, 0], [-s, -1]]) if (!W.solid[(Y + j) * W.w + X + i]) return [(X + i) * TS + 8, (Y + j) * TS + 12];
  return [G.p.x, G.p.y];
}
function kelAcakPetak() { const r = W.room; for (let n = 0; n < 60; n++) { const x = r.x + (Math.random() * r.w | 0), y = r.y + (Math.random() * r.h | 0); if (!W.solid[y * W.w + x] && !(x === W.door[0] && y >= W.door[1] - 1)) return [x, y]; } return W.door; }
// jalur terpendek ke petak yang memenuhi tuju(x, y), dicari paling jauh 30 petak dari E
function kelCari(E, tuju) {
  const w = W.w, sx = Math.floor(E.x / TS), sy = Math.floor((E.y - 2) / TS), s = sy * w + sx, dari = new Map([[s, s]]), q = [s];
  for (let h = 0; h < q.length; h++) {
    const i = q[h], x = i % w, y = i / w | 0;
    if (tuju(x, y) && !W.solid[i]) { const P = []; for (let k = i; k !== s; k = dari.get(k)) P.push(k); return P.reverse(); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X < 0 || Y < 0 || X >= w || Y >= W.h || Math.abs(X - sx) > 30 || Math.abs(Y - sy) > 30 || dari.has(j) || W.solid[j]) continue; dari.set(j, i); q.push(j); }
  }
  return null;
}
// true = sampai, false = masih berjalan, null = tidak ada jalan
function kelJalan(E, tuju, dt, v = 46) {
  if (!E.jalur) { E.jalur = kelCari(E, tuju); E.i = 0; if (!E.jalur) return null; }
  const k = E.jalur[E.i]; if (k == null) { E.jalur = null; E.moving = false; return true; }
  if (W.solid[k]) { E.jalur = null; return false; }
  const gx = (k % W.w) * TS + 8, gy = (k / W.w | 0) * TS + 12, dx = gx - E.x, dy = gy - E.y, d = Math.hypot(dx, dy), s = v * dt;
  E.moving = true; E.anim += dt; if (Math.abs(dx) > 1) E.face = dx < 0 ? -1 : 1;
  if (d <= s) { E.x = gx; E.y = gy; E.i++; } else { E.x += dx / d * s; E.y += dy / d * s; }
  return false;
}

// ---------------- KERJA ISTRI: KEBUN ----------------
function kelBiji(q) { const s = q.l && CROPS[q.l] ? CROPS[q.l].seed : null; return s && petiPunya(s) ? s : Object.keys(CROP_SEED).find(n => petiPunya(n)) || null; } // utamakan tanaman yang sama seperti sebelumnya
function kelKerja() { // tugas terdekat: panen, siram, lalu tanam
  if (KEL.libur || kelMalam() || kelHujan() || !(G.home.lv > 0)) return null;
  const F = plots(); let best = null, bd = 1e9;
  for (const k in F) {
    const q = F[k]; if (q.s) continue;
    const j = plotRipe(q) ? (petiTempat(q.c) ? 'panen' : null) : q.c ? (isWet(q) ? null : 'siram') : kelBiji(q) ? 'tanam' : null; if (!j) continue;
    const [x, y] = k.split(',').map(Number), d = Math.hypot(x * TS + 8 - IST.x, y * TS + 12 - IST.y) + { panen: 0, siram: 40, tanam: 80 }[j];
    if (d < bd) { bd = d; best = { j, x, y }; }
  }
  return best;
}
function kelKerjakan(t, lihat) {
  const q = plotAt(t.x, t.y), X = t.x * TS + 8, Y = t.y * TS + 8; if (!q || q.s) return;
  if (t.j === 'panen' && plotRipe(q)) {
    const n = q.c, c = CROPS[n], k = (c.n[0] + (Math.random() * (c.n[1] - c.n[0] + 1) | 0)) * (q.f ? PUPUK[q.f].mul : 1) + (KEL.istri === 'ruby' ? 1 : 0);
    if (!petiMasuk(n, k)) return;
    KEL.hasil[n] = (KEL.hasil[n] || 0) + k; q.l = n; q.c = null; q.g = 0; delete q.f;
    if (lihat) { floatText(X, Y - 20, `+${k} ke peti`, c.col); burst(X, Y - 6, [c.col, LEAF[0][3], LEAF[0][4]], 12, 40); beep(620, .05, 'square', .02); }
  } else if (t.j === 'siram' && q.c && !isWet(q)) {
    plotGrow(q); q.wet = G.playT + WET;
    if (lihat) { for (let i = 0; i < 8; i++) addPart({ x: X + (Math.random() - .5) * 12, y: Y - 14 - Math.random() * 6, vx: (Math.random() - .5) * 14, vy: 10, g: 210, fl: Y + (Math.random() - .5) * 8, life: .5, col: i % 2 ? C.c : C.lb, s: 1 }); beep(860, .05, 'triangle', .015); }
  } else if (t.j === 'tanam' && !q.c) {
    const s = kelBiji(q); if (!s || !petiKeluar(s)) return;
    Object.assign(q, { c: CROP_SEED[s], g: 0, at: G.playT }); if (lihat) { bits(X, Y, [CROPS[q.c].col, C.lg], 6, 8); beep(500, .05, 'triangle', .02); }
  }
}
const kelPetiMasalah = () => !PETI.list.length ? 'tanpa' : Object.values(plots()).some(q => plotRipe(q) && !petiTempat(q.c)) ? 'penuh' : '';
function kelIstriUpd(dt) {
  if ((kelScan -= dt) <= 0) { kelScan = .5; if (!IST.aksi && !(kelTugas && IST.jalur)) kelTugas = kelKerja(); }
  const t = kelTugas, dekat = W === OW && HOME.x != null && Math.hypot(G.p.x - (HOME.x + 1.5) * TS, G.p.y - (HOME.y + 1) * TS) < 420;
  IST.moving = false; IST.diam = t ? 0 : IST.diam + dt;
  if (W === OW ? !dekat : !W.home || IST.di === 'luar') { // tidak terlihat pemain: satu pekerjaan tiap 5 detik, tanpa animasi
    if (W.home && !t && IST.diam > 5) { IST.di = 'dalam'; [IST.x, IST.y] = [W.door[0] * TS + 8, W.door[1] * TS + 12]; IST.jalur = null; return; } // pulang lewat pintu
    if (W !== OW || !dekat) { IST.jalur = IST.aksi = null; if (!W.home) { IST.di = t || IST.diam < 5 ? 'luar' : 'dalam'; [IST.x, IST.y] = kelPintuLuar(); } }
    if (t && (kelJeda += dt) > 5) { kelJeda = 0; kelKerjakan(t, false); kelTugas = null; kelScan = 0; }
    return;
  }
  if (W.home) { // di dalam rumah bersama pemain
    if (IST.tunggu > 0) { IST.tunggu -= dt; return; }
    if (t) { const r = kelJalan(IST, (x, y) => x === W.door[0] && y === W.door[1], dt); if (r !== false) { IST.di = 'luar'; IST.jalur = null; } return; }
    return kelSantai(IST, dt, 4);
  }
  // di kebun, terlihat pemain
  if (IST.di === 'dalam') { if (t) { IST.di = 'luar'; [IST.x, IST.y] = kelPintuLuar(); IST.jalur = null; } return; }
  if (IST.tunggu > 0) { IST.tunggu -= dt; return; }
  if (IST.aksi) { if ((IST.aksi.t += dt) > .9) { kelKerjakan(IST.aksi, true); IST.aksi = null; kelTugas = null; kelScan = 0; IST.tunggu = .35; } return; }
  if (!t) { if (IST.diam > 6 && kelJalan(IST, (x, y) => x === HOME.x + 1 && y === HOME.y + 2, dt) !== false) { IST.di = 'dalam'; IST.jalur = null; } return; }
  const r = kelJalan(IST, (x, y) => Math.abs(x - t.x) + Math.abs(y - t.y) <= 1, dt);
  if (r === false) return;
  if (r === null) [IST.x, IST.y] = kelPintuLuar(); // terkurung: mulai lagi dari pintu, pekerjaannya tetap selesai
  IST.face = t.x * TS + 8 < IST.x ? -1 : 1; IST.aksi = { ...t, t: 0 };
}
function kelSantai(E, dt, jeda) { // berjalan pelan ke petak acak di dalam rumah
  if (!E.tuju) { E.tuju = kelAcakPetak(); E.jalur = null; }
  const [gx, gy] = E.tuju; if (kelJalan(E, (x, y) => x === gx && y === gy, dt, E === ANK ? 58 : 34) === false) return false;
  E.tuju = null; E.tunggu = jeda + Math.random() * jeda; return true;
}

// ---------------- KERJA ANAK: BERES-BERES ----------------
const KEL_TEMUAN = [['Serat', 1, 3], ['Kayu', 1, 2], ['Batu', 1, 2], ['Biji Kentang', 1, 2], ['Biji Tomat', 1, 1], ['alk', 8, 20], ['Serat', 1, 2]];
const KEL_ANAK_T = 150, KEL_NOVA_T = 240, KEL_BEKAL_T = 300; // detik waktu main
const KEL_SISA = [['Kayu', 2, 4], ['Batu', 2, 4], ['Bijih Besi', 1, 1], ['Serat', 2, 4]];
const kelUndi = L => { const [n, a, b] = kelAcak(L); return [n, a + (Math.random() * (b - a + 1) | 0)]; };
function kelTemu(L, E) {
  const [n, k] = kelUndi(L); if (!PETI.list.length) return;
  if (n === 'alk') PETI.alk += k; else if (!petiMasuk(n, k)) return;
  KEL.hasil[n] = (KEL.hasil[n] || 0) + k;
  if (E && kelAda(E)) { floatText(E.x, E.y - 26, `+${k} ${n === 'alk' ? 'ALK' : n} ke peti`, C.y); beep(760, .05, 'square', .02); }
}
function kelAnakUpd(dt) {
  if (G.playT - KEL.anakT > KEL_ANAK_T) { KEL.anakT = G.playT; if (!kelMalam()) kelTemu(KEL_TEMUAN, ANK); }
  ANK.moving = false; if (!W.home) return;
  if (ANK.tunggu > 0) { ANK.tunggu -= dt; if (ANK.sapu && Math.random() < dt * 9) addPart({ x: ANK.x + ANK.face * 9 + (Math.random() - .5) * 6, y: ANK.y - 1, vx: ANK.face * 14, vy: -8, life: .45, col: '#b8a888', s: 1 }); return; }
  ANK.sapu = false; if (kelSantai(ANK, dt, kelMalam() ? 5 : 2)) ANK.sapu = !kelMalam();
}

// ---------------- LOOP ----------------
EXT.on('update', dt => {
  if (ADG && ADG.pesta && Math.random() < dt * 40) G.parts.push({ x: G.cam.x + Math.random() * VW, y: G.cam.y + Math.random() * VH * .5, vx: (Math.random() - .5) * 20, vy: 22 + Math.random() * 22, life: 2.6, max: 2.6, col: kelAcak(['#ffb0c8', C.w, C.y, C.r]), s: 2 });
  if (G.mode !== 'play') return;
  if (KEL.tahap === 0) {
    if (KEL.tunda || !kelTamat()) return;
    if ((kelSiapT = kelBisaAdegan() ? kelSiapT + dt : 0) < 6) return;
    if (G.home.lv > 0) { kelSiapT = 0; kelMulai(); } else if (!kelMulai.toast) { kelMulai.toast = true; if (!KEL.hint) toast('Sudo Sensei ingin bicara', 'Temui dia di alun-alun Localhost Village.', 4500); }
    return;
  }
  if (KEL.tahap !== 2) return;
  if (W !== kelDunia) { // pindah dunia: posisi lama tidak berlaku lagi
    kelDunia = W; kelMasukT = 0; for (const E of [IST, ANK]) Object.assign(E, { jalur: null, aksi: null, tuju: null, tunggu: 0, sapu: false }); kelTugas = null; kelScan = 0;
    if (W.home) { for (const E of [IST, ANK]) { const [x, y] = kelAcakPetak(); E.x = x * TS + 8; E.y = y * TS + 12; } if (!KEL.anak && !KEL.tanya && G.playT - KEL.nikahT > 40) IST.di = 'dalam'; }
    else if (W === OW) { [IST.x, IST.y] = kelPintuLuar(); if (kelKerja()) IST.di = 'luar'; }
  }
  if (W.home && (kelMasukT += dt) > 1.2 && !KEL.anak && !KEL.tanya && G.playT - KEL.nikahT > 40 && !kelHalang()) { IST.di = 'dalam'; [IST.x, IST.y] = kelDepan(1); IST.jalur = null; IST.tunggu = 3; IST.face = -1; return kelTanyaAnak(); }
  kelIstriUpd(dt); if (KEL.anak) kelAnakUpd(dt);
  if (KEL.istri === 'nova' && G.playT - KEL.novaT > KEL_NOVA_T) { KEL.novaT = G.playT; kelTemu(KEL_SISA, IST); }
  if (!KEL.libur && G.t - kelTegurT > 300 && (W === OW || W.home) && Object.values(plots()).some(plotRipe)) { // hasil panen menunggu tempat
    const m = kelPetiMasalah(); if (m) { kelTegurT = G.t; toast(m === 'penuh' ? 'Peti di rumah penuh' : 'Belum ada peti di rumah', `${kelIstri().nama} tidak bisa menyimpan hasil panen. ${m === 'penuh' ? 'Kosongkan petinya.' : 'Pasang Peti di dalam rumah.'}`, 4500); }
  }
});
const kelHalang = () => !!(G.place || G.cine || ADG);

// ---------------- BICARA ----------------
function kelKabar() { // laporan kebun dan peti, lalu catatan hasilnya dikosongkan
  const F = Object.values(plots()).filter(q => !q.s), n = f => F.filter(f).length, h = Object.entries(KEL.hasil).map(([k, v]) => `${v} ${k === 'alk' ? 'ALK' : k}`), m = kelPetiMasalah(); KEL.hasil = {};
  const L = [F.length ? `Ada ${F.length} petak: ${n(q => q.c && !plotRipe(q))} sedang tumbuh, ${n(plotRipe)} siap panen, ${n(q => !q.c)} kosong.` : 'Kebunnya belum ada petak. Cangkul dulu tanah di sekitar rumah, nanti kuurus.', h.length ? `Yang masuk peti sejak laporan terakhir: ${h.join(', ')}.` : 'Belum ada yang masuk peti sejak laporan terakhir.'];
  if (m) L.push(m === 'penuh' ? 'Petinya penuh, jadi panennya kubiarkan di pohon dulu.' : 'Kita belum punya peti di rumah, jadi panennya belum kupetik.');
  else if (n(q => !q.c) && !Object.keys(CROP_SEED).some(petiPunya)) L.push('Petak kosongnya butuh biji. Taruh saja di peti, nanti kutanam.');
  if (KEL.libur) L.push('Kebunnya masih kamu urus sendiri, sesuai permintaanmu.');
  dialog(L.map(text => ({ who: kelIstri().nama, text })));
}
function kelSapa() {
  const q = kelIstri(), m = kelPetiMasalah(), L = [];
  if (m === 'penuh') L.push('Petinya penuh. Aku sudah coba menekan tutupnya. Tutupnya menang.');
  if (kelHujan()) L.push('Hujan begini tanaman menyiram dirinya sendiri. Hari libur yang turun dari langit.', 'Kalau hujan, aku di dalam saja. Kebunnya sudah diurus awan.');
  if (kelMalam()) L.push(...q.malam);
  if (G.hp < maxHP() * .5) L.push('Kamu berdarah di lantai. Duduk dulu, lalu tidur. Kasurnya bukan hiasan.');
  if (KEL.anak) L.push(`${KEL.anak.nama} menyapu lantai yang sama tiga kali. Katanya itu "replikasi".`, `Tadi ${KEL.anak.nama} bertanya kamu kerja apa. Kubilang kamu memukul slime. Dia mau ikut.`);
  if (!L.length || Math.random() < .5) L.push(...(IST.di === 'luar' ? ['Awas, jangan diinjak. Yang itu baru kusiram.', 'Tanahnya bagus hari ini. Gembur, seperti kode yang baru dirapikan.'] : q.rumah), 'Pulang dengan selamat itu fitur favoritku darimu.');
  return kelAcak(L);
}
function kelIstriBicara() {
  const q = kelIstri(); IST.face = G.p.x < IST.x ? -1 : 1; IST.tunggu = Math.max(IST.tunggu, 1);
  const P = [['Mengobrol', () => say(q.nama, q.topik.concat(q.rumah)[KEL.obrol++ % (q.topik.length + q.rumah.length)])], ['Kabar kebun', kelKabar]];
  if (KEL.istri === 'selena') P.push(['Minta bekal', kelBekal]);
  if (!KEL.anak && KEL.tanya) P.push(['Soal anak', kelTanyaAnak]);
  P.push([KEL.libur ? 'Tolong urus kebun lagi' : 'Kebun biar aku saja', () => { KEL.libur = !KEL.libur; kelTugas = null; IST.aksi = IST.jalur = null; say(q.nama, KEL.libur ? 'Baik, kebunnya kuserahkan padamu. Aku istirahat dulu.' : 'Siap! Aku ambil gembornya.'); }], ['Sampai nanti', () => { }]);
  dialog([{ who: q.nama, text: kelSapa(), choices: P.map(p => p[0]), choose: i => P[i][1]() }]);
}
function kelBekal() {
  const sisa = KEL_BEKAL_T - (G.playT - KEL.bekalT);
  if (sisa > 0) return say('Selena', `Bekalnya belum matang. Kembali sekitar ${minTxt(sisa)} lagi. Jangan mengintip panci.`);
  KEL.bekalT = G.playT; say('Selena', 'Ini, sudah kubungkus. Ada catatan di dalamnya, jangan dibaca di depan boss.', () => { addItem('Patch Kit'); addItem('ransum CPU'); chime(); toast('Bekal Selena', '+1 Patch Kit · +1 ransum CPU', 2400); });
}
function kelAnakBicara() {
  const a = KEL.anak; ANK.face = G.p.x < ANK.x ? -1 : 1; ANK.tunggu = Math.max(ANK.tunggu, 1);
  const L = kelMalam() ? ['Ayah, di bawah kasur ada bug. Bukan yang di kebun. Yang di kode.', 'Aku belum mengantuk. Aku cuma... mode hemat daya...'] : [
    'Ayah, aku menemukan kaus kaki di balik kompor. Itu harta karun, kan?', 'Kata Ibu, kalau rajin menyapu nanti aku jadi ROOT. Ayah dulu menyapu berapa lama?', 'Aku menyapu dari kiri ke kanan. Kalau dari kanan ke kiri, debunya kembali.',
    'Tadi aku main petak umpet sama Paman John. Dia menang. Dia bersembunyi tiga jam.', 'Kalau aku besar, aku mau jadi naga Kali. Atau dokter gigi naga Kali.', a.jk === 'l' ? 'Temanku bilang ayahnya bisa mengangkat batu. Kubilang ayahku mengangkat Bob.' : 'Aku sudah memberi label semua laci. Laci yang ini labelnya "laci".',
    ...(PETI.list.length ? ['Petinya sudah kurapikan! Yang berat di bawah, yang lucu di atas.'] : ['Ayah, barang temuanku mau kutaruh di mana? Kita belum punya peti.'])];
  say(a.nama, kelAcak(L));
}
EXT.on('inter', I => {
  if (W !== OW && !W.home) return;
  for (const [ambil, fn] of [[() => IST, kelIstriBicara], [() => ANK, kelAnakBicara]]) I.push({ kind: 'worker', get x() { return kelAda(ambil()) ? ambil().x : 1e9; }, get y() { return kelAda(ambil()) ? ambil().y : 1e9; }, label: 'Bicara', r: 24, fn });
});

// ---------------- GAMBAR ----------------
EXT.on('lapis', (L, b, cx, cy) => {
  const sosok = (F, fr, x, y, w) => { shadow(Math.round(x - cx), Math.round(y + 1 - cy), w); const m = F[fr]; b.drawImage(m, Math.round(x - m.width / 2 - cx), Math.round(y + 2 - m.height - cy)); };
  if (ADG && W === OW) {
    ADG.orang.forEach((o, i) => L.push({ y: o.y, f: () => sosok(o.F, Math.floor(G.t * 1.6 + i * .7) % 2, o.x, o.y - (ADG && ADG.pesta && i % 2 ? Math.round(Math.abs(Math.sin(G.t * 5 + i)) * 3) : 0), 14) }));
    if (ADG.gapura) { const [x, y] = ADG.gapura; L.push({ y: y - .5, f: () => b.drawImage(SPR.kelGapura, Math.round(x - SPR.kelGapura.width / 2 - cx), Math.round(y + 3 - SPR.kelGapura.height - cy)) }); }
  }
  if (KEL.tahap !== 2) return;
  for (const E of [IST, ANK]) {
    if (!kelAda(E)) continue;
    const F0 = E === IST ? SPR.npcF['kel_' + KEL.istri] : SPR.kelAnak[KEL.istri][KEL.anak.jk], F = E.face < 0 ? kelBalik(F0) : F0, alat = E === IST ? E.aksi && (E.aksi.j === 'siram' ? 'can' : E.aksi.j === 'tanam' ? CROPS[Object.keys(CROPS)[0]].sIcon : null) : E.sapu && E.tunggu > 0 ? 'sapu' : null;
    const fr = E.moving ? FR_WALK + Math.floor(E.anim * 8) % 4 : (E === IST ? E.aksi : alat) ? FR_ATK + Math.floor(G.t * 4) % 2 : Math.floor(G.t * 1.6) % 2;
    L.push({ y: E.y + .2, f: () => {
      sosok(F, fr, E.x, E.y, E === IST ? 14 : 10); if (!alat || !SPR.item[alat]) return;
      b.save(); b.translate(Math.round(E.x + E.face * 8 - cx), Math.round(E.y - 9 - cy)); b.scale(alat === 'sapu' ? -E.face : E.face, 1); b.rotate(alat === 'sapu' ? Math.sin(G.t * 8) * .25 : alat === 'can' ? .5 : 0); b.drawImage(SPR.item[alat], -7, -5, 14, 14); b.restore();
    } });
  }
});
EXT.on('labels', (cx, cy) => {
  const nama = (t, x, y, h, col) => { if (Math.hypot(x - G.p.x, y - G.p.y) < 70 && G.mode === 'play') txt(t, (x - cx) * S, (y - h - cy) * S, col, 8); };
  if (W === OW && KEL.tahap === 1) for (const n of OW.npcs) if (n.id.startsWith('kel_')) nama(n.name, n.x * TS + 8, n.y * TS + 14, 34, '#ffb0c8');
  if (KEL.tahap !== 2) return;
  if (kelAda(IST)) nama(kelIstri().nama, IST.x, IST.y, 34, '#ffb0c8');
  if (kelAda(ANK)) nama(KEL.anak.nama, ANK.x, ANK.y, 26, C.y);
});
EXT.on('mini', (g, ox, oy) => { if (W === OW && kelAda(IST)) mapIcon(g, 'npc', IST.x / TS * MK - ox, (IST.y / TS - .5) * MK - oy); });

// ---------------- SAVE ----------------
EXT.store('keluarga', () => ({ ...KEL }), s => {
  if (!s || typeof s !== 'object') return;
  const bil = v => Number.isFinite(v) ? Math.max(0, Math.min(v, 1e9)) : 0, waktu = v => Math.min(bil(v), G.playT);
  KEL.istri = KEL_ID.includes(s.istri) ? s.istri : null; KEL.tahap = KEL.istri ? 2 : s.tahap === 1 ? 1 : 0;
  for (const k of ['tunda', 'hint', 'tanya', 'libur']) KEL[k] = s[k] === true;
  for (const k of ['nikahT', 'bekalT', 'anakT', 'novaT']) KEL[k] = waktu(s[k]);
  KEL.kenal = {}; for (const k of KEL_ID) if (s.kenal && s.kenal[k] > 0) KEL.kenal[k] = Math.floor(bil(s.kenal[k]));
  KEL.anak = KEL.istri && s.anak && KEL_ANAK[s.anak.jk] ? { jk: s.anak.jk, nama: KEL_ANAK[s.anak.jk].nama } : null;
  KEL.hasil = {}; for (const n of Object.keys(s.hasil || {})) if (n === 'alk' || Object.prototype.hasOwnProperty.call(ITEMS, n)) KEL.hasil[n] = Math.floor(bil(s.hasil[n]));
  KEL.obrol = Math.floor(bil(s.obrol));
});
EXT.on('start', () => { kelReset(); if (KEL.tahap === 1) kelCalonPasang(); });
