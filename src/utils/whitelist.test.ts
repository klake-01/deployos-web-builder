import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_WHITELIST_INPUT,
  WHITELIST_ENVIRONMENT_OPTIONS,
  WHITELIST_ROLE_OPTIONS,
  WHITELIST_USE_CASE_OPTIONS,
  createWhitelistSubmission,
  formatSubmissionAsJson,
  hasValidationErrors,
  validateWhitelistInput,
  validateWhitelistStepOne,
  type WhitelistFormInput,
} from './whitelist';

test('validateWhitelistInput rejects empty or incomplete submissions', () => {
  const errors = validateWhitelistInput(INITIAL_WHITELIST_INPUT);
  assert.equal(hasValidationErrors(errors), true);
  assert.ok(errors.fullName);
  assert.ok(errors.email);
  assert.ok(errors.company);
  assert.ok(errors.projectNotes);
  assert.ok(errors.consent);
});

test('validateWhitelistStepOne gates profile fields cleanly before step two', () => {
  const invalidStepOne = validateWhitelistStepOne({
    fullName: 'A',
    email: 'bad-email',
    company: '',
  });
  assert.equal(hasValidationErrors(invalidStepOne), true);
  assert.ok(invalidStepOne.fullName);
  assert.ok(invalidStepOne.email);
  assert.ok(invalidStepOne.company);

  const validStepOne = validateWhitelistStepOne({
    fullName: 'Alex Rivera',
    email: 'alex@acme.dev',
    company: 'Acme Cloud',
  });
  assert.equal(hasValidationErrors(validStepOne), false);

  assert.equal(WHITELIST_ROLE_OPTIONS.length, 5);
  assert.equal(WHITELIST_USE_CASE_OPTIONS.length, 4);
  assert.equal(WHITELIST_ENVIRONMENT_OPTIONS.length, 4);
});

test('validateWhitelistInput rejects malformed email and empty AI agent selection', () => {
  const input: WhitelistFormInput = {
    fullName: 'Alex Rivera',
    email: 'not-an-email',
    company: 'Acme Cloud',
    role: 'Indie Founder',
    useCase: 'AI Agent Assisted Deployments',
    environment: 'Linux VPS ($10 to $20/mo)',
    aiAgents: [],
    projectNotes: 'Deploying 3 production APIs and Postgres on a single VPS.',
    consent: true,
  };
  const errors = validateWhitelistInput(input);
  assert.equal(hasValidationErrors(errors), true);
  assert.ok(errors.email);
  assert.ok(errors.aiAgents);
  assert.equal(errors.fullName, undefined);
  assert.equal(errors.company, undefined);
});

test('validateWhitelistInput accepts a complete payload and formats a valid submission', () => {
  const input: WhitelistFormInput = {
    fullName: '  Alex Rivera  ',
    email: '  ALEX@ACME.DEV ',
    company: ' Acme Cloud ',
    role: 'Indie Founder',
    useCase: 'AI Agent Assisted Deployments',
    environment: 'Linux VPS ($10 to $20/mo)',
    aiAgents: ['Claude Code', 'Cursor'],
    projectNotes: '  Running production APIs with zero downtime deploys and backups.  ',
    consent: true,
  };
  const errors = validateWhitelistInput(input);
  assert.equal(hasValidationErrors(errors), false);

  const sub = createWhitelistSubmission(input, new Date('2026-12-09T10:00:00.000Z'));
  assert.match(sub.id, /^WL-2026-[A-Z0-9]{4}$/);
  assert.equal(sub.fullName, 'Alex Rivera');
  assert.equal(sub.email, 'alex@acme.dev');
  assert.equal(sub.company, 'Acme Cloud');
  assert.equal(sub.status, 'Pending Review');

  const json = formatSubmissionAsJson(sub);
  assert.ok(json.includes('"email": "alex@acme.dev"'));
  assert.ok(json.includes('"status": "Pending Review"'));
});
