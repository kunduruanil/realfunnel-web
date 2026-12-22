import { Breadcrumb, Compare, Cta, Faq, PageHero, Section } from "@/components/blocks";
import { meta } from "@/lib/site";

export const metadata = meta("/sell-do-alternative", "Sell.do Alternative for Mid-Size Builders | RealFunnel", "Compare RealFunnel and Sell.do on inventory, WhatsApp, mobile use, setup and price to see which suits your sales team.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/sell-do-alternative" name="Sell.do alternative" />
      <PageHero title="Looking for a Sell.do alternative?" lead="Sell.do is a well-established platform with far more modules than ours. RealFunnel is smaller and simpler, for builders who want leads, inventory and site visits working on every rep's phone." />
      <Section title="RealFunnel and Sell.do compared">
        <Compare them="Sell.do" rows={[
          ["Best suited to", "Mid-size builders with 2 to 6 projects and 5 to 30 sales people", "Developers, mandate companies and brokers of all sizes, including large groups"],
          ["Track record", "New: started in November 2026, now taking its first pilot projects", "States 15 years in India and over 1,500 real estate businesses"],
          ["Inventory", "Live grid for plots, apartments and villas, with 48-hour holds", "Inventory module, plus IRIS, a booking platform for launch day"],
          ["WhatsApp", "Assistant that answers from your project documents, in early access", "WhatsApp Connector product and WhatsApp automation"],
          ["Calling", "Reps call from the phone app and log the outcome", "AI voice agents and AI call analysis"],
          ["Site visits", "Booking, your own cabs and drivers, WhatsApp updates to the buyer", "Site visit booking and one-click cost sheets"],
          ["After the sale", "Token payment by Razorpay. Collections are planned, not available yet", "Post-sales module with automated collections"],
          ["Pricing", "Quote in rupees by projects and team size, after a 30-day pilot", "Quote per active user per month, minimum 5 users. AI and message channels are charged by use"],
        ]} />
        <p className="mt-6 max-w-[75ch] text-[0.95rem]">Sell.do details are from its <a className="link" href="https://www.sell.do/" rel="nofollow">website</a> and <a className="link" href="https://www.sell.do/pricing" rel="nofollow">pricing page</a>, checked on 21 December 2026. If something has changed, write to us and we&apos;ll correct it.</p>
      </Section>
      <Section tone="frost">
        <div className="grid gap-12 md:grid-cols-2">
          <div><h2 className="text-3xl">Choose Sell.do if</h2><ul className="mt-4 list-disc space-y-2 pl-5"><li>you need collections, channel partner payouts or call analysis today</li><li>you run very large launches with thousands of buyers at once</li><li>a long list of reference customers matters most to you</li></ul></div>
          <div><h2 className="text-3xl">Choose RealFunnel if</h2><ul className="mt-4 list-disc space-y-2 pl-5"><li>your team dropped a CRM before because it was too much</li><li>you want live plots, flats and villas on every rep&apos;s phone</li><li>you want to work directly with the people building the product</li></ul></div>
        </div>
      </Section>
      <Faq items={[
        { q: "Can we move our leads from Sell.do?", a: "Export your leads and units to Excel or CSV. We load the units with a check before saving, and help you bring in open leads during setup." },
        { q: "Is RealFunnel cheaper than Sell.do?", a: "Neither company publishes a fixed price, so compare written quotes for the same number of users. Include calling, WhatsApp messages, setup and extra modules in both." },
      ]} />
      <Cta />
    </>
  );
}
