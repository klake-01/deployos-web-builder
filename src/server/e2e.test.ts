import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import { createApiRouter } from './api.ts';
import { createCacheLayer } from './cache.ts';
import {
  ALLOWED_AI_AGENTS,
  ALLOWED_ROLES,
  ALLOWED_SERVER_SETUPS,
  ALLOWED_STATUSES,
  ALLOWED_USE_CASES,
  DeployOSStore,
} from './store.ts';
import {
  AI_AGENT_OPTIONS,
  WHITELIST_ENVIRONMENTS,
  WHITELIST_ROLES,
  WHITELIST_USE_CASES,
} from '../utils/whitelist.ts';

const ROOT = process.cwd();

test('All project Markdown documentation files exist and contain zero broken relative links', () => {
  const requiredDocs = [
    'README.md',
    'security_spec.md',
    'docs/README.md',
    'docs/ARCHITECTURE.md',
    'docs/SYSTEM_DESIGN.md',
    'docs/BUSINESS_LOGIC.md',
    'docs/SECTIONS_AND_PAGES.md',
    'docs/COMPONENTS.md',
    'docs/UI_UX_DESIGN_SYSTEM.md',
    'docs/RULES_AND_SECURITY.md',
    'docs/DOCKER_AND_LOCAL_RUN.md',
  ];

  for (const rel of requiredDocs) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Missing required documentation file: ${rel}`);
    const content = fs.readFileSync(abs, 'utf8');
    assert.ok(content.trim().length > 200, `Documentation file is unexpectedly short: ${rel}`);
    assert.match(content, /^#\s+.+/m, `Documentation file missing top-level heading: ${rel}`);

    // Validate all relative markdown links resolve to existing files
    for (const match of content.matchAll(/\]\((\.\.?\/[^)#\s]+)\)/g)) {
      const target = match[1];
      const resolved = path.resolve(path.dirname(abs), target);
      assert.ok(
        fs.existsSync(resolved),
        `Broken relative link "${target}" inside ${rel} (resolved to ${resolved})`
      );
    }
  }
});

test('Docker environment files (Dockerfile, docker-compose.yml, .dockerignore, Postgres init.sql, .env.example) are complete and consistent', () => {
  const dockerfile = fs.readFileSync(path.join(ROOT, 'Dockerfile'), 'utf8');
  assert.match(dockerfile, /FROM node:22-alpine AS builder/);
  assert.match(dockerfile, /FROM node:22-alpine AS runner/);
  assert.match(dockerfile, /USER node/);
  assert.match(dockerfile, /HEALTHCHECK/);
  assert.match(dockerfile, /\/api\/health/);
  assert.match(dockerfile, /CMD \["node", "server\.ts"\]/);

  const dockerignore = fs.readFileSync(path.join(ROOT, '.dockerignore'), 'utf8');
  assert.match(dockerignore, /^node_modules$/m);
  assert.match(dockerignore, /^\.env$/m);
  assert.match(dockerignore, /^\/?data\/$/m);

  const compose = fs.readFileSync(path.join(ROOT, 'docker-compose.yml'), 'utf8');
  assert.match(compose, /^\s*app:/m);
  assert.match(compose, /^\s*redis:/m);
  assert.match(compose, /^\s*postgres:/m);
  assert.match(compose, /condition:\s*service_healthy/);
  assert.match(compose, /redis:\/\/redis:6379/);
  assert.match(compose, /deployos_data:/);
  assert.match(compose, /deployos_redis:/);
  assert.match(compose, /deployos_pgdata:/);
  assert.match(compose, /\/docker-entrypoint-initdb\.d\/01-init\.sql:ro/);

  const initSql = fs.readFileSync(path.join(ROOT, 'docker/postgres/init.sql'), 'utf8');
  for (const table of [
    'whitelist_requests',
    'client_email_logs',
    'admins',
    'email_webhook_settings',
    'admin_audit',
  ]) {
    assert.match(
      initSql,
      new RegExp(`CREATE TABLE IF NOT EXISTS ${table}\\b`),
      `Missing PostgreSQL table definition: ${table}`
    );
  }
  for (const val of [
    ...ALLOWED_ROLES,
    ...ALLOWED_USE_CASES,
    ...ALLOWED_SERVER_SETUPS,
    ...ALLOWED_STATUSES,
  ]) {
    assert.ok(initSql.includes(`'${val}'`), `PostgreSQL init.sql missing enum value: ${val}`);
  }

  const envExample = fs.readFileSync(path.join(ROOT, '.env.example'), 'utf8');
  for (const key of [
    'PORT=',
    'ADMIN_PASSWORD=',
    'REDIS_URL=',
    'POSTGRES_DB=',
    'POSTGRES_USER=',
    'POSTGRES_PASSWORD=',
    'EMAIL_WEBHOOK_URL=',
    'EMAIL_WEBHOOK_SECRET=',
  ]) {
    assert.ok(envExample.includes(key), `.env.example missing expected variable: ${key}`);
  }
});

test('Windows batch scripts (start.bat, restart.bat, stop.bat) exist with valid jump labels and lifecycle commands', () => {
  const scripts = ['start.bat', 'restart.bat', 'stop.bat'] as const;

  for (const file of scripts) {
    const content = fs.readFileSync(path.join(ROOT, file), 'utf8');
    assert.match(content, /^@echo off/i, `${file} should begin with @echo off`);
    assert.match(content, /cd \/d "%~dp0"/i, `${file} should resolve script root directory`);
    assert.match(content, /--help/i, `${file} should support --help`);

    // Verify every goto/call :label target actually exists in the script
    const definedLabels = new Set(
      [...content.matchAll(/^:([A-Za-z0-9_]+)\s*$/gm)].map((m) => m[1].toLowerCase())
    );
    for (const m of content.matchAll(/\b(?:goto|call)\s+:([A-Za-z0-9_]+)/gi)) {
      const target = m[1].toLowerCase();
      assert.ok(
        definedLabels.has(target),
        `${file} references undefined batch label :${m[1]}`
      );
    }
  }

  const startBat = fs.readFileSync(path.join(ROOT, 'start.bat'), 'utf8');
  assert.match(startBat, /docker compose up -d/i);
  assert.match(startBat, /\/api\/health/i);
  assert.match(startBat, /--local/i);

  const restartBat = fs.readFileSync(path.join(ROOT, 'restart.bat'), 'utf8');
  assert.match(restartBat, /stop\.bat/i);
  assert.match(restartBat, /start\.bat/i);

  const stopBat = fs.readFileSync(path.join(ROOT, 'stop.bat'), 'utf8');
  assert.match(stopBat, /docker compose down/i);
  assert.match(stopBat, /--volumes/i);
});

test('Cross-layer schema enums stay 100% synchronized across Frontend, Backend Store, Firestore Blueprint, and Firestore Rules', () => {
  assert.deepEqual([...WHITELIST_ROLES], [...ALLOWED_ROLES]);
  assert.deepEqual([...WHITELIST_USE_CASES], [...ALLOWED_USE_CASES]);
  assert.deepEqual([...WHITELIST_ENVIRONMENTS], [...ALLOWED_SERVER_SETUPS]);
  assert.deepEqual([...AI_AGENT_OPTIONS], [...ALLOWED_AI_AGENTS]);

  const blueprint = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'firebase-blueprint.json'), 'utf8')
  ) as {
    entities: {
      WhitelistClient: {
        properties: Record<string, { enum?: string[] }>;
      };
    };
  };
  const props = blueprint.entities.WhitelistClient.properties;
  assert.deepEqual(props.role.enum, [...ALLOWED_ROLES]);
  assert.deepEqual(props.useCase.enum, [...ALLOWED_USE_CASES]);
  assert.deepEqual(props.serverSetup.enum, [...ALLOWED_SERVER_SETUPS]);
  assert.deepEqual(props.status.enum, [...ALLOWED_STATUSES]);

  const rules = fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8');
  for (const val of [
    ...ALLOWED_ROLES,
    ...ALLOWED_USE_CASES,
    ...ALLOWED_SERVER_SETUPS,
    ...ALLOWED_AI_AGENTS,
    ...ALLOWED_STATUSES,
  ]) {
    assert.ok(rules.includes(`'${val}'`), `firestore.rules missing enum value: ${val}`);
  }
});

test('All external module imports in src/ and server.ts are declared in package.json', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const declared = new Set([
    ...Object.keys(pkg.dependencies ?? {}),
    ...Object.keys(pkg.devDependencies ?? {}),
  ]);

  const imports = new Set<string>();
  const scanFile = (filePath: string) => {
    const text = fs.readFileSync(filePath, 'utf8');
    for (const m of text.matchAll(/from\s+['"]([^'"]+)['"]/g)) {
      const mod = m[1];
      if (!mod.startsWith('.') && !mod.startsWith('node:') && !mod.startsWith('@/')) {
        const pkgName = mod.startsWith('@')
          ? mod.split('/').slice(0, 2).join('/')
          : mod.split('/')[0];
        imports.add(pkgName);
      }
    }
  };

  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) scanFile(full);
    }
  };

  walk(path.join(ROOT, 'src'));
  scanFile(path.join(ROOT, 'server.ts'));

  const missing = [...imports].filter((dep) => !declared.has(dep));
  assert.deepEqual(missing, [], `Missing package.json dependencies: ${missing.join(', ')}`);
});

test('API health metadata, structured JSON 404, and atomic disk persistence survive store restart', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'deployos-e2e-'));
  const storePath = path.join(tmpDir, 'deployos-store.json');

  const store1 = new DeployOSStore({ filePath: storePath });
  const cache1 = createCacheLayer('');
  const api1 = createApiRouter({
    store: store1,
    cache: cache1,
    sessionSecret: 'e2e-persistence-secret-0123456789',
  });

  const app = express();
  app.use(express.json({ limit: '64kb' }));
  app.use('/api', api1.router);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Ephemeral port bind failed');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    // 1. Rich /api/health contract
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as {
      ok: boolean;
      status: string;
      cache: string;
      timestamp: string;
    };
    assert.equal(health.ok, true);
    assert.equal(health.status, 'healthy');
    assert.equal(health.cache, 'memory');
    assert.ok(!Number.isNaN(Date.parse(health.timestamp)));

    // 2. Structured JSON 404 on unknown /api/* paths
    const notFoundRes = await fetch(`${baseUrl}/api/non-existent-endpoint`);
    assert.equal(notFoundRes.status, 404);
    assert.match(notFoundRes.headers.get('content-type') ?? '', /application\/json/);
    const notFoundJson = (await notFoundRes.json()) as { error: string };
    assert.equal(notFoundJson.error, 'API route not found.');

    // 3. Persist admin + client to disk and verify fresh store reload recovers full state
    const setupRes = await fetch(`${baseUrl}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ops@deployos.dev',
        password: 'PersistCheck!2026',
        confirmPassword: 'PersistCheck!2026',
      }),
    });
    assert.equal(setupRes.status, 201);

    const wlRes = await fetch(`${baseUrl}/api/whitelist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Devon Brooks',
        email: 'devon@scalebox.dev',
        company: 'ScaleBox',
        role: 'Platform Engineer',
        useCase: 'Monitoring & Zero Downtime Rollouts',
        serverSetup: 'Dedicated Bare Metal Server',
        aiAgents: ['Claude Code', 'Custom MCP Client'],
        notes: 'Migrating 6 internal microservices to DeployOS with automated blue green rollbacks.',
        source: 'modal_dialog',
      }),
    });
    assert.equal(wlRes.status, 201);
    const { client } = (await wlRes.json()) as { client: { id: string } };

    // Reload a brand-new DeployOSStore instance from disk (simulating Docker container restart)
    const reloaded = new DeployOSStore({ filePath: storePath });
    assert.equal(reloaded.isAdminConfigured(), true);
    assert.equal(reloaded.verifyAdminPassword('PersistCheck!2026').valid, true);
    const restoredClient = reloaded.getClientById(client.id);
    assert.ok(restoredClient);
    assert.equal(restoredClient.company, 'ScaleBox');
    assert.equal(restoredClient.status, 'pending');
  } finally {
    await cache1.close();
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
