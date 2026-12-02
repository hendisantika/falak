import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {LunarListView} from "./lunar-list-view";

export const metadata: Metadata = {title: "Gerhana Bulan"};

export default function LunarEclipsePage() {
  return (
    <ClientView>
      <LunarListView />
    </ClientView>
  );
}
