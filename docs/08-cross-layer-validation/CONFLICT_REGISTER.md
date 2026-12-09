---
owner: wee-cross-layer-validation
purpose: Open and resolved conflicts between layers with resolution and cycle count
load: L2
tags: [conflicts, cross-layer, decisions]
last_verified: 2026-12-09
---
# Conflict Register
| ID | Layers | Conflict | Severity | Cycle | Resolution | Status |
|---|---|---|---|---|---|---|
| CFL-001 | architecture, seo | DeployOS auto-detected a static NGINX `react` frontend (which drops `/api/*` and cannot return `404`/`301`/`X-Robots-Tag`) vs full-stack Express server | high | 1 | Restore root multi-stage `Dockerfile` (`node:22-alpine`, Express `server.ts` on port `3000`) serving both `/api/*` and server-injected route SEO HTML (`B-001-01`, `B-001-03`) | RESOLVED |
| CFL-002 | architecture, backend-database | `DeployOSStore` writes only to local container disk (`data/deployos-store.json`), whereas DeployOS blue-green rollouts replace stateless app containers and inject managed `DATABASE_URL` | high | 1 | Dual-mode `DeployOSStore`: auto-run `docker/postgres/init.sql` and persist to PostgreSQL 16 when `DATABASE_URL` is set; keep synchronous JSON/memory fallback for local dev and unit tests (`B-001-01`) | RESOLVED |
