---
owner: project
purpose: Whitelist onboarding, admin auth, cache invalidation, and webhook logic
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# Business Logic & Operational Workflows

This guide documents the deterministic logic implemented across frontend utilities (`src/utils/*`) and backend services (`src/server/*`).

## 1. Whitelist Onboarding Workflow

### Two-Step Progressive Validation (`src/utils/whitelist.ts` & `WhitelistRequestDialog.tsx`)
The whitelist form operates in two modes:
- **Modal Mode** (`mode="modal"`): Splits input into **Step 1 (Your Details)** and **Step 2 (Stack & Scope)** with an interactive progress bar and back/continue navigation.
- **Inline Landing Mode** (`mode="inline"`): Displays both sections together inside the landing page's final conversion section (`#request-access`).

Validation rules:
1. **Step 1 Gate (`validateWhitelistStepOne`)**:
   - `fullName`: trimmed length >= 2 (server enforces <= 120).
   - `email`: normalized to lowercase, matched against `/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/`.
   - `company`: trimmed length >= 2 (server enforces <= 140).
2. **Step 2 & Full Submission (`validateWhitelistInput`)**:
   - Includes all Step 1 checks.
   - `aiAgents`: must select 1 to 5 valid agent options.
   - `projectNotes`: trimmed length >= 10 (server enforces <= 2000).
   - `consent`: explicit opt-in checkbox must be checked (`true`).
3. **Scroll-to-First-Error Behavior**:
   - When validation fails in modal mode, `scrollFirstErrorIntoView()` locates the first `[aria-invalid="true"]` or `[role="alert"]` node inside the Radix `ScrollArea` viewport and smoothly scrolls it into view.

### Submission Execution & Dual Persistence
When a valid submission is triggered:
1. Generates a client reference ID (`WL-<YEAR>-<4CHAR>`) sanitized for safe document IDs (`[^a-zA-Z0-9_-]` -> `_`).
2. Executes `POST /api/whitelist` and `createWhitelistRequestInFirestore()` via `Promise.allSettled`.
3. Server write (`POST /api/whitelist`) is authoritative: if it succeeds, the submission is also cached in `localStorage` (`deployos_whitelist_requests_v1`, deduplicated by lowercase email) so the user can export JSON or inspect their receipt immediately.
4. If the admin has configured an HTTPS email webhook with `notifyOnNewRequest: true`, the backend dispatches a non-blocking `whitelist.submitted` notification event.

---

## 2. Administrator Authentication & Password Rotation

### First-Run Claim Flow (`/my-admin-deployos`)
1. On load, `AdminPage` calls `GET /api/admin/status` -> `{ configured, envManaged }`.
2. If `configured === false` (no `ADMIN_PASSWORD` env var and no saved hash in `deployos-store.json`), `AdminAuthGate` renders the **Initial Setup** form.
3. `POST /api/admin/setup` validates email + password (8–128 chars, matching confirmation), derives a 64-byte `scrypt` hash with a random 16-byte salt, saves `passwordVersion: 1`, logs `admin_login` to audit, and returns a signed 8-hour Bearer token.
4. Once claimed, subsequent calls to `POST /api/admin/setup` unconditionally return `409 Conflict`.

### Token Signing, Verification & Instant Revocation
Tokens use a compact `<base64url(payload)>.<base64url(hmac-sha256)>` format containing `{ jti, email, pwdVer, exp }`:
- Verified with `crypto.timingSafeEqual` on the HMAC signature.
- Verified for expiration (`Date.now() < payload.exp`).
- Verified against the cache layer (`sess:<jti>` must still exist) AND against `store.getAdminMeta().passwordVersion` (`payload.pwdVer === currentMeta.passwordVersion`).
- **Logout (`POST /api/admin/logout`)** deletes `sess:<jti>` immediately.
- **Password Rotation (`POST /api/admin/password`)** verifies the current password via `scrypt`, saves the new hash, increments `passwordVersion`, purges **all** `sess:*` cache keys via `cache.delByPrefix('sess:')`, and issues a brand-new token solely for the caller.
- If `ADMIN_PASSWORD` is supplied via server environment variable, password rotation via UI returns `409` and clearly indicates environment-managed credentials.

---

## 3. Dashboard Aggregation & Cache Invalidation

`DeployOSStore.getDashboardSummary()` computes:
- Total client count and per-status counts (`pending`, `approved`, `waitlisted`, `archived`).
- `last7Days`: submissions within the trailing 7-day rolling window.
- `approvalRate`: `Math.round((approved / total) * 100)` (0 when empty).
- Sorted frequency breakdowns across `roles`, `useCases`, and `aiAgents`.
- `recentClients` (top 6 newest) and `recentActivity` (top 10 audit records).

`GET /api/admin/dashboard` caches this payload under `cache:admin:dashboard` for **30 seconds**. Every mutating operation (`POST /api/whitelist`, `POST /api/admin/setup`, `POST /api/admin/login`, `POST /api/admin/password`, `PATCH /api/admin/clients/:id`, `DELETE /api/admin/clients/:id`, `PUT /api/admin/webhook`, `POST /api/admin/clients/:id/email`) explicitly deletes `cache:admin:dashboard` so dashboard KPIs are always immediately consistent after changes.

---

## 4. Direct Client Email Contact Webhook (`src/server/webhook.ts`)

DeployOS lets administrators email whitelist applicants directly from the Clients detail drawer without embedding third-party SMTP credentials inside the browser:
1. **SSRF Protection (`validateWebhookUrl` + `verifyPublicDnsResolution`)**:
   - Requires `https:` protocol only (rejects `http:`, `file:`, etc.).
   - Rejects embedded credentials (`https://user:pass@...`), `localhost`, `.local`, `.internal`, cloud metadata hosts (`169.254.169.254`, `metadata.google.internal`), and all RFC1918/loopback/link-local/CGNAT/ULA IPv4 & IPv6 ranges.
   - Performs live DNS resolution (`dns.lookup(..., { all: true })`) before dispatch and verifies every resolved address is public.
   - Sets `redirect: 'error'` on `fetch` so an attacker cannot redirect a public URL to an internal IP.
2. **Cryptographic Signing**:
   - Every outgoing POST includes `X-DeployOS-Event`, `X-DeployOS-Timestamp` (Unix seconds), and (when a signing secret is configured) `X-DeployOS-Signature: sha256=<HMAC_SHA256(secret, "${timestamp}.${rawBody}")>`.
3. **Timeout & Audit Logging**:
   - Enforces an 8-second `AbortController` timeout.
   - Records every attempt (`sent` or `failed`, HTTP status, error snippet, actor email, timestamp) in `client.emailHistory` (latest 30 per client) and `admin_audit`.

---

## 5. Documentation, Blog & Command Search Logic (`src/utils/search.ts`)

- **`getDocBySlug(slug)`**: Resolves `/docs/:slug` deterministically, falling back to the first guide (`overview`) when slug is absent or unknown.
- **`getAdjacentDocs(slug)`**: Returns `{ previous, next, index, total }` for sequential bottom pagination across all 16 guides.
- **`extractDocHeadings(doc)`**: Extracts all `heading` blocks and generates URL-safe anchor IDs for the right-hand "On This Page" scroll-spy rail.
- **`filterMcpTools(group, query)`**: Filters the 16 MCP tools by category (`All`, `Shared`, `Deploy`, `Database`, `Env / Ops`) and full-text query across tool name, description, and risk level.
- **`searchAllContent(query)`**: Powers the `Cmd+K` / `Ctrl+K` unified command palette across all 16 docs guides, 16 MCP tools, and engineering blog articles.
