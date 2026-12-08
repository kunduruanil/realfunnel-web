"use client";

import { useState } from "react";
import { Button, Card, ErrorBox, PageHeader, Select, Spinner, Table, Td, Badge } from "@/components/ui";
import { useApi } from "@/lib/api";
import { titleCase, when } from "@/lib/format";
import type { AuditRow } from "@/lib/types";

const ENTITIES = ["venture", "plot", "user", "payment_account", "lead_source_connection", "lead_source_account", "lead_source_account_team", "routing_rule"];
const PAGE = 50;

function detailText(d: unknown): string {
  if (!d) return "";
  if (typeof d === "string") return d;
  return Object.entries(d as Record<string, unknown>)
    .map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`)
    .join(" · ");
}

export default function AuditPage() {
  const [entity, setEntity] = useState("");
  const [offset, setOffset] = useState(0);
  const logs = useApi<AuditRow[]>("admin", "/admin/audit-logs", { entity, limit: PAGE, offset });
  return (
    <>
      <PageHeader module="Module 02 · RBAC & audit" title="Audit Log" subtitle="Every change made in the admin portal: who, what and when. Secrets are never logged." />
      <Card
        pad={false}
        title="Changes"
        actions={
          <Select
            value={entity}
            onChange={(e) => {
              setEntity(e.target.value);
              setOffset(0);
            }}
            className="h-8 w-52 text-[13px]"
            aria-label="Type"
          >
            <option value="">Everything</option>
            {ENTITIES.map((x) => (
              <option key={x} value={x}>
                {titleCase(x)}
              </option>
            ))}
          </Select>
        }
      >
        <ErrorBox error={logs.error} onRetry={logs.reload} />
        {logs.loading && !logs.data ? (
          <Spinner />
        ) : (
          <Table head={["When", "Who", "Action", "What", "Details"]} empty={logs.data?.length === 0 ? <p className="p-6 text-center text-sm text-muted">No changes recorded.</p> : null}>
            {logs.data?.map((a) => (
              <tr key={a.id}>
                <Td className="whitespace-nowrap text-xs text-muted">{when(a.created_at)}</Td>
                <Td className="whitespace-nowrap font-medium text-navy">{a.user_name ?? (a.user_id ? `#${a.user_id}` : "System")}</Td>
                <Td>
                  <Badge tone={a.action.includes("delete") ? "red" : a.action.includes("create") ? "green" : "blue"}>{titleCase(a.action)}</Badge>
                </Td>
                <Td className="whitespace-nowrap">
                  {titleCase(a.entity)}
                  {a.entity_id ? ` #${a.entity_id}` : ""}
                </Td>
                <Td className="max-w-md truncate text-xs text-slate-600" >
                  <span title={detailText(a.detail)}>{detailText(a.detail)}</span>
                </Td>
              </tr>
            ))}
          </Table>
        )}
        <div className="flex items-center justify-end gap-2 border-t border-line px-4 py-3">
          <Button size="sm" variant="secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>
            Newer
          </Button>
          <Button size="sm" variant="secondary" disabled={(logs.data?.length ?? 0) < PAGE} onClick={() => setOffset(offset + PAGE)}>
            Older
          </Button>
        </div>
      </Card>
    </>
  );
}
