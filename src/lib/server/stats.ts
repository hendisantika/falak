/** Statistik pengguna untuk /admin: total user, DAU/WAU/MAU, dan rangkaian 30 hari (zona Asia/Jakarta). */
import "server-only";

import {ensureSchema, sql, STATS_TZ} from "@/lib/server/db";

export type StatsDay = {day: string; active: number; newUsers: number};
export type RecentUser = {name: string; email: string; created: string; lastSeen: string; days: number};
export type UserStats = {
  today: string;
  total: number;
  newToday: number;
  dau: number;
  wau: number;
  mau: number;
  series: StatsDay[];
  recent: RecentUser[];
};

export async function userStats(): Promise<UserStats> {
  await ensureSchema();
  const db = sql();
  const tz = STATS_TZ;
  const [sum] = await db<{today: string; total: number; new_today: number; dau: number; wau: number; mau: number}[]>`
    WITH t AS (SELECT (now() AT TIME ZONE ${tz})::date AS d)
    SELECT
      to_char(t.d, 'YYYY-MM-DD') AS today,
      (SELECT count(*)::int FROM users) AS total,
      (SELECT count(*)::int FROM users WHERE (created_at AT TIME ZONE ${tz})::date = t.d) AS new_today,
      (SELECT count(*)::int FROM user_activity WHERE day = t.d) AS dau,
      (SELECT count(DISTINCT user_id)::int FROM user_activity WHERE day > t.d - 7) AS wau,
      (SELECT count(DISTINCT user_id)::int FROM user_activity WHERE day > t.d - 30) AS mau
    FROM t`;
  const series = await db<{day: string; active: number; new_users: number}[]>`
    WITH t AS (SELECT (now() AT TIME ZONE ${tz})::date AS d),
    days AS (SELECT generate_series(t.d - 29, t.d, interval '1 day')::date AS day FROM t)
    SELECT
      to_char(days.day, 'YYYY-MM-DD') AS day,
      (SELECT count(*)::int FROM user_activity a WHERE a.day = days.day) AS active,
      (SELECT count(*)::int FROM users u WHERE (u.created_at AT TIME ZONE ${tz})::date = days.day) AS new_users
    FROM days ORDER BY days.day`;
  const recent = await db<{name: string | null; email: string; created: string; last_seen: string; days: number}[]>`
    SELECT u.name, u.email,
      to_char(u.created_at AT TIME ZONE ${tz}, 'YYYY-MM-DD HH24:MI') AS created,
      to_char(u.last_seen_at AT TIME ZONE ${tz}, 'YYYY-MM-DD HH24:MI') AS last_seen,
      (SELECT count(*)::int FROM user_activity a WHERE a.user_id = u.id) AS days
    FROM users u ORDER BY u.last_seen_at DESC LIMIT 50`;
  return {
    today: sum!.today,
    total: sum!.total,
    newToday: sum!.new_today,
    dau: sum!.dau,
    wau: sum!.wau,
    mau: sum!.mau,
    series: series.map((r) => ({day: r.day, active: r.active, newUsers: r.new_users})),
    recent: recent.map((r) => ({name: r.name ?? "", email: r.email, created: r.created, lastSeen: r.last_seen, days: r.days})),
  };
}
