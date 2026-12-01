export const ECLIPSE_TYPES = ["None", "Partial", "Annular", "Annular Total", "Penumbral", "Umbral", "Total"];

/** Hasil Eclipse#info() (elemen Besselian dalam bentuk koefisien polinomial, t dalam jam dari T0). */
export type EclipseInfo = {
  k: number;
  type: number;
  date: string;
  deltaT: number;
  T0: number;
  JDE0: number;
  GST0: number;
  jdeMax: number;
  distance: number;
  tanF1: number;
  tanF2: number;
  p1: number;
  p4: number;
  tMax: number;
  x: number[];
  y: number[];
  "μ": number[];
  d: number[];
  l1: number[];
  l2: number[];
  sun: {ra: number[]; dec: number[]; range: number[]};
  moon: {ra: number[]; dec: number[]; range: number[]};
};

/** Hasil Eclipse#calc(t). */
export type Bessel = {
  jde: number;
  x: number;
  y: number;
  "μ": number;
  d: number;
  l1: number;
  l2: number;
  tanF1: number;
  tanF2: number;
};
