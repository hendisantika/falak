"use client";

import {Volume, VolumeXmark} from "@gravity-ui/icons";
import {Button} from "@heroui/react";
import {useEffect, useState} from "react";

import {ADZAN_LABELS, ADZAN_PRAYERS, EARLY_ADZAN_MINUTES, adzanSrc, earlyAdzanTime, playAdzan, stopAdzan, unlockAdzanAudio} from "@/lib/adzan";
import type {AdzanPrayer} from "@/lib/adzan";
import {useSettings} from "@/lib/settings";
import {tzMinutes} from "@/lib/tz";

/** Adzan masih diputar bila halaman baru sempat memeriksa ≤ 60 detik setelah waktunya (mis. tab sempat ditidurkan). */
const GRACE_MS = 60_000;
/** Pemeriksaan ulang paling lambat tiap menit (jam komputer bisa bergeser / tab ditidurkan). */
const MAX_WAIT_MS = 60_000;
/** Penanda adzan terakhir yang diputar, agar tidak dobel antar tab atau setelah reload. */
const LAST_KEY = "falak/adzan-last";

type Alert = {prayer: AdzanPrayer; src: string; state: "playing" | "blocked"};

function claim(id: string): boolean {
  try {
    if (localStorage.getItem(LAST_KEY) === id) {
      return false;
    }
    localStorage.setItem(LAST_KEY, id);
  } catch {
    // storage tidak tersedia: tetap putar
  }
  return true;
}

/**
 * Memutar adzan otomatis saat waktu shalat tiba, selama tab PERSIS Times terbuka.
 * Dipasang sekali di AppShell; tidak merender apa pun kecuali banner saat adzan berbunyi.
 */
export function AdzanPlayer() {
  const {ready, location, prayer, adzan} = useSettings();
  const [alert, setAlert] = useState<Alert | null>(null);

  const active = ready && adzan.enabled && ADZAN_PRAYERS.some((p) => adzanSrc(adzan, p));

  // Browser hanya mengizinkan audio setelah ada interaksi pengguna: buka izinnya pada klik/ketuk pertama.
  useEffect(() => {
    if (!active) {
      return;
    }
    const unlock = () => unlockAdzanAudio();
    window.addEventListener("pointerdown", unlock, {once: true});
    window.addEventListener("keydown", unlock, {once: true});
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, [active]);

  useEffect(() => {
    if (!active) {
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    function fire(p: AdzanPrayer, src: string) {
      setAlert({prayer: p, src, state: "playing"});
      playAdzan(src, adzan.volume, () => setAlert(null)).catch(() =>
        setAlert((a) => (a && a.src === src ? {...a, state: "blocked"} : a)),
      );
    }

    async function check() {
      const {prayerSchedule} = await import("@/lib/prayer");
      if (cancelled) {
        return;
      }
      const now = Date.now();
      const offset = tzMinutes(location);
      let next = Infinity;

      // Hari ini dan besok (menurut zona waktu lokasi), agar Subuh besok ikut terjadwal setelah Isya.
      for (const plusDays of [0, 1]) {
        const local = new Date(now + offset * 60_000 + plusDays * 86_400_000);
        const date = {year: local.getUTCFullYear(), month: local.getUTCMonth() + 1, day: local.getUTCDate()};
        const slots: {p: AdzanPrayer; time: number | null}[] = [];
        for (const row of prayerSchedule(date, location, prayer)) {
          if (ADZAN_PRAYERS.includes(row.key as AdzanPrayer)) {
            slots.push({p: row.key as AdzanPrayer, time: row.time});
          }
          if (row.key === "subuh") {
            // Adzan awal: sekian menit sebelum Subuh tanggal yang sama (bisa jatuh sebelum tengah malam).
            slots.push({p: "awal", time: row.time === null ? null : earlyAdzanTime(row.time)});
          }
        }
        for (const {p, time} of slots) {
          const src = adzanSrc(adzan, p);
          if (!src || time === null) {
            continue;
          }
          if (time > now) {
            next = Math.min(next, time);
          } else if (now - time <= GRACE_MS && claim(`${date.year}-${date.month}-${date.day}/${p}`)) {
            fire(p, src);
          }
        }
      }
      timer = setTimeout(check, Math.max(250, Math.min(next - now, MAX_WAIT_MS)));
    }

    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [active, location, prayer, adzan]);

  if (!alert) {
    return null;
  }

  const close = () => {
    stopAdzan();
    setAlert(null);
  };

  return (
    <div
      aria-live="assertive"
      className="fixed inset-x-4 bottom-4 z-50 flex flex-wrap items-center gap-3 rounded-2xl bg-malam p-4 text-white shadow-xl ring-1 ring-kuningan/40 sm:left-auto sm:max-w-sm"
      role="status"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-kuningan/15 text-kuningan-muda">
        <Volume className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">
          {alert.prayer === "awal"
            ? `Adzan awal: Subuh ±${EARLY_ADZAN_MINUTES} menit lagi`
            : `Waktu ${ADZAN_LABELS[alert.prayer]} telah tiba`}
        </p>
        <p className="text-xs text-white/65">
          {alert.state === "playing" ? "Adzan sedang diputar." : "Browser menahan suara otomatis. Ketuk untuk memutar adzan."}
        </p>
      </div>
      <div className="flex gap-2">
        {alert.state === "blocked" && (
          <Button
            className="bg-kuningan text-malam"
            size="sm"
            onPress={() => {
              setAlert({...alert, state: "playing"});
              playAdzan(alert.src, adzan.volume, () => setAlert(null)).catch(() => setAlert(null));
            }}
          >
            Putar adzan
          </Button>
        )}
        <Button className="text-white" size="sm" variant="ghost" onPress={close}>
          <VolumeXmark />
          {alert.state === "playing" ? "Hentikan" : "Tutup"}
        </Button>
      </div>
    </div>
  );
}
