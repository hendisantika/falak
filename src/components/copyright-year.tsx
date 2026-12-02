"use client";

import {useSyncExternalStore} from "react";

/** Tahun saat build (next.config.ts → env.BUILD_YEAR), dipakai di HTML statis & saat hydration. */
const BUILD_YEAR = Number(process.env.BUILD_YEAR) || 2026;

const subscribe = () => () => {};
const currentYear = () => new Date().getFullYear();
const buildYear = () => BUILD_YEAR;

/**
 * "© 2026" yang ikut berganti otomatis saat tahun baru tanpa perlu deploy ulang.
 * `new Date()` tidak boleh dievaluasi saat prerender (Cache Components), jadi server memakai tahun build,
 * lalu browser langsung merender ulang dengan tahun berjalan (tanpa hydration mismatch).
 */
export function CopyrightYear() {
  return <>© {useSyncExternalStore(subscribe, currentYear, buildYear)}</>;
}
