---
owner: project
purpose: Docker Compose architecture, Windows batch scripts, and local operations
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# Docker Environment & Local Operations Guide

DeployOS ships with a production-ready local Docker Compose stack (`Dockerfile`, `docker-compose.yml`, `docker/postgres/init.sql`) and three Windows batch helpers (`start.bat`, `restart.bat`, `stop.bat`) so you can boot, restart, inspect, and shut down the entire environment in one command.

## 1. Docker Architecture (`docker-compose.yml`)

| Service | Container Name | Image / Build | Port Binding | Volume | Healthcheck |
| --- | --- | --- | --- | --- | --- |
| `app` | `deployos-app` | Local `Dockerfile` (`node:22-alpine`) | `${PORT:-3000}:3000` | `deployos_data:/app/data` | `GET http://127.0.0.1:3000/api/health` |
| `redis` | `deployos-redis` | `redis:7-alpine` (AOF + 128MB LRU) | `127.0.0.1:${REDIS_PORT:-6379}:6379` | `deployos_redis:/data` | `redis-cli ping` |
| `postgres` | `deployos-postgres` | `postgres:16-alpine` | `127.0.0.1:${POSTGRES_PORT:-5432}:5432` | `deployos_pgdata:/var/lib/postgresql/data` | `pg_isready` |

### Security & Reliability Highlights
- **Non-Root Container**: `deployos-app` drops privileges to the built-in `node` user (`USER node`) with write access strictly scoped to `/app/data`.
- **Multi-Stage Image**: Stage 1 (`builder`) installs dependencies and compiles `dist/` via `vite build`; Stage 2 (`runner`) installs production dependencies only (`npm install --omit=dev`) and serves directly with Node 22 (`node server.ts`).
- **Localhost-Bound Backing Services**: Redis and PostgreSQL bind exclusively to `127.0.0.1` on the host so databases are never exposed on LAN interfaces.
- **Health-Gated Startup**: `app` waits for both `redis` and `postgres` healthchecks (`condition: service_healthy`) before booting.
- **Idempotent PostgreSQL Init**: `docker/postgres/init.sql` is mounted read-only at `/docker-entrypoint-initdb.d/01-init.sql:ro` and initializes all 5 tables (`whitelist_requests`, `client_email_logs`, `admins`, `email_webhook_settings`, `admin_audit`) on first volume creation.

---

## 2. Windows Batch Scripts Reference

Run directly by double-clicking in Windows Explorer or from Command Prompt / PowerShell in the repository root.

### `start.bat`
Starts the full project locally and waits until `http://localhost:3000/api/health` responds with HTTP `200`.

```bat
:: Start full Docker stack (rebuilds image if source changed)
start.bat

:: Start existing Docker images quickly without rebuilding
start.bat --no-build

:: Run directly with local Node.js (Express + Vite dev server, no Docker required)
start.bat --local
```

What `start.bat` does automatically:
1. Creates `.env` from `.env.example` if `.env` does not exist yet.
2. Reads custom `PORT` from `.env` (defaults to `3000`).
3. Detects Docker Desktop (`docker info`). Falls back gracefully or advises `--local` if Docker is stopped.
4. Polls `/api/health` every 2 seconds (up to 60 seconds) and prints all active URLs (`/`, `/docs`, `/blog`, `/my-admin-deployos`).

### `restart.bat`
Cleanly stops all running services and relaunches them with fresh health verification.

```bat
:: Full Docker restart with fresh image build
restart.bat

:: Fast container restart without image rebuild
restart.bat --no-build

:: Restart local Node.js development server
restart.bat --local
```

### `stop.bat`
Stops all running Docker containers cleanly and terminates any local Node.js server listening on `PORT`.

```bat
:: Stop containers while keeping database, Redis, and store volumes intact
stop.bat

:: Stop containers AND wipe persistent Docker volumes for a clean factory reset
stop.bat --volumes
```

---

## 3. Environment Variables (`.env.example`)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port exposed by Express |
| `NODE_ENV` | `development` (`production` in Docker) | Switches between Vite dev middleware and static `dist/` serving |
| `APP_URL` | `http://localhost:3000` | Public base URL of the application |
| `ADMIN_PASSWORD` | *(blank)* | Optional server-side password override for `/my-admin-deployos`. Leave blank to claim & rotate password via the Admin UI |
| `ADMIN_SESSION_SECRET` | *(auto-generated)* | Optional persistent HMAC-SHA256 key so admin sessions survive restarts |
| `REDIS_URL` | `redis://redis:6379` (Docker) | Redis connection string; falls back to in-memory TTL cache if unset |
| `POSTGRES_DB` | `deployos` | PostgreSQL database name |
| `POSTGRES_USER` | `deployos` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `deployos_local_dev` | PostgreSQL password (change before deploying beyond localhost) |
| `DATABASE_URL` | `postgresql://...` | Full PostgreSQL connection URI |
| `EMAIL_WEBHOOK_URL` | *(blank)* | Optional HTTPS webhook override for direct client emails |
| `EMAIL_WEBHOOK_SECRET` | *(blank)* | Optional HMAC-SHA256 signing secret for outgoing webhooks |

---

## 4. Direct Docker Compose & Verification Commands

```bash
# Start full stack in detached mode
docker compose up -d --build

# Follow live logs from the Express + SPA container
docker compose logs -f app

# Inspect container health status
docker compose ps

# Verify live health endpoint (should report "cache": "redis" in Docker)
curl http://localhost:3000/api/health

# Open a psql shell into the local PostgreSQL 16 database
docker compose exec postgres psql -U deployos -d deployos -c "\dt"

# Stop stack cleanly (preserves volumes)
docker compose down

# Run full TypeScript, build, and automated E2E test suite
npm run lint
npm run build
npm test
```

## 5. Troubleshooting

- **Port 3000 already in use**: Run `stop.bat` first or set `PORT=3001` in `.env` before running `start.bat`.
- **Admin password forgotten in local Docker**: Set `ADMIN_PASSWORD=YourNewPassword123!` in `.env` and run `restart.bat --no-build`, or run `stop.bat --volumes` followed by `start.bat` to reset local dev volumes.
- **Healthcheck reports `"cache": "memory"` in `--local` mode**: Expected behavior when no local Redis server is running; set `REDIS_URL=redis://localhost:6379` or run in Docker mode to enable Redis automatically.
