"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2, FlaskConical } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, Field, Input, PageHeader, Select, Spinner, Toggle, confirmText, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { inrShort } from "@/lib/format";
import type { Rule, SourceSummary, User, Venture } from "@/lib/types";

export default function RoutingPage() {
  const rules = useApi<Rule[]>("admin", "/admin/routing-rules");
  const users = useApi<User[]>("admin", "/admin/users", { active: "true" });
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const sources = useApi<SourceSummary[]>("admin", "/admin/lead-sources");
  const [edit, setEdit] = useState<Rule | "new" | null>(null);
  const { run } = useAction();
  const name = (id: number) => users.data?.find((u) => u.id === id)?.name ?? `#${id}`;
  const vname = (id: number) => ventures.data?.find((v) => v.id === id)?.name ?? `#${id}`;
  const list = [...(rules.data || [])].sort((a, b) => a.priority - b.priority || a.id - b.id);

  async function move(i: number, d: -1 | 1) {
    const ids = list.map((r) => r.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    await run(() => api("admin", "/admin/routing-rules/order", { method: "PUT", body: { ids } }));
    rules.reload();
  }
  async function toggle(r: Rule) {
    await run(() => api("admin", `/admin/routing-rules/${r.id}`, { method: "PATCH", body: { active: !r.active } }), r.active ? "Rule paused" : "Rule active");
    rules.reload();
  }
  async function remove(r: Rule) {
    if (!confirmText(`Delete rule "${r.name}"?`)) return;
    await run(() => api("admin", `/admin/routing-rules/${r.id}`, { method: "DELETE" }), "Rule deleted");
    rules.reload();
  }

  return (
    <>
      <PageHeader
        module="Lead sources & ads"
        title="Lead Routing Rules"
        subtitle="New leads are checked against these rules from the top. The first matching rule picks the rep: one person, or a team in rotation."
        actions={
          <Button onClick={() => setEdit("new")}>
            <Plus className="size-4" /> New rule
          </Button>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-3">
          <ErrorBox error={rules.error} onRetry={rules.reload} />
          {rules.loading && !rules.data && <Spinner />}
          {rules.data?.length === 0 && <Empty title="No routing rules">Without rules, leads go to the account&apos;s assignee team or stay unassigned.</Empty>}
          {list.map((r, i) => {
            const c = r.conditions;
            const parts = [
              c.sources.length ? `Source is ${c.sources.join(" or ")}` : null,
              c.venture_ids.length ? `Venture is ${c.venture_ids.map(vname).join(" or ")}` : null,
              c.property_types.length ? `Wants ${c.property_types.join(" or ")}` : null,
              c.budget_min || c.budget_max ? `Budget ${c.budget_min ? inrShort(c.budget_min) : "any"} to ${c.budget_max ? inrShort(c.budget_max) : "any"}` : null,
            ].filter(Boolean);
            return (
              <div key={r.id} className="flex items-start gap-3 rounded-xl border border-line bg-white p-4">
                <div className="flex flex-col items-center gap-1 pt-0.5">
                  <span className="grid size-7 place-items-center rounded-full bg-royal-50 text-xs font-bold text-royal">{i + 1}</span>
                  <button disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30" aria-label="Move up">
                    <ArrowUp className="size-4" />
                  </button>
                  <button disabled={i === list.length - 1} onClick={() => move(i, 1)} className="rounded p-0.5 text-muted hover:text-ink disabled:opacity-30" aria-label="Move down">
                    <ArrowDown className="size-4" />
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-navy">{r.name}</p>
                    {!r.active && <Badge>Paused</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    <b className="text-[11px] font-bold uppercase tracking-wider text-muted">If </b>
                    {parts.length ? parts.join(" and ") : "any lead"}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-600">
                    <b className="text-[11px] font-bold uppercase tracking-wider text-muted">Then </b>
                    {r.assign_to ? `assign to ${name(r.assign_to)}` : r.team.length ? `rotate among ${r.team.map(name).join(", ")}` : "leave unassigned"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Toggle checked={r.active} onChange={() => toggle(r)} />
                  <Button size="sm" variant="ghost" onClick={() => setEdit(r)} aria-label="Edit">
                    <Pencil className="size-4" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => remove(r)} aria-label="Delete">
                    <Trash2 className="size-4 text-red-500" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
        <TestLead sources={sources.data || []} ventures={ventures.data || []} />
      </div>
      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit && edit !== "new" ? "Edit rule" : "New routing rule"} wide>
        {edit && (
          <RuleForm
            key={edit === "new" ? "new" : edit.id}
            rule={edit === "new" ? null : edit}
            count={list.length}
            users={(users.data || []).filter((u) => u.role !== "admin")}
            ventures={ventures.data || []}
            sources={(sources.data || []).map((s) => s.source)}
            onClose={() => setEdit(null)}
            onSaved={() => {
              setEdit(null);
              rules.reload();
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function Chips({ options, value, onChange }: { options: { value: string; label: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = value.includes(o.value);
        return (
          <button
            type="button"
            key={o.value}
            onClick={() => onChange(on ? value.filter((x) => x !== o.value) : [...value, o.value])}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-royal bg-royal text-white" : "border-line bg-white text-slate-700 hover:border-royal/50"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

function RuleForm({ rule, count, users, ventures, sources, onClose, onSaved }: { rule: Rule | null; count: number; users: User[]; ventures: Venture[]; sources: string[]; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(rule?.name ?? "");
  const [srcs, setSrcs] = useState<string[]>(rule?.conditions.sources ?? []);
  const [vids, setVids] = useState<string[]>((rule?.conditions.venture_ids ?? []).map(String));
  const [ptypes, setPtypes] = useState<string[]>(rule?.conditions.property_types ?? []);
  const [bmin, setBmin] = useState(rule?.conditions.budget_min ? String(rule.conditions.budget_min) : "");
  const [bmax, setBmax] = useState(rule?.conditions.budget_max ? String(rule.conditions.budget_max) : "");
  const [how, setHow] = useState<"one" | "team">(rule?.team.length ? "team" : "one");
  const [one, setOne] = useState(rule?.assign_to ? String(rule.assign_to) : "");
  const [team, setTeam] = useState<string[]>((rule?.team ?? []).map(String));
  const { busy, run } = useAction();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      name,
      conditions: { sources: srcs, venture_ids: vids.map(Number), property_types: ptypes, budget_min: bmin ? Number(bmin) : null, budget_max: bmax ? Number(bmax) : null },
      assign_to: how === "one" && one ? Number(one) : null,
      team: how === "team" ? team.map(Number) : [],
      ...(rule ? {} : { priority: (count + 1) * 10, active: true }),
    };
    const r = await run(() => (rule ? api("admin", `/admin/routing-rules/${rule.id}`, { method: "PATCH", body }) : api("admin", "/admin/routing-rules", { body })), "Rule saved");
    if (r) onSaved();
  }

  return (
    <form onSubmit={save} className="space-y-5">
      <Field label="Rule name">
        <Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Meta leads for Skyline to Team A" />
      </Field>
      <div className="rounded-xl border border-line p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">If the lead… (leave a group empty for any)</p>
        <div className="space-y-4">
          <Field label="Came from">
            <Chips options={sources.map((s) => ({ value: s, label: s }))} value={srcs} onChange={setSrcs} />
          </Field>
          <Field label="Is for venture">
            <Chips options={ventures.map((v) => ({ value: String(v.id), label: v.name }))} value={vids} onChange={setVids} />
          </Field>
          <Field label="Wants">
            <Chips
              options={[
                { value: "plot", label: "Plot" },
                { value: "apartment", label: "Apartment" },
                { value: "villa", label: "Villa" },
              ]}
              value={ptypes}
              onChange={setPtypes}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Budget at least (₹)">
              <Input type="number" min={0} value={bmin} onChange={(e) => setBmin(e.target.value)} />
            </Field>
            <Field label="Budget at most (₹)">
              <Input type="number" min={0} value={bmax} onChange={(e) => setBmax(e.target.value)} />
            </Field>
          </div>
        </div>
      </div>
      <div className="rounded-xl border border-line p-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted">Then assign to</p>
        <div className="mb-3 flex gap-2">
          <Button type="button" size="sm" variant={how === "one" ? "primary" : "secondary"} onClick={() => setHow("one")}>
            One person
          </Button>
          <Button type="button" size="sm" variant={how === "team" ? "primary" : "secondary"} onClick={() => setHow("team")}>
            A team, in rotation
          </Button>
        </div>
        {how === "one" ? (
          <Select value={one} onChange={(e) => setOne(e.target.value)} required>
            <option value="">Choose a rep</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role.replace("_", " ")})
              </option>
            ))}
          </Select>
        ) : (
          <Chips options={users.map((u) => ({ value: String(u.id), label: u.name }))} value={team} onChange={setTeam} />
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy} disabled={how === "team" && !team.length}>
          Save rule
        </Button>
      </div>
    </form>
  );
}

function TestLead({ sources, ventures }: { sources: SourceSummary[]; ventures: Venture[] }) {
  const [f, setF] = useState({ source: "", venture_id: "", property_type: "", budget_max: "" });
  const [out, setOut] = useState<{ rule_id: number | null; rule_name: string | null; assignee_name: string | null } | null>(null);
  const { busy, run } = useAction();
  async function test(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() =>
      api<{ rule_id: number | null; rule_name: string | null; assignee_name: string | null }>("admin", "/admin/routing-rules/preview", {
        body: {
          source: f.source || null,
          venture_id: f.venture_id ? Number(f.venture_id) : null,
          property_type: f.property_type || null,
          budget_max: f.budget_max ? Number(f.budget_max) : null,
        },
      }),
    );
    if (r) setOut(r);
  }
  return (
    <Card title="Test a lead" actions={<FlaskConical className="size-4 text-royal" />}>
      <form onSubmit={test} className="space-y-3">
        <Field label="Source">
          <Select value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>
            <option value="">Any</option>
            {sources.map((s) => (
              <option key={s.source}>{s.source}</option>
            ))}
          </Select>
        </Field>
        <Field label="Venture">
          <Select value={f.venture_id} onChange={(e) => setF({ ...f, venture_id: e.target.value })}>
            <option value="">None</option>
            {ventures.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Wants">
          <Select value={f.property_type} onChange={(e) => setF({ ...f, property_type: e.target.value })}>
            <option value="">Not said</option>
            <option value="plot">Plot</option>
            <option value="apartment">Apartment</option>
            <option value="villa">Villa</option>
          </Select>
        </Field>
        <Field label="Budget (₹)">
          <Input type="number" min={0} value={f.budget_max} onChange={(e) => setF({ ...f, budget_max: e.target.value })} />
        </Field>
        <Button type="submit" variant="secondary" busy={busy} className="w-full">
          Which rule wins?
        </Button>
      </form>
      {out && (
        <div className="mt-4 rounded-lg bg-royal-50 px-4 py-3 text-sm text-navy">
          {out.rule_id ? (
            <>
              Rule <b>{out.rule_name}</b> matches → <b>{out.assignee_name ?? "no one available"}</b>
            </>
          ) : (
            "No rule matches; the lead goes to the account's team or stays unassigned."
          )}
        </div>
      )}
    </Card>
  );
}
