"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Square } from "lucide-react";
import type { TalkingHead } from "@met4citizen/talkinghead";
import { type Status, useVoiceChat } from "./useVoiceChat";

/**
 * Talking avatar for the website. Everything visual and audible happens in the visitor's browser:
 * - avatar and lip-sync: TalkingHead (three.js) with the CC0 MPFB avatar in /public/avatars
 * - speech to text: the browser's SpeechRecognition, with a text box for browsers without it
 * - text to speech: the browser's voice, or the Kokoro neural voice on WebGPU devices when switched on
 * The server only streams text from Amazon Bedrock (/api/avatar-chat).
 */

const LABEL: Record<Status, string> = { loading: "Loading", ready: "Ready", listening: "Listening", thinking: "Thinking", speaking: "Speaking" };
const DOT: Record<Status, string> = { loading: "bg-[#9fb6d1]", ready: "bg-emerald", listening: "bg-[#e11d48] animate-pulse", thinking: "bg-royal animate-pulse", speaking: "bg-royal" };

// To use another avatar, put its .glb in public/avatars/ and set NEXT_PUBLIC_AVATAR_URL (and NEXT_PUBLIC_AVATAR_BODY=M for a male body).
const AVATAR_URL = process.env.NEXT_PUBLIC_AVATAR_URL || "/avatars/mpfb.glb";
const AVATAR_BODY = process.env.NEXT_PUBLIC_AVATAR_BODY === "M" ? "M" : "F";

export default function AvatarChat() {
  const stage = useRef<HTMLDivElement>(null);
  const head = useRef<TalkingHead | null>(null);
  const log = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const chat = useVoiceChat({ head: () => head.current, startLoading: true, gender: AVATAR_BODY === "M" ? "male" : "female" });
  const { status, setStatus, turns, text, setText, notice, canListen, voices, voiceUri, selectVoice, natural, naturalPct, toggleNatural, ask, listen, stop, busy } = chat;

  // Load the 3D avatar once.
  useEffect(() => {
    let disposed = false;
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
      head.current?.stop();
    };
  }, [setStatus]);

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [turns]);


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
              <p className="font-display text-xl font-bold tracking-tight text-navy">Hi! I&apos;m RealFunnel&apos;s AI assistant.</p>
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
                onClick={() => listen()}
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
              <button key="stop" type="button" onClick={stop} aria-label="Stop" className="grid size-12 shrink-0 place-items-center rounded-md border border-[#b9cbe0] text-navy hover:border-navy">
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
              This is an AI assistant and can make mistakes. For details on your project, book a demo.
              {voices.length > 0 && !voices.some((v) => v.indian) && " This device has no Indian English voice, so it uses the closest English one."}
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {voices.length > 0 && natural !== "on" && (
                <label className="flex items-center gap-2 font-medium text-navy">
                  Voice
                  <select
                    value={voiceUri}
                    onChange={(e) => selectVoice(e.target.value)}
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
