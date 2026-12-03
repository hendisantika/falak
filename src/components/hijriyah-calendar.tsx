"use client";

import {Calendar, ChevronLeft, ChevronRight} from "@gravity-ui/icons";
import {Button} from "@heroui/react";
import {useEffect, useMemo, useState} from "react";

import {hijriFromJdn, HIJRI_MONTHS, HIJRI_MONTHS_ARABIC, jdnToUtcMs, monthInfo, todayJdn} from "@/lib/hijri";
import type {HijriCriteria} from "@/lib/hijri";
import {hms, jdToDate, toArab} from "@/lib/astro/time";
import type {HilalNote} from "@/lib/hilal-note";
import {importantDates, importantDayMap} from "@/lib/important-dates";
import type {ImportantKind} from "@/lib/important-dates";
import moment from "@/lib/moment";
import type {LocationSetting} from "@/lib/settings";

const DAYS: [string, string][] = [
  ["A", "AHAD"],
  ["S", "SENIN"],
  ["S", "SELASA"],
  ["R", "RABU"],
  ["K", "KAMIS"],
  ["J", "JUMAT"],
  ["S", "SABTU"],
];

const PASARAN = ["PON", "WAGE", "KLIWON", "LEGI", "PAHING"];

type Cell = {
  d: number;
  isToday: boolean;
  dArab: string;
  mDay: number;
  pekan: string;
  isActive: boolean;
  /** Tanggal penting (hari raya / puasa sunah / haram puasa) pada tanggal ini. */
  mark?: {title: string; kind: ImportantKind};
};

/** Warna penanda tanggal penting (sel kalender & daftar). */
export const IMPORTANT_STYLE: Record<ImportantKind, {cell: string; dot: string; label: string}> = {
  ied: {cell: "bg-danger-soft", dot: "bg-danger", label: "Hari raya"},
  ramadan: {cell: "bg-accent-soft", dot: "bg-accent", label: "Awal Ramadhan"},
  sunnah: {cell: "bg-sky-500/15", dot: "bg-sky-500", label: "Saum sunah"},
  forbidden: {cell: "bg-warning-soft", dot: "bg-warning", label: "Haram berpuasa"},
};

export type HijriMonth = {year?: number; month?: number};

