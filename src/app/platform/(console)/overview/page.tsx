"use client";

import Link from "next/link";
import { Database, Server, HardDrive, Building, RefreshCw } from "lucide-react";
import { Badge, Button, Card, ErrorBox, PageHeader, Spinner, Stat, Table, Td } from "@/components/ui";
import { StatusBadge } from "@/components/platform/StatusBadge";
import { useApi } from "@/lib/api";
import type { Org } from "@/lib/types";

type Services = {
  environment: string;
  database: { name: string; ok: boolean; migration: string | null };
  services: { key: string; name: string; url: string; ok: boolean; status: number | null; ms: number | null; error: string | null }[];
};
type Bucket = { driver: string; bucket: string; exists: boolean; error: string | null; environment: string };

export default function Overview() {
  const svc = useApi<Services>("platform", "/platform/services");
  const orgs = useApi<Org[]>("platform", "/platform/organizations");
  const bucket = useApi<Bucket>("platform", "/platform/storage");
  const by = (s: Org["status"]) => orgs.data?.filter((o) => o.status === s).length ?? 0;

  return (
    <>
      <PageHeader
        module={svc.data ? `Platform · ${svc.data.environment} environment` : "Platform"}
        title="Overview & Services"
        subtitle="Health of the RealFunnel APIs, the control-plane database and the platform bucket."
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              svc.reload();
              orgs.reload();
              bucket.reload();
            }}
          >
            <RefreshCw className="size-4" /> Refresh
          </Button>
        }
      />
      <ErrorBox error={svc.error || orgs.error} />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Organizations" value={orgs.data?.length ?? "—"} hint={`${by("active")} active · ${by("suspended")} suspended · ${by("failed")} failed`} icon={<Building className="size-4" />} />
        <Stat
          label="Control-plane database"
          value={<span className="text-lg">{svc.data?.database.name ?? "—"}</span>}
          hint={svc.data ? `${svc.data.database.ok ? "Reachable" : "Not reachable"} · migration ${svc.data.database.migration ?? "none"}` : ""}
          tone={svc.data?.database.ok ? "emerald" : "amber"}
          icon={<Database className="size-4" />}
        />
        <Stat
          label="Platform bucket"
          value={<span className="text-lg break-all">{bucket.data?.bucket ?? "—"}</span>}
          hint={bucket.data ? (bucket.data.exists ? `Exists (${bucket.data.driver})` : "Not created yet: open Platform Config") : ""}
          tone={bucket.data?.exists ? "emerald" : "amber"}
          icon={<HardDrive className="size-4" />}
        />
        <Stat
          label="APIs up"
          value={svc.data ? `${svc.data.services.filter((s) => s.ok).length}/${svc.data.services.length}` : "—"}
          hint="Health checks from the Platform API"
          icon={<Server className="size-4" />}
        />
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
        <Card title="Services" pad={false}>
          {svc.loading && !svc.data ? (
            <Spinner />
          ) : (
            <Table head={["Service", "Address", "Status", "Response"]}>
              {svc.data?.services.map((s) => (
                <tr key={s.key}>
                  <Td className="font-semibold text-navy">{s.name}</Td>
                  <Td className="max-w-[260px] truncate text-xs text-muted">{s.url}</Td>
                  <Td>
                    <Badge tone={s.ok ? "green" : "red"}>{s.ok ? "Up" : s.error || `HTTP ${s.status}`}</Badge>
                  </Td>
                  <Td className="tabular text-xs text-muted">{s.ms !== null ? `${s.ms} ms` : "—"}</Td>
                </tr>
              ))}
            </Table>
          )}
          <p className="border-t border-line px-4 py-3 text-xs text-muted">Addresses come from Platform Config (crm_api_url, admin_api_url), else the server settings.</p>
        </Card>
        <Card title="Latest organizations" actions={<Link className="text-sm font-semibold text-royal" href="/platform/organizations">All</Link>} pad={false}>
          {orgs.loading && !orgs.data ? (
            <Spinner />
          ) : (
            <Table head={["Organization", "Plan", "Status"]}>
              {orgs.data?.slice(0, 6).map((o) => (
                <tr key={o.id}>
                  <Td>
                    <Link href={`/platform/organizations/${o.id}`} className="font-semibold text-navy hover:text-royal">
                      {o.name}
                    </Link>
                    <p className="text-xs text-muted">{o.slug}</p>
                  </Td>
                  <Td className="capitalize">{o.plan}</Td>
                  <Td>
                    <StatusBadge status={o.status} />
                  </Td>
                </tr>
              ))}
            </Table>
          )}
          {orgs.data?.length === 0 && <p className="p-6 text-center text-sm text-muted">No organizations yet.</p>}
        </Card>
      </div>
    </>
  );
}
