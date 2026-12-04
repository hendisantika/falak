export type MenuItem = {
  label: string;
  href: string;
  /** Ringkasan singkat untuk landing page. */
  description: string;
  icon: "mosque" | "qibla" | "sun" | "moon" | "hilal" | "eclipse" | "lunar" | "calendar" | "gregorian" | "compare" | "convert" | "julian" | "safar" | "sphere" | "calculator" | "ephemeris";
};

export const MENU: MenuItem[] = [
  {label: "Waktu Shalat", href: "/shalat", description: "Jadwal harian & bulanan untuk lokasi Anda, dengan ihtiyat dan kriteria waktu yang bisa diatur.", icon: "mosque"},
  {label: "Arah Kiblat", href: "/qibla", description: "Azimut kiblat dan jarak ke Ka'bah dari lokasi mana pun.", icon: "qibla"},
  {label: "Posisi Matahari", href: "/sun", description: "Posisi Matahari real time: azimut, tinggi, deklinasi, dan lintasan harian di ufuk.", icon: "sun"},
  {label: "Posisi Bulan", href: "/moon", description: "Posisi Bulan real time: azimut, tinggi, fase, iluminasi, dan jarak.", icon: "moon"},
  {label: "Data Ephemeris", href: "/ephemeris", description: "Tabel ephemeris Matahari & Bulan per interval: bujur, RA, deklinasi, paralaks, semi diameter, perata waktu, fraksi iluminasi, dan lainnya.", icon: "ephemeris"},
  {label: "Hilal", href: "/hilal", description: "Data hilal awal bulan, peta & kurva visibilitas, serta kurva Kastner.", icon: "hilal"},
  {label: "Gerhana Matahari", href: "/solar-eclipse", description: "Daftar gerhana Matahari, jalur gerhana, dan waktu kontak di lokasi.", icon: "eclipse"},
  {label: "Gerhana Bulan", href: "/lunar-eclipse", description: "Daftar gerhana Bulan dan waktu kontak di lokasi Anda.", icon: "lunar"},
  {label: "Almanak", href: "/calendar", description: "Kalender Hijriah setahun dengan tanggal penting, plus hisab hilal tiap awal bulan: per lokasi, per provinsi, se-Indonesia, peta dan kurva visibilitas.", icon: "calendar"},
  {label: "Kalender Masehi", href: "/masehi", description: "Kalender Masehi setahun dengan tanggal Hijriah serta hari libur nasional dan cuti bersama sesuai SKB 3 Menteri.", icon: "gregorian"},
  {label: "Perbandingan Kriteria", href: "/compare", description: "Awal bulan menurut MABIMS, KHGT/Turki, Wujudul Hilal, dan Ummul Qura.", icon: "compare"},
  {label: "Konversi Tanggal", href: "/convert", description: "Konversi tanggal Masehi ↔ Hijriah.", icon: "convert"},
  {label: "Julian Day", href: "/julian-day", description: "Konversi tanggal & jam ke Julian Day dan sebaliknya.", icon: "julian"},
  {label: "Jarak Safar", href: "/safar", description: "Jarak antara dua tempat sebagai acuan rukhsah safar.", icon: "safar"},
  {label: "Kalkulator", href: "/calc", description: "Kalkulator scientific: trigonometri derajat/radian, pangkat, akar, logaritma, dan hasil dalam derajat-menit-detik.", icon: "calculator"},
  {label: "Bola Langit", href: "/celestial-sphere", description: "Bola langit 3D: koordinat horizon, ekuator, dan ekliptika.", icon: "sphere"},
];
