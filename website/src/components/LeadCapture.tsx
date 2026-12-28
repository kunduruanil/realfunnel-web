"use client";

import Link from "next/link";
import Script from "next/script";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { EMAIL, PHONE, whatsappLink } from "@/lib/site";
import { indianMobile } from "@/lib/phone";

/**
 * Two quiet ways for a visitor to leave their details, never a blocking popup.
 * A. Google One Tap (only when NEXT_PUBLIC_GOOGLE_CLIENT_ID is set). Google places it: top right on desktop, a bottom sheet on phones.
 * B. A small card in the bottom-right corner asking for a WhatsApp number. It opens right after a One Tap sign-in,
 *    or once per session after about 18 seconds on the site, or when the visitor holds a unit or switches project type
 *    (the Inventory sends a "rf:intent" event).
 */

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const ENGAGED_SECONDS = 18;
const KEY = { done: "rf-lead-done", closed: "rf-lead-closed", shown: "rf-lead-shown", tap: "rf-onetap-tried" };
// Pages that already ask for details, or where a card would get in the way.
const QUIET = ["/contact-quote", "/privacy-policy", "/terms-of-service", "/ai-assistant"];

type Trigger = "google_one_tap" | "timer" | "intent";
type Opened = { trigger: Trigger; firstName?: string; email?: string; sub?: string };

type Moment = { isSkippedMoment?: () => boolean; isDismissedMoment?: () => boolean };
type GoogleId = {
  initialize: (o: Record<string, unknown>) => void;
  prompt: (cb?: (m: Moment) => void) => void;
  cancel: () => void;
};
declare global {
  interface Window { google?: { accounts: { id: GoogleId } } }
}

// Storage can be missing or throw (private mode, blocked cookies); then the card simply behaves as if nothing was stored.
const get = (s: "local" | "session", k: string) => { try { return (s === "local" ? localStorage : sessionStorage).getItem(k); } catch { return null; } };
const set = (s: "local" | "session", k: string) => { try { (s === "local" ? localStorage : sessionStorage).setItem(k, "1"); } catch { /* ignore */ } };
const settled = () => !!(get("local", KEY.done) || get("session", KEY.closed));

export function LeadCapture() {
  const path = usePathname();
  const quiet = QUIET.some((p) => path.startsWith(p));
  const [card, setCard] = useState<Opened | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const tapOpen = useRef(false);

  const open = useCallback((o: Opened) => {
    if (settled() || (o.trigger !== "google_one_tap" && get("session", KEY.shown))) return;
    set("session", KEY.shown);
    setCard((c) => c ?? o);
  }, []);

  // B, fallback: about 18 seconds of the visitor actually looking at the site, or a sign of interest.
  useEffect(() => {
    if (quiet || settled()) return;
    let seen = 0;
    const tick = setInterval(() => {
      if (document.visibilityState !== "visible" || tapOpen.current) return;
      if (++seen >= ENGAGED_SECONDS) { clearInterval(tick); open({ trigger: "timer" }); }
    }, 1000);
    const intent = () => open({ trigger: "intent" });
    window.addEventListener("rf:intent", intent);
    return () => { clearInterval(tick); window.removeEventListener("rf:intent", intent); };
  }, [quiet, open]);

  // The "Talk to me" assistant uses the same corner; step aside while it is open.
  useEffect(() => {
    const on = (e: Event) => setAssistantOpen(!!(e as CustomEvent<{ open: boolean }>).detail?.open);
    window.addEventListener("rf:assistant", on);
    return () => window.removeEventListener("rf:assistant", on);
  }, []);

  // A: Google One Tap, tried once per session.
  const startOneTap = useCallback(() => {
    const id = window.google?.accounts.id;
    if (!id || !CLIENT_ID || settled() || get("session", KEY.tap) || QUIET.some((p) => location.pathname.startsWith(p))) return;
    set("session", KEY.tap);
    id.initialize({
      client_id: CLIENT_ID,
      auto_select: false,
      cancel_on_tap_outside: true,
      context: "use",
      itp_support: true,
      use_fedcm_for_prompt: true,
      callback: async ({ credential }: { credential: string }) => {
        tapOpen.current = false;
        try {
          const r = await fetch("/api/leads/google-one-tap", {
            method: "POST", headers: { "content-type": "application/json" },
            body: JSON.stringify({ credential, page_url: location.href }),
          });
          const d = r.ok ? await r.json() : null;
          open({ trigger: "google_one_tap", firstName: d?.first_name, email: d?.email, sub: d?.google_sub });
        } catch {
          open({ trigger: "google_one_tap" });
        }
      },
    });
    tapOpen.current = true;
    id.prompt((m) => { if (m.isSkippedMoment?.() || m.isDismissedMoment?.()) tapOpen.current = false; });
    // If Google never reports back, don't hold the fallback card forever.
    setTimeout(() => { tapOpen.current = false; }, 30000);
  }, [open]);

  function close() {
    set("session", KEY.closed);
    setCard(null);
  }

  return (
    <>
      {CLIENT_ID && !quiet && <Script src="https://accounts.google.com/gsi/client" strategy="lazyOnload" onReady={startOneTap} />}
      {card && !assistantOpen && <Card opened={card} onClose={close} />}
    </>
  );
}

