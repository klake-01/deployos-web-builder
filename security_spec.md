# DeployOS Security Specification (Phase 0)

## Data Invariants

1. **PII Isolation**: Client records in `/whitelist_requests/{requestId}` contain personally identifiable information (`fullName`, `email`, `company`, `notes`). Read, list, update, and delete operations are strictly limited to verified administrators (`isAdmin()`).
2. **Public Submission Integrity**: Public visitors may only `create` a new `/whitelist_requests/{requestId}` document when `requestId` passes `isValidId()`, all required fields exist with no shadow keys, `status` is strictly `'pending'`, `adminNotes` is strictly `''`, `aiAgents` is bounded to 1–5 allowed values, and `submittedAt == request.time` and `updatedAt == request.time`.
3. **Immutable Fields**: Once created, `submittedAt`, `email`, and `source` cannot be altered on update.
4. **Admin Verification**: Admin authorization requires `request.auth != null && request.auth.token.email_verified == true` and either the bootstrapped owner email or a verified `/admins/{uid}` document.
5. **Append-Only Audit Trail**: `/admin_audit/{logId}` documents can only be read and created by verified admins and can never be updated or deleted.

## Adversarial Payloads ("Dirty Dozen")

1. **Shadow Field Injection on Create**: `{ ...validClient, isAdmin: true, roleOverride: "root" }` -> MUST be denied by `keys().hasOnly(...)`.
2. **Self-Approved Status on Create**: `{ ...validClient, status: "approved" }` -> MUST be denied by `data.status == 'pending'`.
3. **Injected Admin Notes on Create**: `{ ...validClient, adminNotes: "pre-approved" }` -> MUST be denied by `data.adminNotes == ''`.
4. **Oversized Document ID Poisoning**: `/whitelist_requests/<200-char-junk-id>` -> MUST be denied by `isValidId(requestId)`.
5. **Unbounded Notes Payload**: `{ ...validClient, notes: "x".repeat(5000) }` -> MUST be denied by `data.notes.size() <= 2000`.
6. **Spoofed Backdated Timestamp**: `{ ...validClient, submittedAt: "2020-01-01T00:00:00Z" }` -> MUST be denied by `data.submittedAt == request.time`.
7. **Unverified Admin Email Spoof**: Authenticated token with `email == ownerEmail` and `email_verified == false` -> MUST be denied by `request.auth.token.email_verified == true`.
8. **Non-Admin PII Read**: Signed-in standard user reading `/whitelist_requests/{id}` -> MUST be denied by `isAdmin()`.
9. **Non-Admin Collection Scrape**: Signed-in standard user listing `/whitelist_requests` -> MUST be denied by `isAdmin()`.
10. **Immutable Email Mutation on Update**: Admin update attempting to alter `email` or `submittedAt` -> MUST be denied by `affectedKeys().hasOnly(['status', 'adminNotes', 'updatedAt'])` and equality invariants.
11. **Invalid AI Agents Array**: `{ ...validClient, aiAgents: ["ArbitraryScript", "x", "y", "z", "a", "b"] }` -> MUST be denied by `.size() <= 5 && .hasOnly([...])`.
12. **Audit Log Tampering**: Admin attempting to `update` or `delete` `/admin_audit/{logId}` -> MUST be denied by `allow update, delete: if false;`.
