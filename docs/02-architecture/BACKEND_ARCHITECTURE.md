---
owner: wee-backend-database
purpose: Backend API contracts and PostgreSQL + JSON dual-mode persistence specification
load: L2
tags: [backend, database, postgres, redis, persistence, health]
last_verified: 2026-12-09
---
# Backend & Database Architecture

## Persistence Contract (`CT-DB-BE`)
`DeployOSStore` supports two deterministic runtime modes sharing identical validation invariants (`ALLOWED_ROLES`, `ALLOWED_USE_CASES`, `ALLOWED_SERVER_SETUPS`, `ALLOWED_AI_AGENTS`, `ALLOWED_STATUSES`):

1. **PostgreSQL Production Mode (`DATABASE_URL` configured — DeployOS & Docker Compose)**:
   - Uses `pg` connection pool (`max: 10`, graceful `pool.end()` on `SIGTERM`/`SIGINT`).
   - Executes idempotent `docker/postgres/init.sql` (`CREATE TABLE IF NOT EXISTS` for `whitelist_requests`, `client_email_logs`, `admins`, `email_webhook_settings`, `admin_audit`) during server bootstrap because DeployOS managed Postgres (`initScriptsApplied: false`) does not mount local host SQL files automatically.
   - Hydrates `DeployOSStore` state at startup before `app.listen(...)` and writes every mutation transactionally to PostgreSQL so zero-downtime blue-green container replacements preserve 100% of production records.
2. **Local File / Ephemeral Test Mode (`DATABASE_URL` empty)**:
   - Retains synchronous atomic JSON persistence (`data/deployos-store.json` with `0o600` permissions) or pure in-memory mode (`filePath: null`) so all existing unit/API/E2E tests run without requiring a live Postgres server.

## Health Endpoint Contract (`GET /api/health`)
Returns HTTP `200`:
```json
{
  "ok": true,
  "status": "healthy",
  "cache": "redis | memory",
  "storage": "postgres | file | memory",
  "timestamp": "2026-12-09T17:00:00.000Z"
}
```
Backward-compatible with existing assertions checking `{ ok, status, cache, timestamp }`.
