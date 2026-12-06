import type {Metadata} from "next";
import Link from "next/link";
import type {ReactNode} from "react";

import {AppVersion} from "@/components/app-version";
import {PageHeader, Panel} from "@/components/ui";
import pkg from "../../../../package.json" with {type: "json"};

export const metadata: Metadata = {
  title: "Tentang Aplikasi",
  description:
    "Tentang PERSIS Times DHR PERSIS: aplikasi hisab & rukyat Dewan Hisab dan Rukyat PP PERSIS, pengembang, library yang dipakai, dan sumber data.",
};

const CONTACT = "hendisantika@gmail.com";
const REPO = "https://github.com/hendisantika/falak";

function Section({id, title, children}: {id: string; title: string; children: ReactNode}) {
  return (
    <section className="scroll-mt-20" id={id}>
      <Panel title={title}>
        <div className="grid gap-2 text-sm leading-relaxed [&_li]:ml-5 [&_li]:list-disc">{children}</div>
      </Panel>
    </section>
  );
}

function A({href, children}: {href: string; children: ReactNode}) {
  return (
    <a className="font-medium text-zamrud underline" href={href} rel="noopener noreferrer" target="_blank">
      {children}
    </a>
  );
}

const FEATURES = [
  "Jadwal shalat harian & bulanan (Masehi/Hijriah) dengan metode dan ihtiyath PERSIS, plus adzan otomatis",
  "Kalender Hijriah (Almanak), kalender Masehi dengan libur nasional, konversi tanggal, dan Julian Day",
  "Perbandingan kriteria awal bulan: IR MABIMS (PERSIS), Turki/KHGT, Wujudul Hilal, Ummul Qura",
  "Hisab hilal: data per lokasi & se-Indonesia, peta dan kurva visibilitas, kurva Kastner",
  "Gerhana Matahari & Bulan: waktu kontak, peta bayangan/visibilitas, animasi, ekspor GIF/PDF",
  "Arah kiblat, peta kiblat, bayangan & rashdul kiblat (Matahari dan Bulan), Jarak Safar",
  "Posisi Matahari & Bulan real time, Data Ephemeris, Bola Langit 3D, dan kalkulator scientific",
  "Setiap tabel bisa diunduh sebagai CSV/Excel (dan TXT untuk laporan)",
];

type Lib = {name: string; purpose: string; license: string; url: string};

const deps = pkg.dependencies as Record<string, string>;
const devDeps = pkg.devDependencies as Record<string, string>;

const RUNTIME_LIBS: Lib[] = [
  {name: "@persislabs/persis-times", purpose: "Semua perhitungan astronomi: waktu shalat, ephemeris, hilal, kalender, gerhana, kiblat", license: "MIT", url: "https://github.com/PersisLabs/falak-libs"},
  {name: "next", purpose: "Framework web (App Router, Cache Components)", license: "MIT", url: "https://nextjs.org"},
  {name: "react", purpose: "Library antarmuka", license: "MIT", url: "https://react.dev"},
  {name: "@heroui/react", purpose: "Komponen UI", license: "Apache-2.0", url: "https://heroui.com"},
  {name: "@gravity-ui/icons", purpose: "Ikon", license: "MIT", url: "https://gravity-ui.com/icons"},
  {name: "three", purpose: "Grafik 3D & shader: Bola Langit, peta hilal dan gerhana", license: "MIT", url: "https://threejs.org"},
  {name: "leaflet", purpose: "Peta interaktif (kiblat, Jarak Safar)", license: "BSD-2-Clause", url: "https://leafletjs.com"},
  {name: "moment", purpose: "Format tanggal berbahasa Indonesia", license: "MIT", url: "https://momentjs.com"},
  {name: "jspdf", purpose: "Ekspor peta ke PDF", license: "MIT", url: "https://github.com/parallax/jsPDF"},
  {name: "omggif", purpose: "Ekspor animasi gerhana ke GIF", license: "MIT", url: "https://github.com/deanm/omggif"},
  {name: "write-excel-file", purpose: "Unduhan Excel (.xlsx)", license: "MIT", url: "https://gitlab.com/catamphetamine/write-excel-file"},
  {name: "iron-session", purpose: "Sesi login terenkripsi (cookie)", license: "MIT", url: "https://github.com/vvo/iron-session"},
  {name: "postgres", purpose: "Driver database Postgres (akun & statistik)", license: "Unlicense", url: "https://github.com/porsager/postgres"},
  {name: "@vercel/analytics", purpose: "Statistik kunjungan anonim", license: "MIT", url: "https://vercel.com/docs/analytics"},
];

