import Link from "next/link";
import { Actions, Cta, Faq, Section } from "@/components/blocks";
import { Chat } from "@/components/Chat";
import { JsonLd } from "@/components/JsonLd";
import { Inventory } from "@/components/Inventory";
import { Building2, ShieldCheck, Smartphone } from "lucide-react";
import { DashboardPicture, PhonePicture } from "@/components/visuals";
import { TESTIMONIALS } from "@/lib/proof";
import { meta, SITE } from "@/lib/site";

export const metadata = meta(
  "/",
  "Real Estate CRM Software for Builders | RealFunnel",
  "Capture every Meta, Google and portal lead, follow up faster and track site visits to bookings. A mobile-first real estate CRM for Indian builders.",
);

const STAGES = [
  {
    name: "Attract", width: "lg:mx-0", tone: "bg-royal text-white", text: "text-white/90",
    line: "Every enquiry lands in one list",
    body: "Meta Ads, Instagram, Google Ads, WhatsApp, 99acres, MagicBricks and Housing.com feed the same inbox. Routing rules hand each lead to the right rep by source, project, property type or budget.",
  },
  {
    name: "Engage", width: "lg:mx-[5%]", tone: "bg-ice text-navy", text: "text-[#35506f]",
    line: "Buyers get answers, reps get reminders",
    body: "Reps call, message and plan follow-ups from the phone app. The WhatsApp assistant answers from your approvals and brochures, and passes the buyer to a person when it should.",
  },
  {
    name: "Convert", width: "lg:mx-[10%]", tone: "bg-emerald text-navy-900", text: "text-navy-900/90",
    line: "Visits turn into held units",
    body: "Book the site visit, send a cab, hold the unit for 48 hours and collect the token by Razorpay. The unit changes status for everyone at the same moment.",
  },
];

const TRUST = [
  { icon: Building2, text: "Built for Indian builders" },
  { icon: Smartphone, text: "Android app for sales reps" },
  { icon: ShieldCheck, text: "Built on AWS, with a separate database for each builder. Security designed around SOC 2 and ISO 27001 controls." },
];

// What the system does by design. These are product rules, not customer results.
const RULES = [
  { big: "0", unit: "double bookings", text: "A held unit is locked for every rep at the same moment, so two people can't promise it." },
  { big: "48", unit: "hour holds", text: "A hold opens again by itself if the token isn't paid, so units don't sit blocked." },
  { big: "1", unit: "inbox for every lead", text: "Meta, Google, WhatsApp and the property portals arrive in the same list, already assigned." },
];

const ROLES = [
  { who: "Managing director", ask: "What did last month's ad money bring?", get: "Leads by source, conversion, units sold and sold value for each project, on one screen." },
  { who: "Sales head", ask: "Who didn't follow up this week?", get: "A leaderboard with leads, visits done, holds and closures for every rep." },
  { who: "Marketing manager", ask: "Are the leads bad, or is follow-up slow?", get: "Leads from each source, next to how far they got in the pipeline, so the discussion starts from facts." },
];

