---
owner: wee-performance-quality
purpose: Quality gates and test strategy for DeployOS production readiness, SEO assets, and persistence
load: L2
tags: [testing, quality-gates, seo-validation, e2e, docker]
last_verified: 2026-12-09
---
# Test Strategy & Release Quality Gates

## Mandatory Verification Matrix
| Gate | Command / Tool | Scope | Pass Criteria |
|---|---|---|---|
| Static Types | `npm run lint` (`tsc --noEmit`) | All client, server, and SEO generator TS files | Exit 0, 0 type errors |
| SEO & LLM Asset Generation + Vite Build | `npm run build` | `scripts/generate-seo-files.ts` + `vite build` | `dist/robots.txt`, `dist/sitemap.xml`, `dist/llms.txt`, `dist/llms-full.txt`, `dist/og-image.png`, `dist/index.html` exist |
| WEE Sitemap & HTML/Schema Validation | `sitemap_validate.py`, `html_seo_check.py`, `structured_data_validate.py` | Generated sitemap + rendered route HTML responses (`/`, `/docs/:slug`, `/blog`, `/blog/:slug`, `/my-admin-deployos`, 404) | 0 errors, 22 canonical URLs, valid JSON-LD, no soft-404s |
| Unit, API, SEO Route, & E2E Suite | `npm test` | `api.test.ts`, `e2e.test.ts`, `whitelist.test.ts`, `search.test.ts`, `seo.test.ts` | 100% pass; verifies `200`/`301`/`404` status codes, `X-Robots-Tag`, JSON-LD, `Dockerfile`, and store persistence |
| DeployOS MCP Pre-Flight | `deployos_analyze_project` | Workspace archive after `Dockerfile` + config updates | Clean `dockerfile` service detection on port `3000` (`/api/health`) + Postgres 16 + Redis 7 |
| WEE Docs Validation | `python docs/11-scripts/docs_validate.py` | `docs/` control center & domain docs | Result: **PASS** (0 errors) |
