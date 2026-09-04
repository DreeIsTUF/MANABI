"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import type { LucideIcon } from "lucide-react";
import { Menu, X, LogOut } from "lucide-react";
import { Brand } from "./Brand";
import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const ROLE_LABEL: Record<Role, string> = {
  admin: "Administrator",
  teacher: "Teacher",
  student: "Student",
};

export function AppShell({
  role,
  nav,
  user,
  children,
}: {
  role: Role;
  nav: NavItem[];
  user?: { name: string; email: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { data: session } = useSession();
  const displayName = session?.user?.name ?? user?.name ?? "…";
  const displayEmail = session?.user?.email ?? user?.email ?? "";

  const railInner = (
    <div className="flex h-full flex-col bg-navy">
      <div className="px-5 pb-5 pt-6">
        <Brand href={`/${role}`} subtitle={ROLE_LABEL[role]} invert />
      </div>
      <nav className="flex-1 px-3 py-2">
        <ul className="space-y-1">
          {nav.map((item) => {
            const active =
              item.href === `/${role}`
                ? pathname === item.href
                : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={clsx(
                    // min-h on coarse pointers keeps the drawer's rows at the
                    // 44px touch minimum without inflating the desktop rail.
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors pointer-coarse:min-h-11",
                    active
                      ? "bg-navy-active text-on-navy"
                      : "text-on-navy-muted hover:bg-white/5 hover:text-on-navy"
                  )}
                  aria-current={active ? "page" : undefined}
                >
                  <Icon
                    size={18}
                    strokeWidth={2}
                    className={active ? "text-on-navy" : "text-on-navy-muted"}
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto border-t border-white/10 px-4 py-4">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-active text-sm font-bold text-on-navy">
            {displayName.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-on-navy">
              {displayName}
            </div>
            <div className="truncate text-xs text-on-navy-muted">
              {displayEmail}
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              // If the CSRF/session fetch fails (e.g. server unreachable during
              // an HMR reload), don't surface a ClientFetchError overlay — fall
              // back to a plain navigation to the login page.
              try {
                await signOut({ redirectTo: "/login" });
              } catch {
                window.location.href = "/login";
              }
            }}
            title="Sign out"
            aria-label="Sign out"
            className="grid h-8 w-8 place-items-center rounded-lg text-on-navy-muted transition-colors hover:bg-white/10 hover:text-on-navy"
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop rail */}
      <aside className="sticky top-0 hidden h-dvh lg:block">{railInner}</aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between bg-navy px-4 py-3 lg:hidden">
        <Brand href={`/${role}`} subtitle={ROLE_LABEL[role]} invert />
        <button
          onClick={() => setOpen(true)}
          className="grid h-10 w-10 place-items-center rounded-lg text-on-navy-muted hover:bg-white/10 hover:text-on-navy"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-sumi/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[280px]">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-lg text-on-navy-muted hover:bg-white/10 hover:text-on-navy"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
            {railInner}
          </div>
        </div>
      )}

      <main className="min-w-0">{children}</main>
    </div>
  );
}

/** Standard page heading used inside the shell content area. */
export function PageHead({
  title,
  lede,
  children,
}: {
  title: string;
  lede?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-xl">
        <h1 className="text-2xl font-bold tracking-tight text-sumi sm:text-[1.75rem]">
          {title}
        </h1>
        {lede && <p className="mt-1.5 text-sm text-secondary">{lede}</p>}
      </div>
      {children && (
        <div className="flex shrink-0 items-center gap-2">{children}</div>
      )}
    </div>
  );
}
