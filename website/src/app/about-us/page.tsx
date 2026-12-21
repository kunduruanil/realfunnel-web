import Image from "next/image";
import { Breadcrumb, Cta, Rows, Section } from "@/components/blocks";
import { meta } from "@/lib/site";
import team from "../../../public/team.jpg";

export const metadata = meta("/about-us", "About RealFunnel | Real Estate CRM Built in Hyderabad", "RealFunnel started in November 2026 with a two-person team and three freelancers, building a CRM and WhatsApp assistant for real estate builders.");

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
            <Image src={team} alt="The two founding team members of RealFunnel, smiling at the camera" placeholder="blur" priority sizes="(min-width: 1024px) 30rem, 100vw" className="w-full rounded-lg" />
            <figcaption className="mt-3 text-[0.95rem]">The two-person team behind RealFunnel.</figcaption>
          </figure>
        </div>
      </section>
      <Section title="Why we started" lead="Builders spend heavily on ads and portals, then run the sale on Excel sheets and WhatsApp groups. Leads get lost between people, two reps promise the same unit, and nobody can say which rupee of advertising became a booking. We think a builder should be able to see all of that on a phone." />
      <Section tone="frost" title="How we work">
        <Rows items={[
          { t: "Real estate only", d: "Plots, apartments, villas, holds, site visits and approvals are built in. You don't have to bend a general sales tool to fit." },
          { t: "Phone first", d: "Sales happens on site and in cars. If a rep can't do it on the phone in a few taps, we haven't finished it." },
          { t: "Plain about AI", d: "The assistant says it is automated, names its sources, and gives way to a person." },
          { t: "One project at a time", d: "We would rather prove it on one venture than sell you a long contract." },
        ]} />
      </Section>
      <Section title="What being new means for you" lead="You talk to the people who write the software, and your feedback can change the product within weeks. It also means we don't have a wall of logos to show you yet. That is why we start with a pilot." />
      <Cta title="Talk to the founders" text="Tell us how your team sells today. We'll tell you honestly whether RealFunnel fits." />
    </>
  );
}
