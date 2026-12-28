"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Megaphone, GitBranch, Building2, Users, Landmark, ScrollText, UserCircle, FileText, Car, IndianRupee } from "lucide-react";
import { Shell, NavGroup } from "@/components/Shell";
import { useApi } from "@/lib/api";
import { titleCase } from "@/lib/format";
import type { Venture } from "@/lib/types";

/** Sidebar. Badges are live counts (ventures), not module numbers. */
const nav = (ventures?: number): NavGroup[] => [
  {
    items: [
      { href: "/admin/dashboard", label: "Executive Dashboard", icon: LayoutDashboard },
      { href: "/admin/token-payments", label: "Token Payments", icon: IndianRupee },
    ],
  },
  {
    title: "Leads",
    items: [
      { href: "/admin/lead-sources", label: "Lead Sources & Ads", icon: Megaphone },
      { href: "/admin/routing", label: "Lead Routing Rules", icon: GitBranch },
    ],
  },
  {
    title: "Enterprise setup",
    items: [
      { href: "/admin/ventures", label: "Ventures & Inventory", icon: Building2, tag: ventures === undefined ? undefined : String(ventures) },
      { href: "/admin/brochures", label: "Brochures & Media", icon: FileText },
      { href: "/admin/fleet", label: "Cabs & Drivers", icon: Car },
      { href: "/admin/users", label: "Sales Team & Access", icon: Users },
      { href: "/admin/clients", label: "Clients & Payments", icon: Landmark },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText },
    ],
  },
  { title: "Account", items: [{ href: "/admin/profile", label: "My Profile", icon: UserCircle }] },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const path = usePathname();
  const { reload } = ventures;
  const lastPath = useRef(path);
  // Re-count after moving to another page, so a venture created on one page shows on the next.
  useEffect(() => {
    if (lastPath.current === path) return;
    lastPath.current = path;
    reload();
  }, [path, reload]);
  return (
    <Shell
      area="admin"
      product="Builder Admin"
      nav={nav(ventures.data?.length)}
      who={(u, org) => ({ name: String(u.name || "Admin"), sub: `${titleCase(String(u.role || ""))}${org ? ` · ${org}` : ""}` })}
      footer={
        <>
          <p className="font-semibold text-white">Mobile CRM linked</p>
          <p className="mt-1">Reps you add in Sales Team & Access log in to the RealFunnel app with an OTP. Deactivate them to remove access at once.</p>
        </>
      }
    >
      {children}
    </Shell>
  );
}
