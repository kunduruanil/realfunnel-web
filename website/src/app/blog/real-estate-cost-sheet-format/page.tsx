import Link from "next/link";
import { Article } from "@/components/Article";
import { meta, POSTS } from "@/lib/site";

const p = POSTS[2];
export const metadata = meta(`/blog/${p.slug}`, p.metaTitle, p.description, "article");

export default function Page() {
  return (
    <Article slug={p.slug}>
      <p>A cost sheet shows a buyer everything they will pay for a unit, not only the base price. A clear one saves you the difficult call three weeks later, when the buyer discovers registration, corpus or parking.</p>
      <p>The Excel file has three sheets: plot, apartment and villa. Change the blue cells and the totals update.</p>
      <p><a href="/downloads/real-estate-cost-sheet-format.xlsx" download className="btn btn-primary !text-white !no-underline">Download the cost sheet (Excel)</a></p>

      <h2>What a real estate cost sheet should include</h2>
      <div className="relative overflow-x-auto" tabIndex={0} role="region" aria-label="Cost sheet items">
        <table className="table min-w-[38rem]">
          <thead><tr><th scope="col">Item</th><th scope="col">Plot</th><th scope="col">Apartment</th><th scope="col">Villa</th></tr></thead>
          <tbody>
            {[
              ["Base price", "Rate × sq yd", "Rate × sq ft", "Rate × built-up sq ft"],
              ["Location premium", "Corner, facing, road", "Floor rise, view", "Corner, facing"],
              ["Development or infrastructure", "Yes", "Often in base price", "Yes"],
              ["Parking", "No", "Yes", "Usually included"],
              ["Clubhouse and amenities", "If offered", "Yes", "Yes"],
              ["GST", "See below", "See below", "See below"],
              ["Stamp duty and registration", "Yes", "Yes", "Yes"],
              ["Legal and documentation", "Yes", "Yes", "Yes"],
              ["Maintenance deposit or corpus", "If gated", "Yes", "Yes"],
            ].map((r) => <tr key={r[0]}><th scope="row">{r[0]}</th><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td></tr>)}
          </tbody>
        </table>
      </div>

      <h2>GST on the cost sheet</h2>
      <p>For homes sold while under construction, GST is generally 5%, or 1% for units that qualify as affordable housing, with no input tax credit for the builder. Homes sold after the completion certificate, and land or developed plots, are generally outside GST. Development or construction services charged separately may be taxed. Confirm the rate for your project with your chartered accountant, then enter it in the sheet.</p>
      <p>Sources: <a href="https://razorpay.com/learn/gst-on-flat-purchase/" rel="nofollow">Razorpay on GST for flats</a> and <a href="https://busy.in/gst/applicability-of-gst-on-real-estate/" rel="nofollow">Busy on GST for real estate</a>, checked in December 2026.</p>

      <h2>Stamp duty and registration</h2>
      <p>These are set by each state and change from time to time. In Telangana, check the current rate with the Registration and Stamps Department before you print a sheet. The template keeps it as one percentage cell, so a change takes a few seconds.</p>

      <h2>Five habits of a good cost sheet</h2>
      <ul>
        <li>Show the total first, then the parts.</li>
        <li>Write &ldquo;included&rdquo; next to items buyers worry about, instead of leaving them out.</li>
        <li>Separate what is paid to you from what is paid to the government.</li>
        <li>Give the quote a number and a last valid date.</li>
        <li>Add the EMI and the cash needed up front, because that is what the family will discuss at home.</li>
      </ul>
      <p>Once your prices change often, separate Excel files become the problem. In RealFunnel the unit&apos;s current price sits in the <Link href="/plot-inventory-software">live inventory</Link>, so everyone quotes from the same figure.</p>
    </Article>
  );
}
