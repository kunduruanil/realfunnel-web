const LIMITS = { name: 100, company: 120, phone: 20, email: 160, projects: 20, team: 20, message: 1500 } as const;

/** Sends a demo request on by email (Resend) or to a webhook. 503 tells the form to offer the visitor an email instead. */
export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") return Response.json({ error: "Invalid request" }, { status: 400 });
  if (raw.website) return Response.json({ ok: true }); // hidden field: only bots fill it in

  const lead = Object.fromEntries(Object.entries(LIMITS).map(([k, max]) => [k, String(raw[k] ?? "").trim().slice(0, max)]));
  if (!lead.name || !lead.company || lead.phone.replace(/\D/g, "").length < 10) {
    return Response.json({ error: "Name, company and phone are needed" }, { status: 400 });
  }

  const { LEAD_WEBHOOK_URL, RESEND_API_KEY, LEAD_FROM, LEAD_TO } = process.env;
  try {
    if (LEAD_WEBHOOK_URL) {
      const r = await fetch(LEAD_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...lead, source: "website" }) });
      if (r.ok) return Response.json({ ok: true });
    }
    if (RESEND_API_KEY) {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({
          from: LEAD_FROM || "RealFunnel website <website@realfunnel.org>",
          to: LEAD_TO || "sales@realfunnel.org",
          reply_to: lead.email || undefined,
          subject: `Demo request from ${lead.company.replace(/[\r\n]+/g, " ")}`,
          text: Object.entries(lead).map(([k, v]) => `${k}: ${v}`).join("\n"),
        }),
      });
      if (r.ok) return Response.json({ ok: true });
    }
  } catch {
    // fall through: the form offers email
  }
  console.error("lead not delivered: no working delivery method");
  return Response.json({ error: "Delivery not available" }, { status: 503 });
}
