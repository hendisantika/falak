/**
 * Login dengan Google (OAuth 2.0 authorization code + PKCE). Sesi disimpan di cookie
 * terenkripsi (iron-session); data user & aktivitas harian di Postgres untuk statistik /admin.
 */
import "server-only";

import {getIronSession} from "iron-session";
import {cookies} from "next/headers";

import {authEnabled, SESSION_COOKIE, SESSION_TTL} from "@/lib/server/auth-env";
import {ensureSchema, sql, STATS_TZ} from "@/lib/server/db";

export {authEnabled, SESSION_COOKIE};

export type SessionUser = {id: number; email: string; name: string; picture: string};
type SessionData = {user?: SessionUser};

/** Cookie singkat berisi state & PKCE verifier selama proses login. */
export const OAUTH_COOKIE = "falak_oauth";

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    password: process.env.SESSION_PASSWORD!,
    cookieName: SESSION_COOKIE,
    ttl: SESSION_TTL,
    cookieOptions: {httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/"},
  });
}

/** User yang sedang login, atau null (juga null bila login belum dikonfigurasi). */
export async function currentUser(): Promise<SessionUser | null> {
  if (!authEnabled()) {
    return null;
  }
  return (await getSession()).user ?? null;
}

export function isAdmin(email: string | undefined | null): boolean {
  if (!email) {
    return false;
  }
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return admins.includes(email.toLowerCase());
}

export type GoogleProfile = {sub: string; email: string; name?: string; picture?: string};

/** Simpan/perbarui user dari profil Google lalu catat aktivitas hari ini. */
export async function upsertUser(p: GoogleProfile): Promise<SessionUser> {
  await ensureSchema();
  const db = sql();
  const [row] = await db<{id: number; email: string; name: string | null; picture: string | null}[]>`
    INSERT INTO users (google_sub, email, name, picture)
    VALUES (${p.sub}, ${p.email}, ${p.name ?? null}, ${p.picture ?? null})
    ON CONFLICT (google_sub) DO UPDATE
      SET email = EXCLUDED.email, name = EXCLUDED.name, picture = EXCLUDED.picture, last_seen_at = now()
    RETURNING id, email, name, picture`;
  await recordActivity(row!.id);
  return {id: row!.id, email: row!.email, name: row!.name ?? row!.email, picture: row!.picture ?? ""};
}

/** Tandai user aktif hari ini (zona Asia/Jakarta) — dasar hitungan DAU. false bila user sudah tidak ada. */
export async function recordActivity(userId: number): Promise<boolean> {
  await ensureSchema();
  const db = sql();
  const found = await db`UPDATE users SET last_seen_at = now() WHERE id = ${userId} RETURNING id`;
  if (!found.length) {
    return false;
  }
  await db`
    INSERT INTO user_activity (user_id, day)
    VALUES (${userId}, (now() AT TIME ZONE ${STATS_TZ})::date)
    ON CONFLICT (user_id, day) DO UPDATE SET hits = user_activity.hits + 1`;
  return true;
}

/** Catat satu kunjungan user ke sebuah fitur hari ini (zona Asia/Jakarta). */
export async function recordFeatureVisit(userId: number, feature: string): Promise<void> {
  await ensureSchema();
  const db = sql();
  await db`
    INSERT INTO feature_visits (user_id, day, feature)
    VALUES (${userId}, (now() AT TIME ZONE ${STATS_TZ})::date, ${feature})
    ON CONFLICT (user_id, day, feature) DO UPDATE SET hits = feature_visits.hits + 1`;
}

/** Path tujuan setelah login: hanya path internal. */
export function safeNext(next: string | null | undefined): string {
  // Hanya path internal. Parser URL menganggap backslash sama dengan "/" dan membuang tab/baris baru,
  // sehingga "/<backslash>example.com" atau "/<tab>/example.com" menjadi URL ke domain lain: tolak
  // karakter itu, lalu pastikan hasil parse tetap di origin yang sama.
  if (!next || !next.startsWith("/") || /[\\\u0000-\u001f\u007f]/.test(next)) {
    return "/";
  }
  const base = "https://falak.invalid";
  let url: URL;
  try {
    url = new URL(next, base);
  } catch {
    return "/";
  }
  if (url.origin !== base || url.pathname.startsWith("/api/")) {
    return "/";
  }
  return url.pathname + url.search + url.hash;
}
