"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Link2, Users as UsersIcon } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Field, Input, PageHeader, Select, Spinner, Table, Td, Textarea, Toggle, confirmText, cx, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { num } from "@/lib/format";
import type { Account, Connection, SourceSummary, User, Venture } from "@/lib/types";

/** What each source calls its parent connection and its accounts (Figma screens 04–09). */
const VOCAB: Record<string, { parent: string; child: string; ref: string; childRef: string }> = {
  "Meta Ads": { parent: "Business Manager", child: "Ad account", ref: "Business Manager ID", childRef: "Ad account ID (act_…)" },
  "Google Ads": { parent: "MCC (manager account)", child: "Customer account", ref: "MCC ID", childRef: "Customer ID" },
  "Housing.com": { parent: "Builder profile", child: "Listing", ref: "Builder profile ID", childRef: "Listing ID" },
  "99acres": { parent: "Builder profile", child: "Listing", ref: "Profile ID", childRef: "Listing ID" },
  MagicBricks: { parent: "Builder profile", child: "Listing", ref: "Profile ID", childRef: "Listing ID" },
  WhatsApp: { parent: "WhatsApp Business account", child: "Phone number", ref: "WABA ID", childRef: "Phone number ID" },
};
const vocab = (s: string) => VOCAB[s] || { parent: "Connection", child: "Account", ref: "External reference", childRef: "External ID" };

export default function LeadSourcesPage() {
  const sources = useApi<SourceSummary[]>("admin", "/admin/lead-sources");
  const [source, setSource] = useState<string | null>(null);
  const active = source ?? sources.data?.[0]?.source ?? null;

  return (
    <>
      <PageHeader
        module="Lead sources & ads"
        title="Lead Sources"
        subtitle="Connect each source, map its accounts to ventures and choose which reps get those leads. Leads flow straight to the reps' mobile CRM."
      />
      <ErrorBox error={sources.error} onRetry={sources.reload} />
      {!sources.data && sources.loading && <Spinner />}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {sources.data?.map((s) => (
          <button
            key={s.source}
            onClick={() => setSource(s.source)}
            className={cx(
              "rounded-xl border bg-white p-4 text-left transition hover:shadow-sm",
              active === s.source ? "border-royal ring-2 ring-royal/15" : "border-line",
            )}
          >
            <div className="flex items-center justify-between">
              <p className="truncate text-sm font-bold text-navy">{s.source}</p>
              {s.connections > 0 ? <span className="size-2 rounded-full bg-emerald" title="Connected" /> : <span className="size-2 rounded-full bg-slate-300" title="Not connected" />}
            </div>
            <p className="tabular mt-2 text-2xl font-bold text-navy">{num(s.leads_30d)}</p>
            <p className="text-[11px] text-muted">
              leads in 30 days · {s.connections} conn · {s.accounts} acct
            </p>
          </button>
        ))}
      </div>
      {active && <SourceDetail key={active} source={active} onChange={sources.reload} />}
    </>
  );
}

