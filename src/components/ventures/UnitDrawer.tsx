"use client";

import { useState } from "react";
import { Badge, Button, Drawer, Field, Input, Select, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { Unit } from "@/lib/types";

/** Edit one unit: price, size, facing, layout and status. */
export function UnitDrawer({ unit, onClose, onSaved }: { unit: Unit | null; onClose: () => void; onSaved: (u: Unit) => void }) {
  return (
    <Drawer open={!!unit} onClose={onClose} title={unit ? unit.label : ""} subtitle={unit?.area_label}>
      {unit && <UnitForm key={unit.id} unit={unit} onClose={onClose} onSaved={onSaved} />}
    </Drawer>
  );
}

function UnitForm({ unit, onClose, onSaved }: { unit: Unit; onClose: () => void; onSaved: (u: Unit) => void }) {
  const [f, setF] = useState({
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
    if (unit.kind !== "apartment") body.area_sqyd = Number(f.area_sqyd);
    if (unit.kind !== "plot") {
      body.area_sqft = Number(f.area_sqft);
      body.config = f.config || null;
    }
    if (unit.kind === "apartment" && f.floor !== "") body.floor = Number(f.floor);
    if (unit.kind !== "apartment" && f.road_ft) body.road_ft = Number(f.road_ft);
    if (unit.status !== "hold" && f.status !== unit.status) body.status = f.status;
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
        <Badge tone={unit.status === "available" ? "green" : unit.status === "hold" ? "amber" : "navy"}>{unit.status}</Badge>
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
      <Field label="Status" hint={unit.status === "hold" ? "On hold from the mobile app; it is released or sold there." : "Holds are placed by reps in the mobile app."}>
        <Select value={f.status} onChange={set("status")} disabled={unit.status === "hold"}>
          <option value="available">Available</option>
          <option value="sold">Sold</option>
          {unit.status === "hold" && <option value="hold">On hold</option>}
        </Select>
      </Field>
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
