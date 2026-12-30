'use strict';
// ============================================================
//  CYBERWORLD - mancing.js
//  Memancing dengan Joran: lempar, tunggu gigitan, lalu jaga tegangan tali. 12 ikan di 4 perairan,
//  surat phishing di mulut ikan, buku koleksi, dan dua misi sampingan Mang Pull.
//  Dimuat setelah masak.js dan sebelum game.js: isi fungsinya baru memakai G, W, ITEMS, dst. saat dipanggil.
//  Selama memancing G.mode tetap 'play', jadi dunia terus berjalan dan pemain tidak bisa terkunci.
// ============================================================

// ---------------- DATA ----------------
const PCG_JAUH = 72, PCG_AIR = { // jangkauan lempar (pixel), dan nama perairan
  sungai: 'Sungai Packet Plains', danau: 'Danau dan sungai Kampung Open Source', parit: 'Parit Kerajaan Cipher', rawa: 'Rawa SQL Swamp',
};
const PCG_REGION = ['sungai', 'sungai', 'parit', 'rawa', 'parit', 'parit', 'danau']; // urutan REGIONS: air di wilayah lain memakai tabel yang paling cocok
// bobot = peluang muncul, gigit = jendela klik (detik), zona = lebar zona aman (0..1), lama = detik di zona aman sampai tertangkap, liar = kuatnya sentakan, gesit = cepatnya tegangan berubah, geser = zona aman bergerak
const PCG_LANGKA = [
  { nama: 'Umum', col: C.lg, bobot: 70, gigit: 1, zona: .4, lama: 3, liar: .8, gesit: 1, geser: 0 },
  { nama: 'Jarang', col: C.c, bobot: 24, gigit: .8, zona: .32, lama: 3.6, liar: 1.5, gesit: 1.25, geser: .05 },
  { nama: 'Langka', col: C.y, bobot: 6, gigit: .65, zona: .27, lama: 4.2, liar: 1.7, gesit: 1.4, geser: .08 },
];
const PCG_SAAT = { malam: 'Hanya malam hari', hujan: 'Hanya saat hujan di wilayah itu' };
// langka = indeks PCG_LANGKA, cm = ukuran terkecil dan terbesar
const PCG_IKAN = {
  'Teri Ping': { icon: 'ik1', air: 'sungai', langka: 0, cm: [4, 11], price: 8, desc: 'Berenang 64 byte ke sana, 64 byte kembali. Kalau tidak kembali, namanya packet loss.' },
  'Lele Latensi': { icon: 'ik2', air: 'sungai', langka: 1, cm: [22, 60], price: 18, desc: 'Selalu datang terlambat. Sungainya lebar, tapi itu bandwidth. Lamanya sampai itu latensi, dan dia ahlinya.' },
  'Arwana Handshake': { icon: 'ik3', air: 'sungai', langka: 2, saat: 'hujan', cm: [45, 90], price: 65, desc: 'Baru mau ditarik setelah tiga sapaan: SYN, SYN-ACK, ACK. Sopan sekali untuk ukuran ikan.' },
  'Mujair Merge': { icon: 'ik4', air: 'danau', langka: 0, cm: [12, 30], price: 9, desc: 'Dua cabang yang bersatu jadi satu ikan. Kalau siripnya konflik, harus dirapikan manual.' },
  'Nila Upstream': { icon: 'ik5', air: 'danau', langka: 1, saat: 'hujan', cm: [18, 42], price: 22, desc: 'Berenang melawan arus untuk mengirim perbaikan ke upstream. Kalau diterima, semua yang di hilir ikut kebagian.' },
  'Koi Kontributor': { icon: 'ik6', air: 'danau', langka: 2, cm: [35, 85], price: 60, desc: 'Tiap sisiknya sumbangan orang yang berbeda. Semua namanya masih ada di git log.' },
  'Bandeng Base64': { icon: 'ik7', air: 'parit', langka: 0, cm: [20, 48], price: 10, desc: 'Durinya banyak, isinya gampang dibaca siapa saja. Base64 itu encoding, bukan enkripsi. Jangan titip rahasia di sini.' },
  'Sepat Salt': { icon: 'ik8', air: 'parit', langka: 1, cm: [8, 19], price: 20, desc: 'Tiap ekor diberi garam acak sendiri. Dua sepat dengan password yang sama pun hash-nya tetap berbeda.' },
  'Pari Kunci Publik': { icon: 'ik9', air: 'parit', langka: 2, saat: 'malam', cm: [50, 120], price: 80, desc: 'Sirip kirinya kunci publik, boleh dilihat semua orang. Sirip kanannya kunci privat, dan dia menyembunyikannya darimu.' },
  'Betok Baris': { icon: 'ik10', air: 'rawa', langka: 0, cm: [9, 24], price: 13, desc: 'Hidup berbaris di dalam tabel. Tiap ekor punya primary key, jadi tidak pernah tertukar.' },
  'Belut Injeksi': { icon: 'ik11', air: 'rawa', langka: 1, cm: [30, 78], price: 28, desc: 'Licin, suka menyelinap lewat kolom input. Takutnya cuma satu: query berparameter.' },
  'Gurame NULL': { icon: 'ik12', air: 'rawa', langka: 2, saat: 'malam', cm: [28, 66], price: 100, desc: 'Tidak sama dengan apa pun, termasuk dirinya sendiri. Jangan dicari pakai = NULL, pakailah IS NULL.' },
};
const PCG_ID = Object.keys(PCG_IKAN);
for (const n of PCG_ID) {
  const q = PCG_IKAN[n];
  MAT_ITEMS[n] = { icon: q.icon, type: `Ikan · ${PCG_LANGKA[q.langka].nama}`, desc: `${q.desc}\nDari ${PCG_AIR[q.air]}. ${MASAK_ID.some(m => MASAKAN[m].bahan[n]) ? 'Bisa dimasak di kompor rumah atau dijual' : 'Bisa dijual'} ke Mandor Make.`.replace('rumah atau dijual ke', 'rumah, atau dijual ke') };
  MANDOR_SHOP.sell.push({ item: n, price: q.price, cur: 'alk' });
}
// gambar kecil di tangan disembunyikan selama joran besarnya digambar (lihat GAMBAR)
FARM_GEAR['Joran'] = { get icon() { return PCG.sembunyi ? 'joranKosong' : 'joran'; }, type: 'alat', cpu: 0, cd: .5, kind: 'farm', job: 'pancing', once: true };
MAT_ITEMS['Joran'] = { icon: 'joran', type: 'Alat pancing · item hotbar', act: 'Buka buku ikan', use: () => { closeInv(); pcgBuka(); },
  desc: 'Joran kecil dari Makam Fitur, sudah hidup lagi. Pegang di hotbar, berdiri di dekat air, lalu klik ke arah airnya.\nKlik lagi saat pelampungnya tenggelam. Setelah itu tahan klik / Spasi untuk menarik dan lepas untuk mengendurkan. Esc atau berjalan membatalkan.' };

