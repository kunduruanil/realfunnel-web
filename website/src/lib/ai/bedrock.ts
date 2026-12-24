import "server-only";
import { BedrockRuntimeClient, ConverseStreamCommand, type Message } from "@aws-sdk/client-bedrock-runtime";

/**
 * Streaming chat with Amazon Bedrock, for the voice avatar.
 *
 * Auth: a Bedrock API key in AWS_BEARER_TOKEN_BEDROCK, sent as a bearer token. It is read here on the server only,
 * never logged and never sent to the browser.
 *
 * Transport: ConverseStream on bedrock-runtime (default). Set BEDROCK_TRANSPORT=mantle to use the OpenAI-compatible
 * Chat Completions endpoint on bedrock-mantle instead, if your key only works there. scripts/test-bedrock.mjs tells you which.
 *
 * Models are tried in order until one starts answering:
 *   BEDROCK_PRIMARY_MODEL_ID (Nova 2 Lite) -> BEDROCK_FAST_FALLBACK_MODEL_ID (Haiku) -> BEDROCK_SMART_FALLBACK_MODEL_ID (Sonnet).
 * A complex question starts with the smart model. A model that fails after it has started speaking is not replaced,
 * because the visitor has already heard half an answer.
 */

export type ChatTurn = { role: "user" | "assistant"; content: string };
export type StreamEvent = { type: "model"; model: string } | { type: "text"; text: string };

const REGION = process.env.AWS_REGION || "ap-southeast-2";
const FIRST_TOKEN_TIMEOUT_MS = 9000;
const TOTAL_TIMEOUT_MS = 30000;
const MAX_TOKENS = 260;

export function isConfigured() {
  const t = process.env.AWS_BEARER_TOKEN_BEDROCK?.trim();
  return !!t && !t.startsWith("<"); // "<PASTE_...>" placeholder counts as not set up
}

export function modelChain(complex: boolean): string[] {
  const primary = process.env.BEDROCK_PRIMARY_MODEL_ID || "amazon.nova-2-lite-v1:0";
  const fast = process.env.BEDROCK_FAST_FALLBACK_MODEL_ID || "";
  const smart = process.env.BEDROCK_SMART_FALLBACK_MODEL_ID || "";
  const order = complex ? [smart, primary, fast] : [primary, fast, smart];
  return [...new Set(order.filter(Boolean))];
}

/** Long or analytical questions go to the smart model first. Short spoken questions stay on the fast path. */
export function isComplex(question: string) {
  return question.length > 260 || /\b(compare|comparison|difference between|step by step|in detail|explain how|pros and cons|calculate)\b/i.test(question);
}

let client: BedrockRuntimeClient | null = null;
function runtime() {
  client ??= new BedrockRuntimeClient({
    region: REGION,
    token: { token: process.env.AWS_BEARER_TOKEN_BEDROCK!.trim() },
    authSchemePreference: ["httpBearerAuth"],
    maxAttempts: 1, // the model chain is the retry
  });
  return client;
}

// In ap-southeast-2 most models can only be called through a cross-region inference profile, whose ID is the model ID
// with a prefix. If the plain ID is refused, try the prefixes in this order and remember the one that worked.
const PROFILE_PREFIXES = ["au.", "apac.", "global."];
const resolved = new Map<string, string>();

function candidates(model: string) {
  const known = resolved.get(model);
  if (known) return [known];
  const base = model.replace(/^(au|apac|global|us|eu|jp|ca|us-gov)\./, "");
  return [...new Set([model, ...PROFILE_PREFIXES.map((p) => p + base)])];
}

/** True when Bedrock says "use an inference profile" or doesn't know this ID, so another prefix may work. */
function wrongId(e: unknown) {
  const msg = String((e as { message?: string })?.message ?? "");
  return /on-demand throughput|inference profile|model identifier is invalid|ResourceNotFound|not found/i.test(msg) ||
    (e as { name?: string })?.name === "ResourceNotFoundException";
}

