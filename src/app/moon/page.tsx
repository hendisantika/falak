import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {EphemerisView} from "@/components/ephemeris-view";

export const metadata: Metadata = {title: "Posisi Bulan"};

export default function MoonPage() {
  return (
    <ClientView>
      <EphemerisView body="moon" />
    </ClientView>
  );
}
