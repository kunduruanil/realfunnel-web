import { Breadcrumb, Cta, Faq, PageHero, Rows, Section } from "@/components/blocks";
import { VisitPicture } from "@/components/visuals";
import { meta } from "@/lib/site";

export const metadata = meta("/site-visits", "Site Visit Management Software for Real Estate | RealFunnel", "Schedule site visits, assign cabs and drivers, and track every visit through to booking in one real estate CRM.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/site-visits" name="Site visit management software" />
      <PageHero title="Site visit management software for real estate" lead="A visit is the most expensive step in your funnel. Plan it, send the cab, keep the buyer informed, and record what happened, all from the rep's phone.">
        <VisitPicture />
      </PageHero>
      <Section title="From the promise to the site gate">
        <Rows items={[
          { t: "Book in the same screen", d: "The rep picks the date, time and unit while still talking to the buyer. The buyer, the rep and the unit stay linked." },
          { t: "Send your own cab", d: "Add your drivers and cabs once. When a rep books a pickup, busy drivers are marked, so two buyers don't get the same car." },
          { t: "Keep the buyer posted", d: "The buyer gets a WhatsApp update as the driver is assigned, on the way and arrived. Buyers who opted out are never messaged." },
          { t: "Buyers can come on their own", d: "Choose no pickup and the visit goes straight from booked to checked in." },
          { t: "Count what matters", d: "The dashboard shows visits booked, completed and missed, and the no-show rate, for each project." },
        ]} />
      </Section>
      <Section tone="frost" title="Weekends run from one list" lead="On Saturday morning the sales head sees every visit for the day: the buyer, the unit, the rep, the driver and the current step. A late cab shows up before the buyer calls to complain." />
      <Faq items={[
        { q: "Does it book Uber or Ola?", a: "No. It manages your own drivers and cabs, which is how most builders already bring buyers to site." },
        { q: "What is a good way to cut no-shows?", a: "Confirm the evening before, send the driver's details on WhatsApp, and offer a pickup point close to the buyer. RealFunnel records each step, so you can see which one your team skips." },
        { q: "Can we record feedback after the visit?", a: "Yes. The rep completes the visit in the app and notes the outcome, and the lead moves to its next stage." },
      ]} />
      <Cta />
    </>
  );
}
