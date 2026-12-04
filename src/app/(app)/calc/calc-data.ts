/** Konstanta untuk tombol CONST: fisika (CODATA 2018) dan astronomi (IAU). */
export const CONSTANTS: {sym: string; name: string; value: string; unit?: string}[] = [
  {sym: "c", name: "kecepatan cahaya", value: "299792458", unit: "m/s"},
  {sym: "G", name: "konstanta gravitasi", value: "6.6743e-11", unit: "m³/(kg·s²)"},
  {sym: "g", name: "gravitasi standar", value: "9.80665", unit: "m/s²"},
  {sym: "h", name: "konstanta Planck", value: "6.62607015e-34", unit: "J·s"},
  {sym: "ħ", name: "Planck tereduksi", value: "1.054571817e-34", unit: "J·s"},
  {sym: "e₀", name: "muatan elementer", value: "1.602176634e-19", unit: "C"},
  {sym: "k_B", name: "konstanta Boltzmann", value: "1.380649e-23", unit: "J/K"},
  {sym: "N_A", name: "bilangan Avogadro", value: "6.02214076e23", unit: "/mol"},
  {sym: "R", name: "konstanta gas", value: "8.314462618", unit: "J/(mol·K)"},
  {sym: "mₑ", name: "massa elektron", value: "9.1093837015e-31", unit: "kg"},
  {sym: "mₚ", name: "massa proton", value: "1.67262192369e-27", unit: "kg"},
  {sym: "ε₀", name: "permitivitas vakum", value: "8.8541878128e-12", unit: "F/m"},
  {sym: "μ₀", name: "permeabilitas vakum", value: "1.25663706212e-6", unit: "N/A²"},
  {sym: "σ", name: "konstanta Stefan–Boltzmann", value: "5.670374419e-8", unit: "W/(m²·K⁴)"},
  {sym: "au", name: "satuan astronomi", value: "149597870700", unit: "m"},
  {sym: "ly", name: "tahun cahaya", value: "9460730472580800", unit: "m"},
  {sym: "pc", name: "parsek", value: "3.0856775814913673e16", unit: "m"},
  {sym: "R⊕", name: "jari-jari ekuator Bumi (WGS84)", value: "6378137", unit: "m"},
  {sym: "R☾", name: "jari-jari rata-rata Bulan", value: "1737400", unit: "m"},
  {sym: "R☉", name: "jari-jari nominal Matahari", value: "695700000", unit: "m"},
  {sym: "ε", name: "kemiringan ekliptika J2000", value: "23.4392911", unit: "°"},
  {sym: "Tₜ", name: "tahun tropis", value: "365.24219", unit: "hari"},
  {sym: "Tₛ", name: "bulan sinodis rata-rata", value: "29.530588853", unit: "hari"},
  {sym: "JD₂₀₀₀", name: "Julian Day J2000.0", value: "2451545"},
];

export type ThemeKey = "abu" | "hijau" | "toska" | "biru" | "ungu" | "hitam" | "pink";

/** Warna badan kalkulator dan tombol fungsi. */
export const THEMES: Record<ThemeKey, {name: string; body: string; key: string}> = {
  abu: {name: "Abu kebiruan", body: "linear-gradient(180deg,#46505d,#363e49)", key: "linear-gradient(180deg,#2f3540,#21262e)"},
  hijau: {name: "Hijau zamrud", body: "linear-gradient(180deg,#1f5a46,#15402f)", key: "linear-gradient(180deg,#183a2e,#0f271f)"},
  toska: {name: "Toska", body: "linear-gradient(180deg,#2c6a6e,#1f4f52)", key: "linear-gradient(180deg,#1d3d40,#132a2c)"},
  biru: {name: "Biru", body: "linear-gradient(180deg,#2f4f86,#223a66)", key: "linear-gradient(180deg,#1f2f4f,#141f36)"},
  ungu: {name: "Ungu", body: "linear-gradient(180deg,#5a3f86,#432e66)", key: "linear-gradient(180deg,#33244f,#221836)"},
  hitam: {name: "Hitam", body: "linear-gradient(180deg,#26282c,#17181b)", key: "linear-gradient(180deg,#34373d,#24262a)"},
  pink: {name: "Pink", body: "linear-gradient(180deg,#a9557a,#87405f)", key: "linear-gradient(180deg,#5e2c44,#421e30)"},
};
