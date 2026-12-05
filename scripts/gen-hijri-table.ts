/**
 * Membuat src/lib/hijri-table.ts: awal bulan Hijriah per kriteria dari CalendarService
 * (@persislabs/persis-times), disimpan sebagai JDN 1 Muharram tahun pertama + bit panjang bulan
 * (1 = 30 hari, 0 = 29 hari). Dengan tabel ini tanggal Hijriah tidak perlu memuat tabel Bulan
 * ELPMPP02 (±1,2 MB) di peramban.
 *
 * Jalankan: bun scripts/gen-hijri-table.ts
 */
import {writeFileSync} from "node:fs";

import {CalendarService} from "@persislabs/persis-times";

import "../src/lib/delta-t"; // ΔT model "koreksi" (persis-times ≥ 0.2.0)

// Mulai 1 H. Dengan ΔT model Dart, library memberi panjang bulan tidak wajar di 1246–1276 H (salah ketik
// koefisien ΔT 1800–1860, falak-libs#21); model "koreksi" memperbaikinya. Pengaman tetap ada: panjang bulan
// dipaksa 29–30 hari (awal bulan berikutnya digeser seminimal mungkin) dan setiap perbaikan dicatat.
const FIRST_YEAR = 1;
const YEARS = 1799;
const c = new CalendarService();
const ABQ = {
  MABIMS: (b: number, t: number) => c.abqMabims(b, t),
  WH: (b: number, t: number) => c.abqWujudulHilal(b, t),
  TURKI: (b: number, t: number) => c.abqTurki(b, t),
  UQ: (b: number, t: number) => c.abqUmmulQura(b, t),
} as const;

const out: Record<string, {start: number; bits: string}> = {};
for (const [name, abq] of Object.entries(ABQ)) {
  const t0 = performance.now();
  // Awal bulan ke-0..N (N = bulan sesudah bulan terakhir, untuk panjang bulan terakhir).
  const starts: number[] = [];
  const fixes: string[] = [];
  for (let i = 0; i <= YEARS * 12; i++) {
    const y = FIRST_YEAR + Math.floor(i / 12);
    const m = (i % 12) + 1;
    let s = Math.floor(abq(m, y) + 0.5);
    const prev = starts[i - 1];
    if (prev !== undefined && (s - prev < 29 || s - prev > 30)) {
      const fixed = prev + (s - prev < 29 ? 29 : 30);
      fixes.push(`${y}/${m}: ${s - prev} → ${fixed - prev} hari`);
      s = fixed;
    }
    starts.push(s);
  }
  if (fixes.length) {
    console.log(name, `${fixes.length} awal bulan diperbaiki:`, fixes.join("; "));
  }
  const bytes = new Uint8Array(Math.ceil((YEARS * 12) / 8));
  for (let i = 0; i < YEARS * 12; i++) {
    const len = starts[i + 1]! - starts[i]!;
    if (len !== 29 && len !== 30) {
      throw new Error(`${name} ${FIRST_YEAR + Math.floor(i / 12)}/${(i % 12) + 1}: panjang bulan ${len} hari`);
    }
    if (len === 30) {
      bytes[i >> 3]! |= 1 << (i & 7);
    }
  }
  out[name] = {start: starts[0]!, bits: Buffer.from(bytes).toString("base64")};
  console.log(name, `${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

const body = `/**
 * DIBUAT OTOMATIS oleh scripts/gen-hijri-table.ts — jangan diedit manual.
 * Awal bulan Hijriah ${FIRST_YEAR}–${FIRST_YEAR + YEARS - 1} H dari CalendarService @persislabs/persis-times
 * dengan ΔT model "koreksi" (panjang bulan dijaga 29–30 hari):
 * \`start\` = JDN 1 Muharram ${FIRST_YEAR} H, \`bits\` = base64 panjang bulan berurutan (bit 1 = 30 hari).
 */
export const HIJRI_TABLE_FIRST_YEAR = ${FIRST_YEAR};
export const HIJRI_TABLE_YEARS = ${YEARS};

export const HIJRI_TABLE: Record<"MABIMS" | "WH" | "TURKI" | "UQ", {start: number; bits: string}> = ${JSON.stringify(out, null, 2)};
`;
writeFileSync(new URL("../src/lib/hijri-table.ts", import.meta.url), body);
console.log("ok");
