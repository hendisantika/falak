"use client";

import Link from "next/link";
import {useParams} from "next/navigation";
import {useMemo} from "react";
import type {ReactNode} from "react";

import {HIJRI_ID} from "@/app/(app)/solar-eclipse/eclipse-shared";
import {PageHeader} from "@/components/ui";
import {HIJRI_MONTHS} from "@/lib/hijri-criteria";
import {globalLunar, LUNAR_KIND_LABELS, lunarDate, lunarKind, PENUMBRAL_NOTE, FAINT_PENUMBRAL_NOTE, isFaintPenumbral} from "@/lib/lunar-eclipse";
import type {LunarEclipseGlobalResult} from "@/lib/lunar-eclipse";

export type LunarContext = {
  year: number;
  month: number;
  /** "1450-8" — dipakai untuk tautan antartab. */
  id: string;
  /** Tanggal puncak (UT) "YYYY-MM-DD". */
  date: string;
  global: LunarEclipseGlobalResult;
};

type Tab = "info" | "local" | "map" | "animation";

const TABS: {key: Tab; label: string; suffix: string}[] = [
  {key: "info", label: "Global", suffix: ""},
  {key: "local", label: "Lokal", suffix: "/local"},
  {key: "map", label: "Peta", suffix: "/map"},
  {key: "animation", label: "Animasi", suffix: "/animation"},
];

export function LunarShell({tab, children}: {tab: Tab; children: (ctx: LunarContext) => ReactNode}) {
  const params = useParams<{id: string}>();
  const raw = decodeURIComponent(params.id ?? "");

  const ctx = useMemo<LunarContext | null>(() => {
    const h = raw.match(HIJRI_ID);
    if (!h) {
      return null;
    }
    const year = Number(h[1]);
    const month = Number(h[2]);
    if (month < 1 || month > 12) {
      return null;
    }
    const global = globalLunar(year, month);
    return global ? {year, month, id: `${year}-${month}`, date: lunarDate(global), global} : null;
  }, [raw]);

  if (!ctx) {
    return (
      <>
        <PageHeader crumbs={[{label: "Daftar Gerhana Bulan", href: "/lunar-eclipse"}]} title="Gerhana tidak ditemukan" />
        <p className="text-muted">
          Tidak ada gerhana Bulan pada <code>{raw}</code>. Pilih dari daftar gerhana.
        </p>
      </>
    );
  }

  const monthName = `${HIJRI_MONTHS[ctx.month - 1]} ${ctx.year} H`;

  return (
    <>
      <PageHeader
        crumbs={[{label: "Daftar Gerhana Bulan", href: `/lunar-eclipse?y=${ctx.year}`}, {label: monthName}]}
        title={`Gerhana Bulan ${ctx.date}`}
      >
        <span className="rounded-full bg-default px-3 py-1 text-sm">{LUNAR_KIND_LABELS[lunarKind(ctx.global.jenis)]}</span>
      </PageHeader>
      <nav aria-label="Tab gerhana" className="mb-4 flex gap-1 border-b border-separator">
        {TABS.map((t) => (
          <Link
            key={t.key}
            aria-current={t.key === tab ? "page" : undefined}
            className={
              "-mb-px border-b-2 px-3 py-2 text-sm transition-colors " +
              (t.key === tab ? "border-accent font-medium text-foreground" : "border-transparent text-muted hover:text-foreground")
            }
            href={`/lunar-eclipse/${ctx.id}${t.suffix}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {lunarKind(ctx.global.jenis) === "penumbral" && (
        <p className="mb-4 rounded-xl bg-kuningan/10 p-3 text-sm ring-1 ring-kuningan/30" role="note">
          <span className="font-semibold">Gerhana penumbra.</span> {PENUMBRAL_NOTE}
          {isFaintPenumbral(ctx.global) && <> {FAINT_PENUMBRAL_NOTE}</>}
        </p>
      )}
      {children(ctx)}
    </>
  );
}