/** Bulan Hijriah (kriteria PERSIS Times) sebagai matriks pekan × hari. `year`/`month` kosong = bulan ini. */
export function useHijriMonth(
  loc: LocationSetting,
  criteria: HijriCriteria,
  year?: number,
  month?: number,
  withNote = false,
) {
  const offset = loc.offset || 420;
  // Bulan ini dihitung sekali per render pertama (nilai "hari ini" tidak perlu reaktif).
  const [todayValue] = useState(() => todayJdn(offset));

  const base = useMemo(() => {
    let y = year;
    let m = month;
    if (y === undefined || m === undefined) {
      const today = hijriFromJdn(criteria, todayValue);
      y = today.year;
      m = today.month;
    }
    const info = monthInfo(criteria, y, m);
    const prevCount = info.start - monthInfo(criteria, y, m - 1).start;

    // jd = JDN sehari SEBELUM tanggal 1; dow = kolom (Ahad = 0) tanggal 1 dikurangi 1.
    const jd = info.start - 1;
    const dow = (jd + 1) % 7;
    const marks = importantDayMap(info.month);
    const weeks = Math.floor((dow + info.count) / 7) + 1;
    const matrix: Cell[][] = [];
    for (let w = 0; w < weeks; w++) {
      if (dow === 6 && w === 0) {
        continue;
      }
      const row: Cell[] = [];
      for (let i = 0; i < 7; i++) {
        const x = w * 7 + i;
        const d = x - dow;
        let dd = d;
        if (d < 1) {
          dd = d + prevCount;
        } else if (d > info.count) {
          dd = d - info.count;
        }
        const jdn = x - dow + jd;
        row.push({
          d,
          isToday: jdn === todayValue,
          dArab: toArab(dd),
          mDay: new Date(jdnToUtcMs(jdn)).getUTCDate(),
          pekan: PASARAN[(jdn + 3) % 5],
          isActive: d >= 1 && d <= info.count,
          mark: d >= 1 && d <= info.count ? marks.get(d) : undefined,
        });
      }
      if (row.some((c) => c.isActive)) {
        matrix.push(row);
      }
    }

    const fmt = (ms: number, f: string) => moment(ms).utc().format(f);
    const important = importantDates(criteria, info.year, info.month).map((x) => ({
      key: x.title,
      kind: x.kind,
      title: `${x.title}: ${x.from === x.to ? x.from : `${x.from}-${x.to}`} ${HIJRI_MONTHS[info.month - 1]} ${info.year} H`,
      masehi:
        x.startJdn === x.endJdn
          ? `${fmt(jdnToUtcMs(x.startJdn), "dddd, D MMMM YYYY")} M`
          : `${fmt(jdnToUtcMs(x.startJdn), "dddd, D MMMM YYYY")} M – ${fmt(jdnToUtcMs(x.endJdn), "dddd, D MMMM YYYY")} M`,
    }));
    return {
      year: info.year,
      month: info.month,
      name: `${HIJRI_MONTHS_ARABIC[info.month - 1]} ${toArab(info.year)}`,
      latin: `${HIJRI_MONTHS[info.month - 1]} ${info.year} H`,
      masehi: `${fmt(jdnToUtcMs(info.start), "D MMM YYYY")} – ${fmt(jdnToUtcMs(info.start + info.count - 1), "D MMM YYYY")}`,
      matrix,
      important,
    };
  }, [criteria, year, month, todayValue]);

  // Catatan hilal butuh tabel Bulan ELPMPP02 (±1,2 MB): dimuat setelah kalender tampil.
  const noteKey = withNote ? `${base.year}/${base.month}/${loc.lat}/${loc.lon}/${loc.height}/${offset}` : null;
  const [loaded, setLoaded] = useState<{key: string; note: HilalNote} | null>(null);
  useEffect(() => {
    if (!noteKey) {
      return;
    }
    let cancelled = false;
    import("@/lib/hilal-note").then(({hilalNote}) => {
      if (!cancelled) {
        setLoaded({key: noteKey, note: hilalNote(base.year, base.month, loc)});
      }
    });
    return () => {
      cancelled = true;
    };
  }, [noteKey, base.year, base.month, loc]);

  const note = loaded && loaded.key === noteKey ? loaded.note : null;
  return {
    ...base,
    noteLoading: !!noteKey && !note,
    note: note && {
      conjunction: moment(jdToDate(note.conjunction)).utcOffset(offset).format("dddd, D MMMM YYYY [pukul] HH:mm:ss"),
      sunset: moment(jdToDate(note.sunset)).utcOffset(offset).format("D MMM YYYY HH:mm:ss"),
      alt: note.altitude.toFixed(4),
      elongation: note.elongation.toFixed(4),
      age: note.age > 0 ? hms(note.age, 0, true) : "-",
    },
  };
}

