"use client";

import { LayoutDashboard, Megaphone, GitBranch, Building2, Users, Landmark, ScrollText, UserCircle } from "lucide-react";
import { Shell, NavGroup } from "@/components/Shell";
import { titleCase } from "@/lib/format";

const NAV: NavGroup[] = [
  { items: [{ href: "/admin/dashboard", label: "Executive Dashboard", icon: LayoutDashboard, tag: "01" }] },
  {
    title: "Leads",
    items: [
      { href: "/admin/lead-sources", label: "Lead Sources & Ads", icon: Megaphone, tag: "LS" },
      { href: "/admin/routing", label: "Lead Routing Rules", icon: GitBranch },
    ],
  },
  {
    title: "Enterprise setup",
    items: [
      { href: "/admin/ventures", label: "Ventures & Inventory", icon: Building2, tag: "02" },
      { href: "/admin/users", label: "Sales Team & Access", icon: Users },
      { href: "/admin/clients", label: "Clients & Payments", icon: Landmark },
      { href: "/admin/audit", label: "Audit Log", icon: ScrollText },
    ],
  },
  { title: "Account", items: [{ href: "/admin/profile", label: "My Profile", icon: UserCircle }] },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <Shell
      area="admin"
      product="Builder Admin"
      nav={NAV}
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
