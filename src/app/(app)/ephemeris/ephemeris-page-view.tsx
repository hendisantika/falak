"use client";

import {useSearchParams} from "next/navigation";

import {EphemerisView} from "@/components/ephemeris-view";
import {NavLinks, PageHeader} from "@/components/ui";

/** Data Ephemeris: satu halaman tabel untuk Matahari atau Bulan (?body=sun|moon). */
export function EphemerisPageView() {
  const params = useSearchParams();
  const body = params.get("body") === "moon" ? "moon" : "sun";
  return (
    <>
      <PageHeader title="Data Ephemeris">
        <div aria-label="Objek" className="flex items-center gap-2 text-sm" role="group">
          <span className="text-muted">Objek</span>
          <NavLinks
            links={[
              {href: "/ephemeris?body=sun", label: "Matahari", active: body === "sun"},
              {href: "/ephemeris?body=moon", label: "Bulan", active: body === "moon"},
            ]}
          />
        </div>
      </PageHeader>
      {/* key: pilihan kolom berbeda per objek. */}
      <EphemerisView key={body} body={body} />
    </>
  );
}
