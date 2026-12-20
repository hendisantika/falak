"use client";

import {ChevronDown, Play, Stop} from "@gravity-ui/icons";
import {Accordion, Button, ComboBox, Description, Input, Label, ListBox, Spinner} from "@heroui/react";
import type {Key} from "@heroui/react";
import {useEffect, useMemo, useState} from "react";
import type {ReactNode} from "react";

import {ADZAN_LABELS, ADZAN_PRAYERS, ADZAN_VOICES, EARLY_ADZAN_MINUTES, SILENT, adzanSrc, playAdzan, stopAdzan, voicesFor} from "@/lib/adzan";
import type {AdzanPrayer, AdzanSetting} from "@/lib/adzan";
import {ALL_LOCATIONS as LOCATIONS, TIMEZONES} from "@/lib/astro/data";
import {CheckboxField, NumberField, SelectField} from "@/components/ui";
import {HIJRI_CRITERIA} from "@/lib/hijri-criteria";
import type {HijriCriteria} from "@/lib/hijri-criteria";
import {DeviceLocationError, locateDevice} from "@/lib/device-location";
import {fetchElevation, nearestTimezone, searchPlaces} from "@/lib/geocode";
import type {Place} from "@/lib/geocode";
import {CUSTOM_METHOD, DUHA_OPTIONS, HIGH_LATITUDE_OPTIONS, IHTIYATH_KEYS, METHOD_OPTIONS, PRAYER_LABELS} from "@/lib/prayer-options";
import type {IhtiyathKey} from "@/lib/prayer-options";
import {DEFAULT_SETTINGS, useSettings} from "@/lib/settings";
import {THEMES, useTheme} from "@/lib/theme";
import type {LocationSetting, PrayerSetting, SettingKey, Settings} from "@/lib/settings";

type FormProps<K extends SettingKey> = {
  value: Settings[K];
  onChange: (value: Settings[K]) => void;
};

/* ------------------------------------------------------------------ */

