"use client";

import {DownloadButtons, Panel} from "@/components/ui";
import {fileName} from "@/lib/export";
import type {UserStats} from "@/lib/server/stats";

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const shortDay = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${SHORT_MONTHS[m! - 1]}`;
};

function Tile({label, value, hint}: {label: string; value: number; hint: string}) {
  return (
    <div className="rounded-2xl border border-separator bg-surface p-4">
      <div className="text-sm text-muted">{label}</div>
      <div className="mt-1 text-3xl font-semibold tabular-nums">{value.toLocaleString("id-ID")}</div>
      <div className="mt-1 text-xs text-muted">{hint}</div>
    </div>
  );
}

/** Batang = pengguna aktif per hari, garis = pengguna baru. */
function Chart({series}: {series: UserStats["series"]}) {
  const W = 720, H = 240, L = 36, B = 28, T = 12, Rr = 8;
  const max = Math.max(1, ...series.map((s) => Math.max(s.active, s.newUsers)));
  const step = Math.max(1, Math.ceil(max / 4));
  const top = step * 4;
  const bw = (W - L - Rr) / series.length;
  const y = (v: number) => T + (H - T - B) * (1 - v / top);
  const x = (i: number) => L + bw * i + bw / 2;
  return (
    <svg className="w-full" role="img" aria-label="Grafik pengguna aktif harian 30 hari terakhir" viewBox={`0 0 ${W} ${H}`}>
      {[0, 1, 2, 3, 4].map((k) => (
        <g key={k}>
          <line className="stroke-separator" x1={L} x2={W - Rr} y1={y(k * step)} y2={y(k * step)} />
          <text className="fill-muted text-[10px]" textAnchor="end" x={L - 6} y={y(k * step) + 3}>
            {k * step}
          </text>
        </g>
      ))}
      {series.map((s, i) => (
        <g key={s.day}>
          <rect className="fill-zamrud/80" height={Math.max(0, y(0) - y(s.active))} rx={2} width={bw * 0.7} x={x(i) - bw * 0.35} y={y(s.active)}>
            <title>{`${shortDay(s.day)}: ${s.active} aktif, ${s.newUsers} baru`}</title>
          </rect>
          {i % 5 === 4 || i === 0 ? (
            <text className="fill-muted text-[10px]" textAnchor="middle" x={x(i)} y={H - 8}>
              {shortDay(s.day)}
            </text>
          ) : null}
        </g>
      ))}
      <polyline className="stroke-amber-500" fill="none" points={series.map((s, i) => `${x(i)},${y(s.newUsers)}`).join(" ")} strokeWidth={2} />
      {series.map((s, i) => (
        <circle key={s.day} className="fill-amber-500" cx={x(i)} cy={y(s.newUsers)} r={2.5} />
      ))}
    </svg>
  );
}

export function AdminStatsView({stats}: {stats: UserStats}) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Tile hint="Semua akun terdaftar" label="Total pengguna" value={stats.total} />
        <Tile hint={`Mendaftar ${shortDay(stats.today)}`} label="Baru hari ini" value={stats.newToday} />
        <Tile hint="Pengguna login yang aktif hari ini" label="DAU" value={stats.dau} />
        <Tile hint="Aktif 7 hari terakhir" label="WAU" value={stats.wau} />
        <Tile hint="Aktif 30 hari terakhir" label="MAU" value={stats.mau} />
      </div>

      <Panel
        title="30 hari terakhir"
        tools={
          <DownloadButtons
            filename={fileName("statistik-pengguna", stats.today)}
            tables={() => [
              {
                name: "Harian",
                meta: [
                  ["Total pengguna", String(stats.total)],
                  ["DAU / WAU / MAU", `${stats.dau} / ${stats.wau} / ${stats.mau}`],
                  ["Zona waktu", "Asia/Jakarta"],
                ],
                header: ["Tanggal", "Pengguna aktif", "Pengguna baru"],
                rows: stats.series.map((s) => [s.day, s.active, s.newUsers]),
              },
              {
                name: "Pengguna",
                header: ["Nama", "Email", "Terdaftar", "Terakhir aktif", "Hari aktif"],
                rows: stats.recent.map((u) => [u.name, u.email, u.created, u.lastSeen, u.days]),
              },
            ]}
          />
        }
      >
        <Chart series={stats.series} />
        <div className="mt-2 flex gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <span className="size-3 rounded-sm bg-zamrud/80" /> Pengguna aktif (login)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 bg-amber-500" /> Pengguna baru
          </span>
        </div>
      </Panel>

      <Panel title={`Pengguna terakhir aktif (${stats.recent.length})`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="py-2 pr-3 font-medium">Nama</th>
                <th className="py-2 pr-3 font-medium">Email</th>
                <th className="py-2 pr-3 font-medium">Terdaftar</th>
                <th className="py-2 pr-3 font-medium">Terakhir aktif</th>
                <th className="py-2 text-right font-medium">Hari aktif</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.map((u) => (
                <tr key={u.email} className="border-t border-separator">
                  <td className="py-1.5 pr-3">{u.name || "—"}</td>
                  <td className="py-1.5 pr-3">{u.email}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{u.created}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{u.lastSeen}</td>
                  <td className="py-1.5 text-right tabular-nums">{u.days}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted">
          DAU dihitung dari pengguna yang login dan membuka aplikasi pada hari tersebut (zona Asia/Jakarta). Pengunjung tanpa login
          tercatat di Vercel Web Analytics.
        </p>
      </Panel>
    </div>
  );
}
