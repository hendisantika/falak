"use client";

import {Card} from "@heroui/react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {useState} from "react";

import {CriteriaSelect} from "@/components/criteria-select";
import {HijriyahCalendar} from "@/components/hijriyah-calendar";
import {CheckboxField, PageHeader} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {criteriaLabel, hijriFromJdn, outsideValidatedNote, todayJdn} from "@/lib/hijri";
import {queryNumber} from "@/lib/query";
import {useSettings} from "@/lib/settings";
import {enablePreciseHijri} from "@/lib/hijri-precise";
import {tzMinutes} from "@/lib/tz";

// Halaman ini bisa menjangkau tahun mana pun: di luar tabel 1–1799 H pakai CalendarService.
enablePreciseHijri();

const MONTHS = Array.from({length: 12}, (_, i) => i + 1);

/** Tab hisab hilal awal bulan (halaman /hilal/[tahun-bulan]). */
const HISAB_LINKS = [
  {label: "Lokasi", suffix: ""},
  {label: "Per provinsi / se-Indonesia", suffix: "/id"},
  {label: "Peta visibilitas", suffix: "/map"},
  {label: "Kurva visibilitas", suffix: "/curve"},
  {label: "Kurva Kastner", suffix: "/kastner"},
];

export function CalendarView() {
  const params = useSearchParams();
  const {location, criteria} = useSettings();
  const [showNote, setShowNote] = useState(false);

  const [currentYear] = useState(() => hijriFromJdn(criteria, todayJdn(tzMinutes(location))).year);
  const y = Math.max(1, Math.floor(queryNumber(params, "y") ?? currentYear));

  return (
    <>
      <PageHeader title={`Almanak · ${criteriaLabel(criteria)}`}>
        <CriteriaSelect />
        <CheckboxField isSelected={showNote} label="Keterangan" onChange={setShowNote} />
        <YearNav path="/calendar" value={y} />
      </PageHeader>
      {outsideValidatedNote(y) && <p className="mb-4 rounded-xl bg-warning-soft px-4 py-3 text-sm">{outsideValidatedNote(y)}</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {MONTHS.map((m) => (
          <Card key={`${y}-${m}`}>
            <Card.Content>
              <HijriyahCalendar criteria={criteria} loc={location} month={m} showNote={showNote} year={y} />
              <nav
                aria-label={`Hisab hilal awal bulan ${m}/${y} H`}
                className="mt-3 flex flex-wrap items-center gap-x-1 gap-y-1.5 border-t border-separator pt-3 text-xs"
              >
                <span className="mr-1 font-semibold text-muted">Hisab hilal:</span>
                {HISAB_LINKS.map((l) => (
                  <Link
                    key={l.suffix}
                    className="rounded-full bg-zamrud/10 px-2.5 py-1 text-zamrud hover:bg-zamrud/20"
                    href={`/hilal/${y}-${m}${l.suffix}`}
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
            </Card.Content>
          </Card>
        ))}
      </div>
    </>
  );
}