const PCG_HADIAH = { alk: 900, item: { 'Sprinkler': 1, 'exploit.py': 2 } }; // koleksi lengkap, sekali saja
const PCG_GAGAL = {
  putus: ['Talinya putus!', 'Terlalu tegang. Lepas sebentar kalau penandanya mendekati merah.'],
  lepas: ['Ikannya lepas!', 'Terlalu kendur. Tahan klik atau Spasi untuk menarik.'],
  habis: ['Ikannya lolos!', 'Penandanya terlalu lama di luar zona hijau. Tahan dan lepas sebentar-sebentar.'],
};
// ---- surat di mulut ikan ----
const PCG_PHISH = .11, PCG_ASLI = .06, PCG_BONUS = 12, PCG_RUGI = 40; // peluang per gigitan, bonus jawaban benar, dan kerugian maksimal
// dari = pengirim, isi = pesan, resmi = alamat asli menurut catatan pemain, ciri = penjelasan setelah memilih
const PCG_SURAT = {
  phish: [
    { dari: 'layanan@bankpaket.cyber', isi: 'Akunmu dibekukan 10 menit lagi! Masuk sekarang lewat bankpaket.cyber.login-aman.cyber', resmi: 'bankpaket.cyber', ciri: 'Domain dibaca dari belakang. Pemilik tautan itu login-aman.cyber, sedangkan "bankpaket.cyber" di depannya cuma tempelan. Pengirimnya terlihat benar, tapi alamat pengirim bisa dipalsukan.' },
    { dari: 'promo@warungcahce.cyber', isi: 'Diskon Bumbu Dasar 90% khusus hari ini. Masuk dengan akunmu untuk mengambil kupon.', resmi: 'warungcache.cyber', ciri: 'Hurufnya tertukar: "cahce", bukan "cache". Domain mirip seperti ini sengaja didaftarkan untuk menjebak yang membaca cepat.' },
    { dari: 'kurir@kerne1post.cyber', isi: 'Paketmu tertahan. Isi data kartu untuk membayar ongkos ulang 2 ALK.', resmi: 'kernelpost.cyber', ciri: 'Huruf "l" diganti angka "1": kerne1post. Tagihan kecil cuma umpan, yang diincar data kartunya.' },
    { dari: 'admin@localhost.cyber', isi: 'Kami sedang merapikan database. Balas dengan password-mu supaya akunmu tidak ikut terhapus.', resmi: 'localhost.cyber', ciri: 'Admin sungguhan tidak pernah meminta password. Alamat yang tampak benar pun bukan bukti, karena pengirim bisa dipalsukan atau akunnya sudah dibajak.' },
    { dari: 'nomor tidak dikenal', isi: 'Maaf, kode OTP-ku salah terkirim ke kamu. Tolong teruskan 6 angkanya, ya. Cepat, keburu kedaluwarsa!', ciri: 'Itu kode OTP untuk akunmu sendiri. Orang ini sudah sampai di layar login dan tinggal butuh kodenya. OTP tidak boleh diteruskan ke siapa pun.' },
    { dari: 'undian@hadiahikan.cyber', isi: 'SELAMAT! Kamu menang 5.000 ALK! Kirim 50 ALK dulu untuk pajak hadiah.', ciri: 'Kamu tidak pernah ikut undiannya, dan hadiah sungguhan tidak minta dibayar dulu.' },
    { dari: 'tagihan@tokojaring.cyber', isi: 'Terlampir tagihan yang belum kamu bayar. Buka file: tagihan_jaring.pdf.exe', ciri: 'Ekstensi yang berlaku adalah yang terakhir: .exe, jadi itu program, bukan PDF. Kamu juga tidak pernah belanja di sana.' },
    { dari: 'Mandor Make (nomor baru)', isi: 'Ini Mandor. Aku lagi rapat, tidak bisa ditelepon. Belikan voucher 300 ALK dan kirim kodenya. Jangan bilang siapa-siapa.', ciri: 'Nomor baru, mendesak, minta dirahasiakan, dan tidak mau ditelepon. Pastikan dulu lewat jalur yang sudah kamu kenal. Mandor juga tidak pernah rapat.' },
    { dari: 'Tim Keamanan Bank Paket <ikansukses88@suratgratis.cyber>', isi: 'Ada transaksi mencurigakan. Konfirmasi PIN-mu dengan membalas pesan ini.', resmi: 'bankpaket.cyber', ciri: 'Nama tampilan bebas diisi apa saja. Yang dilihat alamatnya, dan itu surat gratisan. Bank juga tidak pernah meminta PIN.' },
    { dari: 'info@kernelpost.cyber', isi: 'Lacak paketmu di sini: [kernelpost.cyber/lacak]\n(Saat disentuh, tujuan aslinya: lacak.ambildata.cyber)', resmi: 'kernelpost.cyber', ciri: 'Tulisan tautan dan tujuannya berbeda. Tulisannya boleh apa saja, yang menentukan adalah alamat tujuannya.' },
    { dari: 'aplikasi autentikasi', isi: 'Ada yang mencoba masuk ke akunmu. Setujui?\n(Permintaan ke-14 malam ini. Kamu sedang tidak masuk ke mana pun.)', ciri: 'Ini MFA fatigue: password-mu sudah dipegang orang, lalu kamu dibanjiri permintaan sampai lelah dan menekan setuju. Tolak, lalu ganti password.' },
  ],
  asli: [
    { dari: 'info@warungcache.cyber', isi: 'Pesananmu, Bumbu Dasar x5, sudah siap. Ambil di warung kapan saja. Pesan ini tidak perlu dibalas.', resmi: 'warungcache.cyber', ciri: 'Alamatnya cocok, tidak mendesak, dan tidak meminta data apa pun.' },
    { dari: 'layanan@bankpaket.cyber', isi: 'Laporan bulananmu sudah terbit. Buka aplikasinya seperti biasa. Kami tidak pernah meminta password lewat pesan.', resmi: 'bankpaket.cyber', ciri: 'Alamatnya cocok dan tidak ada tautan. Kamu disuruh membuka aplikasinya sendiri, dan itu cara yang aman.' },
    { dari: 'bot@kampung.cyber', isi: 'Pull request-mu sudah di-merge. Riwayatnya bisa dilihat di repo kampung.', resmi: 'kampung.cyber', ciri: 'Alamatnya cocok, isinya sesuai dengan yang kamu kerjakan, dan tidak ada yang diminta.' },
    { dari: 'kabar@kernelpost.cyber', isi: 'Paket yang kamu pesan tiba besok pagi. Tidak ada biaya tambahan.', resmi: 'kernelpost.cyber', ciri: 'Kamu memang memesan sesuatu, alamatnya cocok, dan tidak ada tagihan mendadak.' },
    { dari: 'admin@localhost.cyber', isi: 'Server desa dirawat Sabtu pukul 02.00 sampai 03.00. Tidak ada yang perlu kamu lakukan.', resmi: 'localhost.cyber', ciri: 'Cuma pemberitahuan. Alamatnya cocok dan tidak ada yang perlu diklik, dibayar, atau dibalas.' },
    { dari: 'keamanan@localhost.cyber', isi: 'Password-mu diganti tadi pagi. Kalau itu bukan kamu, buka terminal desa dan periksa sendiri.\n(Kamu memang menggantinya tadi pagi.)', resmi: 'localhost.cyber', ciri: 'Isinya cocok dengan yang baru kamu lakukan. Tidak ada tautan, dan password-nya tidak diminta.' },
  ],
};

