"use client";

import {Button, Spinner} from "@heroui/react";
import {useEffect, useState} from "react";

import {CheckboxField, DownloadButtons, NumberField, PageHeader, Panel, SelectField} from "@/components/ui";
import {gregorianFromJdn, weekday} from "@/lib/convert";
import {fileName} from "@/lib/export";
import {criteriaLabel, HIJRI_MONTHS, hijriFromJdn, monthStart, todayJdn} from "@/lib/hijri";
import type {HijriCriteria} from "@/lib/hijri";
import {useSettings} from "@/lib/settings";
import {enablePreciseHijri} from "@/lib/hijri-precise";
import {tzMinutes} from "@/lib/tz";

// Halaman ini bisa menjangkau tahun mana pun: di luar tabel 1280–1799 H pakai CalendarService.
enablePreciseHijri();

/** Urutan kolom seperti tab Perbandingan PERSIS Times. */
const COLUMNS: {id: HijriCriteria; label: string}[] = [
  {id: "MABIMS", label: "IR MABIMS (PERSIS)"},
  {id: "TURKI", label: "Turki/KHGT"},
  {id: "WH", label: "Wujudul Hilal"},
  {id: "UQ", label: "Ummul Qura"},
];
const CRIT_OPTIONS = COLUMNS.map((c) => ({id: c.id, label: criteriaLabel(c.id)}));
const DEFAULT_MONTHS = [1, 9, 10, 12];
/** Batas rentang agar perhitungan tetap ringan (±3 ms per awal bulan). */
const MAX_SPAN = 20;
const SHORT_DAYS: Record<string, string> = {Senin: "Sen", Selasa: "Sel", Rabu: "Rab", Kamis: "Kam", Jumat: "Jum", Sabtu: "Sab", Ahad: "Ahd"};
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

type Params = {from: number; to: number; months: number[]};
type Row = {year: number; month: number; starts: Record<HijriCriteria, number>};

function shortDate(jdn: number) {
  const g = gregorianFromJdn(jdn);
  return `${SHORT_DAYS[weekday(jdn)] ?? weekday(jdn)}, ${g.day} ${SHORT_MONTHS[g.month - 1]} ${g.year}`;
}

function isoDate(jdn: number) {
  const g = gregorianFromJdn(jdn);
  return `${g.year}-${String(g.month).padStart(2, "0")}-${String(g.day).padStart(2, "0")}`;
}

function compute({from, to, months}: Params): Row[] {
  const rows: Row[] = [];
  for (let year = from; year <= to; year++) {
    for (const month of months) {
      const starts = {} as Record<HijriCriteria, number>;
      for (const c of COLUMNS) {
        starts[c.id] = monthStart(c.id, year, month);
      }
      rows.push({year, month, starts});
    }
  }
  return rows;
}

