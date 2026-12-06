"use client";

import {Card} from "@heroui/react";
import {useSearchParams} from "next/navigation";
import {useMemo, useState} from "react";

import {PageHeader, Panel} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {criteriaLabel, hijriFromJdn, HIJRI_MONTHS, jdnFromGregorian, todayJdn} from "@/lib/hijri";
import {HOLIDAY_YEARS, HOLIDAYS, holidaysOf} from "@/lib/holidays";
import type {Holiday} from "@/lib/holidays";
import {queryNumber} from "@/lib/query";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const DAYS: [string, string][] = [
  ["A", "AHAD"],
  ["S", "SENIN"],
  ["S", "SELASA"],
  ["R", "RABU"],
  ["K", "KAMIS"],
  ["J", "JUMAT"],
  ["S", "SABTU"],
];
const DAY_NAMES = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** Singkatan bulan Hijriah untuk sel tanggal 1. */
const HIJRI_SHORT = ["Muh", "Shf", "RAw", "RAk", "JUl", "JAk", "Rjb", "Syb", "Rmd", "Syw", "Zqd", "Zhj"];

const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

type Cell = {day: number; date: string; dow: number; jdn: number; hijriDay: number; hijriMonth: number} | null;

function monthGrid(year: number, month: number, hijri: (jdn: number) => {day: number; month: number}): Cell[][] {
  const first = jdnFromGregorian(year, month, 1);
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const firstDow = (first + 1) % 7; // JDN 0 = Senin → Ahad = 0
  const rows: Cell[][] = [];
  let row: Cell[] = Array.from({length: firstDow}, () => null);
  for (let d = 1; d <= count; d++) {
    const jdn = first + d - 1;
    const h = hijri(jdn);
    row.push({day: d, date: iso(year, month, d), dow: (firstDow + d - 1) % 7, jdn, hijriDay: h.day, hijriMonth: h.month});
    if (row.length === 7) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length) {
    rows.push([...row, ...Array.from({length: 7 - row.length}, () => null)]);
  }
  return rows;
}

const CELL_STYLE = {
  libur: "bg-red-500/10",
  cuti: "bg-amber-400/20",
};

