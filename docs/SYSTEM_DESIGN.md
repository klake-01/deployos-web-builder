---
owner: project
purpose: Data models, REST API contracts, Redis keyspace, and PostgreSQL DDL
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# System Design & Data Contracts

This document defines the canonical data structures, REST API contract, caching keyspace, PostgreSQL DDL schema, and Firestore collections used across DeployOS.

## 1. Core Domain Entities

### `ClientRecord` (`src/server/store.ts`)

Represents a prospective DeployOS customer who completed the Private Access Whitelist form.

| Field | Type | Constraints |
| --- | --- | --- |
| `id` | `string` | `^[a-zA-Z0-9_-]{3,128}$` (e.g. `WL_2026_ABCD` or `wl_<ts>_<hex>`) |
| `fullName` | `string` | 2 to 120 characters, trimmed |
| `email` | `string` | 5 to 180 characters, lowercase, valid email format |
| `company` | `string` | 2 to 140 characters, trimmed |
| `role` | `WhitelistRole` | One of 5 allowed roles (see Enum Reference below) |
| `useCase` | `WhitelistUseCase` | One of 4 allowed use cases |
| `serverSetup` | `WhitelistEnvironment` | One of 4 allowed infrastructure profiles |
| `aiAgents` | `AiAgentOption[]` | 1 to 5 items from the 5 allowed AI coding agent options |
| `notes` | `string` | 10 to 2000 characters describing stack & deployment scope |
| `status` | `ClientStatus` | `'pending' \| 'approved' \| 'waitlisted' \| 'archived'` (defaults to `'pending'`) |
| `adminNotes` | `string` | 0 to 2000 characters (internal admin review notes) |
| `source` | `string` | `'landing_inline' \| 'modal_dialog' \| 'admin_manual'` |
| `submittedAt` | `string` | ISO-8601 UTC timestamp (immutable) |
| `updatedAt` | `string` | ISO-8601 UTC timestamp |
| `emailHistory` | `ClientEmailLog[]` | Latest 30 direct email webhook attempts (newest first) |

### Enum Reference (Single Source of Truth)

Enforced identically across `src/utils/whitelist.ts`, `src/server/store.ts`, `firestore.rules`, `firebase-blueprint.json`, and `docker/postgres/init.sql`:

- **Roles**: `Solo Builder`, `Indie Founder`, `Engineering Lead`, `Agency / Studio`, `Platform Engineer`
- **Use Cases**: `Single VPS Production Apps`, `AI Agent Assisted Deployments`, `Client Apps & Managed Databases`, `Monitoring & Zero Downtime Rollouts`
- **Server Setups**: `Linux VPS ($10 to $20/mo)`, `Dedicated Bare Metal Server`, `Multiple Client Servers`, `Evaluating Setup First`
- **AI Agents**: `Claude Code`, `OpenAI Codex`, `Cursor`, `Custom MCP Client`, `Not using AI agents yet`
- **Client Statuses**: `pending`, `approved`, `waitlisted`, `archived`

### `ClientEmailLog`

| Field | Type | Description |
| --- | --- | --- |
| `id` | `string` | `eml_<ts>_<hex>` |
| `to` | `string` | Client recipient email address |
| `subject` | `string` | 2 to 160 characters |
| `messagePreview` | `string` | First 180 characters of dispatched body |
| `template` | `string` | Template identifier (e.g. `whitelist_approved`, `custom`) |
| `status` | `'sent' \| 'failed'` | Delivery outcome |
| `httpStatus` | `number \| null` | Upstream webhook HTTP status code |
| `errorMessage` | `string` | Error snippet on failure, empty string on success |
| `sentAt` | `string` | ISO-8601 UTC timestamp |
| `sentBy` | `string` | Authenticated admin email |

### `AuditEntry`

Append-only operational log (capped at latest 100 entries in local store, unbounded in PostgreSQL & Firestore):
- Allowed actions: `client_status_updated`, `client_notes_updated`, `client_deleted`, `client_email_sent`, `webhook_updated`, `password_changed`, `admin_login`, `client_exported`.

---

## 2. REST API Contract (`/api/*`)

