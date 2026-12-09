/** Ikon menu fitur (sidebar & landing page). */
import {
  ArrowRightArrowLeft,
  Calculator,
  Calendar,
  ChartColumn,
  Circle,
  CircleInfo,
  Globe,
  Hashtag,
  House,
  LayoutCells,
  Route,
  ScalesBalanced,
  Moon,
  Sun,
} from "@gravity-ui/icons";
import type {ReactNode} from "react";

import type {MenuItem} from "@/lib/menu";

function MosqueIcon(props: {className?: string}) {
  return (
    <svg aria-hidden fill="currentColor" height="16" viewBox="0 0 16 16" width="16" {...props}>
      <path d="M8 1c.3 1 1.2 1.5 2 2.1C11.3 4 12 5 12 6.5V7h1V5.5h1V15H2V5.5h1V7h1v-.5C4 5 4.7 4 6 3.1 6.8 2.5 7.7 2 8 1Zm-1 10v3h2v-3a1 1 0 1 0-2 0ZM5.5 8h5V6.5c0-1-.5-1.6-1.5-2.3L8 3.5l-1 .7c-1 .7-1.5 1.3-1.5 2.3V8Z" />
    </svg>
  );
}

function KaabaIcon(props: {className?: string}) {
  return (
    <svg aria-hidden fill="currentColor" height="16" viewBox="0 0 16 16" width="16" {...props}>
      <path d="M2 4.5 8 2l6 2.5v8L8 15l-6-2.5v-8Zm1.5 1.6v1.3L8 9.2l4.5-1.8V6.1L8 7.9 3.5 6.1Z" />
    </svg>
  );
}

function LunarEclipseIcon(props: {className?: string}) {
  return (
    <svg aria-hidden fill="none" height="16" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 16 16" width="16" {...props}>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function GregorianIcon(props: {className?: string}) {
  return (
    <svg aria-hidden fill="none" height="16" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 16 16" width="16" {...props}>
      <rect height="11.5" rx="1.75" width="12.5" x="1.75" y="2.75" />
      <path d="M1.75 6.25h12.5M5 1.5v2.5M11 1.5v2.5" strokeLinecap="round" />
      <path d="M4.5 9h1.5M7.25 9h1.5M10 9h1.5M4.5 11.5h1.5M7.25 11.5h1.5" strokeLinecap="round" />
    </svg>
  );
}

export const MENU_ICONS: Record<MenuItem["icon"] | "home" | "stats" | "about", (p: {className?: string}) => ReactNode> = {
  home: House,
  stats: ChartColumn,
  about: CircleInfo,
  mosque: MosqueIcon,
  qibla: KaabaIcon,
  sun: Sun,
  moon: Moon,
  hilal: Moon,
  eclipse: Circle,
  lunar: LunarEclipseIcon,
  calendar: Calendar,
  gregorian: GregorianIcon,
  compare: ScalesBalanced,
  convert: ArrowRightArrowLeft,
  julian: Hashtag,
  safar: Route,
  sphere: Globe,
  calculator: Calculator,
  ephemeris: LayoutCells,
};
