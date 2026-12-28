'use strict';
// ============================================================
//  CYBERWORLD - misi.js
//  Misi utama, misi sampingan, papan buruan (berulang), jurnal [J], pelacak HUD,
//  tanda di atas kepala NPC, dan penunjuk arah. Dimuat setelah game.js, tersambung lewat EXT.
// ============================================================

// ---------------- DATA NPC ----------------
// fungsi = nama pilihan untuk menjalankan fungsi asli NPC, sapa = kalimat di menu pilihan
const MISI_NPC = {
  sensei: { nama: 'Sudo Sensei', fungsi: 'Minta tips', sapa: 'Hohoho. Ada yang bisa kubantu?' },
  john: { nama: 'John the Ripper', fungsi: 'Soal party', sapa: 'Hm? Ada perlu apa?' },
  proxy: { nama: 'Proxy si Pedagang', fungsi: 'Buka toko', sapa: 'Selamat datang! Mau belanja, atau mau kerja?' },
  mandor: { nama: 'Mandor Make', fungsi: 'Bengkel', sapa: 'Yo! Mau make apa hari ini?' },
  ani: { nama: 'Admin Ani', fungsi: 'Ngobrol', sapa: 'Sebentar, aku lagi baca log. Oke, kenapa?' },
  bit: { nama: 'Bit', fungsi: 'Ngobrol', sapa: 'Psst! Sini, sini!' },
  byte: { nama: 'Byte', fungsi: 'Ngobrol', sapa: 'Hai. Bit tidak mengganggumu, kan?' },
  author: { nama: 'Author', fungsi: 'Ngobrol', sapa: 'Halo lagi, ROOT.' },
  papan: { nama: 'Papan Buruan' },
};
Object.assign(MISI_NPC, KER_MISI_NPC); // Kerajaan Cipher (js/kerajaan.js)
const MISI_ULANG = 1200; // misi papan buruan muncul lagi setelah 20 menit waktu main

