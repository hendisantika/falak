"use client";

/**
 * Tema tampilan. Disimpan di localStorage (`falak/theme`) dan dipasang sebagai `data-theme` di <html>.
 * `THEME_INIT_SCRIPT` dijalankan di <head> sebelum render agar tidak ada kedipan tema bawaan.
 */
import {useCallback, useEffect, useState} from "react";

export type ThemeId = "falak" | "persis" | "dark";

export const THEMES: {id: ThemeId; label: string; description: string; swatches: string[]}[] = [
  {id: "falak", label: "Falak", description: "Bawaan: sidebar langit malam, aksen zamrud & kuningan.", swatches: ["#13223a", "#0e6b57", "#c29a45", "#f2f5f2"]},
  {
    id: "persis",
    label: "PERSIS Times",
    description: "Seperti times.persis.or.id: hijau PERSIS & emas, sidebar terang, huruf Poppins.",
    swatches: ["#0f3d22", "#1e6b3a", "#d9a83a", "#eef2ef"],
  },
  {
    id: "dark",
    label: "Gelap",
    description: "Latar gelap untuk malam hari atau ruang redup; nyaman saat rukyat dan hemat baterai layar OLED.",
    swatches: ["#070d18", "#121c2b", "#2bb594", "#d4ae5c"],
  },
];

export const DEFAULT_THEME: ThemeId = "falak";
const STORAGE_KEY = "falak/theme";
const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);

/** Skrip inline (tanpa dependensi) untuk <head>: pasang tema tersimpan sebelum halaman dilukis. */
export const THEME_INIT_SCRIPT = `try{var t=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)}));if(${JSON.stringify(
  THEMES.map((t) => t.id),
)}.indexOf(t)>0)document.documentElement.dataset.theme=t}catch(e){}`;

function apply(theme: ThemeId) {
  if (theme === DEFAULT_THEME) {
    delete document.documentElement.dataset.theme;
  } else {
    document.documentElement.dataset.theme = theme;
  }
}

function read(): ThemeId {
  try {
    const v = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    return isTheme(v) ? v : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** Tema aktif + setter (langsung dipasang & disimpan; ikut berubah bila diganti di tab lain). */
export function useTheme(): [ThemeId, (t: ThemeId) => void] {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(read());
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) {
        const t = read();
        apply(t);
        setTheme(t);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const change = useCallback((t: ThemeId) => {
    apply(t);
    setTheme(t);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    } catch {
      // storage tidak tersedia: tema tetap berlaku sampai halaman dimuat ulang
    }
  }, []);

  return [theme, change];
}
