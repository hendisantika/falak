"use client";

import {Button, Spinner} from "@heroui/react";
import {usePathname, useRouter} from "next/navigation";
import {useEffect, useRef, useState, useTransition} from "react";

import {DownloadButtons, Panel, SelectField, TextInput} from "@/components/ui";
import {fileName} from "@/lib/export";
import {featureLabel} from "@/lib/features";
import {RECENT_PAGE_SIZES, RECENT_QUERY_MAX} from "@/lib/stats-paging";
import type {RecentPageSize} from "@/lib/stats-paging";
import type {FeatureStat, UserStats} from "@/lib/server/stats";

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

/** Tren 30 hari satu fitur. */
function Sparkline({series}: {series: number[]}) {
  const W = 120, H = 28;
  const max = Math.max(1, ...series);
  const pts = series.map((v, i) => `${(i / (series.length - 1)) * W},${H - 2 - (v / max) * (H - 4)}`).join(" ");
  return (
    <svg aria-hidden className="h-7 w-[120px]" viewBox={`0 0 ${W} ${H}`}>
      <polyline className="stroke-zamrud" fill="none" points={pts} strokeLinejoin="round" strokeWidth={1.5} />
    </svg>
  );
}

function FeaturesPanel({features, today}: {features: FeatureStat[]; today: string}) {
  const [range, setRange] = useState<7 | 30>(30);
  const rows = [...features]
    .map((f) => ({...f, visits: range === 7 ? f.visits7 : f.visits30, users: range === 7 ? f.users7 : f.users30}))
    .filter((f) => f.visits > 0)
    .sort((a, b) => b.visits - a.visits || b.users - a.users);
  const max = Math.max(1, ...rows.map((r) => r.visits));
  const total = rows.reduce((a, r) => a + r.visits, 0);
  return (
    <Panel
      title="Fitur terpopuler"
      tools={
        <>
          <div aria-label="Rentang waktu" className="inline-flex rounded-full bg-default/60 p-0.5 text-xs" role="radiogroup">
            {([7, 30] as const).map((d) => (
              <button
                key={d}
                aria-checked={range === d}
                className={"rounded-full px-3 py-1 " + (range === d ? "bg-zamrud text-white" : "hover:bg-default")}
                role="radio"
                type="button"
                onClick={() => setRange(d)}
              >
                {d} hari
              </button>
            ))}
          </div>
          <DownloadButtons
            filename={fileName("fitur-terpopuler", today)}
            tables={() => [
              {
                name: "Fitur",
                meta: [["Zona waktu", "Asia/Jakarta"]],
                header: ["Fitur", "Path", "Kunjungan 7 hari", "Pengguna 7 hari", "Kunjungan 30 hari", "Pengguna 30 hari"],
                rows: features.map((f) => [featureLabel(f.feature), f.feature, f.visits7, f.users7, f.visits30, f.users30]),
              },
            ]}
          />
        </>
      }
    >
      {rows.length === 0 ? (
        <p className="text-sm text-muted">Belum ada data kunjungan fitur untuk {range} hari terakhir.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-muted">
                <th className="w-8 py-2 pr-2 font-medium">#</th>
                <th className="py-2 pr-3 font-medium">Fitur</th>
                <th className="py-2 pr-3 text-right font-medium">Kunjungan</th>
                <th className="py-2 pr-3 text-right font-medium">Pengguna</th>
                <th className="py-2 font-medium">Tren 30 hari</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.feature} className="border-t border-separator">
                  <td className="py-1.5 pr-2 text-muted tabular-nums">{i + 1}</td>
                  <td className="py-1.5 pr-3">
                    <div className="font-medium">{featureLabel(r.feature)}</div>
                    <div className="mt-1 h-1.5 rounded-full bg-default/60">
                      <div className="h-1.5 rounded-full bg-zamrud/80" style={{width: `${(r.visits / max) * 100}%`}} />
                    </div>
                  </td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">
                    {r.visits.toLocaleString("id-ID")}
                    <span className="ml-1 text-xs text-muted">({Math.round((r.visits / total) * 100)}%)</span>
                  </td>
                  <td className="py-1.5 pr-3 text-right tabular-nums">{r.users.toLocaleString("id-ID")}</td>
                  <td className="py-1.5">
                    <Sparkline series={r.series} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-muted">
        Kunjungan = berapa kali halaman fitur dibuka oleh pengguna yang login; pengguna = jumlah akun berbeda. Data mulai
        tercatat sejak fitur statistik ini dipasang.
      </p>
    </Panel>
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

      <FeaturesPanel features={stats.features} today={stats.today} />

      <RecentUsersPanel stats={stats} />
    </div>
  );
}

/** Tabel pengguna terakhir aktif dengan pagination di sisi server (?per=&page=). */
function RecentUsersPanel({stats}: {stats: UserStats}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const {recent, recentPage: page, recentPerPage: perPage, recentQuery: query, recentTotal: matched, total} = stats;
  const pages = Math.max(1, Math.ceil(matched / perPage));
  const from = matched === 0 ? 0 : (page - 1) * perPage + 1;
  const to = (page - 1) * perPage + recent.length;
  const [search, setSearch] = useState(query);
  // Kata kunci terakhir yang dikirim ke URL; beda dengan `query` berarti navigasi Back/Forward.
  const pushed = useRef(query);

  function go(nextPage: number, nextPer: RecentPageSize = perPage, nextQuery: string = query) {
    pushed.current = nextQuery;
    const params = new URLSearchParams({per: String(nextPer), page: String(nextPage)});
    if (nextQuery) {
      params.set("q", nextQuery);
    }
    startTransition(() => router.push(`${pathname}?${params}`, {scroll: false}));
  }

  // Cari setelah admin berhenti mengetik 400 ms; kembali ke halaman 1.
  useEffect(() => {
    const q = search.trim();
    if (q === pushed.current) {
      return;
    }
    const timer = setTimeout(() => go(1, perPage, q), 400);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Back/Forward browser mengubah ?q= tanpa mengetik: samakan isi kotak cari.
  useEffect(() => {
    if (query !== pushed.current) {
      pushed.current = query;
      setSearch(query);
    }
  }, [query]);

  function reset() {
    setSearch("");
    go(1, perPage, "");
  }

  const fmt = (n: number) => n.toLocaleString("id-ID");

  return (
    <Panel title={`Pengguna terakhir aktif (${fmt(total)})`}>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <TextInput
          className="w-full sm:w-72"
          label="Cari nama atau email"
          placeholder="mis. hendi atau @gmail.com"
          value={search}
          onChange={(v) => setSearch(v.slice(0, RECENT_QUERY_MAX))}
        />
        {(search || query) && (
          <Button className="mb-0.5" isDisabled={pending} size="sm" variant="secondary" onPress={reset}>
            Reset
          </Button>
        )}
        <SelectField
          className="w-36"
          label="Tampilkan"
          options={RECENT_PAGE_SIZES.map((n) => ({id: n, label: `${fmt(n)} baris`}))}
          value={perPage}
          onChange={(n) => go(1, n)}
        />
        <p aria-live="polite" className="flex items-center gap-2 pb-2 text-sm text-muted">
          {pending && <Spinner size="sm" />}
          {query
            ? `Menampilkan ${fmt(from)}–${fmt(to)} dari ${fmt(matched)} pengguna cocok dengan “${query}”`
            : `Menampilkan ${fmt(from)}–${fmt(to)} dari ${fmt(total)} pengguna`}
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="text-left text-muted">
              <th className="py-2 pr-3 text-right font-medium">No</th>
              <th className="py-2 pr-3 font-medium">Nama</th>
              <th className="py-2 pr-3 font-medium">Email</th>
              <th className="py-2 pr-3 font-medium">Terdaftar</th>
              <th className="py-2 pr-3 font-medium">Terakhir aktif</th>
              <th className="py-2 text-right font-medium">Hari aktif</th>
            </tr>
          </thead>
          <tbody className={pending ? "opacity-60" : undefined}>
            {recent.length === 0 && (
              <tr className="border-t border-separator">
                <td className="py-4 text-center text-muted" colSpan={6}>
                  {query ? `Tidak ada pengguna dengan nama atau email “${query}”.` : "Belum ada pengguna."}
                </td>
              </tr>
            )}
            {recent.map((u, i) => (
              <tr key={u.email} className="border-t border-separator">
                <td className="py-1.5 pr-3 text-right tabular-nums text-muted">{fmt(from + i)}</td>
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
      <nav aria-label="Halaman pengguna" className="mt-3 flex flex-wrap items-center gap-2">
        <Button isDisabled={pending || page <= 1} size="sm" variant="secondary" onPress={() => go(1)}>
          « Awal
        </Button>
        <Button isDisabled={pending || page <= 1} size="sm" variant="secondary" onPress={() => go(page - 1)}>
          ‹ Sebelumnya
        </Button>
        <span className="px-2 text-sm tabular-nums">
          Halaman {fmt(page)} dari {fmt(pages)}
        </span>
        <Button isDisabled={pending || page >= pages} size="sm" variant="secondary" onPress={() => go(page + 1)}>
          Berikutnya ›
        </Button>
        <Button isDisabled={pending || page >= pages} size="sm" variant="secondary" onPress={() => go(pages)}>
          Akhir »
        </Button>
      </nav>
      <p className="mt-3 text-xs text-muted">
        DAU dihitung dari pengguna yang login dan membuka aplikasi pada hari tersebut (zona Asia/Jakarta). Pengunjung tanpa login
        tercatat di Vercel Web Analytics.
      </p>
    </Panel>
  );
}
