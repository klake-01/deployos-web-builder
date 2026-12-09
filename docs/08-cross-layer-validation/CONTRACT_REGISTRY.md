---
owner: wee-cross-layer-validation
purpose: Contracts between engineering layers — requirements, validation method and status
load: L2
tags: [contracts, cross-layer, validation]
last_verified: 2026-12-09
---
# Contract Registry
Statuses: ACTIVE · DRAFT · NEEDS_REVALIDATION · VIOLATED · RETIRED · N/A

| Contract ID | Source layer | Receiving layer | Requirements | Validation method | Status | Related documents |
|---|---|---|---|---|---|---|
| CT-ARCH-BE | architecture | backend-database | Single Express + SPA `Dockerfile` service on port `3000` (`/api/health`) | `deployos_analyze_project` MCP; `e2e.test.ts` | ACTIVE | 02-architecture/SYSTEM_ARCHITECTURE.md |
| CT-ARCH-SEO | architecture | seo | Indexable routes render metadata, canonicals, JSON-LD, and semantic HTML in initial HTTP response with true `200`/`301`/`404` status codes and admin `noindex` | `seo.test.ts`; `html_seo_check.py`; `sitemap_validate.py` | ACTIVE | 05-seo/SEO_ARCHITECTURE.md |
| CT-DS-FE | design-system | frontend | Existing design tokens preserved; `NotFoundPage` matches theme tokens | `tsc --noEmit`; visual check | DRAFT | UI_UX_DESIGN_SYSTEM.md |
| CT-SEO-PERF | seo | performance | Static hashed assets cached; server-injected HTML adds <2ms overhead | `npm run build` bundle check | DRAFT | 07-testing/TEST_STRATEGY.md |
| CT-DB-BE | database | backend-database | `DeployOSStore` persists to PostgreSQL 16 when `DATABASE_URL` is set (`init.sql` idempotent) with JSON fallback | `api.test.ts`; `e2e.test.ts` | ACTIVE | 02-architecture/BACKEND_ARCHITECTURE.md |
| CT-BE-TEST | backend-database | performance-quality | Every API, SEO route, discovery file, and store mode has automated tests | `npm test` | ACTIVE | 07-testing/TEST_STRATEGY.md |
| CT-SEC-ALL | security | all | `.env` & `data/` excluded from Git/Docker; non-root `USER node`; SSRF & rate-limit guards | `e2e.test.ts`; `git status` check | ACTIVE | RULES_AND_SECURITY.md |
| CT-ALL-CLV | all | cross-layer-validation | Changes affecting another layer are declared in findings `Affects` and planned into batches | `cross_check.py` | ACTIVE | 08-cross-layer-validation/CONFLICT_REGISTER.md |
