"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, Card, Drawer, ErrorBox, Field, Input, PageHeader, Select, Spinner, Table, Td, useAction } from "@/components/ui";
import { StatusBadge } from "@/components/platform/StatusBadge";
import { api, useApi } from "@/lib/api";
import { when } from "@/lib/format";
import type { Org, Plan } from "@/lib/types";

export default function Organizations() {
  const [status, setStatus] = useState("");
  const orgs = useApi<Org[]>("platform", "/platform/organizations", { status });
  const plans = useApi<Plan[]>("platform", "/platform/plans");
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <PageHeader
        title="Organizations"
        subtitle="Each organization gets its own Postgres database (sales and admin data), a connection pool sized by plan, its first admin and an S3 bucket."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" /> New organization
          </Button>
        }
      />
      <Card
        pad={false}
        title="All organizations"
        actions={
          <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-8 w-40 text-[13px]" aria-label="Status">
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="failed">Failed</option>
            <option value="provisioning">Provisioning</option>
          </Select>
        }
      >
        <ErrorBox error={orgs.error} onRetry={orgs.reload} />
        {orgs.loading && !orgs.data ? (
          <Spinner />
        ) : (
          <Table head={["Organization", "Plan & pool", "Database", "Storage", "First admin", "Status", "Created"]} empty={orgs.data?.length === 0 ? <p className="p-6 text-center text-sm text-muted">No organizations.</p> : null}>
            {orgs.data?.map((o) => (
              <tr key={o.id} className="hover:bg-slate-50">
                <Td>
                  <Link href={`/platform/organizations/${o.id}`} className="font-semibold text-navy hover:text-royal">
                    {o.name}
                  </Link>
                  <p className="text-xs text-muted">code: {o.slug}</p>
                </Td>
                <Td>
                  <p className="capitalize">{o.plan}</p>
                  <p className="text-xs text-muted">
                    {o.pool_size} + {o.max_overflow} connections
                  </p>
                </Td>
                <Td className="text-xs">{o.db_name ?? "—"}</Td>
                <Td className="max-w-[180px] truncate text-xs">{o.storage_ref ?? "—"}</Td>
                <Td>
                  <p>{o.admin_name}</p>
                  <p className="text-xs text-muted">{o.admin_phone}</p>
                </Td>
                <Td>
                  <StatusBadge status={o.status} />
                </Td>
                <Td className="whitespace-nowrap text-xs text-muted">{when(o.created_at)}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Drawer open={open} onClose={() => setOpen(false)} title="New organization" subtitle="Creates the database, role, pool, first admin and bucket. Takes a few seconds.">
        {open && plans.data && (
          <NewOrg
            plans={plans.data}
            onDone={(o) => {
              setOpen(false);
              orgs.reload();
              router.push(`/platform/organizations/${o.id}`);
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function NewOrg({ plans, onDone }: { plans: Plan[]; onDone: (o: Org) => void }) {
  const [f, setF] = useState({ name: "", slug: "", plan: plans[0]?.key ?? "regular", admin_name: "", admin_phone: "+91" });
  const [slugTouched, setSlugTouched] = useState(false);
  const { busy, run } = useAction();
  const plan = plans.find((p) => p.key === f.plan);
  const auto = (n: string) =>
    n
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/^[^a-z]+/, "")
      .slice(0, 31);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await run(
          () => api<Org>("platform", "/platform/organizations", { body: { ...f, admin_phone: f.admin_phone.replace(/\s/g, "") } }),
          (o) => (o.status === "active" ? `${o.name} is ready` : `Provisioning failed: ${o.error ?? "see details"}`),
        );
        if (r) onDone(r);
      }}
      className="space-y-4"
    >
      <Field label="Company name">
        <Input
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value, slug: slugTouched ? f.slug : auto(e.target.value) })}
          required
          minLength={2}
          placeholder="Skyline Builders"
        />
      </Field>
      <Field label="Organization code" hint="3–31 lowercase letters, digits or dashes. Names the database and storage; admins never type it.">
        <Input
          value={f.slug}
          onChange={(e) => {
            setSlugTouched(true);
            setF({ ...f, slug: e.target.value.toLowerCase() });
          }}
          required
          pattern="[a-z][a-z0-9\-]{2,30}"
        />
      </Field>
      <Field label="Plan" hint={plan ? `${plan.pool_size} pooled + ${plan.max_overflow} overflow = ${plan.max_connections} database connections` : undefined}>
        <Select value={f.plan} onChange={(e) => setF({ ...f, plan: e.target.value })}>
          {plans.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </Select>
      </Field>
      <div className="rounded-xl border border-line p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">First admin (logs in to the Builder Admin)</p>
        <div className="space-y-3">
          <Field label="Name">
            <Input value={f.admin_name} onChange={(e) => setF({ ...f, admin_name: e.target.value })} required minLength={2} />
          </Field>
          <Field label="Mobile number">
            <Input value={f.admin_phone} onChange={(e) => setF({ ...f, admin_phone: e.target.value })} required pattern="\+[\d ]{10,17}" />
          </Field>
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit" busy={busy}>
          {busy ? "Provisioning…" : "Create organization"}
        </Button>
      </div>
    </form>
  );
}
