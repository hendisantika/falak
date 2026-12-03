import type {Metadata} from "next";

import {ClientView} from "@/components/browser-only";
import {SkyPage} from "@/components/sky-page";

export const metadata: Metadata = {title: "Posisi Bulan"};

export default function MoonPage() {
  return (
    <ClientView>
      <SkyPage body="moon" />
    </ClientView>
  );
}
