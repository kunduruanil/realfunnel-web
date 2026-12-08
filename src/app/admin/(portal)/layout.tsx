import { Suspense } from "react";
import { AdminShell } from "@/components/AdminShell";
import { ShellFallback } from "@/components/Shell";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
