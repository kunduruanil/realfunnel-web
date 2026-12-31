import type { TalkingHead } from "@met4citizen/talkinghead";
import { wordTimeline } from "./text";
import { audioSession, playWav, stopAudio, vlog } from "./audio";

/** One way of turning a sentence into sound. speak() resolves when the sentence has finished or was cancelled. */
export interface Voice {
  prepare?(text: string): void;
  speak(text: string, head: TalkingHead | null, cancelled: () => boolean): Promise<void>;
  cancel(): void;
}

const sleep = (ms: number, cancelled: () => boolean) =>
  new Promise<void>((resolve) => {
    const end = Date.now() + ms;
    const tick = () => (cancelled() || Date.now() >= end ? resolve() : setTimeout(tick, 80));
    tick();
  });

export type VoiceGender = "female" | "male";

// Known voice names on common devices. Earlier names in each list sound better (natural or neural voices first).
// Edge/Windows: Prabhat, Neerja (en-IN natural); Ravi, Heera (en-IN). Apple: Rishi, Veena (en-IN). Chrome: "Google UK English Male".
const MALE = ["rishi", "prabhat", "ravi", "kunal", "aarav", "ryan", "thomas", "uk english male", "daniel", "arthur", "oliver", "andrew", "brian", "guy", "christopher", "eric", "davis", "aaron", "tom", "male"];
// Apple's novelty voices, never used.
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandpa|grandma|rocko|shelley|eddy|flo|reed|sandy/i;
const FEMALE = ["neerja", "heera", "veena", "isha", "raveena", "aditi", "kajal", "swara", "aria", "jenny", "sonia", "libby", "samantha", "karen", "moira", "tessa", "serena", "kate", "uk english female", "us english", "zira", "hazel", "susan", "female"];

function find(list: string[], name: string) {
  const n = name.toLowerCase();
  const i = list.findIndex((k) => new RegExp(`\\b${k}\\b`).test(n)); // whole words: "male" must not match "female"
  return i < 0 ? null : i;
}

/** Whether a voice name is known to be male, female, or unknown. */
export function voiceGender(v: SpeechSynthesisVoice): VoiceGender | null {
  return find(MALE, v.name) !== null ? "male" : find(FEMALE, v.name) !== null ? "female" : null;
}

/**
 * Order: the wanted gender first, then Indian English, then natural/online quality. A voice of the other gender
 * comes last, so it is used only when the device has nothing else.
 */
function rank(v: SpeechSynthesisVoice, gender: VoiceGender = "female") {
  const lang = v.lang.replace("_", "-").toLowerCase();
  if (!lang.startsWith("en") || NOVELTY.test(v.name)) return -1;
  const g = voiceGender(v);
  // A male presenter never gets a female voice. A voice of unknown gender is a last resort (lower pitch, see speak()).
  if (gender === "male" && g === "female") return -1;
  const list = gender === "male" ? MALE : FEMALE;
  let score = g === gender ? 300 - (find(list, v.name) ?? 0) * 5 : g === null ? 150 : 10;
  score += lang === "en-in" ? 60 : lang === "en-gb" ? 20 : 10;
  if (/natural|online|neural|premium|enhanced/i.test(v.name)) score += 25;
  return score;
}

/** The browser's own speech (window.speechSynthesis). Works everywhere, starts instantly, costs nothing. */
export class BrowserVoice implements Voice {
  private voice: SpeechSynthesisVoice | null = null;
  private chosen: string | null = null;

  constructor(private onVoices?: (voices: SpeechSynthesisVoice[]) => void, private gender: VoiceGender = "female") {
    const load = () => {
      const list = this.list();
      this.voice = list.find((v) => v.voiceURI === this.chosen) ?? list[0] ?? null;
      this.onVoices?.(list);
    };
    load();
    speechSynthesis.addEventListener?.("voiceschanged", load);
  }

  /** English voices on this device, best Indian English voice first. */
  list() {
    return speechSynthesis.getVoices().filter((v) => rank(v, this.gender) > 0).sort((a, b) => rank(b, this.gender) - rank(a, this.gender));
  }

  current() { return this.voice; }

  select(voiceURI: string) {
    this.chosen = voiceURI;
    this.voice = this.list().find((v) => v.voiceURI === voiceURI) ?? this.voice;
  }