// ---------------- DATA MISI ----------------
// dari / lapor = NPC pemberi / penerima laporan, lv = syarat level, syarat = misi yang harus selesai dulu (misi sampingan: minimal tutorial).
// tujuan.t: kalah (jenis / r), gembok, trojan, kumpul, serah, bicara, region, terminal, dungeon, peti, boss, panen, rumah, level, flag.
// mulai / jalan / tamat = dialog. Baris berupa teks (diucapkan NPC-nya) atau [nama, teks].
// lewat() = dipakai sekali saat memuat save dari sebelum ada jurnal: misi ini jelas sudah terlewati.
const misiBosKalah = id => OW.dungeons.some(D => DTHEME[D.theme].boss === id && G.dst[D.id] && G.dst[D.id].boss != null);
const MISI = {
  // ======== JALUR UTAMA ========
  u1: {
    nama: 'Bangun, Script Kiddie', jenis: 'utama', dari: 'sensei', lv: 1, hadiah: { exp: 30, alk: 40 }, lewat: () => G.flags.tutBox,
    ringkas: 'Kamu baru saja bangun di Localhost Village. Orang bijak berjenggot di dekat air mancur sepertinya sudah menunggumu.',
    tujuan: [{ t: 'flag', f: 'metSensei', npc: 'sensei', txt: 'Bicara dengan Sudo Sensei' }, { t: 'flag', f: 'tutBox', txt: 'Buka Locked Box latihan pakai hydra', di: () => { const b = OW.boxes.find(b => b.tut); return [b.x * TS + 8, b.y * TS + 12]; } }],
    mulai: [], jalan: 'Box latihannya di sebelah kananku. Gemboknya PASSWORD, jadi pilih tool yang menebak password.',
    tamat: ['Kerja bagus. Box pertama selalu paling berkesan. Box pertamaku dulu isinya cookie, dan sudah kedaluwarsa.', 'Mulai sekarang kucatat tugas-tugasmu di JURNAL. Tekan [J] kapan saja untuk melihatnya.'],
  },
  u2: {
    nama: 'Bersih-Bersih Spam', jenis: 'utama', dari: 'sensei', lv: 1, syarat: ['u1'], hadiah: { exp: 45, alk: 60, item: { 'Patch Kit': 1 } }, lewat: () => G.lv >= 5,
    ringkas: 'Spam Slime menumpuk di utara desa. Lemah, tapi kalau dibiarkan antrean pesannya bisa penuh.',
    tujuan: [{ t: 'kalah', jenis: ['slime'], r: 1, n: 5, txt: 'Kalahkan Spam Slime' }],
    mulai: ['Sejak update kacau itu, Spam Slime menumpuk di utara desa. Lemah, tapi kalau dibiarkan mereka memenuhi antrean.', 'Spam itu pesan massal yang tidak diminta. Sebagian cuma iklan, sebagian lagi pembawa tautan jahat. Karena itu yang dibersihkan duluan ya yang kelihatan sepele.'],
    jalan: 'Slime-nya ada di utara desa. Ikuti jalan setapak, lalu tahan klik kiri.',
    tamat: ['Nah, antrean desa lega lagi. Tadi aku sempat menerima 40 tawaran jenggot palsu.', 'Kamu mulai terbiasa bertarung. Berikutnya kita belajar mengetuk pintu.'],
  },
  u3: {
    nama: 'Ketuk Pintunya Dulu', jenis: 'utama', dari: 'sensei', lv: 3, syarat: ['u2'], hadiah: { exp: 60, alk: 80, item: { 'ransum CPU': 2 } }, lewat: () => G.lv >= 7,
    ringkas: 'Pelajari port scanning: cari pintu yang lupa ditutup, lalu buka Locked Box bergembok PORT dengan nmap.',
    tujuan: [{ t: 'gembok', lock: ['port'], n: 1, txt: 'Buka gembok PORT TERTUTUP dengan nmap' }],
    mulai: ['Kamu sudah punya NMAP. Bayangkan sebuah server itu gedung dengan 65.535 pintu bernomor. Pintu itu namanya PORT.', 'Nmap mengetuk pintu-pintu itu lalu melihat jawabannya: open, closed, atau filtered kalau dijaga firewall. Di balik port yang open ada service, misalnya 22 untuk SSH dan 443 untuk HTTPS.', 'Pelajaran untuk pemilik gedung: tutup port yang tidak dipakai. Pelajaran untuk pengetuk: scan hanya sistem milikmu atau yang sudah memberimu izin.'],
    jalan: 'Cari Locked Box bergembok PORT di utara. Kalau sudah habis, malware Packet Plains kadang menjatuhkannya juga.',
    tamat: ['Ketemu satu port yang lupa ditutup, kan? Selalu ada satu.', 'Di dunia nyata, admin yang baik men-scan jaringannya sendiri sebelum orang lain yang melakukannya.'],
  },
  u4: {
    nama: 'Seberangi Sungai Data', jenis: 'utama', dari: 'sensei', lv: 5, syarat: ['u3'], hadiah: { exp: 90, alk: 120, item: { 'Patch Kit': 2 } }, lewat: () => G.lv >= 10,
    ringkas: 'Packet Plains dipenuhi Worm yang menyebar lewat jaringan. Kurangi jumlahnya sebelum sampai ke desa.',
    tujuan: [{ t: 'region', r: 1, txt: 'Masuki Packet Plains' }, { t: 'kalah', jenis: ['worm'], n: 6, txt: 'Kalahkan Worm' }],
    mulai: ['Kamu sudah Pentester sekarang. Waktunya masuk lebih dalam ke Packet Plains.', 'Di sana banyak WORM. Beda dengan virus yang menumpang file, worm menyalin dirinya sendiri dari satu mesin ke mesin lain lewat jaringan, tanpa perlu diklik siapa pun.', 'Obatnya membosankan tapi ampuh: pasang patch secepatnya, dan pisahkan jaringan supaya satu mesin sakit tidak menulari semuanya.'],
    jalan: 'Worm berkumpul agak jauh di utara, lewat jembatan sungai data. Tebasan pedang paling ampuh.',
    tamat: ['Enam worm berkurang. Sayangnya mereka juga pandai berkembang biak.', 'Itu berarti ada induknya. Kumpulkan pengalaman dulu, lalu temui aku lagi.'],
  },
  u5: {
    nama: 'Raja di Bawah Kabel', jenis: 'utama', dari: 'sensei', lv: 9, syarat: ['u4'], hadiah: { exp: 150, alk: 250, item: { 'exploit.py': 1 } }, lewat: () => misiBosKalah('wormking') || G.lv >= 14,
    ringkas: 'Sumber Worm ada di dungeon bawah tanah Packet Plains. Turun, cari ruang paling ujung, dan kalahkan rajanya.',
    tujuan: [{ t: 'boss', id: 'wormking', txt: 'Kalahkan Worm King' }],
    mulai: ['Sumber worm-nya ketemu. Di bawah Packet Plains ada dua dungeon: Terowongan Kabel dan Gudang Router Tua. Worm King bersarang di ruang paling ujung.', 'Dalam insiden sungguhan namanya mencari akar masalah. Membunuh gejalanya satu per satu tidak akan pernah selesai.', 'Bawa Patch Kit yang banyak. Kalau muncul garis merah di lantai, menghindarlah ke samping, jangan mundur.'],
    jalan: 'Pintu dungeon-nya ada di peta [M], lingkaran oranye di Packet Plains. Worm King di salah satunya sudah cukup.',
    tamat: ['Worm King tumbang? Hohoho! Kabel-kabel desa langsung berhenti menggeliat.', 'Sekarang semua mata tertuju ke barat. Ke tempat yang gelap.'],
  },
  u6: {
    nama: 'Gelap di Barat', jenis: 'utama', dari: 'sensei', lv: 12, syarat: ['u5'], hadiah: { exp: 180, alk: 300, item: { 'proxy chain': 1 } }, lewat: () => G.lv >= 17,
    ringkas: 'Jelajahi Hash Caverns, buru Rootkit Shade yang bersembunyi di kegelapan, dan pecahkan gembok hash.',
    tujuan: [{ t: 'region', r: 2, txt: 'Masuki Hash Caverns' }, { t: 'kalah', jenis: ['shade'], n: 5, txt: 'Kalahkan Rootkit Shade' }, { t: 'gembok', lock: ['hash'], n: 1, txt: 'Buka gembok HASH' }],
    mulai: ['Red Teamer! Kamu siap ke Hash Caverns di barat. Bawa nyali, senter tidak akan banyak membantu.', 'Penghuninya ROOTKIT SHADE. Rootkit menyembunyikan dirinya dari sistem yang ditumpanginya: proses, file, bahkan log-nya ikut dipalsukan.', 'Karena sistemnya sendiri sudah berbohong, rootkit dicari dari luar: boot dari media yang bersih, lalu periksa. Di gua ini, "media bersih"-nya Bom Logika.'],
    jalan: 'Hash Caverns di barat. Shade baru terlihat kalau dekat, dan gembok hash dibuka dengan john atau hashcat.',
    tamat: ['Kamu kembali dengan mata yang masih berfungsi. Bagus.', 'Kristal di gua itu menyimpan hash, dan ada sesuatu yang besar bercermin di baliknya. Berlatihlah sebelum ke sana lagi.'],
  },
  u7: {
    nama: 'Pantulan Kristal', jenis: 'utama', dari: 'sensei', lv: 16, syarat: ['u6'], hadiah: { exp: 230, alk: 400, item: { 'Patch Kit': 3 } }, lewat: () => misiBosKalah('crystalroot') || G.lv >= 20,
    ringkas: 'Crystal Rootkit bersembunyi di dungeon Hash Caverns. Selama dia di sana, tidak ada log gua yang bisa dipercaya.',
    tujuan: [{ t: 'boss', id: 'crystalroot', txt: 'Kalahkan Crystal Rootkit' }],
    mulai: ['Log dari Hash Caverns bilang semuanya aman. Terlalu aman. Itu ulah CRYSTAL ROOTKIT.', 'Log yang disimpan di mesin yang sama bisa diubah penyusup. Makanya log penting dikirim ke server lain yang tidak bisa dia sentuh.', 'Dia ada di Tambang Hash atau Gua Salt Kristal. Dia suka menghilang lalu muncul di dekatmu. Bom Logika paling ampuh.'],
    jalan: 'Turunlah ke salah satu dungeon Hash Caverns. Ruang boss selalu di paling ujung.',
    tamat: ['Log gua mulai jujur lagi. Isinya mengerikan, tapi jujur.', 'Tinggal satu wilayah sebelum benteng itu: rawa di timur.'],
  },
  u8: {
    nama: 'Rawa yang Bocor', jenis: 'utama', dari: 'sensei', lv: 18, syarat: ['u7'], hadiah: { exp: 280, alk: 500, item: { 'fragmen 0-day': 1 } }, lewat: () => G.lv >= 22,
    ringkas: 'SQL Swamp adalah rawa tabel database yang bocor. Hadapi Phish Frog dan buka satu box database di sana.',
    tujuan: [{ t: 'region', r: 3, txt: 'Masuki SQL Swamp' }, { t: 'kalah', jenis: ['frog'], n: 6, txt: 'Kalahkan Phish Frog' }, { t: 'gembok', lock: ['db'], n: 1, txt: 'Buka gembok DATABASE (sqlmap, Lv 20)' }],
    mulai: ['Di timur ada SQL Swamp. Dulu itu database yang rapi, sekarang tabelnya bocor ke mana-mana.', 'Kataknya bernama PHISH FROG. Mereka memancing dengan umpan yang kelihatan menguntungkan. Ingat: yang mendesakmu supaya buru-buru biasanya sedang menipumu.', 'Box di sana bergembok DATABASE. Kamu butuh sqlmap, dan itu terbuka di Lv 20. Sambil menunggu, urus dulu kataknya.'],
    jalan: 'SQL Swamp di timur. Kataknya dulu, box database-nya menyusul begitu kamu punya sqlmap di Lv 20.',
    tamat: ['Bajumu bau rawa. Tapi satu database sudah aman.', 'Katak sebanyak itu pasti punya ratu. Kamu tahu apa artinya.'],
  },
  u9: {
    nama: 'Umpan Sang Ratu', jenis: 'utama', dari: 'sensei', lv: 22, syarat: ['u8'], hadiah: { exp: 340, alk: 600, item: { 'Patch Kit': 3, 'proxy chain': 1 } }, lewat: () => misiBosKalah('phishqueen') || G.lv >= 26,
    ringkas: 'Phish Queen mengirim umpan khusus untuk tiap korbannya dari dungeon SQL Swamp. Hentikan sebelum desa jadi sasaran.',
    tujuan: [{ t: 'boss', id: 'phishqueen', txt: 'Kalahkan Phish Queen' }],
    mulai: ['PHISH QUEEN tidak menebar jaring sembarangan. Dia mempelajari korbannya dulu, lalu menulis pesan yang pas. Itu namanya spear phishing.', 'Kemarin aku menerima surat berisi nama kucingku. Aku tidak pernah bercerita ke siapa pun soal kucingku. Aku cuma mengunggah 300 fotonya.', 'Dia ada di Saluran Database atau Arsip Tabel Busuk. Jaga jarak dan pakai busur.'],
    jalan: 'Sang ratu ada di dungeon SQL Swamp. Jangan berdiri lama di dekatnya.',
    tamat: ['Kotak masukku sunyi untuk pertama kalinya. Kucingku juga lebih tenang.', 'Tinggal satu tempat yang tersisa di peta. Dan kamu belum boleh masuk ke sana.'],
  },
  u10: {
    nama: 'Jalan Menuju ROOT', jenis: 'utama', dari: 'sensei', lv: 25, syarat: ['u9'], hadiah: { exp: 400, alk: 800, item: { 'exploit.py': 2 } }, lewat: () => G.lv >= 30 && G.flags.kali,
    ringkas: 'Gerbang Kernel Citadel hanya mengakui ROOT yang memegang Lencana Kali. Capai Lv 30 dan kuasai semua tools.',
    tujuan: [{ t: 'level', n: 30, txt: 'Capai Lv 30' }, { t: 'flag', f: 'kaliScene', txt: 'Dapatkan Lencana Kali' }],
    mulai: ['Di ujung utara berdiri Kernel Citadel. Kernel itu inti sistem. Siapa yang menguasainya, menguasai segalanya.', 'Gerbangnya hanya mengakui dua hal: pangkat ROOT di Lv 30, dan Lencana Kali. Kata orang, lencana itu datang sendiri ke pemegang semua tools.', 'Tidak ada jalan pintas. Berlatihlah di rawa dan dungeon-nya. Papan Buruan juga selalu butuh orang.'],
    jalan: 'Lv 30 dan semua tools. Buru malware di SQL Swamp, turun ke dungeon, atau ambil kerjaan di Papan Buruan.',
    tamat: ['Seekor naga biru raksasa terbang di atas desa, lalu kamu datang dengan lencana di dada.', 'Tujuh puluh tahun aku menulis dokumentasi soal lencana itu, dan baru sekarang melihatnya langsung.'],
  },
  u11: {
    nama: 'Di Balik Firewall', jenis: 'utama', dari: 'sensei', lv: 30, syarat: ['u10'], hadiah: { exp: 450, alk: 1000, btc: 1, item: { 'Patch Kit': 5 } }, lewat: () => G.flags.gateOpen && misiBosKalah('ransomlord') || G.flags.bobDown,
    ringkas: 'Tunjukkan lencanamu di gerbang Kernel Citadel, lalu kalahkan Ransom Overlord yang mengunci isi benteng.',
    tujuan: [{ t: 'flag', f: 'gateOpen', txt: 'Buka gerbang Kernel Citadel', di: () => misiGerbang() }, { t: 'boss', id: 'ransomlord', txt: 'Kalahkan Ransom Overlord' }],
    mulai: ['Waktunya, ROOT. Periksa gerbang Kernel Citadel di ujung utara. Firewall Warden akan mengenali lencanamu.', 'Di dalamnya ada RANSOM OVERLORD. Dia mengenkripsi semua yang disentuhnya, lalu menagih tebusan. Membayar tidak menjamin datanya kembali, jadi jangan pernah berharap pada janjinya.', 'Kalahkan dia dulu di dungeon benteng. Aku tidak mau ada yang menyerangmu dari belakang saat kamu ke konsol utama.'],
    jalan: 'Gerbangnya di ujung utara, lurus dari desa. Ransom Overlord ada di Inti Kernel atau Ruang Swap Terlarang.',
    tamat: ['Ransom Overlord tumbang tanpa sepeser pun tebusan. Aku bangga sekali.', 'Satu hal lagi: portal ke Ruang Root hanya mengenali orang yang membawa enam Pecahan Commit dari boss tiap wilayah. Kalau masih kurang, warga di sana pasti sedang butuh bantuanmu.'],
  },
  u12: {
    nama: 'Konsol Sang Author', jenis: 'utama', dari: 'sensei', lapor: 'author', lv: 30, syarat: ['u11'], hadiah: { exp: 500, alk: 1500, btc: 3 }, lewat: () => G.flags.bobDown,
    ringkas: 'Portal ke Ruang Root ada di dalam Kernel Citadel. Di sanalah kode dunia ini ditulis ulang. Hadapi siapa pun yang duduk di depan konsolnya.',
    tujuan: [{ t: 'flag', f: 'bobDown', txt: 'Rebut Ruang Root', di: () => [THRONE.x * TS + 8, THRONE.y * TS + 12] }],
    mulai: ['Di ujung jalan benteng ada portal ungu. Itu Ruang Root, tempat dunia ini ditulis ulang.', 'Semua orang di sini percaya Sang Author yang mengirim malware. Aku tidak tahu harus percaya apa. Yang jelas, jawabannya ada di depan konsol itu.', 'Istirahatlah dulu, isi Patch Kit, simpan progres. Lalu pergilah. Dan pulanglah juga, ya. Itu perintah.'],
    jalan: 'Portalnya di ujung jalan Kernel Citadel, di depan lingkaran api. Hati-hati.',
    tamat: ['Jadi ini jurnalmu? Rapi sekali. Dokumentasi sebagus ini belum pernah ada di proyekku.', 'Pelajaran untukku: jangan memberi akses penuh hanya karena berteman. Beri secukupnya, dan baca setiap commit.', 'Ini dari kas proyek. Papan Buruan masih akan terisi, jadi mainlah sesukamu. Duniaku aman di tanganmu.'],
  },

  // ======== MISI SAMPINGAN ========
  byte1: {
    nama: 'Selamat, Anda Menang!', dari: 'byte', lv: 2, hadiah: { exp: 45, alk: 60 },
    ringkas: 'Bit menerima pesan hadiah 1 BTC atas nama Proxy. Byte curiga. Periksa kebenarannya sebelum Bit mengeklik.',
    tujuan: [
      { t: 'bicara', npc: 'proxy', txt: 'Tanya Proxy soal undian itu', teks: ['Undian 1 BTC? Dari AKU? Aku bahkan menagih kantong plastik!', 'Aku tidak pernah mengirim pesan seperti itu. Untung kamu tanya langsung, bukan membalas pesannya. Coba bawa pesannya ke Admin Ani.'] },
      { t: 'bicara', npc: 'ani', txt: 'Minta Admin Ani memeriksa tautannya', teks: ['Coba kulihat... "Klik dalam 5 menit atau hadiah hangus!" Mendesak, terlalu menguntungkan, dan minta password. Phishing klasik.'],
        kuis: { tanya: 'Sekarang kamu yang periksa. Toko asli Proxy beralamat di proxy.cyber. Tautan mana yang benar-benar menuju ke sana?', pilih: ['proxy.cyber.hadiah-btc.net', 'proxy-cyber.net/login', 'toko.proxy.cyber/undian'], benar: 2, salah: 'Bukan. Baca domain dari belakang, tepat sebelum garis miring pertama. Yang di depan bisa ditulis siapa saja sesukanya.', tepat: 'Betul! Domain dibaca dari belakang, dan yang ini berakhir di proxy.cyber. Dua lainnya milik orang lain yang menumpang nama. Bilang ke Byte: jangan diklik, laporkan, dan nyalakan verifikasi dua langkah.' } }],
    mulai: ['Bit dapat pesan: "SELAMAT! Anda menang 1 BTC dari Toko Proxy! Klik dan masukkan password!" Dia sudah siap mengeklik.', 'Aku sembunyikan mouse-nya untuk sementara. Bisa tolong tanyakan ke Proxy, apa benar dia yang mengirim? Lalu minta Admin Ani memeriksa tautannya.'],
    jalan: 'Tanya Proxy, lalu Admin Ani di utara desa. Cepat, Bit mulai mencari mouse-nya.',
    tamat: ['Jadi benar phishing. Memastikan lewat jalur lain, bukan membalas pesannya. Kucatat.', 'Bit kecewa, tapi password-nya selamat. Password-nya "bit123", omong-omong. Itu masalah berikutnya.'],
  },
  mandor1: {
    nama: 'Dependensi Pertama', dari: 'mandor', lv: 2, hadiah: { exp: 40, alk: 40, item: { 'Kapak': 1 } },
    ringkas: 'Mandor Make kehabisan bahan. Tebang pohon dan pecahkan batu di Packet Plains, lalu serahkan kepadanya.',
    tujuan: [{ t: 'serah', item: 'Kayu', n: 8, txt: 'Serahkan Kayu' }, { t: 'serah', item: 'Batu', n: 3, txt: 'Serahkan Batu' }],
    mulai: ['Yo! Aku mau make, tapi gagal terus: "missing dependency: kayu, batu". Gudangku kosong!', 'Bawakan 8 Kayu dan 3 Batu. Tebas pohon dan bongkahan batu di utara pakai pedang, agak lama tapi bisa. Nanti kukasih alat yang lebih waras.'],
    jalan: '8 Kayu, 3 Batu. Tidak ada package manager di sini, jadi harus ditebang sendiri.',
    tamat: ['Dependensi terpenuhi, 0 vulnerabilities! Belum pernah aku melihat tulisan itu.', 'Nih, sesuai janji. Mulai sekarang jangan menebang pohon pakai pedang lagi, kasihan pedangnya.'],
  },
  proxy1: {
    nama: 'Password Paling Laku', dari: 'proxy', lv: 8, hadiah: { exp: 110, alk: 250 },
    ringkas: 'Proxy ingin memeriksa apakah password pelanggannya ada di daftar bocoran. Carikan wordlist dari malware dan Locked Box.',
    tujuan: [{ t: 'serah', item: 'wordlist.txt', n: 1, txt: 'Serahkan wordlist.txt' }, { t: 'gembok', lock: ['password', 'port'], n: 2, txt: 'Buka gembok PASSWORD atau PORT' }],
    mulai: ['Pelangganku mengeluh akunnya dibobol. Usut punya usut, password-nya dipakai di lima tempat, dan salah satunya bocor.', 'Itu namanya credential stuffing: password bocor dari satu situs dicoba ke situs lain. Aku mau mencocokkan password pelangganku dengan daftar bocoran.', 'Carikan 1 wordlist.txt. Malware suka menyimpannya di Locked Box dan peti dungeon. Kubayar lebih mahal dari harga toko!'],
    jalan: 'Wordlist kadang ada di Locked Box dan peti dungeon. Jangan dijual dulu, serahkan ke aku!',
    tamat: ['Hmm... 6 dari 10 pelanggan memakai "123456". Sisanya "1234567", merasa lebih aman.', 'Sudah kusuruh mereka memakai password berbeda di tiap tempat, disimpan di password manager. Ini bayaranmu!'],
  },
  mandor2: {
    nama: 'make install rumah', dari: 'mandor', lv: 4, syarat: ['mandor1'], hadiah: { exp: 90, alk: 150, item: { 'Beliung': 1 } }, lewat: () => G.home.lv > 0,
    ringkas: 'Bangun rumah pertamamu lewat tab BANGUN di bengkel Mandor Make. Lokasinya bebas kamu pilih.',
    tujuan: [{ t: 'rumah', lv: 1, txt: 'Bangun Gubuk', npc: 'mandor' }],
    mulai: ['Kamu masih tidur di alun-alun, ya? Air mancurnya memang bagus, tapi bukan kasur.', 'Kumpulkan 30 Kayu, 15 Batu, 10 Serat, dan 500 ALK. Lalu buka bengkelku, tab BANGUN. Kamu pilih lokasinya, aku yang datang.', 'Serat didapat dari menebas alang-alang. Kalau rumahnya jadi, ada bonus alat dariku.'],
    jalan: 'Butuh 30 Kayu, 15 Batu, 10 Serat, 500 ALK. Pesan lewat tab BANGUN di bengkelku.',
    tamat: ['make: *** rumah selesai, tanpa error! Kasurnya bisa memulihkanmu dan menyimpan progres.', 'Ini beliung untukmu. Suatu hari kamu pasti mau dinding batu.'],
  },
  bit1: {
    nama: 'Box yang Jalan Sendiri', dari: 'bit', lv: 5, hadiah: { exp: 85, alk: 120, item: { 'exploit.py': 1 } },
    ringkas: 'Bit bersumpah ada box yang berjalan di Packet Plains. Buktikan bahwa itu Trojan yang menyamar.',
    tujuan: [{ t: 'trojan', n: 1, txt: 'Bongkar box palsu (Trojan)' }, { t: 'kalah', jenis: ['trojan'], n: 2, txt: 'Kalahkan Trojan Horse' }],
    mulai: ['Psst! Aku lihat lagi! Box di Packet Plains itu PUNYA KAKI! Byte bilang itu Trojan, aku bilang itu box yang rajin olahraga.', 'Bisa kamu buktikan? Kalau box-nya tidak muncul di minimap, berarti ada yang aneh sama dia.'],
    jalan: 'Box berkaki itu di Packet Plains. Yang asli muncul di minimap, yang palsu tidak!',
    tamat: ['Jadi BENAR Trojan?! Dia menyamar jadi barang yang kita mau, lalu kita sendiri yang membukanya?', ['Byte', 'Persis. Trojan tidak menyebar sendiri seperti worm. Dia menunggu kita menjalankannya. Makanya unduh hanya dari sumber resmi, dan cocokkan checksum-nya.'], 'Oke, oke. Mulai sekarang aku curiga ke semua box. Termasuk kotak bekalku.'],
  },
  mandor3: {
    nama: 'Kebun Percontohan', dari: 'mandor', lv: 5, bila: () => G.home.lv > 0, bilaTxt: 'Butuh rumah', hadiah: { exp: 85, alk: 120, item: { 'Pupuk NPK': 2, 'Biji Tomat': 3 } },
    ringkas: 'Mandor Make ingin melihat kebunmu jalan. Cangkul tanah di sekitar rumah, tanam, siram, lalu panen.',
    tujuan: [{ t: 'panen', n: 6, txt: 'Panen hasil kebun', di: () => HOME.x == null ? null : [HOME.x * TS + 24, (HOME.y + 2) * TS] }],
    mulai: ['Rumah sudah ada, tapi halamannya kosong. Itu namanya resource menganggur!', 'Beli Cangkul, Gembor, dan biji di tab TANI. Cangkul tanah dekat rumahmu, tanam, lalu siram. Tanaman cuma tumbuh kalau tanahnya basah.', 'Panen 6 biji apa saja, nanti kukasih pupuk pabrikan.'],
    jalan: 'Kentang Chip paling cepat, 3 menit. Jangan lupa disiram, tanah kering itu sama dengan proses yang di-pause.',
    tamat: ['Wah, uptime kebunmu 100%! Kentangnya renyah, chip-nya asli.', 'Ini NPK dan biji tomat. Panennya bisa dua kali lipat. Bukan NPM, jadi tidak bikin disk penuh.'],
  },
  john1: {
    nama: 'Kata Sandi Warga', dari: 'john', lv: 8, hadiah: { exp: 120, alk: 200 },
    ringkas: 'John ingin menunjukkan betapa lemahnya password box di sekitar desa. Buka beberapa dengan hydra.',
    tujuan: [{ t: 'gembok', lock: ['password'], n: 2, txt: 'Buka gembok PASSWORD dengan hydra' }],
    mulai: ['Kamu sudah menguasai hydra. Coba buka dua box bergembok password, lalu perhatikan isinya: admin, 123456, qwerty. Selalu itu.', 'Hydra menebak langsung ke pintu login. Itu serangan online: lambat dan berisik. Situs yang benar akan membatasi percobaan dan mengunci sementara.', 'Password pendek tetap kalah. Yang menang itu frasa panjang yang unik, ditambah verifikasi dua langkah.'],
    jalan: 'Dua gembok PASSWORD. Packet Plains penuh dengan itu. Penduduknya malas berpikir.',
    tamat: ['Dua box, dan tidak satu pun password yang mengejutkan. Kadang aku rindu lawan yang sulit.', 'Kalau password-mu ada di wordlist-ku, ganti malam ini juga.'],
  },
  proxy2: {
    nama: 'Logistik Bawah Tanah', dari: 'proxy', lv: 9, hadiah: { exp: 130, alk: 350, item: { 'Patch Kit': 2 } },
    ringkas: 'Barang dagangan Proxy hanyut ke dungeon Packet Plains. Turun dan periksa peti emas di sana.',
    tujuan: [{ t: 'dungeon', tema: 0, txt: 'Masuk ke dungeon Packet Plains' }, { t: 'peti', n: 4, txt: 'Buka peti dungeon' }],
    mulai: ['Kirimanku salah rute! Router-nya disusupi worm, jadi peti-petiku hanyut ke dungeon di bawah Packet Plains.', 'Buka 4 peti saja. Isinya boleh kamu simpan, aku cuma butuh nomor resinya untuk klaim asuransi.'],
    jalan: 'Peti emas di dungeon Packet Plains. Bisa dibuka langsung, tidak pakai tool.',
    tamat: ['Resi lengkap! Asuransinya cair, katanya penyebabnya "bencana alam: cacing".', 'Lain kali kirimannya kupakaikan nomor pelacakan DAN segel. Kalau segelnya rusak, ketahuan ada yang mengutak-atik di jalan.'],
  },
  john2: {
    nama: 'Garam di Atas Hash', dari: 'john', lv: 11, syarat: ['john1'], hadiah: { exp: 160, alk: 250, item: { 'exploit.py': 1 } },
    ringkas: 'John mengajarkan beda hash dan enkripsi. Pecahkan dua gembok HASH di Hash Caverns dengan john.',
    tujuan: [{ t: 'gembok', lock: ['hash'], n: 2, txt: 'Buka gembok HASH' }],
    mulai: ['Banyak yang salah bilang "password-nya dienkripsi". ENKRIPSI bisa dibalik kalau punya kuncinya. HASH satu arah, tidak ada kunci untuk mengembalikannya.', 'Jadi aku tidak membuka hash. Aku menebak satu kata, meng-hash-nya, lalu membandingkan hasilnya. Cocok berarti ketemu. Semuanya offline, tidak ada yang bisa mengunciku.', 'Lawannya SALT, nilai acak yang berbeda untuk tiap password, plus algoritma lambat seperti bcrypt. Dua box hash di Hash Caverns. Rasakan sendiri.'],
    jalan: 'Dua gembok HASH di Hash Caverns, di barat. Pakai john, namanya juga namaku.',
    tamat: ['Lama, ya? Itu gunanya bcrypt. Lambat buatmu sekali, lambat buat penyerang jutaan kali.', 'Dan karena salt, dua orang dengan password sama tetap punya hash yang berbeda. Tabel hash siap pakai jadi tidak berguna.'],
  },
  ani1: {
    nama: 'Aturan 3-2-1', dari: 'ani', lv: 12, hadiah: { exp: 170, alk: 250, item: { 'ransum CPU': 3 } },
    ringkas: 'Admin Ani ingin progresmu dicadangkan di beberapa tempat, sebelum ransomware sempat menyentuhnya.',
    tujuan: [{ t: 'terminal', n: 3, txt: 'Simpan di Checkpoint Terminal yang berbeda' }],
    mulai: ['Kamu pernah dengar RANSOMWARE? Dia mengenkripsi datamu, lalu minta tebusan. Penawar terbaiknya bukan uang, tapi BACKUP.', 'Ingat aturan 3-2-1: 3 salinan data, di 2 jenis media, dan 1 di lokasi lain. Kalau bisa ada yang offline, karena backup yang selalu tersambung ikut terenkripsi.', 'Latihannya: simpan progresmu di 3 Checkpoint Terminal yang berbeda. Desa, Packet Plains, dan Hash Caverns yang paling dekat.'],
    jalan: 'Tiga terminal yang berbeda, ya. Menekan yang sama tiga kali itu namanya optimisme, bukan backup.',
    tamat: ['Tiga lokasi, bagus. Satu hal lagi yang sering dilupakan: coba RESTORE-nya. Backup yang belum pernah dites itu cuma harapan.', 'Kalau Ransomware Golem datang, kita tinggal menghapusnya dan memulihkan data. Dia pasti sebal.'],
  },
  byte2: {
    nama: 'Gerombolan Zombie', dari: 'byte', lv: 14, syarat: ['byte1'], hadiah: { exp: 190, alk: 300 },
    ringkas: 'Botnet Bug membanjiri jaringan desa sampai macet. Basmi kawanannya di Hash Caverns atau SQL Swamp.',
    tujuan: [{ t: 'kalah', jenis: ['bug'], n: 8, txt: 'Kalahkan Botnet Bug' }],
    mulai: ['Internet desa lambat sekali tadi malam. Ternyata Botnet Bug membanjiri kita dengan permintaan palsu. Itu serangan DDoS.', 'Botnet itu kumpulan perangkat terinfeksi yang disetir dari jauh. Kamera, router, bahkan kulkas. Kebanyakan masuk lewat password bawaan pabrik yang tidak pernah diganti.', 'Kurangi 8 ekor. Mereka ada di Hash Caverns dan SQL Swamp.'],
    jalan: 'Botnet Bug selalu berkerumun. Bom Logika kena semuanya sekaligus.',
    tamat: ['Ping desa turun lagi! Bit langsung bermain game sampai lupa makan.', 'Aku juga sudah mengganti password kulkas kami. Tadinya "kulkas".'],
  },
  proxy3: {
    nama: 'Barang Tanpa Nama', dari: 'proxy', lv: 15, syarat: ['proxy1'], hadiah: { exp: 190, alk: 700 },
    ringkas: 'Proxy menerima pesanan aneh untuk fragmen 0-day. Kumpulkan, lalu tentukan nasibnya bersama Proxy.',
    tujuan: [{ t: 'serah', item: 'fragmen 0-day', n: 2, txt: 'Serahkan fragmen 0-day' }],
    mulai: ['Ssst. Ada pembeli bertopeng yang mencari fragmen 0-DAY. Itu celah yang belum diketahui pembuat softwarenya, jadi belum ada patch-nya. Nol hari untuk bersiap.', 'Dia menawar mahal. Terlalu mahal. Aku pedagang, tapi aku juga tinggal di desa ini.', 'Bawakan aku 2 fragmen lebih dulu sebelum dia menemukannya. Akan kukirim ke pembuatnya supaya ditambal.'],
    jalan: 'Fragmen 0-day kadang ada di Locked Box dan peti dungeon.',
    tamat: ['Sudah kukirim ke pembuatnya, lengkap dengan cara menirunya. Ini namanya responsible disclosure: beri tahu mereka dulu, beri waktu menambal, baru umumkan.', 'Mereka membayar bug bounty! Halal, legal, dan aku bisa tidur nyenyak. Ini bagianmu.'],
  },
  ani2: {
    nama: 'Akses Secukupnya', dari: 'ani', lv: 16, syarat: ['ani1'], hadiah: { exp: 210, alk: 400, item: { 'proxy chain': 1 } },
    ringkas: 'SSH key warga tercecer di mana-mana dan masih aktif. Kumpulkan supaya Admin Ani bisa mencabut aksesnya.',
    tujuan: [{ t: 'serah', item: 'SSH key', n: 2, txt: 'Serahkan SSH key' }],
    mulai: ['Aku mengaudit akses desa. Tebak ada berapa SSH key yang masih aktif? 47. Penduduknya cuma belasan.', 'Prinsipnya LEAST PRIVILEGE: tiap orang hanya diberi akses yang dia butuhkan, selama dia butuh. Firewall juga begitu: tolak semua dulu, baru izinkan yang perlu.', 'Bawakan 2 SSH key yang tercecer di Locked Box atau peti dungeon. Kunci hilang yang tidak dicabut itu pintu yang terbuka.'],
    jalan: 'SSH key yang tercecer kadang ada di Locked Box dan peti. Jangan dijual ke Proxy!',
    tamat: ['Terima kasih. Sudah kucabut dan kubuatkan yang baru. Yang satu ini ternyata bisa membuka SEMUA pintu, dan pemiliknya tukang kebun.', 'Bukan karena dia jahat. Tapi kalau kuncinya dicuri, malingnya ikut punya semua itu.'],
  },
  john3: {
    nama: 'Bahan Bakar GPU', dari: 'john', lv: 17, syarat: ['john2'], hadiah: { exp: 220, alk: 400, item: { 'Patch Kit': 2 } },
    ringkas: 'John penasaran dengan hashcat. Tambang Kristal Hash dan bersihkan Rootkit Shade yang mengganggu penambangnya.',
    tujuan: [{ t: 'kumpul', item: 'Kristal Hash', n: 5, txt: 'Kumpulkan Kristal Hash' }, { t: 'kalah', jenis: ['shade'], n: 6, txt: 'Kalahkan Rootkit Shade' }],
    mulai: ['Kamu sudah punya hashcat. Sepupu jauhku. Dia memakai GPU, jadi bisa menghitung miliaran hash cepat seperti MD5 tiap detik. Aku... masih pakai CPU.', 'Itu sebabnya MD5 dan SHA-1 tidak pantas lagi untuk menyimpan password. Terlalu cepat dihitung.', 'Tambang 5 Kristal Hash dan bersihkan 6 Shade di Hash Caverns. Aku mau mengukur kecepatannya. Untuk ilmu pengetahuan, bukan karena iri.'],
    jalan: '5 Kristal Hash dan 6 Shade di Hash Caverns. Beliung mempercepat menambang.',
    tamat: ['Hasilnya: untuk MD5, hashcat jauh meninggalkanku. Untuk bcrypt, dia pun ngos-ngosan.', 'Jadi bukan aku yang lambat. Algoritmanya yang bagus. Aku merasa jauh lebih baik.'],
  },
  sensei2: {
    nama: 'Tanda Kutip Terkutuk', dari: 'sensei', lv: 20, syarat: ['u1'], hadiah: { exp: 260, alk: 500, item: { 'exploit.py': 2 } },
    ringkas: 'Pelajari SQL injection dan cara menutupnya dengan prepared statement. Buka dua box database di SQL Swamp.',
    tujuan: [{ t: 'gembok', lock: ['db'], n: 2, txt: 'Buka gembok DATABASE dengan sqlmap' }],
    mulai: ["Sudah punya sqlmap? Dengar baik-baik. Program malas menempel input langsung ke query: SELECT * FROM warga WHERE nama = '...'", "Lalu datang orang mengetik ' OR '1'='1 di kolom nama. Tanda kutipnya menutup teks, sisanya dibaca sebagai PERINTAH, dan semua baris tabel keluar. Itulah SQL INJECTION.", 'Buka 2 box database di SQL Swamp dan lihat sendiri. Setelah itu kuberi tahu penawarnya.'],
    jalan: 'Dua gembok DATABASE di SQL Swamp. sqlmap akan mencari parameter yang bocor.',
    tamat: ['Penawarnya PREPARED STATEMENT: WHERE nama = ? Perintahnya dikirim dan dikunci lebih dulu, input menyusul sebagai data. Kutip sebanyak apa pun tetap cuma dianggap nama.', 'Tambahkan validasi input, dan beri akun database hak seperlunya. Jangan andalkan memfilter tanda kutip sendiri, selalu ada celah yang terlewat.'],
  },

  // ======== PAPAN BURUAN (berulang) ========
  // varian() dihitung saat misi diambil lalu disimpan: r = region buruan sesuai level, lv = level saat diambil
  h1: {
    nama: 'Buruan: Pembersihan', jenis: 'harian', dari: 'papan', lv: 5, ringkas: 'Kurangi jumlah malware di wilayah yang ditentukan. Jenis apa pun dihitung.',
    tujuan: v => [{ t: 'kalah', r: v.r, n: 10, txt: `Kalahkan malware di ${REGIONS[v.r].name}` }], porsi: .15,
  },
  h2: {
    nama: 'Buruan: Tukang Kunci', jenis: 'harian', dari: 'papan', lv: 5, ringkas: 'Warga kehilangan akses ke kotaknya sendiri. Buka Locked Box jenis apa pun.',
    tujuan: () => [{ t: 'gembok', n: 2, txt: 'Buka Locked Box' }], porsi: .12,
  },
  h3: {
    nama: 'Buruan: Donasi P3K', jenis: 'harian', dari: 'papan', lv: 5, ringkas: 'Klinik desa kekurangan perlengkapan. Serahkan sebagian persediaanmu.',
    tujuan: () => [{ t: 'serah', item: 'Patch Kit', n: 2, txt: 'Serahkan Patch Kit' }, { t: 'serah', item: 'ransum CPU', n: 1, txt: 'Serahkan ransum CPU' }], porsi: .12,
  },
  h4: {
    nama: 'Buruan: Kepala Mini Boss', jenis: 'harian', dari: 'papan', lv: 12, ringkas: 'Mini boss dungeon selalu kembali setelah 15 menit. Kalahkan salah satunya lagi.',
    tujuan: () => [{ t: 'boss', ulang: true, txt: 'Kalahkan mini boss mana pun' }], porsi: .2,
  },
};
EXT.emit('data misi'); // wilayah lain menambahkan misi dan NPC-nya di sini
Object.assign(MISI, KER_MISI); // Kerajaan Cipher (js/kerajaan.js)
for (const id in MISI) { const M = MISI[id]; M.jenis = M.jenis || 'samping'; M.lapor = M.lapor || M.dari; if (M.jenis === 'samping') M.syarat = ['u1', ...(M.syarat || [])]; else M.syarat = M.syarat || []; }
const MISI_UTAMA = Object.keys(MISI).filter(id => MISI[id].jenis === 'utama').sort((a, b) => MISI[a].lv - MISI[b].lv); // boss wilayah (w1-w6) terselip sesuai levelnya; urutan u1-u12 tetap
const MISI_JENIS = { utama: ['UTAMA', C.y], samping: ['SAMPINGAN', C.c], harian: ['PAPAN BURUAN', C.lg] };

