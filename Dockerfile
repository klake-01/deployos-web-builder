# =============================================================================
# Stage 1: Build Frontend SPA & Discovery Assets
# =============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json ./
RUN npm install --no-audit --no-fund

COPY . .
RUN npm run build

# =============================================================================
# Stage 2: Hardened Non-Root Production Runtime
# =============================================================================
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV APP_URL=https://deployos.yassinechouraichi.com

COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/public ./public
COPY server.ts ./server.ts
COPY src/server ./src/server
COPY src/data ./src/data
COPY src/utils ./src/utils
COPY docker/postgres/init.sql ./docker/postgres/init.sql

RUN mkdir -p /app/data && chown -R node:node /app/data

USER node

EXPOSE 3000

HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=4 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/api/health').then((r)=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"]

CMD ["node", "server.ts"]
