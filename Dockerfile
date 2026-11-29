FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN DEPLOY_STANDALONE=1 npm run build

FROM node:24-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=build --chown=node:node /app/.next/standalone/ ./
COPY --from=build --chown=node:node /app/.next/static/ ./.next/static/
COPY --from=build --chown=node:node /app/public/ ./public/
COPY --from=build --chown=node:node /app/db/ ./db/
COPY --from=build --chown=node:node /app/scripts/db.mjs ./scripts/db.mjs
COPY --from=build --chown=node:node /app/lib/*.mjs ./lib/
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
CMD ["sh", "-c", "node scripts/db.mjs migrate && exec node server.js"]