// ---------------- STATE ----------------
// aktif[id] = { p: progres tiap tujuan, k: terminal yang sudah dipakai, v: varian buruan, r: sudah diberi tahu siap lapor }
// selesai[id] = waktu main saat selesai (-1 = dianggap selesai dari save lama). lacak: '' otomatis, '-' mati, atau id misi.
const misiKosong = () => ({ aktif: {}, selesai: {}, lacak: '' });
let MISI_S = misiKosong();
const misiVarian = () => ({ r: G.lv < 12 ? 1 : G.lv < 18 ? 2 : G.lv >= 30 && G.flags.gateOpen ? 4 : 3, lv: G.lv });
const misiV = id => (MISI_S.aktif[id] && MISI_S.aktif[id].v) || misiVarian();
const misiTujuan = id => typeof MISI[id].tujuan === 'function' ? MISI[id].tujuan(misiV(id)) : MISI[id].tujuan;
const misiMaks = o => o.n || 1;
const misiHadiah = id => { const M = MISI[id]; if (!M.porsi) return M.hadiah; const lv = misiV(id).lv; return { exp: Math.round(expNeed(lv) * M.porsi), alk: Math.round((30 + lv * 6) * M.porsi / .12 / 5) * 5 }; };
const misiUsai = id => MISI_S.selesai[id] != null && (MISI[id].jenis !== 'harian' || G.playT - MISI_S.selesai[id] < MISI_ULANG);
// alasan misi belum bisa diambil ('' = bisa)
function misiSyarat(id) {
  const M = MISI[id];
  if (MISI_S.aktif[id]) return 'Sedang berjalan';
  if (misiUsai(id)) return M.jenis === 'harian' ? `Muncul lagi ${mmss(MISI_ULANG - (G.playT - MISI_S.selesai[id]))}` : 'Sudah selesai';
  const s = M.syarat.find(k => MISI_S.selesai[k] == null); if (s) return `Selesaikan "${MISI[s].nama}"`;
  if (G.lv < M.lv) return `Butuh Lv ${M.lv}`;
  return M.bila && !M.bila() ? M.bilaTxt : '';
}
const misiBisa = id => !misiSyarat(id);

