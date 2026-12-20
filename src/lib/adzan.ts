/**
 * Katalog rekaman adzan & pemutarnya.
 *
 * Menambah muadzin: taruh file audio (MP3/OGG/M4A) di `public/adzan/`, lalu tambahkan entri ke `ADZAN_VOICES`.
 * Sesuai PERSIS, adzan Subuh sama dengan waktu lain (tanpa "ash-shalatu khairun minan naum"),
 * jadi satu rekaman dipakai untuk kelima waktu.
 * Pastikan rekaman yang ditambahkan memang boleh dipakai (izin dari pemilik/berlisensi terbuka).
 */

/** "awal" = adzan awal sebelum Subuh (seperti adzan pertama Bilal), lainnya = waktu shalat. */
export type AdzanPrayer = "awal" | "subuh" | "zuhur" | "asar" | "magrib" | "isya";

export const ADZAN_PRAYERS: AdzanPrayer[] = ["awal", "subuh", "zuhur", "asar", "magrib", "isya"];

/** Adzan awal diputar sekian menit sebelum waktu Subuh. */
export const EARLY_ADZAN_MINUTES = 90;

export const ADZAN_LABELS: Record<AdzanPrayer, string> = {
  awal: "Adzan awal",
  subuh: "Subuh",
  zuhur: "Zuhur",
  asar: "Asar",
  magrib: "Magrib",
  isya: "Isya",
};

/** Waktu adzan awal (ms UTC) dari waktu Subuh. */
export function earlyAdzanTime(subuhMs: number): number {
  return subuhMs - EARLY_ADZAN_MINUTES * 60_000;
}

export type AdzanVoice = {
  id: string;
  /** Nama muadzin / sumber rekaman yang ditampilkan di pengaturan. */
  label: string;
  /** Rekaman adzan untuk kelima waktu shalat. */
  src: string;
  /** Bila diisi, rekaman hanya boleh dipakai untuk waktu-waktu ini. */
  only?: AdzanPrayer[];
};

/**
 * Contoh entri:
 * {id: "pp-persis", label: "Muadzin Masjid PP PERSIS", src: "/adzan/pp-persis.mp3"}
 */
export const ADZAN_VOICES: AdzanVoice[] = [
  // Dari aplikasi PERSIS (persis-super-app, assets/music.mp3).
  {id: "masjidil-haram", label: "Masjidil Haram", src: "/adzan/masjidil-haram.mp3"},
  // Koleksi rekaman adzan (azan-dammam.mp3, azan-egypt.mp3, azan-fajr.mp3).
  {id: "dammam", label: "Dammam", src: "/adzan/dammam.mp3"},
  {id: "mesir", label: "Mesir", src: "/adzan/mesir.mp3"},
  // Khusus adzan awal (sebelum Subuh), bukan untuk adzan Subuh/waktu lain.
  {id: "fajr", label: "Fajr", src: "/adzan/fajr.mp3", only: ["awal"]},
];

/** id pilihan "Tanpa suara". */
export const SILENT = "off";

export type AdzanSetting = {
  /** Putar adzan otomatis saat waktu shalat tiba (selama tab PERSIS Times terbuka). */
  enabled: boolean;
  /** 0–100. */
  volume: number;
  /** id muadzin per waktu shalat; `SILENT` = tidak diputar. */
  voices: Record<AdzanPrayer, string>;
};

export const DEFAULT_ADZAN: AdzanSetting = {
  enabled: false,
  volume: 80,
  // Adzan awal bawaan tanpa suara: diaktifkan sendiri oleh pengguna.
  voices: {awal: SILENT, subuh: "masjidil-haram", zuhur: "masjidil-haram", asar: "masjidil-haram", magrib: "masjidil-haram", isya: "masjidil-haram"},
};

/** URL audio untuk waktu shalat tertentu, atau null bila tanpa suara / muadzin tidak dikenal. */
export function adzanSrc(setting: AdzanSetting, prayer: AdzanPrayer): string | null {
  return voicesFor(prayer).find((v) => v.id === setting.voices[prayer])?.src ?? null;
}

/** Rekaman yang boleh dipilih untuk waktu tertentu. */
export function voicesFor(prayer: AdzanPrayer): AdzanVoice[] {
  return ADZAN_VOICES.filter((v) => !v.only || v.only.includes(prayer));
}

/* ------------------------------------------------------------------ */
/* Pemutar bersama: satu elemen <audio> untuk seluruh aplikasi.        */

let audio: HTMLAudioElement | null = null;
let unlocked = false;

function element(): HTMLAudioElement {
  audio ??= new Audio();
  return audio;
}

/** WAV hening 1 sampel, untuk "membuka" izin autoplay di Safari/iOS pada interaksi pertama. */
function silentWav(): string {
  const bytes = new Uint8Array(46);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, s: string) => [...s].forEach((c, i) => view.setUint8(offset + i, c.charCodeAt(0)));
  ascii(0, "RIFF");
  view.setUint32(4, 38, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, 8000, true);
  view.setUint32(28, 16000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, 2, true);
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...bytes));
}

/**
 * Dipanggil di dalam interaksi pengguna (klik/ketuk) agar adzan berikutnya boleh diputar tanpa klik.
 * Aman dipanggil berulang.
 */
export function unlockAdzanAudio() {
  if (unlocked) {
    return;
  }
  const el = element();
  if (!el.paused) {
    return;
  }
  el.src = silentWav();
  el.play().then(
    () => {
      unlocked = true;
    },
    () => {},
  );
}

/** Putar adzan; reject bila browser memblokir autoplay. */
export function playAdzan(src: string, volume: number, onEnded?: () => void): Promise<void> {
  const el = element();
  el.pause();
  el.src = src;
  el.volume = Math.min(1, Math.max(0, volume / 100));
  el.onended = onEnded ?? null;
  return el.play();
}

export function stopAdzan() {
  if (audio) {
    audio.pause();
    audio.onended = null;
    audio.currentTime = 0;
  }
}
