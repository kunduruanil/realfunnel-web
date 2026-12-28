"use client";

import { useState } from "react";
import { Plus, CreditCard, HardDrive, Pencil, Trash2 } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Field, Input, PageHeader, Spinner, Tabs, Toggle, confirmText, useAction } from "@/components/ui";
import { TokenPayments } from "@/components/payments/TokenPayments";
import { api, useApi } from "@/lib/api";
import { inr, when } from "@/lib/format";
import type { Client, Venture } from "@/lib/types";

type Payment = { key_id: string; key_secret_set?: boolean; token_min_amount?: number; active: boolean; org_default?: boolean; updated_at?: string } | null;
type Storage = { base_url: string; documents_folder: string; active: boolean; provider?: string; updated_at?: string } | null;

export default function ClientsPage() {
  const [tab, setTab] = useState<"payments" | "accounts">("payments");
  return (
    <>
      <PageHeader title="Clients & Payments" subtitle="See who has paid their token, and set where the money goes." />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "payments", label: "Token payments" },
          { value: "accounts", label: "Razorpay setup" },
        ]}
      />
      {tab === "payments" ? <TokenPayments /> : <Accounts />}
    </>
  );
}

/** Builder companies with their Razorpay account and document storage. */
function Accounts() {
  const clients = useApi<Client[]>("admin", "/admin/clients");
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const [name, setName] = useState<{ client?: Client } | null>(null);
  const [pay, setPay] = useState<Client | null>(null);
  const [store, setStore] = useState<Client | null>(null);
  const { run } = useAction();

  async function remove(c: Client) {
    if (!confirmText(`Delete ${c.name}?`)) return;
    await run(() => api("admin", `/admin/clients/${c.id}`, { method: "DELETE" }), "Company deleted");
    clients.reload();
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">Save the Razorpay account that receives token payments. One account can serve every venture.</p>
        <Button variant="secondary" onClick={() => setName({})}>
          <Plus className="size-4" /> Add builder company
        </Button>
      </div>
      <ErrorBox error={clients.error} onRetry={clients.reload} />
      {clients.loading && !clients.data && <Spinner />}
      {clients.data?.length === 0 && <Empty title="No builder company yet" />}
      <div className="grid gap-4 lg:grid-cols-2">
        {clients.data?.map((c) => (
          <Card
            key={c.id}
            title={c.name}
            actions={
              <>
                <Button size="sm" variant="ghost" onClick={() => setName({ client: c })} aria-label="Rename">
                  <Pencil className="size-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remove(c)} aria-label="Delete" disabled={c.venture_ids.length > 0} title={c.venture_ids.length ? "Move its ventures first" : "Delete"}>
                  <Trash2 className="size-4 text-red-500" />
                </Button>
              </>
            }
          >
            <p className="text-sm text-muted">
              Ventures: {c.venture_ids.length ? c.venture_ids.map((id) => ventures.data?.find((v) => v.id === id)?.name ?? `#${id}`).join(", ") : "none"}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <button onClick={() => setPay(c)} className="rounded-lg border border-line p-3 text-left hover:border-royal/50">
                <CreditCard className="size-4 text-royal" />
                <p className="mt-2 text-sm font-semibold text-navy">Razorpay</p>
                <Badge tone={c.payment_account_configured || c.payment_account_shared_from ? "green" : "amber"}>
                  {c.payment_account_configured ? "Configured" : c.payment_account_shared_from ? `Uses ${c.payment_account_shared_from}` : "Not set"}
                </Badge>
              </button>
              <button onClick={() => setStore(c)} className="rounded-lg border border-line p-3 text-left hover:border-royal/50">
                <HardDrive className="size-4 text-royal" />
                <p className="mt-2 text-sm font-semibold text-navy">Document storage</p>
                <Badge tone={c.storage_configured ? "green" : "amber"}>{c.storage_configured ? "Configured" : "Not set"}</Badge>
              </button>
            </div>
          </Card>
        ))}
      </div>
      <Drawer open={!!name} onClose={() => setName(null)} title={name?.client ? "Rename company" : "Add builder company"}>
        {name && <NameForm key={name.client?.id ?? "new"} client={name.client} onDone={() => { setName(null); clients.reload(); }} />}
      </Drawer>
      <Drawer open={!!pay} onClose={() => setPay(null)} title="Razorpay account for tokens" subtitle={pay?.name}>
        {pay && <PaymentForm key={pay.id} client={pay} onDone={() => { setPay(null); clients.reload(); }} />}
      </Drawer>
      <Drawer open={!!store} onClose={() => setStore(null)} title="Document storage" subtitle={store?.name}>
        {store && <StorageForm key={store.id} client={store} onDone={() => { setStore(null); clients.reload(); }} />}
      </Drawer>
    </>
  );
}

