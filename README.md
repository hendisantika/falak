# Falak

Aplikasi web hisab & rukyat: waktu shalat, kalender Hijriah, posisi matahari & bulan, hilal, dan gerhana matahari. Semua perhitungan dilakukan langsung di browser berdasarkan lokasi dan kriteria yang dipilih pengguna.

**Live:** https://falak.persis.or.id

Falak adalah penulisan ulang (rewrite) [Horison/Hijriah](https://github.com/hendisantika/hijriah) karya [MDMunir](https://github.com/mdmunir) dari Nuxt 2 + AdminLTE ke Next.js + HeroUI. Library perhitungan astronominya dipertahankan dan diporting apa adanya.

![Beranda Falak: tanggal Hijriah hari ini, jadwal shalat, dan kalender Hijriah](docs/screenshots/beranda.png)

## Tangkapan layar

| | |
|---|---|
| ![Kalender Hijriah 1447 H](docs/screenshots/kalender.png) | ![Jadwal shalat satu bulan](docs/screenshots/waktu-shalat.png) |
| **Kalender Hijriah** (`/calendar`) | **Waktu shalat** (`/shalat`) |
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
| `/` | Tanggal Hijriah hari ini, jadwal shalat hari ini (waktu berikutnya ditandai), dan kalender Hijriah bulan berjalan |
| `/shalat` | Jadwal shalat satu bulan (Subuh, Syuruq, Duha, Zuhur, Asar, Magrib, Isya, Akhir Isya), bisa diunduh sebagai CSV/TXT |
| `/calendar` | Kalender Hijriah 12 bulan dalam satu tahun, dengan pasaran Jawa dan keterangan konjungsi/hilal |
| `/hilal` | Fase bulan (konjungsi, kuarter, purnama) per tahun Hijriah |
| `/hilal/[tahun-bulan]` | Data hilal lokal, tabel hilal seluruh kota di Indonesia, dan peta ketinggian hilal (WebGL) |
| `/solar-eclipse` | Daftar gerhana matahari per dekade (1900–2100) |
| `/solar-eclipse/[tanggal]` | Elemen Besselian dan peta animasi bayangan gerhana (globe, Mercator, azimuthal), bisa diekspor ke GIF |
| `/sun`, `/moon` | Ephemeris matahari/bulan untuk rentang waktu dan interval tertentu |
| `/polynom` | Polinomial posisi matahari/bulan beserta errornya |
| `/calc` | Kalkulator Julian Day, ΔT, nutasi, obliquity, equation of time, dan GST |
| `/setting` | Lokasi, metode & ihtiyath waktu shalat, dan kriteria hilal |

Waktu shalat dihitung dengan [`@persislabs/persis-times`](https://github.com/PersisLabs/falak-libs/tree/main/packages/persis-times), port library PERSIS TIMES (Dewan Hisab dan Rukyat PP Persatuan Islam). Dengan pengaturan bawaan (metode Persatuan Islam, ihtiyath Subuh +2, Syuruq −2, Zuhur/Asar/Magrib/Isya +2, tanpa koreksi elevasi) hasilnya identik dengan [times.persis.or.id](https://times.persis.or.id); diuji terhadap jadwal bulanan Desember 2026 untuk Jakarta, Banda Aceh, Makassar, dan Jayapura (992/992 waktu sama).

Pengaturan disimpan di `localStorage` browser (tanpa akun) dan tersinkron antar tab. Lokasi bisa dipilih dari daftar kota/kabupaten bawaan atau dicari bebas sampai tingkat desa/kecamatan, misalnya "Bojongsoang"; ketinggian dan timezone terisi otomatis.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, Cache Components) + React 19 + TypeScript
- [HeroUI v3](https://heroui.com) + Tailwind CSS 4
- [@persislabs/persis-times](https://www.npmjs.com/package/@persislabs/persis-times) untuk waktu shalat
- [astronomia](https://github.com/commenthol/astronomia) (VSOP87, ELP/MPP02) untuk posisi matahari & bulan, hilal, dan gerhana
- [three.js](https://threejs.org) + shader GLSL untuk peta hilal dan gerhana
- [Moment.js](https://momentjs.com) (locale `id`) untuk format tanggal
- Font Geist (teks) dan Amiri (teks Arab & judul)
- [Bun](https://bun.sh) sebagai package manager
- Vercel (hosting + Web Analytics)

## Menjalankan secara lokal

Butuh [Bun](https://bun.sh) 1.3 atau lebih baru.

```bash
bun install      # pasang dependency
bun dev          # server development di http://localhost:3000
bun run lint     # ESLint
bun run build    # build production (termasuk type check)
bun start        # jalankan hasil build
```

## Struktur folder

```
src/
├── app/                    # route Next.js (page.tsx tipis + *-view.tsx client component)
│   ├── hilal/[month]/      # tab hilal lokal, /id (Indonesia), /map (peta)
│   └── solar-eclipse/[date]/  # tab info & /map (animasi)
├── components/
│   ├── app-shell.tsx       # sidebar, navbar, modal pengaturan
│   ├── shader-map.tsx      # peta bumi three.js (hilal & gerhana)
│   ├── ornaments.tsx       # ornamen geometri Islami (SVG)
│   ├── settings/           # form lokasi, waktu shalat, kriteria hilal
│   └── ui.tsx              # komponen form & panel bersama
└── lib/
    ├── astro/              # library perhitungan (port dari hijriah)
    │   ├── horison.js      # obliquity, nutasi, ΔT, GST, transformasi koordinat
    │   ├── position.js     # posisi & polinomial matahari/bulan
    │   ├── hijriyah.js     # hilal, kriteria, kalender Hijriah
    │   ├── solar-eclipse.js# elemen Besselian gerhana matahari
    │   ├── time.js         # konversi Julian Day & format angka
    │   └── location.js, global-location.js, timezone.js  # data kota & zona waktu
    ├── geocode.ts          # pencarian tempat, ketinggian, timezone
    ├── prayer.ts           # waktu shalat (persis-times)
    ├── prayer-options.ts   # label, urutan, dan pilihan metode waktu shalat
    └── settings.tsx        # context pengaturan (localStorage)
```

Semua konten halaman dirender di browser (`<ClientView>` / `<BrowserOnly>`), karena bergantung pada pengaturan di `localStorage`, jam lokal, dan WebGL.

## Deploy

Repo ini terhubung ke project Vercel `falak`. Setiap push ke `main` otomatis di-deploy ke production (https://falak.persis.or.id); push ke branch lain menghasilkan Preview Deployment. DNS domain dikelola di Cloudflare (CNAME `falak` ke Vercel, mode DNS only).

## Alur kontribusi

1. Buat GitHub issue terlebih dahulu.
2. Kerjakan perubahan; satu commit untuk satu task.
3. Format pesan commit: `#<issue> | @<user> | type(scope): pesan <emoji>`, contoh:
   `#15 | @hendisantika | feat(settings): add free-text place search with elevation and timezone 🔎📍🗺️⛰️`

## Sumber data & kredit

- Waktu shalat: library PERSIS TIMES (Dewan Hisab dan Rukyat PP Persatuan Islam) lewat [`@persislabs/persis-times`](https://github.com/PersisLabs/falak-libs)
- Algoritma dan library perhitungan lainnya: [Horison/Hijriah](https://github.com/hendisantika/hijriah) oleh [MDMunir](https://github.com/mdmunir)
- Posisi benda langit: [astronomia](https://github.com/commenthol/astronomia) (berdasarkan *Astronomical Algorithms*, Jean Meeus)
- Pencarian tempat: [Photon](https://photon.komoot.io) oleh Komoot, data © kontributor [OpenStreetMap](https://www.openstreetmap.org/copyright)
- Ketinggian tempat: [Open-Meteo Elevation API](https://open-meteo.com/en/docs/elevation-api)
- Tekstur bumi pada peta: dibawa dari project Horison/Hijriah

## Lisensi

Dirilis di bawah [lisensi MIT](LICENSE). Library perhitungan di `src/lib/astro/` merupakan port dari [Horison/Hijriah](https://github.com/hendisantika/hijriah) karya [MDMunir](https://github.com/mdmunir); hak cipta kode asli tetap milik penulisnya.
