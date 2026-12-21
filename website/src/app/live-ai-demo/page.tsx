import { Breadcrumb, Cta, Section } from "@/components/blocks";
import { Chat } from "@/components/Chat";
import { meta } from "@/lib/site";

export const metadata = meta("/live-ai-demo", "Try the WhatsApp Bot | RealFunnel", "Tap the questions buyers ask most and see how the RealFunnel WhatsApp assistant replies about approvals, plots, cost and site visits.");

export default function Page() {
  return (
    <>
      <Breadcrumb path="/live-ai-demo" name="Try the WhatsApp bot" />
      <section className="bg-frost">
        <div className="wrap grid gap-12 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr] lg:items-center">
          <div>
            <h1 className="h-page max-w-[12ch]">Ask it what your buyers ask</h1>
            <p className="mt-6 max-w-[50ch] text-lg sm:text-xl">Tap a question and see how the assistant replies. Try asking for a discount, and try telling it to stop.</p>
            <p className="mt-6 max-w-[50ch] border-l-4 border-royal pl-4">This is a scripted sample about a made-up venture. Nothing is sent on WhatsApp. In a demo we connect the real assistant to your own project.</p>
          </div>
          <Chat interactive />
        </div>
      </section>
      <Section title="What your rep sees after this chat" lead="The buyer's questions, the unit they looked at and the visit slot they chose are on the lead, with the full conversation. The rep's first call can start from there." />
      <Cta title="Put your project behind it" text="Send one brochure and the approval papers. We'll have the assistant answering about your venture in the demo." />
    </>
  );
}
