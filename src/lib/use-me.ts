"use client";

import {useEffect, useState} from "react";

export type Me = {enabled: boolean; user: {name: string; email: string; picture: string} | null; admin: boolean};

/** Satu permintaan /api/auth/me per muat halaman, dipakai bersama menu akun & sidebar. */
let pending: Promise<Me | null> | null = null;

function loadMe(): Promise<Me | null> {
  pending ??= fetch("/api/auth/me", {cache: "no-store"})
    .then((r) => (r.ok ? (r.json() as Promise<Me>) : null))
    .catch(() => null);
  return pending;
}

/** Lupakan data akun (mis. setelah logout) agar komponen berikutnya memuat ulang. */
export function resetMe() {
  pending = null;
}

export function useMe(): Me | null {
  const [me, setMe] = useState<Me | null>(null);
  useEffect(() => {
    let alive = true;
    void loadMe().then((data) => alive && setMe(data));
    return () => {
      alive = false;
    };
  }, []);
  return me;
}
