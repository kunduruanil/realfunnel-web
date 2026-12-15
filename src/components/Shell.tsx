"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { LogOut, Menu } from "lucide-react";
import { Area, clearSession, useSession, api } from "@/lib/api";
import { ToastProvider, cx } from "@/components/ui";

export type NavItem = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; tag?: string };
export type NavGroup = { title?: string; items: NavItem[] };

type Props = {
  area: Area;
  product: string;
  nav: NavGroup[];
  footer?: React.ReactNode;
  who: (user: Record<string, unknown>, org: string) => { name: string; sub: string };
  children: React.ReactNode;
};

function initials(name: string) {
  return name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

/** Signed-in layout. Renders only in the browser (the login lives in browser storage). */
export function Shell({ area, product, nav, footer, who, children }: Props) {
  use(browser("The login token is kept in browser storage."));
  const router = useRouter();
  const path = usePathname();
  const session = useSession(area); // follows profile saves and logins in other tabs
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!session) router.replace(`/${area}/login`);
  }, [session, router, area]);

  if (!session) return null;
  const me = who(session.user, session.org);

  async function logout() {
    if (area === "admin") await api("admin", "/auth/logout", { method: "POST" }).catch(() => undefined);
    clearSession(area);
    router.replace(`/${area}/login`);
  }

  const sidebar = (
    <nav className="flex h-full flex-col bg-navy text-white">
      <Link href="/" className="flex items-center gap-3 px-5 py-5">
        <span className="grid size-9 place-items-center rounded-lg bg-gradient-to-br from-royal to-emerald font-display text-lg font-extrabold">R</span>
        <span className="leading-tight">
          <span className="block font-display text-[17px] font-bold">RealFunnel</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-200">{product}</span>
        </span>
      </Link>
      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {nav.map((g, i) => (
          <div key={i} className="mt-3">
            {g.title && <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-300/70">{g.title}</p>}
            {g.items.map((it) => {
              const active = path === it.href || path.startsWith(it.href + "/");
              const Icon = it.icon;
              return (
                <Link
                  key={it.href}
                  href={it.href}
                  onClick={() => setOpen(false)}
                  className={cx(
                    "mb-0.5 flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition",
                    active ? "bg-royal text-white shadow" : "text-blue-100/85 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="flex-1 truncate">{it.label}</span>
                  {it.tag && <span className="rounded bg-white/10 px-1.5 text-[10px] font-semibold">{it.tag}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </div>
      {footer && <div className="m-3 rounded-xl bg-white/5 p-4 text-xs text-blue-100/80">{footer}</div>}
    </nav>
  );

  return (
    <ToastProvider>
      <div className="flex min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">{sidebar}</aside>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-navy-900/50" onClick={() => setOpen(false)} />
            <aside className="relative h-full w-64">{sidebar}</aside>
          </div>
        )}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
          <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur sm:px-8">
            <button className="rounded-lg p-2 text-navy lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu className="size-5" />
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-royal text-xs font-bold text-white">{initials(me.name)}</span>
              <span className="hidden leading-tight sm:block">
                <span className="block text-sm font-semibold text-navy">{me.name}</span>
                <span className="block text-[11px] text-muted">{me.sub}</span>
              </span>
              <button onClick={logout} className="ml-2 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm text-muted hover:bg-slate-100 hover:text-ink">
                <LogOut className="size-4" /> <span className="hidden sm:inline">Log out</span>
              </button>
            </div>
          </header>
          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-7 sm:px-8">{children}</main>
        </div>
      </div>
    </ToastProvider>
  );
}

export function ShellFallback() {
  return (
    <div className="flex min-h-screen">
      <div className="hidden w-64 bg-navy lg:block" />
      <div className="flex-1" />
    </div>
  );
}