// ---------------- PROGRES ----------------
// tujuan berupa keadaan dibaca langsung dari state game, jadi yang sudah pernah tercapai tetap dihitung
const MISI_CEK = {
  region: o => W === OW && G.region === o.r ? 1 : 0,
  boss: o => !o.ulang && misiBosKalah(o.id) ? 1 : 0,
  dungeon: o => G.dun && G.dun.theme === o.tema ? 1 : 0,
  rumah: o => G.home.lv >= o.lv ? 1 : 0,
  level: () => G.lv,
  flag: o => G.flags[o.f] ? 1 : 0,
  trojan: o => OW.mons.some(m => m.disguised) ? 0 : o.n, // semua box palsu sudah terbongkar lebih dulu: jangan sampai buntu
};
const misiProg = (id, i, o) => Math.min(misiMaks(o), o.t === 'serah' ? G.inv[o.item] || 0 : MISI_S.aktif[id] ? MISI_S.aktif[id].p[i] || 0 : 0);
const misiSiap = id => !!MISI_S.aktif[id] && misiTujuan(id).every((o, i) => misiProg(id, i, o) >= misiMaks(o));
function misiHitung(t, cocok, k = 1) {
  for (const id in MISI_S.aktif) misiTujuan(id).forEach((o, i) => { if (o.t === t && cocok(o)) { const p = MISI_S.aktif[id].p; p[i] = Math.min(misiMaks(o), (p[i] || 0) + k); misiSegar.t = 0; } });
}
function misiPeriksa() {
  for (const id in MISI_S.aktif) misiTujuan(id).forEach((o, i) => { if (MISI_CEK[o.t]) { const p = MISI_S.aktif[id].p; p[i] = Math.max(p[i] || 0, Math.min(misiMaks(o), MISI_CEK[o.t](o))); } });
}
const misiRegion = m => W.arena ? -1 : G.dun ? W.theme.region : W.reg[idx(Math.floor(m.x / TS), Math.floor(m.y / TS))];
EXT.on('kill', m => { misiHitung('kalah', o => (!o.jenis || o.jenis.includes(m.type)) && (o.r == null || o.r === misiRegion(m))); });
EXT.on('box', b => { if (!b.tut) misiHitung('gembok', o => !o.lock || o.lock.includes(b.lock)); });
EXT.on('trojan', () => { misiHitung('trojan', () => true); });
EXT.on('item', (n, k) => { misiHitung('kumpul', o => o.item === n, k); });
EXT.on('boss', m => { misiHitung('boss', o => o.ulang && !MON[m.type].final); });
EXT.on('chest', () => { misiHitung('peti', () => true); });
EXT.on('panen', (n, k) => { misiHitung('panen', () => true, k); });
EXT.on('terminal', q => {
  for (const id in MISI_S.aktif) misiTujuan(id).forEach((o, i) => {
    const a = MISI_S.aktif[id]; if (o.t !== 'terminal' || a.k.includes(q.label)) return;
    a.k.push(q.label); a.p[i] = Math.min(misiMaks(o), a.k.length); misiSegar.t = 0;
  });
});

