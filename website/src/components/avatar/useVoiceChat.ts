"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TalkingHead } from "@met4citizen/talkinghead";
import { SentenceBuffer, speakable } from "@/lib/avatar/text";
import { BrowserVoice, NaturalVoice, NeuralVoice, SilentVoice, Speaker, type Voice, type VoiceGender, voiceGender } from "@/lib/avatar/voices";
import { audioSession, unlockAudio, vlog } from "@/lib/avatar/audio";

/**
 * The conversation behind both the full /ai-assistant page (3D avatar) and the "Talk to me" corner widget (video):
 * speech recognition in en-IN, the streamed Bedrock answer from /api/avatar-chat, sentence-by-sentence speech,
 * and instant interrupt. Browser-only: use it in components loaded with ssr: false.
 */

export type Status = "loading" | "ready" | "listening" | "thinking" | "speaking";
export type Turn = { role: "user" | "assistant"; content: string };
export type Natural = "unavailable" | "off" | "loading" | "on";
export type VoiceOption = { uri: string; label: string; indian: boolean };
/** system: a device voice; neural-*: the in-browser male voice (loading, ready or failed). */
const VOICE_FAILED = "The voice couldn't load on this device, so answers are shown as text.";

export type VoiceSource = { kind: "system" | "neural-loading" | "neural-ready" | "neural-failed"; pct: number };

type Recognition = {
  lang: string; interimResults: boolean; continuous: boolean;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
};
type RecognitionCtor = new () => Recognition;
const recognitionCtor = () => {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
};

