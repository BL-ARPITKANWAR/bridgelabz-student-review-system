"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GraduationCap, LayoutDashboard, Menu, Star, UserRound, X } from "lucide-react";
import { BrandLogo } from "./brand-logo";
import { Avatar, RoleBadge } from "./ui";
import { LogoutButton } from "./logout-button";
import { cn } from "@/lib/cn";
import type { CurrentUser } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/students", label: "Students", icon: GraduationCap },
  { href: "/reviews", label: "Reviews", icon: Star },
  { href: "/profile", label: "My Profile", icon: UserRound },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/dashboard" className="flex items-center gap-3" aria-label="BridgeLabz Student Review System — dashboard">
      <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white px-1.5 py-1 shadow-sm">
        <BrandLogo className="h-full w-full" />
      </span>
      {!compact ? (
        <span className="leading-tight">
          <span className="block text-[15px] font-bold text-slate-900">BridgeLabz</span>
          <span className="block text-xs font-medium text-slate-500">Student Review System</span>
        </span>
      ) : null}
    </Link>
  );
}

/**
 * Protected app frame: sidebar (desktop) / drawer (mobile) + top bar.
 * Rendered by the protected layout for every signed-in page.
 */
export function AppShell({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const nav = (onNavigate?: () => void) => (
    <nav aria-label="Primary" className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
              active ? "bg-blue-800 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  const userCard = (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center gap-3">
        <Avatar name={user.name} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2">
        <RoleBadge role={user.role} />
        {!user.is_active ? (
          <span className="inline-flex rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
            Inactive account
          </span>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 flex-col border-r border-slate-200 bg-white px-4 py-5 lg:flex">
        <Brand />
        <div className="mt-8 flex-1 overflow-y-auto">{nav()}</div>
        <div className="space-y-3">
          {userCard}
          <LogoutButton className="w-full justify-center border border-slate-200 bg-white" />
          <p className="px-1 text-center text-[11px] leading-relaxed text-slate-400">
            Internal BridgeLabz tool · Authorised users only
          </p>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white px-4 py-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <Brand />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-8 flex-1 overflow-y-auto">{nav(() => setMobileOpen(false))}</div>
            <div className="space-y-3">
              {userCard}
              <LogoutButton className="w-full justify-center border border-slate-200 bg-white" />
            </div>
          </div>
        </div>
      ) : null}

      {/* Main column */}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Brand />
          <div className="ml-auto flex items-center gap-2">
            <Avatar name={user.name} size="sm" />
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
        <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-xs text-slate-400 sm:px-6">
          BridgeLabz Student Review System · For internal use by authorised BridgeLabz mentors and staff
        </footer>
      </div>
    </div>
  );
}