// ---------------- TERIMA & LAPOR ----------------
// John bisa ikut party dan hilang dari alun-alun: misinya lalu diambil dan dilaporkan lewat jurnal
const misiJauh = npc => npc === 'john' && !!G.flags.john;
function misiTerima(id) {
  if (!misiBisa(id)) return false;
  const v = MISI[id].jenis === 'harian' ? misiVarian() : undefined, L = MISI_S.lacak;
  MISI_S.aktif[id] = { p: [], k: [], v, r: false };
  // misi utama yang baru selalu dilacak; misi lain hanya kalau tidak ada yang sedang dilacak
  if (L !== '-') { if (MISI[id].jenis === 'utama') MISI_S.lacak = ''; else if (!MISI_S.aktif[L] && !MISI_UTAMA.some(u => MISI_S.aktif[u])) MISI_S.lacak = id; }
  misiPeriksa(); misiSegar();
  return true;
}
const misiIsi = h => [h.exp && `+${h.exp} EXP`, h.alk && `+${fmt(h.alk)} ALK`, h.btc && `+${h.btc} BTC`, ...Object.entries(h.item || {}).map(([n, k]) => k > 1 ? `${n} x${k}` : n)].filter(Boolean).join(' · ');
// satu-satunya tempat hadiah diberikan. Misi dihapus dari daftar aktif lebih dulu, jadi panggilan kedua tidak menghasilkan apa-apa.
function misiBeri(id) {
  if (!misiSiap(id)) return false;
  const M = MISI[id], h = misiHadiah(id), dapat = { ...h, item: {} };
  for (const o of misiTujuan(id)) if (o.t === 'serah') G.inv[o.item] -= o.n;
  delete MISI_S.aktif[id]; MISI_S.selesai[id] = G.playT; if (MISI_S.lacak === id) MISI_S.lacak = '';
  for (const n in h.item || {}) {
    if (buyOnce(n) && owned(n)) dapat.alk = (dapat.alk || 0) + 150; // alat yang sudah dimiliki diganti Alkoin
    else { addItem(n, h.item[n]); dapat.item[n] = h.item[n]; }
  }
  addCoin('alk', dapat.alk || 0); addCoin('btc', dapat.btc || 0);
  toast('Misi selesai: ' + M.nama, misiIsi(dapat), 4500); chime();
  gainExp(h.exp); misiSegar();
  return true;
}
const misiBaris = (M, npc, L) => L.map(t => Array.isArray(t) ? { who: t[0], text: t[1] } : { who: MISI_NPC[npc].nama, text: t });
const misiDaftar = id => misiTujuan(id).map((o, i) => `${misiProg(id, i, o) >= misiMaks(o) ? '✓' : '•'} ${o.txt}` + (misiMaks(o) > 1 ? ` ${misiProg(id, i, o)}/${misiMaks(o)}` : '')).join('\n');
function misiTawar(id, lain) { // lain = [label, fn] pilihan tambahan
  const M = MISI[id], L = misiBaris(M, M.dari, M.mulai || []);
  L.push({ who: `Misi · ${M.nama}`, text: `${M.jenis === 'harian' ? M.ringkas + '\n' : ''}${misiDaftar(id)}\nHadiah: ${misiIsi(misiHadiah(id))}`, choices: ['Terima', 'Nanti', ...(lain ? [lain[0]] : [])],
    choose: i => { if (i === 0) { if (misiTerima(id)) { toast('Misi diterima: ' + M.nama, 'Lihat tujuannya di jurnal [J].', 2600); chime(); } } else if (i === 2) lain[1](); } });
  dialog(L);
}
function misiLapor(id) {
  const M = MISI[id];
  dialog(M.tamat ? misiBaris(M, M.lapor, M.tamat) : [{ who: 'Papan Buruan', text: `${M.nama.replace('Buruan: ', '')}: selesai. Terima kasih atas bantuannya!\n> bounty.pay()... OK` }], () => {
    if (!misiBeri(id) || M.jenis === 'harian') return;
    const baru = misiBaru(M.lapor)[0]; if (baru) misiTawar(baru);
  });
}
const misiBaru = npc => Object.keys(MISI).filter(id => MISI[id].dari === npc && misiBisa(id));
const misiJalan = npc => Object.keys(MISI_S.aktif).filter(id => MISI[id].lapor === npc && !misiSiap(id));
const misiBicara = npc => { for (const id in MISI_S.aktif) { const i = misiTujuan(id).findIndex((o, i) => o.t === 'bicara' && o.npc === npc && misiProg(id, i, o) < 1); if (i >= 0) return [id, i]; } return null; };
function misiKuis(who, q, done) {
  dialog([{ who, text: q.tanya, choices: q.pilih, choose: i => i === q.benar ? say(who, q.tepat, done) : say(who, q.salah, () => misiKuis(who, q, done)) }]);
}
EXT.on('npc', (npc, n) => {
  const N = MISI_NPC[npc]; if (!N || (npc === 'sensei' && !G.flags.tutBox) || (npc === 'author' && !G.flags.authorTalked)) return false; // tutorial & epilog tetap memakai dialog aslinya
  misiPeriksa();
  const fungsi = () => npc === 'mandor' && TK ? workerTalk() : NPC_TALK[npc](), b = misiBicara(npc);
  if (npc === 'mandor' && TK) TK.face = G.p.x < TK.x ? -1 : 1;
  if (b) {
    const [id, i] = b, o = misiTujuan(id)[i], beres = () => { if (MISI_S.aktif[id]) MISI_S.aktif[id].p[i] = 1; misiSegar(); beep(990, .08); };
    dialog(misiBaris(MISI[id], npc, o.teks), () => o.kuis ? misiKuis(N.nama, o.kuis, beres) : beres());
    return true;
  }
  const siap = Object.keys(MISI_S.aktif).find(id => MISI[id].lapor === npc && misiSiap(id));
  if (siap) { misiLapor(siap); return true; }
  const baru = misiBaru(npc), jalan = misiJalan(npc);
  if (!baru.length && !jalan.length) return false;
  if (baru.length === 1 && !jalan.length) { misiTawar(baru[0], [N.fungsi, fungsi]); return true; }
  const pilih = [...baru.map(id => [`Misi: ${MISI[id].nama}`, () => misiTawar(id)]), [N.fungsi, fungsi], ...jalan.map(id => [`Tanya: ${MISI[id].nama}`, () => say(N.nama, `${MISI[id].jalan}\n${misiDaftar(id)}`)]), ['Tidak jadi', () => { }]];
  dialog([{ who: N.nama, text: N.sapa, choices: pilih.map(p => p[0]), choose: i => pilih[i][1]() }]);
  return true;
});
// semua papan petunjuk sekaligus menjadi Papan Buruan setelah pemain cukup kuat
const misiPapanBuka = () => MISI_S.selesai.u1 != null && G.lv >= 5;
EXT.on('papan', s => {
  if (!misiPapanBuka()) return false;
  misiPeriksa();
  const H = Object.keys(MISI).filter(id => MISI[id].jenis === 'harian'), siap = H.filter(misiSiap), baru = H.filter(misiBisa), jalan = H.filter(id => MISI_S.aktif[id] && !misiSiap(id));
  const tunggu = H.filter(id => !MISI_S.aktif[id] && misiUsai(id)).map(id => MISI_ULANG - (G.playT - MISI_S.selesai[id]));
  const pilih = [...siap.map(id => [`Lapor: ${MISI[id].nama.slice(8)}`, () => misiLapor(id)]), ...baru.map(id => [`Ambil: ${MISI[id].nama.slice(8)}`, () => misiTawar(id)]), ['Tutup', () => { }]];
  const info = [siap.length && `${siap.length} siap dilaporkan`, baru.length && `${baru.length} buruan baru`, jalan.length && `${jalan.length} sedang berjalan`, tunggu.length && `diisi lagi ${mmss(Math.min(...tunggu))}`].filter(Boolean).join(' · ');
  dialog([{ who: 'Papan Petunjuk', text: s.text }, { who: 'Papan Buruan', text: `Tertempel beberapa kertas buruan.\n${info || 'Kosong.'}`, choices: pilih.map(p => p[0]), choose: i => pilih[i][1]() }]);
  return true;
});

