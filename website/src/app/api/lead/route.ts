import { deliver } from "@/lib/leads";

const LIMITS = { name: 100, company: 120, phone: 20, email: 160, projects: 20, team: 20, message: 1500 } as const;

/** Demo request form on /contact-quote. 503 tells the form to offer the visitor an email instead. */
export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") return Response.json({ error: "Invalid request" }, { status: 400 });
  if (raw.website) return Response.json({ ok: true }); // hidden field: only bots fill it in

  const lead = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, String(raw[k] ?? "").trim().slice(0, max)]));
  if (!lead.name || !lead.company || lead.phone.replace(/\D/g, "").length < 10) {
    return Response.json({ error: "Name, company and phone are needed" }, { status: 400 });
  }
  const ok = await deliver({ ...lead, source: "website", timestamp: new Date().toISOString() }, `Demo request from ${lead.company}`);
  return ok ? Response.json({ ok: true }) : Response.json({ error: "Delivery not available" }, { status: 503 });
}
