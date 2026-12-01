import type {Metadata} from "next";

import {BrowserOnly} from "@/components/browser-only";
import {SettingsPanel} from "@/components/settings/settings-forms";
import {PageHeader} from "@/components/ui";

export const metadata: Metadata = {title: "Pengaturan"};

export default function SettingPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Pengaturan" />
      <BrowserOnly>
        <SettingsPanel expandAll />
      </BrowserOnly>
    </div>
  );
}
