/**
 * ΔT model "koreksi" dari @persislabs/persis-times ≥ 0.2.0 (falak-libs#21): koefisien Espenak–Meeus NASA yang
 * benar (versi Dart salah ketik di 1800–2005) dan observasi IERS 1973–2027, disambung bertahap ke polinomial
 * sampai 2050. Bawaan library (model Dart) memberi 72,5 detik untuk 2026, padahal observasi ±69,2 detik.
 *
 * Modul ini memilih model itu untuk seluruh library, jadi cukup diimpor (efek samping) oleh setiap modul yang
 * memakai persis-times sebelum menghitung.
 */
import {DynamicalTime} from "@persislabs/persis-times";

/** Sumber ΔT untuk ditampilkan. */
export const DELTA_T_SOURCE = "IERS (observasi 1973–2026, prediksi 2027), polinomial Espenak–Meeus di luar itu";

DynamicalTime.setModel("koreksi");
