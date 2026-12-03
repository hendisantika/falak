import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {CalcView} from "./calc-view";

export const metadata: Metadata = {title: "Kalkulator"};

export default function CalcPage() {
  return (
    <ClientView>
      <CalcView />
    </ClientView>
  );
}
