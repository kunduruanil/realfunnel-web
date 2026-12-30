"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, MapPin, Pencil } from "lucide-react";
import { Badge, Button, Drawer, Empty, ErrorBox, PageHeader, Spinner } from "@/components/ui";
import { KIND_LABEL, VentureForm } from "@/components/ventures/VentureForm";
import { useApi } from "@/lib/api";
import { inr, inrShort } from "@/lib/format";
import type { Client, Venture } from "@/lib/types";

export default function VenturesPage() {
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const clients = useApi<Client[]>("admin", "/admin/clients");
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <PageHeader
        module="Enterprise setup"
        title="Ventures & Inventory"
        subtitle="Each venture sells plots, apartments or villas. Open one to manage its unit grid and prices."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" /> New venture
          </Button>
        }
      />
      <ErrorBox error={ventures.error} onRetry={ventures.reload} />
      {ventures.loading && !ventures.data && <Spinner />}
      {ventures.data?.length === 0 && <Empty title="No ventures yet">Create your first venture, then add its units and prices.</Empty>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ventures.data?.map((v) => {
          const total = v.plots.available + v.plots.hold + v.plots.sold + (v.plots.blocked ?? 0);
          return (
            <div key={v.id} className="group relative rounded-xl border border-line bg-white p-5 transition hover:border-royal/40 hover:shadow-md">
              <Link href={`/admin/ventures/${v.id}`} className="absolute inset-0 rounded-xl" aria-label={`Open ${v.name}`} />
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-navy group-hover:text-royal">{v.name}</h3>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
                    <MapPin className="size-3" /> {v.location || "No location"}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <Badge tone="blue">{KIND_LABEL[v.property_type]}</Badge>
                  {!v.active && <Badge tone="slate">Inactive</Badge>}
                  {v.active && v.sales?.paused && <Badge tone="amber">Sales paused</Badge>}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-emerald-50 py-2">
                  <p className="tabular text-lg font-bold text-emerald-700">{v.plots.available}</p>
                  <p className="text-[10px] font-semibold uppercase text-emerald-700/80">Available</p>
                </div>
                <div className="rounded-lg bg-amber-50 py-2">
                  <p className="tabular text-lg font-bold text-amber-700">{v.plots.hold}</p>
                  <p className="text-[10px] font-semibold uppercase text-amber-700/80">Hold</p>
                </div>
                <div className="rounded-lg bg-slate-100 py-2">
                  <p className="tabular text-lg font-bold text-navy">{v.plots.sold}</p>
                  <p className="text-[10px] font-semibold uppercase text-slate-500">Sold</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
                <span>
                  {total} units{v.plots.blocked ? ` (${v.plots.blocked} blocked)` : ""} · {inr(v.base_rate)}/{v.rate_unit} · unsold{" "}
                  {inrShort(v.pricing.available_value)}
                </span>
                <Link
                  href={`/admin/ventures/${v.id}?edit=1`}
                  className="relative z-10 inline-flex items-center gap-1 rounded-md px-2 py-1 font-semibold text-royal hover:bg-royal-50"
                >
                  <Pencil className="size-3.5" /> Edit
                </Link>
              </div>
            </div>
          );
        })}
      </div>
      <Drawer open={open} onClose={() => setOpen(false)} title="New venture" subtitle="You can add units and prices right after.">
        {clients.data && (
          <VentureForm
            clients={clients.data}
            onCancel={() => setOpen(false)}
            onSaved={(v) => {
              setOpen(false);
              router.push(`/admin/ventures/${v.id}`);
            }}
          />
        )}
      </Drawer>
    </>
  );
}
