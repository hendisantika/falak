/**
 * Koneksi Postgres (Neon di production, lewat `DATABASE_URL` dari integrasi Vercel Marketplace).
 * Skema dibuat otomatis saat pertama dipakai (`CREATE TABLE IF NOT EXISTS`).
 */
import "server-only";

import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

const g = globalThis as unknown as {falakSql?: Sql; falakSchema?: Promise<void>};

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/** Klien SQL bersama; `prepare: false` agar aman lewat pooler Neon (PgBouncer). */
export function sql(): Sql {
  if (!g.falakSql) {
    g.falakSql = postgres(process.env.DATABASE_URL!, {max: 3, prepare: false, idle_timeout: 20});
  }
  return g.falakSql;
}

export function ensureSchema(): Promise<void> {
  if (!g.falakSchema) {
    const db = sql();
    g.falakSchema = (async () => {
      await db`
        CREATE TABLE IF NOT EXISTS users (
          id serial PRIMARY KEY,
          google_sub text UNIQUE NOT NULL,
          email text NOT NULL,
          name text,
          picture text,
          created_at timestamptz NOT NULL DEFAULT now(),
          last_seen_at timestamptz NOT NULL DEFAULT now()
        )`;
      await db`
        CREATE TABLE IF NOT EXISTS user_activity (
          user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          day date NOT NULL,
          hits integer NOT NULL DEFAULT 1,
          PRIMARY KEY (user_id, day)
        )`;
      // Kunjungan per fitur (halaman menu) per user per hari — untuk "Fitur terpopuler" di /admin.
      await db`
        CREATE TABLE IF NOT EXISTS feature_visits (
          user_id integer NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          day date NOT NULL,
          feature text NOT NULL,
          hits integer NOT NULL DEFAULT 1,
          PRIMARY KEY (user_id, day, feature)
        )`;
      await db`CREATE INDEX IF NOT EXISTS feature_visits_day ON feature_visits (day)`;
    })().catch((e) => {
      g.falakSchema = undefined;
      throw e;
    });
  }
  return g.falakSchema;
}

/** Zona waktu penghitungan "hari" untuk DAU. */
export const STATS_TZ = "Asia/Jakarta";