function NameForm({ client, onDone }: { client?: Client; onDone: () => void }) {
  const [n, setN] = useState(client?.name ?? "");
  const { busy, run } = useAction();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await run(() => (client ? api("admin", `/admin/clients/${client.id}`, { method: "PATCH", body: { name: n } }) : api("admin", "/admin/clients", { body: { name: n } })), "Saved");
        if (r) onDone();
      }}
      className="space-y-4"
    >
      <Field label="Company name">
        <Input value={n} onChange={(e) => setN(e.target.value)} required minLength={2} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}

function PaymentForm({ client, onDone }: { client: Client; onDone: () => void }) {
  const cur = useApi<Payment>("admin", `/admin/clients/${client.id}/payment-account`);
  const [f, setF] = useState<{ key_id: string; key_secret: string; token_min_amount: string; active: boolean; org_default: boolean } | null>(null);
  const { busy, run } = useAction();
  if (cur.loading && !cur.data && !cur.error) return <Spinner />;
  const v = f ?? { key_id: cur.data?.key_id ?? "", key_secret: "", token_min_amount: String(cur.data?.token_min_amount ?? 50000), active: cur.data?.active ?? true, org_default: cur.data?.org_default ?? false };
  const configured = !!cur.data;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await run(
          () => api("admin", `/admin/clients/${client.id}/payment-account`, { method: "PUT", body: { key_id: v.key_id, key_secret: v.key_secret, token_min_amount: Number(v.token_min_amount), active: v.active, org_default: v.org_default } }),
          "Razorpay account saved",
        );
        if (r) onDone();
      }}
      className="space-y-4"
    >
      <p className="text-sm text-muted">Buyers&apos; token payments go to this account. Loan-check fees are collected by RealFunnel.</p>
      {configured && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Configured{cur.data?.updated_at ? ` · updated ${when(cur.data.updated_at)}` : ""}. The secret is stored encrypted and never shown.</p>}
      <Field label="Key ID">
        <Input value={v.key_id} onChange={(e) => setF({ ...v, key_id: e.target.value })} required placeholder="rzp_live_…" />
      </Field>
      <Field label="Key secret" hint={configured ? "Enter it again to save changes." : undefined}>
        <Input type="password" autoComplete="off" value={v.key_secret} onChange={(e) => setF({ ...v, key_secret: e.target.value })} required />
      </Field>
      <Field label="Minimum token (₹)" hint={`Smallest token a rep can hold a unit for: ${inr(Number(v.token_min_amount))}. Reps can ask for more.`}>
        <Input type="number" min={100} value={v.token_min_amount} onChange={(e) => setF({ ...v, token_min_amount: e.target.value })} required />
      </Field>
      <Toggle checked={v.active} onChange={(a) => setF({ ...v, active: a })} label="Active" />
      <div>
        <Toggle checked={v.org_default} onChange={(o) => setF({ ...v, org_default: o })} label="Use for all ventures in this organization" />
        <p className="mt-1 text-xs text-muted">Tokens for builders without their own Razorpay account will go to this account.</p>
      </div>
      <div className="flex justify-between">
        {configured ? (
          <Button
            type="button"
            variant="danger"
            onClick={async () => {
              if (!confirmText("Remove this Razorpay account?")) return;
              const r = await run(() => api("admin", `/admin/clients/${client.id}/payment-account`, { method: "DELETE" }), "Removed");
              if (r !== undefined) onDone();
            }}
          >
            Remove
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}

function StorageForm({ client, onDone }: { client: Client; onDone: () => void }) {
  const cur = useApi<Storage>("admin", `/admin/clients/${client.id}/storage`);
  const [f, setF] = useState<{ base_url: string; documents_folder: string; active: boolean } | null>(null);
  const { busy, run } = useAction();
  if (cur.loading && !cur.data && !cur.error) return <Spinner />;
  const v = f ?? { base_url: cur.data?.base_url ?? "", documents_folder: cur.data?.documents_folder ?? "", active: cur.data?.active ?? true };
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await run(() => api("admin", `/admin/clients/${client.id}/storage`, { method: "PUT", body: v }), "Storage saved");
        if (r) onDone();
      }}
      className="space-y-4"
    >
      <Field label="Base URL" hint="Public or CDN address of the bucket where brochures and documents live.">
        <Input type="url" value={v.base_url} onChange={(e) => setF({ ...v, base_url: e.target.value })} required placeholder="https://cdn.example.com" />
      </Field>
      <Field label="Documents folder">
        <Input value={v.documents_folder} onChange={(e) => setF({ ...v, documents_folder: e.target.value })} placeholder="builder/documents" />
      </Field>
      <Toggle checked={v.active} onChange={(a) => setF({ ...v, active: a })} label="Active" />
      <div className="flex justify-between">
        {cur.data ? (
          <Button
            type="button"
            variant="danger"
            onClick={async () => {
              if (!confirmText("Remove this storage setting?")) return;
              const r = await run(() => api("admin", `/admin/clients/${client.id}/storage`, { method: "DELETE" }), "Removed");
              if (r !== undefined) onDone();
            }}
          >
            Remove
          </Button>
        ) : (
          <span />
        )}
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}
