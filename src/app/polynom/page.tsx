import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {PolynomView} from "./polynom-view";

export const metadata: Metadata = {title: "Generate Polinomial"};

export default function PolynomPage() {
  return (
    <ClientView>
      <PolynomView />
    </ClientView>
  );
}
