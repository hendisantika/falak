"use client";

import {ChevronDown} from "@gravity-ui/icons";
import {Accordion, Button, ComboBox, Input, Label, ListBox} from "@heroui/react";
import type {Key} from "@heroui/react";
import {useMemo, useState} from "react";
import type {ReactNode} from "react";

import {ALL_LOCATIONS as LOCATIONS, TIMEZONES} from "@/lib/astro/data";
import {
  ALT_METHOD_OPTIONS,
  ELONGATION_METHOD_OPTIONS,
  NumberField,
  SelectField,
} from "@/components/ui";
import {useSettings} from "@/lib/settings";
import type {CriteriaSetting, LocationSetting, PrayerSetting, SettingKey, Settings} from "@/lib/settings";

type FormProps<K extends SettingKey> = {
  value: Settings[K];
  onChange: (value: Settings[K]) => void;
};

/* ------------------------------------------------------------------ */

function SearchCombo<T extends {id: Key}>({
  label,
  items,
  selectedKey,
  getText,
  onSelect,
}: {
  label: string;
  items: T[];
  selectedKey: Key | null;
  getText: (item: T) => string;
  onSelect: (item: T) => void;
}) {
  return (
    <ComboBox
      fullWidth
      selectedKey={selectedKey}
      onSelectionChange={(key) => {
        const found = items.find((i) => i.id === key);
        if (found) {
          onSelect(found);
        }
      }}
    >
      <Label>{label}</Label>
      <ComboBox.InputGroup>
        <Input placeholder="Cari..." />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox items={items}>
          {(item: T) => (
            <ListBox.Item id={item.id} textValue={getText(item)}>
              {getText(item)}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          )}
        </ListBox>
      </ComboBox.Popover>
    </ComboBox>
  );
}

export function LocationForm({value, onChange}: FormProps<"location">) {
  const set = (patch: Partial<LocationSetting>) => onChange({...value, ...patch});
  const selectedKey = LOCATIONS.some((l) => l.id === value.id) ? value.id : null;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <SearchCombo
        getText={(l) => l.name}
        items={LOCATIONS}
        label="Lokasi"
        selectedKey={selectedKey}
        onSelect={(l) => {
          const tz = TIMEZONES.find((t) => t.id === l.zone_name);
          set({
            id: l.id,
            name: l.name,
            lat: l.lat,
            lon: l.lon,
            timezone: l.zone_name,
            ...(tz ? {offset: tz.offset} : {}),
          });
        }}
      />
      <SearchCombo
        getText={(t) => `${t.id} (UTC${t.offset >= 0 ? "+" : ""}${t.offset / 60})`}
        items={TIMEZONES}
        label="Timezone"
        selectedKey={TIMEZONES.some((t) => t.id === value.timezone) ? value.timezone : null}
        onSelect={(t) => set({timezone: t.id, offset: t.offset})}
      />
      <NumberField label="Latitude" value={value.lat} onChange={(lat) => set({lat})} />
      <NumberField label="Longitude" value={value.lon} onChange={(lon) => set({lon})} />
      <NumberField label="Ketinggian (m)" value={value.height} onChange={(height) => set({height})} />
    </div>
  );
}

const PRAYER_CORRECTIONS: [keyof PrayerSetting, string][] = [
  ["subuh", "Subuh"],
  ["terbit", "Terbit"],
  ["dhuha", "Dhuha"],
  ["dzuhur", "Dzuhur"],
  ["ashar", "Ashar"],
  ["maghrib", "Maghrib"],
  ["isya", "Isya"],
];

