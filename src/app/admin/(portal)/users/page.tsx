"use client";

import { useState } from "react";
import { Plus, Pencil, ShieldCheck, Smartphone } from "lucide-react";
import { Badge, Button, Card, Drawer, ErrorBox, Field, Input, PageHeader, Select, Spinner, Table, Td, Toggle, confirmText, useAction } from "@/components/ui";
import { api, getSession, useApi } from "@/lib/api";
import { titleCase, when } from "@/lib/format";
import type { User, Venture } from "@/lib/types";
import { PHONE_HINT, mobileError, normalizeMobile } from "@/lib/phone";

const ROLE_TONE = { admin: "navy", manager: "blue", sales_rep: "green" } as const;

export default function UsersPage() {
  const [role, setRole] = useState("");
  const [active, setActive] = useState("true");
  const users = useApi<User[]>("admin", "/admin/users", { role, active });
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const roles = useApi<Record<string, string[]>>("admin", "/admin/roles");
  const [edit, setEdit] = useState<User | "new" | null>(null);
  const { run } = useAction();
  const meId = Number((getSession("admin")?.user as { id?: number } | undefined)?.id);
  const vname = (id: number) => ventures.data?.find((v) => v.id === id)?.name ?? `#${id}`;

  async function setAccess(u: User, on: boolean) {
    if (!on && !confirmText(`Remove ${u.name}'s access? They are logged out at once and can no longer get an OTP.`)) return;
    await run(() => api("admin", `/admin/users/${u.id}`, { method: "PATCH", body: { active: on } }), on ? `${u.name} can log in again` : `${u.name}'s access removed`);
    users.reload();
  }

  return (
    <>
      <PageHeader
        module="Module 02 · RBAC"
        title="Sales Team & Access"
        subtitle="Only numbers added here can get an OTP and log in to the mobile CRM. Remove access when someone leaves; their leads and history stay."
        actions={
          <Button onClick={() => setEdit("new")}>
            <Plus className="size-4" /> Add person
          </Button>
        }
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        <Card
          pad={false}
          title="People"
          actions={
            <>
              <Select value={role} onChange={(e) => setRole(e.target.value)} className="h-8 w-36 text-[13px]" aria-label="Role">
                <option value="">All roles</option>
                <option value="sales_rep">Sales reps</option>
                <option value="manager">Managers</option>
                <option value="admin">Admins</option>
              </Select>
              <Select value={active} onChange={(e) => setActive(e.target.value)} className="h-8 w-36 text-[13px]" aria-label="Access">
                <option value="true">Has access</option>
                <option value="false">Access removed</option>
                <option value="">Everyone</option>
              </Select>
            </>
          }
        >
          <ErrorBox error={users.error} onRetry={users.reload} />
          {users.loading && !users.data ? (
            <Spinner />
          ) : (
            <Table head={["Person", "Role", "Ventures", "Added", "Access", ""]} empty={users.data?.length === 0 ? <p className="p-6 text-center text-sm text-muted">Nobody matches.</p> : null}>
              {users.data?.map((u) => (
                <tr key={u.id} className={u.active ? "" : "opacity-60"}>
                  <Td>
                    <p className="font-semibold text-navy">{u.name}</p>
                    <p className="text-xs text-muted">
                      {u.phone}
                      {u.email && ` · ${u.email}`}
                    </p>
                  </Td>
                  <Td>
                    <Badge tone={ROLE_TONE[u.role]}>{titleCase(u.role)}</Badge>
                  </Td>
                  <Td className="max-w-[260px] text-xs text-slate-600">{u.venture_ids.length ? u.venture_ids.map(vname).join(", ") : <span className="text-amber-700">No ventures</span>}</Td>
                  <Td className="whitespace-nowrap text-xs text-muted">{when(u.created_at)}</Td>
                  <Td>{u.id === meId ? <span className="text-xs text-muted">You</span> : <Toggle checked={u.active} onChange={(on) => setAccess(u, on)} />}</Td>
                  <Td className="text-right">
                    <Button size="sm" variant="ghost" onClick={() => setEdit(u)} aria-label="Edit">
                      <Pencil className="size-4" />
                    </Button>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <div className="space-y-5">
          <Card title="How access works">
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex gap-2.5">
                <Smartphone className="mt-0.5 size-4 shrink-0 text-royal" />
                Sales reps use the mobile CRM only. They log in with an OTP to the number you add.
              </li>
              <li className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-royal" />
                Turning access off logs them out immediately and blocks new OTPs.
              </li>
            </ul>
          </Card>
          <Card title="Roles">
            <div className="space-y-3 text-sm">
              {Object.entries(roles.data || {}).map(([r, can]) => (
                <div key={r}>
                  <Badge tone={ROLE_TONE[r as keyof typeof ROLE_TONE] ?? "slate"}>{titleCase(r)}</Badge>
                  <p className="mt-1 text-xs text-muted">{can.join(" · ")}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit && edit !== "new" ? `Edit ${edit.name}` : "Add a person"} subtitle="Choose which ventures they can sell.">
        {edit && (
          <UserForm
            key={edit === "new" ? "new" : edit.id}
            user={edit === "new" ? null : edit}
            ventures={ventures.data || []}
            onClose={() => setEdit(null)}
            onSaved={() => {
              setEdit(null);
              users.reload();
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function UserForm({ user, ventures, onClose, onSaved }: { user: User | null; ventures: Venture[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ name: user?.name ?? "", phone: user?.phone ?? "+91", email: user?.email ?? "", role: user?.role ?? "sales_rep" });
  const [vids, setVids] = useState<number[]>(user?.venture_ids ?? ventures.map((v) => v.id));
  const { busy, run } = useAction();
  const [touched, setTouched] = useState(false);
  const phoneError = user ? null : mobileError(f.phone);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (phoneError) return;
    const r = await run(
      () =>
        user
          ? api("admin", `/admin/users/${user.id}`, { method: "PATCH", body: { name: f.name, role: f.role, venture_ids: vids } })
          : api("admin", "/admin/users", { body: { name: f.name, phone: normalizeMobile(f.phone), email: f.email || null, role: f.role, venture_ids: vids } }),
      user ? "Saved" : `${f.name} added. They can log in with an OTP now.`,
    );
    if (r) onSaved();
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Name">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} />
      </Field>
      <Field
        label="Mobile number"
        hint={
          user ? (
            "To change a number, remove access and add the person again."
          ) : touched && phoneError ? (
            <span className="text-red-600">{phoneError}</span>
          ) : (
            PHONE_HINT
          )
        }
      >
        <Input
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value })}
          onBlur={() => setTouched(true)}
          required
          disabled={!!user}
          inputMode="tel"
          maxLength={20}
          aria-invalid={touched && !!phoneError}
          className={touched && phoneError ? "border-red-400 focus:border-red-500 focus:ring-red-200" : undefined}
        />
      </Field>
      {!user && (
        <Field label="Email (optional)">
          <Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </Field>
      )}
      <Field label="Role">
        <Select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as User["role"] })}>
          <option value="sales_rep">Sales rep (mobile app)</option>
          <option value="manager">Manager (read admin, mobile app)</option>
          <option value="admin">Admin (full control)</option>
        </Select>
      </Field>
      <Field label="Ventures">
        <div className="space-y-1.5">
          {ventures.map((v) => (
            <label key={v.id} className="flex items-center gap-2.5 text-sm">
              <input type="checkbox" className="size-4 accent-royal" checked={vids.includes(v.id)} onChange={(e) => setVids(e.target.checked ? [...vids, v.id] : vids.filter((x) => x !== v.id))} />
              {v.name}
            </label>
          ))}
        </div>
      </Field>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {user ? "Save" : "Add and give access"}
        </Button>
      </div>
    </form>
  );
}
