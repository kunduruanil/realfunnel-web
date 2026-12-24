import type { Metadata } from "next";
import { AvatarLoader } from "@/components/avatar/AvatarLoader";
import { meta } from "@/lib/site";

export const metadata: Metadata = {
  ...meta("/ai-assistant", "Talk to RealFunnel's AI Assistant | RealFunnel", "Ask RealFunnel's voice assistant about leads, site visits and unit holds. Speak or type; answers come in a few seconds."),
  // Kept out of search results until it has been tested with the live Bedrock key.
  robots: { index: false, follow: true },
};

export default function Page() {
  return (
    <section className="bg-frost">
      <div className="wrap py-12 sm:py-16">
        <h1 className="h-page max-w-[18ch]">Talk to our AI assistant</h1>
        <p className="mt-5 max-w-[60ch] text-lg">Ask about leads, inventory, site visits or how a pilot works. Speak with the microphone or type. Tap the microphone again at any time to interrupt.</p>
        <div className="mt-10"><AvatarLoader /></div>
      </div>
    </section>
  );
}
