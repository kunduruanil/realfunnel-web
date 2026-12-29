"use client";

import { PageHeader } from "@/components/ui";
import { LeadConnections } from "@/components/platform/LeadConnections";

export default function LeadConnectionsPage() {
  return (
    <>
      <PageHeader module="Platform" title="Lead Connections" subtitle="Every builder's lead sources, the leads they bring, and a way to stop any of them." />
      <LeadConnections />
    </>
  );
}
