"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Link2, Users as UsersIcon, RefreshCw, Webhook, Copy, Download } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Field, Input, PageHeader, Select, Spinner, Table, Td, Textarea, Toggle, confirmText, cx, useAction, useToast } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { num, when } from "@/lib/format";
import type { Account, Connection, SourceSummary, User, Venture } from "@/lib/types";

/** What each source calls its parent connection and its accounts (Figma screens 04–09). */
const VOCAB: Record<string, { parent: string; child: string; ref: string; childRef: string }> = {
  "Meta Ads": { parent: "Business Manager", child: "Facebook Page", ref: "Facebook user ID", childRef: "Page ID" },
  "Google Ads": { parent: "MCC (manager account)", child: "Customer account", ref: "MCC ID", childRef: "Customer ID" },
  "Housing.com": { parent: "Builder profile", child: "Listing", ref: "Builder profile ID", childRef: "Listing ID" },
  "99acres": { parent: "Builder profile", child: "Listing", ref: "Profile ID", childRef: "Listing ID" },
  MagicBricks: { parent: "Builder profile", child: "Listing", ref: "Profile ID", childRef: "Listing ID" },
  WhatsApp: { parent: "WhatsApp Business account", child: "Phone number", ref: "WABA ID", childRef: "Phone number ID" },
  Instagram: { parent: "Instagram account", child: "Instagram account", ref: "Facebook user ID", childRef: "Instagram account ID" },
};
/** Sources RealFunnel connects after one click, until their own login is switched on. */
const MANAGED: Record<string, { button: string; hint: string }> = {
  "Meta Ads": { button: "Connect Facebook Page", hint: "Leads from the Page's Facebook and Instagram lead forms go straight to your reps." },
  WhatsApp: { button: "Connect WhatsApp number", hint: "People who message your WhatsApp Business number become leads." },
};
const vocab = (s: string) => VOCAB[s] || { parent: "Connection", child: "Account", ref: "External reference", childRef: "External ID" };

/** Sources connected by logging in to the business account; the rest post leads to a webhook address. */
const LOGIN_SOURCES = ["Meta Ads", "Instagram", "Google Ads", "WhatsApp"];
const LOGIN_NAME: Record<string, string> = { "Meta Ads": "Facebook", Instagram: "Facebook (for Instagram)", "Google Ads": "Google", WhatsApp: "Meta (WhatsApp)" };
const LOGIN_NOTE: Record<string, string> = {
  "Meta Ads": "Instagram lead forms come in through this connection too (they belong to the linked Facebook Page) and are tagged Instagram.",
  Instagram: "For Instagram direct messages. A sender becomes a lead once they share a phone number in the chat. Instagram lead forms come through Meta Ads.",
};
const isLogin = (c: Connection) => ["meta", "instagram", "google", "whatsapp"].includes(c.provider ?? "");
/** Connections the console can disconnect (they receive leads on their own) rather than just delete. */
const isLive = (c: Connection) => c.status !== "disconnected" && (isLogin(c) || c.provider === "webhook" || c.provider === "pull" || c.provider === "managed");

/** Send the browser to the provider's login (Facebook or Google); it returns to this page with ?connected or ?error. */
async function startLogin(source: string, connectionId?: number) {
  const r = await api<{ authorize_url: string }>("admin", "/admin/lead-sources/connect", { body: { source, connection_id: connectionId ?? null } });
  window.location.assign(r.authorize_url);
  return r;
}

export default function LeadSourcesPage() {
  const sources = useApi<SourceSummary[]>("admin", "/admin/lead-sources");
  // Signed-in pages render only in the browser, so the address is readable here (?source= after a login).
  const [source, setSource] = useState<string | null>(() => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("source")));
  const active = source ?? sources.data?.[0]?.source ?? null;
  const toast = useToast();

  // Back from the Facebook or Google login: show the result once and clean the address bar.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (!q.has("connected") && !q.has("error")) return;
    if (q.has("connected")) toast(`${q.get("source") || "Lead source"} connected. New leads will arrive in the reps' inbox.`);
    else toast(q.get("error") || "Could not connect", "err");
    window.history.replaceState(null, "", window.location.pathname);
  }, [toast]);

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
      {active && sources.data && (
        <SourceDetail key={active} source={active} loginIssue={sources.data.find((s) => s.source === active)?.login_issue ?? null} managed={!!sources.data.find((s) => s.source === active)?.managed && active in MANAGED} onChange={sources.reload} />
      )}
    </>
  );
}

