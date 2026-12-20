"use client";

import { useRef, useState } from "react";
import {
  Upload,
  Link2,
  Copy,
  ExternalLink,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Film,
  Sheet,
  Presentation,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Drawer,
  Empty,
  ErrorBox,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
  Table,
  Td,
  Toggle,
  confirmText,
  useAction,
  useToast,
} from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { when } from "@/lib/format";
import type { Venture, VentureDoc } from "@/lib/types";

const ACCEPT =
  ".pdf,.jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.doc,.docx,.xls,.xlsx,.ppt,.pptx";
const MAX = 100 * 1024 * 1024;
const ICON: Record<string, React.ComponentType<{ className?: string }>> = {
  pdf: FileText,
  image: ImageIcon,
  video: Film,
  sheet: Sheet,
  slides: Presentation,
  link: Link2,
};

function size(b: number | null) {
  if (!b) return "";
  return b >= 1024 * 1024
    ? `${(b / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(b / 1024))} KB`;
}

/** Some browsers give no type for Office files; fill it in from the extension. */
function typeOf(f: File) {
  if (f.type) return f.type;
  const ext = f.name.split(".").pop()?.toLowerCase();
  return (
    (
      {
        pdf: "application/pdf",
        doc: "application/msword",
        docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        xls: "application/vnd.ms-excel",
        xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        ppt: "application/vnd.ms-powerpoint",
        pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        mov: "video/quicktime",
      } as Record<string, string>
    )[ext ?? ""] ?? "application/octet-stream"
  );
}