export default function Home() {
  return (
    <>
      <section className="bg-frost">
        <div className="wrap pb-14 pt-12 sm:pb-20 sm:pt-16">
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[1.5fr_1fr] lg:items-end">
            <h1 className="h-page max-w-[16ch]">Real estate CRM software for builders and developers</h1>
            <div>
              <p className="text-lg sm:text-xl">Capture every lead, follow up on time, and see which site visits became bookings. Your team works from the phone, on one live inventory of plots, apartments and villas.</p>
              <Actions />
              <ul aria-label="About RealFunnel" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[0.92rem] font-medium text-[#33445c]">
                {TRUST.map((t) => <li key={t.text} className="flex items-start gap-1.5"><t.icon className="mt-[0.2rem] size-4 shrink-0 text-emerald-700" aria-hidden="true" />{t.text}</li>)}
              </ul>
            </div>
          </div>
          <div className="mt-12"><Inventory /></div>
        </div>
      </section>

      <section className="bg-white">
        <div className="wrap py-16 sm:py-24">
          <h2 className="h-section max-w-[22ch]">Attract, engage and convert every property buyer</h2>
          <ol className="mt-10 space-y-3">
            {STAGES.map((s) => (
              <li key={s.name} className={`${s.width} ${s.tone} band grid gap-x-10 gap-y-2 px-6 py-8 sm:px-10 lg:grid-cols-[1fr_1.7fr] lg:px-20 lg:py-12`}>
                <h3 className="!text-inherit text-3xl sm:text-4xl">{s.name}</h3>
                <div><p className="text-lg font-semibold">{s.line}</p><p className={`mt-1.5 max-w-[60ch] ${s.text}`}>{s.body}</p></div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Section tone="frost">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h2 className="h-section max-w-[18ch]">Your reps work from their phones</h2>
            <p className="mt-5 max-w-[52ch] text-lg">Each morning a rep opens the app and sees the day: visits to attend, calls to return, cost sheets to send. One tap calls the buyer or opens WhatsApp, and the outcome goes on the lead.</p>
            <dl className="mt-8 space-y-5">
              {[
                ["Reminders that come to them", "Follow-ups and visits show up on time, so nothing depends on a rep's memory."],
                ["Notes in a few taps", "After a call the rep picks the outcome and the next step. The manager sees it at once."],
                ["No laptop needed", "Everything a rep does, from holding a unit to booking a cab, works on the phone."],
              ].map(([t, d]) => (
                <div key={t} className="border-l-4 border-emerald pl-5"><dt className="font-display text-xl font-bold tracking-tight text-navy">{t}</dt><dd className="mt-1">{d}</dd></div>
              ))}
            </dl>
          </div>
          <PhonePicture />
        </div>
      </Section>

      <Section title="The numbers a builder asks for on Monday morning">
        <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <DashboardPicture />
          <dl className="space-y-8">
            {ROLES.map((r) => (
              <div key={r.who} className="border-l-4 border-emerald pl-5">
                <dt><span className="block">{r.who}</span><span className="mt-0.5 block font-display text-xl font-bold leading-snug tracking-tight text-navy">“{r.ask}”</span></dt>
                <dd className="mt-1.5">{r.get}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Section>

      <Section tone="navy">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <h2 className="h-section max-w-[16ch]">A WhatsApp assistant that knows your project</h2>
            <p className="mt-5 max-w-[52ch] text-lg">Buyers ask about approvals, availability and cost at ten at night. The assistant answers from the documents you upload, names its source, and never negotiates.</p>
            <p className="mt-4 max-w-[52ch] text-lg">If a buyer says stop, it stops at once.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/live-ai-demo" className="btn bg-white text-navy hover:bg-ice">Try the WhatsApp bot</Link>
              <Link href="/whatsapp-ai" className="btn border border-white/40 text-white hover:border-white">How it works</Link>
            </div>
          </div>
          <Chat />
        </div>
      </Section>

      <Section title="One CRM for plots, apartments and villas" lead="Each kind of project sells differently, so each has its own inventory view, pricing and unit details.">
        <div className="grid border-y border-line md:grid-cols-3 md:divide-x md:divide-line">
          {[
            { t: "Plotted layouts", d: "Size in square yards, facing and road width for every plot, on a live grid.", h: "/plot-inventory-software", l: "Plot inventory software" },
            { t: "Apartments", d: "Towers, floors and flats. Add a whole tower as a range, then change prices in bulk with a preview.", h: "/inventory", l: "Apartment inventory" },
            { t: "Villas", d: "Land area and built-up area together, priced per square foot of built-up area.", h: "/inventory", l: "Villa inventory" },
          ].map((x) => (
            <div key={x.t} className="border-b border-line py-7 last:border-0 md:border-b-0 md:px-8 md:first:pl-0 md:last:pr-0">
              <h3 className="text-2xl">{x.t}</h3>
              <p className="mt-2">{x.d}</p>
              <Link href={x.h} className="link mt-4 inline-block">{x.l}</Link>
            </div>
          ))}
        </div>
      </Section>

      <Section tone="frost" title="Built so the basics can't go wrong">
        <dl className="grid gap-x-10 gap-y-8 border-t border-line pt-8 md:grid-cols-3">
          {RULES.map((r) => (
            <div key={r.unit}>
              <dt className="flex items-baseline gap-2 text-navy"><span className="font-display text-5xl font-bold tracking-tight">{r.big}</span><span className="font-display text-xl font-bold">{r.unit}</span></dt>
              <dd className="mt-2 max-w-[38ch]">{r.text}</dd>
            </div>
          ))}
        </dl>
        {TESTIMONIALS.length > 0 && (
          <ul className="mt-14 grid gap-6 md:grid-cols-2">
            {TESTIMONIALS.map((t) => (
              <li key={t.name}>
                <figure className="h-full border-l-4 border-royal bg-white p-6">
                  <blockquote className="font-display text-xl font-semibold leading-snug tracking-tight text-navy">“{t.quote}”</blockquote>
                  <figcaption className="mt-4"><span className="font-semibold text-navy">{t.name}</span>, {t.role}, {t.company}</figcaption>
                </figure>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Faq
        items={[
          { q: "What is a real estate CRM?", a: "It is software that keeps every property enquiry, call, site visit and booking in one place. For a builder it also needs live unit inventory, so the sales team never promises a unit that is already held or sold." },
          { q: "Who is RealFunnel for?", a: "Builders and developers in India who sell plots, apartments or villas, usually with 2 to 6 active projects and a sales team of 5 to 30 people." },
          { q: "Does my team need laptops?", a: "No. Sales reps work from the phone app. Admins and managers use the web console to load inventory, connect lead sources and read the dashboard." },
          { q: "How do we start?", a: "With one project. We load its units, connect its lead sources and add your reps. After a 30-day pilot you decide whether to add the rest." },
          { q: "Who owns our data?", a: "You do. Each organisation gets its own database, and a rep's access ends the moment an admin removes it." },
        ]}
      />
      <Cta />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "RealFunnel", applicationCategory: "BusinessApplication", operatingSystem: "Web, Android", url: SITE, description: "Real estate CRM software for builders and developers in India." }} />
    </>
  );
}
