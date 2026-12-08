"use client";

import { useState } from "react";
import { HardDrive, KeyRound, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, Drawer, ErrorBox, Field, Input, PageHeader, Spinner, Table, Td, Toggle, confirmText, useAction } from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { when } from "@/lib/format";

type Config = { key: string; value: string | null; is_secret: boolean; has_value: boolean; description: string; updated_by: string; updated_at: string | null };
type Bucket = { driver: string; bucket: string; exists: boolean; error: string | null; environment: string };

export default function ConfigPage() {
  const configs = useApi<Config[]>("platform", "/platform/configs");
  const bucket = useApi<Bucket>("platform", "/platform/storage");
  const [edit, setEdit] = useState<Config | "new" | null>(null);
  const act = useAction();

  async function ensure() {
    const r = await act.run(() => api<Bucket & { created: boolean }>("platform", "/platform/storage/ensure", { method: "POST" }), (x) => (x.created ? `Bucket ${x.bucket} created` : "Bucket already exists"));
    if (r) bucket.reload();
  }
  async function remove(c: Config) {
    if (!confirmText(`Delete ${c.key}?`)) return;
    await act.run(() => api("platform", `/platform/configs/${c.key}`, { method: "DELETE" }), "Deleted");
    configs.reload();
  }

  return (
    <>
      <PageHeader
        title="Platform Config & Storage"
        subtitle="Settings the platform and its admins rely on, kept in the control-plane database. Every change is snapshotted to the platform bucket (secrets left out)."
        actions={
          <Button onClick={() => setEdit("new")}>
            <Plus className="size-4" /> New setting
          </Button>
        }
      />
      <Card title="Platform bucket" className="mb-5" actions={<HardDrive className="size-4 text-royal" />}>
        {bucket.loading && !bucket.data ? (
          <Spinner />
        ) : bucket.data ? (
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="break-all font-semibold text-navy">{bucket.data.bucket}</p>
              <p className="text-sm text-muted">
                {bucket.data.driver === "s3" ? "AWS S3" : "Local folder (development)"} · {bucket.data.environment} · config snapshots in <code>config/latest.json</code>
                {bucket.data.error && ` · error ${bucket.data.error}`}
              </p>
            </div>
            {bucket.data.exists ? (
              <Badge tone="green">Exists</Badge>
            ) : (
              <Button onClick={ensure} busy={act.busy}>
                Create bucket
              </Button>
            )}
          </div>
        ) : (
          <ErrorBox error={bucket.error} />
        )}
      </Card>
      <Card title="Settings" pad={false}>
        <ErrorBox error={configs.error} onRetry={configs.reload} />
        {configs.loading && !configs.data ? (
          <Spinner />
        ) : (
          <Table head={["Key", "Value", "Description", "Last change", ""]}>
            {configs.data?.map((c) => (
              <tr key={c.key}>
                <Td className="whitespace-nowrap font-mono text-[13px] text-navy">
                  {c.key} {c.is_secret && <KeyRound className="inline size-3.5 text-amber-600" />}
                </Td>
                <Td className="max-w-[280px] truncate text-sm">
                  {c.is_secret ? <Badge tone={c.has_value ? "green" : "amber"}>{c.has_value ? "Secret set" : "Not set"}</Badge> : c.value || <span className="text-muted">Not set</span>}
                </Td>
                <Td className="text-xs text-muted">{c.description}</Td>
                <Td className="whitespace-nowrap text-xs text-muted">{c.updated_at ? `${when(c.updated_at)}` : "—"}</Td>
                <Td className="whitespace-nowrap text-right">
                  <Button size="sm" variant="ghost" onClick={() => setEdit(c)} aria-label="Edit">
                    <Pencil className="size-4" />
                  </Button>
                  {c.updated_at && (
                    <Button size="sm" variant="ghost" onClick={() => remove(c)} aria-label="Delete">
                      <Trash2 className="size-4 text-red-500" />
                    </Button>
                  )}
                </Td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <Drawer open={!!edit} onClose={() => setEdit(null)} title={edit && edit !== "new" ? edit.key : "New setting"}>
        {edit && (
          <ConfigForm
            key={edit === "new" ? "new" : edit.key}
            config={edit === "new" ? null : edit}
            onDone={() => {
              setEdit(null);
              configs.reload();
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function ConfigForm({ config, onDone }: { config: Config | null; onDone: () => void }) {
  const [key, setKey] = useState(config?.key ?? "");
  const [value, setValue] = useState(config && !config.is_secret ? config.value ?? "" : "");
  const [secret, setSecret] = useState(config?.is_secret ?? false);
  const [desc, setDesc] = useState(config?.description ?? "");
  const { busy, run } = useAction();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const r = await run(
          () => api<{ snapshot: string | null }>("platform", `/platform/configs/${key}`, { method: "PUT", body: { value, is_secret: secret, description: desc } }),
          (x) => (x.snapshot ? "Saved and snapshotted to the bucket" : "Saved (create the bucket to keep snapshots)"),
        );
        if (r) onDone();
      }}
      className="space-y-4"
    >
      <Field label="Key" hint="Lowercase letters, digits, dots and underscores.">
        <Input value={key} onChange={(e) => setKey(e.target.value)} disabled={!!config} required pattern="[a-z][a-z0-9_.]{1,79}" placeholder="admin_api_url" />
      </Field>
      <Field label="Value" hint={secret && config?.has_value ? "Leave empty to keep the stored secret." : undefined}>
        <Input type={secret ? "password" : "text"} autoComplete="off" value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <Toggle checked={secret} onChange={setSecret} label="Secret (encrypted, never shown again)" />
      <Field label="Description">
        <Input value={desc} onChange={(e) => setDesc(e.target.value)} maxLength={300} />
      </Field>
      <div className="flex justify-end">
        <Button type="submit" busy={busy}>
          Save
        </Button>
      </div>
    </form>
  );
}
