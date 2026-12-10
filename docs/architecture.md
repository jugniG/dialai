# Architecture decisions

Recorded here because PLAN.md asks for them. Each entry names the decision, the
reason, and what was checked against the vendor docs.

## Two processes, one VM

`apps/web` runs as a single Nitro `node-server` process. OpenCode runs beside it
as a private container. They share `/data/sites` and talk over HTTP in both
directions.

Why not one process: OpenCode's shell tools would inherit every secret in the web
process environment. Keeping it separate means a prompt injection can, at worst,
damage one site folder.

Why not serverless: the call WebSocket, the in-memory call sessions, the waiting
lists and the event subscribers all need one long-lived process.

## Voice transport: raw Conversation Relay first, Agent Connect memory second

Decision: implement the Conversation Relay WebSocket protocol directly in the
Nitro WebSocket route, then call Twilio Agent Connect's Conversation Memory API
for cross-call context.

Why: TAC's quickstart owns its own server. Mounting it inside our route, while
keeping our own tool calls, unsolicited speech and SMS in the same conversation,
is unverified. The relay protocol is small (setup, prompt, interrupt, dtmf,
error in; text, play, end out) and keeps the call in our process. If the TAC SDK
turns out to mount cleanly and covers those features, it replaces the relay
handler rather than the other way around.

Verified against the Twilio docs: Conversation Relay provides STT and TTS, not
the language model. STT is Deepgram (`nova-3-general` by default). TTS providers
are ElevenLabs (default), Google and Amazon Polly, selected with `ttsProvider`
and `voice`. ElevenLabs v4 is the recommended low-latency voice.

## Models: Groq for voice, OpenRouter for the builder

The voice agent calls Groq's OpenAI-compatible API (`gpt-oss-120b`) because
time-to-first-token is the scored metric; Groq's free tier is the fastest free
option. Groq is an inference provider, not xAI's Grok model.

The builder model is reached through OpenRouter. That key lives only in the
OpenCode container, never in `apps/web`, and OpenRouter lets the model be swapped
by config without touching our code.

Free-tier caveat: Groq's published free limits (30 RPM / 1,000 RPD, dropping to
10 RPM / 100 RPD on 14 December 2026) do not survive five concurrent demo calls.
Budget a small paid balance for judging week.

## Production sites are served from the VM, not Vercel

Decision: finished landing pages are static files and finished web apps are
built output, both served behind Caddy at `<slug>.<domain>`. No Vercel deploy in
the core flow.

Why: a Vercel build takes minutes and needs the Vercel API key inside the web
process; the demo needs "it's live" seconds after payment, during a call. Caddy
gives us TLS, wildcard subdomains and instant activation with no extra vendor.
Custom domains on a caller's existing domain stay a DNS-instructions text
message. Vercel can still be added later as an optional deploy target.

## Preview web apps are host-based, not path-based

`<siteId>.preview.<domain>` instead of `preview.<domain>/<siteId>/`.

Why: each preview web app is a Vite dev server. Vite's base path and HMR socket
fight path prefixes; a subdomain removes the problem and matches how the site is
finally served.

## Dodo: one pay-what-you-want product per purpose

Verified in the Checkout Sessions docs: `product_cart[].amount` is accepted when
pay-what-you-want is enabled on the product, in the currency's lowest
denomination, and only for one-time payments. So one product per purpose is
enough:

- `DODO_SERVICE_FEE_PRODUCT_ID` — our fee, amount chosen by the server from the
  site kind.
- `DODO_ORDER_PRODUCT_ID` — a generated app's cart, amount computed server-side
  from `products.json`. The line item is the total, with the item list in
  metadata.

Webhooks follow the Standard Webhooks spec: `webhook-id`,
`webhook-timestamp`, `webhook-signature`; the SDK verifies with
`client.webhooks.unwrap(rawBody, headers)` and must receive the raw body.
Fulfilment listens for `payment.succeeded` and uses `webhook-id` for
idempotency.

## Postgres

One Postgres database holds sites, payments, orders and deployments, in the
schema named by `?schema=` in `DATABASE_URL` (currently `dialsite`). The schema
is declared with `pgSchema()` so drizzle-kit qualifies every table and foreign
key; the same parameter is applied as the session `search_path` for raw SQL.

Supabase's pooler serves a certificate signed by its own CA, which Node does not
trust, so the URL uses `sslmode=no-verify`: still TLS, but the certificate is not
pinned. On the deployment VM, switch to `sslmode=verify-full` and mount
Supabase's CA instead.

Why not SQLite: the plan assumed one disk, but Postgres costs nothing extra on a
single VM and keeps the option to move the database off the box without a
rewrite. Drizzle's `node-postgres` driver is the same query API either way.

## pnpm workspaces, no Turborepo

The plan named Turborepo. With one runnable app and two libraries, a task graph
adds configuration without saving time. pnpm workspaces plus root scripts keep
the same commands (`pnpm dev`, `pnpm typecheck`) and one lockfile.

## Call sessions and the bridge are in memory

One instance of `apps/web` only. A restart drops live calls and queued builder
notes; site state survives because it lives in the folder, git history and
SQLite. This is acceptable for the demo window and keeps the bridge simple.

## Open items

- Nitro WebSocket handler location and config for the installed TanStack Start
  version.
- OpenCode `serve` port, auth, SDK method names and event stream shape.
- Builder plugin custom-tool API.
- OpenCode permission syntax for the deny-by-default config.
