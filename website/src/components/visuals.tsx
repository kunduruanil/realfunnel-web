import { Car, FileText, MessageCircle, Phone } from "lucide-react";

/** Small product pictures drawn in code. All names and numbers in them are sample data. */

const frame = "bg-white text-navy shadow-[0_24px_60px_-34px_rgb(11_43_91/0.6)] ring-1 ring-line";

export function Sample() {
  return <p className="mt-3 text-sm text-body">Sample data.</p>;
}

function Bars({ data, color }: { data: [string, number][]; color: string }) {
  const max = Math.max(...data.map((d) => d[1]));
  return (
    <ul className="space-y-2.5 text-[0.93rem]">
      {data.map(([k, v]) => (
        <li key={k} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3">
          <span>{k}</span>
          <span className="h-3 bg-frost"><span className="block h-full" style={{ width: `${(v / max) * 100}%`, background: color }} /></span>
          <span className="text-right font-semibold tabular-nums">{v}</span>
        </li>
      ))}
    </ul>
  );
}

export function DashboardPicture() {
  return (
    <div className="min-w-0">
      <div className={`${frame} rounded-lg`}>
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <p className="font-display text-lg font-bold">All projects</p>
          <p className="text-sm text-body">Last 30 days</p>
        </div>
        <dl className="grid grid-cols-2 border-b border-line sm:grid-cols-4">
          {[["Leads", "214"], ["Visits done", "38"], ["Units held", "9"], ["Units sold", "6"]].map(([k, v]) => (
            <div key={k} className="px-5 py-4"><dt className="text-sm text-body">{k}</dt><dd className="font-display text-3xl font-bold tabular-nums">{v}</dd></div>
          ))}
        </dl>
        <div className="grid gap-8 p-5 md:grid-cols-2">
          <div><p className="mb-3 font-semibold">Leads by source</p><Bars color="#2563eb" data={[["Meta Ads", 96], ["99acres", 47], ["Google Ads", 33], ["MagicBricks", 24], ["Walk-in", 14]]} /></div>
          <div><p className="mb-3 font-semibold">Pipeline by stage</p><Bars color="#10b981" data={[["New", 82], ["Contacted", 64], ["Visit booked", 29], ["Visit done", 24], ["Token hold", 9]]} /></div>
        </div>
      </div>
      <Sample />
    </div>
  );
}

