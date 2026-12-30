"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Pencil, MousePointerClick, PauseCircle, X } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, PageHeader, Select, Spinner, Tabs, useAction } from "@/components/ui";
import { PauseDrawer, PausedBanner, UnitActionDrawer } from "@/components/ventures/Holds";
import { KIND_LABEL, VentureForm } from "@/components/ventures/VentureForm";
import { Legend, UnitGrid } from "@/components/ventures/UnitGrid";
import { UnitDrawer } from "@/components/ventures/UnitDrawer";
import { AddUnits } from "@/components/ventures/AddUnits";
import { Pricing } from "@/components/ventures/Pricing";
import { Upload } from "@/components/ventures/Upload";
import { useApi } from "@/lib/api";
import { inr, inrShort } from "@/lib/format";
import { api } from "@/lib/api";
import type { Client, Unit, UnitAction, Venture } from "@/lib/types";

type TabKey = "grid" | "add" | "pricing" | "upload";

export default function VentureDetail() {
  const { id } = useParams<{ id: string }>();
  const venture = useApi<Venture>("admin", `/admin/ventures/${id}`);
  const units = useApi<Unit[]>("admin", `/admin/ventures/${id}/plots`);
  const clients = useApi<Client[]>("admin", "/admin/clients");
  const [tab, setTab] = useState<TabKey>("grid");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<Unit | null>(null);
  // the venture list's "Edit" opens this page with ?edit=1
  const router = useRouter();
  const editParam = useSearchParams().get("edit") === "1";
  const [editState, setEditState] = useState(false);
  const edit = editState || editParam;
  const setEdit = (on: boolean) => {
    setEditState(on);
    if (!on && editParam) router.replace(`/admin/ventures/${id}`);
  };
  const [pause, setPause] = useState(false);
  const [action, setAction] = useState<{ kind: UnitAction; units: Unit[] } | null>(null);
  const opener = useAction();
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const v = venture.data;
  const shown = useMemo(() => (units.data || []).filter((u) => !status || u.status === status), [units.data, status]);
  const refresh = () => {
    venture.reload();
    units.reload();
  };
  const pick = (kind: UnitAction, list: Unit[]) => {
    setOpen(null);
    setAction({ kind, units: list });
  };
  const chosen = (units.data || []).filter((u) => selected.has(u.id));
  async function openSales() {
    if (await opener.run(() => api("admin", `/admin/ventures/${id}/sales`, { method: "PUT", body: { status: "open" } }), "Sales open again. The sales team got an alert.")) venture.reload();
  }
  const toggle = (uid: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(uid)) n.delete(uid);
      else n.add(uid);
      return n;
    });

  if (venture.error) return <ErrorBox error={venture.error} onRetry={venture.reload} />;
  if (!v) return <Spinner />;
  const client = clients.data?.find((c) => c.id === v.client_id);

  return (
    <>
      <Link href="/admin/ventures" className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="size-4" /> All ventures
      </Link>
      <PageHeader
        module={`Module 02 · ${KIND_LABEL[v.property_type]}`}
        title={v.name}
        subtitle={
          <>
            {v.location || "No location"} {v.rera_number && <>· RERA {v.rera_number}</>} {client && <>· {client.name}</>} · base rate{" "}
            <b className="text-navy">
              {inr(v.base_rate)}/{v.rate_unit}
            </b>
          </>
        }
        actions={
          <>
            {!v.active && <Badge>Inactive</Badge>}
            {!v.sales.paused && (
              <Button variant="secondary" onClick={() => setPause(true)}>
                <PauseCircle className="size-4" /> Pause sales
              </Button>
            )}
            <Button variant="secondary" onClick={() => setEdit(true)}>
              <Pencil className="size-4" /> Edit venture
            </Button>
          </>
        }
      />
      {v.sales.paused && <PausedBanner venture={v} onEdit={() => setPause(true)} onOpen={openSales} busy={opener.busy} />}
      <div className="mb-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ["Available", v.plots.available, "text-emerald-700"],
          ["On hold", v.plots.hold, "text-amber-700"],
          ["Sold", v.plots.sold, "text-navy"],
          ["Blocked (hidden)", v.plots.blocked, "text-slate-600"],
          ["Unsold value", inrShort(v.pricing.available_value), "text-navy"],
        ].map(([k, val, c]) => (
          <div key={String(k)} className="rounded-xl border border-line bg-white px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{k}</p>
            <p className={`tabular mt-1 text-xl font-bold ${c}`}>{val}</p>
          </div>
        ))}
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "grid", label: "Inventory grid" },
          { value: "add", label: "Add units" },
          { value: "pricing", label: `Pricing${selected.size ? ` (${selected.size} selected)` : ""}` },
          { value: "upload", label: "Upload file" },
        ]}
      />
      <ErrorBox error={units.error} onRetry={units.reload} />

      {tab === "grid" && (
        <Card
          title={selecting ? `${selected.size} selected: tap units to add or remove` : "Units"}
          actions={
            <>
              <Select value={status} onChange={(e) => setStatus(e.target.value)} className="h-8 w-36 text-[13px]" aria-label="Status filter">
                <option value="">All statuses</option>
                <option value="available">Available</option>
                <option value="hold">On hold</option>
                <option value="sold">Sold</option>
                <option value="blocked">Blocked</option>
              </Select>
              {selecting ? (
                <>
                  <Button size="sm" variant="secondary" onClick={() => setSelected(new Set(shown.filter((u) => u.status === "available").map((u) => u.id)))}>
                    All available
                  </Button>
                  <Button size="sm" disabled={!selected.size} onClick={() => setTab("pricing")}>
                    Reprice {selected.size}
                  </Button>
                  <Button size="sm" variant="secondary" disabled={!selected.size} onClick={() => pick("block", chosen)}>
                    Block
                  </Button>
                  <Button size="sm" variant="secondary" disabled={!chosen.some((u) => u.status === "blocked")} onClick={() => pick("release", chosen)}>
                    Release
                  </Button>
                  <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" disabled={!selected.size} onClick={() => pick("delete", chosen)}>
                    Delete
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setSelecting(false);
                      setSelected(new Set());
                    }}
                    aria-label="Stop selecting"
                  >
                    <X className="size-4" />
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setSelecting(true)}>
                  <MousePointerClick className="size-4" /> Select units
                </Button>
              )}
            </>
          }
        >
          {units.loading && !units.data && <Spinner />}
          {units.data?.length === 0 && (
            <Empty title="No units yet">
              <Button className="mt-3" onClick={() => setTab("add")}>
                Add units
              </Button>
            </Empty>
          )}
          <UnitGrid units={shown} selected={selected} selecting={selecting} onToggle={toggle} onOpen={setOpen} />
          {!!units.data?.length && (
            <div className="mt-5 border-t border-line pt-4">
              <Legend />
            </div>
          )}
        </Card>
      )}

      {tab === "add" && (
        <Card title={`Add ${v.property_type === "plot" ? "plots" : v.property_type === "villa" ? "villas" : "apartments"} with prices`}>
          <AddUnits
            venture={v}
            onAdded={() => {
              refresh();
              setTab("grid");
            }}
          />
        </Card>
      )}

      {tab === "pricing" && units.data && (
        <Pricing venture={v} units={units.data} selected={selected} onClearSelection={() => { setSelected(new Set()); setSelecting(false); }} onChanged={refresh} />
      )}

      {tab === "upload" && (
        <Upload
          venture={v}
          onAdded={() => {
            refresh();
            setTab("grid");
          }}
        />
      )}

      <UnitDrawer
        unit={open}
        onClose={() => setOpen(null)}
        onSaved={() => {
          setOpen(null);
          refresh();
        }}
        onAction={(kind, u) => pick(kind, [u])}
      />
      <UnitActionDrawer
        venture={v}
        action={action?.kind ?? null}
        units={action?.units ?? []}
        onClose={() => setAction(null)}
        onDone={() => {
          setAction(null);
          setSelected(new Set());
          setSelecting(false);
          refresh();
        }}
      />
      <PauseDrawer
        venture={v}
        open={pause}
        onClose={() => setPause(false)}
        onSaved={() => {
          setPause(false);
          venture.reload();
        }}
      />
      <Drawer open={edit} onClose={() => setEdit(false)} title="Edit venture">
        {clients.data && (
          <VentureForm
            initial={v}
            clients={clients.data}
            onCancel={() => setEdit(false)}
            onSaved={() => {
              setEdit(false);
              venture.reload();
            }}
          />
        )}
      </Drawer>
    </>
  );
}
