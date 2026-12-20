"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

export type Area = "admin" | "platform";

/** Where each area keeps its login. Platform uses sessionStorage, so closing the tab means a new email code. */
const KEYS = {
  admin: { token: "rf.admin.token", user: "rf.admin.user", org: "rf.admin.org" },
  platform: { token: "rf.platform.token", user: "rf.platform.user", org: "" },
} as const;

function store(area: Area): Storage | null {
  if (typeof window === "undefined") return null;
  return area === "admin" ? window.localStorage : window.sessionStorage;
}

export type Session<U = Record<string, unknown>> = { token: string; user: U; org: string };

export function getSession<U = Record<string, unknown>>(area: Area): Session<U> | null {
  const s = store(area);
  if (!s) return null;
  try {
    const token = s.getItem(KEYS[area].token);
    if (!token) return null;
    const user = JSON.parse(s.getItem(KEYS[area].user) || "{}") as U;
    const org = KEYS[area].org ? s.getItem(KEYS[area].org) || "" : "";
    return { token, user, org };
  } catch {
    return null;
  }
}

/** Fired on `window` whenever this tab saves or clears a login, so on-screen copies (the header) update at once. */
const SESSION_EVENT = "rf:session";

function announce(area: Area): void {
  window.dispatchEvent(new CustomEvent(SESSION_EVENT, { detail: area }));
}

const snapshots: Partial<Record<Area, { raw: string; value: Session | null }>> = {};

/** The stored login as one stable object: the same object until the stored values change (React needs that). */
function snapshot(area: Area): Session | null {
  const s = store(area);
  const raw = s ? Object.values(KEYS[area]).map((k) => (k ? s.getItem(k) ?? "" : "")).join("\u0000") : "";
  const hit = snapshots[area];
  if (hit && hit.raw === raw) return hit.value;
  const value = getSession(area);
  snapshots[area] = { raw, value };
  return value;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(SESSION_EVENT, onChange);
  window.addEventListener("storage", onChange); // a login or logout in another tab
  return () => {
    window.removeEventListener(SESSION_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** The current login, kept up to date: a profile save, a logout, or another admin logging in (in this or another tab). */
export function useSession<U = Record<string, unknown>>(area: Area): Session<U> | null {
  return useSyncExternalStore(subscribe, () => snapshot(area), () => null) as Session<U> | null;
}

export function saveSession(area: Area, token: string, user: unknown, org = ""): void {
  const s = store(area);
  if (!s) return;
  s.setItem(KEYS[area].token, token);
  s.setItem(KEYS[area].user, JSON.stringify(user ?? {}));
  if (KEYS[area].org) {
    if (org) s.setItem(KEYS[area].org, org);
    else s.removeItem(KEYS[area].org);
  }
  announce(area);
}

export function clearSession(area: Area): void {
  const s = store(area);
  if (!s) return;
  Object.values(KEYS[area]).forEach((k) => k && s.removeItem(k));
  announce(area);
}

export class ApiError extends Error {
  status: number;
  /** The parsed error body, for answers that carry more than a message (the login's company choice). */
  body: unknown;
  constructor(status: number, message: string, body: unknown = null) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

/** Turn a FastAPI error body into one readable line. */
function detailOf(body: unknown, status: number): string {
  if (body && typeof body === "object" && "detail" in body) {
    const d = (body as { detail: unknown }).detail;
    if (typeof d === "string") return d;
    if (Array.isArray(d))
      return d
        .map((e: { loc?: unknown[]; msg?: string }) => {
          const where = (e.loc || []).filter((x) => x !== "body").join(".");
          return where ? `${where}: ${e.msg}` : e.msg;
        })
        .join("; ");
  }
  return `Request failed (${status})`;
}

type Opts = {
  method?: string;
  body?: unknown;
  form?: FormData;
  query?: Record<string, string | number | boolean | null | undefined>;
  auth?: boolean;
  org?: string;
};

/** Call an API through this site's proxy. On 401 the login is cleared and the user is sent to the login page. */
export async function api<T = unknown>(area: Area, path: string, opts: Opts = {}): Promise<T> {
  const session = getSession(area);
  const headers: Record<string, string> = {};
  if (opts.auth !== false && session) headers.Authorization = `Bearer ${session.token}`;
  const org = opts.org ?? session?.org;
  if (area === "admin" && org) headers["X-Org"] = org;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const qs = new URLSearchParams();
  Object.entries(opts.query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
  });
  const url = `/api/${area}${path}${qs.size ? `?${qs}` : ""}`;
  const res = await fetch(url, { method: opts.method || (body ? "POST" : "GET"), headers, body, cache: "no-store" });
  if (res.status === 204) return null as T;
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    if (res.status === 401 && opts.auth !== false && session) {
      clearSession(area);
      // Outside React (no router here); a full load also drops any state of the old session.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/${area}/login?expired=1`);
    }
    throw new ApiError(res.status, detailOf(data, res.status), data);
  }
  return data as T;
}

/** Load data for a page. `path` null means "not yet" (for example waiting on another value). Earlier data stays
 * visible while a new filter loads. */
export function useApi<T>(area: Area, path: string | null, query?: Opts["query"]) {
  const qs = JSON.stringify(query || {});
  const key = path ? `${path}?${qs}` : null;
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<{ for: string | null; data: T | null; error: string | null }>({ for: null, data: null, error: null });
  const want = key ? `${key}#${tick}` : null;

  useEffect(() => {
    if (!key || !path) return;
    let live = true;
    const tag = `${key}#${tick}`;
    api<T>(area, path, { query: JSON.parse(qs) })
      .then((d) => live && setState({ for: tag, data: d, error: null }))
      .catch((e) => live && setState((s) => ({ for: tag, data: s.data, error: e instanceof Error ? e.message : String(e) })));
    return () => {
      live = false;
    };
  }, [area, path, qs, key, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((d: T | null) => setState((s) => ({ ...s, data: d })), []);
  return { data: state.data, error: state.error, loading: !!want && state.for !== want, reload, setData };
}
