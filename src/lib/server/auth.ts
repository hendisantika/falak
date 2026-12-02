/**
 * Login opsional dengan Google (OAuth 2.0 authorization code + PKCE). Sesi disimpan di cookie
 * terenkripsi (iron-session); data user & aktivitas harian di Postgres untuk statistik /admin.
 */
import "server-only";

import {getIronSession} from "iron-session";
import {cookies} from "next/headers";

import {ensureSchema, hasDatabase, sql, STATS_TZ} from "@/lib/server/db";

export type SessionUser = {id: number; email: string; name: string; picture: string};
type SessionData = {user?: SessionUser};

export const SESSION_COOKIE = "falak_session";
/** Cookie singkat berisi state & PKCE verifier selama proses login. */
export const OAUTH_COOKIE = "falak_oauth";
const MAX_AGE = 60 * 60 * 24 * 30;

/** Login hanya aktif bila semua env sudah diset; tanpa itu tombol Masuk disembunyikan. */
export function authEnabled(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && (process.env.SESSION_PASSWORD?.length ?? 0) >= 32 && hasDatabase());
}

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), {
    password: process.env.SESSION_PASSWORD!,
    cookieName: SESSION_COOKIE,
    ttl: MAX_AGE,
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

/** Path tujuan setelah login: hanya path internal. */
export function safeNext(next: string | null | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/api/") ? next : "/";
}