export function useVoiceChat(opts: { head?: () => TalkingHead | null; startLoading?: boolean; gender?: VoiceGender; maleOnly?: boolean } = {}) {
  const getHead = useRef(opts.head ?? (() => null));
  const browserVoice = useRef<BrowserVoice | null>(null);
  const naturalVoice = useRef<NaturalVoice | null>(null);
  const useNatural = useRef(false);
  const neural = useRef<NeuralVoice | null>(null);
  const useNeural = useRef(false);
  const silent = useRef(new SilentVoice());
  const speaker = useRef<Speaker | null>(null);
  const request = useRef<AbortController | null>(null);
  const recog = useRef<Recognition | null>(null);
  const turnsRef = useRef<Turn[]>([]);
  const statusRef = useRef<Status>("ready");
  const handsFree = useRef(false);       // reopen the microphone after each spoken answer
  const replyFromVoice = useRef(false);  // the reply now playing answers a spoken question
  const spokeReply = useRef(false);      // at least one sentence of it was spoken
  const missedAuto = useRef(0);
  const listenGen = useRef(0);
  const endListening = useRef<((why: string) => void) | null>(null);
  const askRef = useRef<(q: string, byVoice?: boolean) => Promise<void>>(async () => {});

  const [status, setStatus] = useState<Status>(opts.startLoading ? "loading" : "ready");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const [canListen] = useState(() => !!recognitionCtor());
  const [voices, setVoices] = useState<VoiceOption[]>([]);
  const [voiceUri, setVoiceUri] = useState("");
  const [natural, setNatural] = useState<Natural>(() => (opts.head && NaturalVoice.supported() ? "off" : "unavailable"));
  const [naturalPct, setNaturalPct] = useState(0);
  const [voiceSource, setVoiceSource] = useState<VoiceSource>({ kind: "system", pct: 0 });
  useEffect(() => { statusRef.current = status; }, [status]);
  const gender = opts.gender ?? "female";

  const voice = useCallback((): Voice => {
    if (useNeural.current) return neural.current ?? silent.current; // never fall back to a female device voice
    return useNatural.current && naturalVoice.current ? naturalVoice.current : browserVoice.current!;
  }, []);

  /**
   * Call inside the tap that opens the assistant. Unlocks sound on iPhone and, when a male voice is required but the
   * device has none (most Android phones), starts loading the in-browser male voice.
   */
  const voiceFailed = useRef(false);
  const prepareVoice = useCallback(() => {
    unlockAudio();
    if (!opts.maleOnly || neural.current) return;
    const own = browserVoice.current?.current();
    if (own && voiceGender(own) === "male") return;
    useNeural.current = true;
    setVoiceSource({ kind: "neural-loading", pct: 0 });
    const v = new NeuralVoice((pct) => setVoiceSource({ kind: "neural-loading", pct }));
    neural.current = v;
    v.ready.then(
      () => setVoiceSource({ kind: "neural-ready", pct: 100 }),
      (e) => {
        console.warn("Male voice could not load; answers stay as text.", e);
        neural.current = null;
        setVoiceSource({ kind: "neural-failed", pct: 0 });
        voiceFailed.current = true;
        setNotice(VOICE_FAILED);
      },
    );
  }, [opts.maleOnly]);

  useEffect(() => {
    browserVoice.current = new BrowserVoice((list) => {
      setVoices(list.map((v) => ({ uri: v.voiceURI, label: `${v.name.replace(/^(Microsoft|Google)\s+/, "").replace(/\s*-\s*English.*$/, "")} (${v.lang})`, indian: /en[-_]IN/i.test(v.lang) })));
      setVoiceUri((u) => u || browserVoice.current?.current()?.voiceURI || list[0]?.voiceURI || "");
    }, gender);
    speaker.current = new Speaker({
      voice,
      head: () => getHead.current(),
      onSpeaking: () => { audioSession("playback"); spokeReply.current = true; setStatus("speaking"); },
      onIdle: () => setStatus((s) => (s === "speaking" || s === "thinking" ? "ready" : s)),
    });
    return () => {
      request.current?.abort();
      recog.current?.abort();
      speaker.current?.cancel();
    };
  }, [voice, gender]);

  const updateTurns = (next: Turn[]) => { turnsRef.current = next; setTurns(next); };

  /** Stops everything: speech, queued sentences, the pending answer, listening. */
  const bargeIn = useCallback(() => {
    request.current?.abort();
    request.current = null;
    speaker.current?.cancel();
    listenGen.current++; // a recognition that ends after this point must not send what it heard
    recog.current?.abort();
    recog.current = null;
    endListening.current = null;
    void getHead.current()?.audioCtx?.resume();
  }, []);

  const stop = useCallback(() => { handsFree.current = false; endListening.current = null; bargeIn(); setStatus("ready"); }, [bargeIn]);

  const ask = useCallback(async (question: string, byVoice = false) => {
    const q = question.trim().slice(0, 600);
    if (!q) return;
    if (!byVoice) handsFree.current = false; // typing means the visitor prefers text for now
    replyFromVoice.current = byVoice;
    spokeReply.current = false;
    bargeIn();
    unlockAudio(); // a tap on Send or a suggestion lets iPhone play the answer; after bargeIn so it isn't cancelled
    setNotice(voiceFailed.current ? VOICE_FAILED : "");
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

  askRef.current = ask;

  /**
   * Listens for one question. Safari on iPhone sometimes never ends a recognition by itself, which used to leave the
   * widget stuck on "Listening" and the microphone dead from then on, so a watchdog ends it after a pause in speech
   * and always returns to a usable state.
   */
  const listen = useCallback((how?: { auto?: boolean }) => {
    const auto = how?.auto === true;
    if (!auto && statusRef.current === "listening" && recog.current) { endListening.current?.("tap"); return; }
    if (!auto) handsFree.current = true; // the visitor used the microphone: keep the conversation going by voice
    bargeIn();
    if (!auto) unlockAudio();
    audioSession("auto"); // let the microphone work again on iPhone
    const Ctor = recognitionCtor();
    if (!Ctor) return;
    const gen = listenGen.current;
    const r = new Ctor();
    r.lang = "en-IN"; // Indian English: accents, names and places transcribe better
    r.interimResults = true;
    r.continuous = false;
    let final = "";
    let heard = "";
    let changed = Date.now();
    const opened = Date.now();
    let closing = 0;
    let finished = false;
    const finish = (why: string) => {
      if (finished) return;
      finished = true;
      clearInterval(watch);
      vlog("microphone closed:", why, `| heard="${heard.slice(0, 40)}"`);
      audioSession("playback"); // give the loudspeaker back before the answer is spoken
      if (recog.current === r) { recog.current = null; endListening.current = null; }
      try { r.abort(); } catch { /* already stopped */ }
      if (gen !== listenGen.current) return; // interrupted: the visitor typed, tapped or closed
      const q = (final || heard).trim();
      if (q) { missedAuto.current = 0; void askRef.current(q, true); }
      else {
        setStatus("ready");
        if (auto && ++missedAuto.current >= 2) { handsFree.current = false; vlog("hands-free paused: no speech twice"); }
      }
    };
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      const now = final + interim;
      if (now !== heard) { heard = now; changed = Date.now(); }
      setText(now);
    };
    r.onerror = (e) => {
      vlog("microphone error:", e.error);
      if (auto && (e.error === "not-allowed" || e.error === "service-not-allowed")) {
        // This browser only opens the microphone after a tap: stop trying on our own.
        handsFree.current = false;
        setNotice("Tap the microphone to reply.");
      } else if (e.error === "not-allowed" || e.error === "service-not-allowed") setNotice("Microphone access is blocked. Allow it in the browser, or type your question.");
      else if (e.error !== "aborted" && e.error !== "no-speech") setNotice("I couldn't hear that. Try again, or type your question.");
    };
    r.onend = () => finish("ended");
    const watch = setInterval(() => {
      const t = Date.now();
      if (closing && t - closing > 1200) return finish("no end event");         // stop() sent but Safari never answered
      if (!closing && heard && t - changed > 1600) { closing = t; try { r.stop(); } catch { finish("stop failed"); } } // a pause after speech
      if (!closing && !heard && t - opened > (auto ? 7000 : 9000)) finish("silence");
    }, 250);
    endListening.current = (why) => { if (!closing) { closing = Date.now(); try { r.stop(); } catch { finish(why); } } };
    recog.current = r;
    setStatus("listening");
    setNotice((n) => (n === "Tap the microphone to reply." ? "" : n));
    try { r.start(); vlog(auto ? "microphone opened by itself" : "microphone opened"); } catch (err) { vlog("microphone could not start:", err); finish("start failed"); }
  }, [bargeIn]);

  // Hands-free: after a spoken answer to a spoken question, open the microphone again.
  const listenRef = useRef(listen);
  listenRef.current = listen;
  useEffect(() => {
    if (status !== "ready" || !replyFromVoice.current) return;
    replyFromVoice.current = false;
    if (!handsFree.current || !spokeReply.current) return;
    const t = setTimeout(() => { if (handsFree.current && statusRef.current === "ready") listenRef.current({ auto: true }); }, 450);
    return () => clearTimeout(t);
  }, [status]);

  const selectVoice = useCallback((uri: string) => { setVoiceUri(uri); browserVoice.current?.select(uri); }, []);

  const toggleNatural = useCallback(async () => {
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
  }, [natural]);

  return {
    status, setStatus, turns, text, setText, notice, canListen, voices, voiceUri, selectVoice, prepareVoice, voiceSource,
    natural, naturalPct, toggleNatural, ask, listen, stop, busy: status === "thinking" || status === "speaking",
  };
}