function SourceDetail({ source, loginIssue, managed, onChange }: { source: string; loginIssue: string | null; managed: boolean; onChange: () => void }) {
  const v = vocab(source);
  const conns = useApi<Connection[]>("admin", "/admin/lead-source-connections", { source });
  const accounts = useApi<Account[]>("admin", "/admin/lead-source-accounts");
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const users = useApi<User[]>("admin", "/admin/users", { active: "true" });
  const [connEdit, setConnEdit] = useState<Connection | "new" | null>(null);
  const [acctEdit, setAcctEdit] = useState<{ account?: Account; connectionId: number } | null>(null);
  const [team, setTeam] = useState<Account | null>(null);
  const [assignees, setAssignees] = useState<Record<number, number[]>>({});
  const [hooks, setHooks] = useState<Record<number, string>>({});
  const [pull, setPull] = useState<Connection | null>(null);
  const { busy, run } = useAction();
  // Until the server has the provider's app keys, Google lead forms can still post to a webhook address; Meta's cannot.
  const byWebhook = !!loginIssue && source === "Google Ads";
  const login = LOGIN_SOURCES.includes(source) && !byWebhook;

  const mine = (accounts.data || []).filter((a) => conns.data?.some((c) => c.id === a.connection_id));
  const mineKey = mine.map((a) => a.id).join(",");
  useEffect(() => {
    if (!mineKey) return;
    // GET returns the team as [{ id, name }].
    Promise.all(mineKey.split(",").map(async (id) => [id, (await api<{ id: number }[]>("admin", `/admin/lead-source-accounts/${id}/assignees`)).map((u) => u.id)] as const))
      .then((rows) => setAssignees(Object.fromEntries(rows)))
      .catch(() => undefined);
  }, [mineKey]);

  const refresh = () => {
    conns.reload();
    accounts.reload();
    onChange();
  };
  const ventureName = (id: number | null) => ventures.data?.find((x) => x.id === id)?.name ?? "—";
  const userName = (id: number) => users.data?.find((u) => u.id === id)?.name ?? `#${id}`;

  async function connect(c?: Connection) {
    if (login) await run(() => startLogin(source, c?.id));
    else setConnEdit(c ?? "new");
  }
  async function request() {
    const r = await run(() => api("admin", "/admin/lead-sources/request", { body: { source, agree: true } }), "Added. We will call you to sign in once. Choose the venture and reps below.");
    if (r) refresh();
  }
  async function disconnect(c: Connection) {
    if (!confirmText(`Disconnect ${c.name}? New leads stop coming in until you connect again. Venture mapping and teams are kept.`)) return;
    await run(() => api("admin", `/admin/lead-source-connections/${c.id}/disconnect`, { method: "POST" }), "Disconnected");
    setHooks((h) => Object.fromEntries(Object.entries(h).filter(([k]) => Number(k) !== c.id)));
    refresh();
  }
  async function webhook(c: Connection) {
    const r = await run(() => api<{ webhook_url: string }>("admin", `/admin/lead-source-connections/${c.id}/webhook`, { method: "POST" }));
    if (r) {
      setHooks({ ...hooks, [c.id]: r.webhook_url });
      conns.reload();
    }
  }
  async function copy(url: string) {
    await run(() => navigator.clipboard.writeText(url), "Webhook address copied");
  }
  async function removeConn(c: Connection) {
    if (isLive(c)) return disconnect(c);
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
      title={managed ? source : `${source}: ${v.parent}s and ${v.child.toLowerCase()}s`}
      actions={
        managed ? (
          <Button size="sm" busy={busy} onClick={request}>
            <Plus className="size-4" /> {MANAGED[source].button}
          </Button>
        ) : login && loginIssue ? undefined : (
          <Button size="sm" busy={busy && login} onClick={() => connect()}>
            <Plus className="size-4" /> {byWebhook ? "Add a webhook" : `Connect ${v.parent}`}
          </Button>
        )
      }
    >
      <ErrorBox error={conns.error || accounts.error} />
      {conns.loading && !conns.data && <Spinner />}
      {loginIssue && !managed && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{loginIssue}</p>}
      {byWebhook && !!conns.data?.length && (
        <p className="mb-4 text-sm text-muted">
          In Google Ads, open the lead form, then Lead delivery, then Webhook. Paste the address from the Webhook button below. Google also asks for a key: type any word.
        </p>
      )}
      {managed && (
        <p className="mb-4 text-sm text-muted">
          By connecting, you allow RealFunnel to receive these leads for you through its account on Make (make.com). We never ask for your password.
        </p>
      )}
      {conns.data?.length === 0 && managed && (
        <Empty title={source === "WhatsApp" ? "No WhatsApp number connected" : "No Facebook Page connected"}>
          {MANAGED[source].hint} Add as many as you have.
        </Empty>
      )}
      {conns.data?.length === 0 && !loginIssue && (
        <Empty title={`No ${v.parent.toLowerCase()} connected`}>
          {login
            ? `Connect logs you in to ${LOGIN_NAME[source]} and brings in your ${v.child.toLowerCase()}s. Then map each to a venture and a team of reps. ${LOGIN_NOTE[source] ?? ""}`
            : `Connect one, then add its ${v.child.toLowerCase()}s and map each to a venture and a team of reps. Use Webhook for the address the portal posts leads to, or Pull to paste the portal's lead download address.`}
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
                    {c.provider === "managed" ? (c.status === "pending" ? "We will call you to sign in once. Leads start after that." : "Connected by RealFunnel") : isLogin(c) && c.external_user ? `Logged in as ${c.external_user}` : `${v.ref}: ${c.external_ref || "—"}`} {c.notes && `· ${c.notes}`}
                    {c.last_lead_at && ` · last lead ${when(c.last_lead_at)}`}
                  </p>
                  {c.last_error && <p className="text-xs text-red-600">{c.last_error}</p>}
                  {hooks[c.id] && (
                    <button onClick={() => copy(hooks[c.id])} className="mt-1 inline-flex max-w-full items-center gap-1.5 text-xs text-royal hover:underline" title="Copy">
                      <Copy className="size-3 shrink-0" />
                      <span className="truncate font-mono">{hooks[c.id]}</span>
                    </button>
                  )}
                </div>
                <Badge tone={c.status === "connected" ? "green" : c.status === "error" ? "red" : c.status === "pending" ? "amber" : "slate"}>{c.status === "pending" ? "setting up" : c.status}</Badge>
                {isLogin(c) && c.status !== "connected" && !loginIssue && (
                  <Button size="sm" onClick={() => connect(c)}>
                    <RefreshCw className="size-4" /> Reconnect
                  </Button>
                )}
                {(!login || c.provider === "webhook") && c.provider !== "managed" && !isLogin(c) && c.status !== "disconnected" && c.provider !== "pull" && (
                  <Button size="sm" variant="secondary" onClick={() => webhook(c)}>
                    <Webhook className="size-4" /> Webhook
                  </Button>
                )}
                {!login && !byWebhook && c.provider !== "managed" && !isLogin(c) && c.provider !== "webhook" && (
                  <Button size="sm" variant="secondary" onClick={() => setPull(c)}>
                    <Download className="size-4" /> Pull
                  </Button>
                )}
                {c.provider !== "managed" && (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => setAcctEdit({ connectionId: c.id })}>
                      <Plus className="size-4" /> {v.child}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setConnEdit(c)} aria-label="Edit connection">
                      <Pencil className="size-4" />
                    </Button>
                  </>
                )}
                <Button size="sm" variant="ghost" onClick={() => removeConn(c)} aria-label={isLive(c) ? "Disconnect" : "Remove connection"}>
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
                      <Td>
                        {a.venture_id ? (
                          ventureName(a.venture_id)
                        ) : (
                          <button onClick={() => setAcctEdit({ account: a, connectionId: c.id })} className="text-left text-sm font-semibold text-amber-700 hover:underline">
                            Choose venture
                            <span className="block text-xs font-normal">Leads wait until you do</span>
                          </button>
                        )}
                      </Td>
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
      <PullDrawer connection={pull} onClose={() => setPull(null)} onSaved={refresh} />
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

function PullDrawer({ connection, onClose, onSaved }: { connection: Connection | null; onClose: () => void; onSaved: () => void }) {
  return (
    <Drawer open={!!connection} onClose={onClose} title="Pull leads from the portal" subtitle={connection?.name}>
      {connection && <PullForm key={connection.id} connection={connection} onClose={onClose} onSaved={onSaved} />}
    </Drawer>
  );
}

function PullForm({ connection, onClose, onSaved }: { connection: Connection; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ url: "", header: "", value: "" });
  const { busy, run } = useAction();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const headers = f.header && f.value ? { [f.header]: f.value } : null;
    const r = await run(
      () => api<{ records: number }>("admin", `/admin/lead-source-connections/${connection.id}/pull`, { body: { url: f.url, headers } }),
      (x) => `Pull address saved: ${x.records} lead${x.records === 1 ? "" : "s"} in the last day. New leads arrive every 5 minutes.`,
    );
    if (r) {
      onSaved();
      onClose();
    }
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <p className="text-sm text-muted">
        Ask the portal&apos;s account manager for the lead download (pull) address, for example MagicBricks&apos; &ldquo;Pull API URL&rdquo;. We test it now, keep it encrypted and download new leads every 5 minutes.
      </p>
      <Field label="Pull address" hint={connection.provider === "pull" ? "Saved already. Paste a new one to replace it." : "Dates in the address (startDate, endDate) are filled in automatically."}>
        <Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} required type="url" placeholder="https://…" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Header name (optional)">
          <Input value={f.header} onChange={(e) => setF({ ...f, header: e.target.value })} placeholder="x-api-key" />
        </Field>
        <Field label="Header value">
          <Input value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          Test and save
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
      <Field label="Venture" hint="Leads go to the reps only after a venture is chosen. Waiting leads are saved then.">
        <Select value={f.venture_id} onChange={(e) => setF({ ...f, venture_id: e.target.value })}>
          <option value="">Not chosen</option>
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
