/**
 * Waktu shalat memakai `@persislabs/persis-times` (port library PERSIS TIMES),
 * sehingga hasilnya sama dengan https://times2.persis.or.id.
 *
 * Memakai `WaktuSalat` (inti perhitungan) dan meniru `SalatService.waktuSalatHarian`;
 * deteksi Ramadan (metode Ummul Qura) memakai kalender Ummul Qura bersama di `@/lib/hijri`
 * yang hasilnya di-cache per bulan.
 */
import {MathFunction, PrayerMethod, SalatStatus, SalatValue, WaktuSalat} from "@persislabs/persis-times";
import "@/lib/delta-t";

import {hijriFromJdn, jdnFromGregorian} from "@/lib/hijri";
import {CUSTOM_METHOD, HIGH_LATITUDE_OPTIONS, PRAYER_KEYS, PRAYER_LABELS, PREDEFINED_METHODS} from "@/lib/prayer-options";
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
  /** Waktu pengganti lintang tinggi (bukan hasil sudut Matahari langsung). */
  substitute: boolean;
  /** Keterangan untuk tooltip: sebab "-" atau metode pengganti. */
  note?: string;
};

/** Sebab waktu tidak ada ("-"), untuk tooltip. */
function missingReason(key: PrayerKey, status: SalatStatus, angle?: number): string {
  switch (status) {
    case SalatStatus.bright:
      return angle !== undefined
        ? `Langit tidak pernah cukup gelap: Matahari tidak mencapai ${Math.abs(angle)}° di bawah ufuk pada lintang ini. Pilih metode lintang tinggi di Pengaturan → Waktu Shalat.`
        : "Langit tidak pernah cukup gelap pada lintang ini. Pilih metode lintang tinggi di Pengaturan → Waktu Shalat.";
    case SalatStatus.up:
      return "Matahari tidak terbenam pada tanggal ini.";
    case SalatStatus.down:
      return "Matahari tidak terbit pada tanggal ini.";
    case SalatStatus.dark:
      return "Matahari tidak pernah mencapai ketinggian yang diperlukan.";
    default:
      return key === "nisfuLail"
        ? "Tidak bisa dihitung karena waktu Subuh tidak ada pada lintang ini."
        : "Tidak bisa dihitung karena waktu acuannya tidak ada.";
  }
}

export function methodFromSetting(setting: PrayerSetting): PrayerMethod {
  if (setting.method === CUSTOM_METHOD) {
    return PrayerMethod.custom("Kustom", setting.subuhAngle, setting.isyaAngle);
  }
  return PREDEFINED_METHODS.find((m) => m.name === setting.method) ?? PrayerMethod.persatuanIslam;
}

const ws = new WaktuSalat();
const mf = new MathFunction();

type Ymd = {year: number; month: number; day: number};

/**
 * Malam Ramadan = tanggal Hijriah BESOK jatuh di bulan Ramadan. Hanya dipakai metode berbasis interval
 * (Ummul Qura: Isya 120 menit di bulan Ramadan), jadi kalendernya ikut Ummul Qura, bukan MABIMS.
 */
