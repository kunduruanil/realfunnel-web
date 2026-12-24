import { Breadcrumb } from "@/components/blocks";
import { EMAIL, meta } from "@/lib/site";

export const metadata = meta("/privacy-policy", "Privacy Policy | RealFunnel", "How RealFunnel collects, uses and protects personal data on this website and in its real estate CRM.");

export default function Page() {
  return (
    <div className="wrap py-14 sm:py-20">
      <Breadcrumb path="/privacy-policy" name="Privacy policy" />
      <h1 className="h-page">Privacy policy</h1>
      <div className="prose mt-8 max-w-[46rem]">
        <p>Last updated 24 December 2026. In this policy &ldquo;we&rdquo; means Kunduru Ved Applied AI Private Limited, the company that runs RealFunnel, based in Hyderabad, India.</p>
        <h2>Two kinds of data</h2>
        <p><strong>Website visitors.</strong> When you ask for a demo or write to us, we decide how your details are used, as described here.</p>
        <p><strong>Buyers in a builder&apos;s CRM.</strong> Builders use RealFunnel to manage their own enquiries. The builder decides why that data is collected. We process it for the builder, on their instructions. If you are a property buyer, please contact the builder first. We will help them answer you.</p>
        <h2>What we collect on this website</h2>
        <ul>
          <li>Details you give in the demo form: name, company, phone, email if you add it, number of projects, team size and your message.</li>
          <li>If you choose &ldquo;Continue with Google&rdquo; on our site: your name, email address and Google account ID, which Google shares with us. We don&apos;t get your password or anything else from your Google account.</li>
          <li>A WhatsApp number and email, if you leave them in the small card that offers a walkthrough. We use them only to arrange that walkthrough or a demo.</li>
          <li>What you ask the voice assistant on /ai-assistant, typed or spoken. The text is sent to Amazon Bedrock to write the answer and is not stored by us. If you speak, your browser turns speech into text; some browsers, such as Chrome, do this on their maker&apos;s servers. The avatar and its voice run on your device.</li>
          <li>Basic technical data our hosting provider records to run and protect the site, such as IP address and browser type.</li>
          <li>Visitor statistics, if analytics is switched on. These use cookies to count visits and show which pages are read.</li>
        </ul>
        <h2>How we use it</h2>
        <p>To reply to you, arrange a demo, prepare a quote, keep the site secure and improve it. We don&apos;t sell personal data.</p>
        <h2>What the CRM holds for builders</h2>
        <p>Buyer names and contact details, enquiries, WhatsApp conversations with the builder, call outcomes, site visits including pickup places, unit holds and payment status. Card and bank details are handled by the builder&apos;s payment provider, not by us.</p>
        <h2>Who helps us process data</h2>
        <p>Service providers for hosting, storage, email, messaging and AI processing, under their own security terms. For the WhatsApp assistant, some AI processing may take place outside India. Personal identifiers such as OTP, card, Aadhaar and PAN numbers are masked first.</p>
        <h2>How we protect it</h2>
        <p>Each builder organisation has its own database. Access is limited by role and phone number, files are kept in private storage, and changes are recorded in an audit log.</p>
        <h2>How long we keep it</h2>
        <p>Demo requests are kept while we are in touch and deleted when they are no longer needed, or earlier if you ask. CRM data is kept for as long as the builder has an account, then returned or deleted as agreed with them.</p>
        <h2>Your choices</h2>
        <p>You can ask to see, correct or delete your data, or withdraw consent, under India&apos;s Digital Personal Data Protection Act, 2023. Write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. To stop WhatsApp messages from a builder, reply STOP in that chat.</p>
        <h2>Changes and complaints</h2>
        <p>We&apos;ll post changes on this page with a new date. For any complaint about privacy, write to the same address and we will look into it.</p>
      </div>
    </div>
  );
}
