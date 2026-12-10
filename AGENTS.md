CODEBASE OVERVIEW

"dialsite" — an AI software agency you can phone, built for the Twilio Voice AI Hackathon. `PLAN.md` is the product spec and the source of truth for behavior. Read it before starting any feature. Never edit `PLAN.md`.

pnpm workspace:
- `apps/web` — TanStack Start (Vite + React 19). The whole server: voice agent, builder bridge, pages, API routes, SQLite, integrations.
- `packages/shared` — zod contracts shared by the web app and the builder tools.
- `templates/` — builder rules (`AGENTS.md`) and the site templates it copies.
- `docs/` — architecture decisions.
- `infra/` — docker-compose and Caddy config for the VM.

TECH STACK

Framework: TanStack Start (Vite 8 + React 19), Nitro `node-server` build in production.
Router: TanStack Router, file-based at `apps/web/src/routes/`. Never edit `routeTree.gen.ts` by hand. Run `pnpm generate-routes` after adding or renaming routes.
Database: Postgres via `pg` + Drizzle (`drizzle-orm/node-postgres`). Schema at `apps/web/src/db/schema.ts`. Migrations live in `apps/web/drizzle/` and are committed.
Auth: none by design. Callers are identified by phone number; every page is a secret-token link. Do not reintroduce better-auth or sessions.
Payments: Dodo Payments, test mode only. Checkout sessions are created server-side.
UI: shadcn/ui style primitives in `apps/web/src/components/ui/` + Tailwind CSS v4. Icons: `react-icons/ri` or `lucide-react`.
Forms: react-hook-form + `@hookform/resolvers/zod`.
Validation: zod.

IMPORT ALIASES

`#/*` and `@/*` resolve to `apps/web/src/*`. Prefer `#/`.

PROJECT INVARIANTS (from PLAN.md — do not weaken)

1. Only `apps/web` holds secrets (Twilio, Dodo, LLM keys). The OpenCode container gets its model key and the internal web URL, nothing else.
2. The builder acts on the world only through the custom tools exposed to it. Guards are enforced in `apps/web`, never by prompts.
3. The caller hears one assistant. Nothing the caller hears or sees on `/s/$siteId` may mention OpenCode, a second agent, tools or file names.
4. Every preview keeps the prototype banner until the site is paid and finalized.
5. Validate all inbound webhooks (Twilio, Dodo) before acting on them.

AGENT CONVENTIONS

1. Routing: never create single dot-nested route files (`settings.dashboard.tsx`). Use flat directory-based routes (`routes/_protected/settings.tsx` style folders when grouping is needed).
2. Forms: more than 2 fields means react-hook-form with a zod resolver. Schema at the top of the file, type inferred with `z.infer`.
3. Env: import `env` from `#/env`. Never read `process.env` elsewhere.
4. UI: import primitives from `#/components/ui/*`.
5. Route files stay under ~500 lines. Past that, convert to a folder (`dashboard/index.tsx`) and extract page-specific components into `dashboard/-components/`.
6. Error handling: never swallow an error. Log with a short identifying prefix plus the stack (`[bridge] abort failed:`). Never show a bare "Internal server error" — surface the real reason or an actionable fallback. When an error is not obviously caused by your change, reproduce it in a throwaway script and read the real message before guessing.
7. Comments: only for non-obvious workarounds, bugs being worked around, security constraints, or why a non-obvious approach was chosen. Never restate the code.
8. Naming: name things for what they plainly are (`uploadToken`, `siteStatus`, `lastToolCall`), never `data`, `info`, `temp`, `value`. Before storing a field, check whether it can be derived; prefer deriving.
9. Server code belongs in `apps/web/src/server/<area>/` (`voice`, `bridge`, `projects`, `events`, `integrations`). Route files wire HTTP to those modules; they do not contain business logic.

COMMANDS — ask before running any DB migration

- `pnpm dev` — dev server (never start it yourself)
- `pnpm generate-routes` — regenerate the route tree after route changes
- `pnpm typecheck` — `tsc --noEmit`; use this instead of `pnpm build`
- `pnpm lint` / `pnpm check` — lint and format check
- `pnpm db:generate` / `pnpm db:migrate` — ask first; migrations are committed

Do not run `pnpm build`; verify with `pnpm typecheck`. Do not run typecheck for copy, styling or one-off JSX tweaks — only for type, route, server or multi-file changes.
