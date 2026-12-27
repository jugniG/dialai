FROM node:22-slim AS base
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/opencode-plugin/package.json packages/opencode-plugin/package.json
RUN pnpm install --frozen-lockfile --filter @dialsite/web...

FROM base AS build
COPY --from=deps /app/node_modules /app/node_modules
COPY --from=deps /app/apps/web/node_modules /app/apps/web/node_modules
COPY --from=deps /app/packages/shared/node_modules /app/packages/shared/node_modules
COPY . .
RUN pnpm --filter @dialsite/shared build 2>/dev/null || true
RUN pnpm --filter @dialsite/web build

FROM node:22-slim AS run
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/apps/web/.output /app/apps/web/.output
COPY --from=build /app/apps/web/package.json /app/apps/web/package.json
COPY --from=build /app/templates /app/templates
EXPOSE 3000
CMD ["node", "apps/web/.output/server/index.mjs"]
