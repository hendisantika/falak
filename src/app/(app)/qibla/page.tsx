import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";

import {QiblaView} from "./qibla-view";

export const metadata: Metadata = {title: "Arah Kiblat"};

export default function QiblaPage() {
  return (
    <ClientView>
      <QiblaView />
    </ClientView>
  );
}
