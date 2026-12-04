/**
 * ΔT (TT − UT1) dari observasi IERS untuk 1973–2026 (+ prediksi 2027), menggantikan polinomial Espenak–Meeus di
 * `DynamicalTime` (@persislabs/persis-times 0.1.x) yang memberi 72,5 detik untuk 2026, padahal nilai
 * observasi ±69,2 detik (32,184 + TAI−UTC 37 − UT1−UTC). Dampaknya ±3 detik pada waktu ijtimak dan
 * kontak gerhana; menit jadwal shalat tidak berubah.
 *
 * Modul ini mengganti `DynamicalTime.prototype.deltaT`/`deltaT2`, jadi cukup diimpor (efek samping)
 * oleh setiap modul yang memakai persis-times sebelum menghitung. Di luar tabel dipakai polinomial
 * library; sesudah 2026 selisihnya diperkecil bertahap hingga 2050 agar tidak melompat.
 */
import {DynamicalTime, JulianDay} from "@persislabs/persis-times";

/** Sumber ΔT untuk ditampilkan. */
export const DELTA_T_SOURCE = "IERS (observasi 1973–2026, prediksi 2027), polinomial Espenak–Meeus di luar itu";

/** ΔT (detik) awal tahun 1973–2027, IERS/USNO. */
const FIRST = 1973;
const TABLE = [
  43.37, 44.49, 45.48, 46.46, 47.52, 48.53, 49.59, 50.54, 51.38, 52.17, 52.96, 53.79, 54.34, 54.87, 55.32, 55.82, 56.3,
  56.86, 57.57, 58.31, 59.12, 59.98, 60.78, 61.63, 62.29, 62.97, 63.47, 63.83, 64.09, 64.3, 64.47, 64.57, 64.69, 64.85,
  65.15, 65.46, 65.78, 66.07, 66.32, 66.6, 66.91, 67.28, 67.64, 68.1, 68.59, 68.97, 69.22, 69.36, 69.36, 69.29, 69.2,
  69.18, 69.2, 69.2,
  // 2027: prediksi jangka pendek IERS Bulletin A (rotasi Bumi stabil sejak 2020).
  69.2,
];
const LAST = FIRST + TABLE.length - 1;
const BLEND_END = 2050;

const julianDay = new JulianDay();
const proto = DynamicalTime.prototype as DynamicalTime & {__iers?: boolean};

/** Tahun desimal dari JD (sama dengan cara library: tahun + (bulan − 0,5)/12). */
function decimalYear(jd: number): number {
  return Number(julianDay.jdkm(jd, 0, "THNM")) + (Number(julianDay.jdkm(jd, 0, "BLNM")) - 0.5) / 12;
}

function fromTable(year: number): number {
  const i = Math.min(Math.floor(year - FIRST), TABLE.length - 2);
  const f = year - FIRST - i;
  return TABLE[i]! + (TABLE[i + 1]! - TABLE[i]!) * f;
}

if (!proto.__iers) {
  proto.__iers = true;
  const wrap = (original: (jd: number) => number) =>
    function (this: DynamicalTime, jd: number): number {
      const year = decimalYear(jd);
      if (year >= FIRST && year <= LAST) {
        return fromTable(year);
      }
      const model = original.call(this, jd);
      if (year > LAST && year < BLEND_END) {
        // Sambung mulus dari nilai observasi terakhir ke polinomial.
        const gap = TABLE[TABLE.length - 1]! - original.call(this, LAST_JD);
        return model + gap * (1 - (year - LAST) / (BLEND_END - LAST));
      }
      return model;
    };
  // JD pertengahan Januari tahun terakhir tabel (acuan selisih).
  const LAST_JD = julianDay.kmjd(15, 1, LAST);
  proto.deltaT = wrap(proto.deltaT);
  proto.deltaT2 = wrap(proto.deltaT2);
}
