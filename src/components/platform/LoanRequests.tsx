"use client";

import { useCallback, useEffect, useState } from "react";
import { Phone, RefreshCw } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Field, Input, Select, Spinner, Table, Td, Textarea, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { inr, inrShort, titleCase, when } from "@/lib/format";

type Request = {
  id: number;
  org_name: string;
  lead_name: string;
  lead_phone: string;
  lead_email: string | null;
  venture: string;
  unit: string | null;
  property_type: string;
  bank: string | null;
  property_price: number;
  loan_amount: number;
  tenure_years: number;
  rep_name: string;
  rep_phone: string;
  fee_amount: number;
  link_url: string;
  sent_at: string | null;
  payment_status: string;
  payment_ref: string | null;
  paid_at: string | null;
  status: string;
  note: string;
  created_at: string;
  mode: "live" | "test";
};
type List = { items: Request[]; total: number; paid: number };

const PATH = "/platform/loan-requests";
const STATUSES = [
  ["new", "New"],
  ["contacted", "Contacted"],
  ["with_bank", "With the bank"],
  ["sanctioned", "Loan sanctioned"],
  ["disbursed", "Loan paid out"],
  ["dropped", "Not going ahead"],
] as const;

const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export function LoanRequests() {
  const [payment, setPayment] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Request | null>(null);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const list = useApi<List>("platform", PATH, { payment, status, q });
  const { reload } = list;

  /** Ask Razorpay which links were paid, then show the list again. */
  const check = useCallback(async () => {
    setChecking(true);
    try {
      const r = await api<{ failed: number }>("platform", `${PATH}/refresh`, { method: "POST" });
      setNotice(r.failed ? `Razorpay did not answer for ${r.failed} link${r.failed > 1 ? "s" : ""}. Try again in a moment.` : null);
      reload();
    } catch (e) {
      setNotice(`Payments could not be checked: ${e instanceof Error ? e.message : "unknown error"}`);
    } finally {
      setChecking(false);
    }
  }, [reload]);

  // Check once when the page opens, so "Paid" is up to date without a click.
  useEffect(() => {
    const t = setTimeout(check, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, []);

  const items = list.data?.items;
  const filtered = !!(payment || status || q);
  return (
    <>
      <Card
        pad={false}
        title={list.data ? `${list.data.total} request${list.data.total === 1 ? "" : "s"} · ${list.data.paid} paid` : "Loan requests"}
        actions={
          <Button size="sm" variant="secondary" busy={checking} onClick={check}>
            <RefreshCw className="size-4" /> Check payments
          </Button>
        }
      >
        <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search buyer, phone, bank, project" aria-label="Search" className="max-w-72" />
          <Select value={payment} onChange={(e) => setPayment(e.target.value)} aria-label="Fee" className="w-44">
            <option value="">Any payment</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Not paid</option>
          </Select>
          <Select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Follow-up" className="w-44">
            <option value="">Any follow-up</option>
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </Select>
        </div>
        <ErrorBox error={list.error} onRetry={reload} />
        {notice && <p className="px-4 py-2 text-sm text-amber-700">{notice}</p>}
        {list.loading && !list.data ? (
          <Spinner />
        ) : items?.length === 0 ? (
          <Empty title={filtered ? "Nothing matches" : "No loan requests yet"}>{filtered ? null : "A buyer appears here when a sales rep creates a loan fee link for them in the app."}</Empty>
        ) : (
          <Table head={["Buyer", "Bank wanted", "Loan", "Project", "Fee", "Follow-up"]}>
            {items?.map((r) => (
              <tr key={r.id}>
                <Td>
                  <button className="text-left font-semibold text-navy hover:text-royal" onClick={() => setOpen(r)}>
                    {r.lead_name}
                  </button>
                  <p className="whitespace-nowrap text-xs">
                    <a className="text-royal hover:underline" href={`tel:${r.lead_phone}`}>
                      {r.lead_phone}
                    </a>
                  </p>
                </Td>
                <Td>{r.bank ?? <span className="text-muted">Not decided</span>}</Td>
                <Td className="tabular whitespace-nowrap">
                  {inrShort(r.loan_amount)}
                  <p className="text-xs text-muted">{r.tenure_years} years</p>
                </Td>
                <Td>
                  {r.venture}
                  <p className="text-xs text-muted">
                    {r.org_name} · rep {r.rep_name}
                  </p>
                </Td>
                <Td className="whitespace-nowrap">
                  <FeeBadge r={r} />
                  <p className="mt-1 text-xs text-muted">{r.paid_at ? when(r.paid_at) : when(r.created_at)}</p>
                </Td>
                <Td>
                  <StatusSelect r={r} onSaved={reload} />
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.lead_name ?? ""} subtitle={open ? `${open.org_name} · ${open.venture}` : undefined}>
        {open && (
          <Details
            key={open.id}
            r={open}
            onSaved={() => {
              setOpen(null);
              reload();
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function FeeBadge({ r }: { r: Request }) {
  const paid = r.payment_status === "paid";
  const label = paid ? "Paid" : r.payment_status !== "created" ? titleCase(r.payment_status) : r.sent_at ? "Sent" : "Not sent yet";
  return (
    <span className="flex gap-1.5">
      <Badge tone={paid ? "green" : r.payment_status !== "created" ? "red" : r.sent_at ? "amber" : "slate"}>
        {inr(r.fee_amount)} · {label}
      </Badge>
      {r.mode === "test" && <Badge tone="blue">Test</Badge>}
    </span>
  );
}

function StatusSelect({ r, onSaved }: { r: Request; onSaved: () => void }) {
  const { busy, run } = useAction();
  return (
    <Select
      value={r.status}
      disabled={busy}
      className="w-40"
      aria-label={`Follow-up for ${r.lead_name}`}
      onChange={async (e) => {
        const body = { status: e.target.value };
        const ok = await run(() => api("platform", `${PATH}/${r.id}`, { method: "PATCH", body }), "Follow-up saved");
        if (ok) onSaved();
      }}
    >
      {STATUSES.map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </Select>
  );
}

function Details({ r, onSaved }: { r: Request; onSaved: () => void }) {
  const [note, setNote] = useState(r.note);
  const { busy, run } = useAction();
  const rows: [string, React.ReactNode][] = [
    ["Email", r.lead_email ?? "Not given"],
    ["Bank wanted", r.bank ?? "Not decided"],
    ["Loan needed", `${inr(r.loan_amount)} for ${r.tenure_years} years`],
    ["Property", `${r.unit ?? titleCase(r.property_type)} · ${inr(r.property_price)}`],
    ["Project", `${r.venture} (${r.org_name})`],
    ["Sales rep", <a key="rep" className="text-royal hover:underline" href={`tel:${r.rep_phone}`}>{r.rep_name} · {r.rep_phone}</a>],
    ["Fee", r.payment_status === "paid" ? `${inr(r.fee_amount)} paid ${when(r.paid_at)}` : `${inr(r.fee_amount)} not paid`],
    ["Razorpay payment", r.payment_ref ?? <a key="link" className="text-royal hover:underline" href={r.link_url} target="_blank" rel="noreferrer">{r.link_url}</a>],
  ];
  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <a href={`tel:${r.lead_phone}`} className="inline-flex items-center gap-2 rounded-lg bg-royal px-3.5 py-2 text-sm font-semibold text-white">
          <Phone className="size-4" /> {r.lead_phone}
        </a>
        <a href={waLink(r.lead_phone)} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-navy">
          WhatsApp
        </a>
      </div>
      <dl className="divide-y divide-line text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[130px_1fr] gap-3 py-2.5">
            <dt className="text-muted">{k}</dt>
            <dd className="break-words text-navy">{v}</dd>
          </div>
        ))}
      </dl>
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run(() => api("platform", `${PATH}/${r.id}`, { method: "PATCH", body: { note } }), "Note saved");
          if (ok) onSaved();
        }}
      >
        <Field label="Note" hint="Only RealFunnel sees this.">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} maxLength={2000} />
        </Field>
        <Button type="submit" busy={busy}>
          Save note
        </Button>
      </form>
    </div>
  );
}
