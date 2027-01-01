# Falak

Aplikasi web hisab & rukyat: waktu shalat, kalender Hijriah, posisi matahari & bulan, hilal, dan gerhana matahari. Semua perhitungan dilakukan langsung di browser berdasarkan lokasi dan kriteria yang dipilih pengguna.

**Live:** https://times.persis.or.id

Falak adalah penulisan ulang (rewrite) [Horison/Hijriah](https://github.com/hendisantika/hijriah) karya [MDMunir](https://github.com/mdmunir) dari Nuxt 2 + AdminLTE ke Next.js + HeroUI. Library perhitungan astronominya dipertahankan dan diporting apa adanya.

![Beranda Falak: tanggal Hijriah hari ini, jadwal shalat, dan kalender Hijriah](docs/screenshots/beranda.png)

## Tangkapan layar

| | |
|---|---|
| ![Kalender Hijriah 1447 H](docs/screenshots/kalender.png) | ![Jadwal shalat satu bulan](docs/screenshots/waktu-shalat.png) |
| **Almanak** (`/calendar`) | **Waktu shalat** (`/shalat`) |
| ![Fase bulan tahun 1447 H](docs/screenshots/hilal.png) | ![Data hilal Ramadhan 1447 H untuk seluruh kota di Indonesia](docs/screenshots/hilal-indonesia.png) |
| **Fase bulan** (`/hilal`) | **Hilal wilayah Indonesia** (`/hilal/1447-9/id`) |
| ![Peta ketinggian hilal Ramadhan 1447 H](docs/screenshots/peta-hilal.png) | ![Peta animasi gerhana matahari total 8 April 2024](docs/screenshots/peta-gerhana.png) |
| **Peta hilal** (`/hilal/1447-9/map`) | **Gerhana matahari 8 April 2024** (`/solar-eclipse/2024-04-08/map`) |
| ![Pengaturan lokasi dengan pencarian tempat](docs/screenshots/pengaturan.png) | |
| **Pengaturan** (`/setting`) | |

<p align="center">
  <img src="docs/screenshots/mobile-beranda.png" alt="Tampilan beranda Falak di ponsel" width="280"><br>
  <em>Tampilan ponsel</em>
</p>

## Fitur

| Halaman | Isi |
|---|---|
| `/` (tamu) | Landing page: ringkasan fitur, keunggulan, dan tombol **Masuk dengan Google** |
| `/` (login) | Tanggal Hijriah hari ini, jadwal shalat hari ini (waktu berikutnya ditandai), hitung mundur Awal Ramadhan / Idul Fitri / Idul Adha berikutnya, dan kalender Hijriah bulan berjalan |
| `/shalat` | Jadwal shalat satu bulan Masehi atau Hijriah dengan pilihan kriteria (MABIMS, Turki/KHGT, Ummul Qura, Wujud Hilal) dan kolom tanggal padanannya (Subuh, Syuruq, Duha, Zuhur, Asar, Magrib, Isya, Akhir Isya); mode Hijriah menampilkan tanggal Masehi padanannya, bisa diunduh sebagai CSV/Excel/TXT |
| `/qibla` | Arah kiblat & jarak ke Ka'bah (spherical, ellipsoid, Vincenty) dengan kompas, peta kiblat (satelit/peta jalan, garis arah kiblat & jalur lingkaran besar ke Ka'bah, Leaflet), jam bayangan kiblat per bulan (CSV), rashdul kiblat Matahari, antipoda Ka'bah, dan rashdul kiblat Bulan |
| `/calendar` | Almanak: kalender Hijriah 12 bulan dalam satu tahun (kriteria MABIMS, Wujud Hilal, Turki/KHGT, atau Ummul Qura), dengan keterangan ijtimak/hilal, dan Tanggal Penting seperti Almanak PERSIS Times (hari raya, saum sunah, hari Tasyrik), kolom Ahad merah, dan tautan hisab hilal tiap awal bulan (lokasi, per provinsi/se-Indonesia, peta & kurva visibilitas, Kastner) |
| `/masehi` | Kalender Masehi setahun: tanggal Hijriah tiap hari (kriteria di Pengaturan), Ahad merah, hari ini disorot, serta hari libur nasional & cuti bersama sesuai SKB 3 Menteri (data 2026–2027 di `src/lib/holidays.ts`, tambah tiap tahun saat SKB terbit) |
| `/compare` | Perbandingan Kriteria: tanggal 1 bulan Hijriah menurut IR MABIMS (PERSIS), Turki/KHGT, Wujudul Hilal, dan Ummul Qura untuk rentang tahun & bulan pilihan, dengan penanda beda dua kriteria dan unduhan CSV/Excel |
| `/convert` | Konversi tanggal Masehi ↔ Hijriah Hakiki (kriteria MABIMS/PERSIS, Wujud Hilal, Turki/KHGT, Ummul Qura) dan Urfi (aritmetik), beserta perbandingan semua sistem (CSV/Excel) |
| `/julian-day` | Masehi + jam (UT/WIB/WITA/WIT) → Julian Day & MJD, serta Julian Day → Masehi (UT & waktu lokal) |
| `/safar` | Jarak Safar: ketik nama tempat Titik 1 (Rumahku) & Titik 2 di atas peta, atau di peta OpenStreetMap/satelit klik untuk menaruh Titik 1 & Titik 2 (penanda bisa digeser, nama tempat via Photon), garis lurus geodesik berlabel jarak dan lingkaran minimal safar; jarak Vincenty (WGS84) & azimut (juga bisa cari tempat, tempel koordinat desimal/DMS, atau lokasi perangkat), dibandingkan dengan minimal safar (bawaan 5 km) |
| `/celestial-sphere` | Bola Langit 3D (three.js): Koordinat Horizon (Az/h, almukantarat, lingkaran vertikal), Ekuator (KLU/KLS, γ, α atau sudut jam H 0–24j / B+T−, δ, lingkaran edar harian), dan Ekliptika (KEU/KES, ekuinoks & solstis, ε, λ/β) untuk Bintang, Matahari, Bulan, atau keduanya (busur untuk Matahari/Bulan) seperti Bola Langit PERSIS Times; panel Label & Garis per item, sudut pandang (Standar, dari Selatan/Timur/Utara/Barat/Atas), bola bumi, figur pengamat, Az & h toposentris/geosentris, slider tanggal & jam UT, lompat ke Bulan Baru/Kuartal/Purnama terdekat; panel λ, β, α, δ, H, Az, h, LST, lama siang, elongasi, iluminasi, fase, jarak Bulan, dan Ijtimak; unduh CSV/Excel/PNG |
| `/admin` | Statistik pengguna (hanya email di `ADMIN_EMAILS`, juga muncul di sidebar admin): total user, baru hari ini, DAU/WAU/MAU, grafik 30 hari (aktif & baru), fitur terpopuler 7/30 hari (kunjungan, pengguna unik, tren; dicatat lewat `POST /api/track` ke tabel `feature_visits`), daftar user terakhir aktif; unduh CSV/Excel |
| `/privasi` | Kebijakan privasi & syarat layanan (data login Google yang disimpan, cookie, penghapusan data); dipakai sebagai link privacy/terms di consent screen Google |
| `/tentang` | Tentang aplikasi: fitur, metode & kriteria bawaan, pengembang, library (versi & lisensi), sumber data, dan lisensi; publik tanpa login, `/about` dialihkan ke sini |
| `/hilal` | Fase bulan (ijtimak, kuarter, purnama) per tahun Hijriah |
| `/hilal/[tahun-bulan]` | Hisab awal bulan sesuai lokasi (geosentris/toposentris), tabel per-provinsi / se-Indonesia, dan peta visibilitas hilal (MABIMS, Turki, Wujud Hilal, Odeh, Yallop, SAAO, Maunder, Bruin), serta kurva visibilitas (diagram posisi hilal saat ghurub per lokasi terhadap kurva QRNU-99G, DANJON-7T, TURKI-58G, MABIMS-364T/364G/238T dan zona Odeh; CSV/Excel/PNG), dan kurva Kastner (Dm per menit sejak ghurub untuk k = 0,2/0,4/0,6, modus kasat mata/binokular/teleskop, first visibility & best time) |
| `/solar-eclipse` | Daftar gerhana matahari per 3 tahun Hijriah, dengan filter jenis dan visibilitas di lokasi |
| `/solar-eclipse/[tahun-bulan]` | Gerhana global (waktu kontak UT/TD, koordinat, Besselian), gerhana lokal, peta animasi bayangan global (bisa diekspor ke GIF dan PDF untuk dicetak), dan animasi lokal piringan Matahari–Bulan dari lokasi (magnitudo, obskurasi, korona saat total) |
| `/lunar-eclipse` | Daftar gerhana bulan per 3 tahun Hijriah (filter jenis & terlihat di lokasi), detail global (kontak UT, magnitudo, durasi, Besselian), lokal (waktu lokal, azimut/altitude Bulan), peta visibilitas (garis ufuk tiap kontak, bisa diunduh PDF), dan animasi Bulan melewati umbra/penumbra |
| `/sun`, `/moon` | Posisi Matahari & Bulan real time (azimut, tinggi, RA, deklinasi, jarak, iluminasi) dengan animasi panorama ufuk (lintasan harian, warna langit, fase Bulan, kecepatan 1×–3600×) |
| `/ephemeris` | Data Ephemeris: tabel ephemeris Matahari atau Bulan (`?body=sun` atau `?body=moon`) per interval detik/menit/jam/hari (TD/UT, geosentris/toposentris), kolom dapat dipilih seperti PERSIS Times, unduh CSV/Excel/teks |
| `/calc` | Kalkulator scientific gaya Casio fx (PERSIS Calc): tombol SHIFT/ALPHA, MODE DEG/RAD/GRA & Norm/Fix/Sci, input ° ′ ″ dan hasil desimal ⇔ DMS, S⇔D pecahan, ENG, nCr/nPr, Pol/Rec, ∫dx, d/dx, Σ, variabel A–F/X/Y/M dengan STO/RCL/M+, CONST fisika & astronomi, rumus tersimpan ala CALC (Y=A×B+C, nilai variabel ditanyakan satu per satu), kursor & riwayat, tema warna, salin/tempel, keyboard |
| `/setting` | Lokasi, metode & ihtiyath waktu shalat, kriteria hilal, dan adzan otomatis (muadzin per waktu shalat) |

