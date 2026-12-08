"use client";

import { Suspense, use, useEffect, useState } from "react";
import { browser } from "react-dom";
import { useRouter } from "next/navigation";
import { AuthFrame } from "@/components/AuthFrame";
import { Button, ErrorBox, Field, Input } from "@/components/ui";
import { api, getSession, saveSession } from "@/lib/api";

type Verify = { access_token: string; email: string; expires_in: number };

export default function PlatformLogin() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <PlatformLoginForm />
    </Suspense>
  );
}

function PlatformLoginForm() {
  use(browser("Reads the saved organization and the expired-session flag from the browser."));
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice] = useState(() => (window.location.search.includes("expired") ? "Your platform session ended. Log in with a new email code." : null));

  useEffect(() => {
    if (getSession("platform")) router.replace("/platform/overview");
  }, [router]);

  async function send(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api("platform", "/platform/auth/email/request", { body: { email: email.trim() }, auth: false });
      setSent(true);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const out = await api<Verify>("platform", "/platform/auth/email/verify", { body: { email: email.trim(), code: code.trim() }, auth: false });
      saveSession("platform", out.access_token, { email: out.email });
      router.replace("/platform/overview");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="Platform console"
      title="Organizations, databases and storage, provisioned in one step."
      blurb="Restricted to the RealFunnel platform owner. Every login needs a new code sent to that mailbox."
      points={[
        "Create organizations with their own Postgres database and S3 bucket",
        "Change plans and connection pools, suspend or reactivate",
        "Platform config, service health and the audit trail",
      ]}
    >
      <h2 className="text-2xl font-extrabold text-navy">Platform login</h2>
      <p className="mt-1 mb-6 text-sm text-muted">Type the platform owner email. We send a 6-digit code to it.</p>
      {notice && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{notice}</p>}
      <ErrorBox error={error} />
      <form onSubmit={sent ? verify : send} className="space-y-4">
        <Field label="Email">
          <Input
            type="email"
            autoComplete="email"
            placeholder="name@company.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setSent(false);
            }}
            required
          />
        </Field>
        {sent && (
          <Field label="Code from the email" hint="Valid for 10 minutes, works once.">
            <Input inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} required autoFocus />
          </Field>
        )}
        <Button className="w-full" busy={busy} type="submit">
          {sent ? "Verify and log in" : "Email me a code"}
        </Button>
        {sent && (
          <button type="button" className="w-full text-center text-sm font-medium text-royal" onClick={() => send()}>
            Send a new code
          </button>
        )}
      </form>
    </AuthFrame>
  );
}
