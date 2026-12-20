"use client";

import { Suspense, use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/AuthFrame";
import { Button, ErrorBox, Field, Input, Tabs } from "@/components/ui";
import { api, ApiError, getSession, saveSession } from "@/lib/api";

type User = { id: number; name: string; phone: string; role: string; email?: string };
type LoginOut = { access_token: string; user: User };
type Company = { slug: string; name: string };

/** The companies to choose from when the number is registered with more than one builder (409 from the API). */
function companiesOf(err: unknown): Company[] | null {
  if (!(err instanceof ApiError) || err.status !== 409) return null;
  const list = (err.body as { organizations?: Company[] } | null)?.organizations;
  return Array.isArray(list) && list.length ? list : null;
}

function normalisePhone(raw: string): string {
  const d = raw.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) return d;
  if (d.length === 10) return "+91" + d;
  return "+" + d;
}

export default function AdminLogin() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <AdminLoginForm />
    </Suspense>
  );
}

function AdminLoginForm() {
  use(browser("Reads the expired-session flag from the browser."));
  const router = useRouter();
  const [mode, setMode] = useState<"otp" | "password">("otp");
  const [phone, setPhone] = useState("");
  const [org, setOrg] = useState("");
  const [companies, setCompanies] = useState<Company[] | null>(null);
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice] = useState(() => (window.location.search.includes("expired") ? "Your session ended. Log in again." : null));

  useEffect(() => {
    if (getSession("admin")) router.replace("/admin/dashboard");
  }, [router]);

  async function finish(out: LoginOut) {
    if (!["admin", "manager"].includes(out.user.role)) {
      setError("This number belongs to a sales rep. Sales reps use the RealFunnel mobile app; the Builder Admin is for admins and managers.");
      return;
    }
    saveSession("admin", out.access_token, out.user, org);
    window.localStorage.removeItem("rf.admin.lastOrg");
    router.replace("/admin/dashboard");
  }

  /** A failed login step: show the company choice for a number registered with several builders, else the error. */
  function failed(err: unknown) {
    const list = companiesOf(err);
    if (list) {
      setCompanies(list);
      setError(null);
    } else setError(err instanceof Error ? err.message : String(err));
  }

  async function sendOtp(e?: React.FormEvent, chosen = org) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api<{ sent: boolean; dev_otp?: string; org?: string | null }>("admin", "/auth/otp/request", {
        body: { phone: normalisePhone(phone) },
        auth: false,
        org: chosen,
      });
      setOrg(r.org ?? chosen);
      setSent(true);
      setDevOtp(r.dev_otp ?? null);
    } catch (err) {
      failed(err);
    } finally {
      setBusy(false);
    }
  }

  /** The person picked a company: remember it and repeat the step that asked. */
  function choose(slug: string) {
    setOrg(slug);
    setCompanies(null);
    if (mode === "otp") void sendOtp(undefined, slug);
    else void verify(undefined, slug);
  }

  async function verify(e?: React.FormEvent, chosen = org) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const out =
        mode === "otp"
          ? await api<LoginOut>("admin", "/auth/otp/verify", { body: { phone: normalisePhone(phone), otp: otp.trim() }, auth: false, org: chosen })
          : await api<LoginOut>("admin", "/auth/login", { body: { phone: normalisePhone(phone), password }, auth: false, org: chosen });
      await finish(out);
    } catch (err) {
      failed(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="Builder Admin"
      title="Your ventures, inventory and sales team in one console."
      blurb="Admins and managers log in with the mobile number their organization registered."
      points={[
        "Live KPIs, leads trend and the sales team leaderboard",
        "Plots, apartments and villas with form-based pricing",
        "Lead sources, routing rules and who can use the mobile CRM",
      ]}
    >
      <h2 className="text-2xl font-extrabold text-navy">Admin login</h2>
      <p className="mt-1 mb-6 text-sm text-muted">Use the mobile number on your admin account.</p>
      {notice && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}
      <Tabs
        value={mode}
        onChange={(v) => {
          setMode(v);
          setError(null);
          setCompanies(null);
        }}
        items={[
          { value: "otp", label: "OTP" },
          { value: "password", label: "Password" },
        ]}
      />
      <ErrorBox error={error} />
      <form onSubmit={mode === "otp" && !sent ? sendOtp : verify} className="space-y-4">
        <Field label="Mobile number">
          <Input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 00999"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setSent(false);
              setOrg("");
              setCompanies(null);
            }}
            required
          />
        </Field>
        {companies && (
          <div className="rounded-xl border border-line bg-ice/60 p-3">
            <p className="mb-2 text-sm font-semibold text-navy">This number works with more than one builder. Which one?</p>
            <div className="space-y-2">
              {companies.map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  disabled={busy}
                  onClick={() => choose(c.slug)}
                  className="w-full rounded-lg border border-line bg-white px-3 py-2 text-left text-sm font-medium text-ink hover:border-royal hover:text-royal disabled:opacity-60"
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        )}
        {mode === "otp" && sent && (
          <Field label="OTP" hint={devOtp ? `Development server: the OTP is ${devOtp}` : "Sent by SMS to your number."}>
            <Input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} required autoFocus />
          </Field>
        )}
        {mode === "password" && (
          <Field label="Password">
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
        )}
        <Button className="w-full" busy={busy} type="submit">
          {mode === "otp" ? (sent ? "Verify and log in" : "Send OTP") : "Log in"}
        </Button>
        {mode === "otp" && sent && (
          <button type="button" className="w-full text-center text-sm font-medium text-royal" onClick={() => sendOtp()}>
            Send a new OTP
          </button>
        )}
      </form>
    </AuthFrame>
  );
}
