"use client";

import {ArrowRight, Person} from "@gravity-ui/icons";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {Suspense} from "react";
import type {ReactNode} from "react";

import {AppVersion} from "@/components/app-version";
import {CopyrightYear} from "@/components/copyright-year";
import {KhatamStar, OrnamentRule} from "@/components/ornaments";
import {useMe} from "@/lib/use-me";

const LOGIN_CLASS = {
  solid: "bg-kuningan text-malam hover:bg-kuningan-muda",
  outline: "text-zamrud ring-1 ring-zamrud/40 hover:bg-zamrud/5",
};

function loginHref(next: string | null) {
  return next && next.startsWith("/") && !next.startsWith("//") ? `/api/auth/login?next=${encodeURIComponent(next)}` : "/api/auth/login";
}

function LoginLinkInner({variant, label}: {variant: keyof typeof LOGIN_CLASS; label: string}) {
  const next = useSearchParams().get("next");
  return <LoginAnchor href={loginHref(next)} label={label} variant={variant} />;
}

function LoginAnchor({href, variant, label}: {href: string; variant: keyof typeof LOGIN_CLASS; label: string}) {
  return (
    <a className={"inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors " + LOGIN_CLASS[variant]} href={href}>
      <GoogleMark />
      {label}
    </a>
  );
}

/** Tombol "Masuk dengan Google"; meneruskan ?next= agar kembali ke halaman yang dituju setelah login. */
export function LoginLink({variant = "solid", label = "Masuk dengan Google"}: {variant?: keyof typeof LOGIN_CLASS; label?: string}) {
  return (
    <Suspense fallback={<LoginAnchor href="/api/auth/login" label={label} variant={variant} />}>
      <LoginLinkInner label={label} variant={variant} />
    </Suspense>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden className="size-4 shrink-0" viewBox="0 0 24 24">
      <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z" fill="#4285F4" />
      <path d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" fill="#34A853" />
      <path d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6Z" fill="#FBBC05" />
      <path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6Z" fill="#EA4335" />
    </svg>
  );
}

/** Tombol kanan atas: "Masuk" untuk tamu, "Buka aplikasi" bila sudah login (mis. saat membuka /privasi). */
function HeaderAction() {
  const me = useMe();
  if (me?.user || (me && !me.enabled)) {
    return (
      <Link className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-zamrud ring-1 ring-zamrud/40 hover:bg-zamrud/5" href="/">
        Buka aplikasi
        <ArrowRight className="size-3.5" />
      </Link>
    );
  }
  return (
    <Suspense fallback={<HeaderLogin href="/api/auth/login" />}>
      <HeaderLoginWithNext />
    </Suspense>
  );
}

function HeaderLoginWithNext() {
  return <HeaderLogin href={loginHref(useSearchParams().get("next"))} />;
}

function HeaderLogin({href}: {href: string}) {
  return (
    <a className="inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-sm font-medium text-zamrud ring-1 ring-zamrud/40 hover:bg-zamrud/5" href={href}>
      <Person className="size-3.5" />
      Masuk
    </a>
  );
}

/** Kerangka halaman publik (landing & kebijakan privasi): tanpa sidebar fitur. */
export function PublicShell({children}: {children: ReactNode}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-separator bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 md:px-6">
          <Link className="flex items-center gap-2.5" href="/">
            <KhatamStar className="size-7 text-kuningan" />
            <span className="leading-tight">
              <span className="font-arabic block text-xl font-bold text-malam">فلك · Falak</span>
              <span className="block text-[11px] text-muted">Hisab &amp; rukyat</span>
            </span>
          </Link>
          <div className="ml-auto">
            <HeaderAction />
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-6 pt-10 text-xs text-muted md:px-6">
        <OrnamentRule className="mb-4" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>
            <CopyrightYear /> Falak · Dewan Hisab &amp; Rukyat (DHR){" "}
            <a className="underline" href="https://persis.or.id">
              Pimpinan Pusat PERSIS
            </a>
          </span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Link className="underline" href="/privasi">
              Kebijakan Privasi &amp; Syarat Layanan
            </Link>
            <AppVersion />
          </span>
        </div>
      </footer>
    </div>
  );
}
