import { Breadcrumb, Cta, Faq, PageHero, Rows, Section } from "@/components/blocks";
import { meta } from "@/lib/site";

export const metadata = meta("/integrations-security", "Integrations and Security | RealFunnel", "Connect Meta Ads, Google Ads, WhatsApp, 99acres, MagicBricks, Housing.com and Razorpay. See how RealFunnel protects builder and buyer data.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/integrations-security" name="Integrations and security" />
      <PageHero title="Integrations and security" lead="Your leads come from many places, and your buyer list is one of your most valuable assets. Here is what connects, and how we look after it." />
      <Section title="What connects to RealFunnel">
        <Rows items={[
          { t: "Ads and social", d: "Meta Ads for Facebook lead forms, Instagram messages and Google Ads. You sign in with your own business account and choose which project each account feeds." },
          { t: "Property portals", d: "99acres, MagicBricks and Housing.com. Portals either push leads to a private address or let us collect them every few minutes. Your portal package must include lead sharing." },
          { t: "WhatsApp", d: "Meta's WhatsApp Business Platform, on your own business number." },
          { t: "Payments", d: "Your own Razorpay account. Token money goes to you directly and never passes through us." },
        ]} />
      </Section>
      <Section tone="frost" title="How your data is protected">
        <Rows items={[
          { t: "A separate database", d: "Each organisation has its own database, so one builder's records can't show up in another's." },
          { t: "Access by phone number", d: "Only numbers your admin adds can log in. Roles decide who can change prices, see all projects or manage users." },
          { t: "Private files", d: "Brochures and documents sit in private storage. A shared link opens the file for a limited time." },
          { t: "A record of changes", d: "The audit log shows who did what, and when." },
          { t: "Consent and opt-outs", d: "Do-not-disturb and consent are fields on every lead. Messages and calls are blocked when a buyer has opted out." },
        ]} />
      </Section>
      <Faq title="Questions from IT teams" items={[
        { q: "Where is RealFunnel hosted?", a: "On Amazon Web Services. Ask us for the current region and setup during the demo." },
        { q: "Are you SOC 2 certified?", a: "Not yet. We are designing our systems with SOC 2 controls in mind and will say so here when an audit is complete." },
        { q: "What happens if a portal changes its system?", a: "We maintain the connections. If a portal changes how it shares leads, we update our side." },
      ]} />
      <Cta title="Send us your IT questions" text="Share your checklist before the demo and we'll answer it point by point." />
    </>
  );
}
