import type { Metadata } from "next";

/** The legal company behind RealFunnel. */
export const COMPANY = "Kunduru Ved Applied AI Private Limited";

/** Registered office, worded as on the certificate of incorporation: Meta's business verification compares the two. */
export const ADDRESS = {
  street: "H No 14-34, Plot No 34, Doyens Lakeside Township, Lingampalli, Serilingampally",
  city: "K.V.Rangareddy",
  pin: "500019",
  state: "Telangana",
};

export const SITE = "https://www.realfunnel.org";
/** Date of the last site-wide content change; shown to search engines in the sitemap. Update it with big edits. */
export const SITE_UPDATED = "2026-12-31";
export const EMAIL = "sales@realfunnel.org";
export const LOGIN = "https://admin.realfunnel.org";
/** Sales phone, also on WhatsApp. */
export const PHONE = { display: "+91 91606 22221", tel: "+919160622221" };
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "919160622221";
export const whatsappLink = (text: string) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

export const NAV = [
  { href: "/builder-crm", label: "Builder CRM" },
  { href: "/inventory", label: "Inventory" },
  { href: "/whatsapp-ai", label: "WhatsApp assistant" },
  { href: "/site-visits", label: "Site visits" },
  { href: "/pricing", label: "Pricing" },
  { href: "/blog", label: "Blog" },
];

export const FOOTER = [
  {
    title: "Product",
    links: [
      ...NAV.slice(0, 2),
      { href: "/plot-inventory-software", label: "Plot inventory software" },
      ...NAV.slice(2, 5),
      { href: "/integrations-security", label: "Integrations and security" },
      { href: "/live-ai-demo", label: "Try the WhatsApp bot" },
    ],
  },
  {
    title: "Compare",
    links: [
      { href: "/real-estate-crm-hyderabad", label: "Real estate CRM in Hyderabad" },
      { href: "/sell-do-alternative", label: "Sell.do alternative" },
      { href: "/leadrat-alternative", label: "Leadrat alternative" },
      { href: "/blog/best-real-estate-crm-india", label: "Best real estate CRM in India" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about-us", label: "About us" },
      { href: "/contact-quote", label: "Book a demo" },
      { href: "/blog", label: "Blog" },
      { href: "/privacy-policy", label: "Privacy policy" },
      { href: "/terms-of-service", label: "Terms of service" },
    ],
  },
];

export const POSTS = [
  {
    slug: "best-real-estate-crm-india",
    title: "Best real estate CRM in India for builders",
    metaTitle: "Best Real Estate CRM in India for Builders (2027)",
    description: "An honest comparison of real estate CRMs in India for builders: inventory, WhatsApp, portals, mobile app and price.",
    date: "2026-12-21",
  },
  {
    slug: "real-estate-lead-generation-india",
    title: "Real estate lead generation in India: a guide for builders",
    metaTitle: "Real Estate Lead Generation in India: A Builder's Guide",
    description: "How Indian builders get property leads from Meta, Google, portals and channel partners, and how to turn them into site visits.",
    date: "2026-12-21",
  },
  {
    slug: "real-estate-cost-sheet-format",
    title: "Real estate cost sheet format, free download",
    metaTitle: "Real Estate Cost Sheet Format (Free Download) | RealFunnel",
    description: "Download a free real estate cost sheet format for plots, apartments and villas, with every charge a buyer should see.",
    date: "2026-12-21",
  },
];

export const PATHS = [
  "/", "/builder-crm", "/inventory", "/plot-inventory-software", "/whatsapp-ai", "/site-visits", "/pricing", "/real-estate-crm-hyderabad",
  "/sell-do-alternative", "/leadrat-alternative", "/integrations-security", "/live-ai-demo", "/contact-quote", "/about-us",
  "/blog", ...POSTS.map((p) => `/blog/${p.slug}`), "/privacy-policy", "/terms-of-service",
];

/** Title, description, canonical and share tags for one page. */
export function meta(path: string, title: string, description: string, type: "website" | "article" = "website"): Metadata {
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "RealFunnel", locale: "en_IN", type },
    twitter: { card: "summary_large_image", title, description },
  };
}
