import Link from "next/link";
import { Building2, ShieldCheck, ArrowRight } from "lucide-react";

export default function Home() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-navy text-white">
      <div className="pointer-events-none absolute -right-40 -top-40 size-[520px] rounded-full bg-royal/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -left-32 size-[460px] rounded-full bg-emerald/20 blur-3xl" />
      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-10">
        <header className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-royal to-emerald font-display text-xl font-extrabold">R</span>
          <span className="font-display text-xl font-bold">RealFunnel</span>
        </header>

        <main className="flex flex-1 flex-col justify-center py-16">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-300">PropTech sales CRM</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            Run your sales floor, ventures and leads from one place.
          </h1>
          <p className="mt-4 max-w-xl text-blue-100/80">
            Builders and sales managers sign in to the Builder Admin. The RealFunnel team manages organizations in the Platform console.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <Link
              href="/admin/login"
              className="group rounded-2xl border border-white/10 bg-white p-6 text-ink shadow-xl transition hover:-translate-y-0.5"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-royal-50 text-royal">
                <Building2 className="size-5" />
              </span>
              <h2 className="mt-4 text-xl font-bold text-navy">Builder Admin login</h2>
              <p className="mt-1 text-sm text-muted">Ventures, inventory and pricing, lead sources, sales team access and the live dashboard. Log in with your mobile number.</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-royal">
                Admin login <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
            <Link
              href="/platform/login"
              className="group rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/10"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-emerald/15 text-emerald-300">
                <ShieldCheck className="size-5" />
              </span>
              <h2 className="mt-4 text-xl font-bold">Platform login</h2>
              <p className="mt-1 text-sm text-blue-100/75">RealFunnel team only. Create organizations with their own database and storage, and manage platform settings. Email code on every login.</p>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
                Platform login <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </main>

        <footer className="text-xs text-blue-200/60">© {2026} RealFunnel PropTech</footer>
      </div>
    </div>
  );
}
