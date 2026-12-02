"use client";

import {ArrowRightFromSquare, ChartColumn, Person} from "@gravity-ui/icons";
import {Avatar, Button, Dropdown} from "@heroui/react";
import {useRouter} from "next/navigation";

import {resetMe, useMe} from "@/lib/use-me";

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/**
 * Menu akun di header aplikasi. Tamu tidak sampai ke sini (proxy.ts menampilkan landing page), kecuali
 * login belum dikonfigurasi: maka tombol ini tidak tampil sama sekali.
 */
export function AuthMenu() {
  const router = useRouter();
  const me = useMe();

  if (!me?.enabled) {
    return null;
  }

  if (!me.user) {
    return (
      <a
        className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-zamrud hover:bg-default"
        href="/api/auth/login"
        onClick={(e) => {
          // Kembali ke halaman ini setelah login (dibaca saat klik agar header tetap statis).
          e.currentTarget.href = `/api/auth/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
        }}
      >
        <Person />
        Masuk
      </a>
    );
  }

  const user = me.user;
  async function logout() {
    await fetch("/api/auth/logout", {method: "POST"});
    resetMe();
    // Proxy kini menampilkan landing page untuk "/"; refresh membuang cache router halaman aplikasi.
    router.replace("/");
    router.refresh();
  }

  return (
    <Dropdown>
      <Button isIconOnly aria-label={`Akun ${user.name}`} className="rounded-full" variant="ghost">
        <Avatar size="sm">
          {user.picture && <Avatar.Image alt="" referrerPolicy="no-referrer" src={user.picture} />}
          <Avatar.Fallback>{initials(user.name)}</Avatar.Fallback>
        </Avatar>
      </Button>
      <Dropdown.Popover placement="bottom end">
        <div className="border-b border-separator px-3 py-2 text-sm">
          <div className="font-medium">{user.name}</div>
          <div className="text-xs text-muted">{user.email}</div>
        </div>
        <Dropdown.Menu
          aria-label="Menu akun"
          onAction={(key) => {
            if (key === "logout") {
              void logout();
            } else if (key === "admin") {
              router.push("/admin");
            }
          }}
        >
          {me.admin ? (
            <Dropdown.Item id="admin" textValue="Statistik pengguna">
              <ChartColumn />
              Statistik pengguna
            </Dropdown.Item>
          ) : null}
          <Dropdown.Item id="logout" textValue="Keluar">
            <ArrowRightFromSquare />
            Keluar
          </Dropdown.Item>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
