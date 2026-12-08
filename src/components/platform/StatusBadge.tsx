"use client";

import { Badge } from "@/components/ui";
import type { Org } from "@/lib/types";

export function StatusBadge({ status }: { status: Org["status"] }) {
  const tone = { active: "green", suspended: "amber", failed: "red", provisioning: "blue" } as const;
  return <Badge tone={tone[status] ?? "slate"}>{status}</Badge>;
}