export function LeaderboardPicture() {
  const rows = [["Ravi K.", 46, 11, 3, 2], ["Sneha P.", 39, 9, 2, 2], ["Imran S.", 41, 6, 2, 1], ["Divya R.", 35, 4, 1, 0]] as const;
  return (
    <div className="min-w-0">
      <div className={`${frame} overflow-x-auto rounded-lg p-5`}>
        <p className="font-display text-lg font-bold">Sales team this month</p>
        <table className="mt-3 w-full min-w-[24rem] text-left text-[0.95rem]">
          <thead className="text-sm text-body"><tr>{["Rep", "Leads", "Visits done", "Holds", "Closed"].map((h) => <th key={h} scope="col" className="py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-line">{r.map((c, i) => <td key={i} className={`py-2.5 tabular-nums ${i === 0 || i === 4 ? "font-semibold" : ""}`}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <Sample />
    </div>
  );
}

export function TowerPicture() {
  const state = "AASAHSSAASAAHASSAASAAASSHAAASSAAAHSA".split("");
  const color: Record<string, string> = { A: "bg-[#b7ecd6]", H: "bg-royal text-white", S: "bg-navy text-white" };
  return (
    <div className="min-w-0">
      <div className={`${frame} rounded-lg p-5`}>
        <p className="font-display text-lg font-bold">Tower B, floors 1 to 6</p>
        <div className="mt-4 grid grid-cols-6 gap-1.5">
          {state.map((s, i) => {
            const floor = 6 - Math.floor(i / 6);
            return <span key={i} className={`grid h-11 place-items-center rounded-[3px] text-sm font-semibold tabular-nums ${color[s]}`}>{floor}0{(i % 6) + 1}</span>;
          })}
        </div>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {[["bg-[#b7ecd6]", "Available"], ["bg-royal", "Held"], ["bg-navy", "Sold"]].map(([c, l]) => <span key={l} className="flex items-center gap-2"><span className={`size-3 rounded-[2px] ${c}`} />{l}</span>)}
        </p>
      </div>
      <Sample />
    </div>
  );
}

export function VisitPicture() {
  const steps: [string, string, boolean][] = [["Visit booked", "Sat, 11:00 AM", true], ["Driver assigned", "Suresh, Ertiga", true], ["On the way", "10:22 AM", true], ["Buyer picked up", "Miyapur Metro, 10:35 AM", true], ["Checked in at site", "Waiting", false], ["Visit completed", "", false]];
  return (
    <div className="min-w-0">
      <div className={`${frame} mx-auto max-w-md rounded-lg p-6`}>
        <p className="font-display text-lg font-bold">Vikram M., Flat A-304</p>
        <p className="text-[0.95rem] text-body">Lakeview Heights, 2 BHK</p>
        <ol className="mt-5">
          {steps.map(([t, d, done], i) => (
            <li key={t} className="relative flex gap-4 pb-5 last:pb-0">
              {i < steps.length - 1 && <span className={`absolute left-[7px] top-5 h-full w-0.5 ${steps[i + 1][2] ? "bg-emerald" : "bg-line"}`} />}
              <span className={`relative mt-1 size-4 shrink-0 rounded-full border-2 ${done ? "border-emerald bg-emerald" : "border-[#aebfd3] bg-white"}`} />
              <span className="leading-snug"><b className={done ? "" : "font-medium text-body"}>{t}</b>{d && <span className="block text-[0.93rem] text-body">{d}</span>}</span>
            </li>
          ))}
        </ol>
      </div>
      <Sample />
    </div>
  );
}

const TASKS = [
  { when: "11:00 AM", what: "Site visit with Rahul Sharma", note: "Lakeview Heights, Flat A-304. Cab booked.", icon: Car, call: true, chat: true },
  { when: "Due now", what: "Send Plot 16 cost sheet", note: "Priya Reddy, Green Valley", icon: FileText, call: false, chat: true, urgent: true },
  { when: "12:30 PM", what: "Call back Anand K.", note: "Asked about home loan options", icon: Phone, call: true, chat: false },
  { when: "4:30 PM", what: "Follow up on Villa 12", note: "Meena Rao, Palm Meadows", icon: MessageCircle, call: true, chat: true },
];

/** What a sales rep sees in the phone app in the morning. Sample data. */
export function PhonePicture() {
  return (
    <figure className="mx-auto w-full max-w-[19.5rem]">
      <div className="rounded-[2.6rem] bg-navy-900 p-2.5 shadow-[0_30px_70px_-30px_rgb(11_43_91/0.7)]">
        <div className="overflow-hidden rounded-[2.1rem] bg-frost text-navy" role="img" aria-label="Sample phone screen: a sales rep's tasks for today with call and WhatsApp buttons">
          <div className="flex items-center justify-between px-6 pb-1 pt-3 text-xs font-semibold" aria-hidden="true">
            <span>9:41</span><span className="h-5 w-20 rounded-full bg-navy-900" /><span>4G</span>
          </div>
          <div className="px-4 pb-5 pt-2" aria-hidden="true">
            <p className="text-xs font-medium text-[#33445c]">Tuesday</p>
            <div className="flex items-baseline justify-between">
              <p className="font-display text-2xl font-bold tracking-tight">Today</p>
              <p className="text-xs font-semibold text-royal-700">4 tasks</p>
            </div>
            <ul className="mt-3 space-y-2.5">
              {TASKS.map((t) => (
                <li key={t.what} className={`rounded-xl bg-white p-3 ring-1 ${t.urgent ? "ring-royal/40" : "ring-line"}`}>
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ice text-royal-700"><t.icon className="size-3.5" /></span>
                    <div className="min-w-0">
                      <p className={`text-[0.7rem] font-semibold ${t.urgent ? "text-royal-700" : "text-[#33445c]"}`}>{t.when}</p>
                      <p className="text-[0.85rem] font-semibold leading-tight">{t.what}</p>
                      <p className="mt-0.5 text-[0.72rem] leading-snug text-[#33445c]">{t.note}</p>
                    </div>
                  </div>
                  <div className="mt-2.5 flex gap-2 pl-[2.4rem]">
                    {t.call && <span className="flex items-center gap-1 rounded-md bg-royal px-2.5 py-1 text-[0.72rem] font-semibold text-white"><Phone className="size-3" />Call</span>}
                    {t.chat && <span className="flex items-center gap-1 rounded-md bg-emerald px-2.5 py-1 text-[0.72rem] font-semibold text-navy-900"><MessageCircle className="size-3" />WhatsApp</span>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <figcaption><Sample /></figcaption>
    </figure>
  );
}