/** Streams the reply, trying each model in turn. Throws only if every model failed before saying anything. */
export async function* streamReply(system: string, turns: ChatTurn[], opts: { complex: boolean; signal: AbortSignal }): AsyncGenerator<StreamEvent> {
  const errors: string[] = [];
  const run = process.env.BEDROCK_TRANSPORT === "mantle" ? mantle : converse;
  for (const model of modelChain(opts.complex)) {
    for (const id of process.env.BEDROCK_TRANSPORT === "mantle" ? [model] : candidates(model)) {
      let started = false;
      try {
        for await (const text of run(id, system, turns, opts.signal)) {
          if (!started) { started = true; resolved.set(model, id); yield { type: "model", model: id }; }
          yield { type: "text", text };
        }
        if (started) return;
        errors.push(`${id}: empty reply`);
        break;
      } catch (e) {
        if (opts.signal.aborted || started) return; // visitor left, or keep what was already said
        console.error(`avatar-chat model failed ${id}: ${describe(e)}`);
        errors.push(id);
        if (!wrongId(e)) break; // a real error (throttling, timeout): move on to the next model
      }
    }
  }
  throw new Error(`All models failed: ${errors.join(", ")}`);
}

/** Error name and message only; never the request, so the token cannot leak into logs. */
export function describe(e: unknown) {
  const err = e as { name?: string; message?: string; $metadata?: { httpStatusCode?: number } };
  const msg = String(err?.message ?? e).replace(/(ABSK|bedrock-api-key-)[A-Za-z0-9+/=_-]+/g, "[redacted]").slice(0, 200);
  return `${err?.name ?? "Error"}${err?.$metadata?.httpStatusCode ? ` ${err.$metadata.httpStatusCode}` : ""}: ${msg}`;
}

/** Aborts when the caller aborts, when the first word takes too long, or when the whole reply takes too long. */
function timers(signal: AbortSignal) {
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  signal.addEventListener("abort", stop, { once: true });
  let first: ReturnType<typeof setTimeout> | undefined = setTimeout(() => ctrl.abort(new Error("Timed out waiting for the first token")), FIRST_TOKEN_TIMEOUT_MS);
  const total = setTimeout(() => ctrl.abort(new Error("Timed out")), TOTAL_TIMEOUT_MS);
  return {
    signal: ctrl.signal,
    gotToken() { if (first) { clearTimeout(first); first = undefined; } },
    done() { clearTimeout(first); clearTimeout(total); signal.removeEventListener("abort", stop); },
  };
}

async function* converse(model: string, system: string, turns: ChatTurn[], signal: AbortSignal): AsyncGenerator<string> {
  const t = timers(signal);
  try {
    const messages: Message[] = turns.map((m) => ({ role: m.role, content: [{ text: m.content }] }));
    const res = await runtime().send(new ConverseStreamCommand({
      modelId: model,
      system: [{ text: system }],
      messages,
      inferenceConfig: { maxTokens: MAX_TOKENS, temperature: 0.4 },
      // Nova 2 Lite: keep extended thinking off for fast spoken replies (it is off by default; this makes it explicit).
      ...(/nova-2/.test(model) ? { additionalModelRequestFields: { reasoningConfig: { type: "disabled" } } } : {}),
    }), { abortSignal: t.signal });
    for await (const ev of res.stream ?? []) {
      const text = ev.contentBlockDelta?.delta?.text;
      if (text) { t.gotToken(); yield text; }
      if (ev.internalServerException || ev.modelStreamErrorException || ev.throttlingException || ev.serviceUnavailableException || ev.validationException) {
        throw new Error("Stream error from Bedrock");
      }
    }
  } finally {
    t.done();
  }
}

async function* mantle(model: string, system: string, turns: ChatTurn[], signal: AbortSignal): AsyncGenerator<string> {
  const t = timers(signal);
  try {
    const res = await fetch(`https://bedrock-mantle.${REGION}.api.aws/v1/chat/completions`, {
      method: "POST",
      signal: t.signal,
      headers: { authorization: `Bearer ${process.env.AWS_BEARER_TOKEN_BEDROCK!.trim()}`, "content-type": "application/json" },
      body: JSON.stringify({ model, stream: true, max_tokens: MAX_TOKENS, temperature: 0.4, messages: [{ role: "system", content: system }, ...turns] }),
    });
    if (!res.ok || !res.body) throw new Error(`Mantle ${res.status}`);
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = "";
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += value;
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        const data = line.startsWith("data:") ? line.slice(5).trim() : "";
        if (!data || data === "[DONE]") continue;
        const text = JSON.parse(data)?.choices?.[0]?.delta?.content;
        if (text) { t.gotToken(); yield text as string; }
      }
    }
  } finally {
    t.done();
  }
}
