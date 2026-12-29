"use client";

import { useState } from "react";
import { Copy, Phone } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Field, Select, Spinner, Stat, Table, Td, Textarea, confirmText, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { num, when } from "@/lib/format";

type Setup = {
  id: number;
  org_name: string;
  source: string;
  page_link: string | null;
  contact_name: string;
  contact_phone: string;
  status: "new" | "scheduled" | "live" | "dropped";
  note: string;
  /** Secret address for this builder's Make scenario; null once disconnected. */
  webhook_url: string | null;
};
type Item = {
  org_slug: string;
  org_name: string;
  connection_id: number;
  source: string;
  name: string;
  provider: string;
  status: string;
  error: string | null;
  last_lead_at: string | null;
  leads_total: number;
  leads_30d: number;
  /** Leads held until the builder chooses a venture. */
  waiting: number;
  /** What RealFunnel needs to connect it in Make; null for sources the builder connects alone. */
  setup: Setup | null;
};
type Data = {
  items: Item[];
  unreachable: string[];
  make: { connections: number; connections_limit: number; leads_30d: number; leads_limit: number };
};

const LABEL = { new: "New", scheduled: "Call planned", live: "Live", dropped: "Not going ahead" } as const;
const STATE: Record<string, { label: string; tone: "green" | "amber" | "red" | "slate" }> = {
  connected: { label: "Connected", tone: "green" },
  pending: { label: "To connect", tone: "amber" },
  error: { label: "Needs attention", tone: "red" },
  disconnected: { label: "Disconnected", tone: "slate" },
};
/** Fields to add in Make's HTTP step, and what each holds. */
const FIELDS: Record<string, [string, string][]> = {
  "Meta Ads": [
    ["name", "Full name from the form"],
    ["phone", "Phone number from the form"],
    ["email", "Email from the form"],
    ["external_id", "Lead ID"],
    ["platform", "Platform (fb or ig), if Make shows it"],
    ["page_name", "Type the Page's name yourself"],
  ],
  WhatsApp: [
    ["name", "Sender's profile name"],
    ["phone", "Sender's number"],
    ["message", "Message text"],
    ["external_id", "Sender's number again"],
    ["page_name", "Type the builder's number yourself"],
  ],
};

export function LeadConnections() {
  const list = useApi<Data>("platform", "/platform/lead-connections");
  const [open, setOpen] = useState<Item | null>(null);
  const { items = [], unreachable = [], make } = list.data ?? {};
  const on = items.filter((c) => c.status !== "disconnected");
  const toConnect = on.filter((c) => c.status === "pending" && c.provider === "managed").length;
  const full = !!make && (make.connections + toConnect > make.connections_limit || make.leads_30d >= make.leads_limit * 0.8);
  const done = () => {
    setOpen(null);
    list.reload();
  };
  return (
    <>
      <ErrorBox error={list.error} onRetry={list.reload} />
      {list.loading && !list.data && <Spinner />}
      {make && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat label="Builders connected" value={num(new Set(on.map((c) => c.org_slug)).size)} />
            <Stat label="Connections" value={num(on.length)} hint={`${toConnect} waiting for you`} />
            <Stat label="Leads in 30 days" value={num(items.reduce((n, c) => n + c.leads_30d, 0))} />
            <Stat label="Make free plan" value={`${make.connections} of ${make.connections_limit}`} hint={`connections · about ${num(make.leads_30d)} of ${num(make.leads_limit)} leads`} tone={full ? "amber" : "royal"} />
          </div>
          {full && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Make&apos;s free plan does not cover everything here. Upgrade it to connect the ones waiting, or to keep leads coming.</p>}
          {unreachable.length > 0 && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Could not read: {unreachable.join(", ")}. The numbers above leave them out.</p>}
          <Card pad={false} title="All connections">
            {items.length === 0 ? (
              <Empty title="No connections yet">A builder&apos;s connection appears here as soon as they click Connect in Lead Sources.</Empty>
            ) : (
              <Table head={["Builder", "Connection", "Status", "Leads, 30 days", "All leads", "Last lead"]}>
                {items.map((c) => (
                  <tr key={`${c.org_slug}/${c.connection_id}`}>
                    <Td>
                      <button className="text-left font-semibold text-navy hover:text-royal" onClick={() => setOpen(c)}>
                        {c.org_name}
                      </button>
                    </Td>
                    <Td>
                      {c.name}
                      <p className="text-xs text-muted">{c.source}</p>
                    </Td>
                    <Td>
                      <Badge tone={STATE[c.status]?.tone ?? "slate"}>{STATE[c.status]?.label ?? c.status}</Badge>
                    </Td>
                    <Td className="tabular">
                      {num(c.leads_30d)}
                      {c.waiting > 0 && <p className="text-xs text-amber-700">{num(c.waiting)} waiting for a venture</p>}
                    </Td>
                    <Td className="tabular">{num(c.leads_total)}</Td>
                    <Td className="whitespace-nowrap">{c.last_lead_at ? when(c.last_lead_at) : <span className="text-muted">None yet</span>}</Td>
                  </tr>
                ))}
              </Table>
            )}
          </Card>
        </>
      )}
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""} subtitle={open ? `${open.org_name} · ${open.source}` : undefined}>
        {open && <Details key={`${open.org_slug}/${open.connection_id}`} c={open} onDone={done} />}
      </Drawer>
    </>
  );
}