export function SearchCombo<T extends {id: Key}>({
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

const MIN_QUERY = 3;

/** Pencarian tempat bebas (desa/kecamatan/kota) lewat geocoding OpenStreetMap. */
export function PlaceSearch({
  bias,
  onPick,
  label = "Cari tempat",
}: {
  bias: {lat: number; lon: number};
  onPick: (place: Place) => Promise<void>;
  label?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<Place[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error" | "saving">("idle");
  const [picked, setPicked] = useState<string | null>(null);

  // Cari setelah pengguna berhenti mengetik 350 ms.
  useEffect(() => {
    const q = query.trim();
    if (q.length < MIN_QUERY || q === picked) {
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchPlaces(q, bias, controller.signal)
        .then((places) => {
          setItems(places);
          setStatus("done");
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== "AbortError") {
            setItems([]);
            setStatus("error");
          }
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, picked, bias]);

  let hint = "Ketik minimal 3 huruf, mis. \"Bojongsoang\" atau \"Masjid Agung Bandung\".";
  if (status === "loading") {
    hint = "Mencari...";
  } else if (status === "saving") {
    hint = "Mengambil ketinggian tempat...";
  } else if (status === "error") {
    hint = "Pencarian gagal. Periksa koneksi internet lalu coba lagi.";
  } else if (status === "done" && items.length === 0) {
    hint = "Tempat tidak ditemukan. Coba nama lain atau tambahkan nama kabupaten.";
  }

  return (
    <ComboBox
      allowsEmptyCollection
      fullWidth
      inputValue={query}
      menuTrigger="input"
      onInputChange={(text) => {
        setQuery(text);
        if (text.trim() === picked) {
          return;
        }
        setPicked(null);
        if (text.trim().length < MIN_QUERY) {
          setItems([]);
          setStatus("idle");
        } else {
          setStatus("loading");
        }
      }}
      onSelectionChange={(key) => {
        const place = items.find((p) => p.id === key);
        if (!place) {
          return;
        }
        setPicked(place.label);
        setQuery(place.label);
        setStatus("saving");
        onPick(place).finally(() => setStatus("idle"));
      }}
    >
      <Label>{label}</Label>
      <ComboBox.InputGroup>
        <Input placeholder="Desa, kecamatan, kota, atau masjid" />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <Description className="flex items-center gap-2">
        {status === "loading" || status === "saving" ? <Spinner size="sm" /> : null}
        {hint}
      </Description>
      <ComboBox.Popover>
        <ListBox items={items}>
          {(place: Place) => (
            <ListBox.Item id={place.id} textValue={place.label}>
              <div className="flex flex-col">
                <span className="font-medium">{place.name}</span>
                <span className="text-xs text-muted">{place.label}</span>
              </div>
              <ListBox.ItemIndicator />
            </ListBox.Item>
          )}
        </ListBox>
      </ComboBox.Popover>
    </ComboBox>
  );
}

/** Nama lokasi saat koordinat diubah manual (bukan lagi kota hasil pencarian). */
const CUSTOM_PLACE = {id: 0, name: "Koordinat kustom"};

/** Galat rentang Latitude/Longitude/Ketinggian; objek kosong bila valid. */
export function locationErrors(loc: LocationSetting): Partial<Record<"lat" | "lon" | "height", string>> {
  const errors: Partial<Record<"lat" | "lon" | "height", string>> = {};
  if (!Number.isFinite(loc.lat) || loc.lat < -90 || loc.lat > 90) {
    errors.lat = "Latitude harus antara -90 dan 90.";
  }
  if (!Number.isFinite(loc.lon) || loc.lon < -180 || loc.lon > 180) {
    errors.lon = "Longitude harus antara -180 dan 180.";
  }
  if (!Number.isFinite(loc.height) || loc.height < -500 || loc.height > 9000) {
    errors.height = "Ketinggian harus antara -500 dan 9000 m.";
  }
  return errors;
}

const LOCATION_MODES = [
  {auto: true, label: "Otomatis", description: "Ikuti lokasi perangkat (GPS); diperbarui setiap aplikasi dibuka."},
  {auto: false, label: "Manual", description: "Cari tempat, pilih kota, atau isi koordinat sendiri."},
] as const;

export function LocationForm({value, onChange}: FormProps<"location">) {
  // Setiap perubahan manual mematikan mode otomatis.
  const set = (patch: Partial<LocationSetting>) => onChange({...value, ...patch, auto: false});
  const errors = locationErrors(value);
  const selectedKey = LOCATIONS.some((l) => l.id === value.id) ? value.id : null;
  const bias = useMemo(() => ({lat: value.lat, lon: value.lon}), [value.lat, value.lon]);
  const auto = value.auto === true;
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  async function fromDevice() {
    setLocating(true);
    setGeoError(null);
    try {
      onChange({...(await locateDevice()), auto: true});
    } catch (e) {
      setGeoError(e instanceof DeviceLocationError ? e.message : "Lokasi perangkat tidak dapat diambil.");
    } finally {
      setLocating(false);
    }
  }

  async function pickPlace(place: Place) {
    const height = await fetchElevation(place.lat, place.lon);
    const tz = nearestTimezone(place.lat, place.lon);
    set({
      id: 0,
      name: place.label,
      lat: place.lat,
      lon: place.lon,
      ...(tz ?? {}),
      ...(height !== null ? {height} : {}),
    });
  }

  const modePicker = (
    <div aria-label="Cara menentukan lokasi" className="grid gap-2 sm:col-span-2 sm:grid-cols-2" role="radiogroup">
      {LOCATION_MODES.map((m) => {
        const selected = auto === m.auto;
        return (
          <button
            key={m.label}
            aria-checked={selected}
            className={
              "grid gap-1 rounded-2xl border p-3 text-left transition-colors " +
              (selected ? "border-zamrud bg-zamrud/5 ring-1 ring-zamrud" : "border-separator hover:bg-default/60")
            }
            disabled={locating}
            role="radio"
            type="button"
            onClick={() => {
              if (m.auto && !auto) {
                void fromDevice();
              } else if (!m.auto && auto) {
                setGeoError(null);
                onChange({...value, auto: false});
              }
            }}
          >
            <span className="text-sm font-semibold">{m.label}</span>
            <span className="text-xs text-muted">{m.description}</span>
          </button>
        );
      })}
    </div>
  );

  const status = (
    <>
      {locating && (
        <p className="flex items-center gap-2 text-sm text-muted sm:col-span-2">
          <Spinner size="sm" /> Mengambil lokasi perangkat...
        </p>
      )}
      {geoError && <p className="text-sm text-danger sm:col-span-2">{geoError}</p>}
    </>
  );

  if (auto) {
    const tz = TIMEZONES.find((t) => t.id === value.timezone);
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {modePicker}
        {status}
        <dl className="grid gap-x-4 gap-y-1 rounded-xl bg-default/40 px-4 py-3 text-sm sm:col-span-2 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted">Lokasi</dt>
          <dd className="font-medium">{value.name || "Lokasi perangkat"}</dd>
          <dt className="text-muted">Koordinat</dt>
          <dd className="font-mono tabular-nums">
            {value.lat.toFixed(6)}, {value.lon.toFixed(6)}
          </dd>
          <dt className="text-muted">Ketinggian</dt>
          <dd className="tabular-nums">{value.height} m</dd>
          <dt className="text-muted">Timezone</dt>
          <dd>
            {value.timezone}
            {tz ? ` (UTC${tz.offset >= 0 ? "+" : ""}${tz.offset / 60})` : ""}
          </dd>
        </dl>
        <div className="sm:col-span-2">
          <Button isDisabled={locating} size="sm" variant="secondary" onPress={() => void fromDevice()}>
            Perbarui dari perangkat
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {modePicker}
      {status}
      <div className="sm:col-span-2">
        <PlaceSearch bias={bias} onPick={pickPlace} />
      </div>
      <SearchCombo
        getText={(l) => l.name}
        items={LOCATIONS}
        label="Atau pilih kota/kabupaten"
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
      <NumberField
        error={errors.lat}
        label="Latitude"
        value={value.lat}
        onChange={(lat) => set({lat, ...CUSTOM_PLACE})}
      />
      <NumberField
        error={errors.lon}
        label="Longitude"
        value={value.lon}
        onChange={(lon) => set({lon, ...CUSTOM_PLACE})}
      />
      <NumberField error={errors.height} label="Ketinggian (m)" value={value.height} onChange={(height) => set({height})} />
      <p className="self-end text-sm text-muted sm:pb-2">
        Lokasi terpilih: <span className="font-medium text-foreground">{value.name || "Koordinat kustom"}</span>
      </p>
    </div>
  );
}

const IHTIYATH_HINTS: Partial<Record<IhtiyathKey, string>> = {
  syuruk: "juga untuk Duha",
  magrib: "juga untuk Akhir Isya",
};

export function PrayerForm({value, onChange}: FormProps<"prayer">) {
  const set = (patch: Partial<PrayerSetting>) => onChange({...value, ...patch});
  const setIhtiyath = (key: IhtiyathKey, minutes: number) =>
    onChange({...value, ihtiyath: {...value.ihtiyath, [key]: minutes}});
  const isCustom = value.method === CUSTOM_METHOD;
  const isDefault = JSON.stringify(value) === JSON.stringify(DEFAULT_SETTINGS.prayer);

  return (
    <div className="grid gap-6">
      <p className="text-sm text-muted">
        Dihitung dengan library PERSIS TIMES; dengan pengaturan bawaan hasilnya sama dengan{" "}
        <a className="text-link underline" href="https://times2.persis.or.id" rel="noreferrer" target="_blank">
          times2.persis.or.id
        </a>
        .
      </p>
      <div className="grid gap-6 sm:grid-cols-2">
        <fieldset className="grid content-start gap-3">
          <legend className="mb-2 text-sm font-medium text-muted">Metode</legend>
          <SelectField
            label="Metode perhitungan"
            options={METHOD_OPTIONS}
            value={value.method}
            onChange={(method) => set({method})}
          />
          {isCustom && (
            <div className="grid grid-cols-2 gap-3">
              <NumberField label="Sudut Subuh (°)" value={value.subuhAngle} onChange={(v) => set({subuhAngle: v})} />
              <NumberField label="Sudut Isya (°)" value={value.isyaAngle} onChange={(v) => set({isyaAngle: v})} />
            </div>
          )}
          <CheckboxField
            isSelected={value.elevationCorrection}
            label="Koreksi ketinggian tempat untuk Syuruq & Magrib"
            onChange={(elevationCorrection) => set({elevationCorrection})}
          />
          <SelectField label="Awal Duha" options={DUHA_OPTIONS} value={value.duha ?? "syuruk15"} onChange={(duha) => set({duha})} />
          <p className="-mt-1 text-xs text-muted">{DUHA_OPTIONS.find((o) => o.id === (value.duha ?? "syuruk15"))?.description}</p>
          <SelectField
            label="Lintang tinggi (Subuh & Isya tidak terjadi)"
            options={HIGH_LATITUDE_OPTIONS}
            value={value.highLatitude ?? "none"}
            onChange={(highLatitude) => set({highLatitude})}
          />
          <p className="-mt-1 text-xs text-muted">
            {HIGH_LATITUDE_OPTIONS.find((o) => o.id === (value.highLatitude ?? "none"))?.description} Hanya berlaku saat Matahari
            tidak mencapai sudut Subuh/Isya, mis. lintang di atas ±48° di musim panas.
          </p>
          {!isDefault && (
            <Button
              className="justify-self-start"
              size="sm"
              variant="ghost"
              onPress={() => onChange(structuredClone(DEFAULT_SETTINGS.prayer))}
            >
              Kembalikan ke standar PERSIS
            </Button>
          )}
        </fieldset>
        <fieldset className="grid content-start gap-3">
          <legend className="mb-2 text-sm font-medium text-muted">Ihtiyath (menit)</legend>
          <div className="grid grid-cols-2 gap-3">
            {IHTIYATH_KEYS.map((key) => (
              <NumberField
                key={key}
                label={IHTIYATH_HINTS[key] ? `${PRAYER_LABELS[key]} (${IHTIYATH_HINTS[key]})` : PRAYER_LABELS[key]}
                step="1"
                value={value.ihtiyath[key]}
                onChange={(v) => setIhtiyath(key, Math.round(v))}
              />
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  );
}

export function CriteriaForm({value, onChange}: FormProps<"criteria">) {
  return (
    <div className="grid gap-3">
      <p className="text-sm text-muted">
        Kriteria awal bulan untuk kalender Hijriah, sama dengan pilihan di Almanak{" "}
        <a className="underline" href="https://times2.persis.or.id" rel="noreferrer" target="_blank">
          PERSIS Times
        </a>
        . Hisab memakai titik acuan baku tiap kriteria, bukan lokasi Anda.
      </p>
      <SelectField
        label="Kriteria"
        options={HIJRI_CRITERIA.map((c) => ({id: c.id, label: c.label}))}
        value={value}
        onChange={onChange}
      />
      <p className="text-xs text-muted">{HIJRI_CRITERIA.find((c) => c.id === value)?.description}</p>
    </div>
  );
}

export function AdzanForm({value, onChange}: FormProps<"adzan">) {
  const [testing, setTesting] = useState<AdzanPrayer | null>(null);
  const [blocked, setBlocked] = useState(false);
  const setVoice = (prayer: AdzanPrayer, id: string) => onChange({...value, voices: {...value.voices, [prayer]: id}});

  // Hentikan tes saat form ditutup.
  useEffect(() => stopAdzan, []);

  function test(prayer: AdzanPrayer) {
    if (testing === prayer) {
      stopAdzan();
      setTesting(null);
      return;
    }
    const src = adzanSrc(value, prayer);
    if (!src) {
      return;
    }
    setTesting(prayer);
    setBlocked(false);
    playAdzan(src, value.volume, () => setTesting(null)).catch(() => {
      setTesting(null);
      setBlocked(true);
    });
  }

  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">
        Adzan diputar otomatis saat waktu shalat tiba, selama tab PERSIS Times terbuka (boleh di latar belakang). Bila
        browser menahan suara, akan muncul tombol untuk memutarnya.
      </p>
      {ADZAN_VOICES.length === 0 && (
        <p className="rounded-xl bg-kuningan/10 p-3 text-sm ring-1 ring-kuningan/30">
          Belum ada rekaman adzan yang tersedia. Pilihan muadzin akan muncul di sini setelah rekamannya ditambahkan.
        </p>
      )}
      <CheckboxField
        isSelected={value.enabled}
        label="Putar adzan saat waktu shalat tiba"
        onChange={(enabled) => onChange({...value, enabled})}
      />
      <label className="grid max-w-sm gap-1 text-sm">
        <span>Volume: {value.volume}%</span>
        <input
          className="accent-zamrud"
          max={100}
          min={0}
          step={5}
          type="range"
          value={value.volume}
          onChange={(e) => onChange({...value, volume: Number(e.target.value)})}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        {ADZAN_PRAYERS.map((prayer) => (
          <div key={prayer} className="flex items-end gap-2">
            <SelectField
              className="flex-1"
              label={prayer === "awal" ? `Adzan awal (${EARLY_ADZAN_MINUTES} menit sebelum Subuh)` : ADZAN_LABELS[prayer]}
              options={[{id: SILENT, label: "Tanpa suara"}, ...voicesFor(prayer).map((v) => ({id: v.id, label: v.label}))]}
              value={voicesFor(prayer).some((v) => v.id === value.voices[prayer]) ? value.voices[prayer] : SILENT}
              onChange={(id) => setVoice(prayer, id)}
            />
            <Button
              isIconOnly
              aria-label={`${testing === prayer ? "Hentikan" : "Dengarkan"} ${prayer === "awal" ? "adzan awal" : `adzan ${ADZAN_LABELS[prayer]}`}`}
              isDisabled={!adzanSrc(value, prayer)}
              variant="ghost"
              onPress={() => test(prayer)}
            >
              {testing === prayer ? <Stop /> : <Play />}
            </Button>
          </div>
        ))}
      </div>
      {blocked && <p className="text-sm text-danger">Audio gagal diputar. Periksa file rekamannya atau izin suara browser.</p>}
      <p className="text-xs text-muted">
        Sesuai PERSIS, adzan Subuh sama dengan waktu lain (tanpa &ldquo;ash-shalatu khairun minan naum&rdquo;). Rekaman
        Masjidil Haram diambil dari aplikasi PERSIS. Adzan awal berbunyi {EARLY_ADZAN_MINUTES} menit sebelum Subuh
        (pengingat qiyamul lail &amp; sahur); rekaman Fajr hanya tersedia untuk adzan awal.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const SECTIONS: {key: SettingKey; title: string}[] = [
  {key: "location", title: "Lokasi"},
  {key: "prayer", title: "Waktu Shalat"},
  {key: "criteria", title: "Kriteria Kalender Hijriah"},
  {key: "adzan", title: "Adzan"},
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
  const invalid = k === "location" && Object.keys(locationErrors(draft as LocationSetting)).length > 0;

  let form: ReactNode;
  switch (k) {
    case "location":
      form = <LocationForm value={draft as LocationSetting} onChange={(v) => setDraft(v as Settings[K])} />;
      break;
    case "prayer":
      form = <PrayerForm value={draft as PrayerSetting} onChange={(v) => setDraft(v as Settings[K])} />;
      break;
    case "adzan":
      form = <AdzanForm value={draft as AdzanSetting} onChange={(v) => setDraft(v as Settings[K])} />;
      break;
    default:
      form = <CriteriaForm value={draft as HijriCriteria} onChange={(v) => setDraft(v as Settings[K])} />;
  }

  return (
    <div className="grid gap-4">
      {form}
      <div className="flex gap-2">
        <Button isDisabled={!modified || invalid} size="sm" onPress={() => settings.save(k, draft)}>
          Simpan
        </Button>
        <Button isDisabled={!modified} size="sm" variant="ghost" onPress={() => setDraft(saved)}>
          Batal
        </Button>
      </div>
    </div>
  );
}

/** Pilihan tema tampilan; langsung berlaku & tersimpan di perangkat ini (tanpa tombol Simpan). */
function ThemePicker() {
  const [theme, setTheme] = useTheme();
  return (
    <div aria-label="Tema tampilan" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="radiogroup">
      {THEMES.map((t) => {
        const selected = theme === t.id;
        return (
          <button
            key={t.id}
            aria-checked={selected}
            className={
              "grid gap-2 rounded-2xl border p-3 text-left transition-colors " +
              (selected ? "border-zamrud bg-zamrud/5 ring-1 ring-zamrud" : "border-separator hover:bg-default/60")
            }
            role="radio"
            type="button"
            onClick={() => setTheme(t.id)}
          >
            <span aria-hidden className="flex h-8 overflow-hidden rounded-lg ring-1 ring-separator">
              {t.swatches.map((c) => (
                <span key={c} className="flex-1" style={{background: c}} />
              ))}
            </span>
            <span className="text-sm font-semibold">{t.label}</span>
            <span className="text-xs text-muted">{t.description}</span>
          </button>
        );
      })}
    </div>
  );
}

export function SettingsPanel({expandAll = false}: {expandAll?: boolean}) {
  return (
    <Accordion
      allowsMultipleExpanded
      className="w-full"
      defaultExpandedKeys={expandAll ? [...SECTIONS.map((s) => s.key), "theme"] : []}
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
      <Accordion.Item id="theme">
        <Accordion.Heading>
          <Accordion.Trigger>
            Tampilan
            <Accordion.Indicator>
              <ChevronDown />
            </Accordion.Indicator>
          </Accordion.Trigger>
        </Accordion.Heading>
        <Accordion.Panel>
          <Accordion.Body>
            <ThemePicker />
          </Accordion.Body>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}
