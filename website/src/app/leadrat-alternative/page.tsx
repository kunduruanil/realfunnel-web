import { Breadcrumb, Compare, Cta, Faq, PageHero, Section } from "@/components/blocks";
import { meta } from "@/lib/site";

export const metadata = meta("/leadrat-alternative", "Leadrat Alternative for Builders | RealFunnel", "Compare RealFunnel and Leadrat for builders: unit inventory, WhatsApp follow-up, site visits and pricing, side by side.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/leadrat-alternative" name="Leadrat alternative" />
      <PageHero title="Looking for a Leadrat alternative?" lead="Leadrat serves brokers, channel partners and builders with one lead management product. RealFunnel is made only for builders, so it starts from your units and works back to the lead." />
      <Section title="RealFunnel and Leadrat compared">
        <Compare them="Leadrat" rows={[
          ["Best suited to", "Builders and developers selling their own projects", "Realtors, channel partners, builders and developers with their own sales teams"],
          ["Track record", "New: started in November 2026, now taking its first pilot projects", "Established in India and Dubai. Its site mentions over 1,700 companies"],
          ["Inventory", "Live grid for plots, apartments and villas, with 48-hour holds and token payment", "Property and project management, with listings and availability status"],
          ["WhatsApp", "Assistant that answers from your project documents, in early access", "Not described on the home or pricing pages we read. Ask Leadrat"],
          ["Site visits", "Booking, your own cabs and drivers, WhatsApp updates to the buyer", "Site visits tracked in performance reports"],
          ["Mobile", "Phone app for reps, web console for admins", "Web and mobile apps for office and field staff"],
          ["Team features", "Leaderboard, roles, project access, audit log", "Team management, goals, attendance and performance reports"],
          ["Pricing", "Quote in rupees by projects and team size, after a 30-day pilot", "One plan with every feature, per user per month, billed yearly. The rate falls as users increase"],
        ]} />
        <p className="mt-6 max-w-[75ch] text-[0.95rem]">Leadrat details are from its <a className="link" href="https://leadrat.com/" rel="nofollow">website</a> and <a className="link" href="https://leadrat.com/pricing/" rel="nofollow">pricing page</a>, checked on 21 December 2026. If something has changed, write to us and we&apos;ll correct it.</p>
      </Section>
      <Section tone="frost">
        <div className="grid gap-12 md:grid-cols-2">
          <div><h2 className="text-3xl">Choose Leadrat if</h2><ul className="mt-4 list-disc space-y-2 pl-5"><li>you are a brokerage that sells many builders&apos; projects</li><li>you want attendance and goal tracking in the same tool</li><li>you want a proven product with a public user-based price</li></ul></div>
          <div><h2 className="text-3xl">Choose RealFunnel if</h2><ul className="mt-4 list-disc space-y-2 pl-5"><li>double booking and stale price sheets are your main problem</li><li>you bring buyers to site in your own cabs</li><li>you want WhatsApp answers taken from your own approvals and brochures</li></ul></div>
        </div>
      </Section>
      <Faq items={[
        { q: "Is RealFunnel suitable for brokers?", a: "Not at the moment. It is designed around a builder's own projects and units. A brokerage will be better served by a product made for listings from many builders." },
        { q: "Can we try it before leaving Leadrat?", a: "Yes. Run the pilot on one project while the rest of your team continues as before, then compare." },
      ]} />
      <Cta />
    </>
  );
}
