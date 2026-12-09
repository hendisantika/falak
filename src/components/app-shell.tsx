"use client";

import {Bars, Gear, Xmark} from "@gravity-ui/icons";
import {Button, Modal} from "@heroui/react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {Suspense, useEffect, useRef, useState} from "react";
import type {ReactNode} from "react";

import {AdzanPlayer} from "@/components/adzan-player";
import {AuthMenu} from "@/components/auth-menu";
import {MENU_ICONS} from "@/components/menu-icons";
import {AppVersion} from "@/components/app-version";
import {Copyright} from "@/components/copyright";
import {KhatamStar, OrnamentRule} from "@/components/ornaments";
import {SettingsPanel} from "@/components/settings/settings-forms";
import {featureOf} from "@/lib/features";
import {MENU} from "@/lib/menu";
import {useMe} from "@/lib/use-me";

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
  const me = useMe();
  const items: {label: string; href: string; icon: keyof typeof MENU_ICONS}[] = [
    {label: "Beranda", href: "/", icon: "home"},
    ...MENU,
    ...(me?.admin ? [{label: "Statistik Pengguna", href: "/admin", icon: "stats" as const}] : []),
    {label: "Tentang", href: "/tentang", icon: "about"},
  ];

  return (
    <nav aria-label="Menu utama" className="flex flex-col gap-1 p-3">
      {items.map((item) => {
        const Icon = MENU_ICONS[item.icon];
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            aria-current={active ? "page" : undefined}
            className={
              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors " +
              (active
                ? "bg-sidebar-active font-medium text-sidebar-active-fg ring-1 ring-sidebar-active-ring"
                : "text-sidebar-fg hover:bg-sidebar-hover hover:text-sidebar-strong")
            }
            href={item.href}
            onClick={onNavigate}
          >
            <Icon className={"size-4 shrink-0 " + (active ? "text-sidebar-icon" : "")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Kirim kunjungan fitur ke /api/track tiap pindah halaman (server mengabaikan bila belum login). */
function FeatureTracker() {
  const pathname = usePathname();
  const last = useRef<string | null>(null);
  useEffect(() => {
    if (last.current === pathname || !featureOf(pathname)) {
      return;
    }
    last.current = pathname;
    fetch("/api/track", {
      method: "POST",
      headers: {"content-type": "application/json"},
      body: JSON.stringify({path: pathname}),
      keepalive: true,
    }).catch(() => {});
  }, [pathname]);
  return null;
}

function Brand() {
  return (
    <Link className="flex items-center gap-3 px-5 py-5 text-sidebar-strong" href="/">
      <KhatamStar className="size-9 shrink-0 text-kuningan" />
      <span className="leading-tight">
        <span className="block text-lg font-bold">PERSIS Times</span>
        <span className="block text-xs font-semibold uppercase tracking-[0.2em] text-sidebar-fg">DHR PERSIS</span>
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
      <div aria-hidden className="pattern-khatam sidebar-pattern mt-auto h-40 shrink-0 [mask-image:linear-gradient(to_bottom,transparent,black)]" />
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
      <AdzanPlayer />
      <Suspense fallback={null}>
        <FeatureTracker />
      </Suspense>
      {/* Sidebar desktop */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col overflow-y-auto bg-sidebar lg:flex">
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
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col overflow-y-auto bg-sidebar shadow-xl">
            <Button
              isIconOnly
              aria-label="Tutup menu"
              className="absolute right-2 top-4 z-10 text-sidebar-strong"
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
            <span className="text-base font-bold text-malam">PERSIS Times</span>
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
          <Copyright />{" "}
          ·{" "}
          <Link className="underline" href="/tentang">
            Tentang
          </Link>{" "}
          ·{" "}
          <Link className="underline" href="/privasi">
            Privasi &amp; Syarat
          </Link>{" "}
          · <AppVersion />
        </footer>
      </div>
    </div>
  );
}
