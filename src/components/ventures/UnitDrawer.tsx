"use client";

import { useState } from "react";
import { EyeOff, Lock, Trash2, Unlock } from "lucide-react";
import { Badge, Button, Drawer, Field, Input, Select, useAction } from "@/components/ui";
import { dayLabel } from "@/components/ventures/Holds";
import { STATUS_LABEL } from "@/components/ventures/UnitGrid";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { Unit, UnitAction } from "@/lib/types";

type Props = { unit: Unit | null; onClose: () => void; onSaved: (u: Unit) => void; onAction: (a: UnitAction, u: Unit) => void };

/** Edit one unit: number, price, size, facing, layout and status; block, release or delete it. */
export function UnitDrawer({ unit, onClose, onSaved, onAction }: Props) {
  return (
    <Drawer open={!!unit} onClose={onClose} title={unit ? unit.label : ""} subtitle={unit?.area_label}>
      {unit && <UnitForm key={unit.id} unit={unit} onClose={onClose} onSaved={onSaved} onAction={onAction} />}
    </Drawer>
  );
}

const TONE = { available: "green", hold: "amber", sold: "navy", blocked: "slate" } as const;

function UnitForm({ unit, onClose, onSaved, onAction }: { unit: Unit; onClose: () => void; onSaved: (u: Unit) => void; onAction: (a: UnitAction, u: Unit) => void }) {
  const [f, setF] = useState({
    number: String(unit.number),
    tower: unit.tower,
    base_rate: String(unit.base_rate),
    area_sqyd: unit.area_sqyd ? String(unit.area_sqyd) : "",
    area_sqft: unit.area_sqft ? String(unit.area_sqft) : "",
    floor: unit.floor !== null ? String(unit.floor) : "",
    config: unit.config ?? "",
    facing: unit.facing,
    road_ft: unit.road_ft ? String(unit.road_ft) : "",
    status: unit.status,
  });
  const { busy, run } = useAction();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const area = unit.kind === "plot" ? Number(f.area_sqyd) : Number(f.area_sqft);
  const newPrice = area * Number(f.base_rate || 0);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body: Record<string, unknown> = { base_rate: Number(f.base_rate), facing: f.facing };
    if (Number(f.number) !== unit.number) body.number = Number(f.number);
    if (unit.kind === "apartment" && f.tower.trim().toUpperCase() !== unit.tower) body.tower = f.tower.trim().toUpperCase();
    if (unit.kind !== "apartment") body.area_sqyd = Number(f.area_sqyd);
    if (unit.kind !== "plot") {
      body.area_sqft = Number(f.area_sqft);
      body.config = f.config || null;
    }
    if (unit.kind === "apartment" && f.floor !== "") body.floor = Number(f.floor);
    if (unit.kind !== "apartment" && f.road_ft) body.road_ft = Number(f.road_ft);
    if (!["hold", "blocked"].includes(unit.status) && f.status !== unit.status) body.status = f.status;
    const r = await run(() => api<Unit>("admin", `/admin/plots/${unit.id}`, { method: "PATCH", body }), "Unit saved");
    if (r) onSaved(r);
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3">
        <div>
          <p className="text-xs text-muted">Current price</p>
          <p className="tabular text-lg font-bold text-navy">{inr(unit.price)}</p>
        </div>
        <Badge tone={TONE[unit.status]}>{STATUS_LABEL[unit.status]}</Badge>
      </div>
      {unit.status === "blocked" && unit.block && (
        <div className="rounded-lg border border-dashed border-slate-400 bg-slate-50 px-4 py-3 text-sm">
          <p className="flex items-center gap-1.5 font-semibold text-navy">
            <EyeOff className="size-4" /> Hidden from the sales team: {unit.block.reason_label ?? "blocked"}
          </p>
          <p className="mt-0.5 text-slate-600">
            {unit.block.release_at ? `Goes back on sale on ${dayLabel(unit.block.release_at)}.` : "Stays blocked until you release it."}
            {unit.block.note && <> Note: {unit.block.note}</>}
          </p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {unit.kind === "apartment" && (
          <Field label="Tower">
            <Input value={f.tower} onChange={set("tower")} maxLength={20} />
          </Field>
        )}
        <Field label={unit.kind === "apartment" ? "Flat number" : unit.kind === "villa" ? "Villa number" : "Plot number"}>
          <Input type="number" min={1} value={f.number} onChange={set("number")} required />
        </Field>
      </div>
      <Field label={`Rate (₹ per ${unit.rate_unit})`} hint={`New price: ${inr(newPrice)}`}>
        <Input type="number" min={1} value={f.base_rate} onChange={set("base_rate")} required />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        {unit.kind !== "apartment" && (
          <Field label={unit.kind === "villa" ? "Land (sq yd)" : "Area (sq yd)"}>
            <Input type="number" min={1} value={f.area_sqyd} onChange={set("area_sqyd")} required />
          </Field>
        )}
        {unit.kind !== "plot" && (
          <Field label={unit.kind === "villa" ? "Built-up (sq ft)" : "Area (sq ft)"}>
            <Input type="number" min={1} value={f.area_sqft} onChange={set("area_sqft")} required />
          </Field>
        )}
        {unit.kind === "apartment" && (
          <Field label="Floor">
            <Input type="number" min={0} value={f.floor} onChange={set("floor")} />
          </Field>
        )}
        {unit.kind !== "plot" && (
          <Field label="Layout">
            <Input value={f.config} onChange={set("config")} placeholder="3 BHK" />
          </Field>
        )}
        <Field label="Facing">
          <Select value={f.facing} onChange={set("facing")}>
            {["East", "West", "North", "South", "North-East", "North-West", "South-East", "South-West"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
        </Field>
        {unit.kind !== "apartment" && (
          <Field label="Road (ft)">
            <Input type="number" min={1} value={f.road_ft} onChange={set("road_ft")} />
          </Field>
        )}
      </div>
      {unit.status !== "blocked" && (
        <Field label="Status" hint={unit.status === "hold" ? "On hold from the mobile app; it is released or sold there." : "Holds are placed by reps in the mobile app."}>
          <Select value={f.status} onChange={set("status")} disabled={unit.status === "hold"}>
            <option value="available">Available</option>
            <option value="sold">Sold</option>
            {unit.status === "hold" && <option value="hold">On hold</option>}
          </Select>
        </Field>
      )}
      {(unit.status === "available" || unit.status === "blocked") && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-4">
          {unit.status === "available" ? (
            <Button type="button" size="sm" variant="secondary" onClick={() => onAction("block", unit)}>
              <Lock className="size-4" /> Block (hide from sales)
            </Button>
          ) : (
            <>
              <Button type="button" size="sm" variant="success" onClick={() => onAction("release", unit)}>
                <Unlock className="size-4" /> Release for sale
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => onAction("block", unit)}>
                <Lock className="size-4" /> Change block
              </Button>
            </>
          )}
          <Button type="button" size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => onAction("delete", unit)}>
            <Trash2 className="size-4" /> Delete unit
          </Button>
        </div>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          Save unit
        </Button>
      </div>
    </form>
  );
}
