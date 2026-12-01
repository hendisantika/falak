"use client";

import {
  Bars,
  Calculator,
  Calendar,
  Circle,
  Function as FunctionIcon,
  Gear,
  House,
  Moon,
  Sun,
  Xmark,
} from "@gravity-ui/icons";
import {Button, Modal} from "@heroui/react";
import Image from "next/image";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Suspense, useState} from "react";
import type {ReactNode} from "react";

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

const ICONS: Record<MenuItem["icon"], (p: {className?: string}) => ReactNode> = {
  mosque: MosqueIcon,
  sun: Sun,
  moon: Moon,
  hilal: Moon,
  eclipse: Circle,
  calendar: Calendar,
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
                ? "bg-accent text-accent-foreground"
                : "text-foreground hover:bg-default")
            }
            href={item.href}
            onClick={onNavigate}
          >
            <Icon className="size-4 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <Link className="flex items-center gap-2 px-4 py-4" href="/">
      <Image alt="" className="rounded-full" height={32} src="/icon.png" width={32} />
      <span className="text-lg font-semibold tracking-wide">FALAK</span>
    </Link>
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
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto border-r border-separator bg-surface lg:flex">
        <Brand />
        <Sidebar />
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
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col overflow-y-auto bg-surface shadow-xl">
            <div className="flex items-center justify-between pr-2">
              <Brand />
              <Button isIconOnly aria-label="Tutup menu" variant="ghost" onPress={() => setMobileOpen(false)}>
                <Xmark />
              </Button>
            </div>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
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
          <Link className="font-semibold lg:hidden" href="/">
            Falak
          </Link>
          <div className="ml-auto">
            <SettingsModal />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6">
          {children}
        </main>

        <footer className="border-t border-separator px-4 py-3 text-xs text-muted md:px-6">
          Falak — port dari{" "}
          <a className="underline" href="https://github.com/hendisantika/hijriah">
            Horison/Hijriah
          </a>{" "}
          oleh{" "}
          <a className="underline" href="https://github.com/mdmunir">
            MDMunir
          </a>
          . Dibangun dengan Next.js &amp; HeroUI.
        </footer>
      </div>
    </div>
  );
}
