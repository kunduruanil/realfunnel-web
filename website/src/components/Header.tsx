"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { LOGIN, NAV } from "@/lib/site";

export function Header() {
  const path = usePathname();
  // The menu is open only for the page it was opened on, so following a link closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="wrap flex h-[4.5rem] items-center justify-between gap-6">
        <Link href="/" aria-label="RealFunnel home"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={path.startsWith(n.href) ? "page" : undefined}
              className="text-[0.95rem] font-medium text-navy decoration-emerald decoration-2 underline-offset-8 hover:underline aria-[current=page]:underline"
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-5">
          <a href={LOGIN} className="hidden text-[0.95rem] font-medium text-navy hover:underline sm:block">Log in</a>
          <Link href="/contact-quote" className="btn btn-primary !min-h-11 !px-4 text-[0.95rem]">Book a demo</Link>
          <button
            type="button"
            className="-mr-2 grid size-11 place-items-center text-navy lg:hidden"
            aria-expanded={open}
            aria-controls="menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpenOn(open ? null : path)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu" aria-label="Mobile" className="border-t border-line bg-white lg:hidden">
          <ul className="wrap py-3">
            {[...NAV, { href: LOGIN, label: "Log in" }].map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="block py-3 text-lg font-semibold text-navy">{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
