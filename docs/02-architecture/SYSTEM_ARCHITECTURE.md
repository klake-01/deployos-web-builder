---
owner: wee-system-architecture
purpose: Production system architecture, C4 containers, DeployOS deployment topology, and route registry
load: L2
tags: [architecture, deployos, docker, routing, rendering, postgres, redis]
last_verified: 2026-12-09
---
# System Architecture & DeployOS Deployment Topology

## 1. Current vs Target Topology on DeployOS

### Current Evidence (`deployos_analyze_project` MCP)
- Because root `Dockerfile` is missing on disk, DeployOS detects **two conflicting service candidates**:
  1. `deployos-web-builder` (`source: directory`, `deploymentType: react`, static NGINX serving `dist` on port `80`) — **incompatible** because it drops the Express `/api/*` backend, admin auth, and route-level HTTP status/SEO headers.
  2. `app` (`source: compose`, `dockerfilePath: Dockerfile`, port `3000`, healthcheck `/api/health`) — **blocked** until `Dockerfile` is restored.
- `DeployOSStore` writes only to local container disk (`data/deployos-store.json`) and ignores `DATABASE_URL`, risking state loss across DeployOS blue-green container rollouts (`v1` -> `v2`).

### Target Production Architecture (Modular Monolith on DeployOS)
- **Single HTTP Container (`app`, `node:22-alpine`, port `3000`)**:
  - Multi-stage `Dockerfile`: Stage 1 (`builder`) runs SEO/LLM file generation (`scripts/generate-seo-files.ts`) + `vite build`; Stage 2 (`runner`) runs non-root `USER node` serving Express (`node server.ts`) with `/api/*`, static hashed assets, and route-aware SSR/prerendered HTML + SEO `<head>` + status codes (`200`, `301`, `404`).
  - Public domain bound on DeployOS: `deployos.yassinechouraichi.com` -> port `3000`, health probe `GET /api/health`.
- **Managed Redis 7 (`REDIS_URL`)**:
  - Provisioned by DeployOS from `docker-compose.yml` (`redis:7-alpine`, private network, no public port); backs admin sessions, sliding-window rate limits, and 30s dashboard cache.
- **Managed PostgreSQL 16 (`DATABASE_URL`)**:
  - Provisioned by DeployOS (`postgres:16-alpine`, `backupEnabled: true`). On startup, `DeployOSStore` runs idempotent DDL (`docker/postgres/init.sql`) and persists all admin credentials, whitelist leads, email logs, webhook config, and audit entries in PostgreSQL, keeping blue-green container rollouts 100% stateless and zero-data-loss.

## 2. Route Registry (`CT-ARCH-SEO` & `CT-ARCH-BE`)
| Route Pattern | Type | HTTP Status | Rendering & SEO Policy | Indexable |
|---|---|---|---|---|
| `/` | Public Landing | `200` | Server-injected `<head>` + JSON-LD + semantic HTML + React hydration | Yes (`canonical: /`) |
| `/docs` | Legacy Alias | `301` -> `/docs/overview-positioning` | Permanent redirect to canonical first guide (eliminates duplicate content) | Redirect |
| `/docs/mcp` | Short Alias | `301` -> `/docs/mcp-16-tool-reference` | Permanent redirect to canonical 16-tool guide | Redirect |
| `/docs/:slug` (16 valid slugs) | Public Docs | `200` | Server-injected guide `<head>` + `TechArticle`/`BreadcrumbList` JSON-LD + semantic HTML | Yes (self-canonical) |
| `/docs/:invalid` | Missing Doc | `404` | Branded 404 page + `noindex, nofollow` (no soft-404 fallback) | No |
| `/blog` | Public Blog Index | `200` | Server-injected `<head>` + `Blog`/`ItemList` JSON-LD + article links | Yes (`canonical: /blog`) |
| `/blog/:slug` (4 valid slugs) | Public Blog Post | `200` | Server-injected `<head>` + `BlogPosting`/`BreadcrumbList` JSON-LD + semantic article HTML | Yes (self-canonical) |
| `/blog/:invalid` | Missing Post | `404` | Branded 404 page + `noindex, nofollow` | No |
| `/my-admin-deployos*` | Private Admin | `200` | CSR SPA shell + `<meta name="robots" content="noindex, nofollow, noarchive">` + `X-Robots-Tag` | No |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt` | Discovery Files | `200` | Generated at build time from `src/data/deployos.ts`, served statically with UTF-8 MIME types | Static Discovery |
| `/api/*` | REST API | `200`/`201`/`4xx` | Express JSON router (`api.ts`); unknown `/api/*` returns JSON `404` | Disallowed in `robots.txt` |
| `/*` (any other unknown path) | Catch-all 404 | `404` | Branded 404 page + `noindex, nofollow` | No |
