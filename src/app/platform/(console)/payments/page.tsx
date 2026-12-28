"use client";

import { useState } from "react";
import { Badge, Button, Card, ErrorBox, Field, Input, PageHeader, Spinner, Tabs, Toggle, confirmText, useAction } from "@/components/ui";
import { LoanRequests } from "@/components/platform/LoanRequests";
import { api, useApi } from "@/lib/api";
import { inr, when } from "@/lib/format";

type Account =
  | { configured: false }
  | { configured: true; key_id: string; mode: "live" | "test"; loan_fee_amount: number; active: boolean; updated_by: string; updated_at: string };

const PATH = "/platform/payment-account";

export default function PlatformPayments() {
  const acct = useApi<Account>("platform", PATH);
  const [tab, setTab] = useState<"requests" | "account">("requests");
  return (
    <>
      <PageHeader
        module="Platform"
        title="Loan Fee Payments"
        subtitle="Buyers who got a loan-check fee link, from every organization, and the RealFunnel account that collects the fee."
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "requests", label: "Loan requests" },
          { value: "account", label: "Payment account" },
        ]}
      />
      {tab === "requests" ? <LoanRequests /> : <AccountTab acct={acct} />}
    </>
  );
}

function AccountTab({ acct }: { acct: ReturnType<typeof useApi<Account>> }) {
  return (
    <>
      <p className="mb-4 max-w-xl text-sm text-muted">RealFunnel&apos;s own Razorpay account. Token payments go to each builder&apos;s account instead.</p>
      <ErrorBox error={acct.error} onRetry={acct.reload} />
      {acct.loading && !acct.data && <Spinner />}
      {acct.data && <AccountForm key={acct.data.configured ? acct.data.updated_at : "new"} account={acct.data} onDone={acct.reload} />}
    </>
  );
}

function AccountForm({ account, onDone }: { account: Account; onDone: () => void }) {
  const saved = account.configured ? account : null;
  const [keyId, setKeyId] = useState(saved?.key_id ?? "");
  const [secret, setSecret] = useState("");
  const [fee, setFee] = useState(String(saved?.loan_fee_amount ?? 499));
  const [active, setActive] = useState(saved?.active ?? true);
  const { busy, run } = useAction();
  const needsSecret = !saved || keyId !== saved.key_id;

  return (
    <Card
      className="max-w-xl"
      title="Razorpay account"
      actions={
        <span className="flex gap-2">
          {saved && <Badge tone={saved.mode === "live" ? "green" : "blue"}>{saved.mode === "live" ? "Live" : "Test"}</Badge>}
          <Badge tone={!saved ? "amber" : saved.active ? "green" : "red"}>{!saved ? "Not set" : saved.active ? "Active" : "Switched off"}</Badge>
        </span>
      }
    >
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const body = { key_id: keyId.trim(), key_secret: secret.trim() || null, loan_fee_amount: Number(fee), active };
          const r = await run(() => api("platform", PATH, { method: "PUT", body }), "Payment account saved");
          if (r) onDone();
        }}
      >
        <Field label="Key ID">
          <Input value={keyId} onChange={(e) => setKeyId(e.target.value)} required minLength={8} autoComplete="off" placeholder="rzp_live_…" />
        </Field>
        <Field label="Key secret" hint={needsSecret ? "Checked with Razorpay, then stored encrypted. It is never shown again." : "Leave empty to keep the saved secret."}>
          <Input type="password" autoComplete="off" value={secret} onChange={(e) => setSecret(e.target.value)} required={needsSecret} minLength={8} />
        </Field>
        <Field label="Loan-check fee (₹)" hint={`Each buyer pays ${inr(Number(fee))} for a loan eligibility check.`}>
          <Input type="number" min={1} max={100000} value={fee} onChange={(e) => setFee(e.target.value)} required />
        </Field>
        <Toggle checked={active} onChange={setActive} label="Active" />
        {saved && (
          <p className="text-xs text-muted">
            Last saved {when(saved.updated_at)} by {saved.updated_by}
          </p>
        )}
        <div className="flex justify-between">
          {saved ? (
            <Button
              type="button"
              variant="danger"
              onClick={async () => {
                if (!confirmText("Remove RealFunnel's Razorpay account? Reps will not be able to send loan fee links.")) return;
                const r = await run(() => api("platform", PATH, { method: "DELETE" }), "Removed");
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
    </Card>
  );
}
