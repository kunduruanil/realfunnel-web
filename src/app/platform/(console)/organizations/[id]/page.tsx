"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, HeartPulse, PauseCircle, PlayCircle, Trash2 } from "lucide-react";
import { Button, Card, ErrorBox, Field, Input, PageHeader, Select, Spinner, confirmText, useAction } from "@/components/ui";
import { StatusBadge } from "@/components/platform/StatusBadge";
import { api, useApi } from "@/lib/api";
import { when } from "@/lib/format";
import type { Org, Plan } from "@/lib/types";

type Health = { database: boolean; storage: boolean; tables: number; pool: { size: number; max_overflow: number; checked_out: number } };

export default function OrgDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const org = useApi<Org>("platform", `/platform/organizations/${id}`);
  const plans = useApi<Plan[]>("platform", "/platform/plans");
  const [health, setHealth] = useState<Health | null>(null);
  const act = useAction();
  const o = org.data;

  if (org.error) return <ErrorBox error={org.error} onRetry={org.reload} />;
  if (!o) return <Spinner />;

  const check = async () => {
    const r = await act.run(() => api<Health>("platform", `/platform/organizations/${o.id}/health`));
    if (r) setHealth(r);
  };
  const suspend = async () => {
    if (!confirmText(`Suspend ${o.name}? Its users cannot use the apps until you activate it again. Data is kept.`)) return;
    if (await act.run(() => api("platform", `/platform/organizations/${o.id}/suspend`, { method: "POST" }), "Suspended")) org.reload();
  };
  const activate = async () => {
    if (await act.run(() => api("platform", `/platform/organizations/${o.id}/activate`, { method: "POST" }), "Active again")) org.reload();
  };
  const remove = async () => {
    const typed = window.prompt(`This deletes ${o.name}'s database, role and bucket for good.\nType the organization code "${o.slug}" to confirm.`);
    if (typed !== o.slug) return;
    const r = await act.run(() => api("platform", `/platform/organizations/${o.id}`, { method: "DELETE", query: { confirm: typed } }), "Organization deleted");
    if (r) router.replace("/platform/organizations");
  };

  return (
    <>
      <Link href="/platform/organizations" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> Organizations
      </Link>
      <PageHeader
        title={o.name}
        subtitle={
          <>
            Code <b className="text-navy">{o.slug}</b> · created {when(o.created_at)}
          </>
        }
        actions={
          <>
            <StatusBadge status={o.status} />
            <Button variant="secondary" onClick={check} busy={act.busy} disabled={!o.db_name}>
              <HeartPulse className="size-4" /> Check health
            </Button>
            {o.status === "active" && (
              <Button variant="secondary" onClick={suspend}>
                <PauseCircle className="size-4" /> Suspend
              </Button>
            )}
            {o.status === "suspended" && (
              <Button variant="success" onClick={activate}>
                <PlayCircle className="size-4" /> Activate
              </Button>
            )}
            <Button variant="danger" onClick={remove}>
              <Trash2 className="size-4" /> Delete
            </Button>
          </>
        }
      />
      {o.error && <ErrorBox error={`Provisioning error: ${o.error}`} />}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Infrastructure">
          <dl className="grid grid-cols-[140px_1fr] gap-y-2.5 text-sm">
            <dt className="text-muted">Database</dt>
            <dd className="font-medium text-navy">{o.db_name ?? "—"}</dd>
            <dt className="text-muted">Host</dt>
            <dd>
              {o.db_host ?? "—"}
              {o.db_port ? `:${o.db_port}` : ""}
            </dd>
            <dt className="text-muted">Storage</dt>
            <dd className="break-all">{o.storage_ref ?? "—"}</dd>
            <dt className="text-muted">First admin</dt>
            <dd>
              {o.admin_name} · {o.admin_phone}
            </dd>
            <dt className="text-muted">Admin login</dt>
            <dd className="text-muted">
              Builder Admin → mobile number only (the number finds <b className="text-navy">{o.slug}</b>)
            </dd>
          </dl>
          {health && (
            <div className="mt-5 grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-4 text-center text-sm">
              <div>
                <p className="text-xs text-muted">Database</p>
                <p className={health.database ? "font-semibold text-emerald-700" : "font-semibold text-red-600"}>{health.database ? `OK · ${health.tables} tables` : "Down"}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Storage</p>
                <p className={health.storage ? "font-semibold text-emerald-700" : "font-semibold text-red-600"}>{health.storage ? "OK" : "Missing"}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Pool in use</p>
                <p className="tabular font-semibold text-navy">
                  {health.pool.checked_out} / {health.pool.size + health.pool.max_overflow}
                </p>
              </div>
            </div>
          )}
        </Card>
        {plans.data && <PlanForm key={o.updated_at} org={o} plans={plans.data} onSaved={org.reload} />}
      </div>
    </>
  );
}

function PlanForm({ org, plans, onSaved }: { org: Org; plans: Plan[]; onSaved: () => void }) {
  const [plan, setPlan] = useState(org.plan);
  const [pool, setPool] = useState(String(org.pool_size));
  const [over, setOver] = useState(String(org.max_overflow));
  const { busy, run } = useAction();
  return (
    <Card title="Plan & connection pool">
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const body: Record<string, unknown> = { pool_size: Number(pool), max_overflow: Number(over) };
          if (plan !== org.plan) body.plan = plan;
          if (await run(() => api("platform", `/platform/organizations/${org.id}`, { method: "PATCH", body }), "Pool updated; applies to new requests")) onSaved();
        }}
        className="space-y-4"
      >
        <Field label="Plan">
          <Select
            value={plan}
            onChange={(e) => {
              setPlan(e.target.value);
              const p = plans.find((x) => x.key === e.target.value);
              if (p) {
                setPool(String(p.pool_size));
                setOver(String(p.max_overflow));
              }
            }}
          >
            {plans.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Pool size">
            <Input type="number" min={1} max={200} value={pool} onChange={(e) => setPool(e.target.value)} />
          </Field>
          <Field label="Overflow">
            <Input type="number" min={0} max={200} value={over} onChange={(e) => setOver(e.target.value)} />
          </Field>
        </div>
        <p className="text-xs text-muted">The database role&apos;s connection limit is set to pool + overflow ({Number(pool) + Number(over)}).</p>
        <div className="flex justify-end">
          <Button type="submit" busy={busy} disabled={!org.db_name}>
            Save
          </Button>
        </div>
      </form>
    </Card>
  );
}