function Card({ opened, onClose }: { opened: Opened; onClose: () => void }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [error, setError] = useState("");
  const [phone, setPhone] = useState("");
  const signedIn = opened.trigger === "google_one_tap";

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const mobile = indianMobile(f.phone);
    if (!mobile) return setError("Enter a 10-digit mobile number starting with 6, 7, 8 or 9.");
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setError("Check the email address, or leave it empty.");
    setError("");
    setPhone(mobile);
    setState("sending");
    try {
      const r = await fetch("/api/leads/capture", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({
          phone: mobile, email: f.email || opened.email || "", name: opened.firstName || "", google_sub: opened.sub || "",
          trigger: opened.trigger, page_url: location.href, website: f.website,
        }),
      });
      if (r.ok) { set("local", KEY.done); setState("sent"); }
      else if (r.status === 400) { setError((await r.json().catch(() => null))?.error ?? "Check the number."); setState("idle"); }
      else setState("failed");
    } catch {
      setState("failed");
    }
  }

  return (
    <aside
      aria-labelledby="lead-card-title"
      className="fixed inset-x-3 bottom-[10rem] z-50 max-h-[calc(100dvh-11rem)] overflow-y-auto border-t-4 border-emerald bg-white p-5 text-navy shadow-[0_24px_60px_-20px_rgb(11_43_91/0.55)] ring-1 ring-line sm:inset-x-auto sm:bottom-[12.5rem] sm:right-5 sm:w-[23rem]"
    >
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-2 top-2 grid size-10 place-items-center text-[#3b4b63] hover:text-navy">
        <X className="size-5" />
      </button>

      {state === "sent" ? (
        <div role="status" className="pr-8">
          <p id="lead-card-title" className="font-display text-xl font-bold tracking-tight">Thanks{opened.firstName ? `, ${opened.firstName}` : ""}.</p>
          <p className="mt-1.5 text-[0.95rem] text-body">
            We&apos;ll message you on WhatsApp from {PHONE.display} to set up a walkthrough.
            Or <a className="link" href={whatsappLink("Hello, I'd like a RealFunnel walkthrough.")}>message us now</a>.
          </p>
        </div>
      ) : state === "failed" ? (
        <div role="status" className="pr-8">
          <p id="lead-card-title" className="font-display text-xl font-bold tracking-tight">That didn&apos;t go through</p>
          <p className="mt-1.5 text-[0.95rem] text-body">
            Please <a className="link" href={whatsappLink("Hello, I'd like a RealFunnel walkthrough.")}>WhatsApp us on {PHONE.display}</a> or write to{" "}
            <a className="link" href={`mailto:${EMAIL}?subject=${encodeURIComponent("WhatsApp walkthrough")}&body=${encodeURIComponent(`My number: ${phone}`)}`}>{EMAIL}</a>.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <p id="lead-card-title" className="pr-8 font-display text-lg font-bold leading-snug tracking-tight">
            {signedIn
              ? `Thanks${opened.firstName ? `, ${opened.firstName}` : ""}! Want a quick WhatsApp walkthrough on your own project?`
              : "Want a quick WhatsApp walkthrough on your own project?"}
          </p>
          <p className="mt-1 text-[0.95rem] text-body">{signedIn ? "Drop your number." : "Leave your number and we'll message you."}</p>

          <label htmlFor="lead-phone" className="mt-4 block text-sm font-semibold">WhatsApp number</label>
          <div className="mt-1 flex rounded-md border border-[#aebfd3] focus-within:border-royal focus-within:outline-2 focus-within:outline-royal">
            <span className="grid place-items-center border-r border-[#aebfd3] bg-frost px-3 font-medium">+91</span>
            <input
              id="lead-phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} required
              placeholder="98765 43210" aria-invalid={!!error} aria-describedby={error ? "lead-error" : undefined}
              className="min-w-0 flex-1 rounded-r-md bg-white px-3 py-2.5 text-base outline-none"
            />
          </div>

          {!signedIn && (
            <>
              <label htmlFor="lead-email" className="mt-3 block text-sm font-semibold">Email <span className="font-normal text-body">(optional)</span></label>
              <input id="lead-email" name="email" type="email" autoComplete="email" maxLength={160}
                className="mt-1 block w-full rounded-md border border-[#aebfd3] bg-white px-3 py-2.5 text-base focus:border-royal focus:outline-2 focus:outline-royal" />
            </>
          )}
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

          {error && <p id="lead-error" role="alert" className="mt-2 text-sm font-medium text-[#b42318]">{error}</p>}
          <button type="submit" disabled={state === "sending"} className="btn btn-primary mt-4 w-full disabled:opacity-70">
            {state === "sending" ? "Sending…" : "Send on WhatsApp"}
          </button>
          <p className="mt-2.5 text-[0.8rem] leading-snug text-[#3b4b63]">
            No spam. We only reach out if you request a demo. <Link href="/privacy-policy" className="underline">Privacy policy</Link>
          </p>
        </form>
      )}
    </aside>
  );
}
