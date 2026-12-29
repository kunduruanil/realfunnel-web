"use client";

import { PageHeader } from "@/components/ui";
import { LeadSetups } from "@/components/platform/LeadSetups";

export default function LeadConnectionsPage() {
  return (
    <>
      <PageHeader module="Platform" title="Lead Connections" subtitle="Facebook Pages and WhatsApp numbers that builders asked RealFunnel to connect." />
      <LeadSetups />
    </>
  );
}
