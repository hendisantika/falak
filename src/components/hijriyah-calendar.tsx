"use client";

import {Calendar, ChevronLeft, ChevronRight} from "@gravity-ui/icons";
import {Button} from "@heroui/react";
import {useMemo} from "react";

import {Criteria, Hijriah, MONTHS} from "@/lib/astro/hijriyah";
import {Globe, R2D} from "@/lib/astro/horison";
import {dateToJD, hms, jdToCalendar, jdToDate, toArab} from "@/lib/astro/time";
import moment from "@/lib/moment";
import type {CriteriaSetting, LocationSetting} from "@/lib/settings";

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

type MonthInfo = {
  year: number;
  month: number;
  jd: number;
  count: number;
  prevCount: number;
  sunSet: number;
  alt: number;
  elongation: number;
  age: number;
  conjunction: number;
};

type Cell = {
  d: number;
  isToday: boolean;
  dArab: string;
  mDay: number;
  pekan: string;
  isActive: boolean;
};

export type HijriMonth = {year?: number; month?: number};

export function useHijriMonth(
  loc: LocationSetting,
  criteria: CriteriaSetting,
  year?: number,
  month?: number,
) {
  return useMemo(() => {
    const h = new Hijriah(new Criteria({...criteria}));
    const info = h.calcMonth(Globe.fromLoc(loc), year, month) as MonthInfo;

    const offset = loc.offset || 420;
    const jd = Math.floor(info.jd + 0.5 + offset / (24 * 60));
    const todayJd = Math.floor(dateToJD(new Date()) + 0.5 + offset / (24 * 60));
    const dow = (jd + 1) % 7;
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
          dd = d + info.prevCount;
        } else if (d > info.count) {
          dd = d - info.count;
        }
        const {day} = jdToCalendar(x - dow + jd);
        const pekan = (x - dow + jd + 3) % 5;
        row.push({
          d,
          isToday: x - dow + jd === todayJd,
          dArab: toArab(dd),
          mDay: Math.floor(day),
          pekan: PASARAN[pekan],
          isActive: d >= 1 && d <= info.count,
        });
      }
      matrix.push(row);
    }

    return {
      year: info.year,
      month: info.month,
      name: `${MONTHS[info.month - 1].name} ${toArab(info.year)}`,
      masehi: `${moment(jdToDate(jd)).format("MMMM YYYY")} - ${moment(jdToDate(jd + info.count)).format("MMMM YYYY")}`,
      matrix,
      conjunction: moment(jdToDate(info.conjunction))
        .utcOffset(offset)
        .format("dddd, D MMMM YYYY [pukul] HH:mm:ss"),
      sunset: moment(jdToDate(info.sunSet)).utcOffset(offset).format("D MMM YYYY HH:mm:ss"),
      alt: (info.alt * R2D).toFixed(4),
      elongation: (info.elongation * R2D).toFixed(4),
      age: info.age > 0 ? hms(info.age * 24, 0, true) : "-",
    };
  }, [loc, criteria, year, month]);
}

export function HijriyahCalendar({
  loc,
  criteria,
  year,
  month,
  showNote = false,
  onNavigate,
}: {
  loc: LocationSetting;
  criteria: CriteriaSetting;
  year?: number;
  month?: number;
  showNote?: boolean;
  /** Jika diisi, tombol navigasi bulan ditampilkan. `undefined` = bulan sekarang. */
  onNavigate?: (value: HijriMonth) => void;
}) {
  const info = useHijriMonth(loc, criteria, year, month);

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
        <div className="text-sm text-muted">{info.masehi}</div>
      </div>

      <table className="w-full table-fixed border-collapse text-center">
        <thead>
          <tr>
            {DAYS.map((d, i) => (
              <th key={i} className="border border-separator py-1 text-xs font-semibold">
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
                  className={
                    "border border-separator px-0.5 py-1 align-top " +
                    (cell.isActive ? "" : "opacity-25") +
                    (c === 5 && cell.isActive ? " bg-success-soft" : "") +
                    (cell.isToday ? " relative bg-kuningan/15 outline-2 -outline-offset-2 outline-kuningan" : "")
                  }
                >
                  <div className="text-[0.7rem] leading-none text-muted">{cell.mDay}</div>
                  <div className="font-arabic text-2xl leading-tight text-malam">{cell.dArab}</div>
                  <div className="text-[0.55rem] leading-none text-muted">{cell.pekan}</div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {showNote && (
        <p className="mt-2 text-xs text-muted">
          Konjungsi: <b className="text-foreground">{info.conjunction}</b>. Pada saat Maghrib tanggal{" "}
          <b className="text-foreground">{info.sunset}</b>, altitude bulan ={" "}
          <b className="text-foreground">{info.alt}°</b>, elongasi ={" "}
          <b className="text-foreground">{info.elongation}°</b> dan umur bulan ={" "}
          <b className="text-foreground">{info.age}</b>.
        </p>
      )}
    </div>
  );
}
