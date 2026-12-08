/** Statistik pengguna untuk /admin: total user, DAU/WAU/MAU, dan rangkaian 30 hari (zona Asia/Jakarta). */
import "server-only";

import {ensureSchema, sql, STATS_TZ} from "@/lib/server/db";
import {parseRecentPaging} from "@/lib/stats-paging";
import {likePattern} from "@/lib/stats-paging";
import type {RecentPageSize, RecentPaging} from "@/lib/stats-paging";

export type StatsDay = {day: string; active: number; newUsers: number};
export type RecentUser = {name: string; email: string; created: string; lastSeen: string; days: number};
/** Kunjungan satu fitur: 7 & 30 hari terakhir, plus rangkaian harian 30 hari (lama → baru). */
export type FeatureStat = {feature: string; visits7: number; users7: number; visits30: number; users30: number; series: number[]};

export type UserStats = {
  today: string;
  total: number;
  newToday: number;
  dau: number;
  wau: number;
  mau: number;
  series: StatsDay[];
  recent: RecentUser[];
  /** Halaman tabel pengguna (mulai 1) dan jumlah baris per halaman. */
  recentPage: number;
  recentPerPage: RecentPageSize;
  /** Kata kunci pencarian nama/email ("" = semua) dan jumlah pengguna yang cocok. */
  recentQuery: string;
  recentTotal: number;
  features: FeatureStat[];
};

export async function userStats(paging: RecentPaging = parseRecentPaging(null, null)): Promise<UserStats> {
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
  // Pencarian nama/email (tidak peka huruf besar/kecil); kata kunci kosong = semua pengguna.
  const q = paging.q;
  const match = q ? db`WHERE u.name ILIKE ${likePattern(q)} OR u.email ILIKE ${likePattern(q)}` : db``;
  const [{matched}] = q ? await db<{matched: number}[]>`SELECT count(*)::int AS matched FROM users u ${match}` : [{matched: sum!.total}];
  // Halaman di luar jangkauan (mis. ?page=99) → halaman terakhir.
  const perPage = paging.perPage;
  const page = Math.min(paging.page, Math.max(1, Math.ceil(matched! / perPage)));
  const recent = await db<{name: string | null; email: string; created: string; last_seen: string; days: number}[]>`
    SELECT u.name, u.email,
      to_char(u.created_at AT TIME ZONE ${tz}, 'YYYY-MM-DD HH24:MI') AS created,
      to_char(u.last_seen_at AT TIME ZONE ${tz}, 'YYYY-MM-DD HH24:MI') AS last_seen,
      (SELECT count(*)::int FROM user_activity a WHERE a.user_id = u.id) AS days
    FROM users u ${match}
    ORDER BY u.last_seen_at DESC, u.id
    LIMIT ${perPage} OFFSET ${(page - 1) * perPage}`;
  const featureRows = await db<{feature: string; v7: number; u7: number; v30: number; u30: number}[]>`
    WITH t AS (SELECT (now() AT TIME ZONE ${tz})::date AS d)
    SELECT feature,
      coalesce(sum(hits) FILTER (WHERE day > t.d - 7), 0)::int AS v7,
      count(DISTINCT user_id) FILTER (WHERE day > t.d - 7)::int AS u7,
      sum(hits)::int AS v30,
      count(DISTINCT user_id)::int AS u30
    FROM feature_visits, t
    WHERE day > t.d - 30
    GROUP BY feature
    ORDER BY v30 DESC`;
  const featureDays = await db<{feature: string; idx: number; visits: number}[]>`
    WITH t AS (SELECT (now() AT TIME ZONE ${tz})::date AS d)
    SELECT feature, (29 - (t.d - day))::int AS idx, sum(hits)::int AS visits
    FROM feature_visits, t
    WHERE day > t.d - 30
    GROUP BY feature, t.d, day`;
  const seriesOf = new Map<string, number[]>();
  for (const r of featureDays) {
    const arr = seriesOf.get(r.feature) ?? Array.from({length: 30}, () => 0);
    arr[r.idx] = r.visits;
    seriesOf.set(r.feature, arr);
  }
  return {
    today: sum!.today,
    total: sum!.total,
    newToday: sum!.new_today,
    dau: sum!.dau,
    wau: sum!.wau,
    mau: sum!.mau,
    series: series.map((r) => ({day: r.day, active: r.active, newUsers: r.new_users})),
    recent: recent.map((r) => ({name: r.name ?? "", email: r.email, created: r.created, lastSeen: r.last_seen, days: r.days})),
    recentPage: page,
    recentPerPage: perPage,
    recentQuery: q,
    recentTotal: matched!,
    features: featureRows.map((r) => ({
      feature: r.feature,
      visits7: r.v7,
      users7: r.u7,
      visits30: r.v30,
      users30: r.u30,
      series: seriesOf.get(r.feature) ?? Array.from({length: 30}, () => 0),
    })),
  };
}
