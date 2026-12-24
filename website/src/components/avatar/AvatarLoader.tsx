"use client";

import dynamic from "next/dynamic";

// three.js, WebGL and Web Audio only exist in the browser, so the avatar is never rendered on the server.
const AvatarChat = dynamic(() => import("./AvatarChat"), {
  ssr: false,
  loading: () => <div className="grid aspect-[4/5] max-h-[38rem] place-items-center rounded-lg bg-frost text-sm font-semibold text-navy ring-1 ring-line lg:aspect-auto lg:h-[32rem]">Loading the voice assistant</div>,
});

export function AvatarLoader() {
  return <AvatarChat />;
}
