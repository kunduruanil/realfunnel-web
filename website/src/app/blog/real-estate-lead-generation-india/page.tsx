import Link from "next/link";
import { Article } from "@/components/Article";
import { meta, POSTS } from "@/lib/site";

const p = POSTS[1];
export const metadata = meta(`/blog/${p.slug}`, p.metaTitle, p.description, "article");

export default function Page() {
  return (
    <Article slug={p.slug}>
      <p>Most builders don&apos;t have a lead shortage. They have a follow-up problem that looks like one. This guide covers where real estate leads come from in India, and what to do in the first hour, day and week so that more of them reach your site.</p>

      <h2>Where builders get leads for real estate</h2>
      <h3>Meta ads (Facebook and Instagram)</h3>
      <p>Good for reach and for new launches. Instant lead forms are cheap to fill in, so many people fill them in without much thought. Add one or two questions, such as budget range and when they plan to buy, and the count will fall while the quality rises. Use photos and drone video of the actual site.</p>
      <h3>Google Ads</h3>
      <p>People searching for &ldquo;villa plots near Shankarpally&rdquo; already know what they want. Volume is lower, and intent is higher. Send each ad to a page about that one project, with approvals, price range and location on the first screen.</p>
      <h3>Property portals</h3>
      <p>99acres, MagicBricks and Housing.com bring buyers who are comparing. The same buyer usually enquires on several projects within minutes, so the first useful reply has an advantage. Before you renew a package, ask the portal how leads can be sent to your CRM automatically.</p>
      <h3>Channel partners</h3>
      <p>Partners bring buyers you would not reach. Agree in writing how a lead is registered and how long that registration lasts. Most disputes come from two partners claiming one buyer.</p>
      <h3>Referrals and walk-ins</h3>
      <p>Often the best leads you have, and the worst recorded. Enter every walk-in on the same day, with the name of the person who referred them.</p>
      <h3>Your own website and WhatsApp</h3>
      <p>Put a WhatsApp link and a QR code on hoardings, brochures and the site office wall. Use a different code for each place, so you learn which one works.</p>

      <h2>What to do after the enquiry</h2>
      <ol>
        <li><strong>First few minutes:</strong> reply. Even a short WhatsApp message with the brochure and one question keeps the conversation yours.</li>
        <li><strong>First day:</strong> speak to the buyer. Learn four things: budget, unit type, location preference and timeline. If a loan is needed, do a quick eligibility check.</li>
        <li><strong>First week:</strong> get the visit on a date. Offer a pickup, and confirm the evening before.</li>
        <li><strong>After the visit:</strong> call within a day with the full cost of the unit they liked. Our <Link href="/blog/real-estate-cost-sheet-format">free cost sheet format</Link> can help.</li>
      </ol>

      <h2>Measure cost per visit, not cost per lead</h2>
      <p>Here is a made-up example. Campaign A brings 100 leads for ₹30,000 and four of them visit. Campaign B brings 40 leads for ₹30,000 and eight visit. A looks better at ₹300 a lead against ₹750. But each visit from A cost ₹7,500, and each visit from B cost ₹3,750. If you only track leads, you will raise the budget on the wrong campaign.</p>
      <p>To see this, every lead needs a source, and every visit and booking has to be linked back to its lead. That is the job of a <Link href="/builder-crm">CRM made for builders</Link>.</p>

      <h2>Stay on the right side of the rules</h2>
      <ul>
        <li>Mention the project&apos;s RERA registration number in advertising for registered projects.</li>
        <li>Use registered telemarketing routes for bulk calls and SMS, and honour do-not-disturb requests.</li>
        <li>Ask for consent on your forms, and stop messaging anyone who opts out.</li>
      </ul>

      <h2>A checklist for this week</h2>
      <ul>
        <li>Enquire on your own ads from a friend&apos;s phone. Note how long the first reply takes.</li>
        <li>List every lead source and the person who owns it.</li>
        <li>Pick 20 leads from last month and write down the last action on each.</li>
        <li>Work out cost per completed visit for your two largest sources.</li>
      </ul>
    </Article>
  );
}
