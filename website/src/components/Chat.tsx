"use client";

import { useEffect, useRef, useState } from "react";

type Msg = { from: "buyer" | "bot"; text: string; source?: string; file?: string };
type Topic = { ask: string; reply: Msg[] };

const TOPICS: Topic[] = [
  { ask: "Is the layout HMDA approved?", reply: [{ from: "bot", text: "Yes, the layout has HMDA approval. Here is the approval letter, so you can check it yourself.", source: "HMDA layout approval, page 1", file: "HMDA layout approval.pdf" }] },
  { ask: "How many plots are available?", reply: [{ from: "bot", text: "27 plots are open right now, in 200 and 267 sq yd. Want to see the layout plan?", source: "Live inventory" }] },
  { ask: "What will it cost in total?", reply: [{ from: "bot", text: "I'll open a short cost form. Pick a plot and a down payment, and you get the full cost, the EMI and the cash you need up front." }] },
  { ask: "Book a site visit", reply: [{ from: "bot", text: "Happy to. Saturday 11:00 AM or Sunday 4:30 PM? A cab can pick you up, or you can come on your own." }] },
  { ask: "Can you give me a discount?", reply: [{ from: "bot", text: "I can't agree prices. I've asked an advisor to message you here." }] },
  { ask: "Stop messaging me", reply: [{ from: "bot", text: "Done. You won't get any more messages from us." }] },
];

const HELLO: Msg = { from: "bot", text: "Hello! I'm the automated assistant for Green Valley, a plotted venture near Shankarpally. What would you like to know?" };

export function Chat({ interactive = false }: { interactive?: boolean }) {
  const [msgs, setMsgs] = useState<Msg[]>(
    interactive ? [HELLO] : [HELLO, { from: "buyer", text: TOPICS[0].ask }, ...TOPICS[0].reply, { from: "buyer", text: TOPICS[3].ask }, ...TOPICS[3].reply],
  );
  const [used, setUsed] = useState<string[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const stopped = used.includes(TOPICS[5].ask);

  useEffect(() => {
    if (interactive) box.current?.scrollTo({ top: box.current.scrollHeight });
  }, [msgs, interactive]);

  function ask(t: Topic) {
    setUsed([...used, t.ask]);
    setMsgs([...msgs, { from: "buyer", text: t.ask }, ...t.reply]);
  }

  return (
    <div className="mx-auto w-full max-w-[25rem] overflow-hidden rounded-[1.75rem] border-[7px] border-navy-900 bg-[#eaf1f6] text-left">
      <div className="flex items-center gap-3 bg-[#0d6b56] px-4 py-3 text-white">
        <span className="grid size-9 place-items-center rounded-full bg-white font-display text-sm font-bold text-navy">GV</span>
        <span className="leading-tight"><b className="block text-[0.95rem]">Green Valley</b><span className="text-[0.8rem] text-white/85">Automated assistant</span></span>
      </div>
      <div ref={box} className={`space-y-2.5 px-3 py-4 ${interactive ? "h-[21rem] overflow-y-auto" : ""}`} aria-live={interactive ? "polite" : undefined} tabIndex={interactive ? 0 : undefined}>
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
          {stopped ? (
            <button type="button" className="btn btn-quiet !min-h-11 w-full" onClick={() => { setMsgs([HELLO]); setUsed([]); }}>Start the sample again</button>
          ) : (
            TOPICS.filter((t) => !used.includes(t.ask)).map((t) => (
              <button key={t.ask} type="button" onClick={() => ask(t)} className="min-h-10 rounded-full border border-[#0d6b56]/40 px-3 text-[0.88rem] font-medium text-[#0b5a48] hover:bg-emerald/10">{t.ask}</button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
