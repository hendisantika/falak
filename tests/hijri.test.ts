/** Kalender Hijriah: temuan FLK-C01, M03, M04. */
import {describe, expect, test} from "bun:test";

import {formatGregorian, hijriOf, HIJRI_SYSTEMS, jdnFromGregorianChecked, jdnFromHijri} from "@/lib/convert";
import {HIJRI_CRITERIA, HIJRI_VALIDATED_LAST_YEAR, monthInfo} from "@/lib/hijri";

const jdn = (year: number, month: number, day: number) => jdnFromGregorianChecked({year, month, day})!;

describe("kalender Hijriah", () => {
  test("panjang bulan selalu 29–30 hari di rentang tervalidasi", () => {
    for (const {id} of HIJRI_CRITERIA) {
      for (let y = 1; y <= HIJRI_VALIDATED_LAST_YEAR; y++) {
        for (let m = 1; m <= 12; m++) {
          const n = monthInfo(id, y, m).count;
          if (n !== 29 && n !== 30) {
            throw new Error(`${id} ${y}/${m}: ${n} hari`);
          }
        }
      }
    }
  });

  test("tahun Masehi kecil tidak hang (FLK-C01)", () => {
    const t = Date.now();
    for (const y of [1, 18, 185, 600, 621, 622]) {
      for (const s of HIJRI_SYSTEMS) {
        hijriOf(s.id, jdn(y, 6, 1));
      }
    }
    expect(Date.now() - t).toBeLessThan(5000);
  });

  test("Rajab & Syaban 1273 H dengan ΔT koreksi (FLK-M03, falak-libs#21)", () => {
    // Ijtimak Rajab 24/2/1857 19.00 WIB, Syaban 26/3/1857 05.28 WIB.
    expect(formatGregorian(monthInfo("MABIMS", 1273, 7).start)).toBe("Kamis, 26 Februari 1857");
    expect(formatGregorian(monthInfo("MABIMS", 1273, 8).start)).toBe("Jumat, 27 Maret 1857");
  });

  test("Turki/KHGT tanpa tanggal 31 (FLK-M04)", () => {
    expect(hijriOf("TURKI", jdn(1850, 12, 5))).toEqual({year: 1267, month: 2, day: 1});
    expect(jdnFromHijri("TURKI", {year: 1263, month: 12, day: 31})).toBeNull();
  });

  test("hari ini dan konversi bolak-balik", () => {
    const j = jdn(2026, 12, 5);
    const h = hijriOf("MABIMS", j);
    expect(jdnFromHijri("MABIMS", h)).toBe(j);
  });
});
