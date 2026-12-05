"use client";

/**
 * Tema tampilan. Pilihan disimpan di localStorage (`falak/theme`); tema yang berlaku dipasang sebagai `data-theme` di
 * <html>. "Otomatis" mengikuti mode terang/gelap perangkat: PERSIS Times saat terang, Gelap saat gelap.
 * `THEME_INIT_SCRIPT` dijalankan di <head> sebelum render agar tidak ada kedipan tema bawaan.
 */
import {useCallback, useEffect, useState} from "react";

/** Tema yang benar-benar dipasang di `data-theme`. */
export type AppliedTheme = "falak" | "persis" | "dark";
/** Pilihan pengguna: tema tetap atau "auto". */
export type ThemeId = AppliedTheme | "auto";

export const THEMES: {id: ThemeId; label: string; description: string; swatches: string[]}[] = [
  {
    id: "persis",
    label: "PERSIS Times",
    description: "Bawaan, seperti times2.persis.or.id: hijau PERSIS & emas, sidebar terang, huruf Poppins.",
    swatches: ["#0f3d22", "#1e6b3a", "#d9a83a", "#eef2ef"],
  },
  {
    id: "auto",
    label: "Otomatis",
    description: "Ikuti mode perangkat: PERSIS Times saat mode terang, Gelap saat mode gelap.",
    swatches: ["#0f3d22", "#d9a83a", "#070d18", "#2bb594"],
  },
  {id: "falak", label: "Falak", description: "Sidebar langit malam, aksen zamrud & kuningan.", swatches: ["#13223a", "#0e6b57", "#c29a45", "#f2f5f2"]},
  {
    id: "dark",
    label: "Gelap",
    description: "Latar gelap untuk malam hari atau ruang redup; nyaman saat rukyat dan hemat baterai layar OLED.",
    swatches: ["#070d18", "#121c2b", "#2bb594", "#d4ae5c"],
  },
];

export const DEFAULT_THEME: ThemeId = "persis";
/** Tema yang dirender server (sebelum skrip <head> membaca pilihan tersimpan). */
export const SERVER_THEME: AppliedTheme = "persis";
const AUTO_LIGHT: AppliedTheme = "persis";
const AUTO_DARK: AppliedTheme = "dark";
const STORAGE_KEY = "falak/theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const isTheme = (v: unknown): v is ThemeId => THEMES.some((t) => t.id === v);

/** Skrip inline (tanpa dependensi) untuk <head>: pasang tema tersimpan sebelum halaman dilukis. */
export const THEME_INIT_SCRIPT = `try{var t=${JSON.stringify(DEFAULT_THEME)};try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)}));if(${JSON.stringify(THEMES.map((t) => t.id))}.indexOf(s)>=0)t=s}catch(e){}if(t==="auto")t=matchMedia(${JSON.stringify(
  DARK_QUERY,
)}).matches?${JSON.stringify(AUTO_DARK)}:${JSON.stringify(AUTO_LIGHT)};document.documentElement.dataset.theme=t}catch(e){}`;

function resolve(theme: ThemeId): AppliedTheme {
  if (theme !== "auto") {
    return theme;
  }
  return window.matchMedia(DARK_QUERY).matches ? AUTO_DARK : AUTO_LIGHT;
}

function apply(theme: ThemeId) {
  document.documentElement.dataset.theme = resolve(theme);
}

function read(): ThemeId {
  try {
    const v = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    return isTheme(v) ? v : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** Tema pilihan + setter (langsung dipasang & disimpan; ikut berubah bila diganti di tab lain). */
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

/** Untuk tema "Otomatis": pasang ulang tema bila mode terang/gelap perangkat berganti saat halaman terbuka. */
export function useAutoThemeSync() {
  useEffect(() => {
    const mq = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      if (read() === "auto") {
        apply("auto");
      }
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
}
