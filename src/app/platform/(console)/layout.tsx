import { Suspense } from "react";
import { PlatformShell } from "@/components/PlatformShell";
import { ShellFallback } from "@/components/Shell";

export default function ConsoleLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<ShellFallback />}>
      <PlatformShell>{children}</PlatformShell>
    </Suspense>
  );
}
