"use client";

import {
  ArrowRightArrowLeft,
  Bars,
  Calculator,
  Calendar,
  Circle,
  Function as FunctionIcon,
  Gear,
  Globe,
  Hashtag,
  House,
  Route,
  ScalesBalanced,
  Moon,
  Sun,
  Xmark,
} from "@gravity-ui/icons";
import {Button, Modal} from "@heroui/react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Suspense, useState} from "react";
import type {ReactNode} from "react";

import {AuthMenu} from "@/components/auth-menu";
import {KhatamStar, OrnamentRule} from "@/components/ornaments";
import {SettingsPanel} from "@/components/settings/settings-forms";
import {MENU} from "@/lib/menu";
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

const ICONS: Record<MenuItem["icon"], (p: {className?: string}) => ReactNode> = {
  mosque: MosqueIcon,
  qibla: KaabaIcon,
  sun: Sun,
  moon: Moon,
  hilal: Moon,
  eclipse: Circle,
  lunar: LunarEclipseIcon,
  calendar: Calendar,
  compare: ScalesBalanced,
  convert: ArrowRightArrowLeft,
  julian: Hashtag,
  safar: Route,
  sphere: Globe,
  function: FunctionIcon,
  calculator: Calculator,
};

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

function Sidebar({onNavigate}: {onNavigate?: () => void}) {
  // Pathname adalah data URL — dibaca di dalam <Suspense> agar App Shell tetap statis.
  return (
    <Suspense fallback={<SidebarLinks pathname="" onNavigate={onNavigate} />}>
      <ActiveSidebar onNavigate={onNavigate} />
    </Suspense>
  );
}

function ActiveSidebar({onNavigate}: {onNavigate?: () => void}) {
  return <SidebarLinks pathname={usePathname()} onNavigate={onNavigate} />;
}

function SidebarLinks({pathname, onNavigate}: {pathname: string; onNavigate?: () => void}) {
  const items = [{label: "Beranda", href: "/", icon: null}, ...MENU];

  return (
    <nav aria-label="Menu utama" className="flex flex-col gap-1 p-3">
      {items.map((item) => {
        const Icon = item.icon ? ICONS[item.icon as MenuItem["icon"]] : House;
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            aria-current={active ? "page" : undefined}
            className={
              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors " +
              (active
                ? "bg-kuningan/15 font-medium text-kuningan-muda ring-1 ring-kuningan/40"
                : "text-white/75 hover:bg-white/5 hover:text-white")
            }
            href={item.href}
            onClick={onNavigate}
          >
            <Icon className={"size-4 shrink-0 " + (active ? "text-kuningan" : "")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link className="flex items-center gap-3 px-5 py-5 text-white" href="/">
      <KhatamStar className="size-9 shrink-0 text-kuningan" />
      <span className="leading-tight">
        <span className="font-arabic block text-2xl font-bold">فلك</span>
        <span className="block text-xs text-white/60">Hisab &amp; rukyat</span>
      </span>
    </Link>
  );
}

/** Isi sidebar: brand, menu, dan pita pola khatam di bagian bawah. */
function SidebarBody({onNavigate}: {onNavigate?: () => void}) {
  return (
    <>
      <Brand />
      <OrnamentRule className="mx-5 mb-2 text-kuningan/70" />
      <Sidebar onNavigate={onNavigate} />
      <div aria-hidden className="pattern-khatam mt-auto h-40 shrink-0 opacity-25 [mask-image:linear-gradient(to_bottom,transparent,black)]" />
    </>
  );
}

function SettingsModal() {
  return (
    <Modal>
      <Button isIconOnly aria-label="Pengaturan" variant="ghost">
        <Gear />
      </Button>
      <Modal.Backdrop>
        <Modal.Container scroll="inside" size="lg">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>Pengaturan</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <SettingsPanel />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

export function AppShell({children}: {children: ReactNode}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-full">
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto bg-malam lg:flex">
        <SidebarBody />
      </aside>

      {/* Sidebar mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            aria-label="Tutup menu"
            className="absolute inset-0 bg-backdrop"
            type="button"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col overflow-y-auto bg-malam shadow-xl">
            <Button
              isIconOnly
              aria-label="Tutup menu"
              className="absolute right-2 top-4 z-10 text-white"
              variant="ghost"
              onPress={() => setMobileOpen(false)}
            >
              <Xmark />
            </Button>
            <SidebarBody onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-separator bg-background/80 px-4 backdrop-blur">
          <Button
            isIconOnly
            aria-label="Buka menu"
            className="lg:hidden"
            variant="ghost"
            onPress={() => setMobileOpen(true)}
          >
            <Bars />
          </Button>
          <Link className="flex items-center gap-2 lg:hidden" href="/">
            <KhatamStar className="size-5 text-zamrud" />
            <span className="font-arabic text-lg font-bold text-malam">Falak</span>
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <AuthMenu />
            <SettingsModal />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>

        <footer className="px-4 pb-4 text-xs text-muted md:px-6">
          <OrnamentRule className="mb-3" />
          Falak — port dari{" "}
          <a className="underline" href="https://github.com/hendisantika/hijriah">
            Horison/Hijriah
          </a>{" "}
          oleh{" "}
          <a className="underline" href="https://github.com/mdmunir">
            MDMunir
          </a>
          . Dibangun dengan Next.js &amp; HeroUI. ·{" "}
          <Link className="underline" href="/privasi">
            Privasi &amp; Syarat
          </Link>
        </footer>
      </div>
    </div>
  );
}
