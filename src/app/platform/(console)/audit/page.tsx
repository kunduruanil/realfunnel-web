"use client";

import { useState } from "react";
import { Badge, Card, ErrorBox, PageHeader, Select, Spinner, Table, Td } from "@/components/ui";
import { useApi } from "@/lib/api";
import { titleCase, when } from "@/lib/format";

type Row = { id: number; actor: string; action: string; entity: string; entity_id: string | null; detail: string; created_at: string };

export default function PlatformAudit() {
  const [entity, setEntity] = useState("");
  const log = useApi<Row[]>("platform", "/platform/audit", { entity, limit: 200 });
  return (
    <>
      <PageHeader title="Platform Audit" subtitle="Logins, organization and payment account changes. Secrets are never recorded." />
      <Card
        pad={false}
        title="Activity"
        actions={
          <Select value={entity} onChange={(e) => setEntity(e.target.value)} className="h-8 w-44 text-[13px]" aria-label="Type">
            <option value="">Everything</option>
            <option value="session">Logins</option>
            <option value="organization">Organizations</option>
            <option value="payment_account">Payment account</option>
            <option value="loan_request">Loan requests</option>
          </Select>
        }
      >
        <ErrorBox error={log.error} onRetry={log.reload} />
        {log.loading && !log.data ? (
          <Spinner />
        ) : (
          <Table head={["When", "Who", "Action", "What", "Details"]} empty={log.data?.length === 0 ? <p className="p-6 text-center text-sm text-muted">Nothing yet.</p> : null}>
            {log.data?.map((a) => (
              <tr key={a.id}>
                <Td className="whitespace-nowrap text-xs text-muted">{when(a.created_at)}</Td>
                <Td className="text-sm">{a.actor}</Td>
                <Td>
                  <Badge tone={a.action.includes("delete") ? "red" : a.action === "login" ? "slate" : "blue"}>{titleCase(a.action)}</Badge>
                </Td>
                <Td className="whitespace-nowrap">
                  {titleCase(a.entity)} {a.entity_id && <span className="text-muted">{a.entity_id}</span>}
                </Td>
                <Td className="text-xs text-slate-600">{a.detail}</Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </>
  );
}
