"use client";

import {Spinner} from "@heroui/react";
import {Suspense} from "react";
import type {ReactNode} from "react";

import {useSettings} from "@/lib/settings";

export function Loading() {
  return (
    <div className="flex min-h-64 items-center justify-center">
      <Spinner />
    </div>
  );
}

/**
 * Konten aplikasi bergantung pada localStorage, Date lokal, dan WebGL.
 * Setting dibaca di useEffect, sehingga `ready` baru bernilai true di browser:
 * server (dan render pertama di client) hanya menampilkan fallback.
 *
 * Dipakai di dalam masing-masing page (bukan di layout) supaya segmen page
 * tetap dirender dan validasi instant navigation Next.js berjalan.
 */
export function BrowserOnly({children, fallback = <Loading />}: {children: ReactNode; fallback?: ReactNode}) {
  const {ready} = useSettings();
  return ready ? children : fallback;
}

/**
 * Pembungkus standar konten page: Suspense (untuk useSearchParams/useParams)
 * + BrowserOnly.
 */
export function ClientView({children}: {children: ReactNode}) {
  return (
    <Suspense fallback={<Loading />}>
      <BrowserOnly>{children}</BrowserOnly>
    </Suspense>
  );
}