function isRamadanNight(date: Ymd): boolean {
  return hijriFromJdn("UQ", jdnFromGregorian(date.year, date.month, date.day) + 1).month === 9;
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
  const syurukRaw = ws.syuruk(tgl, bln, thn, lon, lat, elev, tz);
  let subuhRaw = ws.subuh(tgl, bln, thn, lon, lat, tz, method.hmSubuh);
  let isyaRaw = method.isyaBerbasisInterval ? null : ws.isya(tgl, bln, thn, lon, lat, tz, method.hmIsya);
  let nisfuRaw = ws.nisfuLail(tgl, bln, thn, lon, lat, elev, tz, {prayerMethod: method});

  // Lintang tinggi: Subuh/Isya diganti bila Matahari tidak mencapai sudut fajar/syafak (opsional).
  const substituted = new Set<PrayerKey>();
  const rule = setting.highLatitude ?? "none";
  if (rule !== "none" && magribRaw.isNormal && syurukRaw.isNormal && (!subuhRaw.isNormal || (isyaRaw && !isyaRaw.isNormal))) {
    const night = syurukRaw.time! + 24 - magribRaw.time!;
    const lat45 = lat >= 0 ? 45 : -45;
    const normal = (time: number) => new SalatValue({time, status: SalatStatus.normal});
    const portion = (angle: number) => (rule === "nisf" ? 1 / 2 : rule === "sabu" ? 1 / 7 : Math.abs(angle) / 60);
    if (!subuhRaw.isNormal) {
      const v = rule === "aqrab" ? ws.subuh(tgl, bln, thn, lon, lat45, tz, method.hmSubuh) : normal(syurukRaw.time! - portion(method.hmSubuh) * night);
      if (v.isNormal) {
        subuhRaw = v;
        substituted.add("subuh");
      }
    }
    if (isyaRaw && !isyaRaw.isNormal) {
      const v = rule === "aqrab" ? ws.isya(tgl, bln, thn, lon, lat45, tz, method.hmIsya) : normal(magribRaw.time! + portion(method.hmIsya!) * night);
      if (v.isNormal) {
        isyaRaw = v;
        substituted.add("isya");
      }
    }
    // Akhir Isya = pertengahan Magrib–Subuh, dari Subuh pengganti.
    if (!nisfuRaw.isNormal && subuhRaw.isNormal) {
      // Jam setelah Magrib (melewati tengah malam tetap bertambah).
      const after = (t: number) => (((t - magribRaw.time!) % 24) + 24) % 24;
      let end = magribRaw.time! + after(subuhRaw.time!) / 2;
      // Akhir Isya tidak boleh sebelum awal Isya (mis. Nisful Lail: Isya = Subuh = pertengahan malam).
      if (isyaRaw?.isNormal && after(end) < after(isyaRaw.time!)) {
        end = magribRaw.time! + after(isyaRaw.time!);
      }
      nisfuRaw = normal(end);
      substituted.add("nisfuLail");
    }
  }

  let isya: SalatValue;
  if (isyaRaw) {
    isya = ihtiyath(isyaRaw, ih.isya);
  } else if (!magribRaw.isNormal) {
    isya = magribRaw;
  } else {
    const menit = isRamadanNight(date)
      ? (method.isyaMenitSetelahMagribRamadan ?? method.isyaMenitSetelahMagrib!)
      : method.isyaMenitSetelahMagrib!;
    isya = ihtiyath(new SalatValue({time: magribRaw.time! + menit / 60, status: SalatStatus.normal}), ih.isya);
  }

  // Awal Duha menurut pilihan (bawaan PERSIS Times: Syuruq + 15 menit).
  const duhaRaw = (): SalatValue => {
    switch (setting.duha) {
      case "alt35":
        return ws.subuh(tgl, bln, thn, lon, lat, tz, 3.5);
      case "alt45":
        return ws.subuh(tgl, bln, thn, lon, lat, tz, 4.5);
      case "quarter":
        return magribRaw.isNormal && syurukRaw.isNormal
          ? new SalatValue({time: syurukRaw.time! + (magribRaw.time! - syurukRaw.time!) / 4, status: SalatStatus.normal})
          : syurukRaw;
      default:
        return ws.duha(tgl, bln, thn, lon, lat, elev, tz);
    }
  };

  const values: Record<PrayerKey, SalatValue> = {
    subuh: ihtiyath(subuhRaw, ih.subuh),
    syuruk: ihtiyath(syurukRaw, ih.syuruk),
    // PERSIS Times memakai ihtiyath Syuruq untuk Duha, dan ihtiyath Magrib untuk Akhir Isya.
    duha: ihtiyath(duhaRaw(), ih.syuruk),
    zuhur: ihtiyath(ws.zuhur(tgl, bln, thn, lon, tz), ih.zuhur),
    asar: ihtiyath(ws.asar(tgl, bln, thn, lon, lat, tz), ih.asar),
    magrib: ihtiyath(magribRaw, ih.magrib),
    isya,
    nisfuLail: ihtiyath(nisfuRaw, ih.magrib),
  };

  const angles: Partial<Record<PrayerKey, number>> = {subuh: method.hmSubuh, isya: method.hmIsya ?? undefined};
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
      substitute: substituted.has(key),
      note: substituted.has(key)
        ? `Waktu pengganti (${HIGH_LATITUDE_OPTIONS.find((o) => o.id === rule)?.label}).`
        : hours === null
          ? missingReason(key, value.status, angles[key])
          : undefined,
    };
  });
}
