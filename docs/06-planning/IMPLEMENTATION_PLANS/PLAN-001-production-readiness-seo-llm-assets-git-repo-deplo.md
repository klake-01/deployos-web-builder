---
owner: wee-plan
purpose: PLAN-001 — Production Readiness, SEO/LLM Assets, Git Repo & DeployOS Release (deployos.yassinechouraichi.com)
load: L2
tags: [plan, architecture, backend-database, seo, performance-quality]
last_verified: 2026-12-09
plan_id: PLAN-001
status: APPROVED
---
# PLAN-001 — Production Readiness, SEO/LLM Assets, Git Repo & DeployOS Release (`deployos.yassinechouraichi.com`)
**Request:** Prepare project for deployment on `deployos.yassinechouraichi.com`, build SEO files (`sitemap.xml`, `robots.txt`, `llms.txt`), align DeployOS configuration via MCP, and prepare new Git repository ready to push.
**Task type:** deployment-and-seo-release · **Domains:** `architecture` (P), `seo` (P), `backend-database` (S), `performance-quality` (S) · **Playbook:** _none (first release plan)_

## 1. Understanding (current state, with evidence)
- **Application**: Full-stack modular monolith (`server.ts` on Node.js 22 + Express 4 + React 19 + Vite 8 + Tailwind CSS v4) housing an 8-section landing page (`/`), 16 technical guides (`/docs/:slug`), 4 engineering blog posts (`/blog/:slug`), whitelist onboarding (`POST /api/whitelist`), and private admin console (`/my-admin-deployos`).
- **DeployOS MCP Findings (`deployos_list_projects`, `deployos_get_project`, `deployos_analyze_project`)**:
  - Account hosts sibling project `portfolio-chouraichi` (`klake-01/portfolio_chouraichi_seo`) live at `https://www.yassinechouraichi.com` / `https://yassinechouraichi.com` with managed PostgreSQL 16 + Redis 7.
  - On `deployos-web-builder`, root `Dockerfile` is **missing on disk** (`docker-compose.yml:7` and `src/server/e2e.test.ts:62` both expect it). As a result, `deployos_analyze_project` detects a conflicting static `react` NGINX service (`port: 80`) alongside the broken compose `app` service (`port: 3000`, `/api/health`).
  - `DATABASE_URL` is flagged `"referencedInCode": false`: `src/server/store.ts` persists only to container-local `data/deployos-store.json`, which would lose whitelist submissions, admin credentials, email logs, and webhook settings across DeployOS blue-green container rollouts (`v1` -> `v2`). Meanwhile `docker/postgres/init.sql` already defines all 5 matching PostgreSQL tables.
  - `DISABLE_HMR` is flagged `"required": true` (`vite.config.ts:39`), and `APP_URL` defaults to `http://localhost:3000`.
- **SEO & AI Discovery Findings**:
  - `public/` has **no** `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `favicon.svg`, `og-image.png`, or `site.webmanifest`.
  - `server.ts:28` serves identical static `index.html` with HTTP `200` for every route (no canonicals, no JSON-LD, no per-route `<title>`/`<meta description>`, no crawlable semantic body HTML before JS hydration, no `X-Robots-Tag: noindex` on `/my-admin-deployos`, duplicate `/docs` and `/docs/mcp` URLs, and soft-404s on invalid slugs/routes).
- **Git Status**: Not yet a Git repository (`.git` absent); local Git user is `klake-01`; `gh` CLI is not installed on Windows host; `package.json` still has `"name": "react-example"` and `src/data/deployos.ts:96` has placeholder `https://github.com/your-org/DepOS`.

## 2. Target state & acceptance criteria (plan level)
1. **DeployOS Runtime & Persistence Ready**: Multi-stage `Dockerfile` (`node:22-alpine`, non-root `USER node`, port `3000`, `/api/health`) restored; `deployos_analyze_project` detects the full-stack `dockerfile` app + Postgres 16 + Redis 7 cleanly; `DeployOSStore` persists to PostgreSQL 16 automatically when `DATABASE_URL` is set (running `docker/postgres/init.sql` idempotently on startup) while keeping synchronous JSON/memory fallback for local dev & tests.
2. **Complete SEO & LLM Discovery Assets for `https://deployos.yassinechouraichi.com`**: Build-time generator (`scripts/generate-seo-files.ts`) emits `public/robots.txt`, `public/sitemap.xml` (22 canonical `200` URLs), `public/llms.txt`, `public/llms-full.txt`, `public/favicon.svg`, `public/og-image.png` (`1200x630`), and `public/site.webmanifest` directly from `src/data/deployos.ts`.
3. **Server-Rendered Route Metadata, JSON-LD, Semantic HTML & Proper HTTP Status Codes (`CT-ARCH-SEO`)**:
   - Unique `<title>`, `<meta name="description">`, self-referencing `<link rel="canonical">`, Open Graph/Twitter cards, Schema.org JSON-LD, and crawlable semantic HTML delivered in initial HTTP responses for `/`, all 16 `/docs/:slug` pages, `/blog`, and all 4 `/blog/:slug` posts.
   - `301` permanent redirects for `/docs` -> `/docs/overview-positioning` and `/docs/mcp` -> `/docs/mcp-16-tool-reference` (+ `Footer.tsx` updated to canonical URL).
   - `X-Robots-Tag: noindex, nofollow, noarchive` + `<meta name="robots" content="noindex, nofollow, noarchive">` on `/my-admin-deployos*`.
   - Real HTTP `404` status + branded `NotFoundPage` on unknown slugs/routes (zero soft-404s).
