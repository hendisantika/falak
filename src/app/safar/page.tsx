import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {SafarView} from "./safar-view";

export const metadata: Metadata = {title: "Jarak Safar"};

export default function SafarPage() {
  return (
    <ClientView>
      <SafarView />
    </ClientView>
  );
}
