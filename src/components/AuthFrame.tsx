import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Split login layout: brand panel on the left, form on the right (Figma "01 · Login"). */
export function AuthFrame({ eyebrow, title, blurb, points, children }: { eyebrow: string; title: string; blurb: string; points: string[]; children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-navy p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 top-24 size-96 rounded-full bg-royal/30 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-royal to-emerald font-display text-xl font-extrabold">R</span>
          <span className="font-display text-xl font-bold">RealFunnel</span>
        </Link>
        <div className="relative mt-auto mb-auto max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight">{title}</h1>
          <p className="mt-4 text-blue-100/80">{blurb}</p>
          <ul className="mt-8 space-y-3 text-sm text-blue-100/90">
            {points.map((p) => (
              <li key={p} className="flex gap-3">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
            <ArrowLeft className="size-4" /> Back
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
