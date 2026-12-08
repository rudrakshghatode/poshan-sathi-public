# PoshanSathi

PoshanSathi is an educational nutrition-awareness prototype. Its self-reflection check-in and optional bilingual Gemini assistant do not diagnose, estimate medical risk, prescribe treatment, or replace professional care.

## Run locally

Requires Node.js 20 or newer. The app uses Node's built-in HTTP server and `fetch`; no package installation is required.

In PowerShell, set the API key in the server process environment and start the app:

```powershell
$env:GEMINI_API_KEY = "<your Gemini API key>"
npm start
```

Open `http://127.0.0.1:3000`. If `GEMINI_API_KEY` is absent, the page still loads and the assistant reports **Requires configuration**; the API responds with an explicit configuration error. The key must be obtained and set locally by the operator. Do not send it in chat, add it to `supabase-config.js`, or commit it. The server binds to loopback by default. The API does not authenticate users; the browser's Supabase sign-in UI is not backend access control. Do not expose the server directly to the internet. In a container, set `HOST=0.0.0.0` only behind a trusted HTTPS reverse proxy that enforces access control and client-aware rate limiting.

Run the credential-free tests with `npm test`.

## Configure Supabase Auth

1. Create a Supabase project and enable the email provider under Authentication.
2. In the Supabase dashboard, set the Site URL to the app's local or deployed origin and add that origin to the allowed redirect URLs.
3. Edit `supabase-config.js` and set `url` to the project's HTTPS URL and `publishableKey` to the project's Supabase publishable key. A legacy public `anon` key is also supported.
4. Reload the app. The account panel should show the Supabase connection status and allow sign-up, sign-in, and sign-out.

The configured browser key is public by design: anyone can inspect it. Use only a publishable key or legacy public anon key, never a service-role key, secret key, or other private credential. A public key is not an authorization boundary; protect any database access with correctly configured Row Level Security policies. This prototype does not connect nutrition check-in answers to Supabase or store them in the account.

The Supabase browser client persists its authentication session in the browser's local storage by default. Signing out clears that session; this does not remove or transmit check-in answers.

## Gemini nutrition-awareness assistant

The assistant supports English and Hindi and can explain the app's self-reported check-in prompts or offer cautious, general food-awareness information. It must not diagnose or classify disease, estimate a personal risk, assign scores, prescribe medicines or supplements, invent nutrient/WHO figures or citations, or replace a clinician. Concerning, child-growth, urgent, severe, or worsening situations are directed to qualified professional care.

The browser sends only the selected language and the assistant conversation to the same-origin `/api/assistant` endpoint; the check-in answers are not automatically included. The Node server sends that conversation to Google's Gemini Interactions API using `store: false`, and does not persist chat history. Google still processes the submitted text under its applicable data-handling terms, so avoid names, contact details, and sensitive personal health information. The API key is read only from `GEMINI_API_KEY` on the server and is never placed in browser code or returned by the status endpoint. The server validates message roles, language, per-message and total lengths, limits request size, applies a per-IP request limit, and times out upstream requests.

The server currently uses `gemini-4-hydrogen`. See the [Gemini Interactions API](https://ai.google.dev/gemini-api/docs/interactions-overview) and [model guide](https://ai.google.dev/gemini-api/docs/choosing-a-model) for current availability and provider terms.

## What is implemented

- Responsive overview, nutrition check-in, and introductory learning content.
- A four-question self-reflection with explicit unanswered-field handling and a supportive summary based only on the chosen answers.
- Accessible form controls, visible keyboard focus, and an announced results region.
- Optional Supabase email sign-up, sign-in, and sign-out using a browser-safe public client key; missing configuration and authentication errors are shown in the UI.
- A bilingual Gemini nutrition-awareness chat served by the Node backend; the assistant is disabled until `GEMINI_API_KEY` is configured.
- Nutrition check-in answers are processed in the browser and are not sent, stored, or retained after the page is closed or refreshed. Supabase handles account authentication data when configured.

## Not configured or intentionally omitted

- No machine-learning model, validated clinical screening instrument, or risk prediction is included.
- Growth charts and anthropometric calculations are omitted because no validated WHO reference dataset or measurement workflow is present.
- Gemini responses have not been verified against a configured API key or live project. AI output can be inaccurate and must not be used for clinical decisions.
- Supabase Auth requires a project URL, public client key, enabled email provider, allowed app origin, and network access. Authentication has not been verified end to end because no Supabase project credentials are configured.
- No local service directory, clinical recommendations database, validated nutrition references, persistent chat history, analytics, or fully localized Hindi interface is included.
- No clinical, security, or deployment validation has been performed. The check-in wording and workflow should be reviewed by qualified health professionals before any real-world use.

## Safety and privacy

This is an educational prototype, not a medical device or a substitute for advice from a qualified health professional. The check-in does not collect names or measurements. If Supabase is configured, account email and authentication data are handled by that Supabase project. Do not use this prototype to make diagnosis or treatment decisions. Urgent or worsening symptoms require prompt professional care.

## Validation

Run `npm test` with Node.js 20 or newer; these tests cover request validation, input mapping, response extraction, and the missing-key API behavior without contacting Google. Gemini response quality and live API calls have **not** been verified because no key is configured. Supabase sign-up, sign-in, sign-out, email confirmation, and session persistence have **not** been verified end to end. Mobile viewport, assistive-technology, clinical, and deployment validation remain unperformed.
