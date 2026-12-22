"use client";

import { useState } from "react";
import { type Drawing, type Kind, PROJECTS, type Status, W } from "@/lib/inventory-samples";

const FILL: Record<Status, string> = { available: "#b7ecd6", held: "#2563eb", sold: "#0b2b5b" };
const LABEL: Record<Status, string> = { available: "Available", held: "Held", sold: "Sold" };

const START: Record<string, Status> = Object.fromEntries(
  PROJECTS.flatMap((p) => [...p.sold.map((id) => [id, "sold" as Status]), ...p.held.map((id) => [id, "held" as Status])]),
);

/** Clickable sample inventory. Shows plots, apartments and villas as tabs, or one kind when `only` is set. */
export function Inventory({ only, first = "plots" }: { only?: Kind; first?: Kind }) {
  const [kind, setKind] = useState<Kind>(only ?? first);
  const [status, setStatus] = useState(START);
  const [chosen, setChosen] = useState<Record<Kind, string>>(() => Object.fromEntries(PROJECTS.map((p) => [p.kind, p.start])) as Record<Kind, string>);
  const [mine, setMine] = useState<Record<string, string>>({});

  const p = PROJECTS.find((x) => x.kind === kind)!;
  const id = chosen[kind];
  const u = p.wide.units.find((x) => x.id === id)!;
  const of = (x: string): Status => status[x] ?? "available";
  const s = of(id);
  const name = `${p.unit} ${kind === "apartments" ? `${id[0]}-${u.label}` : u.label}`;
  const noun = p.unit.toLowerCase();
  const select = (x: string) => setChosen({ ...chosen, [kind]: x });

  // Tells the WhatsApp card (LeadCapture) that the visitor is interested.
  const interested = () => window.dispatchEvent(new Event("rf:intent"));

  function hold() {
    const until = new Date(Date.now() + 48 * 3600 * 1000).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
    setStatus({ ...status, [id]: "held" });
    setMine({ ...mine, [id]: until });
    interested();
  }
  function release() {
    setStatus({ ...status, [id]: "available" });
    setMine(Object.fromEntries(Object.entries(mine).filter(([k]) => k !== id)));
  }

  return (
    <div>
      <div className={`mb-5 flex flex-wrap items-end justify-between gap-x-6 ${only ? "" : "sm:border-b sm:border-[#b9cbe0]"}`}>
        {!only && (
          <div role="group" aria-label="Kind of project" className="flex w-full border-b border-[#b9cbe0] sm:w-auto sm:border-0">
            {PROJECTS.map((x) => (
              <button
                key={x.kind}
                type="button"
                aria-pressed={x.kind === kind}
                onClick={() => { if (x.kind !== kind) { setKind(x.kind); interested(); } }}
                className="-mb-px min-h-12 border-b-[3px] border-transparent px-3 font-display text-lg font-bold tracking-tight text-body first:pl-0 hover:text-navy aria-pressed:border-royal aria-pressed:text-navy sm:px-6 sm:text-xl"
              >
                {x.tab}
              </button>
            ))}
          </div>
        )}
        <ul aria-label="Colour key" className="flex flex-wrap gap-x-5 gap-y-1 pt-3 text-[0.95rem] font-medium text-navy sm:pb-3.5">
          {(Object.keys(FILL) as Status[]).map((k) => (
            <li key={k} className="flex items-center gap-2"><span className="size-3.5 rounded-[3px] ring-1 ring-navy/10" style={{ background: FILL[k] }} />{LABEL[k]}</li>
          ))}
        </ul>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_19rem] lg:items-end">
        <div>
          <Sheet key={`${kind}w`} d={p.wide} prefix="w" label={p} className="hidden sm:block" of={of} chosen={id} onSelect={select} />
          <Sheet key={`${kind}t`} d={p.tall} prefix="t" label={p} className="sm:hidden" of={of} chosen={id} onSelect={select} />
          <p className="mt-3 text-[0.95rem] text-[#3b4b63]">{p.name}, a sample project. Pick a {noun} and hold it.</p>
        </div>

        <div className="border-t-4 border-navy bg-white p-5 shadow-[0_18px_40px_-24px_rgb(11_43_91/0.55)]" aria-live="polite">
          <div className="flex items-baseline justify-between">
            <p className="font-display text-2xl font-bold tracking-tight text-navy">{name}</p>
            <p className="flex items-center gap-2 font-semibold text-navy"><span className="size-3 rounded-[3px]" style={{ background: FILL[s] }} />{LABEL[s]}</p>
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-y-1.5 text-[0.95rem]">
            {[...u.facts, ["Price", u.price]].map(([k, v]) => (
              <div key={k} className="contents"><dt className="text-[#33445c]">{k}</dt><dd className="text-right font-semibold text-navy">{v}</dd></div>
            ))}
          </dl>
          <div className="mt-4 min-h-[6.75rem]">
            {s === "available" && (
              <>
                <button type="button" onClick={hold} className="btn btn-primary w-full">Hold for 48 hours</button>
                <p className="mt-2 text-sm text-[#33445c]">The buyer pays the token by Razorpay link.</p>
              </>
            )}
            {s === "held" && mine[id] && (
              <>
                <p className="text-[0.95rem] text-navy"><b>Held until {mine[id]}.</b> No other rep can promise it now.</p>
                <button type="button" onClick={release} className="btn btn-quiet mt-3 !min-h-11 w-full">Release {name.toLowerCase().replace(/ a-| b-/, (m) => m.toUpperCase())}</button>
              </>
            )}
            {s === "held" && !mine[id] && <p className="text-[0.95rem]">Another rep is holding this {noun}. It opens again by itself if the token is not paid in 48 hours.</p>}
            {s === "sold" && <p className="text-[0.95rem]">Sold. It stays on the plan so nobody offers it twice.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function Sheet({ d, prefix, label, className, of, chosen, onSelect }: {
  d: Drawing; prefix: string; label: { name: string; unit: string }; className: string; of: (id: string) => Status; chosen: string; onSelect: (id: string) => void;
}) {
  const active = d.units.some((u) => u.id === chosen) ? chosen : d.units[0].id;
  function key(e: React.KeyboardEvent, i: number) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      return onSelect(d.units[i].id);
    }
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = d.units[Math.min(d.units.length - 1, Math.max(0, i + step))].id;
    onSelect(next);
    document.getElementById(`${prefix}-${next}`)?.focus();
  }
  return (
    <svg viewBox={`0 0 ${W} ${d.height}`} className={`w-full ${className}`} role="group" aria-label={`Sample inventory of ${label.name}. Use the arrow keys to move between units.`}>
      {d.outline && <path d={d.outline} fill="#fff" stroke="#0b2b5b" strokeWidth="2" />}
      {d.roads?.map((r) => <line key={r.y} x1={r.x1} x2={r.x2} y1={r.y} y2={r.y} stroke="#9fb6d1" strokeWidth="2" strokeDasharray="16 12" />)}
      {d.greens?.map((g) => <polygon key={g} points={g} fill="#ecfdf5" stroke="#10b981" strokeWidth="1.5" />)}
      {d.labels.map((l) => (
        <text key={`${l.x}-${l.y}`} x={l.x} y={l.y} textAnchor="middle" fontSize={d.text * 0.86} fill={l.color ?? "#43536b"} stroke={l.color ? "none" : d.outline ? "#fff" : "#f2f9ff"} strokeWidth={d.text} paintOrder="stroke">{l.text}</text>
      ))}
      {d.units.map((u, i) => {
        const st = of(u.id);
        const ink = st === "available" ? "#0b2b5b" : "#fff";
        return (
          <g key={u.id}>
            <polygon
              id={`${prefix}-${u.id}`} className="plot" points={u.points} fill={FILL[st]} stroke="#fff" strokeWidth={d.text / 6}
              role="button" tabIndex={u.id === active ? 0 : -1} aria-pressed={u.id === chosen} aria-label={`${label.unit} ${u.label}, ${LABEL[st]}`}
              onClick={() => onSelect(u.id)} onKeyDown={(e) => key(e, i)}
            />
            {u.lines && <path d={u.lines} fill="none" stroke={ink} strokeOpacity="0.55" strokeWidth={d.text / 12} pointerEvents="none" />}
            <text x={u.cx} y={u.cy + d.text * 0.36} textAnchor="middle" fontSize={d.text} fontWeight="600" fill={ink} pointerEvents="none">{u.label}</text>
          </g>
        );
      })}
      {d.units.filter((u) => u.id === chosen).map((u) => (
        <polygon key="chosen" points={u.points} fill="none" stroke="#071d3e" strokeWidth={d.text / 4} strokeLinejoin="round" pointerEvents="none" />
      ))}
    </svg>
  );
}
