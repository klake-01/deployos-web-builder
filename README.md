# DeployOS Web Platform & Operations Console

**DeployOS** is a self-hosted, AI-native deployment and monitoring platform created by [Yassine CHOURAICHI](https://yassinechouraichi.com). This repository contains the full-stack DeployOS marketing website, technical documentation portal (16 guides), engineering blog, private whitelist onboarding workflow, direct client email contact webhook system, and the private administrator console (`/my-admin-deployos`).

## Quick Start (Local Windows Scripts & Docker)

### Option A: One-Click Docker Stack (Recommended)

Requires [Docker Desktop](https://www.docker.com/products/docker-desktop/) running locally.

```bat
start.bat
```

- Automatically bootstraps `.env` from `.env.example` on first run.
- Builds and starts **3 containers**: `deployos-app` (Node 22 + Express + Vite production bundle), `deployos-redis` (Redis 7 AOF cache and rate limiter), and `deployos-postgres` (PostgreSQL 16 initialized via `docker/postgres/init.sql`).
- Polls `http://localhost:3000/api/health` until healthy.

| Script | Purpose | Flags |
| --- | --- | --- |
| `start.bat` | Boot Docker stack (or local Node fallback) and verify health | `--build`, `--no-build`, `--local` |
| `restart.bat` | Stop cleanly and relaunch stack with health verification | `--build`, `--no-build`, `--local` |
| `stop.bat` | Stop Docker containers and clean up any local listener on port 3000 | `--volumes` (wipe persistent volumes) |

### Option B: Direct Local Node.js Development

Requires Node.js 22+ and npm.

```bash
cp .env.example .env
npm install
npm run dev
```

Or on Windows:

```bat
start.bat --local
```

## Application Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Product landing page (8 sections + inline whitelist request form) | Public |
| `/docs/:slug` (`/docs` -> 301) | 16-guide interactive documentation portal with live filtering & TOC | Public |
| `/blog` & `/blog/:slug` | Engineering blog index and long-form articles with reading progress bar | Public |
| `/my-admin-deployos` | Private Admin Console (Dashboard, Clients List, Email Webhook, Settings; `noindex`) | Admin Auth |
| `/robots.txt` & `/sitemap.xml` | Crawler policy & 22-URL canonical XML sitemap for `https://deployos.yassinechouraichi.com` | Public |
| `/llms.txt` & `/llms-full.txt` | AI/LLM discovery index and complete 16-guide + 16-MCP-tool Markdown corpus (`llmstxt.org`) | Public |
| `/api/health` | Service health check returning `{ ok, status, cache, storage, timestamp }` | Public |

## Core Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Radix UI primitives, Lucide icons, GSAP, Sonner toasts, React Router v7.
- **Backend**: Node.js 22, Express 4 (`server.ts` + `src/server/*`), scrypt password hashing, HMAC-SHA256 stateless + cache-backed sessions, SSRF-hardened HTTPS email contact webhooks.
- **Caching & Rate Limiting**: Redis 7 via `ioredis` (`src/server/cache.ts`) with automatic in-memory TTL fallback when `REDIS_URL` is unset.
- **Persistence**: Atomic JSON file store (`data/deployos-store.json`), optional Firebase Firestore cloud sync (`firestore.rules`), and ready-to-use PostgreSQL 16 schema (`docker/postgres/init.sql`).

## Full Project Documentation Index

All architectural specs, design tokens, logic flows, component catalogs, and operational rules live in [`docs/`](./docs/README.md):

| Document | Coverage |
| --- | --- |
| [docs/README.md](./docs/README.md) | Master documentation index and reading order |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | End-to-end system architecture, server lifecycle, and deployment topology |
| [docs/SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md) | Data models, 13 REST API endpoints, Redis keyspace, PostgreSQL DDL, and Firestore schema |
| [docs/BUSINESS_LOGIC.md](./docs/BUSINESS_LOGIC.md) | Whitelist workflow, auth & password rotation, cache invalidation, SSRF webhook dispatch, search |
| [docs/SECTIONS_AND_PAGES.md](./docs/SECTIONS_AND_PAGES.md) | Route map, all 8 landing sections, Docs 3-column workspace, Blog, and Admin tabs |
| [docs/COMPONENTS.md](./docs/COMPONENTS.md) | Complete catalog of UI primitives, shared chrome, page modules, and admin views |
| [docs/UI_UX_DESIGN_SYSTEM.md](./docs/UI_UX_DESIGN_SYSTEM.md) | Light/dark tokens, typography, CTA animation system, scrolling UX, accessibility, and copy rules |
| [docs/RULES_AND_SECURITY.md](./docs/RULES_AND_SECURITY.md) | Firestore rules, API auth & rate limits, SSRF rules, validation invariants, and coding rules |
| [docs/DOCKER_AND_LOCAL_RUN.md](./docs/DOCKER_AND_LOCAL_RUN.md) | Docker Compose architecture, environment variables, `.bat` script reference, and troubleshooting |
| [security_spec.md](./security_spec.md) | Phase 0 Firestore security invariants and adversarial payload matrix |

## Testing & Verification Commands

```bash
# TypeScript static type-checking
npm run lint

# Production Vite build
npm run build

# Full unit, API, webhook, schema alignment, and E2E integrity test suite
npm test
```
