"use client";

import { Activity, Building, CreditCard, Megaphone, ScrollText } from "lucide-react";
import { Shell, NavGroup } from "@/components/Shell";

const NAV: NavGroup[] = [
  {
    items: [
      { href: "/platform/overview", label: "Overview & Services", icon: Activity },
      { href: "/platform/organizations", label: "Organizations", icon: Building },
      { href: "/platform/lead-connections", label: "Lead Connections", icon: Megaphone },
      { href: "/platform/payments", label: "Loan Fee Payments", icon: CreditCard },
      { href: "/platform/audit", label: "Platform Audit", icon: ScrollText },
    ],
  },
];

export function PlatformShell({ children }: { children: React.ReactNode }) {
  return (
    <Shell
      area="platform"
      product="Platform Console"
      nav={NAV}
      who={(u) => ({ name: String(u.email || "Platform"), sub: "Platform owner" })}
      footer={
        <>
          <p className="font-semibold text-white">Email code on every login</p>
          <p className="mt-1">This session ends when you close the tab or after 4 hours.</p>
        </>
      }
    >
      {children}
    </Shell>
  );
}
