"use client";

import { useState } from "react";
import { Users, TrendingUp, Building2, CalendarCheck } from "lucide-react";
import { Card, ErrorBox, PageHeader, Select, Spinner, Stat, Table, Td, Tabs, Badge } from "@/components/ui";
import { HBars, SplitBar, TrendBars } from "@/components/charts";
import { useApi } from "@/lib/api";
import { inrShort, num, pct, titleCase } from "@/lib/format";
import type { Dashboard, TeamRow, Venture } from "@/lib/types";

const STAGE_ORDER = ["new", "contacted", "ai_qualified", "site_visit_booked", "site_visit_done", "token_hold", "closed", "lost"];

export default function DashboardPage() {
  const [venture, setVenture] = useState("");
  const [days, setDays] = useState("30");
  const [tab, setTab] = useState<"live" | "team">("live");
  const ventures = useApi<Venture[]>("admin", "/admin/ventures");
  const dash = useApi<Dashboard>("admin", "/admin/dashboard", { venture_id: venture, days });
  const team = useApi<TeamRow[]>("admin", "/admin/dashboard/team", { venture_id: venture });
  const d = dash.data;

  const stages = d ? Object.fromEntries(Object.entries(d.leads.by_stage).sort((a, b) => STAGE_ORDER.indexOf(a[0]) - STAGE_ORDER.indexOf(b[0])).map(([k, v]) => [titleCase(k), v])) : {};
  const trendTotal = d ? d.leads_trend.reduce((s, p) => s + p.leads, 0) : 0;

  return (
    <>
      <PageHeader
        module="Module 01 · Executive dashboard"
        title="Executive Metrics Dashboard"
        subtitle="Live funnel numbers from the mobile CRM: leads, site visits, holds and closures, by venture."
        actions={
          <>
            <Select value={venture} onChange={(e) => setVenture(e.target.value)} className="w-56" aria-label="Venture">
              <option value="">All ventures</option>
              {ventures.data?.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </Select>
            <Select value={days} onChange={(e) => setDays(e.target.value)} className="w-36" aria-label="Period">
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </Select>
          </>
        }
      />
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: "live", label: "Live KPIs" },
          { value: "team", label: "Sales team leaderboard" },
        ]}
      />
      <ErrorBox error={dash.error} onRetry={dash.reload} />
      {!d && dash.loading && <Spinner />}
      {d && tab === "live" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Leads" value={num(d.leads.total)} hint={`${trendTotal} new in the last ${days} days`} icon={<Users className="size-4" />} />
            <Stat label="Conversion" value={pct(d.conversion_rate)} hint="Closed over all leads" tone="emerald" icon={<TrendingUp className="size-4" />} />
            <Stat
              label="Units sold"
              value={num(d.plots.by_status.sold || 0)}
              hint={`${inrShort(d.plots.sold_value)} sold value · ${d.plots.by_status.available || 0} available`}
              tone="navy"
              icon={<Building2 className="size-4" />}
            />
            <Stat
              label="Site visits upcoming"
              value={num(d.site_visits_upcoming)}
              hint={`No-show rate ${pct(d.site_visits.no_show_rate)} · ${d.site_visits.pickup} pickups`}
              tone="amber"
              icon={<CalendarCheck className="size-4" />}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <Card title={`New leads per day (last ${days} days)`} actions={<Badge tone="green">Live</Badge>}>
              <TrendBars points={d.leads_trend} />
            </Card>
            <Card title="Leads by source">
              <HBars data={d.leads.by_source} />
            </Card>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <Card title="Pipeline by stage">
              <HBars data={stages} color="#0b2b5b" />
            </Card>
            <Card title="Inventory">
              <SplitBar
                parts={[
                  { label: "Available", value: d.plots.by_status.available || 0, color: "#10b981" },
                  { label: "On hold", value: d.plots.by_status.hold || 0, color: "#f59e0b" },
                  { label: "Sold", value: d.plots.by_status.sold || 0, color: "#0b2b5b" },
                ]}
              />
              <p className="mt-4 text-sm text-muted">
                {num(d.plots.total)} units · sold value <b className="text-navy">{inrShort(d.plots.sold_value)}</b>
              </p>
            </Card>
            <Card title="Token holds">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-amber-50 p-4">
                  <p className="text-xs font-semibold text-amber-700">Awaiting payment</p>
                  <p className="tabular mt-1 text-2xl font-bold text-navy">{d.holds.pending_payment}</p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-4">
                  <p className="text-xs font-semibold text-emerald-700">Paid</p>
                  <p className="tabular mt-1 text-2xl font-bold text-navy">{d.holds.paid}</p>
                </div>
              </div>
              <p className="mt-4 text-sm text-muted">
                Visits: {Object.entries(d.site_visits.by_status).map(([k, v]) => `${titleCase(k)} ${v}`).join(" · ") || "none yet"}
              </p>
            </Card>
          </div>
        </div>
      )}
      {tab === "team" && (
        <Card title="Sales team leaderboard" pad={false} actions={<span className="text-xs text-muted">Ranked by closed, then paid holds, then leads</span>}>
          <ErrorBox error={team.error} />
          {team.loading && !team.data ? (
            <Spinner />
          ) : (
            <Table head={["#", "Rep", "Leads", "Visit booked", "Token hold", "Closed", "Lost", "Visits done", "Holds paid", "Conversion"]}>
              {team.data?.map((r, i) => (
                <tr key={r.user_id} className="hover:bg-slate-50">
                  <Td className="text-muted">{i + 1}</Td>
                  <Td>
                    <p className="font-semibold text-navy">{r.name}</p>
                    <p className="text-xs text-muted">{titleCase(r.role)}</p>
                  </Td>
                  <Td className="tabular">{r.leads}</Td>
                  <Td className="tabular">{r.site_visit_booked}</Td>
                  <Td className="tabular">{r.token_hold}</Td>
                  <Td className="tabular font-semibold text-emerald-700">{r.closed}</Td>
                  <Td className="tabular">{r.lost}</Td>
                  <Td className="tabular">{r.visits_completed}</Td>
                  <Td className="tabular">{r.holds_paid}</Td>
                  <Td className="tabular">{pct(r.conversion_rate)}</Td>
                </tr>
              ))}
            </Table>
          )}
          {team.data?.length === 0 && <p className="p-6 text-center text-sm text-muted">No active reps or managers yet.</p>}
        </Card>
      )}
    </>
  );
}
