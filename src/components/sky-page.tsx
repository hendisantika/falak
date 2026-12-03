"use client";

import Link from "next/link";

import {SkyLive} from "@/components/sky-live";
import {PageHeader, Panel} from "@/components/ui";

/** Halaman Posisi Matahari/Bulan: posisi real time + tautan ke tabel Data Ephemeris. */
export function SkyPage({body}: {body: "sun" | "moon"}) {
  const name = body === "sun" ? "Matahari" : "Bulan";
  return (
    <>
      <PageHeader title={`Posisi ${name}`} />
      <SkyLive focus={body} />
      <Panel title="Tabel ephemeris">
        <p className="text-sm text-muted">
          Tabel ephemeris {name} per interval (bujur, RA, deklinasi, paralaks, semi diameter, dan lainnya) kini ada di menu{" "}
          <Link className="font-medium text-zamrud underline-offset-2 hover:underline" href={`/ephemeris?body=${body}`}>
            Data Ephemeris
          </Link>
          .
        </p>
      </Panel>
    </>
  );
}
