import { Breadcrumb } from "@/components/blocks";
import { EMAIL, meta } from "@/lib/site";

export const metadata = meta("/terms-of-service", "Terms of Service | RealFunnel", "The terms for using the RealFunnel website and real estate CRM: accounts, messaging, data, payment and ending the service.");

export default function Page() {
  return (
    <div className="wrap py-14 sm:py-20">
      <Breadcrumb path="/terms-of-service" name="Terms of service" />
      <h1 className="h-page">Terms of service</h1>
      <div className="prose mt-8 max-w-[46rem]">
        <p>Last updated 24 December 2026. These terms cover this website and the RealFunnel CRM, provided by Kunduru Ved Applied AI Private Limited, Hyderabad (&ldquo;we&rdquo;). If you sign a separate order or agreement with us, that document comes first where the two differ.</p>
        <h2>Your account</h2>
        <p>Your organisation chooses who may log in and what they can do. Keep login codes private, and remove people who leave. You are responsible for what happens under your organisation&apos;s accounts.</p>
        <h2>Your data</h2>
        <p>The leads, units, documents and other records you add belong to you. You allow us to store and process them to run the service. You can ask for an export at any time.</p>
        <h2>What you agree to do</h2>
        <ul>
          <li>Keep project details, prices, approvals and RERA information accurate.</li>
          <li>Contact buyers only where the law allows, with consent where it is needed.</li>
          <li>Follow TRAI rules for calls and SMS, and Meta&apos;s rules for WhatsApp.</li>
          <li>Not misuse the service, copy it, or try to reach another customer&apos;s data.</li>
        </ul>
        <h2>The WhatsApp assistant</h2>
        <p>The assistant answers from the documents you provide. It is a support tool. It does not make offers, agree prices or give legal, tax or investment advice for you. Please review the documents you make public to it.</p>
        <h2>Payments between you and buyers</h2>
        <p>Token payments are made to your own payment account. We are not a party to the sale and don&apos;t hold buyers&apos; money.</p>
        <h2>Fees</h2>
        <p>Fees, billing dates and any pilot are set out in your quote or order. Charges from other companies, such as WhatsApp or payment fees, may be billed separately.</p>
        <h2>Availability</h2>
        <p>We work to keep the service running and will give notice of planned maintenance where we can. Features marked early access may change. Any uptime commitment is stated in your order.</p>
        <h2>Liability</h2>
        <p>The website and its sample figures are for information. As far as the law allows, neither side is liable for indirect losses, and our total liability is limited to the fees you paid in the 12 months before the claim.</p>
        <h2>Ending the service</h2>
        <p>Either side can end the service as set out in the order. We&apos;ll give you a reasonable period to export your data before it is deleted.</p>
        <h2>Law and contact</h2>
        <p>These terms are governed by the laws of India, and the courts at Hyderabad have jurisdiction. Questions: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </div>
    </div>
  );
}
