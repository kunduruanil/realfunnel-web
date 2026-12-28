"use client";

import { useCallback, useEffect, useState } from "react";
import { Phone, RefreshCw } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Input, PageHeader, Select, Spinner, Stat, Table, Td } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { inr, when } from "@/lib/format";
import type { Venture } from "@/lib/types";

type State = "waiting" | "paid" | "refund_check" | "expired" | "released";
type TokenPayment = {
  id: number;
  state: State;
  amount: number;
  lead_name: string;
  lead_phone: string;
  unit: string;
  unit_price: number;
  venture: string;
  rep_name: string;
  rep_phone: string;
  payment_link_url: string | null;
  payment_ref: string | null;
  paid_online: boolean;
  receipt_no: string | null;
  created_at: string;
  expires_at: string;
  paid_at: string | null;
};
type List = { items: TokenPayment[]; totals: Record<State, { count: number; amount: number }> };

const PATH = "/admin/token-payments";
const STATES: Record<State, { label: string; tone: "green" | "amber" | "red" | "slate" }> = {
  paid: { label: "Paid", tone: "green" },
  waiting: { label: "Waiting for payment", tone: "amber" },
  refund_check: { label: "Paid, then released", tone: "red" },
  expired: { label: "Expired, not paid", tone: "slate" },
  released: { label: "Released, not paid", tone: "slate" },
};

