"use client";

import {createContext, useCallback, useContext, useEffect, useMemo, useState} from "react";
import type {ReactNode} from "react";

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
};

export type PrayerSetting = {
  alt_subuh: number;
  alt_isya: number;
  alt_dhuha: number;
  /** 1 = Jumhur, 2 = Hanafi */
  alt_ashar: number;
  subuh: number;
  terbit: number;
  dhuha: number;
  dzuhur: number;
  ashar: number;
  maghrib: number;
  isya: number;
};

export type AltMethod = "g" | "t" | "a" | "au" | "al";
export type ElongationMethod = "g" | "t";

export type CriteriaSetting = {
  alt: number;
  elongation: number;
  age: number;
  method_alt: AltMethod;
  method_elongation: ElongationMethod;
};

export type Settings = {
  location: LocationSetting;
  prayer: PrayerSetting;
  criteria: CriteriaSetting;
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
    alt_subuh: -20,
    alt_isya: -18,
    alt_dhuha: 4.5,
    alt_ashar: 1,
    subuh: 2,
    terbit: -2,
    dhuha: 2,
    dzuhur: 2,
    ashar: 2,
    maghrib: 2,
    isya: 2,
  },
  criteria: {
    alt: 2,
    elongation: 3,
    age: 8,
    method_alt: "a",
    method_elongation: "g",
  },
};

const STORAGE_PREFIX = "falak/";
const KEYS: SettingKey[] = ["location", "prayer", "criteria"];

function readStorage<K extends SettingKey>(key: K): Settings[K] {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + key);
    if (raw) {
      return {...DEFAULT_SETTINGS[key], ...JSON.parse(raw)};
    }
  } catch {
    // abaikan storage yang rusak / tidak tersedia
  }
  return {...DEFAULT_SETTINGS[key]};
}

function readAll(): Settings {
  return {
    location: readStorage("location"),
    prayer: readStorage("prayer"),
    criteria: readStorage("criteria"),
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
