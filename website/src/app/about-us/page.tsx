import { Breadcrumb, Cta, Rows, Section } from "@/components/blocks";
import { meta, SITE } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import avif480 from "@/assets/team-480.avif";
import avif744 from "@/assets/team-744.avif";
import jpg480 from "@/assets/team-480.jpg";

export const metadata = meta("/about-us", "About RealFunnel | Real Estate CRM Built in Hyderabad", "RealFunnel started in November 2026 with a two-person team and three freelancers, building a CRM and WhatsApp assistant for real estate builders.");

const TEAM = [
  { name: "Anil Kunduru", work: "Founder. Product and AI architecture.", url: "https://www.linkedin.com/in/kunduruanil" },
  { name: "Gowri Maheswar Reddy Maddirala", work: "Backend engineering.", url: "https://www.linkedin.com/in/maddirala-gowri-maheswar-reddy-71b2a6252" },
];

// A tiny copy of the photo, inside the page itself, shown until the real one arrives.
const BLUR = "data:image/webp;base64,UklGRo4AAABXRUJQVlA4IIIAAAAQBACdASoQABEAPu1iqU2ppaOiMAgBMB2JYgCdMoAzABDhKmucO/xGOAD+6nt9LYUXa6rn1K5AYxGZK+tgTG5pkIM4Hckm4MjvB76/ceqCbEgfHvPTcLgDjB4rJl88XpNI8mGSqgf5Y4f1UU4mBu71O8HRkb5Ch7+bLZyzH7AJ/AAA";

export default function Page() {
  return (
    <>
      <Breadcrumb path="/about-us" name="About us" />
      <section className="bg-frost">
        <div className="wrap grid gap-12 py-14 sm:py-20 lg:grid-cols-[1.25fr_1fr] lg:items-center">
          <div>
            <h1 className="h-page max-w-[14ch]">A small team, building for builders</h1>
            <p className="mt-6 max-w-[56ch] text-lg sm:text-xl">RealFunnel started in November 2026 with a two-person team and three freelancers. We are building a mobile-first CRM and WhatsApp assistant for real estate builders, so every enquiry, site visit and booking stays in one place.</p>
          </div>
          <figure>
            {/* Ready-made small files instead of next/image, which resizes on the first visit and made this photo slow. */}
            <picture>
              <source type="image/avif" srcSet={`${avif480.src} 480w, ${avif744.src} 744w`} sizes="(min-width: 1024px) 31rem, 100vw" />
              <img
                src={jpg480.src} width={744} height={770} fetchPriority="high" decoding="async"
                alt="The two team members of RealFunnel, smiling at the camera"
                className="h-auto w-full rounded-lg bg-cover" style={{ backgroundImage: `url(${BLUR})` }}
              />
            </picture>
            <figcaption className="mt-3 text-[0.95rem]">The two-person team behind RealFunnel.</figcaption>
          </figure>
        </div>
      </section>
      <Section title="Meet the team">
        <ul className="grid border-y border-line md:grid-cols-2 md:divide-x md:divide-line">
          {TEAM.map((t) => (
            <li key={t.name} className="border-b border-line py-7 last:border-0 md:border-b-0 md:px-8 md:first:pl-0">
              <h3 className="text-2xl">{t.name}</h3>
              <p className="mt-1.5">{t.work}</p>
              <a className="link mt-3 inline-block py-1" href={t.url} target="_blank" rel="noopener" aria-label={`${t.name} on LinkedIn, opens in a new tab`}>LinkedIn profile</a>
            </li>
          ))}
        </ul>
        <JsonLd data={{ "@context": "https://schema.org", "@graph": TEAM.map((t) => ({ "@type": "Person", name: t.name, sameAs: t.url, worksFor: { "@type": "Organization", name: "RealFunnel", url: SITE } })) }} />
      </Section>
      <Section tone="frost" title="Why we started" lead="Builders spend heavily on ads and portals, then run the sale on Excel sheets and WhatsApp groups. Leads get lost between people, two reps promise the same unit, and nobody can say which rupee of advertising became a booking. We think a builder should be able to see all of that on a phone." />
      <Section title="How we work">
        <Rows items={[
          { t: "Real estate only", d: "Plots, apartments, villas, holds, site visits and approvals are built in. You don't have to bend a general sales tool to fit." },
          { t: "Phone first", d: "Sales happens on site and in cars. If a rep can't do it on the phone in a few taps, we haven't finished it." },
          { t: "Plain about AI", d: "The assistant says it is automated, names its sources, and gives way to a person." },
          { t: "One project at a time", d: "We would rather prove it on one venture than sell you a long contract." },
        ]} />
      </Section>
      <Section tone="frost" title="What being new means for you" lead="You talk to the people who write the software, and your feedback can change the product within weeks. It also means we don't have a wall of logos to show you yet. That is why we start with a pilot." />
      <Cta title="Talk to the founders" text="Tell us how your team sells today. We'll tell you honestly whether RealFunnel fits." />
    </>
  );
}
