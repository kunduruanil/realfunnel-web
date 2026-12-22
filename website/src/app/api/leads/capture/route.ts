import { deliver, pageUrl } from "@/lib/leads";
import { indianMobile } from "@/lib/phone";

const TRIGGERS = ["google_one_tap", "timer", "intent"] as const;

/**
 * POST /api/leads/capture
 * Body: { phone: string (10-digit Indian mobile, +91 optional), email?: string, name?: string,
 *         google_sub?: string, trigger: "google_one_tap" | "timer" | "intent", page_url?: string }
 * 200:  { ok: true }
 * 400:  { error } phone is not a valid Indian mobile number, or email is malformed
 * 503:  { error } no delivery method is set up (LEAD_WEBHOOK_URL or RESEND_API_KEY)
 */
export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  if (!raw || typeof raw !== "object") return Response.json({ error: "Invalid request" }, { status: 400 });
  if (raw.website) return Response.json({ ok: true }); // hidden field: only bots fill it in

  const phone = indianMobile(raw.phone);
  if (!phone) return Response.json({ error: "Enter a 10-digit Indian mobile number" }, { status: 400 });
  const email = String(raw.email ?? "").trim().slice(0, 160);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return Response.json({ error: "Check the email address" }, { status: 400 });
  const trigger = TRIGGERS.includes(raw.trigger) ? raw.trigger : "intent";

  const ok = await deliver(
    {
      source: "website_whatsapp_card", trigger, phone, whatsapp: phone, email,
      name: String(raw.name ?? "").trim().slice(0, 100), google_sub: String(raw.google_sub ?? "").slice(0, 40),
      page_url: pageUrl(raw.page_url), timestamp: new Date().toISOString(),
    },
    `WhatsApp walkthrough requested: ${phone}`,
  );
  return ok ? Response.json({ ok: true }) : Response.json({ error: "Delivery not available" }, { status: 503 });
}
