# CYBERWORLD

Game **pixel RPG 2D open world** (top-down) bertema cybersecurity. Kamu memulai sebagai *Script Kiddie* dan naik level sampai menjadi *ROOT*. Senjatamu adalah item serang dan bertahan, sedangkan tools hacking (ping, nmap, hydra, john, dan lainnya) menjadi skill yang membuka Locked Box dan memberi serangan khusus.

Dibuat dengan **HTML5 Canvas + JavaScript murni**, tanpa library dan tanpa file gambar. Semua pixel art digambar lewat kode. Raja "Author?" dan naga Kali digambar sebagai pixel art bergaya stiker: outline hitam di tiap bagian dan shading bertingkat dari palet (`pxSpr` di `sprites.js`), supaya lebih terasa fantasi. Karakter (24×30), monster (24×24 sampai 48×48), dan efek pertarungan memakai kanvas pixel ber-shading (`art` di `sprites.js`) dan mesin efek di `fx.js`.

## Fitur
- **Dunia terbuka 180×220 tile** dengan 7 region: Localhost Village, Packet Plains, Hash Caverns, SQL Swamp, Kernel Citadel, serta Wilayah Selatan yang berisi Kampung Open Source dan Kerajaan Cipher (menyambung langsung di selatan desa, tanpa tembok pembatas).
- **Kampung Open Source:** pemukiman tepi danau dengan 14 bangunan, Pohon Fork yang bercabang seperti git graph, papan kanban, kincir angin, ladang, dan dermaga. Warganya menjelaskan lisensi, fork dan pull request, laporan bug, dokumentasi, supply chain, dan versi semantik. **Bengkel Bersama** menukar material atau hasil kebun jadi barang, **Warung Cache** memulihkan Integrity dan CPU. 4 misi sampingan (Lv 6–17).
- **Kerajaan Cipher:** kota bertembok dan berparit seluas 89×56 petak dengan 39 bangunan: istana, pasar, barak, katedral, akademi, taman labirin, dan permukiman. **Ruang Takhta** Ratu Asimetri bisa dimasuki. Penghuninya menjelaskan enkripsi simetris dan asimetris, tanda tangan digital, sertifikat, hash dan salt, 2FA, zero trust, sampai kriptografi pasca-kuantum. **Kantor Sandi** berisi puzzle acak 3 tingkat dengan hadiah ALK tiap 10 menit waktu main. 6 misi sampingan mulai Lv 10, dua di antaranya terbuka setelah cerita utama tamat.
- **Combat real-time** dengan auto-lock ke malware terdekat. Ada 10 jenis monster (Spam Slime, Worm, Trojan Horse, Rootkit Shade, Botnet Bug, Phish Frog, Ransomware Golem, Packet Sniper, Cipher Witch, Firewall Warden), masing-masing punya kelemahan.
- **Malware jarak jauh:** Packet Sniper membidik dengan garis merah lalu memanah (di Hard dua panah), Cipher Witch menembakkan tiga bola sihir atau meledakkan lingkaran di kakimu, dan berpindah tempat kalau didekati. Keduanya menjaga jarak dan membalas kalau ditembak dari jauh.
- **Kursor:** warna dan ukuran crosshair bisa dipilih di Esc > Pengaturan. Dialog dan clue juga bisa dilanjutkan dengan klik kiri.
- **Gaya serang malware:** Spam Slime meludahkan peluru, Worm bisa membelah diri saat mati, Trojan Horse menerjang, Rootkit Shade muncul di belakangmu, Botnet Bug memanggil bug lain, Phish Frog melempar item palsu beracun, dan pukulan Ransomware Golem mengunci satu item hotbar selama 5 detik.
- **Boss Firewall Warden:** lawan opsional di balik gerbang Kernel Citadel (E → Tantang). Dia hanya menerima satu jenis senjata sesuai aturan firewall yang berganti-ganti (pedang, panah, atau bom), menyapu arena dengan tembok api, dan kembali 15 menit setelah dikalahkan. Skill metasploit selalu tembus. Hadiahnya 3 BTC.
- **Tingkat kesulitan:** Easy, Medium, atau Hard, dipilih saat MULAI BARU dan bisa diganti di menu pause (kecuali saat melawan boss). Easy memakai angka asli. Di Medium HP boss lebih tebal dan bonus kelemahan boss turun dari 2x jadi 1,5x. Di Hard semua malware lebih tebal, damage yang masuk +25%, dan boss lebih sering menyerang. Save lama otomatis memakai Easy.
- **Hotbar ala Minecraft:** 10 slot item (ping, Pedang Byte, Panah Paket, Bom Logika, Perisai Firewall, Patch Kit). Ganti item dengan scroll atau angka, dan atur isinya dari inventory. Inventory punya grid 8 kolom yang bisa di-scroll dan baris hotbar di bawahnya: **seret item ke slot** untuk memasang, seret antarslot untuk menukar, dan seret keluar untuk melepas. Karakter memegang dan memakai itemnya, lengkap dengan animasi.
- **Slot skill:** pasang satu tool dari Profile untuk serangan unik, misalnya naga 7 kepala (hydra), radar (nmap), kucing GPU berantai (hashcat), DROP TABLE (sqlmap), dan sinar exploit (metasploit). Cooldown tiap skill sesuai bobotnya.
- **Locked Box:** pilih sendiri tool yang cocok dengan gemboknya (PASSWORD, HASH, PORT, DATABASE). Tool yang salah gagal dan ada penjelasan kenapa, supaya pemain belajar.
- **Keuangan:** dua mata uang dengan kurs tetap, **Alkoin (ALK)** untuk belanja harian dan **Botcoin (BTC)** yang langka (1 BTC = 1000 ALK). Didapat dari malware dan Locked Box, tampil di HUD, Inventory, dan Profile. Disiapkan untuk shop.
- **Tier item:** Common, Rare, Epic, dan Mythic, dengan warna masing-masing di inventory dan hotbar. **Pedang ada 17, disusun seperti piramida: 6 Common, 5 Rare, 4 Epic, 2 Mythic.** Tiap pedang punya ikon dan stat sendiri. Ada 4 pedang Epic, satu per region tempur, dan Epic ke atas punya **pasif**: Gigabyte (Packet Plains, setrum berantai), Kristal Hash (Hash Caverns, beku/lambat), Rawa Injeksi (SQL Swamp, racun bertumpuk), Kernel Panic (Kernel Citadel, api yang menyambar), Zettabyte (Mythic, overflow: malware tumbang meledak), dan /dev/null (Mythic, malware biasa di bawah 15% HP langsung dihapus). Pedang Epic didapat dari Kotak Epic di dungeon regionnya, atau sangat jarang dari malware region itu. Busur punya 4 tier: Panah Paket (Common), Busur Megabit (Rare, shop), Busur Gigabit (Epic, shop, panah tembus), dan Busur Terabit (Mythic, langka di Locked Box Lv 25+, 3 panah menyebar).
- **Shop Proxy si Pedagang:** tab BELI (consumable, senjata, pedang & busur Rare dan Epic dengan syarat level), JUAL (wordlist, SSH key, fragmen 0-day), dan TUKAR KOIN (1.000 ALK ⇄ 1 BTC).
- **Material & rumah:** tebang pohon dan tambang batu atau kristal untuk mendapat Kayu, Batu, Serat, Bijih Besi, dan Kristal Hash. Pedang bisa dipakai, tapi Kapak dan Beliung jauh lebih cepat. Mandor Make tinggal di barat daya desa, di samping rumahnya. Dia menjual alat, membeli material, dan membangun rumahmu dalam 3 tahap: Gubuk, Rumah Batu, dan Rumah Root. Lokasinya kamu pilih sendiri di Localhost Village atau Packet Plains: tukangnya datang ke sana, membersihkan pohon dan batu, lalu mondar-mandir membawa bahan dan memalu sampai rumahnya jadi. Rumah bisa dimasuki, dan kasurnya memulihkan serta menyimpan progres.
- **Kebun:** setelah punya rumah, tanah sampai 6 petak di sekelilingnya bisa dicangkul dan ditanami Kentang Chip, Tomat Token, Cabai Overclock, atau Jagung Kernel. Tanaman hanya tumbuh selama tanahnya basah: siram dengan Gembor (isi ulang di sumur rumah, kolam, air mancur, atau sungai), pasang Sprinkler, atau gali kolam kecil dengan Sekop (5 Batu per petak, maksimal 12). Petak dalam jarak 2 blok dari kolam atau sungai selalu basah. Kompos mempercepat tumbuh 1,5x, Pupuk NPK menggandakan panen. Hasilnya bisa dimakan atau dijual. Alat dan biji ada di tab TANI toko Mandor Make.
- **Memancing:** Mang Pull menghidupkan lagi Sistem Memancing dari Makam Fitur lewat 2 misi (mulai Lv 6). Pegang Joran di tepi air, lempar, klik saat pelampung tenggelam, lalu tahan dan lepas untuk menjaga tegangan tali. Ada 12 ikan di 4 perairan (sebagian hanya muncul malam atau saat hujan), buku koleksi dengan rekor ukuran dan hadiah, 3 resep ikan, dan surat phishing di mulut ikan yang harus dikenali cirinya.
- **Peta detail:** minimap dan peta besar [M] digambar 4×4 pixel per petak, lengkap dengan pohon, rumah, riak air, dan dinding. Dungeon, checkpoint, peti, dan NPC punya ikon, dan panah pemain mengikuti arah hadap.
- **Zoom peta:** peta besar dan peta dungeon bisa di-zoom 1x sampai 6x ke arah kursor, lalu digeser.
- **Patung Migrasi:** 7 patung teleport, satu per region. Aktifkan sekali dengan E, lalu klik patungnya di peta [M] dari mana saja. Syaratnya **Relik Migrasi**, item permanen dari Sudo Sensei setelah box latihan pertama. Migrasi ditolak saat ada malware di dekatmu, saat melawan boss, dan di dalam dungeon.
- **Pop-up ITEM BARU:** saat pertama kali mendapat sebuah item atau koin (Alkoin, Botcoin), kartu kecil muncul di bawah minimap dengan ikon, nama berwarna tier, dan deskripsi singkat. Beberapa item baru sekaligus muncul bergantian.
- **Party John the Ripper:** memberi petunjuk setelah kamu gagal membuka box 3 kali. Saat kamu dalam bahaya, John otomatis muncul dan ikut bertarung jarak dekat. Dia punya HP sendiri yang pulih kalau 3 detik tidak diserang; kalau tumbang, dia baru bisa membantu lagi setelah 20 detik. Tanpa senjata dia meninju, dan kamu bisa memberinya pedang dari inventory dengan tombol [G].
- **Dungeon bawah tanah:** 8 dungeon (2 per region tempur), temanya mengikuti region: Terowongan Kabel, Tambang Hash, Saluran Database, Inti Kernel. Isinya 40+ malware, sekitar 12 peti emas, Locked Box, dan item berkilau di lantai. Di ruang terakhir, mini boss (Worm King, Crystal Rootkit, Phish Queen, Ransom Overlord) dengan serangan khusus menjaga **Kotak Epic** berisi item Epic dan BTC. Kotak Epic, mini boss, dan loot dungeon muncul lagi setelah 15 menit waktu main.
- **Lencana Kali:** di Lv 30 (semua 10 tools terbuka), naga Kali (naga Eropa biru: 4 kaki, sayap, tanduk, ekor) terbang menghampiri karakter utama dan bicara, lalu menyatu menjadi lencana yang **terpasang otomatis di slot LENCANA Profile**. Locked Box tetap dibuka dengan memilih tool sendiri. Saat melawan last boss, lencana ini bangkit menjadi naga yang memakai semua skill tools bergiliran.
- **Gerbang Kernel Citadel** terbuka untuk Lv 30 yang memegang Lencana Kali (periksa gerbangnya dengan E). Di dalamnya ada dua dungeon dan portal ke **Ruang Root**.
- **Last boss "Author?"** di Ruang Root: raja penyihir berjubah ungu seukuran naga Kali (mahkota emas, wajah gelap bermata ungu, tongkat ber-orb) yang mengaku wakil Sang Author. Setelah kalah, nama aslinya terungkap (Bob), lalu cutscene *15 hari kemudian* dan Author asli datang ke desa. Sejak itu **naga Kali tinggal di Localhost Village**: dia jalan-jalan di desa, bisa diajak bicara (E), dan menyerang malware yang masuk ke dalam desa.
- **Jurus khas last boss:** `rm -rf lantai` (blok lantai hilang), `git revert` (HP-nya pulih kalau tidak digagalkan), `remap tombol` (arah jalan terbalik, mulai fase 2), dan `merge conflict` (separuh arena meledak bergantian, fase 3). Setelah tamat, dia bisa dilawan lagi lewat **Putar ulang log** di Konsol Root (hadiah 1 BTC, jeda 15 menit waktu main).
- **Fragmen boss di armor:** Pecahan Commit dari tiap boss bisa ditempel ke helm, badan, atau celana yang dipakai (inventory **[I]**, lalu **[F]**). Armor mendapat pasif boss itu dan tampilannya berubah menyerupai bossnya. Mengalahkan boss yang sama lagi menaikkan fragmennya sampai Lv 3. Fragmen yang sama boleh dipasang di ketiga bagian untuk satu set penuh, tapi pasifnya dihitung sekali.
- **Profile:** stat, perkembangan rank, dan daftar skill beserta fungsi aslinya.
- **Misi:** 18 misi utama menuntunmu dari tutorial sampai Ruang Root, ditambah 33 misi sampingan: 15 dari warga Localhost Village, 6 dari cerita boss wilayah, 6 di Kampung Open Source, dan 6 di Kerajaan Cipher. Dialognya menjelaskan phishing, Trojan, hash vs enkripsi, port scanning, SQL injection, backup 3-2-1, dan least privilege. Mulai Lv 5, papan petunjuk menawarkan 4 buruan yang terisi lagi setelah 20 menit waktu main.
- **6 boss wilayah sebelum last boss:** tiap daerah punya boss yang menyusahkan warganya: Baron Spam (Lv 8), Raja Tiruan (Lv 13), Laba-laba Keylogger (Lv 16), Buaya DROP TABLE (Lv 21), Si Tengah (Lv 25), dan Jenderal Botnet (Lv 28). Warga korban memberi misi utama, boss-nya muncul di sarangnya setelah anak buahnya dibersihkan, dan tiap boss punya jurus khas. Masing-masing menyimpan satu **Pecahan Commit**; enam pecahan membuka portal Ruang Root. Boss kembali 15 menit setelah dikalahkan.
- **6 warga baru dan 6 misi sampingan baru:** Pak Pos Paket, Mbak Mirror, Kang Tambang, Bu Tabel, Kurir Kilat, dan Dimas. Dialog mereka berubah setelah boss-nya kalah dan setelah cerita tamat.
- **8 Easter egg** tersembunyi di seluruh dunia. Yang kedelapan baru terbuka setelah tujuh lainnya ditemukan.
- **Jurnal & penunjuk arah:** tab Aktif, Tersedia, dan Selesai, pelacak di bawah minimap, tanda "!" dan "?" di atas NPC, penanda di peta, dan panah saat tujuannya jauh.
- **Puzzle hacking:** setelah memilih tool yang tepat, Locked Box dibuka lewat puzzle singkat yang isinya acak, dengan 3 tingkat sesuai level box. PORT: baca hasil scan nmap. PASSWORD: simpulkan dari profil pemilik dan kebijakannya. HASH: kenali jenisnya lalu pilih strategi. DATABASE: susun payload SQL. Solusi tanpa kesalahan memberi bonus ALK, dan Esc keluar tanpa penalti.
- **Siang-malam & cuaca:** satu hari 16 menit. Di malam hari malware di luar desa lebih berbahaya, tapi EXP dan ALK +15%. Ada hujan (ikut menyiram kebun), kabut di SQL Swamp, badai data di Kernel Citadel, dan angin di Packet Plains.
- **Musik chiptune:** 15 tema yang dibuat lewat kode (WebAudio) untuk judul, tiap region, Ruang Takhta, dungeon, mini boss, dan last boss.
- **Save aman:** progres tersimpan otomatis tiap 60 detik, saat pindah region, masuk/keluar dungeon, naik level, dan saat tab ditutup, selain di Checkpoint Terminal (localStorage). MULAI BARU meminta konfirmasi dan mencadangkan save lama (maksimal 3). Save bisa diekspor dan diimpor sebagai file `.json`.
- **Menu pause:** simpan, volume musik dan efek, bisu, getaran layar, daftar kontrol, data save, dan mode tes. Game otomatis pause saat jendela kehilangan fokus.

