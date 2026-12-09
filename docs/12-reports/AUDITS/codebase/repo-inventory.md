# Repository Scan (automated evidence)

- Root: `deployos-web-builder`
- Files scanned: **90** (~15475 lines in text files)
- Ignored folders: .agent, .agents, .astro, .cache, .claude, .git, .idea, .next, .nuxt, .svelte-kit, .turbo, .venv, .vscode, __pycache__, build, coverage, dist, node_modules, out, playwright-report, storage, test-results, vendor, venv

## Detected technologies (signature-based — confirm by reading code)
- CVA (shadcn-style variants)
- Docker Compose
- ESLint
- ESLint config
- Express
- Firebase
- GSAP
- Motion
- Radix UI
- React
- React Router
- Redis client
- Tailwind CSS
- Tailwind CSS v4 (Vite plugin)
- TypeScript
- TypeScript config
- Vite
- Vite config

## Manifests
- `package.json`

## Scripts
- `dev`: `tsx server.ts`
- `start`: `node server.ts`
- `build`: `vite build`
- `preview`: `vite preview`
- `clean`: `rm -rf dist server.js`
- `lint`: `tsc --noEmit`
- `test`: `tsx --test src/server/api.test.ts src/server/e2e.test.ts src/utils/whitelist.test.ts src/utils/search.test.ts`

## Config files
- `docker-compose.yml` — Docker Compose
- `eslint.config.mjs` — ESLint config
- `tsconfig.json` — TypeScript config
- `vite.config.ts` — Vite config

## Test files (6)
- `firestore.rules.test.ts`
- `security_spec.md`
- `src/server/api.test.ts`
- `src/server/e2e.test.ts`
- `src/utils/search.test.ts`
- `src/utils/whitelist.test.ts`

## Environment files (key names only, values never read into docs)
- `.env`: NODE_ENV, PORT, APP_URL, GEMINI_API_KEY, ADMIN_PASSWORD, ADMIN_SESSION_SECRET, REDIS_URL, REDIS_PORT, POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_PORT, DATABASE_URL, EMAIL_WEBHOOK_URL, EMAIL_WEBHOOK_SECRET
- `.env.example`: NODE_ENV, PORT, APP_URL, GEMINI_API_KEY, ADMIN_PASSWORD, ADMIN_SESSION_SECRET, REDIS_URL, REDIS_PORT, POSTGRES_DB, POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_PORT, DATABASE_URL, EMAIL_WEBHOOK_URL, EMAIL_WEBHOOK_SECRET

## TODO/FIXME markers (0)
- none

## Identical file content
- none

## Same basename in several places (possible duplication — verify)
- `.env`: .env, .env.example

## Extensions
- `.tsx`: 45
- `.ts`: 17
- `.png`: 7
- `.json`: 5
- `.bat`: 3
- `.md`: 2
- `.dockerignore`: 1
- `.env`: 1
- `.example`: 1
- `.gitignore`: 1
- `.lock`: 1
- `.yml`: 1
- `.mjs`: 1
- `.rules`: 1
- `.html`: 1
- `.sql`: 1
- `.css`: 1

## Tree (depth 3)
```
├── docker/
│   └── postgres/
│       └── init.sql
├── docs/
│   ├── 00-control-center/
│   │   ├── ACTIVE_PLAN.md
│   │   ├── CHANGELOG.md
│   │   ├── CURRENT_BATCH.md
│   │   ├── MASTER_INDEX.md
│   │   ├── NEXT_ACTIONS.md
│   │   ├── PROJECT_OVERVIEW.md
│   │   ├── PROJECT_STATUS.md
│   │   └── WEE_OPERATING_GUIDE.md
│   ├── 01-project-knowledge/
│   │   └── PROJECT_PROFILE.md
│   ├── 06-planning/
│   │   └── DEPENDENCY_MAP.md
│   ├── 08-cross-layer-validation/
│   │   ├── ACCEPTED_RISKS.md
│   │   ├── CONFLICT_REGISTER.md
│   │   └── CONTRACT_REGISTRY.md
│   ├── 09-issues/
│   │   └── ISSUE_REGISTER.md
│   ├── 10-decisions/
│   │   └── ENGINEERING_DECISIONS.md
│   ├── 11-scripts/
│   │   ├── README.md
│   │   ├── TOOLKIT_VERSION
│   │   ├── _weelib.py
│   │   ├── batch.py
│   │   ├── changelog.py
│   │   ├── context_pack.py
│   │   ├── docs_index.py
│   │   ├── docs_validate.py
│   │   └── migrate_v1_docs.py
│   ├── 12-reports/
│   │   └── AUDITS/
│   ├── ARCHITECTURE.md
│   ├── BUSINESS_LOGIC.md
│   ├── COMPONENTS.md
│   ├── DOCKER_AND_LOCAL_RUN.md
│   ├── README.md
│   ├── RULES_AND_SECURITY.md
│   ├── SECTIONS_AND_PAGES.md
│   ├── SYSTEM_DESIGN.md
│   └── UI_UX_DESIGN_SYSTEM.md
├── public/
│   └── assets/
│       └── aistudio/
├── src/
│   ├── components/
│   │   ├── admin/
│   │   ├── blog/
│   │   ├── docs/
│   │   ├── landing/
│   │   ├── shared/
│   │   └── ui/
│   ├── data/
│   │   └── deployos.ts
│   ├── lib/
│   │   ├── adminApi.ts
│   │   ├── firebase.ts
│   │   └── utils.ts
│   ├── pages/
│   │   ├── AdminPage.tsx
│   │   ├── BlogPage.tsx
│   │   ├── BlogPostPage.tsx
│   │   ├── DocsPage.tsx
│   │   └── HomePage.tsx
│   ├── server/
│   │   ├── api.test.ts
│   │   ├── api.ts
│   │   ├── cache.ts
│   │   ├── e2e.test.ts
│   │   ├── store.ts
│   │   └── webhook.ts
│   ├── utils/
│   │   ├── search.test.ts
│   │   ├── search.ts
│   │   ├── whitelist.test.ts
│   │   └── whitelist.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── README.md
├── bun.lock
├── docker-compose.yml
├── eslint.config.mjs
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── firestore.rules.test.ts
├── index.html
├── metadata.json
├── package.json
├── restart.bat
├── security_spec.md
├── server.ts
├── start.bat
├── stop.bat
├── tsconfig.json
└── vite.config.ts
```
