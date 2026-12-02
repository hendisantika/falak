export type MenuItem = {
  label: string;
  href: string;
  icon: "mosque" | "qibla" | "sun" | "moon" | "hilal" | "eclipse" | "lunar" | "calendar" | "function" | "calculator";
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
  {label: "Generate Polinomial", href: "/polynom", icon: "function"},
  {label: "Kalkulator", href: "/calc", icon: "calculator"},
];
