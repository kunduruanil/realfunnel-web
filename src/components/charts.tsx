"use client";

import { useState } from "react";
import { day } from "@/lib/format";

/** Daily bars with hover values. */
export function TrendBars({ points, color = "#2563eb" }: { points: { date: string; leads: number }[]; color?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...points.map((p) => p.leads));
  const n = points.length;
  const step = n > 20 ? Math.ceil(n / 8) : n > 10 ? 2 : 1;
  return (
    <div>
      <div className="relative flex h-48 items-end gap-[3px]">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <div key={f} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-slate-200" style={{ bottom: `${f * 100}%` }} />
        ))}
        {points.map((p, i) => (
          <div key={p.date} className="relative flex h-full flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <div
              className="w-full rounded-t-[3px] transition-opacity"
              style={{ height: `${(p.leads / max) * 100}%`, minHeight: p.leads ? 3 : 1, background: p.leads ? color : "#e2e8f0", opacity: hover === null || hover === i ? 1 : 0.55 }}
            />
            {hover === i && (
              <div className="absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-navy px-2 py-1 text-[11px] text-white shadow">
                {day(p.date)} · <b>{p.leads}</b> lead{p.leads === 1 ? "" : "s"}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-[3px] text-[10px] text-muted">
        {points.map((p, i) => (
          <div key={p.date} className="flex-1 text-center">
            {i % step === 0 ? day(p.date) : ""}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Labelled horizontal bars, largest first. */
export function HBars({ data, color = "#2563eb", format = (v: number) => String(v) }: { data: Record<string, number>; color?: string; format?: (v: number) => string }) {
  const rows = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...rows.map((r) => r[1]));
  if (!rows.length) return <p className="py-6 text-center text-sm text-muted">No data yet</p>;
  return (
    <div className="space-y-2.5">
      {rows.map(([k, v]) => (
        <div key={k}>
          <div className="mb-1 flex justify-between text-[13px]">
            <span className="text-slate-700">{k}</span>
            <span className="tabular font-semibold text-navy">{format(v)}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full" style={{ width: `${(v / max) * 100}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** One stacked bar for parts of a whole (e.g. units by status). */
export function SplitBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
        {parts.map((p) => (
          <div key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} title={`${p.label}: ${p.value}`} />
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
        {parts.map((p) => (
          <span key={p.label} className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: p.color }} /> {p.label} <b className="tabular text-navy">{p.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}
