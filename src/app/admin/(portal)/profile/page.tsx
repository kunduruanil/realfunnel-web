"use client";

import { useState } from "react";
import { Button, Card, ErrorBox, Field, Input, PageHeader, Spinner, useAction } from "@/components/ui";
import { api, getSession, saveSession, useApi } from "@/lib/api";
import { titleCase } from "@/lib/format";

type Profile = { id: number; name: string; phone: string; email: string | null; role: string; has_password: boolean };

export default function ProfilePage() {
  const p = useApi<Profile>("admin", "/admin/profile");
  if (p.error) return <ErrorBox error={p.error} onRetry={p.reload} />;
  if (!p.data) return <Spinner />;
  return (
    <>
      <PageHeader title="My Profile" subtitle={`${titleCase(p.data.role)} · ${p.data.phone}`} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Details profile={p.data} onSaved={p.reload} />
        <Password hasPassword={p.data.has_password} onSaved={p.reload} />
      </div>
    </>
  );
}

function Details({ profile, onSaved }: { profile: Profile; onSaved: () => void }) {
  const [f, setF] = useState({ name: profile.name, email: profile.email ?? "" });
  const { busy, run } = useAction();
  return (
    <Card title="Your details">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const r = await run(() => api<Profile>("admin", "/admin/profile", { method: "PATCH", body: { name: f.name, email: f.email || null } }), "Profile saved");
          if (r) {
            const s = getSession("admin");
            if (s) saveSession("admin", s.token, { ...s.user, name: r.name, email: r.email }, s.org);
            onSaved();
          }
        }}
        className="space-y-4"
      >
        <Field label="Name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
        </Field>
        <Field label="Email">
          <Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </Field>
        <Field label="Mobile number" hint="Ask another admin to change it.">
          <Input value={profile.phone} disabled />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" busy={busy}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
}

function Password({ hasPassword, onSaved }: { hasPassword: boolean; onSaved: () => void }) {
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const { busy, run } = useAction();
  return (
    <Card title={hasPassword ? "Change password" : "Set a password"}>
      <p className="mb-4 text-sm text-muted">Optional. With a password you can log in without waiting for an OTP.</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (next !== again) return;
          const r = await run(() => api("admin", "/admin/profile/password", { body: { current_password: hasPassword ? cur : null, new_password: next } }), "Password saved");
          if (r !== undefined) {
            setCur("");
            setNext("");
            setAgain("");
            onSaved();
          }
        }}
        className="space-y-4"
      >
        {hasPassword && (
          <Field label="Current password">
            <Input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required />
          </Field>
        )}
        <Field label="New password" hint="At least 8 characters.">
          <Input type="password" autoComplete="new-password" minLength={8} value={next} onChange={(e) => setNext(e.target.value)} required />
        </Field>
        <Field label="New password again" hint={again && next !== again ? "Passwords do not match" : undefined}>
          <Input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required />
        </Field>
        <div className="flex justify-end">
          <Button type="submit" busy={busy} disabled={!next || next !== again}>
            Save password
          </Button>
        </div>
      </form>
    </Card>
  );
}