function SourceDetail({ source, onChange }: { source: string; onChange: () => void }) {
  const v = vocab(source);
  const conns = useApi<Connection[]>("admin", "/admin/lead-source-connections", { source });
  const accounts = useApi<Account[]>("admin", "/admin/lead-source-accounts");
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const users = useApi<User[]>("admin", "/admin/users", { active: "true" });
  const [connEdit, setConnEdit] = useState<Connection | "new" | null>(null);
  const [acctEdit, setAcctEdit] = useState<{ account?: Account; connectionId: number } | null>(null);
  const [team, setTeam] = useState<Account | null>(null);
  const [assignees, setAssignees] = useState<Record<number, number[]>>({});
  const { run } = useAction();

  const mine = (accounts.data || []).filter((a) => conns.data?.some((c) => c.id === a.connection_id));
  const mineKey = mine.map((a) => a.id).join(",");
  useEffect(() => {
    if (!mineKey) return;
    Promise.all(mineKey.split(",").map((id) => api<{ account_id: number; user_ids: number[] }>("admin", `/admin/lead-source-accounts/${id}/assignees`)))
      .then((rows) => setAssignees(Object.fromEntries(rows.map((r) => [r.account_id, r.user_ids]))))
      .catch(() => undefined);
  }, [mineKey]);

  const refresh = () => {
    conns.reload();
    accounts.reload();
    onChange();
  };
  const ventureName = (id: number | null) => ventures.data?.find((x) => x.id === id)?.name ?? "Any venture";
  const userName = (id: number) => users.data?.find((u) => u.id === id)?.name ?? `#${id}`;

  async function removeConn(c: Connection) {
    if (!confirmText(`Remove ${c.name}? Its accounts are removed too.`)) return;
    await run(() => api("admin", `/admin/lead-source-connections/${c.id}`, { method: "DELETE" }), "Connection removed");
    refresh();
  }
  async function toggleAccount(a: Account) {
    await run(() => api("admin", `/admin/lead-source-accounts/${a.id}`, { method: "PATCH", body: { active: !a.active } }), a.active ? "Account paused" : "Account active");
    accounts.reload();
  }
  async function removeAccount(a: Account) {
    if (!confirmText(`Remove ${a.name}?`)) return;
    await run(() => api("admin", `/admin/lead-source-accounts/${a.id}`, { method: "DELETE" }), "Account removed");
    refresh();
  }

  return (
    <Card
      title={`${source}: ${v.parent}s and ${v.child.toLowerCase()}s`}
      actions={
        <Button size="sm" onClick={() => setConnEdit("new")}>
          <Plus className="size-4" /> Connect {v.parent}
        </Button>
      }
    >
      <ErrorBox error={conns.error || accounts.error} />
      {conns.loading && !conns.data && <Spinner />}
      {conns.data?.length === 0 && (
        <Empty title={`No ${v.parent.toLowerCase()} connected`}>
          Connect one, then add its {v.child.toLowerCase()}s and map each to a venture and a team of reps.
        </Empty>
      )}
      <div className="space-y-4">
        {conns.data?.map((c) => {
          const accts = mine.filter((a) => a.connection_id === c.id);
          return (
            <div key={c.id} className="rounded-xl border border-line">
              <div className="flex flex-wrap items-center gap-3 border-b border-line bg-slate-50/60 px-4 py-3">
                <Link2 className="size-4 text-royal" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-navy">{c.name}</p>
                  <p className="text-xs text-muted">
                    {v.ref}: {c.external_ref || "—"} {c.notes && `· ${c.notes}`}
                  </p>
                </div>
                <Badge tone={c.status === "connected" ? "green" : c.status === "error" ? "red" : "slate"}>{c.status}</Badge>
                <Button size="sm" variant="secondary" onClick={() => setAcctEdit({ connectionId: c.id })}>
                  <Plus className="size-4" /> {v.child}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setConnEdit(c)} aria-label="Edit connection">
                  <Pencil className="size-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => removeConn(c)} aria-label="Remove connection">
                  <Trash2 className="size-4 text-red-500" />
                </Button>
              </div>
              {accts.length ? (
                <Table head={[v.child, "Venture", "Assigned reps", "Active", ""]}>
                  {accts.map((a) => (
                    <tr key={a.id}>
                      <Td>
                        <p className="font-medium text-navy">{a.name}</p>
                        <p className="text-xs text-muted">{a.external_id || "—"}</p>
                      </Td>
                      <Td>{ventureName(a.venture_id)}</Td>
                      <Td>
                        <button onClick={() => setTeam(a)} className="inline-flex items-center gap-1.5 text-sm text-royal hover:underline">
                          <UsersIcon className="size-3.5" />
                          {(assignees[a.id] || []).length ? (assignees[a.id] || []).map(userName).join(", ") : "Choose reps"}
                        </button>
                      </Td>
                      <Td>
                        <Toggle checked={a.active} onChange={() => toggleAccount(a)} />
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        <Button size="sm" variant="ghost" onClick={() => setAcctEdit({ account: a, connectionId: c.id })} aria-label="Edit">
                          <Pencil className="size-4" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => removeAccount(a)} aria-label="Remove">
                          <Trash2 className="size-4 text-red-500" />
                        </Button>
                      </Td>
                    </tr>
                  ))}
                </Table>
              ) : (
                <p className="px-4 py-4 text-sm text-muted">No {v.child.toLowerCase()}s yet.</p>
              )}
            </div>
          );
        })}
      </div>

      <ConnectionDrawer source={source} value={connEdit} onClose={() => setConnEdit(null)} onSaved={refresh} />
      <AccountDrawer source={source} value={acctEdit} ventures={ventures.data || []} onClose={() => setAcctEdit(null)} onSaved={refresh} />
      <TeamDrawer
        account={team}
        users={(users.data || []).filter((u) => u.role !== "admin")}
        current={team ? assignees[team.id] || [] : []}
        onClose={() => setTeam(null)}
        onSaved={(id, ids) => setAssignees({ ...assignees, [id]: ids })}
      />
    </Card>
  );
}

function ConnectionDrawer({ source, value, onClose, onSaved }: { source: string; value: Connection | "new" | null; onClose: () => void; onSaved: () => void }) {
  const v = vocab(source);
  const editing = value && value !== "new" ? value : null;
  return (
    <Drawer open={!!value} onClose={onClose} title={editing ? `Edit ${v.parent}` : `Connect a ${v.parent}`} subtitle={source}>
      {value && <ConnectionForm key={editing?.id ?? "new"} source={source} editing={editing} onClose={onClose} onSaved={onSaved} />}
    </Drawer>
  );
}

