import Link from "next/link";
import { Actions, Breadcrumb, Cta, Faq, Section, Steps } from "@/components/blocks";
import { Inventory } from "@/components/Inventory";
import { meta } from "@/lib/site";

export const metadata = meta("/plot-inventory-software", "Plot Inventory Management Software | RealFunnel", "See every plot as available, held or sold on a live grid. Hold units from the field and stop double bookings across your layouts.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/plot-inventory-software" name="Plot inventory management software" />
      <section className="bg-frost">
        <div className="wrap py-14 sm:py-20">
          <h1 className="h-page max-w-[20ch]">Plot inventory management software for layout developers</h1>
          <p className="mt-6 max-w-[60ch] text-lg sm:text-xl">Two reps, one Sunday, the same corner plot. A live plot inventory ends that problem: when one rep holds it, the other sees it immediately.</p>
          <Actions />
          <div className="mt-12"><Inventory only="plots" /></div>
        </div>
      </section>
      <Section title="From a layout file to a live plot grid">
        <Steps items={[
          { t: "Load the plots", d: "Upload your Excel sheet, or add plots 1 to 120 as a range." },
          { t: "Add the details", d: "Size, facing, road width and rate per square yard for each plot." },
          { t: "Open it to the team", d: "Reps see the grid on their phones, for the projects you allow." },
          { t: "Hold and sell", d: "A hold lasts 48 hours. A paid token keeps the plot off the market." },
        ]} />
      </Section>
      <Section tone="frost" title="What changes for a plotted venture">
        <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Excel and RealFunnel compared">
          <table className="table min-w-[40rem]">
            <thead><tr><th scope="col"><span className="sr-only">Situation</span></th><th scope="col">With Excel and WhatsApp</th><th scope="col">With RealFunnel</th></tr></thead>
            <tbody>
              <tr><th scope="row">Is plot 16 free?</th><td>Call the office and wait</td><td>Open the grid on the phone</td></tr>
              <tr><th scope="row">Buyer wants a day to decide</th><td>A message in the group that others miss</td><td>A 48-hour hold that every rep can see</td></tr>
              <tr><th scope="row">Token not paid</th><td>Someone has to remember</td><td>The plot opens again by itself</td></tr>
              <tr><th scope="row">New rate from Monday</th><td>Several versions of the price sheet</td><td>One change, previewed, for every unsold plot</td></tr>
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="Buyers check approvals first" lead={<>Upload the layout approval, RERA certificate and brochure once. Reps share them from the app, and the <Link className="link" href="/whatsapp-ai">WhatsApp assistant</Link> can answer approval questions from the same files.</>} />
      <Section tone="frost" title="Selling apartments or villas too?" lead={<>The same app handles them. See <Link className="link" href="/inventory">inventory for plots, apartments and villas</Link>.</>} />
      <Faq items={[
        { q: "Can I manage more than one layout?", a: "Yes. Each venture has its own plots, prices, documents and team access." },
        { q: "How does it stop double booking?", a: "A unit has one status at a time. When it is held or sold, no other rep can hold it, and the change shows for everyone." },
        { q: "Does it work for apartments and villas too?", a: "Yes. Apartments use a tower and floor grid. Villas carry both land area and built-up area." },
      ]} />
      <Cta title="Bring your layout, we'll load it" text="Send us the plot list for one venture. We'll show you your own layout as a live grid in the demo." />
    </>
  );
}
