import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {JulianDayView} from "./julian-day-view";

export const metadata: Metadata = {title: "Julian Day"};

export default function JulianDayPage() {
  return (
    <ClientView>
      <JulianDayView />
    </ClientView>
  );
}
