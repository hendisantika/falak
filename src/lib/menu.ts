export type MenuItem = {
  label: string;
  href: string;
  icon: "mosque" | "qibla" | "sun" | "moon" | "hilal" | "eclipse" | "lunar" | "calendar" | "compare" | "convert" | "julian" | "safar" | "sphere" | "function" | "calculator";
};

export const MENU: MenuItem[] = [
  {label: "Waktu Shalat", href: "/shalat", icon: "mosque"},
  {label: "Arah Kiblat", href: "/qibla", icon: "qibla"},
  {label: "Posisi Matahari", href: "/sun", icon: "sun"},
  {label: "Posisi Bulan", href: "/moon", icon: "moon"},
  {label: "Hilal", href: "/hilal", icon: "hilal"},
  {label: "Gerhana Matahari", href: "/solar-eclipse", icon: "eclipse"},
  {label: "Gerhana Bulan", href: "/lunar-eclipse", icon: "lunar"},
  {label: "Kalender Hijriah", href: "/calendar", icon: "calendar"},
  {label: "Perbandingan Kriteria", href: "/compare", icon: "compare"},
  {label: "Konversi Tanggal", href: "/convert", icon: "convert"},
  {label: "Julian Day", href: "/julian-day", icon: "julian"},
  {label: "Jarak Safar", href: "/safar", icon: "safar"},
  {label: "Bola Langit", href: "/celestial-sphere", icon: "sphere"},
  {label: "Generate Polinomial", href: "/polynom", icon: "function"},
  {label: "Kalkulator", href: "/calc", icon: "calculator"},
];
