"use client";

import {SelectField} from "@/components/ui";
import {HIJRI_CRITERIA} from "@/lib/hijri-criteria";
import {useSettings} from "@/lib/settings";

/** Pilihan kriteria kalender Hijriah (langsung tersimpan ke Pengaturan). MABIMS (PERSIS) = pilihan pertama/default. */
export function CriteriaSelect({className = "w-48"}: {className?: string}) {
  const {criteria, save} = useSettings();
  return (
    <SelectField
      className={className}
      label="Kriteria"
      options={HIJRI_CRITERIA.map((c) => ({id: c.id, label: c.label}))}
      value={criteria}
      onChange={(v) => save("criteria", v)}
    />
  );
}
