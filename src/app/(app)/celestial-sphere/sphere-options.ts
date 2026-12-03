/**
 * Daftar Label & Garis Bola Langit per mode (seperti panel Label/Garis di PERSIS Times).
 */
import type {SphereMode} from "@/lib/celestial";

export type ToggleDef = {key: string; label: string; modes: SphereMode[]; on: boolean};

const H: SphereMode[] = ["horizon"];
const Q: SphereMode[] = ["equator"];
const E: SphereMode[] = ["ecliptic"];
const QE: SphereMode[] = ["equator", "ecliptic"];
const ALL: SphereMode[] = ["horizon", "equator", "ecliptic"];

export const LABEL_DEFS: ToggleDef[] = [
  {key: "zenith", label: "Zenit & Nadir", modes: ALL, on: true},
  {key: "compass", label: "Arah Mata Angin", modes: ALL, on: true},
  {key: "meridian", label: "Meridian", modes: H, on: true},
  {key: "horizonPlane", label: "Bidang Horizon", modes: H, on: true},
  {key: "azValue", label: "Nilai Azimut", modes: H, on: true},
  {key: "altValue", label: "Nilai Tinggi", modes: H, on: true},
  {key: "poles", label: "KLU & KLS", modes: QE, on: true},
  {key: "eclPoles", label: "KEU & KES", modes: E, on: true},
  {key: "aries", label: "γ (Aries)", modes: QE, on: true},
  {key: "ecliptic", label: "Ekliptika", modes: E, on: true},
  {key: "equator", label: "Ekuator Langit", modes: QE, on: true},
  {key: "equinox", label: "Ekuinoks & Solstis", modes: E, on: true},
  {key: "obliquity", label: "Kemiringan (ε)", modes: E, on: true},
  {key: "hours", label: "Jam Ekuator", modes: QE, on: false},
  {key: "eclDegrees", label: "Derajat Ekliptika", modes: E, on: false},
  {key: "raValue", label: "Nilai α / H", modes: Q, on: true},
  {key: "decValue", label: "Nilai Deklinasi (δ)", modes: Q, on: true},
  {key: "lambdaValue", label: "Bujur Ekliptika (λ)", modes: E, on: true},
  {key: "betaValue", label: "Lintang Ekliptika (β)", modes: E, on: true},
  {key: "body", label: "Nama Objek", modes: ALL, on: true},
];

export const LINE_DEFS: ToggleDef[] = [
  {key: "horizonCircle", label: "Lingkaran Horizon", modes: ALL, on: true},
  {key: "horizonPlane", label: "Bidang Horizon", modes: ALL, on: true},
  {key: "meridian", label: "Lingkaran Meridian", modes: ALL, on: true},
  {key: "zenithNadir", label: "Garis Zenit–Nadir", modes: ALL, on: true},
  {key: "northSouth", label: "Garis Utara–Selatan", modes: ALL, on: true},
  {key: "eastWest", label: "Garis Timur–Barat", modes: ALL, on: true},
  {key: "earthEquator", label: "Ekuator Bumi", modes: ALL, on: true},
  {key: "verticalCircle", label: "Lingkaran Vertikal", modes: H, on: true},
  {key: "almucantar", label: "Almukantarat", modes: H, on: true},
  {key: "azArc", label: "Busur Azimut", modes: H, on: true},
  {key: "altArc", label: "Busur Tinggi", modes: H, on: true},
  {key: "shade", label: "Arsir Busur", modes: ALL, on: true},
  {key: "topo", label: "Az & h Toposentris", modes: H, on: true},
  {key: "geo", label: "Az & h Geosentris", modes: H, on: false},
  {key: "sight", label: "Garis ke Objek", modes: ALL, on: true},
  {key: "equator", label: "Ekuator Langit", modes: QE, on: true},
  {key: "poleAxis", label: "Sumbu Kutub Langit", modes: QE, on: true},
  {key: "hourLines", label: "Garis Jam Ekuator", modes: QE, on: false},
  {key: "decCircle", label: "Lingkaran Deklinasi", modes: Q, on: true},
  {key: "dailyCircle", label: "Lingkaran Edar Harian", modes: Q, on: true},
  {key: "raArc", label: "Busur α / H", modes: Q, on: true},
  {key: "decArc", label: "Busur Deklinasi", modes: Q, on: true},
  {key: "ariesPoint", label: "Titik Aries (γ)", modes: QE, on: true},
  {key: "ecliptic", label: "Ekliptika", modes: E, on: true},
  {key: "eclPlane", label: "Bidang Ekliptika", modes: E, on: true},
  {key: "eclPoleAxis", label: "Sumbu Kutub Ekliptika", modes: E, on: true},
  {key: "equinoxPoints", label: "Titik Ekuinoks & Solstis", modes: E, on: true},
  {key: "obliquityArc", label: "Busur Kemiringan ε", modes: E, on: true},
  {key: "lonCircle", label: "Lingkaran Bujur", modes: E, on: true},
  {key: "lambdaArc", label: "Busur Bujur (λ)", modes: E, on: true},
  {key: "latCircle", label: "Lingkaran Lintang", modes: E, on: true},
  {key: "betaArc", label: "Busur Lintang (β)", modes: E, on: true},
  {key: "grid", label: "Garis Derajat", modes: ALL, on: false},
];

export type Toggles = Record<string, boolean>;

export const defaults = (defs: ToggleDef[]): Toggles => Object.fromEntries(defs.map((d) => [d.key, d.on]));
