/**
 * Ekspor tabel ke CSV & Excel (.xlsx). Satu `ExportTable` = satu bagian CSV = satu sheet Excel.
 * `write-excel-file` dimuat dinamis saat tombol Excel ditekan agar tidak menambah bundle halaman.
 */

/** Huruf kecil, tanpa diakritik/spasi; pemisah "-". Titik dipertahankan (koordinat). */
export function slug(value: string | number): string {
  return String(value)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9.]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Nama berkas unduhan seragam: `falak-<fitur>-<periode>[-<lokasi>][-<opsi>]` (tanpa ekstensi).
 * Bagian kosong dilewati.
 */
export function fileName(...parts: (string | number | null | undefined | false)[]): string {
  return ["falak", ...parts]
    .filter((p): p is string | number => p !== null && p !== undefined && p !== false && p !== "")
    .map(slug)
    .filter(Boolean)
    .join("-");
}

/** Bagian lokasi: nama tempat (sebelum koma) atau koordinat, mis. "jakarta-pusat" / "6.17s-106.83e". */
export function placeSlug(loc: {name?: string; lat: number; lon: number}): string {
  const name = loc.name?.split(",")[0]?.trim();
  if (name) {
    return slug(name);
  }
  const f = (v: number) => Math.abs(v).toFixed(2);
  return `${f(loc.lat)}${loc.lat < 0 ? "s" : "n"}-${f(loc.lon)}${loc.lon < 0 ? "w" : "e"}`;
}

/** Opsi "tambah hari": 0 → kosong, 1 → "plus1", -1 → "minus1". */
export function daySlug(day: number): string {
  return day === 0 ? "" : `${day > 0 ? "plus" : "minus"}${Math.abs(day)}`;
}

export type ExportCell = string | number | null | undefined;

export type ExportTable = {
  /** Judul bagian (baris pertama CSV) & nama sheet Excel. */
  name: string;
  /** Baris keterangan "label, nilai" di atas tabel. */
  meta?: [string, ExportCell][];
  header?: string[];
  rows?: ExportCell[][];
};

function csvCell(v: ExportCell): string {
  if (v === null || v === undefined) {
    return "";
  }
  const s = String(v);
  return /[",\n\r;]/.test(s) || /^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV (UTF-8 dengan BOM agar Excel membaca karakter ° ′ ″ dengan benar). */
export function tablesToCsv(tables: ExportTable[]): string {
  const lines: string[] = [];
  tables.forEach((t, i) => {
    if (i > 0) {
      lines.push("");
    }
    lines.push(csvCell(t.name));
    for (const [k, v] of t.meta ?? []) {
      lines.push(`${csvCell(k)},${csvCell(v)}`);
    }
    if (t.header || t.rows?.length) {
      if (t.meta?.length) {
        lines.push("");
      }
      if (t.header) {
        lines.push(t.header.map(csvCell).join(","));
      }
      for (const r of t.rows ?? []) {
        lines.push(r.map(csvCell).join(","));
      }
    }
  });
  return "﻿" + lines.join("\r\n") + "\r\n";
}

function sheetName(name: string, used: Set<string>): string {
  const base = name.replace(/[[\]:*?/\\]/g, " ").trim().slice(0, 31) || "Sheet";
  let n = base;
  for (let i = 2; used.has(n.toLowerCase()); i++) {
    const suffix = ` (${i})`;
    n = base.slice(0, 31 - suffix.length) + suffix;
  }
  used.add(n.toLowerCase());
  return n;
}

export async function tablesToXlsx(tables: ExportTable[]): Promise<Blob> {
  const {default: writeXlsxFile} = await import("write-excel-file/browser");
  type Cell = {value: string | number; fontWeight?: "bold"} | null;
  const cell = (v: ExportCell, bold = false): Cell =>
    v === null || v === undefined || v === "" ? null : {value: v, ...(bold ? {fontWeight: "bold" as const} : {})};

  const used = new Set<string>();
  const sheets = tables.map((t) => {
    const data: Cell[][] = [[cell(t.name, true)]];
    for (const [k, v] of t.meta ?? []) {
      data.push([cell(k, true), cell(v)]);
    }
    if (t.header || t.rows?.length) {
      data.push([]);
      if (t.header) {
        data.push(t.header.map((h) => cell(h, true)));
      }
      for (const r of t.rows ?? []) {
        data.push(r.map((v) => cell(v)));
      }
    }
    // Lebar kolom ≈ isi terpanjang (judul bagian tidak dihitung).
    const widths: number[] = [];
    data.slice(1).forEach((row) =>
      row.forEach((c, i) => {
        widths[i] = Math.max(widths[i] ?? 8, Math.min(60, String(c?.value ?? "").length + 2));
      }),
    );
    return {
      data,
      sheet: sheetName(t.name, used),
      columns: widths.map((width) => ({width})),
      stickyRowsCount: 0,
    };
  });
  return writeXlsxFile(sheets as Parameters<typeof writeXlsxFile>[0]).toBlob();
}
