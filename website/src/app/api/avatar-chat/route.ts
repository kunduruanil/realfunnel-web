import { type ChatTurn, describe, isComplex, isConfigured, streamReply } from "@/lib/ai/bedrock";
import { AVATAR_SYSTEM_PROMPT } from "@/lib/ai/avatar-prompt";
import { retrieveContext } from "@/lib/ai/rag";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
// Run next to Indian visitors (Mumbai); Bedrock is called in AWS_REGION from there.
export const preferredRegion = "bom1";

const MAX_TURNS = 12;
const MAX_CHARS = 600;
const LIMIT = { requests: 30, windowMs: 10 * 60 * 1000 };
const seen = new Map<string, number[]>(); // per server instance; a light brake on abuse, not a hard quota

function tooMany(ip: string) {
  const now = Date.now();
  const hits = (seen.get(ip) ?? []).filter((t) => now - t < LIMIT.windowMs);
  hits.push(now);
  seen.set(ip, hits);
  if (seen.size > 5000) seen.clear();
  return hits.length > LIMIT.requests;
}

/**
 * POST /api/avatar-chat
 * Body: { messages: { role: "user" | "assistant", content: string }[], detailed?: boolean }
 * Reply: Server-Sent Events.
 *   event: model  data: {"model":"amazon.nova-2-lite-v1:0"}
 *   data: {"t":"Hello"}            (repeated, one piece of text each)
 *   event: done   data: {}
 *   event: error  data: {"message":"..."}
 */
export async function POST(req: Request) {
  if (!isConfigured()) return Response.json({ error: "The voice assistant is not set up yet." }, { status: 503 });

  const origin = req.headers.get("origin");
  if (origin && new URL(origin).host !== req.headers.get("host")) return Response.json({ error: "Forbidden" }, { status: 403 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (tooMany(ip)) return Response.json({ error: "Too many questions. Please try again in a few minutes." }, { status: 429 });

  const raw = await req.json().catch(() => null);
  const list: unknown[] = Array.isArray(raw?.messages) ? raw.messages.slice(-MAX_TURNS) : [];
  const turns: ChatTurn[] = [];
  for (const m of list) {
    const role = (m as ChatTurn)?.role;
    const content = String((m as ChatTurn)?.content ?? "").trim().slice(0, MAX_CHARS);
    if ((role !== "user" && role !== "assistant") || !content) continue;
    if (turns.length && turns[turns.length - 1].role === role) turns[turns.length - 1].content += `\n${content}`;
    else turns.push({ role, content });
  }
  while (turns.length && turns[0].role !== "user") turns.shift(); // Bedrock wants the user to speak first
  if (!turns.length || turns[turns.length - 1].role !== "user") return Response.json({ error: "Ask a question first." }, { status: 400 });

  const question = turns[turns.length - 1].content;
  const context = await retrieveContext(question);
  const system = context ? `${AVATAR_SYSTEM_PROMPT}\n\nRelevant notes:\n${context}` : AVATAR_SYSTEM_PROMPT;
  const complex = raw?.detailed === true || isComplex(question);

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string | null, data: unknown) =>
        controller.enqueue(enc.encode(`${event ? `event: ${event}\n` : ""}data: ${JSON.stringify(data)}\n\n`));
      try {
        for await (const ev of streamReply(system, turns, { complex, signal: req.signal })) {
          if (ev.type === "model") send("model", { model: ev.model });
          else send(null, { t: ev.text });
        }
        send("done", {});
      } catch (e) {
        console.error("avatar-chat:", describe(e));
        send("error", { message: "Sorry, I can't answer right now. Please try again, or book a demo." });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-cache, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
