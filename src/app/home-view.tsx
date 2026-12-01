"use client";

import {Card} from "@heroui/react";
import {useMemo, useState} from "react";

import {HijriyahCalendar} from "@/components/hijriyah-calendar";
import type {HijriMonth} from "@/components/hijriyah-calendar";
import {Globe, now} from "@/lib/astro/horison";
import {prayerTimes} from "@/lib/astro/data";
import moment from "@/lib/moment";
import {useSettings} from "@/lib/settings";

const LABELS: Record<string, string> = {
  subuh: "Subuh",
  terbit: "Terbit",
  dzuhur: "Dzuhur",
  ashar: "Ashar",
  maghrib: "Maghrib",
  isya: "Isya",
};

export function HomeView() {
  const {location, prayer, criteria} = useSettings();
  const [month, setMonth] = useState<HijriMonth>({});

  const times = useMemo(() => {
    const {y, m, d} = now();
    const zone = location.offset || 420;
    return prayerTimes(y, m, d, location, prayer)
      .filter((v) => LABELS[v.name])
      .map((v) => ({
        key: v.name,
        label: LABELS[v.name],
        time: moment(v.time).utcOffset(zone).format("HH:mm"),
      }));
  }, [location, prayer]);

  const latLon = useMemo(() => Globe.fromLoc(location).toString(), [location]);

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{location.name || "Lokasi"}</h1>
        <p className="text-sm text-muted">
          {latLon} · {moment().format("dddd, D MMMM YYYY")}
        </p>
      </div>

      <div className="grid grid-cols-3 gap-3 md:grid-cols-6">
        {times.map((t) => (
          <div key={t.key} className="rounded-2xl bg-success-soft px-3 py-3 text-success-soft-foreground">
            <div className="text-xs font-medium uppercase tracking-wide">{t.label}</div>
            <div className="text-2xl font-semibold tabular-nums">{t.time}</div>
          </div>
        ))}
      </div>

      <Card>
        <Card.Content>
          <HijriyahCalendar
            showNote
            criteria={criteria}
            loc={location}
            month={month.month}
            year={month.year}
            onNavigate={setMonth}
          />
        </Card.Content>
      </Card>
    </div>
  );
}
