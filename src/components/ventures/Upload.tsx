"use client";

import { useState } from "react";
import { FileUp, Eye } from "lucide-react";
import { Button, Card, useAction } from "@/components/ui";
import { api } from "@/lib/api";
import type { Venture } from "@/lib/types";

const COLUMNS = {
  plot: ["number", "area_sqyd", "facing", "road_ft", "base_rate"],
  apartment: ["tower", "floor", "number", "config", "area_sqft", "facing", "base_rate"],
  villa: ["number", "area_sqyd", "area_sqft", "config", "facing", "road_ft", "base_rate"],
};

export function Upload({ venture, onAdded }: { venture: Venture; onAdded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [checked, setChecked] = useState<number | null>(null);
  const { busy, run } = useAction();
  const cols = COLUMNS[venture.property_type];

  async function send(dry: boolean) {
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    const r = await run(
      () => api<{ valid?: number; added?: number }>("admin", `/admin/ventures/${venture.id}/plots/upload`, { form, method: "POST", query: { dry_run: dry ? "true" : undefined } }),
      (x) => (dry ? `File is fine: ${x.valid} units ready` : `${x.added} units added`),
    );
    if (!r) return;
    if (dry) setChecked(r.valid ?? 0);
    else {
      setFile(null);
      setChecked(null);
      onAdded();
    }
  }

  return (
    <Card title="Upload a CSV or Excel file" actions={<span className="text-xs text-muted">Up to 2,000 units · all rows or none</span>}>
      <p className="text-sm text-muted">First row is the header. Columns for this venture:</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {cols.map((c) => (
          <code key={c} className="rounded bg-slate-100 px-2 py-0.5 text-xs text-navy">
            {c}
          </code>
        ))}
      </div>
      <p className="mt-2 text-xs text-muted">A blank base_rate uses the venture rate ({venture.base_rate}). Errors name the line in the file.</p>
      <label className="mt-5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line px-6 py-10 text-center hover:border-royal/50">
        <FileUp className="size-7 text-royal" />
        <span className="mt-2 text-sm font-semibold text-navy">{file ? file.name : "Choose a .csv or .xlsx file"}</span>
        <span className="text-xs text-muted">{file ? `${Math.ceil(file.size / 1024)} KB` : "Tap to browse"}</span>
        <input
          type="file"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setChecked(null);
          }}
        />
      </label>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="secondary" disabled={!file} busy={busy && checked === null} onClick={() => send(true)}>
          <Eye className="size-4" /> Check file
        </Button>
        <Button disabled={!file} busy={busy && checked !== null} onClick={() => send(false)}>
          Upload {checked !== null ? `${checked} units` : ""}
        </Button>
      </div>
    </Card>
  );
}