## Lore
1. **Versi 1.0:** Author membuat Cyberworld sebagai dunia yang damai.
2. **Update kacau:** malware tiba-tiba bermunculan. Penduduk mulai sadar bahwa mereka hidup di dalam game, dan semua orang mengira Author-nya berubah jadi jahat.
3. **Boss wilayah:** enam boss menyiksa warga di tiap daerah. Pemain mengalahkan mereka dan mengumpulkan Pecahan Commit, potongan riwayat perubahan dunia yang nama pengirimnya sobek. Warga makin yakin pelakunya Author.
4. **Lencana Kali:** pemain mengumpulkan semua tools hacking sampai menjadi ROOT. Naga Kali, pemilik tools itu, datang: *"Kamu selama ini menggunakan tools-ku, dan kamu sudah menguasai semuanya. Tetapi itu belum cukup untuk mengalahkan 'dia'. Aku akan membantumu bertarung."* Lalu dia menyatu menjadi Lencana Kali.
5. **Ruang Root:** di dalam Kernel Citadel, pemain melawan **Author?**, yang mengaku wakil Sang Author. Lencana Kali bangkit menjadi naga dan ikut bertarung.
6. **Terungkap:** setelah kalah, identitas aslinya muncul: **Bob**. Sobekan di keenam Pecahan Commit menutup dan menampilkan nama yang sama.
7. **15 hari kemudian:** dunia tenang. Author asli datang (*"Kok desaku jadi aneh? Kok gameku jadi aneh?"*) dan menjelaskan bahwa Bob adalah temannya, yang diberi akses ke repo lalu mengutak-atik kode game.