// ---------------- MISI YANG DILACAK & TUJUANNYA ----------------
function misiLacak() {
  const L = MISI_S.lacak; if (L === '-') return null;
  if (L && MISI[L] && (MISI_S.aktif[L] || misiBisa(L))) return L;
  const u = MISI_UTAMA.find(id => MISI_S.selesai[id] == null);
  if (u && (MISI_S.aktif[u] || misiBisa(u))) return u;
  return Object.keys(MISI_S.aktif)[0] || u || null;
}
const misiGerbang = () => [CIT.gx * TS + 8, CIT.y1 * TS + 14];
function misiPos(npc) { // posisi NPC di overworld (kaki), null kalau sedang tidak ada
  if (npc === 'papan') return misiDekat(OW.signs, s => [s.x * TS + 8, s.y * TS + 12]);
  if (npc === 'mandor' && TK) return [TK.x, TK.y];
  if (KER_DALAM.has(npc)) { // ada di Ruang Takhta: tunjuk orangnya kalau sudah di dalam, selain itu pintu istana terdekat
    const d = W.takhta && W.npcs.find(n => n.id === npc); return d ? Object.assign(misiPetak(d), { dalam: true }) : misiDekat([KER_SPOT.pintu, KER_SPOT.gapura], misiPetak);
  }
  const n = OW.npcs.find(n => n.id === npc && !n.gone); return n ? [n.x * TS + 8, n.y * TS + 12] : null;
}
function misiDekat(L, pos) { // terdekat dari pemain, dihitung dari posisi pemain di overworld
  const [px, py] = W === OW ? [G.p.x, G.p.y] : [G.dun.x * TS, G.dun.y * TS]; let best = null, bd = 1e12;
  for (const e of L) { const q = pos(e), d = (q[0] - px) ** 2 + (q[1] - py) ** 2; if (d < bd) { bd = d; best = q; } }
  return best;
}
const MISI_ASAL = { slime: 1, worm: 1, trojan: 1, shade: 2, bug: 2, frog: 3, golem: 4 }; // region tempat malware biasa ditemukan
const misiPusat = r => G.region === r && W === OW ? null : OW.centers[r].map(v => v * TS + 8); // sudah di regionnya: tidak perlu ditunjuk
const misiPetak = b => [b.x * TS + 8, b.y * TS + 12];
const misiMasuk = f => misiDekat(OW.dungeons.filter(f), misiPetak);
const MISI_CARI = { // lokasi tujuan di overworld (pixel), null = tidak ditunjukkan
  kalah(o) {
    const ada = OW.mons.filter(m => !m.dead && !m.disguised && m.type !== 'shade' && m.type !== 'warden' && (!o.jenis || o.jenis.includes(m.type)) && (o.r == null || OW.reg[Math.floor(m.y / TS) * OW.w + Math.floor(m.x / TS)] === o.r));
    return ada.length ? misiDekat(ada, m => [m.x, m.y]) : misiPusat(o.r != null ? o.r : MISI_ASAL[o.jenis[0]]); // Shade tidak ditunjukkan, sama seperti di minimap
  },
  gembok: o => misiDekat(OW.boxes.filter(b => !b.opened && !b.tut && (!o.lock || o.lock.includes(b.lock))), misiPetak) || misiPusat({ port: 1, password: 1, hash: 2, db: 3 }[(o.lock || ['password'])[0]]),
  trojan: () => misiPusat(1), // posisi box palsu sengaja tidak dibocorkan
  region: o => misiPusat(o.r),
  bicara: o => misiPos(o.npc),
  terminal: (o, a) => misiDekat(OW.kiosks.filter(q => !a.k.includes(q.label)), misiPetak),
  dungeon: o => misiMasuk(D => D.theme === o.tema),
  peti: () => misiMasuk(() => true),
  boss: o => misiMasuk(D => o.ulang ? !bossDown(D.id) && (D.theme < 3 || G.flags.gateOpen) && D.lv[0] <= G.lv + 2 : DTHEME[D.theme].boss === o.id),
};
function misiArah() {
  const id = misiLacak(); if (!id) return null;
  const a = MISI_S.aktif[id]; let q = null;
  if (!a) { if (!misiBisa(id)) return null; q = misiPos(MISI[id].dari); }
  else if (misiSiap(id)) q = misiPos(MISI[id].lapor);
  else {
    const T0 = misiTujuan(id);
    for (let i = 0; i < T0.length && !q; i++) { // tujuan pertama yang belum selesai dan punya lokasi
      const o = T0[i]; if (misiProg(id, i, o) >= misiMaks(o)) continue;
      if (W !== OW && !W.home) { const d = misiDalam(o); if (d) return d; }
      q = o.di ? o.di() : o.npc ? misiPos(o.npc) : MISI_CARI[o.t] ? MISI_CARI[o.t](o, a) : null;
    }
  }
  if (!q) return null;
  if (W.arena) return null;
  if (q.dalam) return q;
  if (W !== OW) return W.home ? [W.door[0] * TS + 8, W.door[1] * TS + 14] : [W.stair[0] * TS + 8, W.stair[1] * TS + 12]; // tujuannya di luar: tunjukkan jalan keluar
  if (!G.flags.gateOpen && OW.reg[Math.floor(q[1] / TS) * OW.w + Math.floor(q[0] / TS)] === 4) return misiGerbang();
  return q;
}
function misiDalam(o) { // tujuan yang ada di dungeon ini
  if (W.arena) return null;
  const px = G.p.x, py = G.p.y, dekat = (L, pos) => L.map(pos).sort((a, b) => Math.hypot(a[0] - px, a[1] - py) - Math.hypot(b[0] - px, b[1] - py))[0] || null;
  if (o.t === 'boss' && !W.boss.dead && (o.ulang || W.boss.type === o.id)) return [W.boss.x, W.boss.y];
  if (o.t === 'peti') return dekat(W.chests.filter(c => !c.opened && !c.locked), misiPetak);
  if (o.t === 'gembok') return dekat(W.boxes.filter(b => !b.opened && (!o.lock || o.lock.includes(b.lock))), misiPetak);
  if (o.t === 'kalah' && (o.r == null || o.r === W.theme.region)) return dekat(W.mons.filter(m => !m.dead && m.type !== 'shade' && (!o.jenis || o.jenis.includes(m.type))), m => [m.x, m.y]);
  return null;
}

