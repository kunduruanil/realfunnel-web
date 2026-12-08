"use client";

import { useState } from "react";
import { Eye, Check } from "lucide-react";
import { Badge, Button, Card, Field, Input, Select, Table, Td, Toggle, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { Unit, Venture } from "@/lib/types";

type Preview = {
  changed: number;
  skipped: { hold: number; sold: number };
  dry_run: boolean;
  units: { id: number; label: string; area_label: string; old_rate: number; new_rate: number; old_price: number; new_price: number }[];
};

export function Pricing({ venture, units, selected, onClearSelection, onChanged }: { venture: Venture; units: Unit[]; selected: Set<number>; onClearSelection: () => void; onChanged: () => void }) {
  const kind = venture.property_type;
  const [scope, setScope] = useState<"selected" | "filter">(selected.size ? "selected" : "filter");
  const [f, setF] = useState({ tower: "", floor_from: "", floor_to: "", number_from: "", number_to: "", facing: "", config: "" });
  const [mode, setMode] = useState<"set" | "add" | "percent">("percent");
  const [value, setValue] = useState("5");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [rate, setRate] = useState(String(venture.base_rate));
  const [applyAll, setApplyAll] = useState(true);
  const act = useAction();
  const rateAct = useAction();

  const towers = Array.from(new Set(units.map((u) => u.tower).filter(Boolean))).sort();
  const configs = Array.from(new Set(units.map((u) => u.config).filter(Boolean))) as string[];
  const facings = Array.from(new Set(units.map((u) => u.facing))).sort();
  const setFv = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setF({ ...f, [k]: e.target.value });
    setPreview(null);
  };

  function body(dry: boolean) {
    const base = { mode, value: Number(value), dry_run: dry };
    if (scope === "selected") return { ...base, plot_ids: Array.from(selected) };
    const n = (v: string) => (v === "" ? undefined : Number(v));
    return { ...base, tower: f.tower || undefined, floor_from: n(f.floor_from), floor_to: n(f.floor_to), number_from: n(f.number_from), number_to: n(f.number_to), facing: f.facing || undefined, config: f.config || undefined };
  }

  async function doPreview(e: React.FormEvent) {
    e.preventDefault();
    const r = await act.run(() => api<Preview>("admin", `/admin/ventures/${venture.id}/pricing`, { body: body(true) }));
    if (r) setPreview(r);
  }

  async function apply() {
    const r = await act.run(() => api<Preview>("admin", `/admin/ventures/${venture.id}/pricing`, { body: body(false) }), (x) => `New prices saved for ${x.changed} units`);
    if (r) {
      setPreview(null);
      onClearSelection();
      onChanged();
    }
  }

  async function saveRate(e: React.FormEvent) {
    e.preventDefault();
    const r = await rateAct.run(
      () => api<{ repriced_plots: number }>("admin", `/admin/ventures/${venture.id}/rate`, { method: "PUT", body: { base_rate: Number(rate), apply_to_available: applyAll } }),
      (x) => (applyAll ? `Rate saved; ${x.repriced_plots} available units repriced` : "Venture rate saved"),
    );
    if (r) onChanged();
  }

  const label = { set: `New rate (₹/${venture.rate_unit})`, add: `Add or subtract (₹/${venture.rate_unit}, use − to reduce)`, percent: "Change by percent (use − to reduce)" }[mode];

  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <Card title="Change prices of chosen units" actions={<span className="text-xs text-muted">Held and sold units keep their price</span>}>
        <form onSubmit={doPreview} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant={scope === "selected" ? "primary" : "secondary"} onClick={() => setScope("selected")}>
              Units selected on the grid ({selected.size})
            </Button>
            <Button type="button" size="sm" variant={scope === "filter" ? "primary" : "secondary"} onClick={() => setScope("filter")}>
              Units matching filters
            </Button>
          </div>
          {scope === "selected" && !selected.size && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">Go to Inventory grid, press &ldquo;Select units&rdquo; and tap the units to reprice.</p>
          )}
          {scope === "filter" && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {kind === "apartment" && (
                <>
                  <Field label="Tower">
                    <Select value={f.tower} onChange={setFv("tower")}>
                      <option value="">All</option>
                      {towers.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Floor from">
                    <Input type="number" min={0} value={f.floor_from} onChange={setFv("floor_from")} />
                  </Field>
                  <Field label="Floor to">
                    <Input type="number" min={0} value={f.floor_to} onChange={setFv("floor_to")} />
                  </Field>
                </>
              )}
              <Field label="Number from">
                <Input type="number" min={1} value={f.number_from} onChange={setFv("number_from")} />
              </Field>
              <Field label="Number to">
                <Input type="number" min={1} value={f.number_to} onChange={setFv("number_to")} />
              </Field>
              <Field label="Facing">
                <Select value={f.facing} onChange={setFv("facing")}>
                  <option value="">Any</option>
                  {facings.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </Select>
              </Field>
              {kind !== "plot" && (
                <Field label="Layout">
                  <Select value={f.config} onChange={setFv("config")}>
                    <option value="">Any</option>
                    {configs.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </Select>
                </Field>
              )}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-[180px_1fr]">
            <Field label="How">
              <Select
                value={mode}
                onChange={(e) => {
                  setMode(e.target.value as typeof mode);
                  setPreview(null);
                }}
              >
                <option value="percent">By percent</option>
                <option value="add">By an amount</option>
                <option value="set">Set a new rate</option>
              </Select>
            </Field>
            <Field label={label}>
              <Input
                type="number"
                step="any"
                value={value}
                onChange={(e) => {
                  setValue(e.target.value);
                  setPreview(null);
                }}
                required
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="submit" variant="secondary" busy={act.busy && !preview} disabled={scope === "selected" && !selected.size}>
              <Eye className="size-4" /> Preview
            </Button>
            <Button type="button" busy={act.busy && !!preview} disabled={!preview || !preview.changed} onClick={apply}>
              <Check className="size-4" /> Apply {preview ? `to ${preview.changed}` : ""}
            </Button>
          </div>
        </form>
        {preview && (
          <div className="mt-5 rounded-lg border border-line">
            <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5 text-sm">
              <b className="text-navy">{preview.changed} units change</b>
              {preview.skipped.hold > 0 && <Badge tone="amber">{preview.skipped.hold} on hold skipped</Badge>}
              {preview.skipped.sold > 0 && <Badge tone="navy">{preview.skipped.sold} sold skipped</Badge>}
              <span className="ml-auto text-muted">
                Total {inr(preview.units.reduce((s, u) => s + u.old_price, 0))} → <b className="text-navy">{inr(preview.units.reduce((s, u) => s + u.new_price, 0))}</b>
              </span>
            </div>
            <div className="max-h-80 overflow-y-auto">
              <Table head={["Unit", "Size", "Rate", "Price"]}>
                {preview.units.map((u) => (
                  <tr key={u.id}>
                    <Td className="whitespace-nowrap font-semibold text-navy">{u.label}</Td>
                    <Td className="whitespace-nowrap text-muted">{u.area_label}</Td>
                    <Td className="tabular whitespace-nowrap">
                      {inr(u.old_rate)} → <b>{inr(u.new_rate)}</b>
                    </Td>
                    <Td className="tabular">
                      {inr(u.old_price)} → <b className={u.new_price >= u.old_price ? "text-emerald-700" : "text-red-600"}>{inr(u.new_price)}</b>
                    </Td>
                  </tr>
                ))}
              </Table>
            </div>
          </div>
        )}
      </Card>

      <div className="space-y-5">
        <Card title="Venture rate card">
          <form onSubmit={saveRate} className="space-y-4">
            <Field label={`Base rate (₹ per ${venture.rate_unit})`} hint="New units get this rate unless you give one.">
              <Input type="number" min={1} value={rate} onChange={(e) => setRate(e.target.value)} required />
            </Field>
            <Toggle checked={applyAll} onChange={setApplyAll} label="Also reprice every available unit" />
            <div className="flex justify-end">
              <Button type="submit" busy={rateAct.busy}>
                Save rate
              </Button>
            </div>
          </form>
        </Card>
        <Card title="Price summary (available units)">
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted">Lowest rate</dt>
              <dd className="tabular font-semibold text-navy">{inr(venture.pricing.min_rate)}</dd>
            </div>
            <div>
              <dt className="text-muted">Highest rate</dt>
              <dd className="tabular font-semibold text-navy">{inr(venture.pricing.max_rate)}</dd>
            </div>
            <div>
              <dt className="text-muted">Average rate</dt>
              <dd className="tabular font-semibold text-navy">{inr(venture.pricing.avg_rate)}</dd>
            </div>
            <div>
              <dt className="text-muted">Value of unsold</dt>
              <dd className="tabular font-semibold text-navy">{inr(venture.pricing.available_value)}</dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-muted">To change one unit, tap it on the grid.</p>
        </Card>
      </div>
    </div>
  );
}