export function PrayerForm({value, onChange}: FormProps<"prayer">) {
  const set = (patch: Partial<PrayerSetting>) => onChange({...value, ...patch});

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium text-muted">Koreksi waktu (menit)</legend>
        {PRAYER_CORRECTIONS.map(([key, label]) => (
          <NumberField key={key} label={label} value={value[key]} onChange={(v) => set({[key]: v})} />
        ))}
      </fieldset>
      <fieldset className="grid content-start gap-3">
        <legend className="mb-2 text-sm font-medium text-muted">Altitude matahari (°)</legend>
        <NumberField label="Altitude Subuh" value={value.alt_subuh} onChange={(v) => set({alt_subuh: v})} />
        <NumberField label="Altitude Isya" value={value.alt_isya} onChange={(v) => set({alt_isya: v})} />
        <NumberField label="Altitude Dhuha" value={value.alt_dhuha} onChange={(v) => set({alt_dhuha: v})} />
        <SelectField
          label="Waktu Ashar"
          options={[
            {id: 1, label: "Jumhur"},
            {id: 2, label: "Hanafi"},
          ]}
          value={value.alt_ashar}
          onChange={(v) => set({alt_ashar: v})}
        />
      </fieldset>
    </div>
  );
}

export function CriteriaForm({value, onChange}: FormProps<"criteria">) {
  const set = (patch: Partial<CriteriaSetting>) => onChange({...value, ...patch});

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <NumberField label="Altitude (°)" value={value.alt} onChange={(alt) => set({alt})} />
      <SelectField
        label="Metode Altitude"
        options={ALT_METHOD_OPTIONS}
        value={value.method_alt}
        onChange={(method_alt) => set({method_alt})}
      />
      <NumberField label="Elongasi (°)" value={value.elongation} onChange={(elongation) => set({elongation})} />
      <SelectField
        label="Metode Elongasi"
        options={ELONGATION_METHOD_OPTIONS}
        value={value.method_elongation}
        onChange={(method_elongation) => set({method_elongation})}
      />
      <NumberField label="Umur Bulan (jam)" value={value.age} onChange={(age) => set({age})} />
    </div>
  );
}

/* ------------------------------------------------------------------ */

const SECTIONS: {key: SettingKey; title: string}[] = [
  {key: "location", title: "Lokasi"},
  {key: "prayer", title: "Waktu Shalat"},
  {key: "criteria", title: "Kriteria Hilal"},
];

function SectionForm<K extends SettingKey>({k}: {k: K}) {
  const settings = useSettings();
  const saved = settings[k];
  const [draft, setDraft] = useState<Settings[K]>(saved);
  const [base, setBase] = useState(saved);
  if (base !== saved) {
    // setting berubah dari luar (simpan di tempat lain / tab lain)
    setBase(saved);
    setDraft(saved);
  }
  const modified = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved), [draft, saved]);

  let form: ReactNode;
  switch (k) {
    case "location":
      form = <LocationForm value={draft as LocationSetting} onChange={(v) => setDraft(v as Settings[K])} />;
      break;
    case "prayer":
      form = <PrayerForm value={draft as PrayerSetting} onChange={(v) => setDraft(v as Settings[K])} />;
      break;
    default:
      form = <CriteriaForm value={draft as CriteriaSetting} onChange={(v) => setDraft(v as Settings[K])} />;
  }

  return (
    <div className="grid gap-4">
      {form}
      <div className="flex gap-2">
        <Button isDisabled={!modified} size="sm" onPress={() => settings.save(k, draft)}>
          Simpan
        </Button>
        <Button isDisabled={!modified} size="sm" variant="ghost" onPress={() => setDraft(saved)}>
          Batal
        </Button>
      </div>
    </div>
  );
}

export function SettingsPanel({expandAll = false}: {expandAll?: boolean}) {
  return (
    <Accordion
      allowsMultipleExpanded
      className="w-full"
      defaultExpandedKeys={expandAll ? SECTIONS.map((s) => s.key) : []}
      variant="surface"
    >
      {SECTIONS.map((s) => (
        <Accordion.Item key={s.key} id={s.key}>
          <Accordion.Heading>
            <Accordion.Trigger>
              {s.title}
              <Accordion.Indicator>
                <ChevronDown />
              </Accordion.Indicator>
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Panel>
            <Accordion.Body>
              <SectionForm k={s.key} />
            </Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
