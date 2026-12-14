[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Harwansyah/turn-based-tactics-game/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/Harwansyah/turn-based-tactics-game/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

# PENDEKAR KAMPUNG: JAGA SAWAH

Game taktik giliran Bahasa Indonesia untuk [make.fun — Make the best turn-based tactics game](https://make.fun/c/best-turn-based-tactics-game-20261213-1600). Gerombolan bandit menyerbu sawah kampung! Pimpin **Pendekar, Pemanah, Tabib, Petani Tombak, dan Kerbau perkasa** di atas grid sawah, sungai, dan hutan — kalahkan seluruh pasukan bandit di 3 level sampai Kepala Bandit tumbang.

Repo: https://github.com/Harwansyah/turn-based-tactics-game

## Cara main

Buka `game/index.html` di browser desktop (atau jalankan server statis di folder `game/`, mis. `python3 -m http.server`, lalu buka http://localhost:8000). Sepenuhnya offline, tanpa permintaan jaringan.

- **Klik petak biru** — unit yang sedang giliran bergerak ke sana (angka = biaya gerak)
- **Klik bandit berlingkar merah ⚔** — menyerang; **klik kawan berlingkar hijau ✚** — Tabib mengobati
- **Q / tombol JURUS** — jurus khusus tiap unit (jeda 3 ronde)
- **Spasi / tombol TUNGGU** — akhiri giliran unit ini
- **Esc** — batalkan jurus / mundur ke posisi sebelum bergerak
- **Tombol panah / WASD + Enter** — gerakkan kursor kuning dan pilih petak
- **1 / 2 / 3** di layar judul — kesulitan Santai / Normal / Berat
- **M** — suara, **R** — ulang permainan

## Aturan taktik

- **Grid 12×9** dengan medan yang berarti: sawah & lumpur lambat dilalui (biaya 2), hutan memberi pertahanan +2, sawah +1, sungai hanya bisa diseberangi lewat **jembatan**, rumah dan batu menghalangi.
- **Urutan giliran** di panel kanan ditentukan kecepatan unit — Begal Cepat dan Kerbau bertindak sebelum yang lain, jadi rencanakan siapa bergerak duluan.
- **Jangkauan gerak** (petak biru) dan **jangkauan serangan** (garis putus-putus merah) selalu terlihat untuk unit aktif, lengkap dengan kartu unit: HP, gerak, jarak, serangan.
- Serangan bisa **kritis (15%, kerusakan ×1,5)** dan yang diserang **membalas setengah kerusakan** bila penyerang dalam jangkauannya.
- **Jurus** tiap pendekar: Tebas Melingkar, Hujan Panah (area), Ramuan Agung (obati semua), Tombak Terbang (jarak 3), dan Seruduk Kerbau yang membuat bandit **pingsan** melewatkan giliran.
- **AI bandit** memilih petak dan sasaran terbaik: mengincar yang sekarat dan Tabib, memanfaatkan hutan, menghindari serangan balik mematikan.
- **3 level yang berakhir jelas**: Sawah Pagi → Jembatan Sungai → Sarang Kepala Bandit. Kawan pulih +10 HP antar-level; menang semua = layar kemenangan berbintang + statistik; semua pendekar gugur = kalah.

## Twist-nya: Sawah yang Harus Dijaga

Ini bukan medan perang generik — petaknya sawah berair dengan bibit padi, caping petani, kerbau berselendang merah yang bisa menyeruduk bandit sampai pingsan, dan tabib bersorban yang mengobati kawan. Setiap unit dan musuh digambar prosedural di canvas dengan nama, bilah HP, dan penanda pihak yang jelas.

## Struktur

- `game/index.html` — halaman game (canvas 1280×720)
- `game/styles.css` — tampilan halaman
- `game/logic.js` — mesin taktik murni: grid/medan, Dijkstra jangkauan gerak, urutan giliran, serangan/kritis/balasan, jurus, AI bandit, 3 level
- `game/render.js` — gambar sawah/kampung ke canvas (petak medan, unit, sorotan gerak & jangkauan, panel urutan giliran, HUD, overlay)
- `game/sound.js` — bunyi WebAudio (disintesis, tanpa file)
- `game/shots.js` — adegan `?shot=start|play|end` untuk screenshot
- `game/main.js` — penghubung masukan, animasi, dan giliran AI
- `main.ts` — entrypoint: menyalin `game/` + `screenshots/` dan menulis `dossier.json`
- `screenshots/` — 3 screenshot asli dari kode game (judul, pertempuran dengan grid + sorotan + urutan giliran, kemenangan)