  speak(text: string, head: TalkingHead | null, cancelled: () => boolean) {
    return new Promise<void>((resolve) => {
      if (cancelled()) return resolve();
      const synth = speechSynthesis;
      const state: { finished: boolean; started: boolean; tries: number; t0: number; current?: SpeechSynthesisUtterance; guard?: ReturnType<typeof setInterval>; retry?: ReturnType<typeof setTimeout> } =
        { finished: false, started: false, tries: 0, t0: Date.now() };
      const done = () => {
        if (state.finished) return;
        state.finished = true;
        clearInterval(state.guard);
        clearTimeout(state.retry);
        if (state.current) live.delete(state.current);
        head?.stopSpeaking();
        resolve();
      };
      const make = () => {
        const u = new SpeechSynthesisUtterance(text);
        if (this.voice) u.voice = this.voice;
        u.lang = this.voice?.lang ?? "en-IN";
        u.rate = 0.98;
        // Wanted a male voice but the device has none: lower the pitch a little rather than sound clearly female.
        u.pitch = this.gender === "male" && (!this.voice || voiceGender(this.voice) !== "male") ? 0.82 : 1;
        // No audio reaches us from speechSynthesis, so the lips follow a timeline that starts when speech starts.
        u.onstart = () => {
          if (state.current !== u) return;
          state.started = true;
          vlog("speech started");
          if (head && !cancelled()) head.speakAudio(wordTimeline(text));
        };
        u.onend = () => { if (state.current === u) done(); };
        u.onerror = (e) => { vlog("speech error:", e.error); if (state.current === u && e.error !== "interrupted") done(); };
        return u;
      };
      const start = () => {
        if (cancelled() || state.finished) return done();
        state.tries++;
        state.t0 = Date.now();
        const u = make();
        if (state.current) live.delete(state.current);
        state.current = u;
        live.add(u); // iPhone can drop an utterance that nothing refers to, and then never says it
        audioSession("playback"); // iPhone: loudspeaker, not the earpiece, after the microphone was used
        if (synth.paused) synth.resume(); // iPhone pauses speech while the microphone is in use
        synth.speak(u);
        vlog(`speak #${state.tries}:`, this.voice?.name ?? "default voice", `| paused=${synth.paused} pending=${synth.pending}`);
        // iPhone sometimes queues the sentence and never starts it: clear the engine and try once more.
        clearTimeout(state.retry);
        if (state.tries < 2) state.retry = setTimeout(() => {
          if (state.started || state.finished || cancelled()) return;
          vlog("speech did not start, retrying");
          state.current = undefined;
          synth.cancel();
          synth.resume();
          setTimeout(start, 150);
        }, 2500);
      };
      start();
      // Some browsers never fire onend for an interrupted utterance.
      state.guard = setInterval(() => {
        if (cancelled()) return done();
        const quiet = !synth.speaking && !synth.pending;
        if (quiet && (state.started || (state.tries >= 2 && Date.now() - state.t0 > 4000))) done();
      }, 400);
    });
  }

  cancel() {
    // Cancelling an idle engine can leave iPhone's next sentence silent, so only cancel real speech.
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    if (speechSynthesis.paused) speechSynthesis.resume();
  }
}

/** Utterances being spoken, kept referenced so the browser doesn't discard them mid-sentence. */
const live = new Set<SpeechSynthesisUtterance>();

type Kokoro = { generate(text: string, o: { voice: string }): Promise<{ audio: Float32Array; sampling_rate: number }> };

/**
 * Kokoro-82M neural voice (Apache-2.0), running in the visitor's browser on WebGPU. The library is loaded from
 * jsDelivr and the model from Hugging Face only when the visitor turns it on; the browser caches both.
 */
export class NaturalVoice implements Voice {
  private pending = new Map<string, Promise<{ audio: Float32Array; sampling_rate: number }>>();
  private constructor(private tts: Kokoro) {}

  static supported() {
    return typeof navigator !== "undefined" && "gpu" in navigator && !(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  }

  static async load(onProgress: (pct: number) => void): Promise<NaturalVoice> {
    const url = "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js";
    const mod = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url);
    const files: Record<string, [number, number]> = {};
    const tts = await mod.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
      dtype: "fp32",
      device: "webgpu",
      progress_callback: (p: { status: string; file?: string; loaded?: number; total?: number }) => {
        if (p.status !== "progress" || !p.file || !p.total) return;
        files[p.file] = [p.loaded ?? 0, p.total];
        const [got, all] = Object.values(files).reduce((a, [l, t]) => [a[0] + l, a[1] + t], [0, 0]);
        onProgress(Math.round((got / all) * 100));
      },
    });
    return new NaturalVoice(tts);
  }

  prepare(text: string) {
    if (!this.pending.has(text)) this.pending.set(text, this.tts.generate(text, { voice: "af_heart" }));
  }

  async speak(text: string, head: TalkingHead | null, cancelled: () => boolean) {
    this.prepare(text);
    const { audio, sampling_rate } = await this.pending.get(text)!;
    this.pending.delete(text);
    if (cancelled() || !head) return;
    const buf = head.audioCtx.createBuffer(1, audio.length, sampling_rate);
    buf.copyToChannel(new Float32Array(audio), 0);
    const ms = buf.duration * 1000;
    head.speakAudio({ audio: buf, ...wordTimeline(text, ms) });
    await sleep(ms + 120, cancelled);
  }

  cancel() {
    this.pending.clear();
  }
}