function ConnectionForm({ source, editing, onClose, onSaved }: { source: string; editing: Connection | null; onClose: () => void; onSaved: () => void }) {
  const v = vocab(source);
  const [f, setF] = useState({ name: editing?.name ?? "", external_ref: editing?.external_ref ?? "", status: editing?.status ?? "connected", notes: editing?.notes ?? "" });
  const { busy, run } = useAction();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body = { name: f.name, external_ref: f.external_ref || null, status: f.status, notes: f.notes || null };
    const r = await run(
      () =>
        editing
          ? api("admin", `/admin/lead-source-connections/${editing.id}`, { method: "PATCH", body })
          : api("admin", "/admin/lead-source-connections", { body: { source, ...body } }),
      "Saved",
    );
    if (r) {
      onSaved();
      onClose();
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Name">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required placeholder={`${v.parent} name`} />
      </Field>
      <Field label={v.ref}>
        <Input value={f.external_ref} onChange={(e) => setF({ ...f, external_ref: e.target.value })} />
      </Field>
      <Field label="Status">
        <Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
          <option value="connected">Connected</option>
          <option value="paused">Paused</option>
          <option value="error">Error</option>
        </Select>
      </Field>
      <Field label="Notes">
        <Textarea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}

function AccountDrawer({ source, value, ventures, onClose, onSaved }: { source: string; value: { account?: Account; connectionId: number } | null; ventures: Venture[]; onClose: () => void; onSaved: () => void }) {
  const v = vocab(source);
  return (
    <Drawer open={!!value} onClose={onClose} title={value?.account ? `Edit ${v.child}` : `Add ${v.child}`} subtitle="Leads from it go to the mapped venture">
      {value && <AccountForm key={value.account?.id ?? "new"} source={source} value={value} ventures={ventures} onClose={onClose} onSaved={onSaved} />}
    </Drawer>
  );
}

function AccountForm({ source, value, ventures, onClose, onSaved }: { source: string; value: { account?: Account; connectionId: number }; ventures: Venture[]; onClose: () => void; onSaved: () => void }) {
  const v = vocab(source);
  const a = value.account;
  const [f, setF] = useState({ name: a?.name ?? "", external_id: a?.external_id ?? "", venture_id: a?.venture_id ? String(a.venture_id) : "" });
  const { busy, run } = useAction();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body = { name: f.name, external_id: f.external_id || null, venture_id: f.venture_id ? Number(f.venture_id) : null };
    const r = await run(
      () =>
        a
          ? api("admin", `/admin/lead-source-accounts/${a.id}`, { method: "PATCH", body })
          : api("admin", "/admin/lead-source-accounts", { body: { connection_id: value.connectionId, active: true, ...body } }),
      "Saved",
    );
    if (r) {
      onSaved();
      onClose();
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Name">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required />
      </Field>
      <Field label={v.childRef}>
        <Input value={f.external_id} onChange={(e) => setF({ ...f, external_id: e.target.value })} />
      </Field>
      <Field label="Venture" hint="Leads from this account are tagged with this venture.">
        <Select value={f.venture_id} onChange={(e) => setF({ ...f, venture_id: e.target.value })}>
          <option value="">Any venture</option>
          {ventures.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}

function TeamDrawer({ account, users, current, onClose, onSaved }: { account: Account | null; users: User[]; current: number[]; onClose: () => void; onSaved: (id: number, ids: number[]) => void }) {
  const [pick, setPick] = useState<number[]>(current);
  const [shownFor, setShownFor] = useState<number | null>(null);
  const { busy, run } = useAction();
  if (account && shownFor !== account.id) {
    setShownFor(account.id);
    setPick(current);
  }
  async function save() {
    if (!account) return;
    const r = await run(() => api<{ user_ids: number[] }>("admin", `/admin/lead-source-accounts/${account.id}/assignees`, { method: "PUT", body: { user_ids: pick } }), "Team saved");
    if (r) {
      onSaved(account.id, r.user_ids);
      onClose();
    }
  }
  return (
    <Drawer
      open={!!account}
      onClose={onClose}
      title="Assignee team"
      subtitle={account ? `Leads from ${account.name} rotate among these reps` : ""}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} busy={busy}>
            Save team
          </Button>
        </>
      }
    >
      <div className="space-y-2">
        {users.map((u) => (
          <label key={u.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2.5 hover:bg-slate-50">
            <input type="checkbox" className="size-4 accent-royal" checked={pick.includes(u.id)} onChange={(e) => setPick(e.target.checked ? [...pick, u.id] : pick.filter((x) => x !== u.id))} />
            <span className="flex-1">
              <span className="block text-sm font-medium text-navy">{u.name}</span>
              <span className="block text-xs text-muted">
                {u.phone} · {u.role.replace("_", " ")}
              </span>
            </span>
          </label>
        ))}
        {!users.length && <p className="text-sm text-muted">No active sales reps. Add them under Sales Team & Access.</p>}
      </div>
    </Drawer>
  );
}
