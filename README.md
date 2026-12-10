# DialSite

A software agency you can call. You describe your business over the phone, the
site gets built live while you talk, and you can change it by voice. When you
are happy, you pay by text and it goes live on its own address.

Built for the Twilio Voice AI Hackathon, Track 1.

## How it works

Two agents, one VM.

- `apps/web` is a TanStack Start server that owns everything: the phone call,
  the voice agent, the pages, the database, the builder bridge, previews and
  integrations. It is the only process with secrets.
- OpenCode runs headless next to it as the builder. It edits the site folder
  through HTTP tools that call back into `apps/web`, so a prompt injection can
  never read a Twilio or Dodo key.

The caller hears one assistant. Build progress reaches the live call through an
in-memory event bus, and the same events feed the browser.

## Repo layout

```
apps/web                 TanStack Start app, voice agent, bridge, integrations
packages/shared          zod contracts shared by the web app and builder tools
templates/               builder rules and the site templates it copies
docs/                    architecture decisions
infra/                   docker-compose and Caddy config for the VM
```

## Local development

Requires Node 20+, pnpm 10 and a Postgres database.

```bash
pnpm install
cp .env.example .env
pnpm generate-routes
pnpm dev
```

The app runs at http://localhost:3000 and reads `DATABASE_URL` from `.env`.

```bash
pnpm typecheck
pnpm db:generate     # after changing apps/web/src/db/schema.ts
pnpm db:migrate
```

## Status

Early build. The plan and acceptance checks live in `PLAN.md`.
