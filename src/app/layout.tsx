import {Analytics} from "@vercel/analytics/next";
import type {Metadata} from "next";
import {Amiri, Geist, Geist_Mono} from "next/font/google";

import {AppShell} from "@/components/app-shell";
import {SettingsProvider} from "@/lib/settings";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Naskh klasik untuk teks Arab, angka Hijriah, dan judul. */
const amiri = Amiri({
  variable: "--font-amiri",
  subsets: ["arabic", "latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Falak",
    template: "%s | Falak",
  },
  description:
    "Falak — waktu shalat, posisi matahari & bulan, hilal, gerhana matahari, dan kalender Hijriah.",
};

export default function RootLayout({children}: LayoutProps<"/">) {
  return (
    <html
      className={`${geistSans.variable} ${geistMono.variable} ${amiri.variable} h-full antialiased`}
      lang="id"
    >
      <body className="pattern-khatam-faint min-h-full bg-background text-foreground">
        <SettingsProvider>
          <AppShell>{children}</AppShell>
        </SettingsProvider>
        <Analytics />
      </body>
    </html>
  );
}
