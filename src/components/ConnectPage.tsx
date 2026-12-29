"use client";

import { useState } from "react";
import { Button, Drawer, Field, Input, Select, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import type { User, Venture } from "@/lib/types";

/** Words for each source RealFunnel connects on request. */
export const MANAGED: Record<string, { button: string; name: string; hint: string; next: string }> = {
  "Meta Ads": {
    button: "Connect Facebook Page",
    name: "Facebook Page name",
    hint: "Leads from this Page's Facebook and Instagram lead forms come in.",
    next: "We call you to sign in to Facebook once. Never share your password with anyone, including us.",
  },
  WhatsApp: {
    button: "Connect WhatsApp number",
    name: "WhatsApp Business number",
    hint: "People who message this number become leads.",
    next: "We call you to sign in once and check that your number can be connected. Never share your password with anyone, including us.",
  },
};

type Props = { source: string; ventures: Venture[]; reps: User[]; onClose: () => void; onSaved: () => void };

/** One short form: the builder names the Page, the venture and the reps; RealFunnel makes the connection. */
export function ConnectPageDrawer({ open, ...p }: Props & { open: boolean }) {
  return (
    <Drawer open={open} onClose={p.onClose} title={MANAGED[p.source]?.button ?? "Connect"} subtitle="Takes a minute. RealFunnel does the rest.">
      {open && <Form {...p} />}
    </Drawer>
  );
}

function Form({ source, ventures, reps, onClose, onSaved }: Props) {
  const w = MANAGED[source];
  const [f, setF] = useState({ page_name: "", page_link: "", venture_id: ventures.length === 1 ? String(ventures[0].id) : "" });
  const [pick, setPick] = useState<number[]>([]);
  const [agree, setAgree] = useState(false);
  const { busy, run } = useAction();

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const body = { source, page_name: f.page_name, page_link: f.page_link || null, venture_id: Number(f.venture_id), user_ids: pick, agree };
    const r = await run(() => api("admin", "/admin/lead-sources/request", { body }), "Request sent. We will call you to finish the connection.");
    if (r) {
      onSaved();
      onClose();
    }
  }

  return (
    <form onSubmit={send} className="space-y-4">
      <Field label={w.name} hint={w.hint}>
        <Input value={f.page_name} onChange={(e) => setF({ ...f, page_name: e.target.value })} required minLength={2} maxLength={160} />
      </Field>
      {source === "Meta Ads" && (
        <Field label="Page link (optional)">
          <Input value={f.page_link} onChange={(e) => setF({ ...f, page_link: e.target.value })} type="url" maxLength={300} placeholder="https://www.facebook.com/…" />
        </Field>
      )}
      <Field label="Venture">
        <Select value={f.venture_id} onChange={(e) => setF({ ...f, venture_id: e.target.value })} required>
          <option value="">Choose a venture</option>
          {ventures.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </Select>
      </Field>
      <fieldset>
        <legend className="mb-1.5 text-xs font-semibold text-slate-700">Reps who get these leads, in turn</legend>
        <div className="max-h-52 space-y-1.5 overflow-y-auto">
          {reps.map((u) => (
            <label key={u.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2 text-sm hover:bg-slate-50">
              <input
                type="checkbox"
                className="size-4 accent-royal"
                checked={pick.includes(u.id)}
                onChange={(e) => setPick(e.target.checked ? [...pick, u.id] : pick.filter((x) => x !== u.id))}
              />
              {u.name}
            </label>
          ))}
          {!reps.length && <p className="text-sm text-muted">No active sales reps. Add them under Sales Team & Access.</p>}
        </div>
      </fieldset>
      <label className="flex cursor-pointer items-start gap-3 text-sm">
        <input type="checkbox" className="mt-0.5 size-4 accent-royal" checked={agree} onChange={(e) => setAgree(e.target.checked)} required />
        <span>I allow RealFunnel to receive these leads for us. They pass through RealFunnel&apos;s account on Make (make.com).</span>
      </label>
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-muted">{w.next}</p>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          Send request
        </Button>
      </div>
    </form>
  );
}
