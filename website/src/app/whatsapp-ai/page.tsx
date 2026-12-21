import { Breadcrumb, Cta, Faq, PageHero, Rows, Section, Steps } from "@/components/blocks";
import { Chat } from "@/components/Chat";
import { meta } from "@/lib/site";

export const metadata = meta("/whatsapp-ai", "WhatsApp Chatbot for Real Estate | RealFunnel", "Reply to property enquiries on WhatsApp day and night, answer from your project documents and book site visits, all synced to your CRM.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/whatsapp-ai" name="WhatsApp chatbot for real estate" />
      <PageHero title="WhatsApp chatbot for real estate builders" lead="Most property buyers write on WhatsApp, often after office hours. The RealFunnel assistant replies with facts from your own project files, then books the visit or calls in a person.">
        <Chat kind="villas" />
      </PageHero>
      <div className="bg-ice"><p className="wrap py-4 font-medium text-navy">The assistant is in early access, in English. Pilot builders get it first.</p></div>
      <Section title="What happens when a buyer writes">
        <Steps items={[
          { t: "It knows the project", d: "A buyer who came from an ad or a QR code is greeted about that project. Others pick one from a list." },
          { t: "It answers with proof", d: "Approvals, facing, possession, amenities: the answer comes from your documents, with the source named." },
          { t: "It shows the full cost", d: "A short form gives the complete price, the EMI and the cash needed. No figure is made up in the chat." },
          { t: "It books or hands over", d: "The buyer picks a visit slot, or an advisor from your team takes over the same chat." },
        ]} />
      </Section>
      <Section tone="frost" title="Will it say something wrong to my buyer?" lead="It is the right question to ask. These limits are built in.">
        <Rows items={[
          { t: "Only your documents", d: "It answers from files you marked public. Agreements, receipts and KYC papers stay out of its reach." },
          { t: "Every number is checked", d: "A figure in an answer must appear in the source. If it doesn't, the answer is blocked and the buyer gets an advisor." },
          { t: "No promises", d: "It doesn't offer discounts, predict returns or give legal advice. Price talks go to your team." },
          { t: "Stop means stop", d: "When a buyer opts out, it confirms once and goes silent. The CRM marks the lead so nobody messages again." },
          { t: "Private details are hidden", d: "If a buyer types an OTP, card, Aadhaar or PAN number, it is masked before the message is saved." },
        ]} />
      </Section>
      <Section title="The whole chat is in the CRM" lead="Your rep opens the lead and sees what the buyer asked, which unit they liked and whether a visit is booked. Nobody has to ask the buyer to repeat it." />
      <Faq items={[
        { q: "Is this the official WhatsApp API?", a: "Yes. It works through Meta's WhatsApp Business Platform with your own business number." },
        { q: "Does it replace my telecallers?", a: "No. It takes the first questions and the late-night messages. Your team spends its time on buyers who are ready to visit or book." },
        { q: "Which languages does it speak?", a: "English for now. Buyers who prefer another language are passed to your team." },
      ]} />
      <Cta title="Test it with your own brochure" text="Send us one project's brochure and approvals. In the demo, ask it whatever your buyers ask you." />
    </>
  );
}
