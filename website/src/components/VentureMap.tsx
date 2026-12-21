"use client";

import { useState } from "react";

type Status = "available" | "held" | "sold";
type Plot = { n: number; points: string; cx: number; cy: number; size: number; facing: string; road: string };

const W = 1200;
const FILL: Record<Status, string> = { available: "#b7ecd6", held: "#2563eb", sold: "#0b2b5b" };
const LABEL: Record<Status, string> = { available: "Available", held: "Held", sold: "Sold" };
const SOLD = [4, 5, 7, 8, 9, 14, 18, 21, 24, 25, 30, 33, 37, 38];
const HELD = [11, 20, 28];
const RATE = 28000; // sample price per sq yd

type Row = { top: number; bottom: number; cols: number; facing: string; road: string; gap?: [number, number] };
type Plan = { height: number; slope: number; rows: Row[]; roads: { y: number; label: string }[]; text: number };

const WIDE: Plan = {
  height: 560, slope: 0.24, text: 21,
  rows: [
    { top: 52, bottom: 150, cols: 13, facing: "South", road: "40 ft" },
    { top: 200, bottom: 290, cols: 12, facing: "North", road: "40 ft", gap: [5, 7] },
    { top: 290, bottom: 380, cols: 11, facing: "South", road: "30 ft" },
    { top: 424, bottom: 520, cols: 10, facing: "North", road: "30 ft" },
  ],
  roads: [{ y: 175, label: "40 ft road" }, { y: 402, label: "30 ft road" }],
};
const TALL: Plan = {
  height: 1330, slope: 0.12, text: 44,
  rows: [
    { top: 90, bottom: 270, cols: 6, facing: "South", road: "40 ft" },
    { top: 370, bottom: 540, cols: 6, facing: "North", road: "40 ft", gap: [2, 4] },
    { top: 540, bottom: 710, cols: 5, facing: "South", road: "30 ft" },
    { top: 800, bottom: 970, cols: 5, facing: "North", road: "30 ft" },
    { top: 1060, bottom: 1240, cols: 5, facing: "South", road: "30 ft" },
  ],
  roads: [{ y: 320, label: "Internal road" }, { y: 755, label: "Internal road" }, { y: 1015, label: "Internal road" }],
};

const edge = (plan: Plan, y: number) => 24 + y * plan.slope;

function build(plan: Plan) {
  const plots: Plot[] = [];
  const parks: { points: string; cx: number; cy: number }[] = [];
  let n = 1;
  for (const r of plan.rows) {
    const x = (t: number, y: number) => edge(plan, y) + t * (W - 2 * edge(plan, y));
    // Corner plots are a little wider, as on most approved layouts.
    const w = Array.from({ length: r.cols }, (_, i) => (i === 0 || i === r.cols - 1 ? 1.28 : 1));
    const sum = w.reduce((a, b) => a + b, 0);
    const cuts = w.reduce<number[]>((a, b) => [...a, a[a.length - 1] + b / sum], [0]);
    const quad = (a: number, b: number) =>
      [[x(a, r.top), r.top], [x(b, r.top), r.top], [x(b, r.bottom), r.bottom], [x(a, r.bottom), r.bottom]].map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
    const cy = (r.top + r.bottom) / 2;
    if (r.gap) parks.push({ points: quad(cuts[r.gap[0]], cuts[r.gap[1]]), cx: x((cuts[r.gap[0]] + cuts[r.gap[1]]) / 2, cy), cy });
    for (let i = 0; i < r.cols; i++) {
      if (r.gap && i >= r.gap[0] && i < r.gap[1]) continue;
      plots.push({ n, points: quad(cuts[i], cuts[i + 1]), cx: x((cuts[i] + cuts[i + 1]) / 2, cy), cy, size: w[i] > 1 ? 267 : 200, facing: r.facing, road: r.road });
      n++;
    }
  }
  return { plan, plots, parks };
}

const wide = build(WIDE);
const tall = build(TALL);

const price = (size: number) => `₹${((size * RATE) / 100000).toFixed(size % 100 ? 2 : 0)} lakh`;

