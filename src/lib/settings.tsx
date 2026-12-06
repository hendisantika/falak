"use client";

import {createContext, useCallback, useContext, useEffect, useMemo, useState} from "react";
import type {ReactNode} from "react";

import {DEFAULT_ADZAN} from "@/lib/adzan";
import type {AdzanSetting} from "@/lib/adzan";
import {distanceKm, locateDevice} from "@/lib/device-location";
import {DEFAULT_CRITERIA, isHijriCriteria} from "@/lib/hijri-criteria";
import type {DuhaRule, HighLatitudeRule} from "@/lib/prayer-options";
import type {HijriCriteria} from "@/lib/hijri-criteria";
import {useAutoThemeSync} from "@/lib/theme";

export type LocationSetting = {
  id: number;
  name: string;
  lat: number;
  lon: number;
  timezone: string;
  /** Offset zona waktu dalam menit (mis. 420 = UTC+7). */
  offset: number;
  /** Ketinggian tempat (meter). */
  height: number;
  /** true = lokasi diambil otomatis dari perangkat (diperbarui tiap aplikasi dibuka); false/kosong = manual. */
  auto?: boolean;
};

export type PrayerIhtiyath = {
  subuh: number;
  /** Juga dipakai untuk Duha (mengikuti PERSIS Times). */
  syuruk: number;
  zuhur: number;
  asar: number;
  /** Juga dipakai untuk Akhir Isya (mengikuti PERSIS Times). */
  magrib: number;
  isya: number;
};

export type PrayerSetting = {
  /** Nama metode bawaan PERSIS Times (mis. "Persatuan Islam") atau "custom". */
  method: string;
  /** Sudut subuh/isya untuk metode kustom (°). */
  subuhAngle: number;
  isyaAngle: number;
  /** Pakai ketinggian tempat untuk syuruq/magrib. PERSIS Times: mati secara default. */
  elevationCorrection: boolean;
  /** Definisi awal Duha. PERSIS Times: Syuruq + 15 menit. */
  duha: DuhaRule;
  /** Pengganti Subuh & Isya di lintang tinggi. PERSIS Times: tanpa pengganti. */
  highLatitude: HighLatitudeRule;
  /** Ihtiyath (menit) per waktu. */
  ihtiyath: PrayerIhtiyath;
};

export type Settings = {
  location: LocationSetting;
  prayer: PrayerSetting;
  /** Kriteria kalender Hijriah (seperti Almanak PERSIS Times). */
  criteria: HijriCriteria;
  /** Adzan otomatis saat waktu shalat tiba. */
  adzan: AdzanSetting;
};

export type SettingKey = keyof Settings;

export const DEFAULT_SETTINGS: Settings = {
  location: {
    id: 163,
    name: "Jakarta Pusat, DKI JAKARTA",
    lat: -6.170167,
    lon: 106.831,
    timezone: "Asia/Jakarta",
    offset: 420,
    height: 10,
  },
  prayer: {
    method: "Persatuan Islam",
    subuhAngle: -20,
    isyaAngle: -18,
    elevationCorrection: false,
    duha: "syuruk15",
    highLatitude: "none",
    ihtiyath: {subuh: 2, syuruk: -2, zuhur: 2, asar: 2, magrib: 2, isya: 2},
  },
  criteria: DEFAULT_CRITERIA,
  adzan: DEFAULT_ADZAN,
};

const STORAGE_PREFIX = "falak/";
const KEYS: SettingKey[] = ["location", "prayer", "criteria", "adzan"];

/**
 * Pengaturan waktu shalat versi lama (sebelum memakai @persislabs/persis-times):
 * alt_subuh/alt_isya + koreksi menit dengan nama terbit/dzuhur/ashar/maghrib.
 */
type LegacyPrayerSetting = Partial<Record<"alt_subuh" | "alt_isya" | "subuh" | "terbit" | "dzuhur" | "ashar" | "maghrib" | "isya", number>>;

