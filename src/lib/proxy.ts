/**
 * Server-side proxy from this site to the RealFunnel APIs.
 *
 * The browser calls `/api/admin/...` and `/api/platform/...` on this site; these handlers forward the request to
 * `ADMIN_API_URL` and `PLATFORM_API_URL` (read at request time, so changing them in Vercel needs no rebuild).
 * This avoids CORS and lets an https site talk to an http API server.
 */
const HOP_BY_HOP = new Set([
  "connection",
  "keep-alive",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
  "accept-encoding",
]);

export async function forward(
  request: Request,
  baseEnv: "ADMIN_API_URL" | "PLATFORM_API_URL",
  path: string[],
): Promise<Response> {
  const base = process.env[baseEnv];
  if (!base) {
    return Response.json(
      { detail: `${baseEnv} is not set on the web server` },
      { status: 503 },
    );
  }
  const incoming = new URL(request.url);
  const target = `${base.replace(/\/$/, "")}/${path.map(encodeURIComponent).join("/")}${incoming.search}`;
  const headers = new Headers();
  request.headers.forEach((value, key) => {
    if (!HOP_BY_HOP.has(key.toLowerCase())) headers.set(key, value);
  });
  const hasBody = !["GET", "HEAD"].includes(request.method);
  try {
    const res = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(60_000),
    });
    const out = new Headers();
    res.headers.forEach((value, key) => {
      if (!HOP_BY_HOP.has(key.toLowerCase()) && key.toLowerCase() !== "content-encoding") out.set(key, value);
    });
    return new Response(res.body, { status: res.status, headers: out });
  } catch (err) {
    const name = err instanceof Error ? err.name : "Error";
    return Response.json(
      { detail: `Cannot reach the API (${name}). Check that it is running and ${baseEnv} is right.` },
      { status: 502 },
    );
  }
}
