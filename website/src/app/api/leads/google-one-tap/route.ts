import { createRemoteJWKSet, jwtVerify } from "jose";
import { deliver, pageUrl } from "@/lib/leads";

// Google's public signing keys. jose caches them and refetches when Google rotates them.
const KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

/**
 * POST /api/leads/google-one-tap
 * Body: { credential: string (the ID token Google One Tap returns), page_url?: string }
 * 200:  { ok: true, delivered: boolean, first_name: string, email: string, google_sub: string }
 * 400:  the token is missing, expired, not for our client ID, or its email is not verified
 * 503:  NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set
 */
export async function POST(req: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return Response.json({ error: "Google sign-in is not set up" }, { status: 503 });

  const raw = await req.json().catch(() => null);
  const credential = typeof raw?.credential === "string" ? raw.credential : "";
  if (!credential || credential.length > 4096) return Response.json({ error: "Missing credential" }, { status: 400 });

  let claims;
  try {
    ({ payload: claims } = await jwtVerify(credential, KEYS, { issuer: ["accounts.google.com", "https://accounts.google.com"], audience: clientId }));
  } catch {
    return Response.json({ error: "Invalid credential" }, { status: 400 });
  }
  const email = String(claims.email ?? "").slice(0, 160);
  if (!email || claims.email_verified !== true) return Response.json({ error: "Email not verified" }, { status: 400 });

  const name = String(claims.name ?? "").slice(0, 100);
  const firstName = String(claims.given_name ?? name.split(" ")[0] ?? "").slice(0, 60);
  const sub = String(claims.sub ?? "");
  const delivered = await deliver(
    { source: "google_one_tap", name, email, google_sub: sub, page_url: pageUrl(raw.page_url), timestamp: new Date().toISOString() },
    `Website visitor signed in with Google: ${name || email}`,
  );
  return Response.json({ ok: true, delivered, first_name: firstName, email, google_sub: sub });
}
