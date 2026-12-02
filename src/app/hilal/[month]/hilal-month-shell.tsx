"use client";

import Link from "next/link";
import {useParams} from "next/navigation";
import {useMemo} from "react";
import type {ReactNode} from "react";

import {PageHeader} from "@/components/ui";
import {HIJRI_MONTHS} from "@/lib/hijri-criteria";

const MONTH_REGEX = /^(\d{1,4})-(\d{1,2})$/;

export type HilalMonthContext = {
  year: number;
  month: number;
  monthName: string;
};

type Tab = "local" | "id" | "map" | "curve" | "kastner";

const TABS: {key: Tab; label: string; suffix: string}[] = [
  {key: "local", label: "Hisab sesuai Lokasi", suffix: ""},
  {key: "id", label: "Hisab per-Provinsi / se-Indonesia", suffix: "/id"},
  {key: "map", label: "Peta Visibilitas", suffix: "/map"},
  {key: "curve", label: "Kurva Visibilitas", suffix: "/curve"},
  {key: "kastner", label: "Kurva Kastner", suffix: "/kastner"},
];

export function HilalMonthShell({tab, children}: {tab: Tab; children: (ctx: HilalMonthContext) => ReactNode}) {
  const params = useParams<{month: string}>();
  const raw = decodeURIComponent(params.month ?? "");

  const ctx = useMemo<HilalMonthContext | null>(() => {
    const match = raw.match(MONTH_REGEX);
    if (!match) {
      return null;
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    if (year < 1 || month < 1 || month > 12) {
      return null;
    }
    return {
      year,
      month,
      monthName: `${HIJRI_MONTHS[month - 1]} ${year}`,
    };
  }, [raw]);

  if (!ctx) {
    return (
      <>
        <PageHeader crumbs={[{label: "Fase Bulan", href: "/hilal"}]} title="Bulan tidak valid" />
        <p className="text-muted">
          Format bulan harus <code>tahun-bulan</code>, mis. <code>/hilal/1448-9</code>.
        </p>
      </>
    );
  }

  return (
    <>
      <PageHeader
        crumbs={[
          {label: "Fase Bulan", href: `/hilal?y=${ctx.year}`},
          {label: ctx.monthName},
        ]}
        title={`Hilal ${ctx.monthName} H`}
      />
      <nav aria-label="Tab hilal" className="mb-4 flex flex-wrap gap-1 border-b border-separator">
        {TABS.map((t) => (
          <Link
            key={t.key}
            aria-current={t.key === tab ? "page" : undefined}
            className={
              "-mb-px border-b-2 px-3 py-2 text-sm transition-colors " +
              (t.key === tab
                ? "border-accent font-medium text-foreground"
                : "border-transparent text-muted hover:text-foreground")
            }
            href={`/hilal/${ctx.year}-${ctx.month}${t.suffix}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children(ctx)}
    </>
  );
}

const DAYS = [-1, 0, 1, 2];

/** "Tambah hari" PERSIS Times: hari ghurub relatif terhadap hari ijtimak. */
export function DaySwitch({value, onChange}: {value: number; onChange: (day: number) => void}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Tambah hari">
      <span className="mr-1 text-sm text-muted">Tambah hari</span>
      {DAYS.map((d) => (
        <button
          key={d}
          aria-pressed={d === value}
          className={
            "h-8 min-w-8 rounded-lg px-2 text-sm tabular-nums transition-colors " +
            (d === value ? "bg-accent text-accent-foreground" : "bg-default/60 hover:bg-default")
          }
          type="button"
          onClick={() => onChange(d)}
        >
          {d > 0 ? `+${d}` : d}
        </button>
      ))}
    </div>
  );
}
