"use client";

import Link from "next/link";
import {useParams} from "next/navigation";
import {useMemo} from "react";
import type {ReactNode} from "react";

import {PageHeader} from "@/components/ui";
import {Hilal, MONTHS} from "@/lib/astro/hijriyah";

const MONTH_REGEX = /^(\d{1,4})-(\d{1,2})$/;

export type HilalInstance = InstanceType<typeof Hilal>;

export type HilalMonthContext = {
  hilal: HilalInstance;
  year: number;
  month: number;
  monthName: string;
};

type Tab = "local" | "id" | "map";

const TABS: {key: Tab; label: string; suffix: string}[] = [
  {key: "local", label: "Hilal Lokal", suffix: ""},
  {key: "id", label: "Wilayah Indonesia", suffix: "/id"},
  {key: "map", label: "Peta", suffix: "/map"},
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
      hilal: Hilal.create(year, month) as HilalInstance,
      year,
      month,
      monthName: `${MONTHS[month - 1].name} ${year}`,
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
      <nav aria-label="Tab hilal" className="mb-4 flex gap-1 border-b border-separator">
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

/** Pilihan hari relatif terhadap hari konjungsi (-1, 0, +1). */
export function DaySwitch({value, onChange}: {value: number; onChange: (day: number) => void}) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label="Hari">
      <span className="mr-1 text-sm text-muted">Hari</span>
      {[-1, 0, 1].map((d) => (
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

