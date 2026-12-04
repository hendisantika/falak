/**
 * Waktu shalat memakai `@persislabs/persis-times` (port library PERSIS TIMES),
 * sehingga hasilnya sama dengan https://times.persis.or.id.
 *
 * Memakai `WaktuSalat` (inti perhitungan) dan meniru `SalatService.waktuSalatHarian`;
 * deteksi Ramadan (metode Ummul Qura) memakai kalender MABIMS bersama di `@/lib/hijri`
 * yang hasilnya di-cache per bulan.
 */
import {MathFunction, PrayerMethod, SalatStatus, SalatValue, WaktuSalat} from "@persislabs/persis-times";

import {hijriFromJdn, jdnFromGregorian} from "@/lib/hijri";
import {CUSTOM_METHOD, PRAYER_KEYS, PRAYER_LABELS} from "@/lib/prayer-options";
import type {PrayerKey} from "@/lib/prayer-options";
import type {LocationSetting, PrayerSetting} from "@/lib/settings";
import {noonUtc, tzHours} from "@/lib/tz";

export type PrayerTimeRow = {
  key: PrayerKey;
  label: string;
  /** Jam desimal waktu lokal lokasi; null bila tidak ada (lintang tinggi). */
  hours: number | null;
  /** "HH:mm", atau "-" bila tidak ada. */
  hhmm: string;
  /** Epoch milidetik (UTC); null bila tidak ada. */
  time: number | null;
};

export function methodFromSetting(setting: PrayerSetting): PrayerMethod {
  if (setting.method === CUSTOM_METHOD) {
    return PrayerMethod.custom("Kustom", setting.subuhAngle, setting.isyaAngle);
  }
  return PrayerMethod.fromName(setting.method) ?? PrayerMethod.persatuanIslam;
}

const ws = new WaktuSalat();
const mf = new MathFunction();

type Ymd = {year: number; month: number; day: number};

/** Malam Ramadan = tanggal Hijriah BESOK (CalendarService MABIMS) jatuh di bulan Ramadan, seperti SalatService. */
function isRamadanNight(date: Ymd): boolean {
  return hijriFromJdn("MABIMS", jdnFromGregorian(date.year, date.month, date.day) + 1).month === 9;
}

/**
 * Jadwal shalat satu tanggal (kalender sipil lokasi).
 * Default pengaturan Falak = default PERSIS Times (Persatuan Islam, ihtiyath +2/−2, tanpa koreksi elevasi).
 */
export function prayerSchedule(date: Ymd, location: LocationSetting, setting: PrayerSetting): PrayerTimeRow[] {
  const {year: thn, month: bln, day: tgl} = date;
  const {lon, lat} = location;
  // Offset per tanggal: zona ber-DST (mis. Europe/Berlin) memakai UTC+2 di musim panas.
  const tz = tzHours(location, noonUtc(thn, bln, tgl));
  const elev = setting.elevationCorrection ? location.height || 0 : 0;
  const method = methodFromSetting(setting);
  const ih = setting.ihtiyath;

  const ihtiyath = (value: SalatValue, minutes: number): SalatValue =>
    value.status === SalatStatus.normal
      ? new SalatValue({time: ws.ihtiyathShalat(value.time!, minutes), status: SalatStatus.normal})
      : value;

  // Sama dengan SalatService.waktuSalatHarian (persis-times 0.1.x).
  const magribRaw = ws.magrib(tgl, bln, thn, lon, lat, elev, tz);
  let isya: SalatValue;
  if (method.isyaBerbasisInterval) {
    if (!magribRaw.isNormal) {
      isya = magribRaw;
    } else {
      const menit = isRamadanNight(date)
        ? (method.isyaMenitSetelahMagribRamadan ?? method.isyaMenitSetelahMagrib!)
        : method.isyaMenitSetelahMagrib!;
      isya = ihtiyath(new SalatValue({time: magribRaw.time! + menit / 60, status: SalatStatus.normal}), ih.isya);
    }
  } else {
    isya = ihtiyath(ws.isya(tgl, bln, thn, lon, lat, tz, method.hmIsya), ih.isya);
  }

  const values: Record<PrayerKey, SalatValue> = {
    subuh: ihtiyath(ws.subuh(tgl, bln, thn, lon, lat, tz, method.hmSubuh), ih.subuh),
    syuruk: ihtiyath(ws.syuruk(tgl, bln, thn, lon, lat, elev, tz), ih.syuruk),
    // PERSIS Times memakai ihtiyath Syuruq untuk Duha, dan ihtiyath Magrib untuk Akhir Isya.
    duha: ihtiyath(ws.duha(tgl, bln, thn, lon, lat, elev, tz), ih.syuruk),
    zuhur: ihtiyath(ws.zuhur(tgl, bln, thn, lon, tz), ih.zuhur),
    asar: ihtiyath(ws.asar(tgl, bln, thn, lon, lat, tz), ih.asar),
    magrib: ihtiyath(magribRaw, ih.magrib),
    isya,
    nisfuLail: ihtiyath(ws.nisfuLail(tgl, bln, thn, lon, lat, elev, tz, {prayerMethod: method}), ih.magrib),
  };

  const dayStartUtc = Date.UTC(thn, bln - 1, tgl);
  return PRAYER_KEYS.map((key) => {
    const value = values[key];
    const hours = value.isNormal ? value.time : null;
    return {
      key,
      label: PRAYER_LABELS[key],
      hours,
      // Akhir Isya bisa lewat tengah malam (≥ 24) → tampilkan 00:xx seperti PERSIS Times.
      hhmm: hours === null ? "-" : mf.dhhm(hours >= 24 ? hours - 24 : hours),
      time: hours === null ? null : dayStartUtc + (hours - tz) * 3600e3,
    };
  });
}