// ---------------- GAMBAR: TANDA NPC, PETA, PANAH ----------------
const MISI_GBR = (() => {
  const mk = (rows, col, hi) => { const c = mkCanvas(rows[0].length, rows.length); pxMap(c.getContext('2d'), 0, 0, rows, { k: C.k, y: col, w: hi }); return c; };
  const seru = ['.kkkk.', 'kwyyyk', 'kwyyyk', 'kwyyyk', 'kyyyyk', '.kyyk.', '.kyyk.', '.kkkk.', '.kwyk.', '.kyyk.', '..kk..'];
  const tanya = ['..kkkk..', '.kwyyyk.', 'kwyyyyyk', 'kyykkyyk', '.kk.kyyk', '..kyyyk.', '..kyyk..', '..kkkk..', '..kwyk..', '..kyyk..', '...kk...'];
  const titik = ['.kkkkkkkkk.', 'kwwwwwwwwwk', 'kwkwwkwwkwk', 'kwkwwkwwkwk', 'kwwwwwwwwwk', '.kkkwwkkkk.', '...kwk.....', '...kk......'];
  return {
    baru: mk(seru, C.y, C.w), siap: mk(tanya, C.lg, C.w), buruan: mk(seru, C.c, C.w), bicara: mk(titik, C.c, C.w),
    kunci: mk(seru, C.gr, C.lgr), usai: mk(['......kk', '.....kyk', 'kk..kyyk', 'kyk.kyk.', 'kyykyyk.', '.kyyyk..', '..kyk...', '...k....'], C.g, C.w),
    tuju: mk(['...k...', '..kyk..', '.kywyk.', 'kywwwyk', '.kywyk.', '..kyk..', '...k...'], C.y, C.w),
    panah: mk(['kk......', 'kykk....', 'kyyykk..', 'kywyyykk', 'kywyyykk', 'kyyykk..', 'kykk....', 'kk......'], C.y, C.w),
  };
})();
const MISI_VW = { tanda: {}, arah: null, dunia: null }; // hasil hitungan terakhir, diperbarui misiSegar()
function misiTanda(npc) {
  if (npc === 'sensei' && !G.flags.tutBox) return G.flags.metSensei ? null : 'bicara'; // tutorial dulu
  if (npc === 'papan') return !misiPapanBuka() ? null : Object.keys(MISI).some(id => MISI[id].jenis === 'harian' && misiSiap(id)) ? 'siap' : misiBaru(npc).length ? 'buruan' : null;
  if (Object.keys(MISI_S.aktif).some(id => MISI[id].lapor === npc && misiSiap(id))) return 'siap';
  return misiBicara(npc) ? 'bicara' : misiBaru(npc).length ? 'baru' : null;
}
EXT.on('render', (b, cx, cy) => {
  if ((W !== OW && !W.takhta) || G.cine || G.mode === 'title') return;
  const gb = (t, x, y) => { // (x, y) = titik kaki; naik kalau tombol [E] sedang tampil di bawahnya
    if (!t || x < cx - 20 || x > cx + VW + 20 || y < cy - 20 || y > cy + VH + 70) return;
    const c = MISI_GBR[t], dekat = G.mode === 'play' && Math.hypot(x - G.p.x, y - G.p.y) < 30;
    b.drawImage(c, Math.round(x - c.width / 2 - cx), Math.round(y - (dekat ? 48 : 31) - c.height + Math.round(Math.sin(G.t * 4)) - cy));
  };
  for (const n of W.npcs) if (!n.gone) gb(MISI_VW.tanda[n.id], n.x * TS + 8, n.y * TS + 12);
  if (W !== OW) return;
  if (TK) gb(MISI_VW.tanda.mandor, TK.x, TK.y);
  for (const s of OW.signs) gb(MISI_VW.tanda.papan, s.x * TS + 8, s.y * TS + 24);
});
// panah halus di tepi layar kalau tujuan berada di luar layar. Lintasannya elips, jadi tidak pernah masuk ke bawah panel HUD.
EXT.on('labels', (cx, cy) => {
  const q = MISI_VW.arah;
  if (!q || MISI_VW.dunia !== W || G.mode !== 'play' || G.place || G.cine || G.bars > 0) return;
  const x = (q[0] - cx) * S, y = (q[1] - 8 - cy) * S; if (x > 40 && x < innerWidth - 40 && y > 70 && y < innerHeight - 90) return;
  const mx = innerWidth / 2, my = innerHeight / 2, a = Math.atan2((q[1] - G.p.y), (q[0] - G.p.x)), X = mx + Math.cos(a) * innerWidth * .33, Y = my + Math.sin(a) * innerHeight * .31;
  const k = innerHeight > 800 ? 4 : 3, c = MISI_GBR.panah, g = Math.sin(G.t * 3) * 3;
  sctx.save(); sctx.globalAlpha = .75 + Math.sin(G.t * 3) * .15; sctx.translate(Math.round(X + Math.cos(a) * g), Math.round(Y + Math.sin(a) * g)); sctx.rotate(a);
  sctx.drawImage(c, -c.width * k / 2, -c.height * k / 2, c.width * k, c.height * k); sctx.restore();
  sctx.globalAlpha = .85; txt(`${Math.round(Math.hypot(q[0] - G.p.x, q[1] - G.p.y) / TS)} petak`, Math.round(X), Math.round(Y) + 24, C.y, 7); sctx.globalAlpha = 1;
});
EXT.on('mini', (g, ox, oy, cw, ch) => {
  const q = MISI_VW.arah; if (!q || MISI_VW.dunia !== W || (G.t * 2.5 | 0) % 4 === 3) return;
  const c = MISI_GBR.tuju, x = Math.max(5, Math.min(cw - 5, q[0] / TS * MK - ox)), y = Math.max(5, Math.min(ch - 5, q[1] / TS * MK - oy)); // di luar minimap: menempel di tepinya
  g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
});
EXT.on('map', (g, k) => {
  const q = misiArah(), id = misiLacak(); if (!q) return;
  const c = MISI_GBR.tuju, x = Math.round(q[0] / TS * k), y = Math.round(q[1] / TS * k), s = 3;
  g.strokeStyle = C.k; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 17, 0, 7); g.stroke(); g.strokeStyle = C.y; g.lineWidth = 2; g.stroke();
  g.drawImage(c, x - (c.width * s >> 1), y - (c.height * s >> 1), c.width * s, c.height * s);
  g.font = '7px "Press Start 2P", monospace'; const w = g.measureText(MISI[id].nama).width + 8, lx = Math.max(2, Math.min(MW * k - w - 2, x - w / 2)), ly = y > 60 ? y - 34 : y + 22;
  g.fillStyle = '#1a1c2ce8'; g.fillRect(lx, ly, w, 13); g.textAlign = 'left'; g.fillStyle = C.y; g.fillText(MISI[id].nama, lx + 4, ly + 10); g.textAlign = 'center';
  if (!PETA.ulang) queueMicrotask(() => $('legend').insertAdjacentHTML('beforeend', `<span><img src="${c.toDataURL()}" width="14" height="14" alt="">Tujuan misi</span>`)); // legenda ditulis openMap() setelah event ini
});

// ---------------- PELACAK DI HUD ----------------
const misiEl = (cls, t, col) => { const d = document.createElement('div'); d.className = cls; d.textContent = t; if (col) d.style.color = col; return d; };
function misiHud() {
  const el = $('misiHud'), id = misiLacak(); let sig = '', L = [];
  if (id) {
    const M = MISI[id], a = MISI_S.aktif[id], why = misiSyarat(id);
    if (!a) L = [[why ? 'mk' : 'ms', why || `Temui ${MISI_NPC[M.dari].nama}`]];
    else if (misiSiap(id)) L = [['ms', misiJauh(M.lapor) ? 'Lapor ke John lewat jurnal [J]' : M.lapor === 'papan' ? 'Lapor ke papan petunjuk mana pun' : `Lapor ke ${MISI_NPC[M.lapor].nama}`]];
    else L = misiTujuan(id).map((o, i) => { const p = misiProg(id, i, o), n = misiMaks(o); return [p >= n ? 'mt ok' : 'mt', o.txt + (n > 1 ? `  ${p}/${n}` : '')]; });
    sig = id + JSON.stringify(L);
  }
  const jn = G.flags.john && ['siap', 'baru'].includes(misiTanda('john')); $('party').classList.toggle('misi', !!jn);
  // di bawah minimap (dengan ruang untuk jam). Turun kalau pop-up ITEM BARU sedang tampil; memudar kalau tidak muat atau sedang ada dialog
  const ni = $('newItem'), top = ni.classList.contains('show') ? ni.offsetTop + ni.offsetHeight + 10 : 0, muat = !top || top + el.offsetHeight < innerHeight - 155, st = top > 236 && muat ? top + 'px' : '';
  if (el.style.top !== st) el.style.top = st;
  el.classList.toggle('sembunyi', !muat || G.mode === 'dialog' || G.mode === 'clue');
  if (sig === misiHud.sig) return; misiHud.sig = sig;
  el.hidden = !id; el.innerHTML = ''; if (!id) return;
  const [jenis, col] = MISI_JENIS[MISI[id].jenis];
  el.append(misiEl('mj', jenis, col), misiEl('mn', MISI[id].nama), ...L.map(([c, t]) => misiEl(c, t)));
}
function misiSegar() { // hitung ulang semua yang tampil; dipanggil berkala dan setiap ada perubahan
  misiSegar.t = .3; misiPeriksa();
  for (const n of [...OW.npcs.map(n => n.id), ...KER_DALAM, 'papan']) MISI_VW.tanda[n] = misiTanda(n);
  MISI_VW.arah = misiArah(); MISI_VW.dunia = W;
  misiHud();
  // pemberitahuan siap lapor, menunggu toast lain selesai supaya tidak menimpanya
  if (G.mode !== 'play' || $('toast').classList.contains('show')) return;
  for (const id in MISI_S.aktif) if (!MISI_S.aktif[id].r && misiSiap(id)) {
    MISI_S.aktif[id].r = true; const L = MISI[id].lapor;
    toast('Tujuan misi tercapai!', `${MISI[id].nama}: ${misiJauh(L) ? 'lapor ke John lewat jurnal [J]' : 'lapor ke ' + (L === 'papan' ? 'papan petunjuk' : MISI_NPC[L].nama)}.`, 3200); chime(); break;
  }
}
EXT.on('update', dt => { if (G.mode !== 'title' && (misiSegar.t = (misiSegar.t || 0) - dt) <= 0) misiSegar(); });

