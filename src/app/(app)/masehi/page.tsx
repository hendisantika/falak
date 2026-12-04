import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {MasehiView} from "./masehi-view";

export const metadata: Metadata = {title: "Kalender Masehi"};

export default function MasehiPage() {
  return (
    <ClientView>
      <MasehiView />
    </ClientView>
  );
}
