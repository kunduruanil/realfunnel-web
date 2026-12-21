@AGENTS.md

# RealFunnel Web: context for Claude Code

One Next.js 16 site (App Router, React 19, Tailwind 4) on Vercel with two consoles:

- `/admin/*`: Builder Admin over the Admin API (`ADMIN_API_URL`, port 8200). Phase-1 endpoints only (60).
- `/platform/*`: Platform console over the Platform API (`PLATFORM_API_URL`, port 8100). Email OTP for `sales@realfunnel.org` only.

Backend repo: `kunduruanil/realfunnel-crm-api`. When an API changes, update `src/lib/types.ts` and the screen that calls it.

The public website (www.realfunnel.org) is a second Next.js app in `website/`, with its own package.json and its own Vercel
project (`realfunnel-website`, root directory `website`). It shares no code with the consoles. See `website/README.md`.

## Conventions

- Browser code calls `api(area, path, opts)` / `useApi` from `src/lib/api.ts`; never call the APIs' hosts directly.
  The route handlers in `src/app/api/{admin,platform}/[...path]` proxy to the env URLs.
- Signed-in layouts render only in the browser (`use(browser())` in `components/Shell.tsx`), because tokens are in storage.
- Page files export only the page; shared pieces go in `src/components/`.
- UI kit: `src/components/ui.tsx` (Button, Card, Drawer, Field, Input, Select, Table, Tabs, Stat, Badge, toasts via `useAction`).
- Brand: navy `#0B2B5B`, royal `#2563EB`, emerald `#10B981`, ice `#E0F2FE`; Plus Jakarta Sans for headings, Inter for text.
- Before a commit: `npx tsc --noEmit`, `npm run lint`, `npm run build`.
