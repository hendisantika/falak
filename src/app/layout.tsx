import {Analytics} from "@vercel/analytics/next";
import type {Metadata} from "next";
import {Amiri, Geist, Geist_Mono, Poppins} from "next/font/google";

import {SettingsProvider} from "@/lib/settings";
import {SERVER_THEME, THEME_INIT_SCRIPT} from "@/lib/theme";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Huruf tema "PERSIS Times" (tema bawaan), jadi di-preload. */
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  preload: true,
});

/** Naskh klasik untuk teks Arab, angka Hijriah, dan judul. */
const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "PERSIS Times",
    template: "%s | PERSIS Times",
  },
  description:
    "PERSIS Times DHR PERSIS — waktu shalat, posisi matahari & bulan, hilal, gerhana matahari, dan kalender Hijriah.",
};

export default function RootLayout({children}: LayoutProps<"/">) {
  return (
    <html
      suppressHydrationWarning
      data-theme={SERVER_THEME}
      className={`${geistSans.variable} ${geistMono.variable} ${amiri.variable} ${poppins.variable} h-full antialiased`}
      lang="id"
    >
      <head>
        {/* Pasang tema tersimpan sebelum render (data-theme di <html>) agar tidak berkedip. */}
        <script dangerouslySetInnerHTML={{__html: THEME_INIT_SCRIPT}} />
      </head>
      <body className="pattern-khatam-faint min-h-full bg-background text-foreground">
        <SettingsProvider>
          {children}
        </SettingsProvider>
        {process.env.VERCEL_ANALYTICS === "1" && <Analytics />}
      </body>
    </html>
  );
}
