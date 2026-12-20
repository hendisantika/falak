import type {Metadata} from "next";
import Link from "next/link";

import {MENU_ICONS} from "@/components/menu-icons";
import {Crescent, KhatamStar, OrnamentRule} from "@/components/ornaments";
import {LoginLink} from "@/components/public-shell";
import {MENU} from "@/lib/menu";

import {LandingPrayerTimes} from "./landing-prayer-times";
import {LoginNotice} from "./login-notice";

export const metadata: Metadata = {
  title: {absolute: "PERSIS Times DHR PERSIS — Hisab & Rukyat: waktu shalat, hilal, gerhana, kalender Hijriah"},
  description:
    "Aplikasi ilmu falak: waktu shalat, arah kiblat, posisi Matahari & Bulan, hilal, gerhana, kalender Hijriah, dan perbandingan kriteria awal bulan, selaras dengan PERSIS Times.",
};

const HIGHLIGHTS = [
  {
    title: "Selaras dengan PERSIS Times",
    body: "Hitungan memakai library @persislabs/persis-times, sehingga angkanya sama dengan times2.persis.or.id.",
  },
  {
    title: "Banyak kriteria awal bulan",
    body: "MABIMS (PERSIS), KHGT/Turki, Wujudul Hilal, dan Ummul Qura, bisa dibandingkan berdampingan.",
  },
  {
    title: "Lokasi Anda sendiri",
    body: "Atur kota atau koordinat, ketinggian, dan zona waktu; semua hitungan menyesuaikan.",
  },
  {
    title: "Siap diolah",
    body: "Tabel hasil bisa diunduh sebagai CSV atau Excel, dan diagram sebagai gambar PNG.",
  },
];

export default function LandingPage() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-malam text-white">
        <div aria-hidden className="pattern-khatam absolute inset-0 -z-10 opacity-[0.14]" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgba(230,207,148,0.22),transparent_55%)]"
        />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:px-6 md:pb-12 md:pt-24">
          <div className="grid gap-6">
            <p className="justify-self-start leading-tight text-kuningan-muda">
              <span className="block text-2xl font-bold tracking-wide">PERSIS Times</span>
              <span className="block text-sm font-semibold uppercase tracking-[0.25em] text-kuningan-muda/80">DHR PERSIS</span>
            </p>
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
              Hisab &amp; rukyat <span className="text-kuningan-muda">dalam satu aplikasi</span>
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-white/80">
              Waktu shalat, arah kiblat, hilal awal bulan, gerhana, hingga kalender Hijriah untuk lokasi Anda, dihitung
              dengan metode yang sama seperti PERSIS Times.
            </p>
            <LoginNotice />
            <div className="flex flex-wrap items-center gap-3">
              <LoginLink />
              <a className="inline-flex h-11 items-center rounded-full px-5 text-sm font-medium text-white/85 ring-1 ring-white/25 hover:bg-white/10" href="#fitur">
                Lihat fitur
              </a>
            </div>
            <p className="text-xs text-white/55">
              Gratis. Kami hanya menyimpan nama, email, dan foto profil Google Anda.{" "}
              <Link className="underline" href="/privasi">
                Kebijakan privasi
              </Link>
            </p>
          </div>

          <div aria-hidden className="relative mx-auto hidden aspect-square w-full max-w-sm md:block">
            <div className="absolute inset-6 rounded-full ring-1 ring-kuningan/30" />
            <div className="absolute inset-16 rounded-full ring-1 ring-kuningan/20" />
            <KhatamStar className="absolute inset-0 m-auto size-3/4 text-kuningan/25" />
            <Crescent className="absolute inset-0 m-auto size-1/2 text-kuningan-muda" />
          </div>
        </div>
        <LandingPrayerTimes />
      </section>

      {/* Fitur */}
      <section className="mx-auto max-w-6xl scroll-mt-20 px-4 py-16 md:px-6" id="fitur">
        <div className="mb-8 max-w-2xl">
          <h2 className="font-arabic text-3xl font-bold text-malam">Fitur</h2>
          <OrnamentRule className="mt-2 max-w-48" />
          <p className="mt-3 text-muted">{MENU.length} alat hitung ilmu falak, dari kebutuhan ibadah harian sampai data astronomi.</p>
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MENU.map((m) => {
            const Icon = MENU_ICONS[m.icon];
            return (
              <li key={m.href} className="flex gap-3 rounded-2xl bg-surface p-4 shadow-sm ring-1 ring-separator">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-zamrud/10 text-zamrud">
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block font-semibold">{m.label}</span>
                  <span className="block text-sm leading-snug text-muted">{m.description}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Keunggulan */}
      <section className="border-y border-separator bg-surface/60">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-2 lg:grid-cols-4 md:px-6">
          {HIGHLIGHTS.map((h) => (
            <div key={h.title}>
              <KhatamStar className="mb-3 size-6 text-kuningan" />
              <h3 className="font-semibold">{h.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{h.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Ajakan */}
      <section className="mx-auto max-w-3xl px-4 py-16 text-center md:px-6">
        <h2 className="font-arabic text-3xl font-bold text-malam">Mulai sekarang</h2>
        <OrnamentRule className="mx-auto mt-2 max-w-48" />
        <p className="mx-auto mt-4 max-w-xl text-muted">
          Masuk dengan akun Google untuk membuka dashboard dan semua fitur. Tidak perlu membuat kata sandi baru.
        </p>
        <div className="mt-6 flex justify-center">
          <LoginLink variant="outline" />
        </div>
      </section>
    </>
  );
}
