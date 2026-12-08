"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Field, Input, Select, Tabs, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import { inr } from "@/lib/format";
import type { Venture } from "@/lib/types";

const FACINGS = ["East", "West", "North", "South", "North-East", "North-West", "South-East", "South-West"];

type Row = { tower: string; floor: string; number: string; config: string; area_sqyd: string; area_sqft: string; facing: string; road_ft: string; base_rate: string };
const blank = (): Row => ({ tower: "", floor: "", number: "", config: "", area_sqyd: "", area_sqft: "", facing: "East", road_ft: "", base_rate: "" });

function clean(kind: Venture["property_type"], r: Row) {
  const n = (v: string) => (v === "" ? undefined : Number(v));
  const out: Record<string, unknown> = { facing: r.facing, base_rate: n(r.base_rate) };
  if (kind === "plot") Object.assign(out, { area_sqyd: n(r.area_sqyd), road_ft: n(r.road_ft) });
  if (kind === "apartment") Object.assign(out, { tower: r.tower, floor: n(r.floor), config: r.config || undefined, area_sqft: n(r.area_sqft) });
  if (kind === "villa") Object.assign(out, { area_sqyd: n(r.area_sqyd), area_sqft: n(r.area_sqft), config: r.config || undefined, road_ft: n(r.road_ft) });
  return out;
}

