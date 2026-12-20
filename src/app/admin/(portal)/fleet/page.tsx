"use client";

import { useState } from "react";
import { Plus, Pencil, Car, UserRound } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Drawer,
  ErrorBox,
  Field,
  Input,
  PageHeader,
  Select,
  Spinner,
  Table,
  Td,
  Toggle,
  useAction,
} from "@/components/ui";
import { api, useApi } from "@/lib/api";
import { PHONE_HINT, mobileError, normalizeMobile } from "@/lib/phone";
import type { Driver, Vehicle, Venture } from "@/lib/types";

type Edit =
  | { kind: "driver"; row: Driver | null }
  | { kind: "vehicle"; row: Vehicle | null }
  | null;

export default function FleetPage() {
  const drivers = useApi<Driver[]>("admin", "/admin/drivers");
  const vehicles = useApi<Vehicle[]>("admin", "/admin/vehicles");
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const [edit, setEdit] = useState<Edit>(null);
  const { run } = useAction();
  const vname = (id: number | null) =>
    id === null
      ? "All ventures"
      : (ventures.data?.find((v) => v.id === id)?.name ?? `#${id}`);

  async function setActive(path: string, on: boolean, reload: () => void) {
    await run(
      () => api("admin", path, { method: "PATCH", body: { active: on } }),
      on ? "Can be assigned again" : "No longer assigned to visits",
    );
    reload();
  }

  return (
    <>
      <PageHeader
        title="Cabs & Drivers"
        subtitle="Your own drivers and cabs for site-visit pickups. Reps assign them to a visit in the mobile app; the buyer gets the driver's name, number and cab on WhatsApp."
      />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card
          pad={false}
          title={
            <span className="flex items-center gap-2">
              <UserRound className="size-4 text-royal" /> Drivers
            </span>
          }
          actions={
            <Button
              size="sm"
              onClick={() => setEdit({ kind: "driver", row: null })}
            >
              <Plus className="size-4" /> Add driver
            </Button>
          }
        >
          <ErrorBox error={drivers.error} onRetry={drivers.reload} />
          {drivers.loading ? (
            <Spinner />
          ) : (
            <Table
              head={["Name", "Mobile", "Venture", "Available", ""]}
              empty={
                drivers.data?.length === 0 && (
                  <p className="p-5 text-sm text-muted">No drivers yet.</p>
                )
              }
            >
              {(drivers.data ?? []).map((d) => (
                <tr key={d.id} className={d.active ? "" : "opacity-60"}>
                  <Td className="font-medium text-ink">{d.name}</Td>
                  <Td className="text-muted">{d.phone}</Td>
                  <Td className="text-muted">{vname(d.venture_id)}</Td>
                  <Td>
                    <Toggle
                      checked={d.active}
                      onChange={(on) =>
                        setActive(`/admin/drivers/${d.id}`, on, drivers.reload)
                      }
                    />
                  </Td>
                  <Td>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEdit({ kind: "driver", row: d })}
                      aria-label="Edit"
                    >
                      <Pencil className="size-4" />
                    </Button>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
        <Card
          pad={false}
          title={
            <span className="flex items-center gap-2">
              <Car className="size-4 text-royal" /> Cabs
            </span>
          }
          actions={
            <Button
              size="sm"
              onClick={() => setEdit({ kind: "vehicle", row: null })}
            >
              <Plus className="size-4" /> Add cab
            </Button>
          }
        >
          <ErrorBox error={vehicles.error} onRetry={vehicles.reload} />
          {vehicles.loading ? (
            <Spinner />
          ) : (
            <Table
              head={[
                "Number plate",
                "Model",
                "Seats",
                "Venture",
                "Available",
                "",
              ]}
              empty={
                vehicles.data?.length === 0 && (
                  <p className="p-5 text-sm text-muted">No cabs yet.</p>
                )
              }
            >
              {(vehicles.data ?? []).map((v) => (
                <tr key={v.id} className={v.active ? "" : "opacity-60"}>
                  <Td>
                    <Badge tone="navy">{v.registration}</Badge>
                  </Td>
                  <Td className="text-muted">{v.model ?? "—"}</Td>
                  <Td className="text-muted">{v.seats}</Td>
                  <Td className="text-muted">{vname(v.venture_id)}</Td>
                  <Td>
                    <Toggle
                      checked={v.active}
                      onChange={(on) =>
                        setActive(
                          `/admin/vehicles/${v.id}`,
                          on,
                          vehicles.reload,
                        )
                      }
                    />
                  </Td>
                  <Td>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEdit({ kind: "vehicle", row: v })}
                      aria-label="Edit"
                    >
                      <Pencil className="size-4" />
                    </Button>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
        </Card>
      </div>
      <Drawer
        open={!!edit}
        onClose={() => setEdit(null)}
        title={
          edit?.kind === "vehicle"
            ? edit.row
              ? "Edit cab"
              : "Add cab"
            : edit?.row
              ? "Edit driver"
              : "Add driver"
        }
      >
        {edit?.kind === "driver" && (
          <DriverForm
            key={edit.row?.id ?? "new"}
            row={edit.row}
            ventures={ventures.data ?? []}
            onClose={() => setEdit(null)}
            onSaved={() => (setEdit(null), drivers.reload())}
          />
        )}
        {edit?.kind === "vehicle" && (
          <VehicleForm
            key={edit.row?.id ?? "new"}
            row={edit.row}
            ventures={ventures.data ?? []}
            onClose={() => setEdit(null)}
            onSaved={() => (setEdit(null), vehicles.reload())}
          />
        )}
      </Drawer>
    </>
  );
}

function VentureSelect({
  value,
  ventures,
  onChange,
}: {
  value: number | null;
  ventures: Venture[];
  onChange: (v: number | null) => void;
}) {
  return (
    <Field label="Venture">
      <Select
        value={value ?? ""}
        onChange={(e) =>
          onChange(e.target.value ? Number(e.target.value) : null)
        }
      >
        <option value="">All ventures</option>
        {ventures.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function Actions({ busy, onClose }: { busy: boolean; onClose: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      <Button type="button" variant="secondary" onClick={onClose}>
        Cancel
      </Button>
      <Button type="submit" busy={busy}>
        Save
      </Button>
    </div>
  );
}

function DriverForm({
  row,
  ventures,
  onClose,
  onSaved,
}: {
  row: Driver | null;
  ventures: Venture[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [f, setF] = useState({
    name: row?.name ?? "",
    phone: row?.phone ?? "+91",
    venture_id: row?.venture_id ?? null,
  });
  const [touched, setTouched] = useState(false);
  const phoneError = mobileError(f.phone);
  const { busy, run } = useAction();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (phoneError) return;
    const body = {
      name: f.name,
      phone: normalizeMobile(f.phone),
      venture_id: f.venture_id,
    };
    const r = await run(
      () =>
        row
          ? api("admin", `/admin/drivers/${row.id}`, { method: "PATCH", body })
          : api("admin", "/admin/drivers", { body }),
      row ? "Saved" : `${f.name} added`,
    );
    if (r) onSaved();
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Driver name">
        <Input
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
          required
          minLength={2}
          maxLength={120}
        />
      </Field>
      <Field
        label="Mobile number"
        hint={
          touched && phoneError ? (
            <span className="text-red-600">{phoneError}</span>
          ) : (
            `${PHONE_HINT} Shared with the buyer when assigned.`
          )
        }
      >
        <Input
          value={f.phone}
          onChange={(e) => setF({ ...f, phone: e.target.value })}
          onBlur={() => setTouched(true)}
          required
          inputMode="tel"
          maxLength={20}
          aria-invalid={touched && !!phoneError}
          className={touched && phoneError ? "border-red-400" : undefined}
        />
      </Field>
      <VentureSelect
        value={f.venture_id}
        ventures={ventures}
        onChange={(v) => setF({ ...f, venture_id: v })}
      />
      <Actions busy={busy} onClose={onClose} />
    </form>
  );
}

function VehicleForm({
  row,
  ventures,
  onClose,
  onSaved,
}: {
  row: Vehicle | null;
  ventures: Venture[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [f, setF] = useState({
    registration: row?.registration ?? "",
    model: row?.model ?? "",
    seats: row?.seats ?? 4,
    venture_id: row?.venture_id ?? null,
  });
  const { busy, run } = useAction();
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body = {
      registration: f.registration.replace(/\s/g, "").toUpperCase(),
      model: f.model || null,
      seats: Number(f.seats),
      venture_id: f.venture_id,
    };
    const r = await run(
      () =>
        row
          ? api("admin", `/admin/vehicles/${row.id}`, { method: "PATCH", body })
          : api("admin", "/admin/vehicles", { body }),
      row ? "Saved" : `${body.registration} added`,
    );
    if (r) onSaved();
  }
  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Number plate" hint="For example TS09AB1234">
        <Input
          value={f.registration}
          onChange={(e) => setF({ ...f, registration: e.target.value })}
          required
          minLength={4}
          maxLength={20}
        />
      </Field>
      <Field label="Make and model (shown to the buyer)">
        <Input
          value={f.model}
          onChange={(e) => setF({ ...f, model: e.target.value })}
          maxLength={60}
          placeholder="Toyota Innova"
        />
      </Field>
      <Field label="Passenger seats">
        <Input
          type="number"
          min={1}
          max={20}
          value={f.seats}
          onChange={(e) => setF({ ...f, seats: Number(e.target.value) })}
          required
        />
      </Field>
      <VentureSelect
        value={f.venture_id}
        ventures={ventures}
        onChange={(v) => setF({ ...f, venture_id: v })}
      />
      <Actions busy={busy} onClose={onClose} />
    </form>
  );
}
