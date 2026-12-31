"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Send, Square, X } from "lucide-react";
import { type Status, useVoiceChat } from "./useVoiceChat";

/**
 * "Talk to me" corner widget: the presenter's head and shoulders float over the page, with no box around them,
 * and open a voice chat. The clips in /public/assistant hold the picture in the top half and a cut-out mask in the
 * bottom half (made by scripts/avatar/cutout-presenter.py); WebGL combines them into a transparent image, which works
 * in every browser. Without WebGL, or with reduced motion, a still transparent picture is shown.
 * The voice is always male (Rishi first; see BrowserVoice), to match the presenter.
 */

const CLIPS = { idle: "/assistant/idle-alpha.mp4", talk: "/assistant/talk-alpha.mp4", still: "/assistant/poster-alpha.webp" };
const HIDDEN = "rf-assistant-hidden";
const LABEL: Record<Status, string> = { loading: "Loading", ready: "Ready", listening: "Listening…", thinking: "Thinking…", speaking: "Speaking" };
const announce = (open: boolean) => window.dispatchEvent(new CustomEvent("rf:assistant", { detail: { open } }));

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = vec2((p.x+1.)/2., (1.-p.y)/2.); gl_Position = vec4(p,0.,1.); }`;
// Top half of each frame is the picture, bottom half the mask. Output is premultiplied for clean edges.
const FRAG = `precision mediump float; varying vec2 uv; uniform sampler2D t;
void main(){ vec3 c = texture2D(t, vec2(uv.x, uv.y*.5)).rgb; float a = texture2D(t, vec2(uv.x, .5+uv.y*.5)).r;
a = smoothstep(.08, .92, a); gl_FragColor = vec4(c*a, a); }`;

function makeVideo(src: string) {
  const v = document.createElement("video");
  Object.assign(v, { src, muted: true, loop: true, playsInline: true, preload: "auto" });
  v.setAttribute("playsinline", "");
  v.setAttribute("aria-hidden", "true");
  v.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0";
  document.body.appendChild(v); // iOS only decodes videos that are in the page
  return v;
}

/** Head and shoulders with a transparent background, switching between the idle and talking loops. */
function Presenter({ speaking, className }: { speaking: boolean; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const speakingRef = useRef(speaking);
  const [still, setStill] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => { speakingRef.current = speaking; }, [speaking]);

  useEffect(() => {
    if (still || !canvas.current) return;
    const gl = canvas.current.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    const fail = () => { setTimeout(() => setStill(true), 0); };
    if (!gl) { fail(); return; }
    const shader = (type: number, code: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, code); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { fail(); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

    const idle = makeVideo(CLIPS.idle);
    const talk = makeVideo(CLIPS.talk);
    void idle.play().catch(() => {});
    let shown: HTMLVideoElement | null = null;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const want = speakingRef.current ? talk : idle;
      if (want !== shown) {
        if (want.paused) void want.play().catch(() => {});
        if (want.readyState >= 2) { (want === talk ? idle : talk).pause(); shown = want; }
      }
      const v = shown ?? (idle.readyState >= 2 ? idle : null);
      if (!v) return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    draw();
    return () => { cancelAnimationFrame(raf); idle.remove(); talk.remove(); };
  }, [still]);

  const look = `object-cover object-top drop-shadow-[0_14px_18px_rgb(11_43_91/0.28)] ${className}`;
  return still ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={CLIPS.still} alt="" aria-hidden="true" className={look} />
  ) : (
    <canvas ref={canvas} width={400} height={300} aria-hidden="true" className={look} />
  );
}

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(() => { try { return !!sessionStorage.getItem(HIDDEN); } catch { return false; } });
  const { status, turns, text, setText, notice, canListen, ask, listen, stop, busy, prepareVoice, voiceSource } = useVoiceChat({ gender: "male", maleOnly: true });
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
    prepareVoice(); // inside the tap: unlocks sound on iPhone, starts the male voice where the phone has none
    setOpen(true);
    announce(true);
    if (canListen) listen(); // the click is the visitor's go-ahead for the microphone
    else setTimeout(() => input.current?.focus(), 50);
  }
  function close() { stop(); setOpen(false); announce(false); }
  function hide() {
    try { sessionStorage.setItem(HIDDEN, "1"); } catch { /* ignore */ }
    setHidden(true);
  }

  if (hidden) return null;

  if (!open) {
    return (
      <div className="group fixed bottom-3 right-3 z-40 flex flex-col items-center sm:bottom-5 sm:right-5">
        <button type="button" onClick={start} aria-label="Talk to RealFunnel's AI assistant" className="block rounded-xl focus-visible:outline-3 focus-visible:outline-royal">
          <Presenter speaking={false} className="h-[6.5rem] w-[7.5rem] sm:h-[8.5rem] sm:w-[10rem]" />
        </button>
        <button type="button" onClick={hide} aria-label="Hide the assistant" className="absolute right-0 top-0 grid size-7 place-items-center rounded-full bg-white text-navy shadow ring-1 ring-line sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100">
          <X className="size-3.5" />
        </button>
        <button type="button" onClick={start} className="relative z-10 -mt-3 flex items-center gap-2 rounded-full border-2 border-emerald/60 bg-white px-4 py-2 text-[0.95rem] font-bold text-navy shadow-[0_10px_24px_-12px_rgb(11_43_91/0.6)] hover:border-emerald">
          <Mic className="size-4 text-emerald-700" aria-hidden="true" />Talk to me
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="RealFunnel AI assistant"
      className="fixed inset-x-3 bottom-3 z-50 flex max-h-[calc(100dvh-1.5rem)] flex-col sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-[22rem]"
    >
      {/* The presenter stands on top of the chat card, with the page showing around him. */}
      <div className="flex shrink-0 justify-center">
        <Presenter speaking={status === "speaking"} className="h-[min(15rem,28dvh)] w-[min(20rem,37dvh)]" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_60px_-20px_rgb(11_43_91/0.6)] ring-1 ring-line">
        <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-1.5">
          <p role="status" aria-live="polite" className="flex items-center gap-2 text-sm font-semibold text-navy">
            <span className={`size-2 rounded-full ${status === "listening" ? "animate-pulse bg-[#e11d48]" : status === "ready" ? "bg-emerald" : "bg-royal"}`} aria-hidden="true" />
            {LABEL[status]}
            {voiceSource.kind === "neural-loading" && (
              <span className="font-normal text-[#33445c]">· getting the voice ready {voiceSource.pct}%</span>
            )}
          </p>
          <button type="button" onClick={close} aria-label="Close the assistant" className="-mr-2 grid size-9 place-items-center rounded-full text-navy hover:bg-frost">
            <X className="size-4" />
          </button>
        </div>

        <div ref={log} className="min-h-[4.5rem] flex-1 space-y-2.5 overflow-y-auto px-4 py-3" aria-live="polite" aria-label="Conversation">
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
                type="button" onClick={() => listen()}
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
          <p className="mt-2 text-[0.75rem] leading-snug text-[#33445c]">
            AI assistant, can make mistakes. <Link href="/contact-quote" className="underline" onClick={close}>Book a demo</Link> for your project.
          </p>
        </div>
      </div>
    </section>
  );
}
