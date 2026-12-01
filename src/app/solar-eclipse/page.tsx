import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {EclipseListView} from "./eclipse-list-view";

export const metadata: Metadata = {title: "Gerhana Matahari"};

export default function SolarEclipsePage() {
  return (
    <ClientView>
      <EclipseListView />
    </ClientView>
  );
}
