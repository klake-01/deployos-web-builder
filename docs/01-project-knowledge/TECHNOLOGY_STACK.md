---
owner: wee-codebase-intelligence
purpose: Verified technology stack, runtime versions, and repository structure
load: L2
tags: [stack, codebase, vite, react, express, docker, deployos]
last_verified: 2026-12-09
---
# Technology Stack & Repository Profile

## Verified Stack (`package.json` & `docker-compose.yml`)
| Layer | Technology | Version (Declared) | Evidence | Status |
|---|---|---|---|---|
| Runtime | Node.js (ESM + native TS strip) | `22` (`node:22-alpine`) | `docs/DOCKER_AND_LOCAL_RUN.md`, `e2e.test.ts:63` | Verified |
| Frontend | React + React Router DOM | `^19.0.1` / `^7.18.7` | `package.json:40-42` | Verified |
| Build / Bundler | Vite + `@vitejs/plugin-react` | `^8.3.0` / `^6.1.1` | `package.json:28,45` | Verified |
| Styling & UI | Tailwind CSS v4 + Radix UI + Lucide | `^4.3.3` | `package.json:19-27,53` | Verified |
| Motion | GSAP + Motion | `^3.15.1` / `^12.23.24` | `package.json:36,39` | Verified |
| HTTP Server | Express 4 (`server.ts`, `src/server/api.ts`) | `^4.21.2` | `package.json:34`, `server.ts` | Verified |
| Cache & Rate Limit | Redis 7 (`ioredis` + `MemoryTtlCache` fallback) | `redis:7-alpine` / `^6.1.1` | `docker-compose.yml:45`, `src/server/cache.ts` | Verified |
| Database | PostgreSQL 16 + JSON store + optional Firestore | `postgres:16-alpine` | `docker-compose.yml:72`, `docker/postgres/init.sql` | Verified (PG driver missing in code — see ISS-002) |
| Test Runner | Node native test runner via `tsx --test` | `tsx ^4.21.0` | `package.json:13` | Verified |

## Repository Structure Highlights
- `server.ts` — Express 4 entrypoint serving `/api/*` and Vite dev middleware or `dist/` production SPA.
- `src/server/` — `api.ts` (16 REST handlers), `store.ts` (scrypt auth, whitelist CRUD, audit log), `cache.ts` (Redis + memory TTL cache), `webhook.ts` (SSRF-hardened HMAC email webhook), `api.test.ts`, `e2e.test.ts`.
- `src/data/deployos.ts` — Single source of truth for 16 documentation guides (`DOC_PAGES`), 16 MCP tool specs (`MCP_TOOLS`), 4 engineering blog posts (`BLOG_ARTICLES`), and creator metadata (`AUTHOR`).
- `src/pages/` — `HomePage.tsx`, `DocsPage.tsx`, `BlogPage.tsx`, `BlogPostPage.tsx`, `AdminPage.tsx`.
- `docker/postgres/init.sql` — Relational DDL for `whitelist_requests`, `client_email_logs`, `admins`, `email_webhook_settings`, `admin_audit`.

## Key Unknowns / Pre-Deploy Gaps
- **Git Repository**: Not yet initialized locally (`.git` missing); `gh` CLI is not installed on Windows host, while `git` is configured as `klake-01` (`59416633+klake-01@users.noreply.github.com`).
- **Root `Dockerfile`**: Missing on disk despite being referenced by `docker-compose.yml:7` and asserted by `src/server/e2e.test.ts:62`.
