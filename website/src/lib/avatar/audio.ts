/**
 * Sound helpers for phones.
 * - iPhone Safari plays speech and audio only if it was first started by a tap, so unlockAudio() runs inside every
 *   tap that leads to speech (Talk to me, the microphone, Send) and primes both the audio element and speechSynthesis.
 * - After the microphone has been used, iPhones can route sound to the quiet earpiece; audioSession("playback")
 *   (Safari 16.4+) sends it back to the loudspeaker and also plays when the silent switch is on.
 */

const SILENT_WAV = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";
let player: HTMLAudioElement | null = null;
let primedSpeech = false;

export const isIOS = () =>
  typeof navigator !== "undefined" && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1));

function audio() {
  if (!player) {
    player = new Audio();
    player.preload = "auto";
    player.setAttribute("playsinline", "");
  }
  return player;
}

/** Call synchronously inside a tap or click. Safe to call many times. */
export function unlockAudio() {
  const a = audio();
  if (a.paused) {
    a.src = SILENT_WAV;
    void a.play().catch(() => {});
  }
  if (isIOS() && !primedSpeech && "speechSynthesis" in window) {
    primedSpeech = true;
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    speechSynthesis.speak(u);
  }
}

type SessionType = "auto" | "playback" | "play-and-record";
/** Where the browser supports it (Safari 16.4+), choose loudspeaker playback or microphone use. */
export function audioSession(type: SessionType) {
  try {
    const s = (navigator as Navigator & { audioSession?: { type: SessionType } }).audioSession;
    if (s && s.type !== type) s.type = type;
  } catch { /* not supported */ }
}

/** Plays a WAV through the unlocked audio element. Resolves when it ends, fails or is cancelled. */
export function playWav(wav: ArrayBuffer, cancelled: () => boolean) {
  const a = audio();
  const url = URL.createObjectURL(new Blob([wav], { type: "audio/wav" }));
  return new Promise<void>((resolve) => {
    const timer: { watch?: ReturnType<typeof setInterval> } = {};
    const done = () => {
      clearInterval(timer.watch);
      a.onended = a.onerror = null;
      URL.revokeObjectURL(url);
      resolve();
    };
    a.onended = done;
    a.onerror = done;
    a.src = url;
    audioSession("playback");
    a.play().catch(done);
    timer.watch = setInterval(() => { if (cancelled()) { a.pause(); done(); } }, 100);
  });
}

export function stopAudio() {
  player?.pause();
}