// ---------------- JURNAL [J] ----------------
const MISI_TAB = [['aktif', 'AKTIF'], ['ada', 'TERSEDIA'], ['usai', 'SELESAI']];
const MISI_J = { tab: 'aktif', sel: 0 };
function misiIsiTab(tab) {
  const semua = Object.keys(MISI);
  if (tab === 'aktif') return semua.filter(id => MISI_S.aktif[id]);
  if (tab === 'usai') return semua.filter(id => MISI[id].jenis !== 'harian' && MISI_S.selesai[id] != null);
  // tersedia: yang bisa diambil, lalu yang tinggal menunggu level / keadaan (tidak membocorkan misi yang masih jauh)
  const L = semua.filter(id => !MISI_S.aktif[id] && (MISI[id].jenis === 'harian' || MISI_S.selesai[id] == null) && MISI[id].syarat.every(k => MISI_S.selesai[k] != null) && (MISI[id].jenis !== 'harian' || misiPapanBuka()) && (MISI[id].jenis === 'utama' || MISI[id].lv <= G.lv + 5));
  return [...L.filter(misiBisa), ...L.filter(id => !misiBisa(id))];
}
function openJurnal() {
  misiSegar();
  if (!misiIsiTab(MISI_J.tab).length) MISI_J.tab = misiIsiTab('aktif').length ? 'aktif' : 'ada';
  const i = misiIsiTab(MISI_J.tab).indexOf(misiLacak()); MISI_J.sel = Math.max(0, i);
  G.mode = 'jurnal'; $('jurnal').hidden = false; renderJurnal(); beep(600, .04);
}
function closeJurnal() { $('jurnal').hidden = true; G.mode = 'play'; }
// aksi utama [E] untuk misi terpilih: [label, fn] atau [keterangan, null]
function misiAksi(id) {
  const M = MISI[id], a = MISI_S.aktif[id], di = M.dari === 'papan' ? 'papan petunjuk mana pun' : MISI_NPC[M.dari].nama;
  if (a && misiSiap(id)) return misiJauh(M.lapor) ? ['Lapor ke John', () => { closeJurnal(); misiLapor(id); }] : [`Siap dilaporkan ke ${M.lapor === 'papan' ? di : MISI_NPC[M.lapor].nama}`, null];
  if (a) return [misiJauh(M.lapor) ? 'Lapor ke John lewat jurnal ini setelah semua tujuan tercapai' : '', null];
  if (MISI_J.tab === 'usai') return ['', null];
  const why = misiSyarat(id); if (why) return ['✕ ' + why, null];
  return misiJauh(M.dari) ? ['Terima dari John', () => { closeJurnal(); misiTawar(id); }] : [`Ambil dari ${di}`, null];
}
const misiBisaLacak = id => !!MISI_S.aktif[id] || (MISI_J.tab === 'ada' && misiBisa(id));
function misiLacakUbah(id) {
  if (!id || !misiBisaLacak(id)) return beep(140, .08);
  MISI_S.lacak = misiLacak() === id ? '-' : id; misiSegar(); beep(880, .04); renderJurnal();
}
function renderJurnal() {
  const list = misiIsiTab(MISI_J.tab); MISI_J.sel = Math.max(0, Math.min(list.length - 1, MISI_J.sel));
  const tb = $('jurTabs'); tb.innerHTML = '';
  for (const [k, l] of MISI_TAB) {
    const b = document.createElement('button'); b.textContent = `${l} (${misiIsiTab(k).filter(id => k !== 'ada' || misiBisa(id)).length})`; if (k === MISI_J.tab) b.className = 'on';
    b.onclick = () => { MISI_J.tab = k; MISI_J.sel = 0; renderJurnal(); beep(700, .02); }; tb.appendChild(b);
  }
  const ul = $('jurList'), lacak = misiLacak(); ul.innerHTML = '';
  if (!list.length) ul.appendChild(misiEl('jkosong', { aktif: 'Belum ada misi yang berjalan. Cari NPC dengan tanda ! di atas kepalanya.', ada: 'Tidak ada misi baru. Naikkan level atau cek papan petunjuk.', usai: 'Belum ada misi yang selesai.' }[MISI_J.tab]));
  list.forEach((id, i) => {
    const M = MISI[id], row = document.createElement('div'), siap = misiSiap(id), why = MISI_J.tab === 'ada' ? misiSyarat(id) : '';
    row.className = 'srow' + (i === MISI_J.sel ? ' sel' : '') + (why ? ' no' : '');
    const s = MISI_GBR[MISI_J.tab === 'usai' ? 'usai' : siap ? 'siap' : MISI_J.tab === 'aktif' ? 'tuju' : why ? 'kunci' : M.jenis === 'harian' ? 'buruan' : 'baru'], c = mkCanvas(12, 12); c.getContext('2d').drawImage(s, 12 - s.width >> 1, 12 - s.height >> 1); row.appendChild(c);
    const nm = misiEl('snm', M.nama), T0 = misiTujuan(id), ket = MISI_J.tab === 'usai' ? '' : siap ? 'SIAP' : why || (MISI_J.tab === 'aktif' ? `${T0.filter((o, k) => misiProg(id, k, o) >= misiMaks(o)).length}/${T0.length}` : `Lv ${M.lv}`);
    nm.appendChild(misiEl('jj', MISI_JENIS[M.jenis][0] + (id === lacak && MISI_J.tab !== 'usai' ? ' · dilacak' : ''), MISI_JENIS[M.jenis][1])); row.append(nm, misiEl('jket', ket));
    row.onclick = () => { MISI_J.sel = i; renderJurnal(); beep(700, .02); };
    ul.appendChild(row); if (i === MISI_J.sel) row.scrollIntoView({ block: 'nearest' });
  });
  const d = $('jurDetail'), id = list[MISI_J.sel]; d.innerHTML = ''; if (!id) return;
  const M = MISI[id], usai = MISI_J.tab === 'usai', [ak, fn] = misiAksi(id);
  d.append(misiEl('dn', M.nama), misiEl('dt', `${MISI_JENIS[M.jenis][0]} · dari ${MISI_NPC[M.dari].nama} · Lv ${M.lv}`), misiEl('dd', M.ringkas), misiEl('jsub', 'TUJUAN'));
  misiTujuan(id).forEach((o, i) => { const n = misiMaks(o), p = usai ? n : misiProg(id, i, o), ok = usai || (MISI_S.aktif[id] && p >= n), r = misiEl('jt' + (ok ? ' ok' : ''), `${ok ? '✓' : '•'} ${o.txt}`); if (n > 1) r.appendChild(misiEl('jn', MISI_S.aktif[id] || usai ? `${p}/${n}` : `x${n}`)); d.appendChild(r); });
  d.append(misiEl('jsub', 'HADIAH'), misiEl('dstat', misiIsi(misiHadiah(id)) + (usai ? MISI_S.selesai[id] < 0 ? '\nTerlewati sebelum jurnal ada, tanpa hadiah' : '\nSudah diterima' : '')));
  if (ak) { const x = misiEl(fn ? 'da' : 'da ' + (ak[0] === '✕' ? 'no' : 'info'), (fn ? '[E] ' : '') + ak); if (fn) x.onclick = fn; d.appendChild(x); }
  if (!usai && misiBisaLacak(id)) { const x = misiEl('da', id === lacak ? '[L] berhenti melacak' : '[L] lacak misi ini'); x.onclick = () => misiLacakUbah(id); d.appendChild(x); }
}
function jurnalKey(code) {
  const list = misiIsiTab(MISI_J.tab), id = list[MISI_J.sel];
  if (code === 'KeyJ' || code === 'Escape') return closeJurnal();
  if (code === 'KeyE' || code === 'Enter' || code === 'Space') { const fn = id && misiAksi(id)[1]; return fn ? fn() : misiLacakUbah(id); }
  if (code === 'KeyL') return misiLacakUbah(id);
  if (['Tab', 'KeyQ', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code)) {
    const i = MISI_TAB.findIndex(t => t[0] === MISI_J.tab), d = code === 'ArrowLeft' || code === 'KeyA' ? 2 : 1;
    MISI_J.tab = MISI_TAB[(i + d) % 3][0]; MISI_J.sel = 0; renderJurnal(); beep(700, .02); return;
  }
  const mv = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[code];
  if (mv && list.length) { MISI_J.sel = (MISI_J.sel + mv + list.length) % list.length; renderJurnal(); beep(700, .02); }
}
EXT.on('key', code => {
  if (G.mode === 'jurnal') { jurnalKey(code); return true; }
  if (G.mode === 'play' && code === 'KeyJ' && !G.place) { openJurnal(); return true; }
});

// ---------------- SAVE & MULAI ----------------
EXT.store('misi', () => MISI_S, d => {
  MISI_S = misiKosong();
  if (d && d.aktif) {
    for (const id in d.aktif) if (MISI[id]) { const a = d.aktif[id]; MISI_S.aktif[id] = { p: a.p || [], k: a.k || [], v: a.v, r: !!a.r }; }
    for (const id in d.selesai) if (MISI[id]) MISI_S.selesai[id] = d.selesai[id];
    MISI_S.lacak = d.lacak || ''; return;
  }
  // save dari sebelum ada jurnal: jalur utama lanjut dari titik terjauh yang jelas sudah terlewati, tanpa hadiah
  const lama = MISI_UTAMA.filter(id => MISI[id].lewat), jauh = lama.reduce((m, id, i) => MISI[id].lewat() ? i : m, -1); // boss wilayah tidak pernah dianggap terlewati
  lama.forEach((id, i) => { if (i <= jauh) MISI_S.selesai[id] = -1; });
  for (const id in MISI) if (MISI[id].jenis === 'samping' && MISI[id].lewat && MISI[id].lewat()) MISI_S.selesai[id] = -1;
});
EXT.on('start', cont => {
  if (!cont) MISI_S = misiKosong();
  if (misiBisa('u1')) misiTerima('u1'); // misi pertama berjalan sendiri, tutorialnya memakai dialog Sudo Sensei yang asli
  misiHud.sig = null; misiSegar();
});