export function CompareView() {
  const {location} = useSettings();
  const [cy] = useState(() => hijriFromJdn("MABIMS", todayJdn(tzMinutes(location))).year);
  const [from, setFrom] = useState(cy);
  const [to, setTo] = useState(cy + 2);
  const [months, setMonths] = useState<number[]>(DEFAULT_MONTHS);
  const [a, setA] = useState<HijriCriteria>("MABIMS");
  const [b, setB] = useState<HijriCriteria>("TURKI");
  const [mark, setMark] = useState(true);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [applied, setApplied] = useState<Params>({from: cy, to: cy + 2, months: DEFAULT_MONTHS});
  const [rows, setRows] = useState<Row[] | null>(null);

  // Hitung setelah spinner sempat tampil (perhitungan berjalan sinkron).
  useEffect(() => {
    const timer = setTimeout(() => setRows(compute(applied)), 30);
    return () => clearTimeout(timer);
  }, [applied]);

  const valid = Number.isInteger(from) && Number.isInteger(to) && from >= 1 && to >= from && to - from < MAX_SPAN && months.length > 0;
  const toggleMonth = (m: number, on: boolean) =>
    setMonths((prev) => (on ? [...prev, m].sort((x, y) => x - y) : prev.filter((x) => x !== m)));

  const diffCount = rows ? rows.filter((r) => r.starts[a] !== r.starts[b]).length : 0;
  const shown = rows ? rows.filter((r) => !onlyDiff || r.starts[a] !== r.starts[b]) : [];
  const monthsLabel = applied.months.length === 12 ? "semua bulan" : applied.months.map((m) => HIJRI_MONTHS[m - 1]).join(", ");

  return (
    <>
      <PageHeader title="Perbandingan Kriteria" />
      <Panel title="Parameter">
        <div className="flex flex-wrap items-end gap-3">
          <NumberField className="w-32" label="Dari tahun (H)" step="1" value={from} onChange={setFrom} />
          <NumberField className="w-32" label="Sampai tahun (H)" step="1" value={to} onChange={setTo} />
          <SelectField className="w-56" label="Tandai beda" options={CRIT_OPTIONS} value={a} onChange={setA} />
          <span className="pb-2 text-sm text-muted">vs</span>
          <SelectField className="w-56" label="Dibanding" options={CRIT_OPTIONS} value={b} onChange={setB} />
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">Bulan yang dibandingkan</span>
          <div className="flex gap-1">
            <Button size="sm" variant="ghost" onPress={() => setMonths(Array.from({length: 12}, (_, i) => i + 1))}>
              Semua
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setMonths(DEFAULT_MONTHS)}>
              Reset
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setMonths([])}>
              Hapus
            </Button>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {HIJRI_MONTHS.map((name, i) => (
            <CheckboxField key={name} isSelected={months.includes(i + 1)} label={name} onChange={(on) => toggleMonth(i + 1, on)} />
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button isDisabled={!valid} onPress={() => {
              setRows(null);
              setApplied({from, to, months});
            }}>
            Bandingkan
          </Button>
          <CheckboxField isSelected={mark} label="Tandai beda" onChange={setMark} />
          <CheckboxField isSelected={onlyDiff} label="Tampilkan hanya yang berbeda" onChange={setOnlyDiff} />
          {!valid && (
            <span className="text-sm text-warning">
              {months.length === 0 ? "Pilih minimal satu bulan." : `Rentang tahun tidak valid (maksimal ${MAX_SPAN} tahun).`}
            </span>
          )}
        </div>
      </Panel>

      {rows === null ? (
        <div className="mt-6 flex items-center gap-2 text-muted">
          <Spinner size="sm" /> Menghitung...
        </div>
      ) : (
        <>
          {a !== b && (
            <p className="mt-4 rounded-xl bg-warning-soft px-4 py-3 text-sm">
              {criteriaLabel(a)} vs {criteriaLabel(b)} — <b>{diffCount} dari {rows.length} bulan</b> berbeda (
              {rows.length ? ((diffCount / rows.length) * 100).toFixed(1) : "0"}%)
            </p>
          )}
          <Panel
            className="mt-4"
            title={`${applied.from}–${applied.to} H · ${monthsLabel} · ${shown.length} baris`}
            tools={
              <DownloadButtons
                filename={fileName("perbandingan-kriteria", `${applied.from}-${applied.to}`)}
                isDisabled={!rows.length}
                tables={() => [
                  {
                    name: "Perbandingan Kriteria",
                    meta: [
                      ["Rentang", `${applied.from}–${applied.to} H`],
                      ["Bulan", monthsLabel],
                      ["Beda", `${criteriaLabel(a)} vs ${criteriaLabel(b)}: ${diffCount} dari ${rows.length} bulan`],
                    ],
                    header: ["No", "Bulan", "Tahun (H)", ...COLUMNS.map((c) => c.label), `Beda ${criteriaLabel(a)} vs ${criteriaLabel(b)}`],
                    rows: shown.map((r, i) => [
                      i + 1,
                      HIJRI_MONTHS[r.month - 1],
                      r.year,
                      ...COLUMNS.map((c) => isoDate(r.starts[c.id])),
                      r.starts[a] !== r.starts[b] ? "Ya" : "",
                    ]),
                  },
                ]}
              />
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="text-left text-muted">
                    <th className="py-2 pr-3 font-medium">No</th>
                    <th className="py-2 pr-3 font-medium">Bulan & Tahun H</th>
                    {COLUMNS.map((c) => (
                      <th key={c.id} className="px-2 py-2 text-center font-medium">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r, i) => {
                    const diff = r.starts[a] !== r.starts[b];
                    return (
                      <tr key={`${r.year}-${r.month}`} className={"border-t border-separator " + (mark && diff ? "bg-warning-soft/60" : "")}>
                        <td className="py-1.5 pr-3 tabular-nums text-muted">{i + 1}</td>
                        <td className="py-1.5 pr-3">
                          <div className="font-medium">{HIJRI_MONTHS[r.month - 1]}</div>
                          <div className="text-xs text-muted">{r.year} H</div>
                        </td>
                        {COLUMNS.map((c) => {
                          const hl = mark && diff && (c.id === a ? "bg-sky-500/20 font-semibold" : c.id === b ? "bg-red-500/15 font-semibold" : "");
                          return (
                            <td key={c.id} className={"px-2 py-1.5 text-center tabular-nums " + (hl || "")}>
                              {shortDate(r.starts[c.id])}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-muted">
              Tanggal 1 bulan Hijriah (Masehi) dari CalendarService (@persislabs/persis-times) — sama dengan Almanak →
              Perbandingan di PERSIS Times.
            </p>
          </Panel>
        </>
      )}
    </>
  );
}
