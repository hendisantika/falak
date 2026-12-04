/**
 * Mengaktifkan CalendarService (@persislabs/persis-times) untuk awal bulan Hijriah di luar tabel
 * 1–1799 H. Ikut memuat tabel Bulan ELPMPP02, jadi hanya dipanggil oleh halaman yang memang bisa
 * menjangkau tahun mana pun (konversi, almanak, perbandingan kriteria, catatan hilal).
 */
import {CalendarService} from "@persislabs/persis-times";
import "@/lib/delta-t";

import {setPreciseHijri} from "@/lib/hijri";

export function enablePreciseHijri() {
  const c = new CalendarService();
  setPreciseHijri({
    MABIMS: (b, t) => c.abqMabims(b, t),
    WH: (b, t) => c.abqWujudulHilal(b, t),
    TURKI: (b, t) => c.abqTurki(b, t),
    UQ: (b, t) => c.abqUmmulQura(b, t),
  });
}
