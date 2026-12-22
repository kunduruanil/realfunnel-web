import "server-only";

/** One lead from the website. Every value is a short string, so it can go to a webhook as JSON or into an email as lines. */
export type Lead = Record<string, string>;

/**
 * Sends a lead on: first to LEAD_WEBHOOK_URL (your CRM or FastAPI backend) as JSON, otherwise by email through Resend.
 * Returns false when neither is set up or both fail, so the caller can tell the visitor another way to reach us.
 */
export async function deliver(lead: Lead, subject: string): Promise<boolean> {
  const { LEAD_WEBHOOK_URL, RESEND_API_KEY, LEAD_FROM, LEAD_TO } = process.env;
  try {
    if (LEAD_WEBHOOK_URL) {
      const r = await fetch(LEAD_WEBHOOK_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(lead) });
      if (r.ok) return true;
    }
    if (RESEND_API_KEY) {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { authorization: `Bearer ${RESEND_API_KEY}`, "content-type": "application/json" },
        body: JSON.stringify({
          from: LEAD_FROM || "RealFunnel website <website@realfunnel.org>",
          to: LEAD_TO || "sales@realfunnel.org",
          reply_to: lead.email || undefined,
          subject: subject.replace(/[\r\n]+/g, " ").slice(0, 150),
          text: Object.entries(lead).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n"),
        }),
      });
      if (r.ok) return true;
    }
  } catch {
    // reported below
  }
  console.error(`lead not delivered (${lead.source}): no working delivery method`);
  return false;
}

/** Keeps only a same-site page address, so a lead never carries a URL someone else made up. */
export function pageUrl(raw: unknown): string {
  try {
    const u = new URL(String(raw));
    return /(^|\.)realfunnel\.org$|\.vercel\.app$|^localhost$/.test(u.hostname) ? `${u.origin}${u.pathname}`.slice(0, 300) : "";
  } catch {
    return "";
  }
}
