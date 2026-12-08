"use client";

import { useMemo, useState } from "react";
import { cx } from "@/components/ui";
import { inrShort } from "@/lib/format";
import type { Unit } from "@/lib/types";

export const STATUS_STYLE: Record<Unit["status"], string> = {
  available: "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-500",
  hold: "border-amber-300 bg-amber-50 text-amber-800 hover:border-amber-500",
  sold: "border-navy bg-navy text-white hover:bg-navy-700",
};

function short(u: Unit) {
  if (u.kind === "apartment") return `${u.tower ? u.tower + "-" : ""}${u.number}`;
  return `${u.kind === "villa" ? "V" : "P"}-${u.number}`;
}

function sub(u: Unit) {
  if (u.kind === "plot") return `${u.area_sqyd} sq yd · ${u.facing[0] ?? ""}`;
  if (u.kind === "villa") return `${u.config ?? ""} · ${u.area_sqft} sft`;
  return `${u.config ?? ""} · ${u.facing[0] ?? ""}`;
}

type Props = {
  units: Unit[];
  selected: Set<number>;
  selecting: boolean;
  onToggle: (id: number) => void;
  onOpen: (u: Unit) => void;
};

function Tile({ u, selected, onClick }: { u: Unit; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={`${u.label} · ${u.area_label} · ${inrShort(u.price)} · ${u.status}`}
      className={cx(
        "relative min-w-0 rounded-md border px-2 py-1.5 text-left transition",
        STATUS_STYLE[u.status],
        selected && "ring-2 ring-royal ring-offset-1",
      )}
    >
      <p className="truncate text-[12px] font-bold">{short(u)}</p>
      <p className="truncate text-[10px] opacity-80">{sub(u)}</p>
      <p className="tabular truncate text-[10px] font-semibold opacity-90">{inrShort(u.price)}</p>
      {selected && <span className="absolute right-1 top-1 size-2 rounded-full bg-royal" />}
    </button>
  );
}

export function UnitGrid({ units, selected, selecting, onToggle, onOpen }: Props) {
  const towers = useMemo(() => Array.from(new Set(units.filter((u) => u.kind === "apartment").map((u) => u.tower))).sort(), [units]);
  const [tower, setTower] = useState<string | null>(null);
  const activeTower = tower ?? towers[0] ?? "";
  const click = (u: Unit) => (selecting ? onToggle(u.id) : onOpen(u));

  if (!units.length) return null;

  if (units[0].kind !== "apartment") {
    const sorted = [...units].sort((a, b) => a.number - b.number);
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-2">
        {sorted.map((u) => (
          <Tile key={u.id} u={u} selected={selected.has(u.id)} onClick={() => click(u)} />
        ))}
      </div>
    );
  }

  const inTower = units.filter((u) => u.tower === activeTower);
  const floors = Array.from(new Set(inTower.map((u) => u.floor ?? 0))).sort((a, b) => b - a);
  const cols = Math.max(1, ...floors.map((f) => inTower.filter((u) => (u.floor ?? 0) === f).length));
  return (
    <div>
      {towers.length > 1 && (
        <div className="mb-4 inline-flex rounded-lg bg-slate-100 p-1">
          {towers.map((t) => (
            <button
              key={t}
              onClick={() => setTower(t)}
              className={cx("rounded-md px-4 py-1.5 text-sm font-semibold", t === activeTower ? "bg-white text-navy shadow-sm" : "text-muted hover:text-ink")}
            >
              Tower {t || "—"}
            </button>
          ))}
        </div>
      )}
      <div className="space-y-2 overflow-x-auto">
        {floors.map((f) => (
          <div key={f} className="flex items-stretch gap-2">
            <div className="w-10 shrink-0 self-center text-xs font-semibold text-muted">F{f}</div>
            <div className="grid flex-1 gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(92px, 170px))` }}>
              {inTower
                .filter((u) => (u.floor ?? 0) === f)
                .sort((a, b) => a.number - b.number)
                .map((u) => (
                  <Tile key={u.id} u={u} selected={selected.has(u.id)} onClick={() => click(u)} />
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Legend() {
  return (
    <div className="flex flex-wrap gap-4 text-xs text-slate-600">
      {(["available", "hold", "sold"] as const).map((s) => (
        <span key={s} className="inline-flex items-center gap-1.5">
          <span className={cx("size-3 rounded-sm border", STATUS_STYLE[s])} /> {s === "hold" ? "On hold" : s[0].toUpperCase() + s.slice(1)}
        </span>
      ))}
    </div>
  );
}
