import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {CalendarView} from "./calendar-view";

export const metadata: Metadata = {title: "Kalender Hijriah"};

export default function CalendarPage() {
  return (
    <ClientView>
      <CalendarView />
    </ClientView>
  );
}
