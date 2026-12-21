# CYBERWORLD

Game **pixel RPG 2D open world** (top-down) bertema cybersecurity. Kamu memulai sebagai *Script Kiddie* dan naik level sampai menjadi *ROOT*. Senjatamu adalah item serang dan bertahan, sedangkan tools hacking (ping, nmap, hydra, john, dan lainnya) menjadi skill yang membuka Locked Box dan memberi serangan khusus.

Dibuat dengan **HTML5 Canvas + JavaScript murni**, tanpa library dan tanpa file gambar. Semua pixel art digambar lewat kode.

## Fitur
- **Dunia terbuka 180×140 tile** dengan 5 region: Localhost Village, Packet Plains, Hash Caverns, SQL Swamp, dan Kernel Citadel.
- **Combat real-time** dengan auto-lock ke malware terdekat. Ada 8 jenis monster (Spam Slime, Worm, Trojan Horse, Rootkit Shade, Botnet Bug, Phish Frog, Ransomware Golem, Firewall Warden), masing-masing punya kelemahan.
- **Hotbar ala Minecraft:** 10 slot item (ping, Pedang Byte, Panah Paket, Bom Logika, Perisai Firewall, Patch Kit). Ganti item dengan scroll atau angka, dan atur isinya dari inventory. Karakter memegang dan memakai itemnya, lengkap dengan animasi.
- **Slot skill:** pasang satu tool dari Profile untuk serangan unik, misalnya naga 7 kepala (hydra), radar (nmap), kucing GPU berantai (hashcat), DROP TABLE (sqlmap), dan sinar exploit (metasploit). Cooldown tiap skill sesuai bobotnya.
- **Locked Box:** pilih sendiri tool yang cocok dengan gemboknya (PASSWORD, HASH, PORT, DATABASE). Tool yang salah gagal dan ada penjelasan kenapa, supaya pemain belajar.
- **Keuangan:** dua mata uang dengan kurs tetap, **Alkoin (ALK)** untuk belanja harian dan **Botcoin (BTC)** yang langka (1 BTC = 1000 ALK). Didapat dari malware dan Locked Box, tampil di HUD, Inventory, dan Profile. Disiapkan untuk shop.
- **Tier item:** Common, Rare, Epic, dan Mythic, dengan warna masing-masing di inventory dan hotbar. Ada 4 pedang: Pedang Byte (Common), Kilobyte (Rare, shop), Gigabyte (Epic, shop), dan Zettabyte (Mythic, langka di Locked Box Lv 25+). Tiap pedang punya ikon, stat, dan efek sendiri (critical, gelombang tebasan, isi ulang CPU). Busur juga punya 4 tier: Panah Paket (Common), Busur Megabit (Rare, shop), Busur Gigabit (Epic, shop, panah tembus), dan Busur Terabit (Mythic, langka di Locked Box Lv 25+, 3 panah menyebar).
- **Shop Proxy si Pedagang:** tab BELI (consumable, senjata, pedang & busur Rare dan Epic dengan syarat level), JUAL (wordlist, SSH key, fragmen 0-day), dan TUKAR KOIN (1.000 ALK ⇄ 1 BTC).
- **Pop-up ITEM BARU:** saat pertama kali mendapat sebuah item atau koin (Alkoin, Botcoin), kartu kecil muncul di bawah minimap dengan ikon, nama berwarna tier, dan deskripsi singkat. Beberapa item baru sekaligus muncul bergantian.
- **Party John the Ripper:** memberi petunjuk setelah kamu gagal membuka box 3 kali. Saat kamu dalam bahaya, John otomatis muncul dan ikut bertarung jarak dekat. Dia punya HP sendiri yang pulih kalau 3 detik tidak diserang; kalau tumbang, dia baru bisa membantu lagi setelah 20 detik. Tanpa senjata dia meninju, dan kamu bisa memberinya pedang dari inventory dengan tombol [G].
- **Dungeon bawah tanah:** 8 dungeon (2 per region tempur), temanya mengikuti region: Terowongan Kabel, Tambang Hash, Saluran Database, Inti Kernel. Isinya 40+ malware, sekitar 12 peti emas, Locked Box, dan item berkilau di lantai. Di ruang terakhir, mini boss (Worm King, Crystal Rootkit, Phish Queen, Ransom Overlord) dengan serangan khusus menjaga **Kotak Epic** berisi item Epic dan BTC. Kotak Epic, mini boss, dan loot dungeon muncul lagi setelah 15 menit waktu main.
- **Gerbang Kernel Citadel** terbuka mulai Lv 25 (periksa gerbangnya dengan E), jadi dua dungeon di dalam benteng bisa dimasuki.
- **Profile:** stat, perkembangan rank, dan daftar skill beserta fungsi aslinya.
- Progres disimpan di Checkpoint Terminal (localStorage).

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
| M | Peta |

## Cara menjalankan
Jalankan server lokal di folder ini, lalu buka `http://localhost:5230`:

```
python -m http.server 5230
```

## Struktur
- `index.html`, `style.css`: halaman dan HUD
- `js/sprites.js`: sprite, tile, dan ikon (semua digambar lewat kode)
- `js/world.js`: generator dunia dan dungeon, data tools, monster, dan skill
- `js/game.js`: game loop, combat, item, skill, dialog, inventory, dan animasi tools
