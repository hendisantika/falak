import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {EphemerisPageView} from "./ephemeris-page-view";

export const metadata: Metadata = {title: "Data Ephemeris"};

export default function EphemerisPage() {
  return (
    <ClientView>
      <EphemerisPageView />
    </ClientView>
  );
}