// ---------------- STATE ----------------
// tahap: '' tidak memancing, 'lempar', 'tunggu', 'gigit', 'tarik'. x / y = pelampung, q = keadaan tali (pcgTali)
const PCG = { tahap: '', t: 0, sisa: 0, x: 0, y: 0, x0: 0, y0: 0, aim: [1, 0], air: '', reg: 0, ikan: null, q: null, inv: 0, lompat: null, sembunyi: false, surat: null, bunyi: 0, sel: 0 };
const pcgKosong = () => ({ ikan: {}, klaim: false }); // ikan[nama] = { n: jumlah tertangkap, r: rekor cm }
let PCG_S = pcgKosong();
const pcgJumlah = () => PCG_ID.filter(n => PCG_S.ikan[n]).length;
const pcgLengkap = () => pcgJumlah() === PCG_ID.length;
const pcgCm = v => v.toFixed(1).replace('.', ',') + ' cm';

// ---------------- AIR & PILIHAN IKAN ----------------
// titik air di sepanjang garis lemparan: yang terjauh sampai kursor (ingin), atau yang pertama sesudahnya. null = tidak ada
function pcgSinar(ox, oy, dx, dy, ingin, air, tembok) {
  let hasil = null;
  for (let d = 10; d <= PCG_JAUH; d += 2) {
    const x = ox + dx * d, y = oy + dy * d; if (d > ingin && hasil) break;
    if (air(x, y)) hasil = [x, y]; else if (tembok(x, y)) break;
  }
  return hasil;
}
const pcgUbin = (x, y) => { const a = Math.floor(x / TS), b = Math.floor(y / TS); return inb(a, b) ? OW.tile[oat(a, b)] : -1; };
const pcgAir = (x, y) => { const t = pcgUbin(x, y); return t === T.STREAM || t === T.SWATER; };
const pcgTembok = (x, y) => { const t = pcgUbin(x, y); return t < 0 || t === T.CWALL || t === T.CWALL2 || t === T.KTEMBOK || t === T.GATE || t === T.FIRE; };
function pcgTuju() { // [x, y, arah] titik jatuh pelampung sesuai kursor, atau arah hadap kalau kursor tidak ada
  if (W !== OW) return null;
  const p = G.p, ox = p.x, oy = p.y - 3; let [dx, dy] = DIRV[p.dir], jauh = 44;
  if (mouse.on) { const [mx, my] = mouseWorld(), l = Math.hypot(mx - ox, my - oy); if (l > 2) { dx = (mx - ox) / l; dy = (my - oy) / l; jauh = l; } }
  const h = pcgSinar(ox, oy, dx, dy, jauh, pcgAir, pcgTembok);
  return h && [Math.floor(h[0] / TS) * TS + 8, Math.floor(h[1] / TS) * TS + 8, [dx, dy]]; // tengah petak, supaya tidak menempel di tepi sungai
}
const pcgDekatAir = () => { for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (pcgAir(G.p.x + i * TS, G.p.y + j * TS)) return true; return false; };
const pcgKondisi = r => ({ malam: (G.night || 0) > .5, hujan: !!CU.r[r] && CU.r[r].k === 'hujan' });
const pcgTabel = (air, k) => PCG_ID.filter(n => PCG_IKAN[n].air === air && (!PCG_IKAN[n].saat || k[PCG_IKAN[n].saat]));
function pcgPilih(air, k) {
  const L = pcgTabel(air, k), b = n => PCG_LANGKA[PCG_IKAN[n].langka].bobot; let x = Math.random() * L.reduce((s, n) => s + b(n), 0);
  for (const n of L) if ((x -= b(n)) < 0) return n;
  return L[0];
}

// ---------------- TEGANGAN TALI ----------------
// v = tegangan 0..1, maju = bar tangkapan 0..1 (habis = ikannya lepas), ujung = lamanya di batas atas / bawah
const pcgTali = lk => ({ lk, v: .4, vel: 0, maju: .35, ujung: 0, t: 0, a: Math.random() * 6, b: Math.random() * 6 });
const pcgZona = q => { const L = PCG_LANGKA[q.lk], c = .5 + Math.sin(q.t * 1.1 + q.a) * L.geser; return [c - L.zona / 2, c + L.zona / 2]; };
function pcgTegang(q, tahan, dt) { // '' = masih berlangsung, atau 'dapat' / 'putus' / 'lepas' / 'habis'
  const L = PCG_LANGKA[q.lk]; q.t += dt;
  q.vel += ((tahan ? 1.7 : -1.5) + (Math.sin(q.t * 2.3 + q.a) + Math.sin(q.t * 3.7 + q.b)) * .5 * L.liar) * L.gesit * dt; q.vel *= Math.exp(-2.2 * dt); q.v += q.vel * dt;
  if (q.v <= 0 || q.v >= 1) { const atas = q.v >= 1; q.v = atas ? 1 : 0; q.vel = 0; if ((q.ujung += dt) > (atas ? .35 : .7)) return atas ? 'putus' : 'lepas'; } else q.ujung = 0;
  const [a, b] = pcgZona(q);
  q.maju = q.v >= a && q.v <= b ? q.maju + dt / L.lama : q.maju - dt * .5 / L.lama;
  return q.maju >= 1 ? 'dapat' : q.maju <= 0 ? 'habis' : '';
}

