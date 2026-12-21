import { Breadcrumb } from "@/components/blocks";
import { LeadForm } from "@/components/LeadForm";
import { EMAIL, meta, WHATSAPP } from "@/lib/site";

export const metadata = meta("/contact-quote", "Book a Demo | RealFunnel", "Book a RealFunnel demo or get a quote in rupees. Tell us about your projects and sales team and we'll call you back.");

export default function Page() {
  return (
    <section className="bg-frost">
      <Breadcrumb path="/contact-quote" name="Book a demo" />
      <div className="wrap grid gap-12 py-14 sm:py-20 lg:grid-cols-[1fr_1.25fr] lg:items-start">
        <div>
          <h1 className="h-page">Book a demo</h1>
          <p className="mt-6 max-w-[46ch] text-lg">Tell us a little about your projects. We&apos;ll call to fix a time, in person if you are in Hyderabad.</p>
          <h2 className="mt-10 text-xl">In the demo you will see</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            <li>a lead arriving from an ad and going to a rep</li>
            <li>a unit held from the phone, and the grid changing</li>
            <li>a site visit booked with a driver</li>
            <li>the dashboard you would open on Monday</li>
          </ul>
          <p className="mt-8">Prefer to write? <a className="link" href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
          {WHATSAPP && <a className="btn btn-quiet mt-5" href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hello, I'd like a RealFunnel demo.")}`}>Message us on WhatsApp</a>}
        </div>
        <LeadForm />
      </div>
    </section>
  );
}
