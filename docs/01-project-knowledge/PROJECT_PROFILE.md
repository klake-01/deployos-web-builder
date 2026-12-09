---
owner: wee-codebase-intelligence
purpose: Project profile, target domain, hosting platform, and environments
load: L2
tags: [profile, domain, deployos, hosting, environments]
last_verified: 2026-12-09
---
# Project Profile

- **Project Name**: DeployOS Web Platform & Operations Console (`deployos-web-builder`)
- **Creator / Owner**: Yassine CHOURAICHI (`klake-01`, https://www.yassinechouraichi.com)
- **Production Domain**: `https://deployos.yassinechouraichi.com`
- **Hosting / Deployment Target**: **DeployOS** (verified via DeployOS MCP; sibling production project `portfolio-chouraichi` runs on `yassinechouraichi.com` / `www.yassinechouraichi.com` under GitHub owner `klake-01`).
- **Market & Language**: Global developer & DevOps audience · English (`en`).
- **Primary Goal**: Production release of the DeployOS marketing platform, 16-guide documentation portal, 4-article engineering blog, whitelist onboarding flow, and private `/my-admin-deployos` console with full SEO/LLM discovery files and durable DeployOS PostgreSQL + Redis backing services.

## Environments
| Environment | URL | Runtime | Backing Services |
|---|---|---|---|
| Local Dev | `http://localhost:3000` | `tsx server.ts` (Vite middleware) | In-memory cache + `data/deployos-store.json` |
| Local Docker | `http://localhost:3000` | `docker compose up` (`node:22-alpine`) | `redis:7-alpine` + `postgres:16-alpine` |
| Production (DeployOS) | `https://deployos.yassinechouraichi.com` | DeployOS multi-service project (`Dockerfile` on port `3000`) | Managed DeployOS PostgreSQL 16 (`DATABASE_URL`) + Managed Redis 7 (`REDIS_URL`) |
