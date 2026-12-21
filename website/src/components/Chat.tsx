"use client";

import { useEffect, useRef, useState } from "react";
import type { Kind } from "@/lib/inventory-samples";

type Msg = { from: "buyer" | "bot"; text: string; source?: string; file?: string };
type Topic = { ask: string; reply: Msg };
type Sample = { choice: string; name: string; short: string; hello: string; topics: Topic[] };

const STOP = "Stop messaging me";
const COMMON: Topic[] = [
  { ask: "Book a site visit", reply: { from: "bot", text: "Happy to. Saturday 11:00 AM or Sunday 4:30 PM? A cab can pick you up, or you can come on your own." } },
  { ask: "Can you give me a discount?", reply: { from: "bot", text: "I can't agree prices. I've asked an advisor to message you here." } },
  { ask: STOP, reply: { from: "bot", text: "Done. You won't get any more messages from us." } },
];
const cost = (unit: string): Topic => ({
  ask: "What will it cost in total?",
  reply: { from: "bot", text: `I'll open a short cost form. Pick a ${unit} and a down payment, and you get the full cost, the EMI and the cash you need up front.` },
});

const SAMPLES: Record<Kind, Sample> = {
  apartments: {
    choice: "Apartments", name: "Lakeview Heights", short: "LH", hello: "Hello! I'm the automated assistant for Lakeview Heights, 2 and 3 BHK flats. What would you like to know?",
    topics: [
      { ask: "Is it RERA registered?", reply: { from: "bot", text: "Yes. Here is the registration certificate, so you can check the number on the TG-RERA site yourself.", source: "RERA certificate, page 1", file: "RERA certificate.pdf" } },
      { ask: "Which 3 BHK flats are open?", reply: { from: "bot", text: "There are 3 BHK flats open in both towers right now, all 1,650 sq ft. Shall I show you the floor plan?", source: "Live inventory" } },
      cost("flat"), ...COMMON,
    ],
  },
  villas: {
    choice: "Villas", name: "Palm Meadows", short: "PM", hello: "Hello! I'm the automated assistant for Palm Meadows, a gated villa community. What would you like to know?",
    topics: [
      { ask: "Can I change the interior layout?", reply: { from: "bot", text: "Yes, inside walls can be changed until the brickwork stage. The outside design stays the same for all villas.", source: "Customisation policy, page 2", file: "Customisation policy.pdf" } },
      { ask: "What sizes do you have?", reply: { from: "bot", text: "Villas come with 300 or 350 sq yd of land, and 2,800 or 3,200 sq ft built-up. Want to see which are open?", source: "Live inventory" } },
      cost("villa"), ...COMMON,
    ],
  },
  plots: {
    choice: "Plots", name: "Green Valley", short: "GV", hello: "Hello! I'm the automated assistant for Green Valley, a plotted venture. What would you like to know?",
    topics: [
      { ask: "Is the layout HMDA approved?", reply: { from: "bot", text: "Yes, the layout has HMDA approval. Here is the approval letter, so you can check it yourself.", source: "HMDA layout approval, page 1", file: "HMDA layout approval.pdf" } },
      { ask: "How many plots are available?", reply: { from: "bot", text: "27 plots are open right now, in 200 and 267 sq yd. Want to see the layout plan?", source: "Live inventory" } },
      cost("plot"), ...COMMON,
    ],
  },
};

const PICK: Msg = { from: "bot", text: "Hello! I'm the automated assistant. Which kind of home are you looking for?" };

/** Sample WhatsApp conversation: a fixed one about `kind`, or one the visitor drives. */
export function Chat({ interactive = false, kind = "apartments" }: { interactive?: boolean; kind?: Kind }) {
  const [on, setOn] = useState<Kind | null>(interactive ? null : kind);
  const sample = on && SAMPLES[on];
  const [msgs, setMsgs] = useState<Msg[]>(() => {
    if (interactive) return [PICK];
    const s = SAMPLES[kind];
    return [{ from: "bot", text: s.hello }, { from: "buyer", text: s.topics[0].ask }, s.topics[0].reply, { from: "buyer", text: COMMON[0].ask }, COMMON[0].reply];
  });
  const [used, setUsed] = useState<string[]>([]);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (interactive) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [msgs, interactive]);

  const say = (text: string, reply: Msg) => setMsgs([...msgs, { from: "buyer", text }, reply]);
  const buttons = !sample
    ? (Object.keys(SAMPLES) as Kind[]).map((k) => ({ label: SAMPLES[k].choice, go: () => { setOn(k); say(SAMPLES[k].choice, { from: "bot", text: SAMPLES[k].hello }); } }))
    : sample.topics.filter((t) => !used.includes(t.ask)).map((t) => ({ label: t.ask, go: () => { setUsed([...used, t.ask]); say(t.ask, t.reply); } }));

  return (
    <div className="mx-auto w-full max-w-[25rem] overflow-hidden rounded-[1.75rem] border-[7px] border-navy-900 bg-[#eaf1f6] text-left">
      <div className="flex items-center gap-3 bg-[#0d6b56] px-4 py-3 text-white">
        <span className="grid size-9 place-items-center rounded-full bg-white font-display text-sm font-bold text-navy">{sample ? sample.short : "RF"}</span>
        <span className="leading-tight"><b className="block text-[0.95rem]">{sample ? sample.name : "Sample builder"}</b><span className="text-[0.8rem] text-white/85">Automated assistant</span></span>
      </div>
      <div ref={list} className={`space-y-2.5 px-3 py-4 ${interactive ? "h-[21rem] overflow-y-auto" : ""}`} aria-live={interactive ? "polite" : undefined} tabIndex={interactive ? 0 : undefined}>
        {msgs.map((m, i) => (
          <div key={i} className={`msg w-fit max-w-[86%] rounded-xl px-3 py-2 text-[0.93rem] leading-snug text-navy-900 ${m.from === "buyer" ? "ml-auto rounded-tr-sm bg-[#cdf3d8]" : "rounded-tl-sm bg-white"}`}>
            {m.text}
            {m.source && <span className="mt-1.5 block text-[0.8rem] text-body">Source: {m.source}</span>}
            {m.file && <span className="mt-1.5 block rounded-md bg-frost px-2 py-1.5 text-[0.82rem] font-medium">{m.file}</span>}
          </div>
        ))}
      </div>
      {interactive && (
        <div className="flex min-h-[8.5rem] flex-wrap content-start gap-2 border-t border-black/10 bg-white p-3">
          {used.includes(STOP) ? (
            <button type="button" className="btn btn-quiet !min-h-11 w-full" onClick={() => { setMsgs([PICK]); setUsed([]); setOn(null); }}>Start the sample again</button>
          ) : (
            buttons.map((b) => (
              <button key={b.label} type="button" onClick={b.go} className="min-h-10 rounded-full border border-[#0d6b56]/40 px-3 text-[0.88rem] font-medium text-[#0b5a48] hover:bg-emerald/10">{b.label}</button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
