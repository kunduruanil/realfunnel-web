import Link from "next/link";
import { Breadcrumb, Cta, Faq, PageHero, Rows, Section } from "@/components/blocks";
import { DashboardPicture, LeaderboardPicture, TowerPicture } from "@/components/visuals";
import { meta } from "@/lib/site";

export const metadata = meta("/builder-crm", "Builder CRM for Real Estate Developers | RealFunnel", "Manage leads, live unit inventory, token holds and sales teams for plots, apartments and villas in one builder CRM. Book a walkthrough.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/builder-crm" name="Builder CRM" />
      <PageHero title="CRM for real estate developers and builders" lead="A builder CRM has to answer two questions at any moment: who is following up this buyer, and is that unit still free. RealFunnel keeps both in one place.">
        <TowerPicture />
      </PageHero>
      <Section title="What the builder CRM does">
        <Rows
          items={[
            { t: "Collects leads by itself", d: "Connect Meta Ads, Instagram, Google Ads, WhatsApp and property portals. Each account is mapped to a project, so a lead arrives already knowing which project it is for." },
            { t: "Gives each lead an owner", d: "Set rules by source, project, property type or budget. A lead goes to one rep or rotates through a team, and you can test a rule before it goes live." },
            { t: "Keeps inventory honest", d: <>Every unit is available, held or sold, and everyone sees the same status. Plotted developers can read more on <Link className="link" href="/plot-inventory-software">plot inventory management</Link>.</> },
            { t: "Holds units for 48 hours", d: "A rep holds the unit from the phone and sends a Razorpay link for the token. If it isn't paid in time, the unit opens again without anyone chasing it." },
            { t: "Changes prices safely", d: "Raise one tower by 2%, or set a new rate for all east-facing plots. You see the effect before you save, and held or sold units keep their price." },
            { t: "Shares brochures and layouts", d: "Upload PDFs, photos and videos once per project. Reps send the current version from the app." },
          ]}
        />
      </Section>
      <Section tone="frost" title="See where leads come from and who closes them">
        <div className="grid gap-10 lg:grid-cols-[1.25fr_1fr] lg:items-start"><DashboardPicture /><LeaderboardPicture /></div>
      </Section>
      <Section title="Control that stays with the owner" lead="Only phone numbers an admin has added can log in. Removing a rep ends their access at once, and the leads stay with you. An audit log records who changed what." />
      <Faq items={[
        { q: "Is this builder CRM only for large developers?", a: "No. It is built for mid-size builders with 2 to 6 active projects. Large groups that need a full ERP with accounts and procurement will need other software for that part." },
        { q: "Can we bring our inventory from Excel?", a: "Yes. Upload a CSV or Excel file and RealFunnel checks it first, then shows what will be added before anything is saved." },
        { q: "Does it handle collections and invoicing?", a: "Not today. Token payments work through your own Razorpay account. Instalment collections are planned for a later phase." },
      ]} />
      <Cta />
    </>
  );
}