// ---------------- MEMANCING ----------------
function pcgPakai() { // dari farmUse (klik kiri) dan tombol Spasi
  if (!PCG.tahap) return pcgMulai();
  if (PCG.tahap === 'tunggu') { beep(200, .06, 'triangle', .04); pcgSelesai('Terlalu cepat', 'Tunggu sampai pelampungnya tenggelam dan muncul tanda seru.'); }
  else if (PCG.tahap === 'gigit') pcgKena();
}
function pcgMulai() {
  const p = G.p, tolak = (a, b) => { G.cds['Joran'] = .8; toast(a, b, 1800); beep(140, .07); };
  if (W !== OW) return tolak('Tidak ada air di sini', 'Memancing hanya bisa di sungai, danau, parit, dan rawa di luar.');
  if (G.lock || G.eshots.length) return tolak('Ada malware di dekatmu', 'Kalahkan atau jauhi dulu. Ikan juga tidak suka keributan.');
  if (p.moving || p.roll) return tolak('Berhenti dulu', 'Melempar kail sambil berjalan itu race condition.');
  const h = pcgTuju();
  if (!h) return pcgDekatAir() ? tolak('Tidak ada air di arah itu', 'Arahkan kursor ke airnya, atau maju sedikit.') : tolak('Kamu tidak di dekat air', 'Cari sungai, danau, parit, atau rawa, lalu berdiri di tepinya.');
  const r = OW.reg[oat(Math.floor(h[0] / TS), Math.floor(h[1] / TS))];
  Object.assign(PCG, { tahap: 'lempar', t: 0, x: h[0], y: h[1], aim: h[2], x0: p.x, y0: p.y, reg: r, air: PCG_REGION[r] || 'sungai', ikan: null, q: null, inv: p.inv, lompat: null });
  G.cds['Joran'] = 0; p.aim = h[2]; faceAim(...h[2]); p.use = { n: 'Joran', t: 0, dur: USE_DUR.farm }; beep(520, .1, 'triangle', .04);
}
function pcgKena() { // pemain mengklik tepat waktu: kadang yang tersangkut ternyata sebuah surat
  const x = Math.random();
  if (x < PCG_PHISH + PCG_ASLI) return pcgSurat(PCG.ikan, x < PCG_PHISH ? 'phish' : 'asli');
  PCG.tahap = 'tarik'; PCG.t = 0; PCG.bunyi = 0; PCG.q = pcgTali(PCG_IKAN[PCG.ikan].langka); pcgCiprat(8); beep(660, .08, 'square', .03);
}
function pcgSelesai(judul, isi) { PCG.tahap = ''; PCG.q = null; G.cds['Joran'] = .6; if (judul) toast(judul, isi || '', 2000); } // tanpa penalti
const pcgCiprat = n => { for (let i = 0; i < n; i++) addPart({ x: PCG.x + (Math.random() - .5) * 8, y: PCG.y, vx: (Math.random() - .5) * 44, vy: -26 - Math.random() * 34, g: 170, fl: PCG.y + 2 + Math.random() * 3, life: .5, col: [C.w, C.c, C.lb][i % 3], s: 1 }); };
function pcgDapat(n) {
  const [a, b] = PCG_IKAN[n].cm, cm = Math.round((a + (b - a) * Math.random() ** 1.5) * 10) / 10, s = PCG_S.ikan[n], baru = !s, rekor = s && cm > s.r, L = PCG_LANGKA[PCG_IKAN[n].langka];
  PCG_S.ikan[n] = { n: (s ? s.n : 0) + 1, r: Math.max(cm, s ? s.r : 0) };
  pcgCiprat(14); PCG.lompat = { icon: PCG_IKAN[n].icon, x: PCG.x, y: PCG.y, t: 0 }; pcgSelesai();
  addItem(n); misiHitung('pancing', () => true); floatText(G.p.x, G.p.y - 40, `+1 ${n}`, L.col);
  if (PCG_IKAN[n].langka === 2 || (baru && pcgLengkap())) chime(); else { beep(660, .06); setTimeout(() => beep(880, .08), 70); }
  if (baru && pcgLengkap()) toast('Koleksi ikan lengkap!', 'Temui Mang Pull di danau kampung untuk mengambil hadiahnya.', 4500);
  else toast(`${n} · ${pcgCm(cm)}`, baru ? `Ikan baru di buku koleksi (${pcgJumlah()}/${PCG_ID.length})` : rekor ? 'Rekor baru!' : L.nama, 2400);
}
// jenis = 'phish' / 'asli'. Pilihan yang benar: lepas surat phishing, ambil surat yang wajar
function pcgSurat(n, jenis) {
  const L = PCG_SURAT[jenis].filter(m => m !== PCG.surat), m = PCG.surat = L[Math.random() * L.length | 0], who = 'Surat di Mulut Ikan', palsu = jenis === 'phish'; pcgSelesai();
  dialog([{ who, text: 'Ikannya tidak melawan. Di mulutnya ada sebuah surat, dan dia menunggu jawabanmu.' },
    { who, text: `Dari: ${m.dari}\n"${m.isi}"` + (m.resmi ? `\nAlamat resmi di catatanmu: ${m.resmi}` : ''), choices: ['Ambil', 'Lepas'], choose: i => {
      const ambil = i === 0, benar = ambil !== palsu, rugi = benar ? 0 : Math.min(G.alk, palsu ? Math.max(5, Math.min(PCG_RUGI, Math.round(G.alk * .04))) : 5);
      if (benar) addCoin('alk', PCG_BONUS); else addCoin('alk', -rugi);
      beep(benar ? 880 : 140, .12, benar ? 'square' : 'sawtooth', .04);
      const hasil = palsu ? (ambil ? `Itu ikan phishing! Umpannya kamu, dan ${rugi} ALK hilang.` : `Benar, itu ikan phishing. +${PCG_BONUS} ALK dari Mang Pull untuk laporannya.`)
        : ambil ? `Suratnya memang asli. Ikannya jadi milikmu, +${PCG_BONUS} ALK.` : `Sayang, suratnya asli. Ikannya pergi, dan ongkos kirim ulangnya ${rugi} ALK.`;
      say(palsu ? 'Ikan Phishing' : 'Ikan Jujur', `${hasil}\n${m.ciri}`, () => { if (!palsu && ambil) pcgDapat(n); });
    } }]);
}
EXT.on('update', dt => {
  const l = PCG.lompat; if (l && (l.t += dt) > .55) PCG.lompat = null;
  if (G.mode !== 'pcg' && $('pancing') && !$('pancing').hidden) $('pancing').hidden = true; // dialog terjadwal muncul saat buku terbuka
  if (!PCG.tahap) return;
  const p = G.p, kena = p.inv > PCG.inv + .01; PCG.inv = p.inv; // p.inv naik = baru saja diserang, termasuk yang diblok perisai
  if (kena) return pcgSelesai('Pancingan batal', 'Ada yang menyerangmu.');
  if (G.mode !== 'play' || G.cine || G.place || W !== OW || G.hot[G.sel] !== 'Joran' || !(G.inv['Joran'] > 0)) return pcgSelesai();
  if (p.moving || p.roll || Math.hypot(p.x - PCG.x0, p.y - PCG.y0) > 3) return pcgSelesai('Tali digulung', 'Kamu berjalan, jadi pancingannya dibatalkan.');
  p.aim = PCG.aim; p.aimT = .35; PCG.t += dt;
  if (PCG.tahap === 'lempar') { if (PCG.t > .45) { PCG.tahap = 'tunggu'; PCG.t = 0; PCG.sisa = 2.5 + Math.random() * 5.5; pcgCiprat(7); beep(300, .08, 'triangle', .04); } }
  else if (PCG.tahap === 'tunggu') {
    if ((PCG.sisa -= dt) > 0) return;
    PCG.ikan = pcgPilih(PCG.air, pcgKondisi(PCG.reg)); PCG.tahap = 'gigit'; PCG.t = 0; PCG.sisa = PCG_LANGKA[PCG_IKAN[PCG.ikan].langka].gigit; pcgCiprat(10); beep(990, .08); setTimeout(() => beep(1320, .1), 70);
  } else if (PCG.tahap === 'gigit') { if ((PCG.sisa -= dt) <= 0) { beep(180, .1, 'triangle', .04); pcgSelesai('Ikannya kabur', 'Request timeout. Klik lebih cepat saat tanda serunya muncul.'); } }
  else {
    const q = PCG.q, h = pcgTegang(q, down('Mouse0', 'Space'), dt);
    if ((PCG.bunyi -= dt) <= 0) { PCG.bunyi = q.v > .8 ? .1 : .28; beep(260 + q.v * 520, .03, 'triangle', .02); if (Math.random() < .5) pcgCiprat(2); }
    if (h === 'dapat') pcgDapat(PCG.ikan);
    else if (h) { beep(130, .16, 'sawtooth', .04); pcgSelesai(...PCG_GAGAL[h]); }
  }
});
EXT.on('crash', () => { if (PCG.tahap) pcgSelesai(); PCG.lompat = null; });
EXT.on('key', (code, e) => {
  if (!PCG.tahap || G.mode !== 'play') return false;
  if (code === 'Escape') { pcgSelesai('Tali digulung', ''); beep(300, .05); return true; }
  if (code === 'Space') { if (!e.repeat) pcgPakai(); return true; } // Spasi yang masih tertahan bukan klik baru
});

