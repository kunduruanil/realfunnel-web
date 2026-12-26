"use client";

import { useState } from "react";
import { EMAIL, PHONE } from "@/lib/site";

const field = "mt-1.5 block w-full rounded-md border border-[#aebfd3] bg-white px-3.5 py-3 text-base text-navy-900 focus:border-royal focus:outline-2 focus:outline-royal";

type Lead = Record<"name" | "company" | "phone" | "email" | "projects" | "team" | "message", string>;

function letter(l: Lead) {
  const body = [
    `Name: ${l.name}`, `Company: ${l.company}`, `Phone: ${l.phone}`, `Email: ${l.email || "not given"}`,
    `Active projects: ${l.projects}`, `Sales team: ${l.team}`, "", l.message,
  ].join("\n");
  return `mailto:${EMAIL}?subject=${encodeURIComponent(`Demo request from ${l.company}`)}&body=${encodeURIComponent(body)}`;
}

export function LeadForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "email">("idle");
  const [lead, setLead] = useState<Lead | null>(null);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const l = Object.fromEntries(new FormData(e.currentTarget)) as Lead;
    if (l.phone.replace(/\D/g, "").length < 10) return setError("Enter a phone number with at least 10 digits.");
    setError("");
    setLead(l);
    setState("sending");
    try {
      const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(l) });
      setState(r.ok ? "sent" : "email");
    } catch {
      setState("email");
    }
  }

  if (state === "sent") {
    return (
      <div role="status" className="border-t-4 border-emerald bg-white p-7">
        <h2 className="text-2xl">Request received</h2>
        <p className="mt-2">We&apos;ll call you on {lead?.phone} from {PHONE.display} to fix a time for the demo.</p>
        <p className="mt-2">Can&apos;t wait? Call or WhatsApp us on <a className="link" href={`tel:${PHONE.tel}`}>{PHONE.display}</a>.</p>
      </div>
    );
  }
  if (state === "email" && lead) {
    return (
      <div role="status" className="border-t-4 border-royal bg-white p-7">
        <h2 className="text-2xl">One more step: send it by email</h2>
        <p className="mt-2">Your request is written and ready. Open it in your email app and press send. It goes to {EMAIL}.</p>
        <a href={letter(lead)} className="btn btn-primary mt-5">Open my email</a>
        <button type="button" onClick={() => setState("idle")} className="btn btn-quiet mt-3 sm:ml-3 sm:mt-0">Fill in the form again</button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5 border-t-4 border-navy bg-white p-6 sm:grid-cols-2 sm:p-8">
      <label className="font-medium text-navy">Your name<input name="name" required maxLength={100} autoComplete="name" className={field} /></label>
      <label className="font-medium text-navy">Company or venture<input name="company" required maxLength={120} autoComplete="organization" className={field} /></label>
      <label className="font-medium text-navy">
        Phone or WhatsApp number
        <input name="phone" type="tel" required maxLength={20} autoComplete="tel" className={field} aria-invalid={!!error} aria-describedby={error ? "phone-error" : undefined} />
        {error && <span id="phone-error" className="mt-1 block text-sm text-red-700">{error}</span>}
      </label>
      <label className="font-medium text-navy">Email (optional)<input name="email" type="email" maxLength={160} autoComplete="email" className={field} /></label>
      <label className="font-medium text-navy">
        Active projects
        <select name="projects" className={field}><option>1</option><option>2 to 3</option><option>4 to 6</option><option>More than 6</option></select>
      </label>
      <label className="font-medium text-navy">
        Sales team size
        <select name="team" className={field}><option>1 to 5</option><option>6 to 15</option><option>16 to 30</option><option>More than 30</option></select>
      </label>
      <label className="font-medium text-navy sm:col-span-2">What should we show you? (optional)<textarea name="message" rows={3} maxLength={1500} className={field} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px]" />
      <div className="sm:col-span-2">
        <button disabled={state === "sending"} className="btn btn-primary w-full disabled:opacity-60 sm:w-auto">{state === "sending" ? "Sending" : "Book a demo"}</button>
        <p className="mt-3 text-sm">We use these details only to contact you about RealFunnel. See the <a className="link" href="/privacy-policy">privacy policy</a>.</p>
      </div>
    </form>
  );
}