4. **All Quality Gates Green**: `npm run lint`, `npm run build`, `npm test`, WEE `sitemap_validate.py` / `html_seo_check.py` / `structured_data_validate.py`, and `docs_validate.py` all pass with executed evidence.
5. **Clean Git Repository Ready to Push & Deploy**: `.gitignore` hardened (never committing `.env` or `data/`), `git init -b main` initialized with clean commit history, remote `origin` configured for the new GitHub repository, and ready for two-step `deployos_deploy_project` deployment to `https://deployos.yassinechouraichi.com`.

## 3. Domains selected and why (and which were deliberately NOT loaded)
- **`wee-system-architecture` (Primary)**: Governs DeployOS container topology (`Dockerfile` vs static NGINX), `APP_URL`/`DISABLE_HMR` env config, route status/redirect policy, and Git repository readiness.
- **`wee-seo-engineering` (Primary)**: Governs `robots.txt`, `sitemap.xml`, `llms.txt`/`llms-full.txt`, canonicals, Schema.org JSON-LD, SSR/prerendered HTML injection, admin `noindex`, and soft-404 elimination.
- **`wee-backend-database` (Secondary)**: Governs dual-mode `DeployOSStore` PostgreSQL 16 persistence (`DATABASE_URL` + `docker/postgres/init.sql`) so DeployOS blue-green container rollouts never drop whitelist/admin records.
- **`wee-performance-quality` (Secondary)**: Governs automated SEO, HTTP status, persistence, and build quality gates.
- **Deliberately NOT loaded in full**: `wee-design-system` (existing UI tokens, components, and visual hierarchy remain untouched except adding a matching minimal `NotFoundPage.tsx` and fixing one footer href).

## 4. Findings summary (shared format)
| ID | Layer | Finding | Evidence | Severity | Affects | Recommendation | Source |
|---|---|---|---|---|---|---|---|
| ISS-001 | architecture | Root `Dockerfile` missing; DeployOS detects static `react` NGINX service alongside broken compose `app` | `docker-compose.yml:7`, `e2e.test.ts:62`, `deployos_analyze_project` | critical | architecture, backend-database, performance-quality | Restore multi-stage `node:22-alpine` `Dockerfile` (`USER node`, port `3000`, `/api/health`) | DeployOS MCP |
| ISS-002 | backend-database | `DeployOSStore` ignores `DATABASE_URL` and writes only to container-local `data/deployos-store.json` | `src/server/store.ts:151`, `DATABASE_URL referencedInCode=false` | critical | backend-database, architecture, performance-quality | Add `pg` persistence adapter running `docker/postgres/init.sql` idempotently when `DATABASE_URL` is set, keeping JSON fallback | DeployOS MCP |
| ISS-003 | seo | Missing `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `og-image.png`, `favicon.svg` | `public/` directory scan | high | seo, architecture, performance-quality | Generate all discovery & social assets deterministically from `src/data/deployos.ts` during `npm run build` | `[SRC-11]`, `[SRC-12]` |
| ISS-004 | seo | SPA serves identical `200` `index.html` on all routes; lacks per-route head, JSON-LD, semantic HTML, admin `noindex`, and `301`/`404` status codes | `server.ts:28`, `index.html`, `App.tsx:45`, `Footer.tsx:99` | critical | seo, architecture, design-system, performance-quality | Add server-side SEO/HTML injector (`src/server/seo.ts`), `<RouteSeoHead>`, `301` redirects, admin `X-Robots-Tag`, and `404` `NotFoundPage` | `[SRC-10]`, `[SRC-13]`, `CT-ARCH-SEO` |
| ISS-005 | architecture | `.git` not initialized; placeholder `"react-example"` & `your-org/DepOS`; `DISABLE_HMR` & `APP_URL` defaults | `git status`, `package.json:2`, `deployos.ts:96`, `vite.config.ts:39` | high | architecture, seo | Harden `.gitignore`, set production metadata/env defaults, initialize `git init -b main`, configure new GitHub remote | DeployOS MCP |
| ISS-006 | performance-quality | Test suite lacks assertions for SEO discovery files, JSON-LD, `301`/`404`/`noindex` headers, and PG adapter | `src/server/e2e.test.ts` | medium | performance-quality, seo, backend-database | Add `src/server/seo.test.ts`, extend `e2e.test.ts`, run WEE SEO & docs validators | Quality Gates |

## 5. Cross-layer validation (report link, conflicts, decisions)
- **Validation Report**: [VR-2026-12-09.md](../../08-cross-layer-validation/VALIDATION_REPORTS/VR-2026-12-09.md) — **0 unresolved critical conflicts** (Cycle 1 resolved `CT-ARCH-SEO` via Express route HTML/metadata injection inside `Dockerfile` service and `CT-DB-BE` via dual-mode PostgreSQL + JSON persistence).
- **Explicit User Confirmations Needed (can be answered alongside `approve`)**:
  1. **New GitHub Repository Name & Visibility**: Confirm the new repo slug under `klake-01` (recommended: `https://github.com/klake-01/deployos-web-builder`, Public or Private?). Since `gh` CLI is not installed locally, once you create the empty repo on GitHub (or provide its URL), Batch `B-001-05` will set `git remote add origin <url>` and push `main` (and update `AUTHOR.github` in `src/data/deployos.ts`).
  2. **DeployOS Live Deployment Trigger (`B-001-05`)**: Confirm whether you want `B-001-05` to also run the `deployos_deploy_project` preview step for `deployos.yassinechouraichi.com` (`mode: "create_project"`, Postgres 16 + Redis 7 + Dockerfile service on port `3000`), pausing for your two-step `confirmationToken` approval before live rollout.

