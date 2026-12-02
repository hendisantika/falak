import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {ShalatView} from "./shalat-view";

export const metadata: Metadata = {title: "Waktu Shalat"};

export default function ShalatPage() {
  return (
    <ClientView>
      <ShalatView />
    </ClientView>
  );
}
