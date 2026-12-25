import Link from "next/link";
import { Logo } from "./Logo";
import { ADDRESS, COMPANY, EMAIL, FOOTER, LOGIN, PHONE, PHONE_LABEL } from "@/lib/site";

export function Footer() {
  return (
    <footer className="bg-navy-900 text-[#c9dbf2]">
      <div className="wrap grid gap-10 py-16 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div>
          <Logo onNavy />
          <p className="mt-4 max-w-xs">Attract, engage and convert property buyers. Built in Hyderabad for Indian builders.</p>
          <p className="mt-5"><a href={`mailto:${EMAIL}`} className="font-semibold text-white hover:underline">{EMAIL}</a></p>
          <p className="mt-1"><a href={`tel:${PHONE}`} className="hover:underline">{PHONE_LABEL}</a></p>
          <p className="mt-1"><a href={LOGIN} className="hover:underline">Builder login</a></p>
        </div>
        {FOOTER.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <p className="font-semibold text-white">{c.title}</p>
            <ul className="mt-3">
              {c.links.map((l) => (
                <li key={l.href}><Link href={l.href} className="inline-block py-1.5 text-[0.975rem] hover:text-white hover:underline">{l.label}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="wrap space-y-1 border-t border-white/10 py-6 text-sm">
        <p>© 2026 RealFunnel, a product of {COMPANY}.</p>
        <address className="not-italic">Registered office: {ADDRESS.street}, {ADDRESS.city} - {ADDRESS.pin}, {ADDRESS.state}, India.</address>
        <p>Product names of other companies belong to their owners.</p>
      </div>
    </footer>
  );
}
