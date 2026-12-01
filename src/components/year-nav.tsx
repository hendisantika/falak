"use client";

import {ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight} from "@gravity-ui/icons";
import {useRouter} from "next/navigation";
import {useState} from "react";

import {NavLinks} from "@/components/ui";
import {withQuery} from "@/lib/query";

/** Navigasi tahun/dekade: « ‹ [input] › » — pengganti pagination + input di versi Nuxt. */
export function YearNav({
  path,
  value,
  step = 1,
  bigStep = 10,
  min = 1,
  max = Infinity,
  first,
  last,
  param = "y",
}: {
  path: string;
  value: number;
  step?: number;
  bigStep?: number;
  min?: number;
  max?: number;
  /** Tujuan tombol «; default value - bigStep. */
  first?: number;
  /** Tujuan tombol »; default value + bigStep. */
  last?: number;
  param?: string;
}) {
  const router = useRouter();
  const [text, setText] = useState(String(value));
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setText(String(value));
  }
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.floor(v)));
  const href = (v: number) => withQuery(path, {[param]: clamp(v)});

  function submit() {
    const n = Number(text);
    if (Number.isFinite(n)) {
      router.push(href(n));
    } else {
      setText(String(value));
    }
  }

  return (
    <div className="flex items-center gap-1">
      <NavLinks
        links={[
          {href: href(first ?? value - bigStep), label: <ChevronsLeft />, title: `-${bigStep}`},
          {href: href(value - step), label: <ChevronLeft />, title: `-${step}`},
        ]}
      />
      <input
        aria-label="Tahun"
        className="h-8 w-20 rounded-lg border border-field-border bg-field px-2 text-center text-sm tabular-nums"
        inputMode="numeric"
        value={text}
        onBlur={submit}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            submit();
          }
        }}
      />
      <NavLinks
        links={[
          {href: href(value + step), label: <ChevronRight />, title: `+${step}`},
          {href: href(last ?? value + bigStep), label: <ChevronsRight />, title: `+${bigStep}`},
        ]}
      />
    </div>
  );
}