// ---------------- BUKU KOLEKSI ----------------
function pcgLayar() { // elemennya dibuat saat pertama kali dibuka
  if ($('pancing')) return;
  const el = (p, cls, id) => { const e = document.createElement('div'); e.className = cls; if (id) e.id = id; p.appendChild(e); return e; };
  const s = el(document.body, '', 'pancing'), w = el(s, 'panel invwin pcgwin'), h = el(w, 'ihead'), k = document.createElement('span'); s.hidden = true;
  h.textContent = 'BUKU KOLEKSI IKAN '; k.textContent = '[Esc] tutup · panah pilih'; k.onclick = pcgTutup; h.appendChild(k);
  el(w, 'pcginfo', 'pcgInfo'); const b = el(w, 'ibody'); el(b, 'slist', 'pcgList'); el(b, 'detail', 'pcgDetail');
}
function pcgBuka() { pcgLayar(); G.mode = 'pcg'; $('pancing').hidden = false; pcgGambar(); beep(500, .05, 'triangle', .05); }
function pcgTutup() { $('pancing').hidden = true; if (G.mode === 'pcg') G.mode = 'play'; beep(300, .04, 'triangle', .04); }
function pcgGambar() {
  const ul = $('pcgList'), d = $('pcgDetail'); ul.innerHTML = d.innerHTML = '';
  const el = (p, cls, t) => { const e = document.createElement('div'); e.className = cls; if (t != null) e.textContent = t; p.appendChild(e); return e; };
  const ikon = (p, n) => { const c = mkCanvas(16, 16), g = c.getContext('2d'); g.drawImage(SPR.item[PCG_IKAN[n].icon], 0, 0); if (!PCG_S.ikan[n]) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#333c57'; g.fillRect(0, 0, 16, 16); } p.appendChild(c); };
  $('pcgInfo').textContent = `${pcgJumlah()} dari ${PCG_ID.length} jenis tercatat · ` + (PCG_S.klaim ? 'hadiah koleksi sudah diambil' : pcgLengkap() ? 'hadiahnya menunggu di Mang Pull' : 'lengkapi semuanya untuk hadiah dari Mang Pull');
  PCG_ID.forEach((n, i) => {
    const q = PCG_IKAN[n], s = PCG_S.ikan[n], r = el(ul, 'srow' + (i === PCG.sel ? ' sel' : '')); ikon(r, n);
    const nm = el(r, 'snm', s ? n : '???'); el(nm, 'pcgket', PCG_AIR[q.air]); el(r, 'pcgjml', s ? `x${s.n}` : '-').style.color = PCG_LANGKA[q.langka].col;
    r.onclick = () => { PCG.sel = i; pcgGambar(); beep(700, .02); };
    if (i === PCG.sel) r.scrollIntoView({ block: 'nearest' });
  });
  const n = PCG_ID[PCG.sel], q = PCG_IKAN[n], s = PCG_S.ikan[n], L = PCG_LANGKA[q.langka];
  ikon(el(d, 'pcgfoto'), n); el(d, 'dn', s ? n : '???'); el(d, 'pcgtk', L.nama).style.color = L.col; el(d, 'dd', s ? q.desc : 'Belum pernah tertangkap. Petunjuknya ada di bawah ini.');
  for (const [a, b] of [['Tempat', PCG_AIR[q.air]], ['Muncul', PCG_SAAT[q.saat] || 'Kapan saja'], ['Tertangkap', s ? `${s.n} ekor` : 'belum'], ['Rekor', s ? pcgCm(s.r) : '-'], ['Harga', s ? `${q.price} ALK` : '???']]) { const r = el(d, 'pcgbaris'); el(r, 'pcgk', a); el(r, 'pcgv', b); }
}
EXT.on('key', (code, e) => {
  if (G.mode !== 'pcg') return false;
  if (!e.ctrlKey && !e.metaKey && !/^F\d/.test(code)) e.preventDefault();
  const v = { ArrowUp: -1, KeyW: -1, ArrowLeft: -1, KeyA: -1, ArrowDown: 1, KeyS: 1, ArrowRight: 1, KeyD: 1 }[code];
  if (code === 'Escape' || code === 'KeyI') pcgTutup();
  else if (v) { PCG.sel = (PCG.sel + v + PCG_ID.length) % PCG_ID.length; pcgGambar(); beep(700, .02); }
  return true;
});

// ---------------- MANG PULL ----------------
function pcgKlaim() {
  if (PCG_S.klaim || !pcgLengkap()) return;
  PCG_S.klaim = true; addCoin('alk', PCG_HADIAH.alk); for (const n in PCG_HADIAH.item) addItem(n, PCG_HADIAH.item[n]);
  toast('Hadiah koleksi ikan', misiIsi(PCG_HADIAH), 4500); chime(); save();
}
function pcgPull() { // setelah obrolan biasa Mang Pull (kampung.js)
  if (!(G.inv['Joran'] > 0) && !pcgJumlah()) return;
  const siap = pcgLengkap() && !PCG_S.klaim, who = 'Mang Pull';
  const pilih = [...(siap ? [['Ambil hadiah koleksi', () => say(who, 'Dua belas jenis, lengkap! Danau ini sudah kamu clone seluruhnya, termasuk riwayatnya. Ini, jatahmu.', pcgKlaim)]] : []), ['Lihat buku ikan', pcgBuka], ['Sudah, Mang', () => { }]];
  dialog([{ who, text: siap ? 'Eh, sebentar. Bukumu penuh?!' : 'Mau lihat catatan ikanmu?', choices: pilih.map(p => p[0]), choose: i => pilih[i][1]() }]);
}
EXT.on('data misi', () => {
  MISI_NPC.kam_pull = { nama: 'Mang Pull', fungsi: 'Ngobrol', sapa: 'Ssst, pelan-pelan. Ikannya lagi antre. Ada apa?' };
  Object.assign(MISI, {
    pcg1: {
      nama: 'Fitur yang Dimakamkan', dari: 'kam_pull', lv: 6, hadiah: { exp: 30, item: { 'Joran': 1 } },
      ringkas: 'Sistem Memancing dulu dimakamkan di Makam Fitur sebelum sempat dirilis. Baca nisannya, lalu ceritakan ke Mang Pull.',
      tujuan: [{ t: 'flag', f: 'mk1', txt: 'Baca nisan SISTEM MEMANCING di Makam Fitur', di: () => crPx('nisan1') }],
      mulai: ['Kamu lihat aku bawa pancing, kan? Jujur saja, ini cuma pajangan. Fiturnya tidak pernah selesai.', 'Dulu ada yang mau membuat SISTEM MEMANCING. Rapatnya tiga kali, kodenya nol baris, lalu dimakamkan di Makam Fitur, di barat Packet Plains.', 'Tolong bacakan nisannya untukku. Kalau joran kecil itu masih tertancap di sana, berarti masih ada harapan.'],
      jalan: 'Makam Fitur ada di padang sebelah barat Packet Plains. Cari nisan yang ada joran kecilnya.',
      tamat: ['"Semua game harus punya memancing." Jadi tulisannya masih ada, ya.', 'Fitur yang dihapus itu tidak benar-benar hilang. Asal pernah di-commit, riwayatnya bisa dikembalikan. Tinggal git revert.', 'Ini, jorannya sudah kuhidupkan lagi. Pegang di hotbar, berdiri di tepi air, lalu klik ke arah airnya.'],
    },
    pcg2: {
      nama: 'Tiga Tarikan Pertama', dari: 'kam_pull', lv: 6, syarat: ['pcg1'], hadiah: { exp: 80, alk: 130, item: { 'Bumbu Dasar': 2 } },
      ringkas: 'Joran dari Mang Pull perlu diuji sebelum dirilis. Tangkap 3 ikan apa saja, di perairan mana saja.',
      tujuan: [{ t: 'pancing', n: 3, txt: 'Tangkap ikan', di: () => W === OW && pcgDekatAir() ? null : misiPos('kam_pull') }],
      mulai: ['Fitur baru harus diuji dulu. Tarik tiga ekor ikan, apa saja, di mana saja. Danau ini boleh dipakai.', 'Tunggu pelampungnya tenggelam, langsung klik. Setelah itu tahan untuk menarik, lepas untuk mengendurkan. Jaga penandanya di zona hijau.', 'Satu lagi: kadang ada ikan yang membawa surat. Baca dulu baik-baik. Di sini yang memancing bukan cuma kita.'],
      jalan: 'Tiga ekor, apa saja. Kalau talinya putus, artinya kamu menariknya terlalu semangat.',
      tamat: ['Tiga-tiganya masuk ember! Lolos uji. Sistem Memancing resmi dirilis, cuma terlambat beberapa tahun.', 'Joran itu untukmu. Pilih di inventory untuk membuka buku ikannya. Kalau dua belas jenis sudah lengkap, temui aku lagi.'],
    },
  });
});

// ---------------- SAVE ----------------
EXT.store('mancing', () => PCG_S, s => { // save impor tidak dipercaya: hanya ikan yang dikenal, angkanya dibatasi
  PCG_S = pcgKosong(); if (!s || typeof s !== 'object') return;
  const I = s.ikan && typeof s.ikan === 'object' ? s.ikan : {};
  for (const n of PCG_ID) {
    const q = Object.prototype.hasOwnProperty.call(I, n) ? I[n] : null; if (!q || !Number.isFinite(q.n) || q.n < 1) continue;
    const [a, b] = PCG_IKAN[n].cm; PCG_S.ikan[n] = { n: Math.min(1e6, Math.floor(q.n)), r: Number.isFinite(q.r) ? Math.round(Math.max(a, Math.min(b, q.r)) * 10) / 10 : a };
  }
  PCG_S.klaim = s.klaim === true;
});
EXT.on('start', cont => { if (!cont) PCG_S = pcgKosong(); PCG.tahap = ''; PCG.q = PCG.lompat = PCG.surat = null; PCG.sel = 0; });

// ---------------- GAMBAR ----------------
function pcgSprites() { // dipanggil masakSprites()
  const I = SPR.item;
  I.joranKosong = mkCanvas(16, 16);
  I.joran = spr(16, 16, R => { for (let i = 0; i < 12; i++) R(1 + i, 13 - i, i < 4 ? 2 : 1, i < 4 ? 2 : 1, i < 4 ? C.dbr : i % 3 ? C.lbr : C.br); R(4, 11, 3, 2, C.lgr); R(5, 12, 1, 1, C.gr); R(13, 2, 1, 7, '#d8e4ec'); R(12, 9, 3, 2, C.r); R(12, 11, 3, 1, C.w); });
  // semua ikan menghadap kiri. isi(A, rp) menambahkan ciri khas tiap jenis
  const ikan = (k, warna, [rx, ry], isi, depan) => { const rp = ramp5(warna); I[k] = art(16, 16, A => { if (depan) depan(A, rp); A.poly([[7 + rx * .75, 8], [15, 8 - ry], [14, 8], [15, 8 + ry]], rp); A.ell(7.2, 8, rx, ry, rp); if (isi) isi(A, rp); const x = Math.round(7.2 - rx) + 2; A.p(x, 7, 1, 1, '#ffffff'); A.p(x + 1, 7, 1, 1, C.k); }); };
  const titik = (A, L, c) => { for (const [x, y] of L) A.on(x, y, 1, 1, c); };
  ikan('ik1', '#9fc4dc', [5.6, 1.9], A => { A.on(3, 8, 9, 1, '#ffffff'); A.on(4, 6, 7, 1, '#4a7ca8'); });
  ikan('ik2', '#5a5f78', [6, 3], (A, rp) => { for (const [a, b, c, d] of [[2, 9, 0, 12], [3, 10, 3, 13], [2, 7, 0, 4]]) A.ln(a, b, c, d, rp[3]); A.on(3, 10, 8, 1, '#c8c4b8'); }, (A, rp) => A.poly([[6, 6], [13, 5], [12, 7]], rp));
  ikan('ik3', '#d85a3a', [6.2, 3], A => { for (let y = 6; y < 11; y += 2) for (let x = 5; x < 12; x += 2) A.on(x + (y >> 1) % 2, y, 1, 1, '#ffd890'); A.p(1, 11, 1, 2, '#ffd890'); }, (A, rp) => { A.poly([[8, 6], [14, 3], [13, 7]], rp); A.poly([[8, 10], [14, 13], [13, 9]], rp); });
  ikan('ik4', '#7a8c9c', [5.2, 4], A => { A.on(8, 3, 6, 10, '#c48a5a'); A.on(8, 4, 1, 8, '#ffffff'); }, (A, rp) => A.poly([[4, 5], [7, 1], [11, 5]], rp));
  ikan('ik5', '#4aa890', [5.4, 3.6], A => { for (const x of [5, 8, 11]) A.on(x, 4, 1, 8, '#1f5a58'); A.p(7, 1, 1, 3, C.y); A.p(6, 2, 3, 1, C.y); }, (A, rp) => A.poly([[5, 5], [9, 3], [11, 6]], rp));
  ikan('ik6', '#f4f0e8', [5.8, 3.4], A => { A.on(4, 5, 3, 3, '#e0502c'); A.on(8, 6, 3, 4, '#e0502c'); A.on(12, 6, 2, 2, '#e0502c'); titik(A, [[7, 9], [10, 5], [5, 10]], '#2a2430'); }, A => A.poly([[7, 10], [10, 14], [11, 10]], ramp5('#f0a080')));
  ikan('ik7', '#b8c4d8', [6, 2.6], A => { for (const x of [5, 7, 9, 11]) A.on(x, 6, 1, 4, '#6a7ca0'); A.on(4, 8, 9, 1, '#6a7ca0'); }, (A, rp) => A.poly([[6, 6], [8, 3], [9, 6]], rp));
  ikan('ik8', '#8a78b8', [4.8, 4.2], A => titik(A, [[5, 5], [8, 6], [10, 8], [6, 10], [9, 11], [7, 8], [11, 6]], '#ffffff'), (A, rp) => { A.poly([[5, 5], [11, 1], [10, 6]], rp); A.ln(6, 11, 11, 15, rp[3]); });
  I.ik9 = art(16, 16, A => { const a = ramp5('#4a90c8'), b = ramp5('#4a4474'); A.limb([[8, 11], [10, 14], [14, 15]], 1, .5, a); A.poly([[8, 1], [8, 13], [0, 8]], a); A.poly([[8, 1], [16, 8], [8, 13]], b); A.p(6, 4, 1, 1, '#ffffff'); A.p(9, 4, 1, 1, '#ffffff'); A.p(3, 7, 3, 1, C.y); A.p(2, 6, 1, 3, C.y); A.p(5, 8, 1, 1, C.y); }); // pari: kunci di sirip kiri, sirip kanan gelap
  ikan('ik10', '#8a8a4a', [5.2, 3.4], A => { A.on(3, 6, 10, 1, '#4c5228'); A.on(3, 9, 10, 1, '#4c5228'); titik(A, [[6, 8], [8, 8], [10, 8]], '#f0e8a0'); }, (A, rp) => { for (const x of [5, 7, 9, 11]) A.limb([[x, 6], [x + 1, 3]], .7, .5, rp); });
  I.ik11 = art(16, 16, A => { const B = ramp5('#5a8a4a'); A.limb([[3, 4], [8, 3], [12, 6], [8, 9], [4, 11], [8, 14], [14, 13]], 1.9, .7, B); A.p(3, 3, 1, 1, '#ffffff'); A.p(2, 5, 1, 1, C.r); titik(A, [[8, 3], [11, 6], [7, 9], [5, 12]], C.y); }); // belut
  I.ik12 = art(16, 16, A => { const B = ramp5('#7088a0'); A.poly([[11, 8], [15, 4], [14, 8], [15, 12]], B); A.ell(7, 8, 5.8, 4.8, B); A.on(5, 6, 5, 5, '#161428'); A.on(6, 7, 3, 3, '#2c2848'); A.p(2, 6, 1, 1, '#ffffff'); A.limb([[4, 12], [3, 15]], .6, .5, B); }); // gurame berlubang di tengah
}
const pcgHidup = () => PCG.tahap && W === OW;
function pcgUjung() { // ujung joran di dunia, melengkung ke arah ikan saat ditarik
  const p = G.p, [dx, dy] = PCG.aim, k = PCG.tahap === 'lempar' ? Math.min(1, PCG.t / .2) : 1, v = PCG.q ? PCG.q.v : 0;
  return [p.x + dx * (4 + 15 * k + v * 3) + (1 - Math.abs(dx)) * 9 * k, p.y - 10 + dy * (3 + 9 * k) - 13 + v * 6];
}
function pcgGaris(b, x0, y0, x1, y1, lendut, col, w = 1) { // garis pixel yang melendut ke bawah di tengahnya
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) + lendut)); b.fillStyle = col;
  for (let i = 0; i <= n; i++) { const k = i / n; b.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + lendut * 4 * k * (1 - k)), w, w); }
}
function pcgRiak(b, x, y, r, a, col = '#d8f4ff') { b.globalAlpha = a; b.fillStyle = col; for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; b.fillRect(Math.round(x + Math.cos(t) * r), Math.round(y + Math.sin(t) * r * .5), 1, 1); } b.globalAlpha = 1; }
function pcgPelampung() { // posisi pelampung saat ini
  const [ux, uy] = pcgUjung();
  if (PCG.tahap === 'lempar') { const k = Math.min(1, PCG.t / .45); return [ux + (PCG.x - ux) * k, uy + (PCG.y - uy) * k - Math.sin(k * Math.PI) * 18]; }
  if (PCG.tahap === 'tarik') return [PCG.x + Math.sin(PCG.t * 5 + PCG.q.a) * 4, PCG.y + Math.cos(PCG.t * 3.4) * 2];
  return [PCG.x, PCG.y + (PCG.tahap === 'gigit' ? 3 : Math.round(Math.sin(G.t * 2.6)))];
}
EXT.on('gambar', (L, lights, b, cx, cy) => { // penanda tempat jatuhnya kail saat Joran dipegang
  if (PCG.tahap || W !== OW || G.mode !== 'play' || G.place || G.hot[G.sel] !== 'Joran' || !(G.inv['Joran'] > 0) || G.lock || G.p.moving) return;
  const h = pcgTuju(); if (h) pcgRiak(b, h[0] - cx, h[1] - cy, 5 + Math.sin(G.t * 4), .75);
});
EXT.on('lapis', (L, b, cx, cy, lights) => {
  const p = G.p, q = PCG.lompat;
  if (q) { const k = Math.min(1, q.t / .55), x = q.x + (p.x - q.x) * k, y = q.y + (p.y - 14 - q.y) * k - Math.sin(k * Math.PI) * 24; L.push({ y: Math.max(p.y, q.y) + 1, f: () => b.drawImage(SPR.item[q.icon], Math.round(x - 8 - cx), Math.round(y - 8 - cy)) }); }
  if (!pcgHidup()) return;
  const [ux, uy] = pcgUjung(), [fx, fy] = pcgPelampung(), belakang = PCG.aim[1] < -.5, hx = p.x + PCG.aim[0] * 5, hy = p.y - 9 + PCG.aim[1] * 3;
  const joran = () => { pcgGaris(b, hx - PCG.aim[0] * 3 - cx, hy + 3 - cy, ux - cx, uy - cy, 0, '#3a2418', 2); pcgGaris(b, hx - PCG.aim[0] * 3 - cx, hy + 2 - cy, ux - cx, uy - cy, 0, C.lbr); b.fillStyle = C.lgr; b.fillRect(Math.round(hx - cx) - 1, Math.round(hy - cy), 3, 3); };
  L.push({ y: p.y + .49, f: () => { PCG.sembunyi = true; if (belakang) joran(); } }, { y: p.y + .51, f: () => { PCG.sembunyi = false; if (!belakang) joran(); } }); // pemain digambar di y + .5
  L.push({ y: fy, f: () => {
    const x = Math.round(fx - cx), y = Math.round(fy - cy);
    if (PCG.tahap !== 'lempar') { const cepat = PCG.tahap === 'tunggu' ? .7 : 2; for (const o of [0, .5]) { const k = (G.t * cepat + o) % 1; pcgRiak(b, x, y + 2, 2 + k * 7, (1 - k) * .7); } }
    if (PCG.tahap === 'tarik' || PCG.tahap === 'gigit') { pxEllipse(b, x, y + 4, 6, 2, 'rgba(8,14,36,.55)'); if (PCG.tahap === 'gigit') return; }
    b.fillStyle = C.k; b.fillRect(x - 2, y - 4, 5, 6); b.fillStyle = C.r; b.fillRect(x - 1, y - 3, 3, 2); b.fillStyle = C.w; b.fillRect(x - 1, y - 1, 3, 2); b.fillStyle = C.y; b.fillRect(x, y - 6, 1, 2);
  } });
  if (PCG.tahap === 'gigit') lights.push([fx, fy, 'cyan']);
});
EXT.on('render', (b, cx, cy) => {
  if (!pcgHidup()) return;
  const [ux, uy] = pcgUjung(), [fx, fy] = pcgPelampung(), v = PCG.q ? PCG.q.v : PCG.tahap === 'gigit' ? .6 : .15;
  pcgGaris(b, ux - cx, uy - cy, fx - cx, fy - 5 - cy, (1 - v) * 7, v > .8 ? '#ff8a7a' : '#e8f0f8');
});
EXT.on('labels', (cx, cy) => { // sctx, koordinat layar
  if (!pcgHidup() || (G.mode !== 'play' && G.mode !== 'pause')) return;
  const px = (G.p.x - cx) * S, py = (G.p.y - cy) * S, fx = (PCG.x - cx) * S, fy = (PCG.y - cy) * S;
  if (PCG.tahap === 'tunggu') return txt('tunggu...', fx, fy - 9 * S, C.lgr, 7);
  if (PCG.tahap === 'gigit') { txt('!', fx, fy - 10 * S - Math.abs(Math.sin(PCG.t * 14)) * 8, C.y, 26); return txt('KLIK!', fx, fy + 9 * S, C.w, 9); }
  if (PCG.tahap !== 'tarik') return;
  const q = PCG.q, [a, c] = pcgZona(q), w = Math.min(260, innerWidth - 40), h = 14, x = Math.max(20, Math.min(innerWidth - 20 - w, px - w / 2)), y = Math.max(60, Math.min(innerHeight - 190, py - 62 * S));
  const R = (X, Y, ww, hh, col) => { sctx.fillStyle = col; sctx.fillRect(Math.round(X), Math.round(Y), Math.round(ww), Math.round(hh)); };
  R(x - 8, y - 20, w + 16, 66, 'rgba(18,14,32,.92)'); txt('TEGANGAN TALI', x + w / 2, y - 6, C.c, 8);
  R(x - 2, y - 2, w + 4, h + 4, C.k); R(x, y, w * a, h, '#29568f'); R(x + w * a, y, w * (c - a), h, '#38b764'); R(x + w * c, y, w * (1 - c), h, '#b13e53');
  const m = x + w * q.v, dalam = q.v >= a && q.v <= c; R(m - 4, y - 5, 8, h + 10, C.k); R(m - 2, y - 3, 4, h + 6, dalam ? C.w : C.y);
  R(x - 2, y + h + 6, w + 4, 8, C.k); R(x, y + h + 8, w * Math.min(1, q.maju), 4, dalam ? C.lg : C.o);
  txt('tahan: tarik · lepas: kendur', x + w / 2, y + h + 27, C.lgr, 7);
});
