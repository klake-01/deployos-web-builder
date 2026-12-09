import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const rulesText = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-blueprint.json'), 'utf8')
) as {
  entities: Record<string, { required?: string[] }>;
  firestore: Record<string, { schema: string }>;
};

test('firebase-blueprint.json defines all required entities and collections', () => {
  assert.ok(blueprint.entities.WhitelistClient);
  assert.ok(blueprint.entities.AdminProfile);
  assert.ok(blueprint.entities.AdminAuditLog);

  assert.ok(blueprint.firestore['/whitelist_requests/{requestId}']);
  assert.ok(blueprint.firestore['/admins/{adminUid}']);
  assert.ok(blueprint.firestore['/admin_audit/{logId}']);
});

test('firestore.rules enforces default-deny safety net and verified admin isolation', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match\s+\/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.doesNotMatch(rulesText, /allow\s+read,\s*write:\s*if\s+true/);
  assert.doesNotMatch(rulesText, /allow\s+read:\s*if\s+true/);
});

test('firestore.rules enforces strict schema whitelisting, server timestamps, and immutable audit logs', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.submittedAt\s*==\s*request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt\s*==\s*request\.time/);
  assert.match(rulesText, /incoming\(\)\.status\s*==\s*'pending'/);
  assert.match(rulesText, /incoming\(\)\.adminNotes\s*==\s*''/);
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  assert.match(rulesText, /allow\s+update,\s*delete:\s*if\s+false;/);
});
