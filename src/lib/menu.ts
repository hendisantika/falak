export type MenuItem = {
  label: string;
  href: string;
  /** Ringkasan singkat untuk landing page. */
  description: string;
  icon: "mosque" | "qibla" | "sun" | "moon" | "hilal" | "eclipse" | "lunar" | "calendar" | "compare" | "convert" | "julian" | "safar" | "sphere" | "function" | "calculator";
};

export const MENU: MenuItem[] = [
  {label: "Waktu Shalat", href: "/shalat", description: "Jadwal harian & bulanan untuk lokasi Anda, dengan ihtiyat dan kriteria waktu yang bisa diatur.", icon: "mosque"},
  {label: "Arah Kiblat", href: "/qibla", description: "Azimut kiblat dan jarak ke Ka'bah dari lokasi mana pun.", icon: "qibla"},
  {label: "Posisi Matahari", href: "/sun", description: "Ephemeris Matahari: deklinasi, perata waktu, azimut, dan tinggi.", icon: "sun"},
  {label: "Posisi Bulan", href: "/moon", description: "Ephemeris Bulan: posisi, fase, iluminasi, dan jarak.", icon: "moon"},
  {label: "Hilal", href: "/hilal", description: "Data hilal awal bulan, peta & kurva visibilitas, serta kurva Kastner.", icon: "hilal"},
  {label: "Gerhana Matahari", href: "/solar-eclipse", description: "Daftar gerhana Matahari, jalur gerhana, dan waktu kontak di lokasi.", icon: "eclipse"},
  {label: "Gerhana Bulan", href: "/lunar-eclipse", description: "Daftar gerhana Bulan dan waktu kontak di lokasi Anda.", icon: "lunar"},
  {label: "Kalender Hijriah", href: "/calendar", description: "Kalender Hijriah bulanan lengkap dengan pasaran dan tanggal penting.", icon: "calendar"},
  {label: "Perbandingan Kriteria", href: "/compare", description: "Awal bulan menurut MABIMS, KHGT/Turki, Wujudul Hilal, dan Ummul Qura.", icon: "compare"},
  {label: "Konversi Tanggal", href: "/convert", description: "Konversi tanggal Masehi ↔ Hijriah.", icon: "convert"},
  {label: "Julian Day", href: "/julian-day", description: "Konversi tanggal & jam ke Julian Day dan sebaliknya.", icon: "julian"},
  {label: "Jarak Safar", href: "/safar", description: "Jarak antara dua tempat sebagai acuan rukhsah safar.", icon: "safar"},
  {label: "Bola Langit", href: "/celestial-sphere", description: "Bola langit 3D: koordinat horizon, ekuator, dan ekliptika.", icon: "sphere"},
  {label: "Generate Polinomial", href: "/polynom", description: "Koefisien polinomial posisi Matahari & Bulan.", icon: "function"},
  {label: "Kalkulator", href: "/calc", description: "JD, ΔT, kemiringan ekliptika, nutasi, perata waktu, dan GST untuk waktu tertentu.", icon: "calculator"},
];
