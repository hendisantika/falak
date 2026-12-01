"use client";

import Link from "next/link";
import {useParams} from "next/navigation";
import {useMemo} from "react";
import type {ReactNode} from "react";

import {PageHeader} from "@/components/ui";
import {Eclipse} from "@/lib/astro/solar-eclipse";

import {ECLIPSE_TYPES} from "../eclipse-shared";
import type {Bessel, EclipseInfo} from "../eclipse-shared";

export type EclipseContext = {
  info: EclipseInfo;
  calc: (t: number) => Bessel;
};

type Tab = "info" | "map";

const TABS: {key: Tab; label: string; suffix: string}[] = [
  {key: "info", label: "Info", suffix: ""},
  {key: "map", label: "Peta", suffix: "/map"},
];

export function EclipseShell({tab, children}: {tab: Tab; children: (ctx: EclipseContext) => ReactNode}) {
  const params = useParams<{date: string}>();
  const date = decodeURIComponent(params.date ?? "");

  const ctx = useMemo<EclipseContext | null>(() => {
    const eclipse = new Eclipse(date) as unknown as {
      isValid: () => boolean;
      info: () => EclipseInfo;
      calc: (t: number) => Bessel;
    };
    if (!eclipse.isValid()) {
      return null;
    }
    return {info: eclipse.info(), calc: (t) => eclipse.calc(t)};
  }, [date]);

  if (!ctx) {
    return (
      <>
        <PageHeader crumbs={[{label: "Daftar Gerhana", href: "/solar-eclipse"}]} title="Gerhana tidak ditemukan" />
        <p className="text-muted">
          Tidak ada gerhana matahari pada tanggal <code>{date}</code>. Pilih dari daftar gerhana.
        </p>
      </>
    );
  }

  const decade = Math.floor(Number(ctx.info.date.slice(0, 4)) / 10) * 10;

  return (
    <>
      <PageHeader
        crumbs={[
          {label: "Daftar Gerhana", href: `/solar-eclipse?y=${decade}`},
          {label: ctx.info.date},
        ]}
        title={`Gerhana Matahari ${ctx.info.date}`}
      >
        <span className="rounded-full bg-default px-3 py-1 text-sm">{ECLIPSE_TYPES[ctx.info.type]}</span>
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
            href={`/solar-eclipse/${ctx.info.date}${t.suffix}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {children(ctx)}
    </>
  );
}
