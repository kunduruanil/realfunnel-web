export type Venture = {
  id: number;
  name: string;
  location: string | null;
  rera_number: string | null;
  total_units: number;
  property_type: "plot" | "apartment" | "villa";
  base_rate: number;
  rate_unit: string;
  client_id: number | null;
  active: boolean;
  plots: { available: number; hold: number; sold: number; blocked: number };
  sales: {
    paused: boolean;
    reason: string | null;
    reason_label: string | null;
    paused_at: string | null;
    resume_at: string | null;
    note: string | null;
  };
  pricing: { min_rate: number | null; max_rate: number | null; avg_rate: number | null; available_value: number };
};

export type Unit = {
  id: number;
  venture_id: number;
  kind: "plot" | "apartment" | "villa";
  label: string;
  tower: string;
  floor: number | null;
  number: number;
  config: string | null;
  area_sqyd: number | null;
  area_sqft: number | null;
  area_label: string;
  facing: string;
  road_ft: number | null;
  status: "available" | "hold" | "sold" | "blocked";
  base_rate: number;
  rate_unit: string;
  price: number;
  block?: {
    reason: string | null;
    reason_label: string | null;
    note: string | null;
    release_at: string | null;
    blocked_at: string | null;
    blocked_by: number | null;
  } | null;
};

export type UnitAction = "block" | "release" | "delete";

export type UnitActionResult = {
  action: UnitAction;
  dry_run: boolean;
  done: { id: number; label: string }[];
  skipped: { id: number; label: string; why: string }[];
};

export type User = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  role: "admin" | "manager" | "sales_rep";
  active: boolean;
  venture_ids: number[];
  created_at: string;
};

export type Dashboard = {
  leads: { total: number; by_stage: Record<string, number>; by_source: Record<string, number> };
  plots: { total: number; by_status: Record<string, number>; sold_value: number };
  site_visits_upcoming: number;
  site_visits: { by_status: Record<string, number>; pickup: number; self_arrival: number; no_show_rate: number };
  holds: { pending_payment: number; paid: number };
  conversion_rate: number;
  leads_trend: { date: string; leads: number }[];
};

export type TeamRow = {
  user_id: number;
  name: string;
  role: string;
  leads: number;
  site_visit_booked: number;
  token_hold: number;
  closed: number;
  lost: number;
  visits_completed: number;
  holds_paid: number;
  conversion_rate: number;
};

export type Client = {
  id: number;
  name: string;
  venture_ids: number[];
  payment_account_configured: boolean;
  /** Client whose shared Razorpay account this one uses, when it has none of its own. Missing from older servers. */
  payment_account_shared_from?: string | null;
  storage_configured: boolean;
  created_at: string;
};

export type Connection = {
  id: number;
  source: string;
  name: string;
  external_ref: string | null;
  status: string;
  notes: string | null;
  created_at: string;
  /** `meta` / `instagram` / `google` / `whatsapp`: business login; `webhook`: posts to a secret address; `pull`: we download from the portal; `manual`: typed in; `managed`: RealFunnel connects it (status `pending` until the first lead). */
  provider?: "meta" | "instagram" | "google" | "whatsapp" | "webhook" | "pull" | "manual" | "managed";
  external_user?: string | null;
  connected_at?: string | null;
  last_sync_at?: string | null;
  last_lead_at?: string | null;
  last_error?: string | null;
};
export type Account = { id: number; connection_id: number; name: string; external_id: string | null; venture_id: number | null; active: boolean; created_at: string };
export type SourceSummary = { source: string; connections: number; accounts: number; leads_total: number; leads_30d: number; login_issue?: string | null; /** RealFunnel connects this source on request. */ managed?: boolean };

export type Rule = {
  id: number;
  name: string;
  priority: number;
  conditions: { sources: string[]; venture_ids: number[]; property_types: string[]; budget_min: number | null; budget_max: number | null };
  assign_to: number | null;
  team: number[];
  active: boolean;
};

export type AuditRow = { id: number; user_id: number | null; user_name?: string; action: string; entity: string; entity_id: number | null; detail: unknown; created_at: string };

export type Org = {
  id: number;
  name: string;
  slug: string;
  plan: string;
  status: "provisioning" | "active" | "suspended" | "failed";
  db_name: string | null;
  db_host: string | null;
  db_port: number | null;
  storage_ref: string | null;
  pool_size: number;
  max_overflow: number;
  max_connections: number;
  admin_name: string;
  admin_phone: string;
  error: string | null;
  created_at: string;
  updated_at: string;
};

export type Plan = { key: string; label: string; pool_size: number; max_overflow: number; max_connections: number };

/** A brochure, image, document or outside link of a venture (`/admin/ventures/{id}/documents`). */
export type VentureDoc = {
  id: number;
  venture_id: number;
  name: string;
  meta: string | null;
  kind: string;
  active: boolean;
  source: "upload" | "client_storage" | "link";
  url: string | null;
  content_type: string | null;
  size_bytes: number | null;
  uploaded_by: number | null;
  created_at: string;
  sent_count: number;
};

/** The builder's own driver for site-visit pickups (`/admin/drivers`). */
export type Driver = { id: number; venture_id: number | null; name: string; phone: string; active: boolean; created_at: string };

/** A cab owned by the builder (`/admin/vehicles`). */
export type Vehicle = { id: number; venture_id: number | null; registration: string; model: string | null; seats: number; active: boolean; created_at: string };
