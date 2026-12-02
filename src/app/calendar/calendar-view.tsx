"use client";

import {Card} from "@heroui/react";
import {useSearchParams} from "next/navigation";
import {useState} from "react";

import {CriteriaSelect} from "@/components/criteria-select";
import {HijriyahCalendar} from "@/components/hijriyah-calendar";
import {CheckboxField, PageHeader} from "@/components/ui";
import {YearNav} from "@/components/year-nav";
import {criteriaLabel, hijriFromJdn, todayJdn} from "@/lib/hijri";
import {queryNumber} from "@/lib/query";
import {useSettings} from "@/lib/settings";

const MONTHS = Array.from({length: 12}, (_, i) => i + 1);

export function CalendarView() {
  const params = useSearchParams();
  const {location, criteria} = useSettings();
  const [showNote, setShowNote] = useState(false);

  const [currentYear] = useState(() => hijriFromJdn(criteria, todayJdn(location.offset || 420)).year);
  const y = Math.max(1, Math.floor(queryNumber(params, "y") ?? currentYear));

  return (
    <>
      <PageHeader title={`Kalender Hijriah · ${criteriaLabel(criteria)}`}>
        <CriteriaSelect />
        <CheckboxField isSelected={showNote} label="Keterangan" onChange={setShowNote} />
        <YearNav path="/calendar" value={y} />
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        {MONTHS.map((m) => (
          <Card key={`${y}-${m}`}>
            <Card.Content>
              <HijriyahCalendar criteria={criteria} loc={location} month={m} showNote={showNote} year={y} />
            </Card.Content>
          </Card>
        ))}
      </div>
    </>
  );
}
