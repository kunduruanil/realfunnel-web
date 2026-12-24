/** Splits streamed text into finished sentences, so speech can start before the whole reply has arrived. */
export class SentenceBuffer {
  private buf = "";
  /** Adds text and returns the sentences that are now complete. A sentence ends at . ? or ! followed by a space, or at a line break. */
  push(text: string): string[] {
    this.buf += text;
    const out: string[] = [];
    const re = /^[\s\S]*?(?:[.!?]+["')\]]*\s+|\n+)/;
    let m: RegExpExecArray | null;
    while ((m = re.exec(this.buf))) {
      const s = m[0].trim();
      this.buf = this.buf.slice(m[0].length);
      if (s) out.push(s);
    }
    return out;
  }
  /** Returns whatever is left once the reply has ended. */
  flush(): string[] {
    const s = this.buf.trim();
    this.buf = "";
    return s ? [s] : [];
  }
}

/** Makes model text safe to say aloud: no markdown symbols, no raw web addresses. */
export function speakable(s: string) {
  return s
    .replace(/https?:\/\/\S+/g, "the link on this page")
    .replace(/[*_#`>|~]+/g, "")
    .replace(/₹\s?/g, "rupees ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Rough word timeline for lip-sync when we know only the text, or the text and the total length of the audio.
 * Each word is weighted by its vowel groups (about one per syllable) plus a pause after punctuation.
 */
export function wordTimeline(text: string, totalMs?: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const weights = words.map((w) => Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) ?? []).length) + (/[,;:]$/.test(w) ? 1 : /[.!?]$/.test(w) ? 1.5 : 0));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const unit = totalMs ? totalMs / sum : 190; // about five syllables a second
  const wtimes: number[] = [];
  const wdurations: number[] = [];
  let t = 0;
  words.forEach((_, i) => {
    wtimes.push(t);
    wdurations.push(weights[i] * unit * 0.92);
    t += weights[i] * unit;
  });
  return { words, wtimes, wdurations, totalMs: t };
}
