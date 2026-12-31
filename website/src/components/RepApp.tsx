"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Bell, Building2, Car, Check, ClipboardList, FileText, Home, IndianRupee, MapPin, MessageCircle, Phone, Timer, Users } from "lucide-react";
import { Sample } from "./visuals";

type Nav = "today" | "leads" | "visits" | "units";

const TABS: { id: string; title: string; line: string; nav: Nav; screen: () => ReactNode }[] = [
  { id: "today", title: "Today's plan", line: "Every visit, call and cost sheet for the day, in order, the moment the app opens.", nav: "today", screen: Today },
  { id: "lead", title: "New lead alert", line: "A fresh enquiry from Meta or a portal lands on the rep's phone in seconds, already assigned.", nav: "leads", screen: NewLead },
  { id: "call", title: "Log a call in 3 taps", line: "After the call, pick the outcome and the next step. The manager sees it at once.", nav: "leads", screen: AfterCall },
  { id: "visit", title: "Book the site visit", line: "Choose a slot, send a cab, and the buyer gets the confirmation on WhatsApp.", nav: "visits", screen: SiteVisit },
  { id: "hold", title: "Hold a unit on the spot", line: "Lock the flat or plot for 48 hours and send the token link while the buyer is still there.", nav: "units", screen: HoldUnit },
];

