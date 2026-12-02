import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {CompareView} from "./compare-view";

export const metadata: Metadata = {title: "Perbandingan Kriteria"};

export default function ComparePage() {
  return (
    <ClientView>
      <CompareView />
    </ClientView>
  );
}
