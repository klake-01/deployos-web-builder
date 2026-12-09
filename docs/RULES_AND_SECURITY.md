---
owner: project
purpose: Firestore rules, API auth, rate limits, SSRF rules, and coding invariants
load: L3
tags: [reference, project-docs]
last_verified: 2026-12-09
---
# Rules, Validation & Security Controls

This document consolidates every operational rule, security control, database invariant, and engineering convention enforced in DeployOS.

## 1. Backend API Security Rules (`src/server/api.ts`)

1. **Request Size Cap**: `express.json({ limit: '64kb' })` prevents oversized JSON payload DoS.
2. **Strict Input Validation**: Every `POST /api/whitelist`, `POST /api/admin/setup`, `POST /api/admin/password`, `PATCH /api/admin/clients/:id`, `PUT /api/admin/webhook`, and `POST /api/admin/clients/:id/email` call validates types, character lengths, regex formats, and strict enum allowlists before touching storage.
3. **Password Hashing**: Administrator passwords are never stored in plaintext. `src/server/store.ts` derives 64-byte keys using `crypto.scryptSync` with a unique 16-byte random salt per password and compares hashes with `crypto.timingSafeEqual`.
4. **One-Time Setup Lock**: `POST /api/admin/setup` permanently locks itself (`409 Conflict`) once an initial admin credential exists or `ADMIN_PASSWORD` is configured via environment variable.
5. **Signed Revocable Sessions**:
   - Tokens are signed with HMAC-SHA256 (`ADMIN_SESSION_SECRET` or ephemeral 256-bit startup key).
   - Validated via constant-time signature check, expiration (`8h`), active cache lookup (`sess:<jti>`), AND password version match (`pwdVer`).
   - Rotating the password revokes **every** existing session immediately (`delByPrefix('sess:')`).
6. **Rate Limiting (Redis or Memory TTL)**:
   - `POST /api/admin/login`: max **12 attempts / 15 min / IP** (`429 Too Many Requests`), cleared on successful sign-in.
   - `POST /api/whitelist`: max **20 submissions / 15 min / IP**.
   - `POST /api/admin/clients/:id/email`: max **30 sends / 15 min / IP**.
7. **Secret Non-Disclosure**: `GET /api/admin/status` never leaks hashes or emails; `GET /api/admin/webhook` returns `hasSecret: boolean` and **never** returns the raw webhook signing secret.
8. **Structured JSON 404**: Any unmatched `/api/*` path returns HTTP `404` JSON instead of falling through to SPA HTML.

---

## 2. Outbound Email Webhook SSRF Rules (`src/server/webhook.ts`)

To prevent Server-Side Request Forgery (SSRF) when administrators configure a contact webhook:
- **HTTPS Only**: Rejects `http://` and all non-HTTPS schemes.
- **No Embedded Credentials**: Rejects URLs containing `username:password@`.
- **Blocked Hostnames**: Rejects `localhost`, `*.localhost`, `*.local`, `*.internal`, `metadata`, `metadata.google.internal`, and non-FQDN single-label hosts.
- **Blocked IP Ranges**: Rejects IPv4 `0.0.0.0/8`, `10.0.0.0/8`, `100.64.0.0/10`, `127.0.0.0/8`, `169.254.0.0/16` (cloud metadata), `172.16.0.0/12`, `192.168.0.0/16`, `192.0.0.0/24`, `198.18.0.0/15`, `224.0.0.0/4+`, and IPv6 `::`, `::1`, `fc00::/7`, `fe80::/10`, and IPv4-mapped `::ffff:*`.
- **Live DNS Verification**: Resolves all DNS A/AAAA records prior to dispatch and rejects the request if any record maps to a private/blocked IP.
- **No Redirect Following**: Calls `fetch(..., { redirect: 'error' })` to block 3xx redirect bypasses into internal networks.
- **Payload Authenticity**: Signs payloads with `X-DeployOS-Signature: sha256=<HMAC_SHA256(secret, "${timestamp}.${rawBody}")>` and bounds request execution with an 8-second `AbortController` timeout.

---

## 3. Firestore Security Rules (`firestore.rules` & `security_spec.md`)

1. **Global Default-Deny**: `match /{document=**} { allow read, write: if false; }`.
2. **PII Isolation**: Only verified admins (`request.auth != null && request.auth.token.email_verified == true && isAdmin()`) can `get`, `list`, `update`, or `delete` `/whitelist_requests/{requestId}`.
3. **Strict Public Create**: Anonymous visitors may only `create` a `/whitelist_requests/{requestId}` document when:
   - `requestId` matches `^[a-zA-Z0-9_-]{1,128}$`.
   - Exact 13-field allowlist (`keys().hasAll(...) && keys().hasOnly(...)`) — no shadow keys permitted.
   - `status == 'pending'` and `adminNotes == ''`.
   - `submittedAt == request.time` and `updatedAt == request.time`.
   - All enum fields (`role`, `useCase`, `serverSetup`, `aiAgents`, `source`) match the canonical allowlists.
4. **Immutable Fields on Update**: Admin updates may only mutate `status`, `adminNotes`, and `updatedAt`; `email`, `submittedAt`, and `source` are permanently immutable.
5. **Append-Only Audit Trail**: `/admin_audit/{logId}` unconditionally denies `update` and `delete`.

---

## 4. Schema & Enum Synchronization Rule

All four persistence & validation layers MUST define identical values for `role`, `useCase`, `serverSetup`, `aiAgents`, and `status`:
1. Frontend: `src/utils/whitelist.ts`
2. Backend Express Store: `src/server/store.ts`
3. Firestore Rules & Blueprint: `firestore.rules` + `firebase-blueprint.json`
4. PostgreSQL Schema: `docker/postgres/init.sql`

This invariant is verified automatically in `src/server/e2e.test.ts` on every `npm test` run.

---

## 5. Engineering & Repository Rules

- **No Secrets in Git**: Never commit `.env`, `data/deployos-store.json`, or raw API/webhook secrets. Always update `.env.example` with blank placeholders.
- **Atomic File Writes**: Local store updates write to `.tmp` (`0o600`) and atomically `fs.renameSync` to prevent partial writes.
- **Zero-Hyphen Prose**: Keep user-facing copy free of em-dashes and en-dashes.
- **Build & Test Gate**: Before shipping changes, `npm run lint`, `npm run build`, and `npm test` must all pass cleanly with 0 errors.