/** The sales rep's phone app, one screen per tab. Sample data. */
export function RepApp() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const tab = TABS[active];

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    let next = active;
    if (e.key in keys) next = (active + keys[e.key] + TABS.length) % TABS.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = TABS.length - 1;
    else return;
    e.preventDefault();
    setActive(next);
    refs.current[next]?.focus();
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_minmax(0,20rem)] lg:gap-16 lg:items-start">
      <div className="min-w-0">
        <h2 className="h-section max-w-[20ch]">A mobile CRM your sales reps will actually use</h2>
        <p className="mt-5 max-w-[54ch] text-lg">Reps live on the phone, so the CRM does too. Tap through a rep&apos;s day below.</p>
        <div role="tablist" aria-label="Sales rep app screens" aria-orientation="vertical" onKeyDown={onKey}
          className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => { refs.current[i] = el; }}
              id={`${base}-tab-${t.id}`}
              role="tab"
              type="button"
              aria-selected={i === active}
              aria-controls={`${base}-panel`}
              tabIndex={i === active ? 0 : -1}
              onClick={(e) => { setActive(i); e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" }); }}
              className="group shrink-0 rounded-xl border border-line bg-white px-4 py-3 text-left transition-colors hover:border-royal/50 aria-selected:border-navy aria-selected:bg-navy aria-selected:text-white lg:rounded-none lg:border-0 lg:border-l-4 lg:border-line lg:bg-transparent lg:py-4 lg:pl-5 lg:aria-selected:border-emerald lg:aria-selected:bg-white lg:aria-selected:text-inherit lg:aria-selected:shadow-[0_10px_30px_-22px_rgb(11_43_91/0.6)]"
            >
              <span className="block whitespace-nowrap font-display text-[1.05rem] font-bold tracking-tight text-navy group-aria-selected:text-white lg:whitespace-normal lg:text-xl lg:group-aria-selected:text-navy">{t.title}</span>
              <span className="mt-1 hidden max-w-[48ch] text-[0.95rem] lg:block lg:max-h-0 lg:overflow-hidden lg:opacity-0 lg:transition-all lg:group-aria-selected:max-h-24 lg:group-aria-selected:opacity-100">{t.line}</span>
            </button>
          ))}
        </div>
        <p className="mt-3 max-w-[54ch] lg:hidden" aria-live="polite">{tab.line}</p>
      </div>

      <figure className="mx-auto w-full max-w-[19.5rem] lg:sticky lg:top-24">
        <div className="rounded-[2.6rem] bg-navy-900 p-2.5 shadow-[0_30px_70px_-30px_rgb(11_43_91/0.7)]">
          <div className="flex h-[35rem] flex-col overflow-hidden rounded-[2.1rem] bg-frost text-navy">
            <div className="flex items-center justify-between px-6 pb-1 pt-3 text-xs font-semibold" aria-hidden="true">
              <span>9:41</span><span className="h-5 w-20 rounded-full bg-navy-900" /><span>4G</span>
            </div>
            <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${tab.id}`} key={tab.id}
              className="min-h-0 flex-1 overflow-hidden px-4 pb-3 pt-2 motion-safe:animate-[rf-screen_220ms_ease-out]">
              <tab.screen />
            </div>
            <PhoneNav current={tab.nav} />
          </div>
        </div>
        <figcaption><Sample /></figcaption>
      </figure>
    </div>
  );
}

function PhoneNav({ current }: { current: Nav }) {
  const items: { id: Nav; label: string; icon: typeof Home }[] = [
    { id: "today", label: "Today", icon: Home },
    { id: "leads", label: "Leads", icon: Users },
    { id: "visits", label: "Visits", icon: MapPin },
    { id: "units", label: "Units", icon: Building2 },
  ];
  return (
    <div className="grid grid-cols-4 border-t border-line bg-white px-2 pb-3 pt-2" aria-hidden="true">
      {items.map((it) => (
        <span key={it.id} className={`flex flex-col items-center gap-0.5 text-[0.65rem] font-semibold ${it.id === current ? "text-royal-700" : "text-[#7b8aa0]"}`}>
          <it.icon className="size-[1.1rem]" />{it.label}
        </span>
      ))}
    </div>
  );
}

const Btn = ({ tone, icon: Icon, children }: { tone: "royal" | "emerald" | "quiet"; icon?: typeof Phone; children: ReactNode }) => (
  <span className={`flex items-center justify-center gap-1 rounded-md px-2.5 py-1.5 text-[0.72rem] font-semibold ${tone === "royal" ? "bg-royal text-white" : tone === "emerald" ? "bg-emerald text-navy-900" : "bg-white text-navy ring-1 ring-line"}`}>
    {Icon && <Icon className="size-3" aria-hidden="true" />}{children}
  </span>
);

const Card = ({ children, highlight }: { children: ReactNode; highlight?: boolean }) => (
  <div className={`rounded-xl bg-white p-3 ring-1 ${highlight ? "ring-royal/40" : "ring-line"}`}>{children}</div>
);

const Head = ({ over, title, aside }: { over: string; title: string; aside?: string }) => (
  <div className="mb-3">
    <p className="text-xs font-medium text-[#33445c]">{over}</p>
    <div className="flex items-baseline justify-between"><p className="font-display text-2xl font-bold tracking-tight">{title}</p>{aside && <p className="text-xs font-semibold text-royal-700">{aside}</p>}</div>
  </div>
);

function Today() {
  const tasks = [
    { when: "11:00 AM", what: "Site visit with Rahul Sharma", note: "Lakeview Heights, Flat A-304. Cab booked.", icon: Car, call: true, chat: true },
    { when: "Due now", what: "Send Plot 16 cost sheet", note: "Priya Reddy, Green Valley", icon: FileText, chat: true, urgent: true },
    { when: "12:30 PM", what: "Call back Anand K.", note: "Asked about home loan options", icon: Phone, call: true },
    { when: "4:30 PM", what: "Follow up on Villa 12", note: "Meena Rao, Palm Meadows", icon: MessageCircle, call: true, chat: true },
  ];
  return (
    <>
      <Head over="Tuesday" title="Today" aside="4 tasks" />
      <ul className="space-y-2.5">
        {tasks.map((t) => (
          <li key={t.what}><Card highlight={t.urgent}>
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-ice text-royal-700"><t.icon className="size-3.5" aria-hidden="true" /></span>
              <div className="min-w-0">
                <p className={`text-[0.7rem] font-semibold ${t.urgent ? "text-royal-700" : "text-[#33445c]"}`}>{t.when}</p>
                <p className="text-[0.85rem] font-semibold leading-tight">{t.what}</p>
                <p className="mt-0.5 text-[0.72rem] leading-snug text-[#33445c]">{t.note}</p>
              </div>
            </div>
            <div className="mt-2 flex gap-2 pl-[2.4rem]">
              {t.call && <Btn tone="royal" icon={Phone}>Call</Btn>}
              {t.chat && <Btn tone="emerald" icon={MessageCircle}>WhatsApp</Btn>}
            </div>
          </Card></li>
        ))}
      </ul>
    </>
  );
}

function NewLead() {
  return (
    <>
      <div className="mb-3 flex items-start gap-2.5 rounded-xl bg-navy p-3 text-white">
        <Bell className="mt-0.5 size-4 shrink-0 text-emerald" aria-hidden="true" />
        <div><p className="text-[0.8rem] font-semibold">New lead assigned to you</p><p className="text-[0.7rem] text-[#c9d7ea]">From Meta Ads · just now</p></div>
      </div>
      <Card highlight>
        <p className="font-display text-xl font-bold tracking-tight">Karthik Reddy</p>
        <p className="text-[0.75rem] text-[#33445c]">+91 98xxx xx214 · Kondapur</p>
        <dl className="mt-3 grid grid-cols-2 gap-2 text-[0.72rem]">
          {[["Project", "Lakeview Heights"], ["Looking for", "3 BHK"], ["Budget", "₹1.1–1.3 Cr"], ["Source", "Instagram ad"]].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-frost px-2 py-1.5"><dt className="text-[#55657d]">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
        </dl>
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-ice px-2 py-1.5 text-[0.72rem] font-semibold text-royal-700"><Timer className="size-3.5" aria-hidden="true" />Call within 5 minutes: buyers cool off fast</p>
        <div className="mt-3 grid grid-cols-2 gap-2"><Btn tone="royal" icon={Phone}>Call now</Btn><Btn tone="emerald" icon={MessageCircle}>WhatsApp</Btn></div>
      </Card>
      <p className="mt-3 text-center text-[0.7rem] text-[#55657d]">Routed by project and budget. No one picks leads by hand.</p>
    </>
  );
}

function AfterCall() {
  const outcomes = ["Interested", "Call back", "Not reachable", "Not interested"];
  return (
    <>
      <Head over="Call ended · 4 min 12 s" title="Karthik Reddy" />
      <Card>
        <p className="text-[0.75rem] font-semibold">How did it go?</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {outcomes.map((o, i) => (
            <span key={o} className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.72rem] font-semibold ${i === 0 ? "bg-emerald text-navy-900" : "bg-frost text-[#33445c] ring-1 ring-line"}`}>{i === 0 && <Check className="size-3" aria-hidden="true" />}{o}</span>
          ))}
        </div>
        <p className="mt-4 text-[0.75rem] font-semibold">Next step</p>
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-ice px-2.5 py-2 text-[0.75rem] font-semibold text-royal-700"><MapPin className="size-3.5" aria-hidden="true" />Site visit · Sat, 11:00 AM</div>
        <p className="mt-4 text-[0.75rem] font-semibold">Note</p>
        <p className="mt-1 rounded-lg bg-frost px-2.5 py-2 text-[0.72rem] text-[#33445c]">Wants east facing, floor 8 or above. Wife joins the visit.</p>
      </Card>
      <div className="mt-3"><Btn tone="royal" icon={Check}>Save to lead</Btn></div>
      <p className="mt-3 flex items-center justify-center gap-1 text-[0.7rem] text-[#55657d]"><ClipboardList className="size-3" aria-hidden="true" />Manager&apos;s dashboard updates at once</p>
    </>
  );
}

