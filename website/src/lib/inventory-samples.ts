/** Sample projects for the clickable inventory: units, their shapes and their details. None of these are real projects. */

export type Status = "available" | "held" | "sold";
export type Unit = { id: string; label: string; points: string; cx: number; cy: number; facts: [string, string][]; price: string; lines?: string };
export type Label = { x: number; y: number; text: string; anchor?: "middle" | "start"; color?: string };
export type Drawing = {
  height: number; text: number; units: Unit[]; labels: Label[];
  outline?: string; roads?: { x1: number; x2: number; y: number }[]; greens?: string[];
};
export type Kind = "plots" | "apartments" | "villas";
export type Project = { kind: Kind; tab: string; name: string; unit: string; wide: Drawing; tall: Drawing; start: string; sold: string[]; held: string[] };

export const W = 1200;

const rupees = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} crore` : `₹${Number((n / 1e5).toFixed(1))} lakh`);
const poly = (p: [number, number][]) => p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
const box = (x: number, y: number, w: number, h: number) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);

/* Plots: rows inside a site that narrows towards the back, like a funnel. */

type Row = { top: number; bottom: number; cols: number; facing: string; gap?: [number, number] };

function plots(height: number, slope: number, text: number, rows: Row[], roads: [number, string][]): Drawing {
  const edge = (y: number) => 24 + y * slope;
  const at = (t: number, y: number) => edge(y) + t * (W - 2 * edge(y));
  const units: Unit[] = [];
  const greens: string[] = [];
  const labels: Label[] = [
    { x: W / 2, y: rows[0].top - text * 0.62, text: "60 ft main road" },
    ...roads.map(([y, t]) => ({ x: W / 2, y: y + text * 0.32, text: t })),
  ];
  let n = 1;
  for (const r of rows) {
    // Corner plots are a little wider, as on most approved layouts.
    const w = Array.from({ length: r.cols }, (_, i) => (i === 0 || i === r.cols - 1 ? 1.28 : 1));
    const sum = w.reduce((a, b) => a + b, 0);
    const cuts = w.reduce<number[]>((a, b) => [...a, a[a.length - 1] + b / sum], [0]);
    const quad = (a: number, b: number) => poly([[at(a, r.top), r.top], [at(b, r.top), r.top], [at(b, r.bottom), r.bottom], [at(a, r.bottom), r.bottom]]);
    const cy = (r.top + r.bottom) / 2;
    if (r.gap) {
      greens.push(quad(cuts[r.gap[0]], cuts[r.gap[1]]));
      labels.push({ x: at((cuts[r.gap[0]] + cuts[r.gap[1]]) / 2, cy), y: cy + text * 0.36, text: "Park", color: "#047857" });
    }
    for (let i = 0; i < r.cols; i++) {
      if (r.gap && i >= r.gap[0] && i < r.gap[1]) continue;
      const size = w[i] > 1 ? 267 : 200;
      units.push({
        id: `P${n}`, label: `${n}`, points: quad(cuts[i], cuts[i + 1]), cx: at((cuts[i] + cuts[i + 1]) / 2, cy), cy,
        facts: [["Size", `${size} sq yd`], ["Facing", r.facing], ["Position", w[i] > 1 ? "Corner" : "Middle"]],
        price: rupees(size * 28000),
      });
      n++;
    }
  }
  const b = height - 20;
  return {
    height, text, units, labels, greens,
    roads: roads.map(([y]) => ({ y, x1: edge(y), x2: W - edge(y) })),
    outline: `M${edge(6) - 14} 6H${W - edge(6) + 14}L${W - edge(b) + 14} ${b + 14}H${edge(b) - 14}Z`,
  };
}

/* Apartments: the front of each tower, one box per flat. */

function towers(names: string[], floors: number, flats: number, height: number, text: number, gap: number): Drawing {
  const units: Unit[] = [];
  const labels: Label[] = [];
  const width = (W - 40 - gap * (names.length - 1)) / names.length;
  const cw = width / flats;
  const top = text * 2;
  const fh = (height - top - text * 1.6) / floors;
  names.forEach((t, k) => {
    const x0 = 20 + k * (width + gap);
    labels.push({ x: x0 + width / 2, y: text * 1.25, text: `Tower ${t}` });
    for (let f = floors; f >= 1; f--) {
      for (let i = 0; i < flats; i++) {
        const y = top + (floors - f) * fh;
        const big = i === 0 || i === flats - 1;
        const area = big ? 1650 : 1240;
        units.push({
          id: `${t}${f}0${i + 1}`, label: `${f}0${i + 1}`, points: box(x0 + i * cw, y, cw, fh), cx: x0 + (i + 0.5) * cw, cy: y + fh / 2,
          facts: [["Type", big ? "3 BHK" : "2 BHK"], ["Area", `${area.toLocaleString("en-IN")} sq ft`], ["Facing", i < flats / 2 ? "East" : "West"]],
          price: rupees(area * 6500 + f * 25000),
        });
      }
    }
  });
  return { height, text, units, labels, roads: [{ x1: 0, x2: W, y: height - text * 1.1 }] };
}

/* Villas: a lot with the house drawn on it. */

function villas(cols: number, rows: number, height: number, text: number, clubRow: number): Drawing {
  const units: Unit[] = [];
  const greens: string[] = [];
  const labels: Label[] = [];
  const roads: { x1: number; x2: number; y: number }[] = [];
  const road = text * 2.4;
  const lotH = (height - road * (rows - 1) - 24) / rows;
  const lotW = (W - 40) / cols;
  let n = 1;
  for (let r = 0; r < rows; r++) {
    const y = 12 + r * (lotH + road);
    if (r > 0) {
      roads.push({ x1: 20, x2: W - 20, y: y - road / 2 });
      labels.push({ x: W / 2, y: y - road / 2 + text * 0.32, text: "30 ft road" });
    }
    const club = r === clubRow ? Math.floor(cols / 2) - 1 : -9;
    for (let c = 0; c < cols; c++) {
      const x = 20 + c * lotW;
      if (c === club) {
        greens.push(box(x, y, lotW * 2, lotH));
        labels.push({ x: x + lotW, y: y + lotH / 2 + text * 0.36, text: "Clubhouse", color: "#047857" });
      }
      if (c === club || c === club + 1) continue;
      const big = c === 0 || c === cols - 1;
      const [hx, hy, hw, hh] = [x + lotW * 0.17, y + lotH * 0.17, lotW * 0.66, lotH * 0.66];
      const s = Math.min(hw, hh) * 0.3;
      units.push({
        id: `V${n}`, label: `${n}`, points: box(x, y, lotW, lotH), cx: x + lotW / 2, cy: y + lotH / 2,
        // Outline of the house and the four hips of its roof.
        lines: `M${hx} ${hy}h${hw}v${hh}h${-hw}z M${hx} ${hy}l${s} ${s} M${hx + hw} ${hy}l${-s} ${s} M${hx} ${hy + hh}l${s} ${-s} M${hx + hw} ${hy + hh}l${-s} ${-s}`,
        facts: [["Land", big ? "350 sq yd" : "300 sq yd"], ["Built-up", big ? "3,200 sq ft" : "2,800 sq ft"], ["Facing", r % 2 ? "West" : "East"]],
        price: rupees((big ? 3200 : 2800) * 7500),
      });
      n++;
    }
  }
  return { height, text, units, labels, greens, roads };
}

const ids = (prefix: string, list: number[]) => list.map((n) => prefix + n);

export const PROJECTS: Project[] = [
  {
    kind: "plots", tab: "Plots", name: "Green Valley", unit: "Plot", start: "P16",
    sold: ids("P", [4, 5, 7, 8, 9, 14, 18, 21, 24, 25, 30, 33, 37, 38]), held: ids("P", [11, 20, 28]),
    wide: plots(560, 0.24, 21,
      [{ top: 52, bottom: 150, cols: 13, facing: "South" }, { top: 200, bottom: 290, cols: 12, facing: "North", gap: [5, 7] }, { top: 290, bottom: 380, cols: 11, facing: "South" }, { top: 424, bottom: 520, cols: 10, facing: "North" }],
      [[175, "40 ft road"], [402, "30 ft road"]]),
    tall: plots(1330, 0.12, 44,
      [{ top: 90, bottom: 270, cols: 6, facing: "South" }, { top: 370, bottom: 540, cols: 6, facing: "North", gap: [2, 4] }, { top: 540, bottom: 710, cols: 5, facing: "South" }, { top: 800, bottom: 970, cols: 5, facing: "North" }, { top: 1060, bottom: 1240, cols: 5, facing: "South" }],
      [[320, "40 ft road"], [755, "30 ft road"], [1015, "30 ft road"]]),
  },
  {
    kind: "apartments", tab: "Apartments", name: "Lakeview Heights", unit: "Flat", start: "A304",
    sold: ["A101", "A103", "A105", "A202", "A205", "A301", "A402", "A404", "A503", "A601", "A605", "A703", "B101", "B102", "B104", "B203", "B205", "B302", "B303", "B401", "B504", "B602", "B705"],
    held: ["A203", "A501", "B304", "B603"],
    wide: towers(["A", "B"], 7, 5, 560, 21, 90),
    tall: towers(["A"], 7, 5, 1330, 44, 0),
  },
  {
    kind: "villas", tab: "Villas", name: "Palm Meadows", unit: "Villa", start: "V12",
    sold: ids("V", [1, 3, 6, 9, 10, 15, 18]), held: ids("V", [5, 13]),
    wide: villas(8, 3, 560, 21, 1),
    tall: villas(4, 6, 1330, 40, 2),
  },
];