const DEV_LIBS: Lib[] = [
  {name: "typescript", purpose: "Bahasa pemrograman bertipe", license: "Apache-2.0", url: "https://www.typescriptlang.org"},
  {name: "tailwindcss", purpose: "Utilitas CSS", license: "MIT", url: "https://tailwindcss.com"},
  {name: "@playwright/test", purpose: "Tes end-to-end di browser", license: "Apache-2.0", url: "https://playwright.dev"},
  {name: "eslint", purpose: "Pemeriksa kualitas kode", license: "MIT", url: "https://eslint.org"},
];

function LibTable({libs, versions}: {libs: Lib[]; versions: Record<string, string>}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="text-left text-muted">
            <th className="py-2 pr-3 font-medium">Library</th>
            <th className="py-2 pr-3 font-medium">Versi</th>
            <th className="py-2 pr-3 font-medium">Kegunaan</th>
            <th className="py-2 font-medium">Lisensi</th>
          </tr>
        </thead>
        <tbody>
          {libs.map((l) => (
            <tr key={l.name} className="border-t border-separator align-top">
              <td className="py-1.5 pr-3">
                <A href={l.url}>{l.name}</A>
              </td>
              <td className="py-1.5 pr-3 font-mono text-xs tabular-nums">{(versions[l.name] ?? "").replace(/^\^/, "")}</td>
              <td className="py-1.5 pr-3">{l.purpose}</td>
              <td className="py-1.5">{l.license}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function TentangPage() {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 px-4 py-8 md:px-0">
      <PageHeader title="Tentang Aplikasi" />

      <nav aria-label="Daftar isi" className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <a className="underline" href="#aplikasi">Aplikasi</a>
        <a className="underline" href="#metode">Metode</a>
        <a className="underline" href="#pengembang">Pengembang</a>
        <a className="underline" href="#library">Library</a>
        <a className="underline" href="#data">Sumber data</a>
        <a className="underline" href="#lisensi">Lisensi</a>
      </nav>

      <Section id="aplikasi" title="PERSIS Times · DHR PERSIS">
        <p>
          <strong>PERSIS Times</strong> adalah aplikasi web hisab &amp; rukyat dari Dewan Hisab dan Rukyat (DHR) Pimpinan Pusat
          Persatuan Islam (PERSIS). Aplikasi ini membantu umat menghitung waktu ibadah dan data astronomi Islam langsung dari
          browser, sesuai lokasi dan kriteria yang dipilih.
        </p>
        <ul>
          {FEATURES.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        <p>
          Semua perhitungan berjalan di perangkat Anda. Pengaturan (lokasi, metode, kriteria) disimpan di browser dan bisa
          diisi otomatis dari lokasi perangkat.
        </p>
        <p className="text-muted">
          Versi: <AppVersion /> · Alamat: times.persis.or.id
        </p>
      </Section>

      <Section id="metode" title="Metode & kriteria bawaan">
        <ul>
          <li>
            Waktu shalat: metode <strong>Persatuan Islam</strong> (Subuh −20°, Isya −18°), ihtiyath Subuh +2, Syuruq −2,
            Zuhur/Asar/Magrib/Isya +2 menit. Hasilnya diuji sama dengan aplikasi PERSIS Times sebelumnya (
            <A href="https://times2.persis.or.id">times2.persis.or.id</A>).
          </li>
          <li>
            Kalender Hijriah: <strong>IR MABIMS (PERSIS)</strong>, yaitu tinggi hilal ≥ 3° dan elongasi ≥ 6,4°. Kriteria lain
            (Wujudul Hilal, Turki/KHGT, Ummul Qura) bisa dipilih di Pengaturan.
          </li>
          <li>
            Perhitungan memakai library PERSIS TIMES dengan koreksi ΔT (NASA &amp; IERS) agar akurat untuk tanggal lampau
            maupun mendatang.
          </li>
        </ul>
        <p className="text-muted">
          Hasil hisab adalah alat bantu. Penetapan awal bulan resmi tetap mengikuti keputusan DHR PP PERSIS.
        </p>
      </Section>

      <Section id="pengembang" title="Pengembang">
        <ul>
          <li>
            <strong>Dewan Hisab dan Rukyat (DHR) PP PERSIS</strong>: pemilik metode, kriteria, dan library perhitungan PERSIS
            TIMES. <A href="https://persis.or.id">persis.or.id</A>
          </li>
          <li>
            <strong>Abusabda</strong>: Anggota DHR PP PERSIS dan pembuat library PERSIS Times versi Dart (
            <code>persis_times</code>), sumber semua port library termasuk yang dipakai aplikasi ini.{" "}
            <A href="https://github.com/abusabda">GitHub</A>
          </li>
          <li>
            <strong>PERSIS Labs</strong>: pengembangan library <code>@persislabs/persis-times</code> dan port ke berbagai bahasa.{" "}
            <A href="https://s.id/persislabs">s.id/persislabs</A>
          </li>
          <li>
            <strong>Hendi Santika</strong>: pengembang aplikasi web ini. <A href="https://github.com/hendisantika">GitHub</A> ·{" "}
            <A href="https://s.id/hendisantika">s.id/hendisantika</A> · Telegram{" "}
            <A href="https://t.me/hendisantika34">@hendisantika34</A>
          </li>
          <li>
            Desain fitur awal dari <A href="https://github.com/hendisantika/hijriah">Horison/Hijriah</A> karya{" "}
            <A href="https://github.com/mdmunir">MDMunir</A>.
          </li>
        </ul>
        <p>
          Saran, laporan bug, atau pertanyaan: <a className="font-medium text-zamrud underline" href={`mailto:${CONTACT}`}>{CONTACT}</a>{" "}
          atau buka issue di <A href={`${REPO}/issues`}>GitHub</A>. Kode sumber terbuka di <A href={REPO}>{REPO.replace("https://", "")}</A>.
        </p>
      </Section>

      <Section id="library" title="Library yang dipakai">
        <LibTable libs={RUNTIME_LIBS} versions={deps} />
        <p className="mt-2 font-medium">Alat pengembangan</p>
        <LibTable libs={DEV_LIBS} versions={devDeps} />
        <p className="text-muted">
          Juga: font Geist, Poppins, dan Amiri (Google Fonts, SIL Open Font License), Bun sebagai package manager, serta Vercel
          untuk hosting.
        </p>
      </Section>

      <Section id="data" title="Sumber data & layanan">
        <ul>
          <li>
            Peta jalan &amp; pencarian tempat: <A href="https://www.openstreetmap.org/copyright">© kontributor OpenStreetMap</A>{" "}
            lewat <A href="https://photon.komoot.io">Photon (Komoot)</A>
          </li>
          <li>Citra satelit: Esri, Maxar, Earthstar Geographics</li>
          <li>
            Ketinggian tempat: <A href="https://open-meteo.com/en/docs/elevation-api">Open-Meteo Elevation API</A>
          </li>
          <li>Hari libur nasional & cuti bersama: SKB 3 Menteri</li>
          <li>Rekaman adzan: diambil dari aplikasi PERSIS</li>
          <li>Login: akun Google (OAuth); data akun disimpan di Postgres (Neon)</li>
        </ul>
        <p>
          Data apa saja yang disimpan dijelaskan di{" "}
          <Link className="font-medium text-zamrud underline" href="/privasi">
            Kebijakan Privasi &amp; Syarat Layanan
          </Link>
          .
        </p>
      </Section>

      <Section id="lisensi" title="Lisensi">
        <p>
          Kode aplikasi dirilis di bawah <A href={`${REPO}/blob/main/LICENSE`}>lisensi MIT</A>. Sebagian utilitas, data lokasi,
          dan shader peta berasal dari Horison/Hijriah; hak cipta kode asli tetap milik penulisnya. Metode dan kriteria hisab
          adalah milik DHR PP PERSIS.
        </p>
      </Section>
    </div>
  );
}