## Kontrol
| Tombol | Aksi |
|---|---|
| WASD / panah | Jalan (Shift = lari) |
| Klik kiri | Pakai item yang dipegang |
| Klik kanan / R | Pakai skill |
| Scroll / 1–0 | Ganti item yang dipegang |
| E | Interaksi |
| I | Inventory (atur hotbar: 1–0 pasang, X lepas, G beri pedang ke John) |
| P | Profile (E pasang skill) |
| M | Peta: scroll / + − zoom, seret atau WASD geser, 0 tampilan penuh, klik patung menyala untuk teleport |
| J | Jurnal misi |
| Q | Dodge |
| Esc | Menu pause |
| ` (backtick) | Cheat tes: naik 1 level (hanya kalau **Mode tes** dinyalakan di Esc > Pengaturan) |
| F9 | Cheat tes (juga butuh **Mode tes**): semua item, Lencana Kali, Lv 30, John di party (langsung tersimpan), lalu memutar adegan naga Kali |

## Cara menjalankan
Jalankan server lokal di folder ini, lalu buka `http://localhost:5230`:

```
python -m http.server 5230
```

## Struktur
- `index.html`, `style.css`: halaman dan HUD
- `js/sprites.js`: sprite, tile, dan ikon (semua digambar lewat kode)
- `js/fx.js`: efek pertarungan (tebasan per tier & elemen, ledakan, malware hancur, kubah perisai, tampilan skill). Hanya tampilan, tidak mengubah damage atau hitbox
- `js/world.js`: generator dunia dan dungeon, data tools, monster, dan skill
- `js/selatan.js`: perluasan peta ke selatan (y 140–219), jalan utama, dan alat untuk membangun pemukiman
- `js/kampung.js`: Kampung Open Source (gambar, tata letak, warga, bengkel, warung, misi)
- `js/kerajaan.js`: Kerajaan Cipher (kota, istana, penghuni, Kantor Sandi, misi, musik)
- `js/rumah.js`: material, Mandor Make (toko, berjalan, membangun), dan rumah pemain
- `js/kebun.js`: petak kebun, tanaman, pupuk, pengairan, kolam, dan sumur
- `js/peti.js`: item Peti (pasang, simpan, ambil, angkat) dan layarnya
- `js/masak.js`: memasak di kompor rumah (resep, buff, layar) dan bahan masak baru
- `js/keluarga.js`: cerita keluarga setelah tamat (cutscene alun-alun, tiga calon istri, pernikahan, anak) dan bantuan otomatis di kebun dan rumah
- `js/ext.js`: sistem event (`EXT.on` / `EXT.emit`) dan data save tambahan, titik sambung antara `game.js` dan file di bawah
- `js/cerita.js`: data dan sprite boss wilayah, warga korban, misi w1-w6, misi sampingan, dan Easter egg
- `js/patung.js`: Patung Migrasi, Relik Migrasi, dan teleport
- `js/peta.js`: zoom, geser, dan klik di peta besar
- `js/boswilayah.js`: pertarungan 6 boss wilayah (muncul, jurus khas, zona serangan)
- `js/bob.js`: jurus khas last boss dan tanding ulang setelah tamat
- `js/fragmen.js`: fragmen boss di armor (pasif, level, menu, save)
- `js/fragmenseni.js`: gambar armor bertema tujuh boss
- `js/mancing.js`: memancing, 12 ikan, surat phishing, buku koleksi, dan misi Mang Pull
- `js/mode.js`: tingkat kesulitan dan pengali HP tiap boss
- `js/musuh.js`: gaya serang tiap malware dan boss Firewall Warden
- `js/jarakjauh.js`: Packet Sniper dan Cipher Witch (perilaku, gambar serangan, penempatan)
- `js/sistem.js`: autosave, menu pause, pengaturan, cadangan, dan ekspor/impor save
- `js/musik.js`: musik chiptune dan efek suara
- `js/misi.js`: data misi, papan buruan, jurnal, pelacak, dan penunjuk arah
- `js/hacking.js`: puzzle Locked Box
- `js/cuaca.js`: siang-malam, cuaca, dan bonus malam
- `css/`: gaya untuk menu, misi, dan puzzle
- `js/game.js`: game loop, combat, item, skill, dialog, inventory, dan animasi tools
