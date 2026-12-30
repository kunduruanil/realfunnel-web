"use client";

import { useState } from "react";
import { Button, Field, Input, Select, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import type { Client, Venture } from "@/lib/types";

export const KIND_LABEL = { plot: "Plotted layout", apartment: "Apartments", villa: "Villas" } as const;

export function VentureForm({ initial, clients, onSaved, onCancel }: { initial?: Venture; clients: Client[]; onSaved: (v: Venture) => void; onCancel: () => void }) {
  const [f, setF] = useState({
    name: initial?.name ?? "",
    location: initial?.location ?? "",
    rera_number: initial?.rera_number ?? "",
    total_units: String(initial?.total_units ?? 100),
    property_type: initial?.property_type ?? "plot",
    base_rate: String(initial?.base_rate ?? 28000),
    client_id: initial?.client_id ? String(initial.client_id) : clients[0] ? String(clients[0].id) : "",
    active: initial?.active ?? true,
  });
  const { busy, run } = useAction();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const unit = f.property_type === "plot" ? "sq yd" : "sq ft";
  const hasUnits = !!initial && initial.plots.available + initial.plots.hold + initial.plots.sold + (initial.plots.blocked ?? 0) > 0;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(async () => {
      if (initial) {
        const v = await api<Venture>("admin", `/admin/ventures/${initial.id}`, {
          method: "PATCH",
          body: {
            name: f.name,
            location: f.location || null,
            rera_number: f.rera_number || null,
            total_units: Number(f.total_units),
            active: f.active,
            ...(f.property_type !== initial.property_type ? { property_type: f.property_type } : {}),
          },
        });
        if (f.client_id && Number(f.client_id) !== initial.client_id)
          await api("admin", `/admin/ventures/${initial.id}/client`, { method: "PUT", body: { client_id: Number(f.client_id) } });
        return v;
      }
      return api<Venture>("admin", "/admin/ventures", {
        body: {
          name: f.name,
          location: f.location || null,
          rera_number: f.rera_number || null,
          total_units: Number(f.total_units),
          property_type: f.property_type,
          base_rate: Number(f.base_rate),
          client_id: f.client_id ? Number(f.client_id) : null,
        },
      });
    }, initial ? "Venture saved" : "Venture created");
    if (r) onSaved(r);
  }

  return (
    <form id="venture-form" onSubmit={save} className="space-y-4">
      <Field label="Venture name">
        <Input value={f.name} onChange={set("name")} required minLength={2} placeholder="Skyline Heights" />
      </Field>
      <Field label="Location">
        <Input value={f.location} onChange={set("location")} placeholder="Kokapet, Hyderabad" />
      </Field>
      <Field label="RERA / sanction number">
        <Input value={f.rera_number} onChange={set("rera_number")} placeholder="P02400004321" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="What it sells" hint={hasUnits ? "Fixed once units exist" : undefined}>
          <Select value={f.property_type} onChange={set("property_type")} disabled={hasUnits}>
            <option value="plot">Plots</option>
            <option value="apartment">Apartments</option>
            <option value="villa">Villas</option>
          </Select>
        </Field>
        <Field label="Planned units">
          <Input type="number" min={0} value={f.total_units} onChange={set("total_units")} />
        </Field>
      </div>
      {!initial && (
        <Field label={`Base rate (₹ per ${unit})`} hint={f.property_type === "villa" ? "Villas are priced on the built-up area." : "Default price for new units; change it later under Pricing."}>
          <Input type="number" min={1} value={f.base_rate} onChange={set("base_rate")} required />
        </Field>
      )}
      <Field label="Client (builder company)">
        <Select value={f.client_id} onChange={set("client_id")}>
          <option value="">None</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      {initial && (
        <Field label="Status">
          <Select value={f.active ? "1" : "0"} onChange={(e) => setF({ ...f, active: e.target.value === "1" })}>
            <option value="1">Active (sales team can sell)</option>
            <option value="0">Inactive (closed project, hidden from the sales team)</option>
          </Select>
        </Field>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {initial ? "Save" : "Create venture"}
        </Button>
      </div>
    </form>
  );
}