function Details({ c, onDone }: { c: Item; onDone: () => void }) {
  const { busy, run } = useAction();
  async function stop() {
    if (!confirmText(`Disconnect ${c.name} of ${c.org_name}? New leads stop at once. The builder sees that RealFunnel disconnected it and can connect again.`)) return;
    const body = { org_slug: c.org_slug, connection_id: c.connection_id };
    if (await run(() => api("platform", "/platform/lead-connections/disconnect", { body }), "Disconnected")) onDone();
  }
  return (
    <div className="space-y-5 text-sm">
      {c.error && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">{c.error}</p>}
      {c.setup && <MakeSetup s={c.setup} onDone={onDone} />}
      {c.status === "disconnected" ? (
        c.setup && <p className="text-muted">Switch its scenario off in Make too, so it stops using credits.</p>
      ) : (
        <div className="border-t border-line pt-5">
          <Button variant="danger" onClick={stop} busy={busy}>
            Disconnect
          </Button>
        </div>
      )}
    </div>
  );
}

function MakeSetup({ s, onDone }: { s: Setup; onDone: () => void }) {
  const [status, setStatus] = useState(s.status);
  const [note, setNote] = useState(s.note);
  const { busy, run } = useAction();
  async function save() {
    const body = { note, ...(status !== s.status && status !== "live" ? { status } : {}) };
    if (await run(() => api("platform", `/platform/lead-setups/${s.id}`, { method: "PATCH", body }), "Saved")) onDone();
  }
  return (
    <>
      <a href={`tel:${s.contact_phone}`} className="inline-flex items-center gap-2 rounded-lg bg-royal px-3.5 py-2 font-semibold text-white">
        <Phone className="size-4" /> {s.contact_name} · {s.contact_phone}
      </a>
      {s.page_link && /^https?:\/\//.test(s.page_link) && (
        <p>
          <a href={s.page_link} target="_blank" rel="noreferrer" className="break-all text-royal hover:underline">
            {s.page_link}
          </a>
        </p>
      )}
      {s.webhook_url && (
        <div>
          <h3 className="font-semibold text-navy">In Make, for this builder only</h3>
          <ol className="mt-2 list-decimal space-y-2 pl-5">
            <li>Copy your template scenario and name it {s.org_name}.</li>
            <li>In the first step, the builder signs in personally. Do not take their password.</li>
            <li>
              In HTTP (Make a request), method POST, paste this address:
              <Button size="sm" variant="secondary" className="mt-1.5" onClick={() => run(() => navigator.clipboard.writeText(s.webhook_url!), "Address copied")}>
                <Copy className="size-4" /> Copy address
              </Button>
            </li>
            <li>
              Body type application/x-www-form-urlencoded, with these fields:
              <dl className="mt-1.5 divide-y divide-line rounded-lg border border-line">
                {(FIELDS[s.source] ?? []).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[110px_1fr] gap-2 px-3 py-1.5">
                    <dt className="font-mono text-xs">{k}</dt>
                    <dd className="text-muted">{v}</dd>
                  </div>
                ))}
              </dl>
            </li>
            <li>Switch the scenario on and send a test lead with a real phone number. The status here then changes to Connected.</li>
          </ol>
          <p className="mt-2 text-xs text-muted">Keep the address private: anyone who has it can add leads.</p>
        </div>
      )}
      <Field label="Status">
        <Select value={status} onChange={(e) => setStatus(e.target.value as Setup["status"])}>
          {(Object.keys(LABEL) as Setup["status"][]).map((k) => (
            <option key={k} value={k} disabled={k === "live" && s.status !== "live"}>
              {LABEL[k]}
              {k === "live" && s.status !== "live" ? " (set by the first lead)" : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Note">
        <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={2000} />
      </Field>
      <Button onClick={save} busy={busy}>
        Save
      </Button>
    </>
  );
}
