"use client";

import { useState } from "react";
import { Copy, Phone } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Field, Select, Spinner, Table, Td, Textarea, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { when } from "@/lib/format";

type Setup = {
  id: number;
  org_name: string;
  source: string;
  page_name: string;
  page_link: string | null;
  venture: string;
  contact_name: string;
  contact_phone: string;
  status: "new" | "scheduled" | "live" | "dropped";
  note: string;
  last_received_at: string | null;
  created_at: string;
  /** Secret address for this builder's Make scenario; null once the builder disconnected it. */
  webhook_url: string | null;
};

const PATH = "/platform/lead-setups";
const LABEL = { new: "New", scheduled: "Call planned", live: "Live", dropped: "Not going ahead" } as const;
const TONE = { new: "amber", scheduled: "blue", live: "green", dropped: "slate" } as const;
/** Fields to add in Make's HTTP step, and what each holds. */
const FIELDS: Record<string, [string, string][]> = {
  "Meta Ads": [
    ["name", "Full name from the form"],
    ["phone", "Phone number from the form"],
    ["email", "Email from the form"],
    ["external_id", "Lead ID"],
    ["platform", "Platform (fb or ig), if Make shows it"],
  ],
  WhatsApp: [
    ["name", "Sender's profile name"],
    ["phone", "Sender's number"],
    ["message", "Message text"],
    ["external_id", "Sender's number again"],
  ],
};

export function LeadSetups() {
  const list = useApi<Setup[]>("platform", PATH);
  const [open, setOpen] = useState<Setup | null>(null);
  const live = list.data?.filter((s) => s.status === "live" && s.webhook_url).length ?? 0;
  return (
    <>
      <Card pad={false} title={list.data ? `${list.data.length} connection${list.data.length === 1 ? "" : "s"} · ${live} live` : "Connections"}>
        <p className="border-b border-line px-4 py-3 text-sm text-muted">Make&apos;s free plan runs 2 active scenarios, one for each connection here. Upgrade Make before the third.</p>
        <ErrorBox error={list.error} onRetry={list.reload} />
        {list.loading && !list.data ? (
          <Spinner />
        ) : list.data?.length === 0 ? (
          <Empty title="No requests yet">A builder appears here after asking for a connection in Lead Sources.</Empty>
        ) : (
          <Table head={["Builder", "To connect", "Contact", "Status", "Last lead"]}>
            {list.data?.map((s) => (
              <tr key={s.id}>
                <Td>
                  <button className="text-left font-semibold text-navy hover:text-royal" onClick={() => setOpen(s)}>
                    {s.org_name}
                  </button>
                  <p className="text-xs text-muted">{s.venture}</p>
                </Td>
                <Td>
                  {s.page_name}
                  <p className="text-xs text-muted">{s.source}</p>
                </Td>
                <Td>
                  {s.contact_name}
                  <p className="whitespace-nowrap text-xs">
                    <a className="text-royal hover:underline" href={`tel:${s.contact_phone}`}>
                      {s.contact_phone}
                    </a>
                  </p>
                </Td>
                <Td>
                  <Badge tone={s.webhook_url ? TONE[s.status] : "slate"}>{s.webhook_url ? LABEL[s.status] : "Disconnected"}</Badge>
                </Td>
                <Td className="whitespace-nowrap">{s.last_received_at ? when(s.last_received_at) : <span className="text-muted">None yet</span>}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.page_name ?? ""} subtitle={open ? `${open.org_name} · ${open.source}` : undefined}>
        {open && (
          <Details
            key={open.id}
            s={open}
            onSaved={() => {
              setOpen(null);
              list.reload();
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function Details({ s, onSaved }: { s: Setup; onSaved: () => void }) {
  const [status, setStatus] = useState(s.status);
  const [note, setNote] = useState(s.note);
  const { busy, run } = useAction();
  async function save() {
    const body = { note, ...(status !== s.status && status !== "live" ? { status } : {}) };
    if (await run(() => api("platform", `${PATH}/${s.id}`, { method: "PATCH", body }), "Saved")) onSaved();
  }
  return (
    <div className="space-y-5 text-sm">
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
      {s.webhook_url ? (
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
            <li>Switch the scenario on and send a test lead with a real phone number. The status here then changes to Live.</li>
          </ol>
          <p className="mt-2 text-xs text-muted">Keep the address private: anyone who has it can add leads.</p>
        </div>
      ) : (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">The builder disconnected this. Switch its scenario off in Make.</p>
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
    </div>
  );
}
