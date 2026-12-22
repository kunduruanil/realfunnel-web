import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { Breadcrumb, Cta, Faq, PageHero, Section } from "@/components/blocks";
import { meta } from "@/lib/site";

export const metadata = meta("/pricing", "Real Estate CRM Pricing in India | RealFunnel", "See RealFunnel plans for builders in rupees: what each plan includes, setup, and how to start a pilot on one project.");

const PLANS = [
  { n: "Starter", d: "The sales CRM for a builder with a few projects." },
  { n: "Growth", d: "Starter, plus the WhatsApp assistant." },
  { n: "Enterprise", d: "For many projects and larger teams." },
];
const ROWS: [string, string | boolean, string | boolean, string | boolean][] = [
  ["Active projects", "Up to 3", "Up to 6", "Unlimited"],
  ["Phone app for reps and web console", true, true, true],
  ["Meta, Google, WhatsApp and portal leads", true, true, true],
  ["Live plots, apartments and villas, with holds", true, true, true],
  ["Site visits, cabs and drivers", true, true, true],
  ["Dashboard and team leaderboard", true, true, true],
  ["Your own database", true, true, true],
  ["WhatsApp assistant (early access)", false, true, true],
  ["Extra database capacity for high volume", false, false, true],
];

export default function Page() {
  return (
    <>
      <Breadcrumb path="/pricing" name="Pricing" />
      <PageHero title="Real estate CRM pricing for builders" lead="Pricing depends on your projects and team size, so we quote in rupees after one short call. The quote lists everything, including setup and message charges." second={{ href: "/builder-crm", label: "See what's included" }} />
      <Section title="Three plans">
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Plan comparison">
          <table className="table min-w-[46rem]">
            <thead>
              <tr>
                <td className="w-[34%]" />
                {PLANS.map((p) => (
                  <th key={p.n} scope="col" className={`w-[22%] ${p.n === "Growth" ? "border-t-4 border-t-emerald !pt-3" : "border-t-4 border-t-transparent !pt-3"}`}>
                    <span className="block font-display text-2xl font-bold tracking-tight">{p.n}</span>
                    <span className="mt-1 block font-normal text-body">{p.d}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([k, ...v]) => (
                <tr key={k}>
                  <th scope="row">{k}</th>
                  {v.map((x, i) => (
                    <td key={i}>{typeof x === "string" ? x : x ? <><Check className="size-5 text-emerald-700" aria-hidden="true" /><span className="sr-only">Included</span></> : <><Minus className="size-5 text-[#8ea1b8]" aria-hidden="true" /><span className="sr-only">Not included</span></>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link href="/contact-quote" className="btn btn-primary mt-8">Get a quote</Link>
      </Section>
      <Section tone="frost" title="Start with a 30-day pilot on one project" lead="We load the units, connect the lead sources and train the reps. At the end you compare follow-ups, visits and holds with the month before. If it didn't help, you stop there." />
      <Faq title="Pricing questions" items={[
        { q: "What does a real estate CRM cost in India?", a: "Most vendors charge per user, per month. Sell.do's own 2026 guide puts the typical range at roughly ₹700 to over ₹3,000. Ask every vendor what is extra: calling minutes, WhatsApp messages, setup and added modules can cost more than the licence." },
        { q: "Are WhatsApp message charges included?", a: "Meta charges for some WhatsApp messages. Your quote shows those separately, so you can see what goes to Meta and what goes to us." },
        { q: "Is GST included?", a: "Quotes show the price before GST and the tax on its own line." },
        { q: "Is there a long contract?", a: "The pilot is for 30 days on one project. We agree the term for more projects only after that." },
      ]} />
      <Cta title="Get a quote for your projects" text="Tell us how many projects and sales people you have. We'll reply with a clear quote in rupees." />
    </>
  );
}
