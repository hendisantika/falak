import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {EphemerisView} from "@/components/ephemeris-view";

export const metadata: Metadata = {title: "Posisi Matahari"};

export default function SunPage() {
  return (
    <ClientView>
      <EphemerisView body="sun" />
    </ClientView>
  );
}
