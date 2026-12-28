import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "@fontsource-variable/inter";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/JsonLd";
import { LeadCapture } from "@/components/LeadCapture";
import { AssistantLoader } from "@/components/avatar/AssistantLoader";
import { ADDRESS, COMPANY, EMAIL, PHONE, SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "RealFunnel",
  description: "Real estate CRM software for builders and developers.",
};

export const viewport: Viewport = { themeColor: "#0b2b5b" };

const GA = process.env.NEXT_PUBLIC_GA_ID;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="btn btn-primary fixed left-4 top-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <LeadCapture />
        <AssistantLoader />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "RealFunnel",
            legalName: "Kunduru Ved Applied AI Private Limited",
            telephone: "+91-91606-22221",
            url: SITE,
            logo: `${SITE}/logo.png`,
            email: EMAIL,
            telephone: PHONE,
            address: {
              "@type": "PostalAddress",
              streetAddress: ADDRESS.street,
              addressLocality: ADDRESS.city,
              addressRegion: ADDRESS.state,
              postalCode: ADDRESS.pin,
              addressCountry: "IN",
            },
            foundingDate: "2026-11",
            areaServed: "IN",
          }}
        />
        {GA && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
