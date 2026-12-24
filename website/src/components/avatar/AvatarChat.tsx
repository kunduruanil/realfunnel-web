"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Square } from "lucide-react";
import type { TalkingHead } from "@met4citizen/talkinghead";
import { SentenceBuffer, speakable } from "@/lib/avatar/text";
import { BrowserVoice, NaturalVoice, Speaker, type Voice } from "@/lib/avatar/voices";

/**
 * Talking avatar for the website. Everything visual and audible happens in the visitor's browser:
 * - avatar and lip-sync: TalkingHead (three.js) with the CC0 MPFB avatar in /public/avatars
 * - speech to text: the browser's SpeechRecognition, with a text box for browsers without it
 * - text to speech: the browser's voice, or the Kokoro neural voice on WebGPU devices when switched on
 * The server only streams text from Amazon Bedrock (/api/avatar-chat).
 */

type Status = "loading" | "ready" | "listening" | "thinking" | "speaking";
type Turn = { role: "user" | "assistant"; content: string };
type Natural = "unavailable" | "off" | "loading" | "on";

// To use another avatar, put its .glb in public/avatars/ and set NEXT_PUBLIC_AVATAR_URL (and NEXT_PUBLIC_AVATAR_BODY=M for a male body).
const AVATAR_URL = process.env.NEXT_PUBLIC_AVATAR_URL || "/avatars/mpfb.glb";
const AVATAR_BODY = process.env.NEXT_PUBLIC_AVATAR_BODY === "M" ? "M" : "F";
const LABEL: Record<Status, string> = { loading: "Loading", ready: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
const DOT: Record<Status, string> = { loading: "bg-[#9fb6d1]", ready: "bg-emerald", listening: "bg-[#e11d48] animate-pulse", thinking: "bg-royal animate-pulse", speaking: "bg-royal" };

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
type RecognitionCtor = new () => Recognition;

export default function AvatarChat() {
  const stage = useRef<HTMLDivElement>(null);
  const head = useRef<TalkingHead | null>(null);
  const browserVoice = useRef<BrowserVoice | null>(null);
  const naturalVoice = useRef<NaturalVoice | null>(null);
  const useNatural = useRef(false);
  const speaker = useRef<Speaker | null>(null);
  const request = useRef<AbortController | null>(null);
  const recog = useRef<Recognition | null>(null);
  const turnsRef = useRef<Turn[]>([]);
  const log = useRef<HTMLDivElement>(null);

  const [status, setStatus] = useState<Status>("loading");
  const [progress, setProgress] = useState(0);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  // This component only ever renders in the browser (ssr: false), so window is available here.
  const [canListen] = useState(() => {
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    return !!(w.SpeechRecognition || w.webkitSpeechRecognition);
  });
  const [voices, setVoices] = useState<{ uri: string; label: string; indian: boolean }[]>([]);
  const [voiceUri, setVoiceUri] = useState("");
  const [natural, setNatural] = useState<Natural>(() => (NaturalVoice.supported() ? "off" : "unavailable"));
  const [naturalPct, setNaturalPct] = useState(0);

  const voice = useCallback((): Voice => (useNatural.current && naturalVoice.current ? naturalVoice.current : browserVoice.current!), []);

  // Load the avatar, voices and speech recognition once.
  useEffect(() => {
    let disposed = false;
    browserVoice.current = new BrowserVoice((list) => {
      setVoices(list.map((v) => ({ uri: v.voiceURI, label: `${v.name.replace(/^(Microsoft|Google)\s+/, "").replace(/\s*-\s*English.*$/, "")} (${v.lang})`, indian: /en[-_]IN/i.test(v.lang) })));
      setVoiceUri((u) => u || browserVoice.current?.current()?.voiceURI || list[0]?.voiceURI || "");
    });
    speaker.current = new Speaker({
      voice,
      head: () => head.current,
      onSpeaking: () => setStatus("speaking"),
      onIdle: () => setStatus((s) => (s === "speaking" || s === "thinking" ? "ready" : s)),
    });
    (async () => {
      try {
        const [{ TalkingHead }, { LipsyncEn }] = await Promise.all([
          import("@met4citizen/talkinghead"),
          import("@met4citizen/talkinghead/modules/lipsync-en.mjs"),
        ]);
        if (disposed || !stage.current) return;
        const h = new TalkingHead(stage.current, {
          ttsEndpoint: "",
          lipsyncModules: [], // loaded by hand below, so the bundler never sees a dynamic import
          lipsyncLang: "en",
          cameraView: "upper",
          cameraRotateEnable: false,
          modelFPS: 30,
          modelPixelRatio: Math.min(window.devicePixelRatio || 1, 2),
          avatarIdleEyeContact: 0.6,
          avatarSpeakingEyeContact: 0.8,
          lightAmbientIntensity: 1.7,
          lightDirectIntensity: 22,
        });
        h.lipsync = { en: new LipsyncEn() };
        await h.showAvatar({ url: AVATAR_URL, body: AVATAR_BODY, avatarMood: "happy", lipsyncLang: "en" }, (e) => {
          if (e.lengthComputable) setProgress(Math.round((e.loaded / e.total) * 100));
        });
        if (disposed) return h.stop();
        head.current = h;
      } catch (e) {
        console.warn("Avatar could not load; voice and text still work.", e);
        setAvatarFailed(true);
      }
      if (!disposed) setStatus("ready");
    })();

    const visibility = () => { if (document.hidden) head.current?.stop(); else head.current?.start(); };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", visibility);
      request.current?.abort();
      recog.current?.abort();
      speaker.current?.cancel();
      head.current?.stop();
    };
  }, [voice]);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [turns]);

  const updateTurns = (next: Turn[]) => { turnsRef.current = next; setTurns(next); };

  /** Stops everything the avatar is doing: speech, queued sentences, the pending answer, listening. */
  const bargeIn = useCallback(() => {
    request.current?.abort();
    request.current = null;
    speaker.current?.cancel();
    recog.current?.abort();
    recog.current = null;
    void head.current?.audioCtx?.resume();
  }, []);

  const ask = useCallback(async (question: string) => {
    const q = question.trim().slice(0, 600);
    if (!q) return;
    bargeIn();
    setNotice("");
    setText("");
    const history = [...turnsRef.current, { role: "user" as const, content: q }];
    updateTurns([...history, { role: "assistant", content: "" }]);
    setStatus("thinking");

    const ctrl = new AbortController();
    request.current = ctrl;
    const sentences = new SentenceBuffer();
    let answer = "";
    const show = () => updateTurns([...history, { role: "assistant", content: answer }]);
    const say = (list: string[]) => list.map(speakable).filter(Boolean).forEach((s) => speaker.current?.say(s));
    speaker.current?.begin();

    try {
      const res = await fetch("/api/avatar-chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: history.slice(-12) }),
        signal: ctrl.signal,
      });
      if (!res.ok || !res.body) {
        const msg = (await res.json().catch(() => null))?.error ?? "Sorry, I can't answer right now.";
        answer = msg;
        show();
        say([msg]);
        speaker.current?.end();
        return;
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        const events = buf.split("\n\n");
        buf = events.pop() ?? "";
        for (const ev of events) {
          const name = /^event: (.+)$/m.exec(ev)?.[1];
          const data = /^data: (.*)$/m.exec(ev)?.[1];
          if (!data) continue;
          const body = JSON.parse(data);
          if (name === "error") { answer += (answer ? " " : "") + body.message; show(); say([body.message]); }
          else if (!name && typeof body.t === "string") {
            answer += body.t;
            show();
            say(sentences.push(body.t));
          }
        }
      }
      say(sentences.flush());
      speaker.current?.end();
    } catch {
      if (ctrl.signal.aborted) return; // the visitor interrupted
      answer ||= "The connection dropped. Please ask again.";
      show();
      speaker.current?.end();
    } finally {
      if (request.current === ctrl) request.current = null;
      if (!answer.trim()) updateTurns(history);
    }
  }, [bargeIn]);

  const listen = useCallback(() => {
    if (status === "listening") { recog.current?.stop(); return; }
    bargeIn();
    const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-IN";
    r.interimResults = true;
    r.continuous = false;
    let final = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      setText(final + interim);
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") setNotice("Microphone access is blocked. Allow it in the browser, or type your question.");
      else if (e.error !== "aborted" && e.error !== "no-speech") setNotice("I couldn't hear that. Try again, or type your question.");
    };
    r.onend = () => {
      if (recog.current !== r) return;
      recog.current = null;
      if (final.trim()) void ask(final);
      else setStatus("ready");
    };
    recog.current = r;
    setStatus("listening");
    try { r.start(); } catch { setStatus("ready"); }
  }, [ask, bargeIn, status]);

  async function toggleNatural() {
    if (natural === "on") { useNatural.current = false; setNatural("off"); return; }
    if (natural !== "off") return;
    if (naturalVoice.current) { useNatural.current = true; setNatural("on"); return; }
    setNatural("loading");
    try {
      naturalVoice.current = await NaturalVoice.load(setNaturalPct);
      useNatural.current = true;
      setNatural("on");
    } catch (e) {
      console.warn("Natural voice unavailable, using the browser voice.", e);
      setNatural("unavailable");
      setNotice("The natural voice couldn't start on this device, so I'll keep using the browser voice.");
    }
  }

  const busy = status === "thinking" || status === "speaking";

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative aspect-[4/5] max-h-[38rem] w-full min-w-0 overflow-hidden rounded-lg bg-gradient-to-b from-ice to-frost ring-1 ring-line">
        <div ref={stage} className="absolute inset-0" aria-hidden="true" />
        {status === "loading" && (
          <div className="absolute inset-0 grid place-items-center text-navy">
            <p className="text-sm font-semibold">Loading the avatar{progress ? ` ${progress}%` : ""}</p>
          </div>
        )}
        {avatarFailed && (
          <div className="absolute inset-0 grid place-items-center p-8 text-center text-navy">
            <p className="max-w-[26ch] text-sm">This browser can&apos;t show the 3D avatar, but you can still talk or type below.</p>
          </div>
        )}
        <p role="status" aria-live="polite" className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-sm font-semibold text-navy shadow-sm">
          <span className={`size-2.5 rounded-full ${DOT[status]}`} aria-hidden="true" />{LABEL[status]}
        </p>
      </div>

      <div className="flex min-h-[26rem] min-w-0 flex-col rounded-lg bg-white ring-1 ring-line">
        <div ref={log} className="flex-1 space-y-3 overflow-y-auto p-5" aria-live="polite" aria-label="Conversation">
          {turns.length === 0 && (
            <div className="text-body">
              <p className="font-display text-xl font-bold tracking-tight text-navy">Hi, I&apos;m Asha.</p>
              <p className="mt-1.5">Ask me how RealFunnel handles leads, site visits or unit holds. Tap the microphone and speak, or type below.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {["What does RealFunnel do?", "How do unit holds work?", "Can my reps work from the phone?"].map((s) => (
                  <button key={s} type="button" disabled={status === "loading"} onClick={() => void ask(s)} className="rounded-full border border-[#b9cbe0] px-3.5 py-1.5 text-sm font-medium text-navy hover:border-navy disabled:opacity-50">{s}</button>
                ))}
              </div>
            </div>
          )}
          {turns.map((t, i) => (
            <p key={i} className={t.role === "user" ? "ml-auto max-w-[85%] rounded-lg bg-royal px-3.5 py-2 text-white" : "max-w-[90%] rounded-lg bg-frost px-3.5 py-2 text-navy"}>
              {t.content || <span className="text-[#33445c]">…</span>}
            </p>
          ))}
        </div>

        <div className="border-t border-line p-4">
          {notice && <p role="alert" className="mb-3 text-sm font-medium text-[#b42318]">{notice}</p>}
          <form onSubmit={(e) => { e.preventDefault(); void ask(text); }} className="flex items-center gap-2">
            {canListen && (
              <button
                type="button"
                onClick={listen}
                disabled={status === "loading"}
                aria-label={status === "listening" ? "Stop listening" : busy ? "Interrupt and speak" : "Speak"}
                className={`grid size-12 shrink-0 place-items-center rounded-full text-white disabled:opacity-50 ${status === "listening" ? "bg-[#e11d48]" : "bg-royal hover:bg-royal-700"}`}
              >
                {status === "listening" ? <MicOff className="size-5" /> : <Mic className="size-5" />}
              </button>
            )}
            <label htmlFor="avatar-q" className="sr-only">Your question</label>
            <input
              id="avatar-q"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={600}
              autoComplete="off"
              placeholder={status === "listening" ? "Listening…" : canListen ? "Speak, or type a question" : "Type a question"}
              className="min-w-0 flex-1 rounded-md border border-[#aebfd3] px-3.5 py-3 text-base text-navy focus:border-royal focus:outline-2 focus:outline-royal"
            />
            {busy ? (
              <button key="stop" type="button" onClick={() => { bargeIn(); setStatus("ready"); }} aria-label="Stop" className="grid size-12 shrink-0 place-items-center rounded-md border border-[#b9cbe0] text-navy hover:border-navy">
                <Square className="size-4" />
              </button>
            ) : (
              <button key="send" type="submit" disabled={!text.trim() || status === "loading"} aria-label="Send" className="grid size-12 shrink-0 place-items-center rounded-md bg-navy text-white disabled:opacity-40">
                <Send className="size-4" />
              </button>
            )}
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-[0.8rem] leading-snug text-[#33445c]">
            <p>
              Asha is an AI assistant and can make mistakes. For details on your project, book a demo.
              {voices.length > 0 && !voices.some((v) => v.indian) && " This device has no Indian English voice, so Asha uses the closest English one."}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {voices.length > 0 && natural !== "on" && (
                <label className="flex items-center gap-2 font-medium text-navy">
                  Voice
                  <select
                    value={voiceUri}
                    onChange={(e) => { setVoiceUri(e.target.value); browserVoice.current?.select(e.target.value); }}
                    className="max-w-[13rem] rounded-md border border-[#aebfd3] bg-white px-2 py-1 text-[0.8rem] text-navy"
                  >
                    {voices.map((v) => <option key={v.uri} value={v.uri}>{v.label}</option>)}
                  </select>
                </label>
              )}
              {natural !== "unavailable" && (
                <label className="flex cursor-pointer items-center gap-2 font-medium text-navy">
                  <input type="checkbox" checked={natural === "on"} disabled={natural === "loading"} onChange={() => void toggleNatural()} className="size-4 accent-royal" />
                  {natural === "loading" ? `Natural voice: downloading ${naturalPct}%` : "Natural voice (US accent, one-time download)"}
                </label>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
