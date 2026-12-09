---
owner: project
purpose: Modular monolith system architecture and runtime topology
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# System Architecture

This document explains how DeployOS is structured across client, API server, caching, persistence, and container runtime layers.

## Architectural Style

DeployOS is implemented as a **modular monolith** running on a single Node.js 22 HTTP server (`server.ts`) that serves both the REST API (`/api/*`) and the React 19 Single Page Application (`/*`). This avoids microservice overhead while keeping clean module boundaries between UI rendering, pure domain logic, API handlers, storage, caching, and outbound webhooks.

## High-Level Topology

```mermaid
flowchart TB
    Browser["Browser Client<br/>React 19 + Vite SPA + Tailwind v4"]

    subgraph Server["Node.js 22 Express Server (server.ts :3000)"]
        API["Express API Router<br/>src/server/api.ts"]
        Static["Vite Middleware (dev)<br/>or dist/ Static SPA (prod)"]
        Store["DeployOSStore<br/>src/server/store.ts"]
        Cache["HybridRedisCache<br/>src/server/cache.ts"]
        Webhook["SSRF-Safe Webhook Dispatcher<br/>src/server/webhook.ts"]
    end

    Redis[("Redis 7<br/>Sessions, Rate Limits,<br/>30s Dashboard Cache")]
    JSONFile[("Persistent Volume<br/>/app/data/deployos-store.json")]
    Postgres[("PostgreSQL 16<br/>docker/postgres/init.sql")]
    Firestore[("Firebase Firestore<br/>Optional Cloud Sync")]
    ExtHook["HTTPS Email Webhook<br/>n8n / Make / Resend / SMTP Bridge"]

    Browser -->|"/, /docs, /blog, /my-admin-deployos"| Static
    Browser -->|"/api/*"| API
    Browser -.->|"Optional dual-write & Google Admin Sync"| Firestore

    API --> Store
    API --> Cache
    API --> Webhook

    Store --> JSONFile
    Cache --> Redis
    Webhook -->|"POST + HMAC-SHA256"| ExtHook
    Postgres -.->|"Local Docker Relational Schema"| Store
```

## Runtime Execution Modes

### 1. Development Mode (`NODE_ENV !== 'production'`)
- Started via `npm run dev` (`tsx server.ts`) or `start.bat --local`.
- Express dynamically imports `vite` and mounts `vite.middlewares` in `middlewareMode: true` (`appType: 'spa'`).
- API routes are mounted on `/api` before Vite middleware, ensuring `/api/*` requests are never intercepted by SPA routing.
- Unknown `/api/*` routes terminate in a structured JSON `404` response (`{ "error": "API route not found." }`).

### 2. Production & Docker Mode (`NODE_ENV === 'production'`)
- Started via `npm start` (`node server.ts`) or `docker compose up` / `start.bat`.
- `vite` is **never imported** in production mode (lazy dynamic import in `server.ts`), keeping startup time and memory footprint minimal.
- `express.static('dist', { maxAge: '1d', index: false })` serves compiled hashed assets, and `app.get('*', ...)` returns `dist/index.html` for all client-side React Router routes.
- Node.js 22 natively strips TypeScript types when running `node server.ts` directly.

## Graceful Shutdown Lifecycle

`server.ts` traps both `SIGTERM` (sent by `docker compose down` / `stop.bat`) and `SIGINT` (Ctrl+C):
1. Sets an idempotent `shuttingDown` guard so repeated signals are ignored.
2. Calls `server.close()` to stop accepting new connections and finish in-flight HTTP requests.
3. Awaits `cache.close()` to cleanly `QUIT` the Redis connection (or clear memory cache).
4. Exits cleanly with code `0` (with an unref'd 8-second forced safety timeout to prevent hung containers).

## Hybrid Cache & Rate Limiting Layer (`src/server/cache.ts`)

DeployOS uses a single `CacheLayer` interface backed by `HybridRedisCache`:
- **When `REDIS_URL` is set and reachable** (e.g., `redis://redis:6379` in Docker Compose): uses `ioredis` with lazy connection, `EX` TTLs, `SCAN`-based prefix deletion (`delByPrefix`), and atomic `INCR` + `EXPIRE` rate-limit windows.
- **When `REDIS_URL` is unset or Redis is temporarily unavailable**: transparently degrades to `MemoryTtlCache` with exact parity for TTL expiration, prefix invalidation, and rate limiting.
- `GET /api/health` exposes `cache: "redis" | "memory"` so operators can verify the active cache backend at any time.

## Dual Persistence Architecture

1. **Primary Local Store (`src/server/store.ts`)**:
   - Persists admin credentials (`scrypt` hash + salt + version), whitelist client records, email delivery history, webhook configuration, and the 100-entry rolling audit log.
   - Uses atomic write-then-rename (`deployos-store.json.tmp` -> `deployos-store.json`) with `0o600` file permissions to prevent corruption on crash and restrict file access.
   - Mounted to a Docker named volume (`deployos_data:/app/data`) so state survives container rebuilds and restarts.
2. **Optional Cloud Sync (`src/lib/firebase.ts` + `firestore.rules`)**:
   - Public whitelist submissions attempt a parallel non-blocking write to Firestore (`whitelist_requests/{id}`) validated by strict schema rules.
   - Administrators can optionally link Google Firebase Auth inside `/my-admin-deployos -> Settings` to merge cloud submissions into the admin client view.
3. **PostgreSQL 16 Docker Service (`docker/postgres/init.sql`)**:
   - Ships pre-provisioned in `docker-compose.yml` with the complete relational DDL (`whitelist_requests`, `client_email_logs`, `admins`, `email_webhook_settings`, `admin_audit`) enforcing identical check constraints and indexes for teams running PostgreSQL workflows or analytics queries.

## Frontend Route Isolation (`src/App.tsx`)

`AppShellInner` splits the frontend into two isolated chrome shells based on `location.pathname`:
- **Public Shell** (`/`, `/docs`, `/docs/:slug`, `/blog`, `/blog/:slug`): renders sticky `Navbar`, route `<main>` content, `Footer` (with `CreatorPortfolioCta`), and global `WhitelistRequestDialog`.
- **Admin Console Shell** (`/my-admin-deployos` and `/my-admin-deployos/*`): mounts `AdminPage` completely standalone with its own sidebar navigation, auth gate, and header — preventing marketing chrome from leaking into internal operations.
