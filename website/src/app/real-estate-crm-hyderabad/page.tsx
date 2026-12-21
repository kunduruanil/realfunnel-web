import Link from "next/link";
import { Breadcrumb, Cta, Faq, PageHero, Rows, Section } from "@/components/blocks";
import { TowerPicture } from "@/components/visuals";
import { meta } from "@/lib/site";

export const metadata = meta("/real-estate-crm-hyderabad", "Real Estate CRM in Hyderabad for Builders | RealFunnel", "A real estate CRM built for Hyderabad builders: plots, villas and apartments, portal leads, site visits and bookings. Book a local demo.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/real-estate-crm-hyderabad" name="Real estate CRM in Hyderabad" />
      <PageHero title="Real estate CRM for Hyderabad builders" lead="RealFunnel is built in Hyderabad, and this is where we are launching. We come to your office or your site, not only to a video call." second={{ href: "/inventory", label: "See live inventory" }}>
        <TowerPicture />
      </PageHero>
      <Section title="Made for how property sells here">
        <Rows items={[
          { t: "Towers and villa communities", d: <>Flats by tower and floor, villas with land and built-up area, all on the same <Link className="link" href="/inventory">live inventory</Link>.</> },
          { t: "Plots in square yards", d: <>Open-plot ventures are a large part of this market. Size, facing and road width are fields in the CRM, not notes. See <Link className="link" href="/plot-inventory-software">plot inventory management</Link>.</> },
          { t: "Approvals up front", d: "Buyers ask about HMDA or DTCP approval and TG-RERA registration before price. Keep the papers on the project, ready to send." },
          { t: "Long drives to site", d: "A visit to Shankarpally or Shadnagar takes half a day. Pickups, drivers and WhatsApp updates help make sure the buyer arrives." },
          { t: "Leads from every side", d: "Meta and Google ads, 99acres, MagicBricks, Housing.com and walk-ins sit in one list with one owner each." },
        ]} />
      </Section>
      <Section tone="frost" title="Who we work with" lead="Mid-size builders and promoters in Hyderabad and across Telangana, with 2 to 6 active RERA projects in plots, villas or apartments. If you are planning a launch, start the pilot a few weeks before it." />
      <Faq items={[
        { q: "Can we meet in person?", a: "Yes. Tell us your office or site location in the demo form and we'll fix a visit." },
        { q: "Do you cover the rest of Telangana and Andhra Pradesh?", a: "The software works anywhere in India. We visit in person in and around Hyderabad, and support other places by phone and video." },
      ]} />
      <Cta title="Meet us in Hyderabad" text="Pick a day. We'll bring the app with a sample project, or with your own if you send the unit list first." />
    </>
  );
}