export function HijriyahCalendar({
  loc,
  criteria,
  year,
  month,
  showNote = false,
  showImportant = true,
  onNavigate,
}: {
  loc: LocationSetting;
  criteria: HijriCriteria;
  year?: number;
  month?: number;
  showNote?: boolean;
  /** Tampilkan daftar Tanggal Penting di bawah kalender (penanda sel selalu tampil). */
  showImportant?: boolean;
  /** Jika diisi, tombol navigasi bulan ditampilkan. `undefined` = bulan sekarang. */
  onNavigate?: (value: HijriMonth) => void;
}) {
  const info = useHijriMonth(loc, criteria, year, month, showNote);

  function nav(step: -1 | 0 | 1) {
    if (!onNavigate) {
      return;
    }
    if (step === 0) {
      onNavigate({});
      return;
    }
    let y = info.year;
    let m = info.month + step;
    if (m < 1) {
      y--;
      m = 12;
    } else if (m > 12) {
      y++;
      m = 1;
    }
    onNavigate({year: y, month: m});
  }

  return (
    <div className="w-full">
      <div className="relative mb-3 text-center">
        {onNavigate && (
          <Button
            isIconOnly
            aria-label="Bulan ini"
            className="absolute left-0 top-0"
            size="sm"
            variant="ghost"
            onPress={() => nav(0)}
          >
            <Calendar />
          </Button>
        )}
        <div className={"flex items-center justify-center gap-1 sm:gap-2 " + (onNavigate ? "px-9" : "")}>
          {onNavigate && (
            <Button isIconOnly aria-label="Bulan sebelumnya" size="sm" variant="ghost" onPress={() => nav(-1)}>
              <ChevronLeft />
            </Button>
          )}
          <span className="font-arabic text-2xl font-bold text-malam sm:text-3xl">{info.name}</span>
          {onNavigate && (
            <Button isIconOnly aria-label="Bulan berikutnya" size="sm" variant="ghost" onPress={() => nav(1)}>
              <ChevronRight />
            </Button>
          )}
        </div>
        <div className="text-sm text-muted">
          {info.latin} · {info.masehi}
        </div>
      </div>

      <table className="w-full table-fixed border-collapse text-center">
        <thead>
          <tr>
            {DAYS.map((d, i) => (
              <th key={i} className={"border border-separator py-1 text-xs font-semibold" + (i === 0 ? " text-red-600" : "")}>
                <span className="sm:hidden">{d[0]}</span>
                <span className="hidden sm:inline">{d[1]}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {info.matrix.map((row, r) => (
            <tr key={r}>
              {row.map((cell, c) => (
                <td
                  key={c}
                  aria-current={cell.isToday ? "date" : undefined}
                  title={cell.mark?.title}
                  className={
                    "border border-separator px-0.5 py-1 align-top " +
                    (cell.isActive ? "" : "opacity-25") +
                    (cell.mark ? ` ${IMPORTANT_STYLE[cell.mark.kind].cell}` : c === 5 && cell.isActive ? " bg-success-soft" : "") +
                    (cell.isToday ? " relative bg-kuningan/15 outline-2 -outline-offset-2 outline-kuningan" : "")
                  }
                >
                  <div className={"text-[0.7rem] leading-none " + (c === 0 ? "text-red-600/80" : "text-muted")}>{cell.mDay}</div>
                  <div className={"font-arabic text-2xl leading-tight " + (c === 0 ? "text-red-600" : "text-malam")}>{cell.dArab}</div>
                  <div className="text-[0.55rem] leading-none text-muted">{cell.pekan}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {showImportant && info.important.length > 0 && (
        <div className="mt-3">
          <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
            Tanggal Penting — {info.latin}
          </h3>
          <ul className="space-y-1.5 text-sm">
            {info.important.map((x) => (
              <li key={x.key} className="flex gap-2">
                <span aria-hidden className={`mt-1.5 size-2 shrink-0 rounded-full ${IMPORTANT_STYLE[x.kind].dot}`} />
                <span>
                  <span className="font-medium">{x.title}</span>
                  <br />
                  <span className="text-muted">{x.masehi}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {info.note && (
        <p className="mt-2 text-xs text-muted">
          Ijtimak: <b className="text-foreground">{info.note.conjunction}</b>. Saat ghurub{" "}
          <b className="text-foreground">{info.note.sunset}</b> di lokasi Anda, tinggi hilal (mar&apos;i) ={" "}
          <b className="text-foreground">{info.note.alt}°</b>, elongasi ={" "}
          <b className="text-foreground">{info.note.elongation}°</b> dan umur bulan ={" "}
          <b className="text-foreground">{info.note.age}</b>.
        </p>
      )}
      {info.noteLoading && <p className="mt-2 min-h-8 animate-pulse text-xs text-muted">Menghitung data hilal (ijtimak, tinggi hilal saat ghurub)…</p>}
    </div>
  );
}