export function VentureMap() {
  const [status, setStatus] = useState<Record<number, Status>>(() => ({
    ...Object.fromEntries(SOLD.map((n) => [n, "sold" as Status])),
    ...Object.fromEntries(HELD.map((n) => [n, "held" as Status])),
  }));
  const [sel, setSel] = useState(16);
  const [mine, setMine] = useState<Record<number, string>>({});
  const of = (n: number): Status => status[n] ?? "available";

  const s = of(sel);
  const p = wide.plots.find((q) => q.n === sel)!;

  function hold() {
    const until = new Date(Date.now() + 48 * 3600 * 1000).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    setStatus({ ...status, [sel]: "held" });
    setMine({ ...mine, [sel]: until });
  }
  function release() {
    setStatus({ ...status, [sel]: "available" });
    setMine(Object.fromEntries(Object.entries(mine).filter(([k]) => Number(k) !== sel)));
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_19rem] lg:items-end">
      <div>
        <Sheet d={wide} id="w" className="hidden sm:block" of={of} sel={sel} onSelect={setSel} />
        <Sheet d={tall} id="t" className="sm:hidden" of={of} sel={sel} onSelect={setSel} />
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[0.95rem] text-navy">
          {(Object.keys(FILL) as Status[]).map((k) => (
            <li key={k} className="flex items-center gap-2">
              <span className="size-3.5 rounded-[3px]" style={{ background: FILL[k] }} />{LABEL[k]}
            </li>
          ))}
          <li className="text-body">Sample layout. Pick a plot and hold it.</li>
        </ul>
      </div>

      <div className="border-t-4 border-navy bg-white p-5 shadow-[0_18px_40px_-24px_rgb(11_43_91/0.55)]" aria-live="polite">
        <div className="flex items-baseline justify-between">
          <p className="font-display text-2xl font-bold tracking-tight text-navy">Plot {sel}</p>
          <p className="flex items-center gap-2 font-semibold text-navy"><span className="size-3 rounded-[3px]" style={{ background: FILL[s] }} />{LABEL[s]}</p>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-[0.95rem]">
          <dt>Size</dt><dd className="text-right font-medium text-navy">{p.size} sq yd</dd>
          <dt>Facing</dt><dd className="text-right font-medium text-navy">{p.facing}</dd>
          <dt>Road</dt><dd className="text-right font-medium text-navy">{p.road}</dd>
          <dt>Price</dt><dd className="text-right font-medium text-navy">{price(p.size)}</dd>
        </dl>
        <div className="mt-4 min-h-[6.75rem]">
          {s === "available" && (
            <>
              <button type="button" onClick={hold} className="btn btn-primary w-full">Hold for 48 hours</button>
              <p className="mt-2 text-sm">The buyer pays the token by Razorpay link.</p>
            </>
          )}
          {s === "held" && mine[sel] && (
            <>
              <p className="text-[0.95rem] text-navy"><b>Held until {mine[sel]}.</b> No other rep can promise it now.</p>
              <button type="button" onClick={release} className="btn btn-quiet mt-3 !min-h-11 w-full">Release plot {sel}</button>
            </>
          )}
          {s === "held" && !mine[sel] && <p className="text-[0.95rem]">Another rep is holding this plot. It opens again by itself if the token is not paid in 48 hours.</p>}
          {s === "sold" && <p className="text-[0.95rem]">Sold. It stays on the plan so nobody offers it twice.</p>}
        </div>
      </div>
    </div>
  );
}

function Sheet({ d, id, className, of, sel, onSelect }: {
  d: ReturnType<typeof build>; id: string; className: string; of: (n: number) => Status; sel: number; onSelect: (n: number) => void;
}) {
  const { plan, plots, parks } = d;
  const active = plots.some((p) => p.n === sel) ? sel : plots[0].n;
  const key = (e: React.KeyboardEvent, n: number) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (step) {
      e.preventDefault();
      const next = Math.min(plots.length, Math.max(1, n + step));
      onSelect(next);
      document.getElementById(`${id}-${next}`)?.focus();
    }
  };
  const b = plan.height - 20;
  return (
    <svg viewBox={`0 0 ${W} ${plan.height}`} className={`w-full ${className}`} role="group" aria-label="Sample venture layout. Use the arrow keys to move between plots.">
      <path d={`M${edge(plan, 6) - 14} 6H${W - edge(plan, 6) + 14}L${W - edge(plan, b) + 14} ${b + 14}H${edge(plan, b) - 14}Z`} fill="#fff" stroke="#0b2b5b" strokeWidth="2" />
      {plan.roads.map((r) => (
        <g key={r.y}>
          <line x1={edge(plan, r.y)} x2={W - edge(plan, r.y)} y1={r.y} y2={r.y} stroke="#9fb6d1" strokeWidth="2" strokeDasharray="16 12" />
          <rect x={W / 2 - plan.text * 3.6} y={r.y - plan.text * 0.7} width={plan.text * 7.2} height={plan.text * 1.4} fill="#fff" />
          <text x={W / 2} y={r.y + plan.text * 0.32} textAnchor="middle" fontSize={plan.text * 0.86} fill="#43536b">{r.label}</text>
        </g>
      ))}
      <text x={W / 2} y={plan.rows[0].top - plan.text * 0.62} textAnchor="middle" fontSize={plan.text * 0.86} fill="#43536b">60 ft main road</text>
      {parks.map((k, i) => <polygon key={i} points={k.points} fill="#ecfdf5" stroke="#10b981" strokeWidth="1.5" />)}
      {parks[0] && <text x={parks[0].cx} y={parks[0].cy + 8} textAnchor="middle" fontSize={plan.text} fill="#047857">Park</text>}
      {plots.map((p) => {
        const st = of(p.n);
        return (
          <g key={p.n}>
            <polygon
              id={`${id}-${p.n}`}
              className="plot"
              points={p.points}
              fill={FILL[st]}
              stroke="#fff"
              strokeWidth="3"
              role="button"
              tabIndex={p.n === active ? 0 : -1}
              aria-pressed={p.n === sel}
              aria-label={`Plot ${p.n}, ${LABEL[st]}`}
              onClick={() => onSelect(p.n)}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " " ? (e.preventDefault(), onSelect(p.n)) : key(e, p.n))}
            />
            <text x={p.cx} y={p.cy + plan.text * 0.36} textAnchor="middle" fontSize={plan.text} fontWeight="600" fill={st === "available" ? "#0b2b5b" : "#fff"} pointerEvents="none">{p.n}</text>
          </g>
        );
      })}
      {plots.filter((p) => p.n === sel).map((p) => (
        <polygon key="sel" points={p.points} fill="none" stroke="#071d3e" strokeWidth={plan.text / 4} strokeLinejoin="round" pointerEvents="none" />
      ))}
    </svg>
  );
}
