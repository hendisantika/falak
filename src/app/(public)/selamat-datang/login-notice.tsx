"use client";

import {useSearchParams} from "next/navigation";
import {Suspense} from "react";

const REASONS: Record<string, string> = {
  dibatalkan: "Login dibatalkan.",
  "sesi-kedaluwarsa": "Sesi login kedaluwarsa, silakan coba lagi.",
  email: "Email akun Google Anda belum terverifikasi.",
};

function Notice() {
  const params = useSearchParams();
  const next = params.get("next");
  if (params.get("login") === "gagal") {
    const reason = REASONS[params.get("alasan") ?? ""] ?? "Login gagal, silakan coba lagi.";
    return <p className="rounded-2xl bg-red-500/15 px-4 py-3 text-sm text-red-100 ring-1 ring-red-400/40">{reason}</p>;
  }
  if (next && next !== "/") {
    return <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85 ring-1 ring-white/15">Masuk dulu untuk membuka halaman tersebut.</p>;
  }
  return null;
}

/** Pesan di hero: login gagal, atau tamu diarahkan dari halaman fitur. */
export function LoginNotice() {
  return (
    <Suspense fallback={null}>
      <Notice />
    </Suspense>
  );
}
