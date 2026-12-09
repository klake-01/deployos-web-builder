---
owner: wee-plan
purpose: Playbook for preparing and validating a full-stack DeployOS web application release with SEO/LLM discovery assets
load: L2
tags: [playbook, deployos, release, seo, llms, docker, postgres]
last_verified: 2026-12-09
---
# Playbook — DeployOS Full-Stack Production & SEO/LLM Release

1. **Container & Persistence Alignment**:
   - Ensure a multi-stage root `Dockerfile` (`node:22-alpine` builder + non-root `USER node` runner on port `3000` with `/api/health` probe) is present so `deployos_analyze_project` detects the full-stack Express + SPA service rather than a static frontend.
   - Ensure server state persists to `DATABASE_URL` (PostgreSQL 16) with idempotent schema bootstrap on startup so DeployOS blue-green container rollouts preserve production records.
2. **Build-Time SEO & AI Discovery Generation**:
   - Generate `public/robots.txt`, `public/sitemap.xml` (only canonical `200` URLs), `public/llms.txt`, `public/llms-full.txt`, and `public/og-image.png` (`1200x630`) from the route/content data source during `npm run build`.
3. **Server-Rendered Route Metadata & Status Codes**:
   - Inject unique `<title>`, `<meta name="description">`, `<link rel="canonical">`, Schema.org JSON-LD, and crawlable semantic HTML per route; return `301` on legacy aliases, `X-Robots-Tag: noindex` on admin paths, and real HTTP `404` on unknown routes.
4. **Release Gates**:
   - Run `npm run lint`, `npm run build`, `npm test`, `sitemap_validate.py`, `html_seo_check.py`, `structured_data_validate.py`, and `docs_validate.py` before committing or triggering `deployos_deploy_project`.