Waktu shalat dihitung dengan [`@persislabs/persis-times`](https://github.com/PersisLabs/falak-libs/tree/main/packages/persis-times), port library PERSIS TIMES (Dewan Hisab dan Rukyat PP Persatuan Islam). Dengan pengaturan bawaan (metode Persatuan Islam, ihtiyath Subuh +2, Syuruq −2, Zuhur/Asar/Magrib/Isya +2, tanpa koreksi elevasi) hasilnya identik dengan [times2.persis.or.id](https://times2.persis.or.id); diuji terhadap jadwal bulanan Desember 2026 untuk Jakarta, Banda Aceh, Makassar, dan Jayapura (992/992 waktu sama).

Fitur lain juga memakai persis-times dan dicocokkan dengan times2.persis.or.id: ephemeris matahari & bulan (`SunFunction`/`MoonFunction`), kalender Hijriah (`CalendarService`), hisab awal bulan dan tabel se-Indonesia (`HisabAwalBulanService`), peta visibilitas hilal (`PetaVisibilitasService`), kurva visibilitas (`computeKurvaVisib`), kurva Kastner (`hitungKastner`), gerhana matahari global & lokal (`SolarEclipseService`), gerhana bulan global & lokal (`LunarEclipseService`), arah kiblat, bayangan kiblat, rashdul kiblat, dan antipoda (`QiblaService`), konversi kalender Hakiki/Urfi dan Julian Day (`CalendarService`, `JulianDay` — Urfi dengan epoch 16 Juli 622 M seperti PERSIS Times), Jarak Safar (`vincentyDistance`, `parseKoordinat`), serta Bola Langit (posisi apparent geosentris `SunFunction`/`MoonFunction`, LST dari `greenwichApparentSiderialTime`, ε dari `NutationAndObliquity`). Rashdul kiblat Bulan memakai `rashdulQiblatBulan` dengan opsi `koreksi` (persis-times ≥ 0.3.0), yaitu kulminasi atas Bulan di Makkah. Tanpa opsi itu, perilaku bawaan yang identik dengan Dart memberi kulminasi bawah (bergeser ±12 jam).

Setiap tabel hasil bisa diunduh sebagai **CSV** atau **Excel (.xlsx)**, ditambah TXT untuk laporan berformat teks seperti di PERSIS Times. Kriteria kalender bawaan adalah **MABIMS (PERSIS)** — IR MABIMS baru (tinggi ≥ 3°, elongasi ≥ 6,4°) yang dipakai Dewan Hisab dan Rukyat PP PERSIS dan menjadi default PERSIS Times; kriteria lain (Wujud Hilal, Turki/KHGT, Ummul Qura) bisa dipilih di Pengaturan, halaman Kalender, atau kartu Hari Raya di beranda.

Pengaturan disimpan di `localStorage` browser (tanpa akun) dan tersinkron antar tab. Lokasi bisa dipilih dari daftar kota/kabupaten bawaan atau dicari bebas sampai tingkat desa/kecamatan, misalnya "Bojongsoang"; ketinggian dan timezone terisi otomatis.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) + React 19 + TypeScript
- [HeroUI v3](https://heroui.com) + Tailwind CSS 4
- [@persislabs/persis-times](https://www.npmjs.com/package/@persislabs/persis-times) untuk semua perhitungan: waktu shalat, posisi matahari & bulan, kalender hijriah, hilal, dan gerhana
- [three.js](https://threejs.org) + shader GLSL untuk peta hilal dan gerhana
- [Moment.js](https://momentjs.com) (locale `id`) untuk format tanggal
- Font Geist (teks) dan Amiri (teks Arab & judul)
- [Bun](https://bun.sh) sebagai package manager
- Vercel (hosting + Web Analytics) atau VPS (Docker di belakang nginx + Cloudflare)
- Login Google OAuth (PKCE, sesi cookie terenkripsi [iron-session](https://github.com/vvo/iron-session)) + Postgres ([Neon](https://neon.com) lewat Vercel Marketplace, driver [postgres.js](https://github.com/porsager/postgres))

## Menjalankan secara lokal

Butuh [Bun](https://bun.sh) 1.3 atau lebih baru.

```bash
bun install      # pasang dependency
bun dev          # server development di http://localhost:3000
bun run lint     # ESLint
bun run build    # build production (termasuk type check)
bun start        # jalankan hasil build
```

### Login & statistik pengguna

Bila environment variable berikut diset, tamu yang membuka `/` melihat **landing page** (rewrite ke `/selamat-datang`, URL tetap `/`), dan dashboard serta semua halaman fitur wajib login dengan Google (`src/proxy.ts`; tamu diarahkan ke `/?next=…`). `/privasi` dan `/api/auth/*` selalu terbuka. Tanpa env ini (mis. dev lokal), seluruh situs terbuka tanpa login. Diset di Vercel: Settings → Environment Variables, atau `.env.local` untuk lokal:

| Variabel | Isi |
|---|---|
| `DATABASE_URL` | Connection string Postgres (otomatis dari integrasi Neon di Vercel Marketplace) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | OAuth client tipe *Web application* di Google Cloud Console → APIs & Services → Credentials. Authorized redirect URI: `https://times.persis.or.id/api/auth/callback` (dan `http://localhost:3000/api/auth/callback` untuk lokal) |
| `SESSION_PASSWORD` | String acak ≥ 32 karakter untuk enkripsi cookie sesi, mis. `openssl rand -hex 32` |
| `ADMIN_EMAILS` | Daftar email admin dipisah koma, yang boleh membuka `/admin` |

Tabel `users` dan `user_activity` dibuat otomatis saat pertama dipakai. DAU = jumlah user login yang membuka aplikasi pada hari itu (zona Asia/Jakarta); pengunjung tanpa login tetap tercatat di Vercel Web Analytics.

### Adzan otomatis

Pengaturan → **Adzan**: bila diaktifkan, adzan diputar saat waktu Subuh, Zuhur, Asar, Magrib, dan Isya tiba, selama tab Falak terbuka (`src/components/adzan-player.tsx`, dipasang di AppShell). Muadzin bisa dipilih per waktu shalat. Browser hanya mengizinkan audio setelah pengguna pernah mengklik halaman; bila suara ditahan, muncul banner "Putar adzan".

Menambah rekaman: taruh file audio di `public/adzan/`, lalu daftarkan di `ADZAN_VOICES` (`src/lib/adzan.ts`) dengan `src`. Sesuai PERSIS, adzan Subuh sama dengan waktu lain (tanpa *ash-shalatu khairun minan naum*), jadi satu rekaman dipakai untuk kelima waktu. Pastikan rekamannya berizin. Katalog saat ini: **Masjidil Haram** (`public/adzan/masjidil-haram.mp3`, dari aplikasi PERSIS), bawaan untuk kelima waktu.

### Tema tampilan

Pengaturan → **Tampilan** menyediakan empat pilihan:

- **PERSIS Times** (bawaan): seperti times2.persis.or.id, yaitu hijau PERSIS bergradasi dengan aksen emas, sidebar terang dan huruf Poppins.
- **Otomatis**: mengikuti mode perangkat (`prefers-color-scheme`): PERSIS Times saat mode terang, Gelap saat mode gelap. Ikut berganti langsung bila mode perangkat berubah.
- **Falak**: sidebar langit malam, aksen zamrud dan kuningan.
- **Gelap**: latar gelap untuk malam hari atau saat rukyat. `data-theme="dark"` juga mengaktifkan mode gelap bawaan HeroUI (field, overlay, kartu).

Pilihan langsung berlaku dan disimpan di `localStorage` (`falak/theme`). Skrip kecil di `<head>` memasang `data-theme` sebelum halaman dilukis, sehingga tidak ada kedipan. Warna diatur lewat variabel CSS di `src/app/globals.css` (`:root[data-theme="persis"]`, `:root[data-theme="dark"]`). Server merender `data-theme="persis"`, lalu skrip `<head>` menggantinya sesuai pilihan tersimpan.

### Tabel awal bulan Hijriah

Supaya halaman seperti Beranda dan Waktu Shalat tidak memuat tabel teori Bulan ELPMPP02 (±1,2 MB terkompresi), awal bulan Hijriah 1–1799 H untuk keempat kriteria disimpan di `src/lib/hijri-table.ts`. Isinya hasil `CalendarService` dari persis-times dengan ΔT model "koreksi" (≥ 0.2.0). Model ΔT bawaan library, yang identik dengan Dart, salah ketik koefisien di 1800–1860 sehingga panjang bulan 1246–1276 H tidak wajar ([falak-libs#21](https://github.com/PersisLabs/falak-libs/issues/21)). Panjang bulan tetap dijaga 29–30 hari, dan setiap perbaikan dicatat saat tabel dibuat. Di luar rentang itu, halaman Konversi, Almanak, dan Perbandingan Kriteria memakai `CalendarService` langsung (`src/lib/hijri-precise.ts`). Catatan hilal (`src/lib/hilal-note.ts`) dimuat dinamis setelah kalender tampil. Buat ulang tabel setelah memperbarui persis-times:

```bash
bun run gen:hijri   # ±5 menit
```

### Test

Golden test hisab (waktu shalat, zona waktu/DST, lintang tinggi, kalender Hijriah, kiblat, safar, ijtimak, login) ada di `tests/` dan memakai runner bawaan Bun. Nilai acuannya dari laporan QA (Skyfield/DE421, GeographicLib, PERSIS Times).

```bash
bun run test        # test
bun run lint        # ESLint
bun run typecheck   # next typegen + tsc
```

Test E2E (Playwright) berjalan pada build produksi di dua server:

- **app:** tanpa env login, jadi seluruh fitur terbuka (perilaku bawaan `proxy.ts`). Jam browser dipatok 5 Des 2026 08.00 WIB untuk golden test jadwal.
- **gate:** dengan env login palsu (tanpa Google & database), untuk menguji landing page, redirect `?next=` dan penolakan cookie palsu.

Tidak ada jalan pintas login di kode aplikasi.

```bash
bunx playwright install chromium   # sekali
bun run build && bun run test:e2e
```

GitHub Actions (`.github/workflows/ci.yml`) menjalankan ketiganya plus test E2E di setiap push ke `main` dan pull request, termasuk PR Dependabot.

## Struktur folder

```
src/
├── app/                    # route Next.js (page.tsx tipis + *-view.tsx client component)
│   ├── hilal/[month]/      # tab hilal lokal, /id (Indonesia), /map (peta)
│   └── solar-eclipse/[date]/  # tab global, /local, /map (animasi)
├── components/
│   ├── app-shell.tsx       # sidebar, navbar, modal pengaturan
│   ├── shader-map.tsx      # peta bumi three.js (hilal & gerhana)
│   ├── ornaments.tsx       # ornamen geometri Islami (SVG)
│   ├── settings/           # form lokasi, waktu shalat, kriteria hilal
│   └── ui.tsx              # komponen form & panel bersama
└── lib/
    ├── astro/              # utilitas dari hijriah (tanpa perhitungan astronomi)
    │   ├── horison.js      # koordinat pengamat (Globe)
    │   ├── shaders.ts      # shader peta hilal & gerhana
    │   ├── time.js         # konversi Julian Day & format angka
    │   └── location.js, global-location.js, timezone.js  # data kota & zona waktu
    ├── ephemeris.ts        # posisi matahari & bulan (persis-times)
    ├── hijri.ts            # kalender Hijriah per kriteria (persis-times)
    ├── hilal.ts            # hisab awal bulan & peta visibilitas (persis-times)
    ├── eclipse.ts          # gerhana matahari global & lokal (persis-times)
    ├── geocode.ts          # pencarian tempat, ketinggian, timezone
    ├── prayer.ts           # waktu shalat (persis-times)
    ├── prayer-options.ts   # label, urutan, dan pilihan metode waktu shalat
    └── settings.tsx        # context pengaturan (localStorage)
```

Semua konten halaman dirender di browser (`<ClientView>` / `<BrowserOnly>`), karena bergantung pada pengaturan di `localStorage`, jam lokal, dan WebGL.

## Deploy

Setelah CI hijau di `main`, workflow **Deploy** men-deploy ke **Vercel** atau **VPS (Docker)** sesuai variabel repo `DEPLOY_TARGET` (`vercel` | `vps` | `both`). Auto-deploy Git Vercel dimatikan (`vercel.json`); Vercel di-deploy dari GitHub Actions (`vercel deploy --prebuilt`). Image VPS: `ghcr.io/hendisantika/falak:<nomor run>` di belakang nginx host (HTTPS oleh Cloudflare). Domain https://times.persis.or.id diarahkan lewat DNS Cloudflare (Vercel: CNAME, DNS only; VPS: A record, proxied). Panduan lengkap & rollback: [`deploy/README.md`](deploy/README.md).

## Dependabot

`.github/dependabot.yml` memeriksa update dependency (`bun.lock`) setiap hari pukul 05.00 WIB. Update minor & patch digabung dalam satu PR, update major dibuat PR terpisah. Tiap PR dicek CI (lint, typecheck, test) sebelum di-merge. Update major TypeScript diabaikan sampai typescript-eslint mendukung TS 7.

## Versi

Versi web app mengikuti [Semantic Versioning](https://semver.org/lang/id/) dan diambil dari `version` di `package.json`. Saat build, `next.config.ts` menyuntikkan versi dan hash commit pendek (`VERCEL_GIT_COMMIT_SHA`, build arg Docker `GIT_COMMIT_SHA`, atau `git rev-parse`), lalu ditampilkan di footer sebagai `v1.0.0 · abc1234` (hash menaut ke commit di GitHub).

- **MAJOR** (2.0.0): perubahan yang mematahkan alur atau tautan lama.
- **MINOR** (1.1.0): fitur baru.
- **PATCH** (1.0.1): perbaikan bug atau perubahan kecil.

## Alur kontribusi

1. Buat GitHub issue terlebih dahulu.
2. Kerjakan perubahan; satu commit untuk satu task.
3. Format pesan commit: `#<issue> | @<user> | type(scope): pesan <emoji>`, contoh:
   `#15 | @hendisantika | feat(settings): add free-text place search with elevation and timezone 🔎📍🗺️⛰️`

## Sumber data & kredit

- Waktu shalat, ephemeris, kalender hijriah, hilal, dan gerhana: library PERSIS TIMES (Dewan Hisab dan Rukyat PP Persatuan Islam) lewat [`@persislabs/persis-times`](https://github.com/PersisLabs/falak-libs)
- Desain fitur awal: [Horison/Hijriah](https://github.com/hendisantika/hijriah) oleh [MDMunir](https://github.com/mdmunir)
- Pencarian tempat: [Photon](https://photon.komoot.io) oleh Komoot, data © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright)
- Ketinggian tempat: [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api)
- Tekstur bumi pada peta: dibawa dari project Horison/Hijriah

## Lisensi

Dirilis di bawah [lisensi MIT](LICENSE). Utilitas waktu, data lokasi, dan shader peta di `src/lib/astro/` berasal dari [Horison/Hijriah](https://github.com/hendisantika/hijriah) karya [MDMunir](https://github.com/mdmunir); hak cipta kode asli tetap milik penulisnya.