All request and response payloads use `application/json` (64 KB request body limit). Protected endpoints require `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Rate Limit | Cache Impact | Summary |
| --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | None | Read `cache.backend` | Liveness & cache backend check (`{ ok, status, cache, timestamp }`) |
| `POST` | `/api/whitelist` | Public | 20 / 15m per IP | Invalidates `cache:admin:dashboard` | Validates & stores new client whitelist request; triggers optional webhook alert |
| `GET` | `/api/admin/status` | Public | None | None | Returns `{ configured, envManaged }` without leaking hashes or emails |
| `POST` | `/api/admin/setup` | Public (1-time) | None | Sets `sess:<jti>`, clears dashboard cache | Claims initial admin password (`scrypt`), permanently locks (`409`) once set |
| `POST` | `/api/admin/login` | Public | 12 / 15m per IP | Sets `sess:<jti>`, clears login counter on success | Verifies password, returns 8h signed Bearer token |
| `POST` | `/api/admin/logout` | Admin | None | Deletes `sess:<jti>` | Immediately revokes active admin session |
| `GET` | `/api/admin/me` | Admin | None | None | Returns active admin email, `envManaged`, and `passwordUpdatedAt` |
| `POST` | `/api/admin/password` | Admin | None | Deletes all `sess:*`, issues fresh token | Verifies current password, rotates hash, increments `pwdVer`, revokes all prior sessions |
| `GET` | `/api/admin/dashboard` | Admin | None | Read/Write `cache:admin:dashboard` (30s TTL) | Returns KPI counts, 7-day volume, approval rate, breakdowns, recent clients & audit |
| `GET` | `/api/admin/clients` | Admin | None | None | Lists clients filtered by `?status=` and `?search=` sorted newest-first |
| `PATCH` | `/api/admin/clients/:id` | Admin | None | Invalidates `cache:admin:dashboard` | Updates `status` and/or `adminNotes` and appends audit log |
| `DELETE` | `/api/admin/clients/:id` | Admin | None | Invalidates `cache:admin:dashboard` | Permanently removes client record and appends audit log |
| `GET` | `/api/admin/webhook` | Admin | None | None | Returns public webhook config (`hasSecret` boolean; never returns raw secret) |
| `PUT` | `/api/admin/webhook` | Admin | None | Invalidates `cache:admin:dashboard` | Validates HTTPS non-private URL and updates webhook configuration |
| `POST` | `/api/admin/webhook/test` | Admin | None | None | Sends signed `webhook.test` event to verify upstream endpoint connectivity |
| `POST` | `/api/admin/clients/:id/email` | Admin | 30 / 15m per IP | Invalidates `cache:admin:dashboard` | Dispatches signed `client.email.send` webhook and logs outcome in `emailHistory` |

---

## 3. Redis Keyspace Design (`src/server/cache.ts`)

| Key Pattern | TTL | Value | Purpose |
| --- | --- | --- | --- |
| `sess:<32-hex-jti>` | `28800s` (8h) | `{ email, pwdVer }` | Server-side session revocation whitelist |
| `cache:admin:dashboard` | `30s` | `AdminDashboardData` | Cached KPI and breakdown aggregation |
| `rl:login:<ip>` | `900s` (15m) | Integer counter | Brute-force protection (max 12 attempts) |
| `rl:whitelist:<ip>` | `900s` (15m) | Integer counter | Public form spam throttle (max 20 submits) |
| `rl:admin-email:<ip>` | `900s` (15m) | Integer counter | Outbound webhook email throttle (max 30 sends) |

---

## 4. Database Schemas

### PostgreSQL 16 (`docker/postgres/init.sql`)
- `whitelist_requests` — Primary client requests table with `CHECK` constraints mirroring all allowed enums, plus indexes on `(status)`, `(submitted_at DESC)`, and `(LOWER(email))`.
- `client_email_logs` — Foreign-key child table (`ON DELETE CASCADE`) recording every direct email dispatch per client.
- `admins` — Salted scrypt credential hashes and monotonic `password_version`.
- `email_webhook_settings` — Singleton row (`CHECK (id = 1)`) storing webhook endpoint and sender metadata.
- `admin_audit` — Append-only operational audit log indexed on `(created_at DESC)`.

### Firebase Firestore (`firebase-blueprint.json` & `firestore.rules`)
- `/whitelist_requests/{requestId}` — Public create (strict schema, `status == 'pending'`, `adminNotes == ''`, server timestamps); verified admin-only read/list/update/delete.
- `/admins/{adminUid}` — Owner-managed verified administrator profiles.
- `/admin_audit/{logId}` — Admin-only read/create; updates and deletes unconditionally denied.