export function AddUnits({ venture, onAdded }: { venture: Venture; onAdded: (count: number) => void }) {
  const kind = venture.property_type;
  const [mode, setMode] = useState<"range" | "list">("range");
  const [s, setS] = useState({ number_from: "1", number_to: "10", floor_from: "1", floor_to: "10", ...blank() });
  const [rows, setRows] = useState<Row[]>([blank()]);
  const { busy, run } = useAction();
  const setSv = (k: keyof typeof s) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setS({ ...s, [k]: e.target.value });

  const count =
    Math.max(0, Number(s.number_to) - Number(s.number_from) + 1) * (kind === "apartment" ? Math.max(0, Number(s.floor_to) - Number(s.floor_from) + 1) : 1);
  const area = kind === "plot" ? Number(s.area_sqyd) : Number(s.area_sqft);
  const rate = Number(s.base_rate) || venture.base_rate;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const body =
      mode === "range"
        ? {
            series: {
              number_from: Number(s.number_from),
              number_to: Number(s.number_to),
              ...(kind === "apartment" ? { floor_from: Number(s.floor_from), floor_to: Number(s.floor_to) } : {}),
              ...Object.fromEntries(Object.entries(clean(kind, s)).filter(([k, v]) => v !== undefined && k !== "floor")),
            },
          }
        : { plots: rows.map((r) => ({ number: Number(r.number), ...Object.fromEntries(Object.entries(clean(kind, r)).filter(([, v]) => v !== undefined)) })) };
    const r = await run(() => api<{ added: number }>("admin", `/admin/ventures/${venture.id}/plots`, { body }), (x) => `${x.added} units added`);
    if (r) {
      onAdded(r.added);
      setRows([blank()]);
    }
  }

  const fieldsFor = (r: Row, onChange: (k: keyof Row, v: string) => void, compact = false) => (
    <>
      {kind === "apartment" && (
        <>
          <Field label="Layout">
            <Input value={r.config} onChange={(e) => onChange("config", e.target.value)} placeholder="3 BHK" />
          </Field>
          <Field label="Area (sq ft)">
            <Input type="number" min={1} value={r.area_sqft} onChange={(e) => onChange("area_sqft", e.target.value)} required />
          </Field>
        </>
      )}
      {kind !== "apartment" && (
        <Field label={kind === "villa" ? "Land (sq yd)" : "Area (sq yd)"}>
          <Input type="number" min={1} value={r.area_sqyd} onChange={(e) => onChange("area_sqyd", e.target.value)} required />
        </Field>
      )}
      {kind === "villa" && (
        <>
          <Field label="Built-up (sq ft)">
            <Input type="number" min={1} value={r.area_sqft} onChange={(e) => onChange("area_sqft", e.target.value)} required />
          </Field>
          <Field label="Layout">
            <Input value={r.config} onChange={(e) => onChange("config", e.target.value)} placeholder="4 BHK" />
          </Field>
        </>
      )}
      <Field label="Facing">
        <Select value={r.facing} onChange={(e) => onChange("facing", e.target.value)}>
          {FACINGS.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </Select>
      </Field>
      {kind !== "apartment" && !compact && (
        <Field label="Road (ft)">
          <Input type="number" min={1} value={r.road_ft} onChange={(e) => onChange("road_ft", e.target.value)} placeholder={kind === "plot" ? "40" : ""} />
        </Field>
      )}
      <Field label={`Rate ₹/${venture.rate_unit}`}>
        <Input type="number" min={1} value={r.base_rate} onChange={(e) => onChange("base_rate", e.target.value)} placeholder={String(venture.base_rate)} />
      </Field>
    </>
  );

  return (
    <form onSubmit={submit}>
      <Tabs
        value={mode}
        onChange={setMode}
        items={[
          { value: "range", label: "A range of units" },
          { value: "list", label: "Unit by unit" },
        ]}
      />
      {mode === "range" ? (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {kind === "apartment" && (
              <>
                <Field label="Tower">
                  <Input value={s.tower} onChange={setSv("tower")} placeholder="A" maxLength={20} />
                </Field>
                <Field label="Floors from">
                  <Input type="number" min={0} value={s.floor_from} onChange={setSv("floor_from")} required />
                </Field>
                <Field label="Floors to">
                  <Input type="number" min={0} value={s.floor_to} onChange={setSv("floor_to")} required />
                </Field>
                <div />
              </>
            )}
            <Field label={kind === "apartment" ? "Flat no. on each floor, from" : `${kind === "villa" ? "Villa" : "Plot"} number from`}>
              <Input type="number" min={1} value={s.number_from} onChange={setSv("number_from")} required />
            </Field>
            <Field label="to">
              <Input type="number" min={1} value={s.number_to} onChange={setSv("number_to")} required />
            </Field>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{fieldsFor(s, (k, v) => setS({ ...s, [k]: v }))}</div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-royal-50 px-4 py-3 text-sm text-navy">
            <span>
              <b>{count}</b> units
              {kind === "apartment" && count > 0 && ` · numbers ${Number(s.floor_from) * 100 + Number(s.number_from)} to ${Number(s.floor_to) * 100 + Number(s.number_to)}`}
              {area > 0 && ` · each ${inr(area * rate)}`}
            </span>
            <Button type="submit" busy={busy} disabled={count < 1 || count > 500}>
              <Plus className="size-4" /> Add {count} units
            </Button>
          </div>
          {count > 500 && <p className="text-sm text-red-600">At most 500 units at a time.</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((r, i) => (
            <div key={i} className="grid items-end gap-3 rounded-lg border border-line p-3 sm:grid-cols-3 lg:grid-cols-7">
              {kind === "apartment" && (
                <>
                  <Field label="Tower">
                    <Input value={r.tower} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, tower: e.target.value } : x)))} />
                  </Field>
                  <Field label="Floor">
                    <Input type="number" min={0} value={r.floor} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, floor: e.target.value } : x)))} />
                  </Field>
                </>
              )}
              <Field label="Number">
                <Input type="number" min={1} value={r.number} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, number: e.target.value } : x)))} required />
              </Field>
              {fieldsFor(r, (k, v) => setRows(rows.map((x, j) => (j === i ? { ...x, [k]: v } : x))), true)}
              <Button type="button" variant="ghost" size="sm" onClick={() => setRows(rows.length > 1 ? rows.filter((_, j) => j !== i) : [blank()])} aria-label="Remove row">
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}
          <div className="flex justify-between">
            <Button type="button" variant="secondary" onClick={() => setRows([...rows, { ...blank(), ...rows[rows.length - 1], number: "" }])}>
              <Plus className="size-4" /> Another unit
            </Button>
            <Button type="submit" busy={busy}>
              Add {rows.length} unit{rows.length === 1 ? "" : "s"}
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