export function MasehiView() {
  const params = useSearchParams();
  const {location, criteria} = useSettings();
  const [today] = useState(() => todayJdn(tzMinutes(location)));
  const [currentYear] = useState(() => new Date().getFullYear());
  const y = Math.max(1, Math.floor(queryNumber(params, "y") ?? currentYear));

  const holidays = useMemo(() => holidaysOf(y), [y]);
  const data = HOLIDAYS[y];

  const months = useMemo(() => {
    const cache = new Map<number, {day: number; month: number}>();
    const hijri = (jdn: number) => {
      let h = cache.get(jdn);
      if (!h) {
        h = hijriFromJdn(criteria, jdn);
        cache.set(jdn, h);
      }
      return h;
    };
    return MONTHS.map((name, i) => {
      const m = i + 1;
      const grid = monthGrid(y, m, hijri);
      const firstH = hijriFromJdn(criteria, jdnFromGregorian(y, m, 1));
      const lastH = hijriFromJdn(criteria, jdnFromGregorian(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()));
      const hijriRange =
        firstH.year === lastH.year
          ? `${HIJRI_MONTHS[firstH.month - 1]} – ${HIJRI_MONTHS[lastH.month - 1]} ${lastH.year} H`
          : `${HIJRI_MONTHS[firstH.month - 1]} ${firstH.year} – ${HIJRI_MONTHS[lastH.month - 1]} ${lastH.year} H`;
      const list: Holiday[] = [];
      grid.flat().forEach((c) => c && holidays?.get(c.date)?.forEach((h) => list.push(h)));
      return {name, m, grid, hijriRange, list};
    });
  }, [y, criteria, holidays]);

  return (
    <>
      <PageHeader title={`Kalender Masehi ${y}`}>
        <YearNav path="/masehi" value={y} />
      </PageHeader>

      <Panel className="mb-4">
        <div className="grid gap-2 text-sm">
          {data ? (
            <>
              <p>
                <b>{data.libur.length} hari libur nasional</b> dan <b>{data.cuti.length} hari cuti bersama</b> menurut{" "}
                {data.skb}.{" "}
                <a className="text-zamrud underline" href={data.source} rel="noreferrer" target="_blank">
                  Sumber
                </a>
              </p>
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span className="flex items-center gap-1.5">
                  <span className={"inline-block size-3 rounded-sm ring-1 ring-red-500/40 " + CELL_STYLE.libur} /> Libur nasional
                </span>
                <span className="flex items-center gap-1.5">
                  <span className={"inline-block size-3 rounded-sm ring-1 ring-amber-500/50 " + CELL_STYLE.cuti} /> Cuti bersama
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="inline-block size-3 rounded-sm bg-success-soft ring-1 ring-success/40" /> Jumat
                </span>
                <span>Angka kecil = tanggal Hijriah ({criteriaLabel(criteria)}, bisa diubah di Pengaturan)</span>
              </p>
            </>
          ) : (
            <p>
              SKB 3 Menteri tentang libur nasional dan cuti bersama tahun {y} belum tersedia di PERSIS Times (tersedia:{" "}
              {HOLIDAY_YEARS.join(", ")}). Kalender tetap ditampilkan dengan tanggal Hijriah ({criteriaLabel(criteria)}).
            </p>
          )}
          <p className="text-xs text-muted">
            Tanggal libur keagamaan Islam pada SKB mengikuti ketetapan pemerintah dan bisa berbeda dengan tanggal Hijriah
            menurut kriteria yang dipilih.
          </p>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        {months.map(({name, m, grid, hijriRange, list}) => (
          <Card key={`${y}-${m}`}>
            <Card.Content>
              <div className="mb-3 text-center">
                <h2 className="font-serif text-2xl font-bold text-malam">
                  {name} {y}
                </h2>
                <div className="text-sm text-muted">{hijriRange}</div>
              </div>
              <table className="w-full table-fixed border-collapse text-center">
                <thead>
                  <tr>
                    {DAYS.map((d, i) => (
                      <th
                        key={i}
                        className={"border border-separator py-1 text-xs font-semibold" + (i === 0 ? " text-red-600" : i === 5 ? " bg-success-soft text-success" : "")}
                      >
                        <span className="sm:hidden">{d[0]}</span>
                        <span className="hidden sm:inline">{d[1]}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grid.map((row, r) => (
                    <tr key={r}>
                      {row.map((cell, c) => {
                        if (!cell) {
                          return <td key={c} className="border border-separator" />;
                        }
                        const hs = holidays?.get(cell.date);
                        const libur = hs?.some((h) => h.kind === "libur");
                        const cuti = !libur && hs?.some((h) => h.kind === "cuti");
                        const red = c === 0 || libur;
                        const isToday = cell.jdn === today;
                        return (
                          <td
                            key={c}
                            aria-current={isToday ? "date" : undefined}
                            className={
                              "border border-separator px-0.5 py-1.5 align-top " +
                              (libur ? CELL_STYLE.libur : cuti ? CELL_STYLE.cuti : c === 5 ? "bg-success-soft" : "") +
                              (isToday ? " relative bg-kuningan/15 outline-2 -outline-offset-2 outline-kuningan" : "")
                            }
                            title={hs?.map((h) => `${h.kind === "libur" ? "Libur nasional" : "Cuti bersama"}: ${h.name}`).join("\n")}
                          >
                            <div className={"text-xl leading-tight font-semibold " + (red ? "text-red-600" : c === 5 ? "text-success" : "text-malam")}>{cell.day}</div>
                            <div className={"text-[0.65rem] leading-none " + (cell.hijriDay === 1 ? "font-semibold text-zamrud" : "text-muted")}>
                              {cell.hijriDay === 1 ? `1 ${HIJRI_SHORT[cell.hijriMonth - 1]}` : cell.hijriDay}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              {list.length > 0 && (
                <ul className="mt-3 grid gap-1.5 border-t border-separator pt-3 text-sm">
                  {list.map((h, i) => {
                    const [yy, mm, dd] = h.date.split("-").map(Number);
                    const dow = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay();
                    return (
                      <li key={i} className="flex items-start gap-2">
                        <span
                          className={
                            "mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[0.65rem] font-semibold " +
                            (h.kind === "libur" ? "bg-red-500/10 text-red-700" : "bg-amber-400/25 text-amber-800")
                          }
                        >
                          {h.kind === "libur" ? "LIBUR" : "CUTI"}
                        </span>
                        <span>
                          <b>
                            {DAY_NAMES[dow]}, {dd}
                          </b>{" "}
                          {h.name}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card.Content>
          </Card>
        ))}
      </div>
    </>
  );
}
