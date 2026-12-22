# Website lead capture

Three ways a visitor's details reach sales. All three end in `src/lib/leads.ts → deliver()`, which posts the lead as JSON to
`LEAD_WEBHOOK_URL` (your CRM or FastAPI backend) and, if that is not set or fails, emails it through Resend (`RESEND_API_KEY`).
With neither set, the routes answer 503 and the visitor is shown sales@realfunnel.org instead.

| Way | Route | `source` in the lead |
|---|---|---|
| Demo form on /contact-quote | `POST /api/lead` | `website` |
| Google One Tap | `POST /api/leads/google-one-tap` | `google_one_tap` |
| WhatsApp card (bottom right) | `POST /api/leads/capture` | `website_whatsapp_card` |

## Visitor flow (`src/components/LeadCapture.tsx`)

1. **Google One Tap**, only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set. Loaded after the page is idle, tried once per browser session.
   `auto_select: false`, `cancel_on_tap_outside: true`, FedCM on. Google decides where it sits: top right on desktop, a bottom sheet on phones.
2. **WhatsApp card**, a small non-blocking card in the bottom-right corner (full width at the bottom on phones). It opens:
   - right after a One Tap sign-in, greeting the visitor by first name and asking only for the number; or
   - once per session after 18 seconds with the tab visible (paused while One Tap is open); or
   - when the visitor holds a unit or switches between Plots, Apartments and Villas (`window` event `rf:intent`).
3. Closing the card stores `rf-lead-closed` in sessionStorage, so it does not come back in that session.
   Sending a number stores `rf-lead-done` in localStorage, so it does not come back at all.
   It never opens on /contact-quote, /privacy-policy or /terms-of-service.

Phone numbers must be Indian mobiles: 10 digits starting with 6 to 9. `+91`, `91`, a leading `0`, spaces and dashes are accepted and stripped.
The same check (`src/lib/phone.ts`) runs in the browser and on the server.

## API contract

### `POST /api/leads/google-one-tap`

Request: `{ "credential": "<ID token from Google>", "page_url": "https://www.realfunnel.org/inventory" }`

The server verifies the token's signature against Google's public keys, the issuer, that the audience is our client ID,
that it has not expired and that the email is verified. It never trusts the browser's copy of the email.

| Status | Body |
|---|---|
| 200 | `{ "ok": true, "delivered": true, "first_name": "Ravi", "email": "ravi@example.com", "google_sub": "1043…" }` |
| 400 | `{ "error": "Invalid credential" }` (bad, expired or foreign token) or `"Email not verified"` |
| 503 | `{ "error": "Google sign-in is not set up" }` |

`delivered: false` means the lead could not be sent on; the visitor still sees the WhatsApp card.

### `POST /api/leads/capture`

Request:
```json
{ "phone": "98765 43210", "email": "", "name": "Ravi", "google_sub": "1043…", "trigger": "google_one_tap", "page_url": "https://www.realfunnel.org/" }
```
`trigger` is `google_one_tap`, `timer` or `intent`. `email`, `name` and `google_sub` are optional.

| Status | Body |
|---|---|
| 200 | `{ "ok": true }` |
| 400 | `{ "error": "Enter a 10-digit Indian mobile number" }` or `"Check the email address"` |
| 503 | `{ "error": "Delivery not available" }` |

### What your webhook receives

One JSON object per lead, all values strings:
```json
{
  "source": "website_whatsapp_card", "trigger": "google_one_tap",
  "phone": "+919876543210", "whatsapp": "+919876543210", "email": "ravi@example.com",
  "name": "Ravi", "google_sub": "1043…", "page_url": "https://www.realfunnel.org/", "timestamp": "2026-12-22T03:10:00.000Z"
}
```
A One Tap sign-in sends its own lead first (`source: "google_one_tap"`, with `name`, `email`, `google_sub`), so you get the email
even if the visitor never leaves a number. Match the two on `google_sub`. Respond with any 2xx status to accept.

## Setting up Google One Tap

1. Google Cloud console → APIs and services → OAuth consent screen: app name RealFunnel, support email, link to /privacy-policy.
2. Credentials → Create credentials → OAuth client ID → Web application.
   Authorised JavaScript origins: `https://www.realfunnel.org` and `https://realfunnel.org` (add `http://localhost:3001` for testing).
3. Vercel → realfunnel-website → Settings → Environment Variables: `NEXT_PUBLIC_GOOGLE_CLIENT_ID` = the client ID (it is public, not a secret). Redeploy.
