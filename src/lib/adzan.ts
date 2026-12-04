/**
 * Katalog rekaman adzan & pemutarnya.
 *
 * Menambah muadzin: taruh file audio (MP3/OGG/M4A) di `public/adzan/`, lalu tambahkan entri ke `ADZAN_VOICES`.
 * Adzan Subuh memakai lafaz tambahan "ash-shalatu khairun minan naum", jadi sediakan `subuhSrc`
 * bila ada; tanpa itu muadzin tersebut tidak muncul sebagai pilihan untuk Subuh.
 * Pastikan rekaman yang ditambahkan memang boleh dipakai (izin dari pemilik/berlisensi terbuka).
 */

export type AdzanPrayer = "subuh" | "zuhur" | "asar" | "magrib" | "isya";

export const ADZAN_PRAYERS: AdzanPrayer[] = ["subuh", "zuhur", "asar", "magrib", "isya"];

export type AdzanVoice = {
  id: string;
  /** Nama muadzin / sumber rekaman yang ditampilkan di pengaturan. */
  label: string;
  /** Adzan untuk Zuhur, Asar, Magrib, Isya. */
  src: string;
  /** Adzan Subuh (dengan "ash-shalatu khairun minan naum"). */
  subuhSrc?: string;
};

/**
 * Contoh entri:
 * {id: "dhr-1", label: "Muadzin Masjid PP PERSIS", src: "/adzan/dhr-1.mp3", subuhSrc: "/adzan/dhr-1-subuh.mp3"}
 */
export const ADZAN_VOICES: AdzanVoice[] = [
  // Dari aplikasi PERSIS (persis-super-app, assets/music.mp3). Belum ada versi Subuh.
  {id: "masjidil-haram", label: "Masjidil Haram", src: "/adzan/masjidil-haram.mp3"},
];

/** id pilihan "Tanpa suara". */
export const SILENT = "off";

export type AdzanSetting = {
  /** Putar adzan otomatis saat waktu shalat tiba (selama tab Falak terbuka). */
  enabled: boolean;
  /** 0–100. */
  volume: number;
  /** id muadzin per waktu shalat; `SILENT` = tidak diputar. */
  voices: Record<AdzanPrayer, string>;
};

export const DEFAULT_ADZAN: AdzanSetting = {
  enabled: false,
  volume: 80,
  voices: {subuh: SILENT, zuhur: "masjidil-haram", asar: "masjidil-haram", magrib: "masjidil-haram", isya: "masjidil-haram"},
};

/** Pilihan muadzin yang tersedia untuk satu waktu shalat. */
export function voicesFor(prayer: AdzanPrayer): AdzanVoice[] {
  return prayer === "subuh" ? ADZAN_VOICES.filter((v) => v.subuhSrc) : ADZAN_VOICES;
}

/** URL audio untuk waktu shalat tertentu, atau null bila tanpa suara / muadzin tidak dikenal. */
export function adzanSrc(setting: AdzanSetting, prayer: AdzanPrayer): string | null {
  const voice = voicesFor(prayer).find((v) => v.id === setting.voices[prayer]);
  if (!voice) {
    return null;
  }
  return prayer === "subuh" ? voice.subuhSrc! : voice.src;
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
