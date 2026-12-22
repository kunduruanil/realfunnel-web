# RealFunnel website (www.realfunnel.org)

Public marketing site. Next.js 16, React 19, Tailwind 4. Separate from the consoles in the repo root: own `package.json`, own Vercel project (`realfunnel-website`, root directory `website`).

```bash
cd website
npm install
npm run dev      # http://localhost:3001
npm run typecheck && npm run lint && npm run build
```

## Where things are

- `src/app/<page>/page.tsx`: one file per page, with its text, title and description (from the SEO keyword plan sheet).
- `src/lib/site.ts`: menu, footer, blog list, site address and the list of pages in the sitemap.
- `src/components/Inventory.tsx`: the clickable plots, apartments and villas (sample units in `src/lib/inventory-samples.ts`). `Chat.tsx`: the scripted WhatsApp sample.
- `public/downloads/`: the free cost sheet.

- `src/components/LeadCapture.tsx`: Google One Tap and the WhatsApp card. How it works and the API contract: `docs/LEADS.md`.
- `src/lib/proof.ts`: customer quotes for the home page. Empty until you have real ones with permission; the quote cards stay hidden until then.

A new page needs its folder in `src/app` and its path in `PATHS`. A new blog post also goes in `POSTS`.

## Settings (Vercel → realfunnel-website → Environment Variables)

See `.env.example`. Without `RESEND_API_KEY` or `LEAD_WEBHOOK_URL` the demo form offers the visitor a ready-written email to sales@realfunnel.org.
`NEXT_PUBLIC_*` values need a redeploy.

## Rules for the text

- Only claim what the product does today. Planned: collections, invoicing. Not offered: Uber/Ola booking, power dialer, e-signatures, SOC 2 certificate.
- Sample names and numbers are labelled as samples. No invented customers or reviews.
- Competitor facts carry a source and a date. Check them again every few months.
- Pages on `*.vercel.app` send `noindex`, so only www.realfunnel.org can appear in Google.
