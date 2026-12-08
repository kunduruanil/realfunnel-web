"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowLeft, Pencil, MousePointerClick, X } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, ErrorBox, PageHeader, Select, Spinner, Tabs } from "@/components/ui";
import { KIND_LABEL, VentureForm } from "@/components/ventures/VentureForm";
import { Legend, UnitGrid } from "@/components/ventures/UnitGrid";
import { UnitDrawer } from "@/components/ventures/UnitDrawer";
import { AddUnits } from "@/components/ventures/AddUnits";
import { Pricing } from "@/components/ventures/Pricing";
import { Upload } from "@/components/ventures/Upload";
import { useApi } from "@/lib/api";
import { inr, inrShort } from "@/lib/format";
import type { Client, Unit, Venture } from "@/lib/types";

type TabKey = "grid" | "add" | "pricing" | "upload";

export default function VentureDetail() {
  const { id } = useParams<{ id: string }>();
  const venture = useApi<Venture>("admin", `/admin/ventures/${id}`);
  const units = useApi<Unit[]>("admin", `/admin/ventures/${id}/plots`);
  const clients = useApi<Client[]>("admin", "/admin/clients");
  const [tab, setTab] = useState<TabKey>("grid");
  const [status, setStatus] = useState("");
  const [open, setOpen] = useState<Unit | null>(null);
  const [edit, setEdit] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const v = venture.data;
  const shown = useMemo(() => (units.data || []).filter((u) => !status || u.status === status), [units.data, status]);
  const refresh = () => {
    venture.reload();
    units.reload();
  };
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
            <Button variant="secondary" onClick={() => setEdit(true)}>
              <Pencil className="size-4" /> Edit venture
            </Button>
          </>
        }
      />
      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        {[
          ["Available", v.plots.available, "text-emerald-700"],
          ["On hold", v.plots.hold, "text-amber-700"],
          ["Sold", v.plots.sold, "text-navy"],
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
              </Select>
              {selecting ? (
                <>
                  <Button size="sm" variant="secondary" onClick={() => setSelected(new Set(shown.filter((u) => u.status === "available").map((u) => u.id)))}>
                    All available
                  </Button>
                  <Button size="sm" disabled={!selected.size} onClick={() => setTab("pricing")}>
                    Reprice {selected.size}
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