/** Says nothing: used when a male voice is required and none could be loaded, so the answer stays as text. */
export class SilentVoice implements Voice {
  async speak() {}
  cancel() {}
}

/**
 * Male neural voice (Piper "kusal", in the visitor's browser) for devices whose own voices are all female, which is
 * the case on most Android phones. Runs in a Web Worker (public/tts/piper-worker.js) so the page never freezes.
 */
export class NeuralVoice implements Voice {
  static readonly VOICE = process.env.NEXT_PUBLIC_ASSISTANT_NEURAL_VOICE || "en_US-kusal-medium";
  readonly ready: Promise<void>;
  private worker: Worker;
  private nextId = 1;
  private waiting = new Map<number, { resolve: (b: ArrayBuffer) => void; reject: (e: Error) => void }>();
  private pending = new Map<string, Promise<ArrayBuffer>>();

  constructor(onProgress: (pct: number) => void) {
    this.worker = new Worker("/tts/piper-worker.js", { type: "module" });
    this.ready = new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("Voice took too long to load")), 180_000);
      this.worker.onmessage = ({ data }) => {
        if (data.type === "progress") onProgress(data.pct);
        else if (data.type === "ready") { clearTimeout(timeout); resolve(); }
        else if (data.type === "audio") { this.waiting.get(data.id)?.resolve(data.wav); this.waiting.delete(data.id); }
        else if (data.type === "error") {
          if (data.id) { this.waiting.get(data.id)?.reject(new Error(data.message)); this.waiting.delete(data.id); }
          else { clearTimeout(timeout); reject(new Error(data.message)); }
        }
      };
      this.worker.onerror = (e) => { clearTimeout(timeout); reject(new Error(e.message || "Voice worker failed")); };
    });
    this.ready.catch(() => {});
    this.worker.postMessage({ type: "load", voice: NeuralVoice.VOICE });
  }

  private synth(text: string) {
    return new Promise<ArrayBuffer>((resolve, reject) => {
      const id = this.nextId++;
      this.waiting.set(id, { resolve, reject });
      this.worker.postMessage({ type: "speak", id, text });
    });
  }

  prepare(text: string) {
    if (!this.pending.has(text)) {
      const p = this.ready.then(() => this.synth(text));
      p.catch(() => {});
      this.pending.set(text, p);
    }
  }

  async speak(text: string, _head: TalkingHead | null, cancelled: () => boolean) {
    this.prepare(text);
    let wav: ArrayBuffer;
    try { wav = await this.pending.get(text)!; } catch { return; } finally { this.pending.delete(text); }
    if (!cancelled()) await playWav(wav, cancelled);
  }

  cancel() {
    this.pending.clear();
    stopAudio();
  }
}

/** Plays sentences one after another and can drop everything at once (barge-in). */
export class Speaker {
  private queue: string[] = [];
  private gen = 0;
  private busy = false;
  private ended = true;

  constructor(private opts: { voice: () => Voice; head: () => TalkingHead | null; onSpeaking: () => void; onIdle: () => void }) {}

  /** Call when a new reply starts. */
  begin() { this.ended = false; }
  /** Call when the reply text has fully arrived. */
  end() { this.ended = true; if (!this.busy && !this.queue.length) this.opts.onIdle(); }

  say(sentence: string) {
    this.queue.push(sentence);
    this.opts.voice().prepare?.(sentence);
    void this.pump();
  }

  private async pump() {
    if (this.busy) return;
    this.busy = true;
    const gen = this.gen;
    const cancelled = () => gen !== this.gen;
    while (this.queue.length && !cancelled()) {
      const s = this.queue.shift()!;
      const next = this.queue[0];
      if (next) this.opts.voice().prepare?.(next);
      this.opts.onSpeaking();
      try { await this.opts.voice().speak(s, this.opts.head(), cancelled); } catch { /* skip a sentence that failed */ }
    }
    if (cancelled()) return; // a newer reply owns the queue now
    this.busy = false;
    if (this.ended) this.opts.onIdle();
  }

  cancel() {
    this.gen++;
    this.queue = [];
    this.busy = false;
    this.ended = true;
    this.opts.voice().cancel();
    try { this.opts.head()?.stopSpeaking(); } catch { /* not loaded */ }
  }
}
