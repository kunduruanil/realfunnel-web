import Link from "next/link";
import { Actions, Breadcrumb, Cta, Faq, Rows, Section, Steps } from "@/components/blocks";
import { Inventory } from "@/components/Inventory";
import { meta } from "@/lib/site";

export const metadata = meta("/inventory", "Real Estate Inventory Management Software | RealFunnel", "Live inventory for plots, apartments and villas. See every unit as available, held or sold, hold it from the phone and stop double bookings.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/inventory" name="Real estate inventory management software" />
      <section className="bg-frost">
        <div className="wrap py-14 sm:py-20">
          <h1 className="h-page max-w-[20ch]">Real estate inventory management software</h1>
          <p className="mt-6 max-w-[60ch] text-lg sm:text-xl">Plots, apartments and villas in one live view. When one rep holds a unit, every other rep sees it immediately, so nobody promises the same home twice.</p>
          <Actions />
          <div className="mt-12"><Inventory first="apartments" /></div>
        </div>
      </section>
      <Section title="Each kind of project gets its own view">
        <Rows items={[
          { t: "Apartments", d: "Towers, floors and flats. Add a whole tower as a range, set the BHK type, area and facing, and see the building the way buyers talk about it." },
          { t: "Villas", d: "Land area in square yards and built-up area in square feet, side by side. The price follows the built-up area." },
          { t: "Plots", d: <>Size, facing and road width on a live layout grid, priced per square yard. More on <Link className="link" href="/plot-inventory-software">plot inventory management</Link>.</> },
        ]} />
      </Section>
      <Section tone="frost" title="From a price sheet to live inventory">
        <Steps items={[
          { t: "Load the units", d: "Upload your Excel or CSV file, or add towers, villas and plots as ranges." },
          { t: "Set the prices", d: "One rate for the project, then changes by tower, facing or chosen units, with a preview." },
          { t: "Open it to the team", d: "Reps see the units on their phones, for the projects you allow." },
          { t: "Hold and sell", d: "A hold lasts 48 hours. A paid token takes the unit off the market." },
        ]} />
      </Section>
      <Faq items={[
        { q: "Can one company run plots, apartments and villas together?", a: "Yes. Each project has its own type, units, prices, documents and team access, and the dashboard can show one project or all of them." },
        { q: "What happens to held units when prices change?", a: "Held and sold units keep their price. Only available units take the new rate." },
        { q: "Can we load an existing price sheet?", a: "Yes. Upload it as CSV or Excel. RealFunnel checks the file and shows what will be added before anything is saved." },
      ]} />
      <Cta title="Bring one project, we'll load it" text="Send us the unit list for one tower, villa community or layout. We'll show it to you as live inventory in the demo." />
    </>
  );
}
