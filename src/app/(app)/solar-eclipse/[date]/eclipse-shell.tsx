"use client";

import Link from "next/link";
import {useParams} from "next/navigation";
import {useMemo} from "react";
import type {ReactNode} from "react";

import {PageHeader} from "@/components/ui";
import {eclipseDate, findByDate, globalEclipse} from "@/lib/eclipse";
import type {SolarEclipseGlobalResult} from "@/lib/eclipse";
import {HIJRI_MONTHS} from "@/lib/hijri-criteria";

import {HIJRI_ID} from "../eclipse-shared";

export type EclipseContext = {
  year: number;
  month: number;
  /** "1448-2" — dipakai untuk tautan antartab. */
  id: string;
  date: string;
  global: SolarEclipseGlobalResult;
};

type Tab = "info" | "local" | "map" | "animation";

const TABS: {key: Tab; label: string; suffix: string}[] = [
  {key: "info", label: "Global", suffix: ""},
  {key: "local", label: "Lokal", suffix: "/local"},
  {key: "map", label: "Peta", suffix: "/map"},
  {key: "animation", label: "Animasi Lokal", suffix: "/animation"},
];

export function EclipseShell({tab, children}: {tab: Tab; children: (ctx: EclipseContext) => ReactNode}) {
  const params = useParams<{date: string}>();
  const raw = decodeURIComponent(params.date ?? "");

  const ctx = useMemo<EclipseContext | null>(() => {
    const h = raw.match(HIJRI_ID);
    const ym = h ? {year: Number(h[1]), month: Number(h[2])} : findByDate(raw);
    if (!ym || ym.month < 1 || ym.month > 12) {
      return null;
    }
    const global = globalEclipse(ym.year, ym.month);
    if (!global) {
      return null;
    }
    return {...ym, id: `${ym.year}-${ym.month}`, date: eclipseDate(global), global};
  }, [raw]);

  if (!ctx) {
    return (
      <>
        <PageHeader crumbs={[{label: "Daftar Gerhana", href: "/solar-eclipse"}]} title="Gerhana tidak ditemukan" />
        <p className="text-muted">
          Tidak ada gerhana Matahari pada <code>{raw}</code>. Pilih dari daftar gerhana.
        </p>
      </>
    );
  }

  const monthName = `${HIJRI_MONTHS[ctx.month - 1]} ${ctx.year} H`;

  return (
    <>
      <PageHeader
        crumbs={[
          {label: "Daftar Gerhana", href: `/solar-eclipse?y=${ctx.year}`},
          {label: monthName},
        ]}
        title={`Gerhana Matahari ${ctx.date}`}
      >
        <span className="rounded-full bg-default px-3 py-1 text-sm">{ctx.global.jenis}</span>
      </PageHeader>
      <nav aria-label="Tab gerhana" className="mb-4 flex gap-1 border-b border-separator">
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
            href={`/solar-eclipse/${ctx.id}${t.suffix}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children(ctx)}
    </>
  );
}