function SiteVisit() {
  const days = [["Sat", "3"], ["Sun", "4"], ["Mon", "5"]];
  return (
    <>
      <Head over="Book a visit" title="Lakeview Heights" />
      <Card>
        <p className="text-[0.75rem] font-semibold">Day</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {days.map(([d, n], i) => (
            <span key={d} className={`rounded-lg py-1.5 text-center text-[0.72rem] font-semibold ${i === 0 ? "bg-navy text-white" : "bg-frost ring-1 ring-line"}`}>{d}<span className="block font-display text-base">{n}</span></span>
          ))}
        </div>
        <p className="mt-3 text-[0.75rem] font-semibold">Time</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center text-[0.72rem] font-semibold">
          {["10:00", "11:00", "4:30"].map((t, i) => <span key={t} className={`rounded-lg py-1.5 ${i === 1 ? "bg-navy text-white" : "bg-frost ring-1 ring-line"}`}>{t}</span>)}
        </div>
        <div className="mt-3 flex items-center justify-between rounded-lg bg-frost px-2.5 py-2 text-[0.75rem]">
          <span className="flex items-center gap-1.5 font-semibold"><Car className="size-3.5 text-royal-700" aria-hidden="true" />Send a cab</span>
          <span className="relative h-5 w-9 rounded-full bg-emerald" aria-hidden="true"><span className="absolute right-0.5 top-0.5 size-4 rounded-full bg-white" /></span>
        </div>
        <p className="mt-1.5 text-[0.7rem] text-[#55657d]">Pickup: Kondapur, 10:20 AM</p>
      </Card>
      <div className="mt-3 rounded-xl bg-[#e7f8f1] p-3 text-[0.72rem] ring-1 ring-emerald/40">
        <p className="flex items-center gap-1.5 font-semibold text-emerald-700"><Check className="size-3.5" aria-hidden="true" />Confirmation sent on WhatsApp</p>
        <p className="mt-0.5 text-[#33445c]">Karthik gets the location pin and a reminder the evening before.</p>
      </div>
    </>
  );
}

function HoldUnit() {
  return (
    <>
      <Head over="Lakeview Heights · Tower A" title="Flat A-804" aside="Available" />
      <Card highlight>
        <dl className="grid grid-cols-2 gap-2 text-[0.72rem]">
          {[["Type", "3 BHK"], ["Facing", "East"], ["Area", "1,640 sq ft"], ["Price", "₹1.24 Cr"]].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-frost px-2 py-1.5"><dt className="text-[#55657d]">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
        </dl>
        <div className="mt-3"><Btn tone="royal" icon={Timer}>Hold for 48 hours</Btn></div>
      </Card>
      <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-line">
        <p className="flex items-center gap-1.5 text-[0.75rem] font-semibold"><IndianRupee className="size-3.5 text-royal-700" aria-hidden="true" />Token link for ₹1,00,000</p>
        <p className="mt-0.5 text-[0.7rem] text-[#33445c]">Sent to Karthik on WhatsApp by Razorpay.</p>
        <div className="mt-2"><Btn tone="emerald" icon={MessageCircle}>Send token link</Btn></div>
      </div>
      <p className="mt-3 rounded-lg bg-ice px-2.5 py-2 text-center text-[0.7rem] font-semibold text-royal-700">Locked for every rep the same second. No double booking.</p>
    </>
  );
}
