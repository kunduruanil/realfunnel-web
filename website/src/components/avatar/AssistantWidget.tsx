"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Square, X } from "lucide-react";
import { type Status, useVoiceChat } from "./useVoiceChat";

/**
 * "Talk to me" corner widget: a small video presenter in the bottom-right corner that opens a voice chat.
 * The presenter is two short muted loops in /public/assistant: idle.mp4 (smiling, blinking) and talk.mp4 (speaking).
 * The talking loop plays while the answer is spoken. To change the presenter, replace the files in /public/assistant
 * (portrait 4:5 for the corner card, 4:3 for the open panel), keeping their names.
 */

// Portrait clips for the small corner card, wide (4:3) clips for the open panel.
const CLIPS = {
  portrait: { idle: "/assistant/idle.mp4", talk: "/assistant/talk.mp4", poster: "/assistant/poster.jpg" },
  wide: { idle: "/assistant/idle-wide.mp4", talk: "/assistant/talk-wide.mp4", poster: "/assistant/poster-wide.jpg" },
};
const GENDER = process.env.NEXT_PUBLIC_ASSISTANT_VOICE === "female" ? "female" : "male";
const HIDDEN = "rf-assistant-hidden";
const LABEL: Record<Status, string> = { loading: "Loading", ready: "Ready", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking" };

const announce = (open: boolean) => window.dispatchEvent(new CustomEvent("rf:assistant", { detail: { open } }));

function Presenter({ speaking, className, eager, wide }: { speaking: boolean; className: string; eager?: boolean; wide?: boolean }) {
  const VIDEO = wide ? CLIPS.wide : CLIPS.portrait;
  const idle = useRef<HTMLVideoElement>(null);
  const talk = useRef<HTMLVideoElement>(null);
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (still) return;
    const [on, off] = speaking ? [talk.current, idle.current] : [idle.current, talk.current];
    off?.pause();
    void on?.play().catch(() => { /* autoplay blocked: the poster stays */ });
  }, [speaking, still]);

  return (
    <div className={`relative overflow-hidden bg-[#e9dcc8] ${className}`} aria-hidden="true">
      <video ref={idle} src={still ? undefined : VIDEO.idle} poster={VIDEO.poster} muted loop playsInline preload="auto"
        className={`absolute inset-0 size-full object-cover object-top transition-opacity duration-200 ${speaking ? "opacity-0" : "opacity-100"}`} />
      <video ref={talk} src={still ? undefined : VIDEO.talk} poster={VIDEO.poster} muted loop playsInline preload={eager ? "auto" : "none"}
        className={`absolute inset-0 size-full object-cover object-top transition-opacity duration-200 ${speaking ? "opacity-100" : "opacity-0"}`} />
    </div>
  );
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(() => { try { return !!sessionStorage.getItem(HIDDEN); } catch { return false; } });
  const chat = useVoiceChat({ gender: GENDER });
  const { status, turns, text, setText, notice, canListen, ask, listen, stop, busy, voices, voiceUri, selectVoice } = chat;
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [turns]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  });

  function start() {
    setOpen(true);
    announce(true);
    if (canListen) listen(); // the click is the visitor's go-ahead for the microphone
    else setTimeout(() => input.current?.focus(), 50);
  }
  function close() {
    stop();
    setOpen(false);
    announce(false);
  }
  function hide() {
    try { sessionStorage.setItem(HIDDEN, "1"); } catch { /* ignore */ }
    setHidden(true);
  }

  if (hidden) return null;

  if (!open) {
    return (
      <div className="fixed bottom-3 right-3 z-40 flex flex-col items-center sm:bottom-5 sm:right-5">
        <div className="group relative">
          <button type="button" onClick={start} aria-label="Talk to RealFunnel's AI assistant" className="block overflow-hidden rounded-2xl shadow-[0_18px_40px_-18px_rgb(11_43_91/0.7)] ring-1 ring-black/10 focus-visible:outline-3 focus-visible:outline-royal">
            <Presenter speaking={false} className="h-[7.5rem] w-24 sm:h-[9.5rem] sm:w-[7.5rem]" />
          </button>
          <button type="button" onClick={hide} aria-label="Hide the assistant" className="absolute -right-2 -top-2 grid size-7 place-items-center rounded-full bg-white text-navy shadow ring-1 ring-line sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
            <X className="size-3.5" />
          </button>
        </div>
        <button type="button" onClick={start} className="relative z-10 -mt-5 flex items-center gap-2 rounded-full border-2 border-emerald/60 bg-white px-4 py-2 text-[0.95rem] font-bold text-navy shadow-[0_10px_24px_-12px_rgb(11_43_91/0.6)] hover:border-emerald">
          <Mic className="size-4 text-emerald-700" aria-hidden="true" />Talk to me
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="RealFunnel AI assistant"
      className="fixed inset-x-3 bottom-3 z-50 flex max-h-[calc(100dvh-1.5rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-20px_rgb(11_43_91/0.6)] ring-1 ring-line sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[22rem]"
    >
      <div className="relative shrink-0">
        <Presenter speaking={status === "speaking"} eager wide className="aspect-[4/3] w-full max-h-[40dvh]" />
        <p role="status" aria-live="polite" className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-sm font-semibold text-navy shadow-sm">{LABEL[status]}</p>
        <button type="button" onClick={close} aria-label="Close the assistant" className="absolute right-2 top-2 grid size-9 place-items-center rounded-full bg-white/95 text-navy shadow-sm hover:bg-white">
          <X className="size-4" />
        </button>
      </div>

      <div ref={log} className="min-h-[5rem] flex-1 space-y-2.5 overflow-y-auto px-4 py-3" aria-live="polite" aria-label="Conversation">
        {turns.length === 0 && (
          <p className="text-[0.95rem] text-body">
            {status === "listening" ? "I'm listening. Ask me about leads, unit holds, site visits or a pilot." : "Hello! Ask me about leads, unit holds, site visits or how a pilot works."}
          </p>
        )}
        {turns.map((t, i) => (
          <p key={i} className={t.role === "user" ? "ml-auto max-w-[85%] rounded-lg bg-royal px-3 py-1.5 text-[0.95rem] text-white" : "max-w-[92%] rounded-lg bg-frost px-3 py-1.5 text-[0.95rem] text-navy"}>
            {t.content || <span className="text-[#33445c]">…</span>}
          </p>
        ))}
      </div>

      <div className="shrink-0 border-t border-line p-3">
        {notice && <p role="alert" className="mb-2 text-sm font-medium text-[#b42318]">{notice}</p>}
        <form onSubmit={(e) => { e.preventDefault(); void ask(text); }} className="flex items-center gap-2">
          {canListen && (
            <button
              type="button" onClick={listen}
              aria-label={status === "listening" ? "Stop listening" : busy ? "Interrupt and speak" : "Speak"}
              className={`grid size-11 shrink-0 place-items-center rounded-full text-white ${status === "listening" ? "bg-[#e11d48]" : "bg-royal hover:bg-royal-700"}`}
            >
              {status === "listening" ? <MicOff className="size-5" /> : <Mic className="size-5" />}
            </button>
          )}
          <label htmlFor="assistant-q" className="sr-only">Your question</label>
          <input
            ref={input} id="assistant-q" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} autoComplete="off"
            placeholder={status === "listening" ? "Listening…" : "Type a question"}
            className="min-w-0 flex-1 rounded-md border border-[#aebfd3] px-3 py-2.5 text-base text-navy focus:border-royal focus:outline-2 focus:outline-royal"
          />
          {busy ? (
            <button key="stop" type="button" onClick={stop} aria-label="Stop" className="grid size-11 shrink-0 place-items-center rounded-md border border-[#b9cbe0] text-navy hover:border-navy"><Square className="size-4" /></button>
          ) : (
            <button key="send" type="submit" disabled={!text.trim()} aria-label="Send" className="grid size-11 shrink-0 place-items-center rounded-md bg-navy text-white disabled:opacity-40"><Send className="size-4" /></button>
          )}
        </form>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[0.75rem] leading-snug text-[#33445c]">
          <p>AI assistant, can make mistakes. <Link href="/contact-quote" className="underline" onClick={close}>Book a demo</Link> for your project.</p>
          {voices.length > 1 && (
            <label className="flex items-center gap-1.5 font-medium text-navy">
              Voice
              <select value={voiceUri} onChange={(e) => selectVoice(e.target.value)} className="max-w-[9.5rem] rounded border border-[#aebfd3] bg-white px-1.5 py-0.5 text-[0.75rem]">
                {voices.map((v) => <option key={v.uri} value={v.uri}>{v.label}</option>)}
              </select>
            </label>
          )}
        </div>
      </div>
    </section>
  );
}