function migratePrayer(stored: Record<string, unknown>): PrayerSetting {
  const defaults = DEFAULT_SETTINGS.prayer;
  if (typeof stored.method === "string") {
    return {
      ...defaults,
      ...stored,
      ihtiyath: {...defaults.ihtiyath, ...(stored.ihtiyath as Partial<PrayerIhtiyath> | undefined)},
    } as PrayerSetting;
  }
  const old = stored as LegacyPrayerSetting;
  const subuhAngle = old.alt_subuh ?? defaults.subuhAngle;
  const isyaAngle = old.alt_isya ?? defaults.isyaAngle;
  const isPersis = subuhAngle === -20 && isyaAngle === -18;
  return {
    ...defaults,
    method: isPersis ? defaults.method : "custom",
    subuhAngle,
    isyaAngle,
    ihtiyath: {
      subuh: old.subuh ?? defaults.ihtiyath.subuh,
      syuruk: old.terbit ?? defaults.ihtiyath.syuruk,
      zuhur: old.dzuhur ?? defaults.ihtiyath.zuhur,
      asar: old.ashar ?? defaults.ihtiyath.asar,
      magrib: old.maghrib ?? defaults.ihtiyath.magrib,
      isya: old.isya ?? defaults.ihtiyath.isya,
    },
  };
}

function readStorage<K extends SettingKey>(key: K): Settings[K] {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (raw) {
      const stored = JSON.parse(raw);
      if (key === "prayer") {
        return migratePrayer(stored) as Settings[K];
      }
      if (key === "criteria") {
        // Versi lama menyimpan objek kriteria kustom (alt/elongasi) → kembali ke MABIMS.
        return (isHijriCriteria(stored) ? stored : DEFAULT_CRITERIA) as Settings[K];
      }
      if (key === "adzan") {
        return {...DEFAULT_ADZAN, ...stored, voices: {...DEFAULT_ADZAN.voices, ...stored.voices}} as Settings[K];
      }
      if (key === "location") {
        const loc = {...DEFAULT_SETTINGS.location, ...stored} as LocationSetting;
        // Koordinat di luar rentang (mis. lat 95 dari versi tanpa validasi) → kembali ke lokasi bawaan.
        const valid = Math.abs(loc.lat) <= 90 && Math.abs(loc.lon) <= 180 && Number.isFinite(loc.height);
        return (valid ? loc : structuredClone(DEFAULT_SETTINGS.location)) as Settings[K];
      }
      return {...(DEFAULT_SETTINGS[key] as object), ...stored} as Settings[K];
    }
  } catch {
    // abaikan storage yang rusak / tidak tersedia
  }
  return structuredClone(DEFAULT_SETTINGS[key]);
}

function readAll(): Settings {
  return {
    location: readStorage("location"),
    prayer: readStorage("prayer"),
    criteria: readStorage("criteria"),
    adzan: readStorage("adzan"),
  };
}

type SettingsContextValue = Settings & {
  /** true setelah setting tersimpan selesai dibaca dari localStorage. */
  ready: boolean;
  save: <K extends SettingKey>(key: K, value: Settings[K]) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({children}: {children: ReactNode}) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  useAutoThemeSync();

  useEffect(() => {
    // Baca setting tersimpan setelah mount (localStorage hanya ada di browser).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(readAll());
    setReady(true);

    // Sinkron antar tab.
    function onStorage(e: StorageEvent) {
      if (e.key && KEYS.some((k) => STORAGE_PREFIX + k === e.key)) {
        setSettings(readAll());
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const save = useCallback(<K extends SettingKey>(key: K, value: Settings[K]) => {
    setSettings((prev) => ({...prev, [key]: value}));
    try {
      window.localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    } catch {
      // storage tidak tersedia
    }
  }, []);

  // Mode lokasi otomatis: perbarui dari perangkat sekali setiap aplikasi dibuka, bila sudah pindah > 1 km.
  const autoLocation = ready && settings.location.auto === true;
  useEffect(() => {
    if (!autoLocation) {
      return;
    }
    let cancelled = false;
    locateDevice()
      .then((loc) => {
        if (cancelled) {
          return;
        }
        const current = readStorage("location");
        if (current.auto && distanceKm(current, loc) > 1) {
          save("location", {...loc, auto: true});
        }
      })
      .catch(() => {
        // izin ditolak / GPS mati: tetap pakai lokasi terakhir
      });
    return () => {
      cancelled = true;
    };
  }, [autoLocation, save]);

  const value = useMemo(() => ({...settings, ready, save}), [settings, ready, save]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings harus dipakai di dalam <SettingsProvider>");
  }
  return ctx;
}