export default function BrochuresPage() {
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const [picked, setPicked] = useState<number | null>(null);
  const vid = picked ?? ventures.data?.[0]?.id ?? null;
  const [archived, setArchived] = useState(false);
  const docs = useApi<VentureDoc[]>(
    "admin",
    vid ? `/admin/ventures/${vid}/documents` : null,
    { include_archived: archived ? "true" : "" },
  );
  const [edit, setEdit] = useState<VentureDoc | "link" | null>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const { run } = useAction();

  async function uploadAll(files: FileList | null) {
    if (!vid || !files?.length) return;
    let done = 0;
    for (const f of Array.from(files)) {
      if (f.size > MAX) {
        toast(`${f.name} is over 100 MB`, "err");
        continue;
      }
      setProgress(`Uploading ${f.name} (${done + 1} of ${files.length})…`);
      const ok = await run(async () => {
        const ctype = typeOf(f);
        const u = await api<{
          url: string;
          storage_key: string;
          headers: Record<string, string>;
        }>("admin", `/admin/ventures/${vid}/documents/upload-url`, {
          body: { filename: f.name, content_type: ctype, size_bytes: f.size },
        });
        const put = await fetch(u.url, {
          method: "PUT",
          headers: u.headers,
          body: f,
        });
        if (!put.ok)
          throw new Error(
            `Upload of ${f.name} failed (${put.status}). Check the bucket's CORS setting.`,
          );
        return api("admin", `/admin/ventures/${vid}/documents`, {
          body: {
            name: f.name.replace(/\.[^.]+$/, ""),
            storage_key: u.storage_key,
          },
        });
      });
      if (ok) done++;
    }
    setProgress(null);
    if (file.current) file.current.value = "";
    if (done)
      toast(
        `${done} file${done > 1 ? "s" : ""} added. Reps can send ${done > 1 ? "them" : "it"} from the app now.`,
      );
    docs.reload();
  }

  async function copy(d: VentureDoc) {
    if (d.url)
      await run(() => navigator.clipboard.writeText(d.url!), "Link copied");
  }
  async function toggle(d: VentureDoc) {
    await run(
      () =>
        api("admin", `/admin/documents/${d.id}`, {
          method: "PATCH",
          body: { active: !d.active },
        }),
      d.active ? "Hidden from reps" : "Shown to reps again",
    );
    docs.reload();
  }
  async function remove(d: VentureDoc) {
    const msg = d.sent_count
      ? `${d.name} was sent to ${d.sent_count} buyer${d.sent_count > 1 ? "s" : ""}. It will be archived: hidden from reps, and the links buyers have keep working.`
      : `Delete ${d.name}? The file is removed from storage.`;
    if (!confirmText(msg)) return;
    await run(
      () =>
        api<{ archived?: boolean }>("admin", `/admin/documents/${d.id}`, {
          method: "DELETE",
        }),
      (r) => (r?.archived ? "Archived" : "Deleted"),
    );
    docs.reload();
  }

  return (
    <>
      <PageHeader
        title="Brochures & Media"
        subtitle="Brochures, layouts, photos, videos and price sheets of each venture. Files are kept in your organization's private storage; reps send them to buyers from the app with a permanent link."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setEdit("link")}
              disabled={!vid}
            >
              <Link2 className="size-4" /> Add link
            </Button>
            <Button
              onClick={() => file.current?.click()}
              disabled={!vid || !!progress}
            >
              <Upload className="size-4" /> Upload files
            </Button>
            <input
              ref={file}
              type="file"
              multiple
              accept={ACCEPT}
              className="hidden"
              onChange={(e) => uploadAll(e.target.files)}
            />
          </>
        }
      />
      <ErrorBox error={ventures.error} onRetry={ventures.reload} />
      <Card
        pad={false}
        title={
          <Select
            value={vid ?? ""}
            onChange={(e) => setPicked(Number(e.target.value))}
            className="h-9 w-72"
            aria-label="Venture"
          >
            {(ventures.data ?? []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </Select>
        }
        actions={
          <Toggle
            checked={archived}
            onChange={setArchived}
            label="Show archived"
          />
        }
      >
        {progress && (
          <p className="border-b border-line bg-ice px-5 py-2.5 text-sm text-navy">
            {progress}
          </p>
        )}
        <ErrorBox error={docs.error} onRetry={docs.reload} />
        {!vid || docs.loading ? (
          <Spinner />
        ) : (
          <Table
            head={["File", "Type", "Size", "Sent", "Added", ""]}
            empty={
              docs.data?.length === 0 && (
                <Empty title="No files for this venture yet">
                  Upload the brochure, master layout, price sheet, site photos
                  or walkthrough video (PDF, images, MP4, Word, Excel or
                  PowerPoint, up to 100 MB each).
                </Empty>
              )
            }
          >
            {(docs.data ?? []).map((d) => {
              const Icon = ICON[d.kind] ?? FileText;
              return (
                <tr key={d.id} className={d.active ? "" : "opacity-60"}>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <Icon className="size-4 shrink-0 text-royal" />
                      <div>
                        <p className="font-medium text-ink">{d.name}</p>
                        {d.meta && (
                          <p className="text-xs text-muted">{d.meta}</p>
                        )}
                      </div>
                      {!d.active && <Badge>archived</Badge>}
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={d.kind === "link" ? "slate" : "blue"}>
                      {d.kind}
                    </Badge>
                  </Td>
                  <Td className="text-muted">{size(d.size_bytes)}</Td>
                  <Td className="text-muted">
                    {d.sent_count ? `${d.sent_count}×` : "—"}
                  </Td>
                  <Td className="text-muted">{when(d.created_at)}</Td>
                  <Td>
                    <div className="flex justify-end gap-1">
                      {d.url && (
                        <>
                          <a
                            href={d.url}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                            aria-label="Open"
                          >
                            <ExternalLink className="size-4" />
                          </a>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => copy(d)}
                            aria-label="Copy link"
                          >
                            <Copy className="size-4" />
                          </Button>
                        </>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setEdit(d)}
                        aria-label="Rename"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggle(d)}
                        aria-label={
                          d.active ? "Hide from reps" : "Show to reps"
                        }
                      >
                        {d.active ? (
                          <EyeOff className="size-4" />
                        ) : (
                          <Eye className="size-4" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => remove(d)}
                        aria-label="Delete"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </Td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>
      <Drawer
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit === "link" ? "Add a link" : "Rename file"}
        subtitle={
          edit === "link"
            ? "A YouTube walkthrough, 3D tour or website page"
            : undefined
        }
      >
        {edit && vid && (
          <DocForm
            key={edit === "link" ? "link" : edit.id}
            doc={edit === "link" ? null : edit}
            ventureId={vid}
            onClose={() => setEdit(null)}
            onSaved={() => {
              setEdit(null);
              docs.reload();
            }}
          />
        )}
      </Drawer>
    </>
  );
}

function DocForm({
  doc,
  ventureId,
  onClose,
  onSaved,
}: {
  doc: VentureDoc | null;
  ventureId: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [f, setF] = useState({
    name: doc?.name ?? "",
    meta: doc?.meta ?? "",
    url: "",
  });
  const { busy, run } = useAction();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(
      () =>
        doc
          ? api("admin", `/admin/documents/${doc.id}`, {
              method: "PATCH",
              body: { name: f.name, meta: f.meta || null },
            })
          : api("admin", `/admin/ventures/${ventureId}/documents`, {
              body: { name: f.name, meta: f.meta || null, url: f.url },
            }),
      doc ? "Saved" : "Link added",
    );
    if (r) onSaved();
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Title reps and buyers see">
        <Input
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
          required
          minLength={2}
          maxLength={160}
        />
      </Field>
      <Field label="Short note (optional)" hint="For example: Updated Dec 2026">
        <Input
          value={f.meta}
          onChange={(e) => setF({ ...f, meta: e.target.value })}
          maxLength={200}
        />
      </Field>
      {!doc && (
        <Field label="Link">
          <Input
            type="url"
            value={f.url}
            onChange={(e) => setF({ ...f, url: e.target.value })}
            required
            placeholder="https://…"
          />
        </Field>
      )}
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