## 6. Batches
See [ACTIVE_PLAN.md](../../00-control-center/ACTIVE_PLAN.md); batch files live in `docs/06-planning/BATCHES/PLAN-001/`:
- **B-001-01**: Dockerfile, Env Hygiene & PostgreSQL Persistence Adapter (`ISS-001`, `ISS-002`)
- **B-001-02**: Build-Time SEO & AI Discovery Files (`sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt`, OG/Favicon) (`ISS-003`)
- **B-001-03**: Server-Rendered Route SEO, JSON-LD, `301`/`404` Status Codes & Admin `noindex` (`ISS-004`)
- **B-001-04**: Quality Gates, SEO/Persistence E2E Tests, Docs Sync & DeployOS MCP Re-Check (`ISS-006`)
- **B-001-05**: Git Repository Init, Remote Push & DeployOS Production Deployment Preview (`ISS-005`)

## 7. Testing requirements (quality gates per batch)
- **B-001-01**: `npm install` (needed locally to run toolchain), `npm run lint`, `npm test` (verifying `Dockerfile` assertions + `DeployOSStore` disk & PG adapter unit tests).
- **B-001-02**: `npm run build` + WEE `sitemap_validate.py` on `dist/sitemap.xml` + file integrity checks on `robots.txt`, `llms.txt`, `llms-full.txt`, `og-image.png`.
- **B-001-03**: Live HTTP checks & WEE `html_seo_check.py` + `structured_data_validate.py` across `/`, `/docs/:slug`, `/blog`, `/blog/:slug`, `/docs` (`301`), `/docs/mcp` (`301`), `/my-admin-deployos` (`noindex`), and `/docs/unknown` (`404`).
- **B-001-04**: Full `npm run lint`, `npm run build`, `npm test` (`api.test.ts`, `e2e.test.ts`, `seo.test.ts`, `whitelist.test.ts`, `search.test.ts`), `docs_validate.py` (`PASS`), and `deployos_analyze_project` MCP verification.
- **B-001-05**: `git status` / `git log` secret-free verification (`.env` and `data/` excluded), `git remote -v`, push readiness / push to `origin main`, and gated `deployos_deploy_project` preview.

## 8. Documentation updates
- Update `docs/DOCKER_AND_LOCAL_RUN.md`, `docs/ARCHITECTURE.md`, `docs/SECTIONS_AND_PAGES.md`, and `README.md` with `https://deployos.yassinechouraichi.com` SEO/LLM routes, PostgreSQL auto-hydration, and DeployOS deployment flow.
- Add WEE frontmatter (`owner: project`, `load: L3`) to the 9 pre-existing `docs/*.md` files in `B-001-04` so both `e2e.test.ts` and `docs_validate.py` pass 100%.

## 9. Risks, rollback, decisions needed
- **Risk — Accidental secret commit in new Git repo**: Mitigated by keeping `.env*` (`!.env.example`) and `data/` in `.gitignore` and running an automated staged-files secret check before `git commit`.
- **Risk — Breaking existing synchronous `DeployOSStore` tests**: Mitigated by keeping `DeployOSStore` synchronous in-memory/file operations intact and layering async PostgreSQL hydration (`await store.init()`) + write-behind/transactional PG persistence cleanly when `DATABASE_URL` is provided.
- **Rollback**: Git branch history + DeployOS blue-green instant container rollback; PostgreSQL DDL uses strictly additive `CREATE TABLE IF NOT EXISTS`.
---
Reply **approve** (plus your preferred GitHub repo name/visibility if different from `klake-01/deployos-web-builder`), **approve with changes: …**, or **plan only**.