export default function TokenPaymentsPage() {
  const [state, setState] = useState("");
  const [ventureId, setVentureId] = useState("");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<TokenPayment | null>(null);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const list = useApi<List>("admin", PATH, { state, venture_id: ventureId, q });
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const { reload } = list;

  /** Ask Razorpay which links were paid, then show the list again. */
  const check = useCallback(async () => {
    setChecking(true);
    try {
      const r = await api<{ failed: number }>("admin", `${PATH}/refresh`, { method: "POST" });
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

  const totals = list.data?.totals;
  const items = list.data?.items;
  const filtered = !!(state || ventureId || q);
  const stat = (s: State) => ({ value: totals ? inr(totals[s].amount) : "—", hint: totals ? `${totals[s].count} token${totals[s].count === 1 ? "" : "s"}` : "" });
  return (
    <>
      <PageHeader
        module="Sales"
        title="Token Payments"
        subtitle="Units held by your sales team and the token each buyer owes or has paid."
        actions={
          <Button variant="secondary" busy={checking} onClick={check}>
            <RefreshCw className="size-4" /> Check payments
          </Button>
        }
      />
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label="Paid" tone="emerald" {...stat("paid")} />
        <Stat label="Waiting for payment" tone="amber" {...stat("waiting")} />
        <Stat label="Paid, then released" tone="navy" value={stat("refund_check").value} hint={totals?.refund_check.count ? `${stat("refund_check").hint} · check the refund` : stat("refund_check").hint} />
      </div>
      <Card pad={false}>
        <div className="flex flex-wrap gap-2 border-b border-line px-4 py-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search buyer, phone, rep, receipt" aria-label="Search" className="max-w-72" />
          <Select value={state} onChange={(e) => setState(e.target.value)} aria-label="Status" className="w-52">
            <option value="">Any status</option>
            {Object.entries(STATES).map(([v, s]) => (
              <option key={v} value={v}>
                {s.label}
              </option>
            ))}
          </Select>
          <Select value={ventureId} onChange={(e) => setVentureId(e.target.value)} aria-label="Venture" className="w-56">
            <option value="">All ventures</option>
            {ventures.data?.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        </div>
        <ErrorBox error={list.error} onRetry={reload} />
        {notice && <p className="px-4 py-2 text-sm text-amber-700">{notice}</p>}
        {list.loading && !list.data ? (
          <Spinner />
        ) : items?.length === 0 ? (
          <Empty title={filtered ? "Nothing matches" : "No tokens yet"}>{filtered ? null : "A token appears here when a sales rep holds a unit for a buyer in the app."}</Empty>
        ) : (
          <Table head={["Buyer", "Unit", "Token", "Status", "Sales rep", "Held on"]}>
            {items?.map((t) => (
              <tr key={t.id}>
                <Td>
                  <button className="text-left font-semibold text-navy hover:text-royal" onClick={() => setOpen(t)}>
                    {t.lead_name}
                  </button>
                  <p className="whitespace-nowrap text-xs">
                    <a className="text-royal hover:underline" href={`tel:${t.lead_phone}`}>
                      {t.lead_phone}
                    </a>
                  </p>
                </Td>
                <Td>
                  {t.unit}
                  <p className="text-xs text-muted">{t.venture}</p>
                </Td>
                <Td className="tabular whitespace-nowrap font-semibold text-navy">{inr(t.amount)}</Td>
                <Td>
                  <Badge tone={STATES[t.state].tone}>{STATES[t.state].label}</Badge>
                  <p className="mt-1 whitespace-nowrap text-xs text-muted">{statusLine(t)}</p>
                </Td>
                <Td>{t.rep_name}</Td>
                <Td className="whitespace-nowrap text-xs text-muted">{when(t.created_at)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Drawer open={!!open} onClose={() => setOpen(null)} title={open?.lead_name ?? ""} subtitle={open ? `${open.unit} · ${open.venture}` : undefined}>
        {open && <Details t={open} />}
      </Drawer>
    </>
  );
}

/** The small line under the status badge. */
function statusLine(t: TokenPayment): string {
  if (t.paid_at) return `${when(t.paid_at)} · ${t.paid_online ? "Razorpay" : "marked by rep"}`;
  if (t.state === "waiting") return t.payment_link_url ? `Link created · until ${when(t.expires_at)}` : `No link yet · until ${when(t.expires_at)}`;
  return t.payment_link_url ? "Link was created" : "No link was created";
}

function Details({ t }: { t: TokenPayment }) {
  const rows: [string, React.ReactNode][] = [
    ["Status", <Badge key="s" tone={STATES[t.state].tone}>{STATES[t.state].label}</Badge>],
    ["Token", inr(t.amount)],
    ["Unit price", inr(t.unit_price)],
    ["Sales rep", <a key="r" className="text-royal hover:underline" href={`tel:${t.rep_phone}`}>{t.rep_name} · {t.rep_phone}</a>],
    ["Held on", when(t.created_at)],
    ["Held until", t.state === "paid" ? "Kept until a rep releases it" : when(t.expires_at)],
    ["Paid on", t.paid_at ? when(t.paid_at) : "Not paid"],
    ["Paid through", t.paid_at ? (t.paid_online ? "Razorpay link" : "Marked paid by the sales rep") : "—"],
    ["Payment reference", t.payment_ref ?? "—"],
    ["Receipt", t.receipt_no ?? "—"],
    ["Payment link", t.payment_link_url ? <a key="l" className="text-royal hover:underline" href={t.payment_link_url} target="_blank" rel="noreferrer">{t.payment_link_url}</a> : "Not created"],
  ];
  return (
    <div className="space-y-5">
      <a href={`tel:${t.lead_phone}`} className="inline-flex items-center gap-2 rounded-lg bg-royal px-3.5 py-2 text-sm font-semibold text-white">
        <Phone className="size-4" /> {t.lead_phone}
      </a>
      {t.state === "refund_check" && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">This buyer paid, and the unit was then released. Check that the token was refunded. RealFunnel does not send refunds.</p>
      )}
      {t.paid_at && !t.paid_online && (
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">The sales rep entered this payment. Check the reference against your bank statement.</p>
      )}
      <dl className="divide-y divide-line text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="grid grid-cols-[130px_1fr] gap-3 py-2.5">
            <dt className="text-muted">{k}</dt>
            <dd className="break-words text-navy">{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
