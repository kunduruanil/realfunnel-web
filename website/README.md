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

- `/ai-assistant`: talking avatar (voice in and out). See **Voice avatar** below.

A new page needs its folder in `src/app` and its path in `PATHS`. A new blog post also goes in `POSTS`.

## Settings (Vercel → realfunnel-website → Environment Variables)

See `.env.example`. Without `RESEND_API_KEY` or `LEAD_WEBHOOK_URL` the demo form offers the visitor a ready-written email to sales@realfunnel.org.
`NEXT_PUBLIC_*` values need a redeploy.

## Rules for the text

- Only claim what the product does today. Planned: collections, invoicing. Not offered: Uber/Ola booking, power dialer, e-signatures, SOC 2 certificate.
- Sample names and numbers are labelled as samples. No invented customers or reviews.
- Competitor facts carry a source and a date. Check them again every few months.
- Pages on `*.vercel.app` send `noindex`, so only www.realfunnel.org can appear in Google.

## Voice avatar (/ai-assistant)

Everything visual and audible runs in the visitor's browser; the server only streams text from Amazon Bedrock.

| Part | What it uses | Where |
|---|---|---|
| Avatar and lip-sync | TalkingHead 1.8 (MIT) on three.js | `src/components/avatar/AvatarChat.tsx` |
| Avatar model | MPFB avatar, CC0, compressed to 3 MB | `public/avatars/mpfb.glb` |
| Speech to text | Browser SpeechRecognition (Chrome, Edge, Safari); text box elsewhere | `AvatarChat.tsx` |
| Text to speech | Browser voice (en-IN first); optional Kokoro-82M neural voice on WebGPU, loaded from jsDelivr and Hugging Face only when switched on | `src/lib/avatar/voices.ts` |
| Answers | Bedrock ConverseStream, streamed as Server-Sent Events | `src/app/api/avatar-chat/route.ts`, `src/lib/ai/bedrock.ts` |
| What the assistant knows | Voice system prompt with product facts | `src/lib/ai/avatar-prompt.ts` |
| Retrieval (off) | Stub behind `ENABLE_BEDROCK_RAG` | `src/lib/ai/rag.ts` |

Sentences are spoken as soon as each one is complete. The microphone or Stop button interrupts at once (speech, queued sentences and
the pending answer). Speaking over the avatar doesn't interrupt it, because the browser's microphone would also hear the avatar.

**Models** are tried in order until one answers: `BEDROCK_PRIMARY_MODEL_ID` → `BEDROCK_FAST_FALLBACK_MODEL_ID` → `BEDROCK_SMART_FALLBACK_MODEL_ID`.
Long or analytical questions start with the smart model. Nova 2 Lite runs with extended thinking off.

**Settings** (server-side only, see `.env.example`): `AWS_REGION`, `AWS_BEARER_TOKEN_BEDROCK`, the three model IDs, `BEDROCK_TRANSPORT`, `ENABLE_BEDROCK_RAG`.
Without a token the page still loads and says the assistant isn't set up.

**Smoke test:** put the key in `website/.env.local` (git ignores it), then `npm run test:bedrock`. It never prints the token, and it reports which
model IDs work, including whether a model needs an `au.`, `apac.` or `global.` prefix in ap-southeast-2.

**Your own avatar:** export a GLB with the ARKit and Oculus viseme blend shapes and a Mixamo-compatible skeleton (Avaturn type 2, or Blender with MPFB2),
compress it with `npx gltf-transform optimize in.glb out.glb --compress meshopt --texture-compress webp --texture-size 1024 --simplify false`,
save it in `public/avatars/`, and set `NEXT_PUBLIC_AVATAR_URL=/avatars/<name>.glb` (plus `NEXT_PUBLIC_AVATAR_BODY=M` for a male body) in Vercel, then redeploy.
No code change. The current avatar is the CC0 MPFB model recoloured by `scripts/avatar/restyle-mpfb.mjs` (dark hair, Indian skin tone, navy top).

**Voice:** speech recognition listens in Indian English (`en-IN`). The browser voice picks the best Indian English voice on the device
(Edge on Windows has natural ones such as Neerja; Android and Chrome usually have one too), and visitors can choose another from the
Voice menu. The Kokoro natural voice has no Indian accent, so it is labelled as a US voice and stays optional.

**Cost and abuse:** replies are capped at about 260 tokens, questions at 600 characters, history at 12 turns, and each visitor IP at
30 questions per 10 minutes per server instance. For a hard cap, add a budget alarm in AWS.
