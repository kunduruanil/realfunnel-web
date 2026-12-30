"use client";

import { useEffect, useState } from "react";
import { PauseCircle, Play, Pencil } from "lucide-react";
import { Button, Drawer, Field, Input, Select, Textarea, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import type { Unit, UnitAction, UnitActionResult, Venture } from "@/lib/types";

/** Why a builder keeps units back from sale (same keys as the API). */
export const BLOCK_REASONS: Record<string, string> = {
  management_quota: "Management or owner quota",
  landowner_share: "Landowner share (JDA)",
  later_release: "Kept for a later release",
  reserved: "Reserved for an investor or channel partner",
  legal_or_approval: "Legal, title or approval issue",
  price_revision: "Price revision",
  other: "Other",
};

/** Why a builder pauses a venture's sales (same keys as the API). */
export const PAUSE_REASONS: Record<string, string> = {
  price_revision: "Price revision",
  rera_or_approval: "RERA or approval pending",
  legal: "Legal or title issue",
  builder_decision: "Builder's decision",
  other: "Other",
};

/** Tomorrow as YYYY-MM-DD in the browser's time zone: the earliest release or resume day. */
function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** A release or resume time from the API (00:00 IST of the chosen day) as "16 Jan 2027". */
export function dayLabel(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** The banner on a paused venture: why, until when, and buttons to change or open sales. */
export function PausedBanner({ venture, onEdit, onOpen, busy }: { venture: Venture; onEdit: () => void; onOpen: () => void; busy: boolean }) {
  const s = venture.sales;
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
      <div className="flex items-start gap-3">
        <PauseCircle className="mt-0.5 size-5 shrink-0 text-amber-600" />
        <div className="text-sm">
          <p className="font-semibold text-amber-900">
            Sales paused{s.reason_label ? `: ${s.reason_label}` : ""}
            {s.resume_at ? ` · opens again on ${dayLabel(s.resume_at)}` : " · until you open them"}
          </p>
          <p className="text-amber-800/90">
            The sales team still sees this venture and its leads, but no units, and can&apos;t place token holds. The WhatsApp bot keeps taking enquiries.
            {s.note && <> Note: {s.note}</>}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={onEdit}>
          <Pencil className="size-4" /> Change
        </Button>
        <Button size="sm" variant="success" busy={busy} onClick={onOpen}>
          <Play className="size-4" /> Open sales
        </Button>
      </div>
    </div>
  );
}

/** Pause a venture's sales (reason, optional resume day, note), or change an existing pause. */
export function PauseDrawer({ venture, open, onClose, onSaved }: { venture: Venture; open: boolean; onClose: () => void; onSaved: () => void }) {
  return (
    <Drawer open={open} onClose={onClose} title={venture.sales.paused ? "Change the pause" : "Pause sales"} subtitle={venture.name}>
      {open && <PauseForm venture={venture} onClose={onClose} onSaved={onSaved} />}
    </Drawer>
  );
}

function PauseForm({ venture, onClose, onSaved }: { venture: Venture; onClose: () => void; onSaved: () => void }) {
  const s = venture.sales;
  const [f, setF] = useState({
    reason: s.reason ?? "price_revision",
    resume_on: s.resume_at ? new Date(s.resume_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "",
    note: s.note ?? "",
  });
  const { busy, run } = useAction();

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(
      () =>
        api<{ venture: Venture; open_holds: number }>("admin", `/admin/ventures/${venture.id}/sales`, {
          method: "PUT",
          body: { status: "paused", reason: f.reason, resume_on: f.resume_on || null, note: f.note.trim() || null },
        }),
      (x) => (x.open_holds ? `Sales paused. ${x.open_holds} token hold${x.open_holds > 1 ? "s" : ""} placed earlier still run.` : "Sales paused"),
    );
    if (r) onSaved();
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
        <p className="mb-1 font-semibold text-navy">What a pause does</p>
        <ul className="list-disc space-y-0.5 pl-5">
          <li>The sales team keeps the venture, its leads, calls and site visits.</li>
          <li>They see no units and can&apos;t place new token holds (app or WhatsApp).</li>
          <li>The WhatsApp bot keeps taking enquiries and tells buyers bookings are paused.</li>
          <li>Holds already placed and sold units are not touched.</li>
        </ul>
        <p className="mt-2 text-xs text-muted">To hide a closed project completely, set it to Inactive under Edit venture instead.</p>
      </div>
      <Field label="Reason">
        <Select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>
          {Object.entries(PAUSE_REASONS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Open sales again on (optional)" hint="Sales open by themselves at 00:00 IST that day and the sales team gets an alert. Leave empty to open them yourself.">
        <Input type="date" min={tomorrow()} value={f.resume_on} onChange={(e) => setF({ ...f, resume_on: e.target.value })} />
      </Field>
      <Field label="Note (only admins see it)">
        <Textarea rows={2} maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="New rate card from 1 Feb" />
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {venture.sales.paused ? "Save" : "Pause sales"}
        </Button>
      </div>
    </form>
  );
}

const ACTION_TEXT: Record<UnitAction, { title: string; button: string; done: string }> = {
  block: { title: "Block units", button: "Block", done: "blocked" },
  release: { title: "Release units", button: "Release", done: "released" },
  delete: { title: "Delete units", button: "Delete", done: "deleted" },
};

/** Block, release or delete chosen units: shows what will happen (dry run) and asks to confirm. */
export function UnitActionDrawer({
  venture,
  action,
  units,
  onClose,
  onDone,
}: {
  venture: Venture;
  action: UnitAction | null;
  units: Unit[];
  onClose: () => void;
  onDone: () => void;
}) {
  const t = action ? ACTION_TEXT[action] : null;
  return (
    <Drawer open={!!action} onClose={onClose} title={t ? `${t.title} (${units.length})` : ""} subtitle={venture.name}>
      {action && <ActionForm key={action + units.map((u) => u.id).join(",")} venture={venture} action={action} units={units} onClose={onClose} onDone={onDone} />}
    </Drawer>
  );
}

function ActionForm({ venture, action, units, onClose, onDone }: { venture: Venture; action: UnitAction; units: Unit[]; onClose: () => void; onDone: () => void }) {
  const first = units.length === 1 ? units[0].block : null;
  const [f, setF] = useState({
    reason: first?.reason ?? "management_quota",
    release_on: first?.release_at ? new Date(first.release_at).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "",
    note: first?.note ?? "",
  });
  const [preview, setPreview] = useState<UnitActionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { busy, run } = useAction();
  const ids = units.map((u) => u.id);
  const t = ACTION_TEXT[action];

  const body = (dry: boolean) => ({
    action,
    plot_ids: ids,
    dry_run: dry,
    ...(action === "block" ? { reason: f.reason, release_on: f.release_on || null, note: f.note.trim() || null } : {}),
  });

  useEffect(() => {
    let live = true;
    api<UnitActionResult>("admin", `/admin/ventures/${venture.id}/plots/actions`, { body: body(true) })
      .then((r) => live && setPreview(r))
      .catch((e) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
    // the preview only depends on which units and which action; block details don't change who is skipped
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venture.id, action, ids.join(",")]);

  async function go(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(
      () => api<UnitActionResult>("admin", `/admin/ventures/${venture.id}/plots/actions`, { body: body(false) }),
      (x) => `${x.done.length} unit${x.done.length === 1 ? "" : "s"} ${t.done}`,
    );
    if (r) onDone();
  }

  const can = preview?.done.length ?? 0;
  return (
    <form onSubmit={go} className="space-y-4">
      {action === "block" && (
        <>
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Blocked units disappear from the sales team&apos;s app and the WhatsApp bot, and nobody can hold them. You still see them here, striped, and
            can change their price before you release them. Only available units can be blocked: a unit on hold or sold belongs to a buyer.
          </p>
          <Field label="Reason">
            <Select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>
              {Object.entries(BLOCK_REASONS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Release on (optional)" hint="Units go back on sale at 00:00 IST that day and the sales team gets an alert. Leave empty to release them yourself.">
            <Input type="date" min={tomorrow()} value={f.release_on} onChange={(e) => setF({ ...f, release_on: e.target.value })} />
          </Field>
          <Field label="Note (only admins see it)">
            <Textarea rows={2} maxLength={300} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Landowner's 40% share as per JDA" />
          </Field>
        </>
      )}
      {action === "release" && (
        <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-700">
          Released units go back on sale now{venture.sales.paused ? " (the sales team sees them once you open the venture's sales)" : ", and the sales team gets an alert"}.
        </p>
      )}
      {action === "delete" && (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          Delete is for units added by mistake. A unit that a buyer, hold, loan check or site visit already refers to can&apos;t be deleted: block it instead.
          This can&apos;t be undone.
        </p>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
      {!preview && !error && <p className="text-sm text-muted">Checking the units…</p>}
      {preview && (
        <div className="space-y-2 text-sm">
          <p className="font-semibold text-navy">
            {can ? `${can} unit${can === 1 ? "" : "s"} will be ${t.done}` : `None of these units can be ${t.done}`}
            {can > 0 && can <= 12 && <span className="font-normal text-muted">: {preview.done.map((d) => d.label).join(", ")}</span>}
          </p>
          {preview.skipped.length > 0 && (
            <div className="rounded-lg border border-line px-3 py-2">
              <p className="mb-1 text-xs font-semibold uppercase text-muted">Skipped ({preview.skipped.length})</p>
              <ul className="max-h-40 space-y-0.5 overflow-y-auto text-slate-700">
                {preview.skipped.map((s) => (
                  <li key={s.id}>{s.why}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy} disabled={!can} variant={action === "delete" ? "danger" : "primary"}>
          {t.button} {can || ""} unit{can === 1 ? "" : "s"}
        </Button>
      </div>
    </form>
  );
}
