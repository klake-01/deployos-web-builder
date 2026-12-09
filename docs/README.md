---
owner: project
purpose: Master project documentation index and reading order
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# DeployOS Engineering Documentation

Welcome to the complete engineering documentation for the **DeployOS** web platform, API backend, private admin console, and local Docker runtime.

## Recommended Reading Order

1. **[Architecture Overview](./ARCHITECTURE.md)** — High-level topology, Express + Vite runtime model, persistence layers, Redis/memory hybrid caching, and graceful shutdown lifecycle.
2. **[System Design & Data Contracts](./SYSTEM_DESIGN.md)** — Exact TypeScript entities, all 13 HTTP API endpoints, request/response schemas, Redis keys, PostgreSQL tables, and Firestore collections.
3. **[Business Logic & Workflows](./BUSINESS_LOGIC.md)** — End-to-end behavioral logic for whitelist validation, first-run admin claim, scrypt password rotation, session revocation, dashboard caching, SSRF-protected email webhooks, and search.
4. **[Sections & Pages Inventory](./SECTIONS_AND_PAGES.md)** — Route-by-route breakdown of all 8 landing sections, the 16-guide Documentation portal, the Engineering Blog, and the 3-tab Admin Console.
5. **[Components Catalog](./COMPONENTS.md)** — Reference directory for every component in `src/components/ui`, `shared`, `landing`, `docs`, `blog`, and `admin`.
6. **[UI & UX Design System](./UI_UX_DESIGN_SYSTEM.md)** — Color tokens, typography scale, spacing cadence, animated CTA buttons, header indicator physics, Radix `ScrollArea` scrolling UX, and copy standards.
7. **[Rules & Security Controls](./RULES_AND_SECURITY.md)** — Validation rules, Firestore security rules, API authentication, rate limiting, SSRF defenses, and engineering rules.
8. **[Docker & Local Operations Guide](./DOCKER_AND_LOCAL_RUN.md)** — Multi-stage Dockerfile, `docker-compose.yml` stack (`app`, `redis`, `postgres`), `.env` variables, Windows `.bat` script reference (`start.bat`, `restart.bat`, `stop.bat`), and E2E test execution.

## Repository File Map

```text
/
├── README.md                       # Project root overview & quickstart
├── Dockerfile                      # Multi-stage Node 22 Alpine production image
├── docker-compose.yml              # App + Redis 7 + PostgreSQL 16 local stack
├── .dockerignore                   # Docker build context exclusions
├── .env.example                    # Environment configuration template
├── start.bat                       # Windows start script (Docker or --local)
├── restart.bat                     # Windows restart script (clean stop + start + healthcheck)
├── stop.bat                        # Windows stop script (Docker + port 3000 cleanup)
├── server.ts                       # Express 4 entry point (dev Vite middleware / prod static SPA)
├── firebase-blueprint.json         # Firestore entity blueprints
├── firestore.rules                 # Production Firestore security rules
├── security_spec.md                # Security invariants & adversarial test matrix
├── docker/
│   └── postgres/
│       └── init.sql                # PostgreSQL 16 schema initialization DDL
├── docs/                           # Complete engineering documentation (*.md)
└── src/
    ├── App.tsx                     # Root Router, ThemeProvider, TooltipProvider, AppShellInner
    ├── index.css                   # Tailwind v4 tokens, animations, CTA & scrollbar styles
    ├── data/deployos.ts            # Source-verified docs (16), blog articles, MCP tools (16)
    ├── lib/                        # Client API wrapper (adminApi.ts), Firebase SDK, cn() utils
    ├── utils/                      # Pure search/TOC utilities & whitelist validation + tests
    ├── pages/                      # Top-level route views (Home, Docs, Blog, BlogPost, Admin)
    ├── components/                 # ui/, shared/, landing/, docs/, blog/, admin/
    └── server/                     # Express API router, store, hybrid cache, webhook, tests
```
