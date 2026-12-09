---
owner: wee-seo-engineering
purpose: SEO, structured data, rendering, sitemap, robots.txt, and llms.txt architecture for deployos.yassinechouraichi.com
load: L2
tags: [seo, sitemap, robots, llms, schema, canonical, rendering]
last_verified: 2026-12-09
---
# SEO & AI/LLM Discovery Architecture (`https://deployos.yassinechouraichi.com`)

## 1. Canonical Domain & URL Inventory
- **Canonical Origin**: `https://deployos.yassinechouraichi.com` (HTTPS, no trailing slash except root `/`).
- **Indexable Canonical URLs (22 total in `sitemap.xml`)**:
  - `1` Product Landing Page: `/`
  - `16` Documentation Guides: `/docs/overview-positioning`, `/docs/quickstart`, `/docs/architecture-overview`, `/docs/web-control-plane`, `/docs/windows-desktop`, `/docs/realtime-sse-sync`, `/docs/mcp-server-setup`, `/docs/mcp-16-tool-reference`, `/docs/sha256-safety-protocol`, `/docs/zero-downtime-deployments`, `/docs/blue-green-rollbacks`, `/docs/github-webhooks`, `/docs/defense-in-depth`, `/docs/postgresql-schema`, `/docs/docker-stack-budgets`, `/docs/disaster-recovery`
  - `1` Blog Index: `/blog`
  - `4` Engineering Blog Articles:
    - `/blog/safe-16-tool-mcp-server-sha256-two-step-confirmation`
    - `/blog/zero-open-inbound-ports-socketless-traefik-cloudflare-tunnel`
    - `/blog/native-windows-control-center-tauri-v2-rust`
    - `/blog/full-stack-observability-10-dollar-vps-resource-budgeting`
- **Excluded / Non-Indexable URLs**:
  - `/my-admin-deployos` & `/my-admin-deployos/*`: `X-Robots-Tag: noindex, nofollow, noarchive` + `<meta name="robots" content="noindex, nofollow, noarchive">`, omitted from `sitemap.xml` and `llms.txt`.
  - `/docs` (301 -> `/docs/overview-positioning`) and `/docs/mcp` (301 -> `/docs/mcp-16-tool-reference`): omitted from `sitemap.xml`; internal footer link updated to `/docs/mcp-16-tool-reference`.
  - `/api/*`: `Disallow: /api/` in `robots.txt`.

## 2. Static & Build-Generated Discovery Files (`public/`)
Generated deterministically via `scripts/generate-seo-files.ts` from `src/data/deployos.ts` during `npm run build`:
1. **`public/robots.txt`**:
   - Permits `User-agent: *` (`Allow: /`, `Disallow: /api/`).
   - Explicitly welcomes AI & search agents (`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`) on public docs/blog/landing while disallowing `/api/` and `/my-admin-deployos`.
   - Declares `Sitemap: https://deployos.yassinechouraichi.com/sitemap.xml`.
2. **`public/sitemap.xml`**:
   - Valid UTF-8 XML (`http://www.sitemaps.org/schemas/sitemap/0.9`) listing all 22 canonical 200 URLs with verified ISO `<lastmod>` dates.
3. **`public/llms.txt` & `public/llms-full.txt`** (plus `GET /.well-known/llms.txt` -> `/llms.txt` 301/alias):
   - Follows the `llmstxt.org` specification (`# DeployOS`, `> summary`, key architecture facts, creator link `https://www.yassinechouraichi.com`, categorized Markdown link lists to all 16 docs guides and 4 blog articles, and link to `https://deployos.yassinechouraichi.com/llms-full.txt`).
   - `llms-full.txt` compiles the complete 16 documentation guides, 16 MCP tool schemas/confirmations, 11 Docker service resource budgets, and 4 engineering blog posts into one clean Markdown technical reference.
4. **Brand & Social Metadata Assets**:
   - `public/favicon.svg`, `public/og-image.png` (`1200x630` DeployOS social preview card), `public/site.webmanifest`.

## 3. Server-Rendered HTML & Structured Data (`CT-ARCH-SEO`)
- Express (`server.ts` + `src/server/seo.ts`) injects route-specific `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph, Twitter Card, Schema.org JSON-LD (`SoftwareApplication` + `Organization` + `WebSite` on `/`; `TechArticle` + `BreadcrumbList` on `/docs/:slug`; `Blog` + `ItemList` on `/blog`; `BlogPosting` + `BreadcrumbList` on `/blog/:slug`), and semantic crawlable HTML into `dist/index.html` per request, while `<RouteSeoHead />` keeps client-side SPA transitions synchronized.
- Unknown slugs/paths return HTTP `404` with `noindex, nofollow` (preventing SPA soft-404s).
