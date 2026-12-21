import Link from "next/link";
import { JsonLd } from "./JsonLd";
import { SITE } from "@/lib/site";

type Pair = { t: string; d: React.ReactNode };

export function Actions({ second = { href: "/live-ai-demo", label: "Try the WhatsApp bot" } }: { second?: { href: string; label: string } }) {
  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <Link href="/contact-quote" className="btn btn-primary">Book a demo</Link>
      <Link href={second.href} className="btn btn-quiet">{second.label}</Link>
    </div>
  );
}

export function PageHero({ title, lead, children, second, actions = true }: {
  title: string; lead: React.ReactNode; children?: React.ReactNode; second?: { href: string; label: string }; actions?: boolean;
}) {
  return (
    <section className="bg-frost">
      <div className={`wrap grid gap-12 py-14 sm:py-20 ${children ? "lg:grid-cols-[1.08fr_1fr] lg:items-center" : ""}`}>
        <div>
          <h1 className="h-page max-w-[17ch]">{title}</h1>
          <p className="mt-6 max-w-[56ch] text-lg sm:text-xl">{lead}</p>
          {actions && <Actions second={second} />}
        </div>
        {children && <div>{children}</div>}
      </div>
    </section>
  );
}

export function Section({ title, lead, children, tone = "white", id }: { title?: string; lead?: React.ReactNode; children?: React.ReactNode; tone?: "white" | "frost" | "navy"; id?: string }) {
  return (
    <section id={id} className={{ white: "bg-white", frost: "bg-frost", navy: "on-navy bg-navy" }[tone]}>
      <div className="wrap py-16 sm:py-24">
        {title && <h2 className="h-section max-w-[24ch]">{title}</h2>}
        {lead && <p className="mt-4 max-w-[62ch] text-lg">{lead}</p>}
        {children && <div className={title ? "mt-10" : ""}>{children}</div>}
      </div>
    </section>
  );
}

/** Ruled list: name on the left, what it does on the right. */
export function Rows({ items }: { items: Pair[] }) {
  return (
    <dl className="border-t border-line">
      {items.map((i) => (
        <div key={i.t} className="grid gap-x-10 gap-y-2 border-b border-line py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)]">
          <dt className="font-display text-xl font-bold tracking-tight text-navy">{i.t}</dt>
          <dd className="max-w-[64ch]">{i.d}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A real sequence, so it is numbered. */
export function Steps({ items }: { items: Pair[] }) {
  return (
    <ol className="grid gap-x-8 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
      {items.map((i, n) => (
        <li key={i.t} className="border-t-2 border-emerald pt-4">
          <h3 className="text-xl">{n + 1}. {i.t}</h3>
          <div className="mt-2">{i.d}</div>
        </li>
      ))}
    </ol>
  );
}

export function Faq({ items, title = "Questions builders ask" }: { items: { q: string; a: string }[]; title?: string }) {
  return (
    <section className="bg-white">
      <div className="wrap grid gap-8 py-16 sm:py-24 lg:grid-cols-[1fr_1.7fr]">
        <h2 className="h-section max-w-[12ch]">{title}</h2>
        <div className="border-t border-line">
          {items.map((i) => (
            <details key={i.q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-lg font-semibold text-navy [&::-webkit-details-marker]:hidden">
                {i.q}
                <span aria-hidden="true" className="mt-0.5 text-2xl font-normal leading-none text-royal group-open:rotate-45">+</span>
              </summary>
              <p className="max-w-[64ch] pb-6">{i.a}</p>
            </details>
          ))}
        </div>
      </div>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })) }} />
    </section>
  );
}

export function Cta({ title = "See it on your own project", text = "Give us one project. In a short demo we load its units and show your team how a lead moves from an ad to a booking." }: { title?: string; text?: string }) {
  return (
    <section className="on-navy bg-navy">
      <div className="wrap flex flex-col gap-8 py-16 sm:py-20 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="h-section max-w-[20ch]">{title}</h2>
          <p className="mt-4 max-w-[56ch] text-lg">{text}</p>
        </div>
        <Link href="/contact-quote" className="btn shrink-0 bg-white text-navy hover:bg-ice">Book a demo</Link>
      </div>
    </section>
  );
}

export function Compare({ them, rows }: { them: string; rows: [string, React.ReactNode, React.ReactNode][] }) {
  return (
    <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label={`RealFunnel and ${them} compared`}>
      <table className="table min-w-[44rem]">
        <thead><tr><th scope="col" className="w-[20%]"><span className="sr-only">Topic</span></th><th scope="col" className="w-[40%] text-lg">RealFunnel</th><th scope="col" className="text-lg">{them}</th></tr></thead>
        <tbody>{rows.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export function Breadcrumb({ path, name }: { path: string; name: string }) {
  return <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE }, { "@type": "ListItem", position: 2, name, item: SITE + path }] }} />;
}
