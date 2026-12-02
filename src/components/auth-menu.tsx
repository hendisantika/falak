"use client";

import {ArrowRightFromSquare, ChartColumn, Person} from "@gravity-ui/icons";
import {Avatar, Button, Dropdown} from "@heroui/react";
import {useRouter} from "next/navigation";
import {useEffect, useState} from "react";

type Me = {enabled: boolean; user: {name: string; email: string; picture: string} | null; admin: boolean};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

/**
 * Tombol Masuk / menu user di header. Login bersifat opsional: semua fitur tetap bisa dipakai tanpa
 * login, dan tombol ini tidak tampil bila login belum dikonfigurasi di server.
 */
export function AuthMenu() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me", {cache: "no-store"})
      .then((r) => (r.ok ? (r.json() as Promise<Me>) : null))
      .then((data) => alive && setMe(data))
      .catch(() => alive && setMe(null));
    return () => {
      alive = false;
    };
  }, []);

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
    window.location.reload();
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
