"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

// Browser-only (speech, video, Web Audio) and loaded after the page, so it never slows the first paint.
const AssistantWidget = dynamic(() => import("./AssistantWidget"), { ssr: false });

/** The "Talk to me" corner widget, on every page except the full assistant page. */
export function AssistantLoader() {
  const path = usePathname();
  if (path.startsWith("/ai-assistant")) return null;
  return <AssistantWidget />;
}
