import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { createApiRouter } from './api.ts';
import { createCacheLayer } from './cache.ts';
import { PgPersistenceAdapter, type PgQueryable, type PgQueryResult } from './pgAdapter.ts';
import { DeployOSStore } from './store.ts';

async function startTestServer() {
  const store = new DeployOSStore({ filePath: null });
  const cache = createCacheLayer('');
  const api = createApiRouter({
    store,
    cache,
    sessionSecret: 'test-session-secret-0123456789abcdef',
  });

  const app = express();
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', api.router);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') {
    throw new Error('Failed to bind ephemeral port');
  }
  const baseUrl = `http://127.0.0.1:${address.port}`;

  return {
    baseUrl,
    store,
    cache,
    close: async () => {
      await cache.close();
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    },
  };
}

const VALID_CLIENT = {
  fullName: 'Maya Lin',
  email: 'maya@orbitstack.io',
  company: 'OrbitStack',
  role: 'Indie Founder',
  useCase: 'Single VPS Production Apps',
  serverSetup: 'Linux VPS ($10 to $20/mo)',
  aiAgents: ['Claude Code', 'Cursor'],
  notes: 'Running 3 Node and Postgres SaaS apps on Hetzner and want calm zero downtime deploys.',
  source: 'landing_inline',
};

test('End-to-end whitelist submission, validation, admin setup, client management, caching, and password rotation', async () => {
  const previousEnvPass = process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_PASSWORD;

  const srv = await startTestServer();
  try {
    // 1. Health endpoint works
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = (await healthRes.json()) as { ok: boolean };
    assert.equal(healthBody.ok, true);

    // 2. Public whitelist validation rejects malformed requests
    const badRes = await fetch(`${srv.baseUrl}/api/whitelist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...VALID_CLIENT,
        email: 'not-an-email',
        notes: 'short',
      }),
    });
    assert.equal(badRes.status, 400);

    const badEnumRes = await fetch(`${srv.baseUrl}/api/whitelist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...VALID_CLIENT,
        role: 'SuperHacker',
      }),
    });
    assert.equal(badEnumRes.status, 400);

    // 3. Public whitelist accepts valid request and persists
    const createRes = await fetch(`${srv.baseUrl}/api/whitelist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_CLIENT),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as {
      ok: boolean;
      client: { id: string; status: string; email: string; company: string };
    };
    assert.equal(created.ok, true);
    assert.equal(created.client.status, 'pending');
    assert.equal(created.client.email, 'maya@orbitstack.io');
    const clientId = created.client.id;

    // 4. Protected admin routes reject unauthenticated requests
    const unauthDash = await fetch(`${srv.baseUrl}/api/admin/dashboard`);
    assert.equal(unauthDash.status, 401);

    const unauthClients = await fetch(`${srv.baseUrl}/api/admin/clients`);
    assert.equal(unauthClients.status, 401);

    const unauthPwd = await fetch(`${srv.baseUrl}/api/admin/password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentPassword: 'abc',
        newPassword: 'NewPassword!2026',
        confirmPassword: 'NewPassword!2026',
      }),
    });
    assert.equal(unauthPwd.status, 401);

    // 5. Admin status starts unconfigured; one-time setup claims password and locks repeat setup
    const statusBefore = await fetch(`${srv.baseUrl}/api/admin/status`);
    assert.equal(statusBefore.status, 200);
    assert.deepEqual(await statusBefore.json(), { configured: false, envManaged: false });

    const setupRes = await fetch(`${srv.baseUrl}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@deployos.dev',
        password: 'InitialPassword!2026',
        confirmPassword: 'InitialPassword!2026',
      }),
    });
    assert.equal(setupRes.status, 201);
    const setupData = (await setupRes.json()) as { ok: boolean; token: string; admin: { email: string } };
    assert.equal(setupData.ok, true);
    assert.equal(setupData.admin.email, 'owner@deployos.dev');
    const token1 = setupData.token;

    // Repeat setup is permanently locked (409)
    const repeatSetup = await fetch(`${srv.baseUrl}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'attacker@evil.dev',
        password: 'HijackPassword!2026',
        confirmPassword: 'HijackPassword!2026',
      }),
    });
    assert.equal(repeatSetup.status, 409);

    // 6. Dashboard returns accurate KPIs and populates cache
    const dashRes1 = await fetch(`${srv.baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(dashRes1.status, 200);
    const dash1 = (await dashRes1.json()) as {
      counts: { total: number; pending: number; approved: number };
      recentClients: Array<{ id: string }>;
    };
    assert.equal(dash1.counts.total, 1);
    assert.equal(dash1.counts.pending, 1);
    assert.equal(dash1.counts.approved, 0);
    assert.equal(dash1.recentClients[0].id, clientId);

    const cachedDash = await srv.cache.get('cache:admin:dashboard');
    assert.ok(cachedDash, 'Dashboard response should be cached in Redis/TTL cache');

    // 7. Update client status & admin notes -> invalidates dashboard cache
    const patchRes = await fetch(`${srv.baseUrl}/api/admin/clients/${clientId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1}`,
      },
      body: JSON.stringify({
        status: 'approved',
        adminNotes: 'Strong production use case. Invite sent for Wave 1.',
      }),
    });
    assert.equal(patchRes.status, 200);
    const patched = (await patchRes.json()) as {
      ok: boolean;
      client: { status: string; adminNotes: string };
    };
    assert.equal(patched.client.status, 'approved');
    assert.equal(patched.client.adminNotes, 'Strong production use case. Invite sent for Wave 1.');

    // Cache should have been invalidated and rebuilt with updated counts
    assert.equal(await srv.cache.get('cache:admin:dashboard'), null);
    const dashRes2 = await fetch(`${srv.baseUrl}/api/admin/dashboard`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    const dash2 = (await dashRes2.json()) as {
      counts: { total: number; pending: number; approved: number };
    };
    assert.equal(dash2.counts.approved, 1);
    assert.equal(dash2.counts.pending, 0);

    // 8. Clients list supports status + search filtering
    const searchHit = await fetch(
      `${srv.baseUrl}/api/admin/clients?status=approved&search=OrbitStack`,
      { headers: { Authorization: `Bearer ${token1}` } }
    );
    assert.equal(searchHit.status, 200);
    const searchHitJson = (await searchHit.json()) as { total: number };
    assert.equal(searchHitJson.total, 1);

    const searchMiss = await fetch(
      `${srv.baseUrl}/api/admin/clients?status=pending&search=OrbitStack`,
      { headers: { Authorization: `Bearer ${token1}` } }
    );
    const searchMissJson = (await searchMiss.json()) as { total: number };
    assert.equal(searchMissJson.total, 0);

    // 9. Password change rejects wrong current password, rotates hash, revokes prior session
    const wrongCurrentRes = await fetch(`${srv.baseUrl}/api/admin/password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1}`,
      },
      body: JSON.stringify({
        currentPassword: 'WrongPassword!2026',
        newPassword: 'RotatedPassword!2026',
        confirmPassword: 'RotatedPassword!2026',
      }),
    });
    assert.equal(wrongCurrentRes.status, 401);

    const rotateRes = await fetch(`${srv.baseUrl}/api/admin/password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token1}`,
      },
      body: JSON.stringify({
        currentPassword: 'InitialPassword!2026',
        newPassword: 'RotatedPassword!2026',
        confirmPassword: 'RotatedPassword!2026',
      }),
    });
    assert.equal(rotateRes.status, 200);
    const rotateData = (await rotateRes.json()) as { ok: boolean; token: string };
    assert.equal(rotateData.ok, true);
    const token2 = rotateData.token;
    assert.notEqual(token2, token1);

    // Old token must be revoked immediately
    const oldTokenCheck = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: `Bearer ${token1}` },
    });
    assert.equal(oldTokenCheck.status, 401);

    // New token works
    const newTokenCheck = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: `Bearer ${token2}` },
    });
    assert.equal(newTokenCheck.status, 200);

    // Old password cannot sign in; new password can
    const oldLoginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'InitialPassword!2026' }),
    });
    assert.equal(oldLoginRes.status, 401);

    const newLoginRes = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: 'RotatedPassword!2026' }),
    });
    assert.equal(newLoginRes.status, 200);
    const newLoginData = (await newLoginRes.json()) as { token: string };
    const token3 = newLoginData.token;

    // 10. Delete client removes record cleanly
    const delRes = await fetch(`${srv.baseUrl}/api/admin/clients/${clientId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token3}` },
    });
    assert.equal(delRes.status, 200);

    const afterDelList = await fetch(`${srv.baseUrl}/api/admin/clients`, {
      headers: { Authorization: `Bearer ${token3}` },
    });
    const afterDelJson = (await afterDelList.json()) as { total: number };
    assert.equal(afterDelJson.total, 0);

    // 11. Logout revokes session token immediately
    const logoutRes = await fetch(`${srv.baseUrl}/api/admin/logout`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token3}` },
    });
    assert.equal(logoutRes.status, 200);

    const afterLogout = await fetch(`${srv.baseUrl}/api/admin/me`, {
      headers: { Authorization: `Bearer ${token3}` },
    });
    assert.equal(afterLogout.status, 401);
  } finally {
    await srv.close();
    if (previousEnvPass !== undefined) {
      process.env.ADMIN_PASSWORD = previousEnvPass;
    }
  }
});

test('Admin login enforces rate limiting after excessive failed attempts', async () => {
  const previousEnvPass = process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_PASSWORD;

  const srv = await startTestServer();
  try {
    await fetch(`${srv.baseUrl}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'owner@deployos.dev',
        password: 'CorrectPassword!2026',
        confirmPassword: 'CorrectPassword!2026',
      }),
    });

    for (let i = 0; i < 12; i += 1) {
      const r = await fetch(`${srv.baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '203.0.113.55',
        },
        body: JSON.stringify({ password: 'WrongPassword!' }),
      });
      assert.equal(r.status, 401);
    }

    const blocked = await fetch(`${srv.baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': '203.0.113.55',
      },
      body: JSON.stringify({ password: 'CorrectPassword!2026' }),
    });
    assert.equal(blocked.status, 429);
  } finally {
    await srv.close();
    if (previousEnvPass !== undefined) {
      process.env.ADMIN_PASSWORD = previousEnvPass;
    }
  }
});

test('Email contact webhook enforces SSRF protection, signs payloads, tests connectivity, and sends direct client emails', async () => {
  const { validateWebhookUrl, signWebhookBody } = await import('./webhook.ts');

  // SSRF URL checks
  assert.equal(validateWebhookUrl('http://hooks.example.com/send').ok, false);
  assert.equal(validateWebhookUrl('https://localhost/hook').ok, false);
  assert.equal(validateWebhookUrl('https://127.0.0.1/hook').ok, false);
  assert.equal(validateWebhookUrl('https://169.254.169.254/latest/meta-data').ok, false);
  assert.equal(validateWebhookUrl('https://10.0.0.5/hook').ok, false);
  assert.equal(validateWebhookUrl('https://192.168.1.10/hook').ok, false);
  assert.equal(validateWebhookUrl('https://[::1]/hook').ok, false);
  assert.equal(validateWebhookUrl('https://user:pass@hooks.example.com/send').ok, false);
  assert.equal(validateWebhookUrl('https://hooks.example.com/deployos-email').ok, true);

  const previousEnvPass = process.env.ADMIN_PASSWORD;
  const previousWebhookUrl = process.env.EMAIL_WEBHOOK_URL;
  const previousWebhookSecret = process.env.EMAIL_WEBHOOK_SECRET;
  delete process.env.ADMIN_PASSWORD;
  delete process.env.EMAIL_WEBHOOK_URL;
  delete process.env.EMAIL_WEBHOOK_SECRET;

  const capturedRequests: Array<{ url: string; headers: Record<string, string>; body: string }> = [];
  let nextWebhookStatus = 200;

  const store = new DeployOSStore({ filePath: null });
  const cache = createCacheLayer('');
  const api = createApiRouter({
    store,
    cache,
    sessionSecret: 'test-webhook-secret-0123456789abcdef',
    skipWebhookDnsCheck: true,
    webhookFetch: async (url, init) => {
      capturedRequests.push({
        url,
        headers: (init.headers as Record<string, string>) ?? {},
        body: String(init.body ?? ''),
      });
      return {
        ok: nextWebhookStatus >= 200 && nextWebhookStatus < 300,
        status: nextWebhookStatus,
        text: async () => (nextWebhookStatus === 200 ? 'queued' : 'upstream error'),
      };
    },
  });

  const app = express();
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', api.router);

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Failed to bind port');
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const setupRes = await fetch(`${baseUrl}/api/admin/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@deployos.dev',
        password: 'WebhookTest!2026',
        confirmPassword: 'WebhookTest!2026',
      }),
    });
    const { token } = (await setupRes.json()) as { token: string };

    const clientRes = await fetch(`${baseUrl}/api/whitelist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(VALID_CLIENT),
    });
    const { client } = (await clientRes.json()) as { client: { id: string } };

    // Reject unsafe SSRF URL on PUT /api/admin/webhook
    const unsafeSave = await fetch(`${baseUrl}/api/admin/webhook`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ url: 'https://169.254.169.254/latest/meta-data' }),
    });
    assert.equal(unsafeSave.status, 400);

    // Save valid HTTPS webhook + signing secret
    const saveRes = await fetch(`${baseUrl}/api/admin/webhook`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        url: 'https://hooks.example.com/deployos-email',
        secret: 'whsec_test_signing_key_999',
        fromName: 'DeployOS Onboarding',
        replyTo: 'yassine@yassinechouraichi.com',
        notifyOnNewRequest: true,
      }),
    });
    assert.equal(saveRes.status, 200);
    const saved = (await saveRes.json()) as {
      webhook: { configured: boolean; hasSecret: boolean; secret?: string };
    };
    assert.equal(saved.webhook.configured, true);
    assert.equal(saved.webhook.hasSecret, true);
    assert.equal(saved.webhook.secret, undefined, 'Raw webhook secret must never be returned');

    // Test webhook connectivity
    const testRes = await fetch(`${baseUrl}/api/admin/webhook/test`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(testRes.status, 200);
    assert.equal(capturedRequests.length, 1);
    assert.equal(capturedRequests[0].headers['X-DeployOS-Event'], 'webhook.test');

    // Verify HMAC signature
    const ts = capturedRequests[0].headers['X-DeployOS-Timestamp'];
    const expectedSig = `sha256=${signWebhookBody(
      capturedRequests[0].body,
      'whsec_test_signing_key_999',
      ts
    )}`;
    assert.equal(capturedRequests[0].headers['X-DeployOS-Signature'], expectedSig);

    // Send direct email to client
    const emailRes = await fetch(`${baseUrl}/api/admin/clients/${client.id}/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        subject: 'Welcome to DeployOS',
        message: 'Hi Maya, your OrbitStack whitelist request has been approved for Wave 1.',
        template: 'whitelist_approved',
      }),
    });
    assert.equal(emailRes.status, 200);
    const emailJson = (await emailRes.json()) as {
      ok: boolean;
      client: { emailHistory: Array<{ status: string; subject: string }> };
    };
    assert.equal(emailJson.ok, true);
    assert.equal(emailJson.client.emailHistory.length, 1);
    assert.equal(emailJson.client.emailHistory[0].status, 'sent');
    assert.equal(emailJson.client.emailHistory[0].subject, 'Welcome to DeployOS');

    const sentPayload = JSON.parse(capturedRequests[1].body) as {
      event: string;
      to: string;
      client: { company: string };
    };
    assert.equal(sentPayload.event, 'client.email.send');
    assert.equal(sentPayload.to, 'maya@orbitstack.io');
    assert.equal(sentPayload.client.company, 'OrbitStack');

    // Upstream failure returns 502 and records failed attempt in client history
    nextWebhookStatus = 500;
    const failedEmailRes = await fetch(`${baseUrl}/api/admin/clients/${client.id}/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        subject: 'Follow up',
        message: 'Checking in to confirm your private token arrived safely.',
      }),
    });
    assert.equal(failedEmailRes.status, 502);
    const failedJson = (await failedEmailRes.json()) as {
      client: { emailHistory: Array<{ status: string; httpStatus: number }> };
    };
    assert.equal(failedJson.client.emailHistory.length, 2);
    assert.equal(failedJson.client.emailHistory[0].status, 'failed');
    assert.equal(failedJson.client.emailHistory[0].httpStatus, 500);
  } finally {
    await cache.close();
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
    if (previousEnvPass !== undefined) process.env.ADMIN_PASSWORD = previousEnvPass;
    if (previousWebhookUrl !== undefined) process.env.EMAIL_WEBHOOK_URL = previousWebhookUrl;
    if (previousWebhookSecret !== undefined) process.env.EMAIL_WEBHOOK_SECRET = previousWebhookSecret;
  }
});

test('PgPersistenceAdapter hydrates DeployOSStore from PostgreSQL and persists mutations across blue-green container rollouts', async () => {
  const tables = {
    admins: [] as Record<string, unknown>[],
    whitelist_requests: [] as Record<string, unknown>[],
    client_email_logs: [] as Record<string, unknown>[],
    email_webhook_settings: [
      {
        id: 1,
        url: '',
        signing_secret: '',
        from_name: 'DeployOS Team',
        reply_to: 'yassine@yassinechouraichi.com',
        notify_on_new_request: false,
        updated_at: '2026-12-09T17:00:00.000Z',
      },
    ] as Record<string, unknown>[],
    admin_audit: [] as Record<string, unknown>[],
  };
  let ddlExecuted = false;

  const mockPool: PgQueryable = {
    async query<R = Record<string, unknown>>(sql: string, values: unknown[] = []): Promise<PgQueryResult<R>> {
      const trimmed = sql.trim();
      if (trimmed === 'SELECT 1') return { rows: [] };
      if (trimmed.includes('CREATE TABLE IF NOT EXISTS whitelist_requests')) {
        ddlExecuted = true;
        return { rows: [] };
      }
      if (trimmed.startsWith('SELECT email, password_salt')) {
        return { rows: tables.admins as unknown as R[] };
      }
      if (trimmed.startsWith('SELECT * FROM whitelist_requests')) {
        return { rows: tables.whitelist_requests as unknown as R[] };
      }
      if (trimmed.startsWith('SELECT * FROM client_email_logs')) {
        return { rows: tables.client_email_logs as unknown as R[] };
      }
      if (trimmed.startsWith('SELECT * FROM email_webhook_settings')) {
        return { rows: tables.email_webhook_settings as unknown as R[] };
      }
      if (trimmed.startsWith('SELECT * FROM admin_audit')) {
        return { rows: tables.admin_audit as unknown as R[] };
      }
      if (trimmed.startsWith('INSERT INTO admins')) {
        tables.admins = [
          {
            id: 'admin_primary',
            email: values[0],
            password_salt: values[1],
            password_hash: values[2],
            password_version: values[3],
            updated_at: values[4],
          },
        ];
        return { rows: [] };
      }
      if (trimmed.startsWith('INSERT INTO whitelist_requests')) {
        const id = String(values[0]);
        const existingIdx = tables.whitelist_requests.findIndex((r) => r.id === id);
        const row = {
          id,
          full_name: values[1],
          email: values[2],
          company: values[3],
          role: values[4],
          use_case: values[5],
          server_setup: values[6],
          ai_agents: JSON.parse(String(values[7])),
          notes: values[8],
          status: values[9],
          admin_notes: values[10],
          source: values[11],
          submitted_at: values[12],
          updated_at: values[13],
        };
        if (existingIdx >= 0) {
          tables.whitelist_requests[existingIdx] = {
            ...tables.whitelist_requests[existingIdx],
            status: row.status,
            admin_notes: row.admin_notes,
            updated_at: row.updated_at,
          };
        } else {
          tables.whitelist_requests.unshift(row);
        }
        return { rows: [] };
      }
      if (trimmed.startsWith('DELETE FROM whitelist_requests')) {
        tables.whitelist_requests = tables.whitelist_requests.filter((r) => r.id !== values[0]);
        return { rows: [] };
      }
      if (trimmed.startsWith('INSERT INTO client_email_logs')) {
        tables.client_email_logs.unshift({
          id: values[0],
          client_id: values[1],
          recipient_email: values[2],
          subject: values[3],
          message_preview: values[4],
          template: values[5],
          status: values[6],
          http_status: values[7],
          error_message: values[8],
          sent_by: values[9],
          sent_at: values[10],
        });
        return { rows: [] };
      }
      if (trimmed.startsWith('INSERT INTO email_webhook_settings')) {
        tables.email_webhook_settings = [
          {
            id: 1,
            url: values[0],
            signing_secret: values[1],
            from_name: values[2],
            reply_to: values[3],
            notify_on_new_request: values[4],
            updated_at: values[5],
          },
        ];
        return { rows: [] };
      }
      if (trimmed.startsWith('INSERT INTO admin_audit')) {
        tables.admin_audit.unshift({
          id: values[0],
          actor_email: values[1],
          action: values[2],
          target_id: values[3],
          summary: values[4],
          created_at: values[5],
        });
        return { rows: [] };
      }
      return { rows: [] };
    },
  };

  // Container v1 writes admin, client, status update, email log, and webhook settings
  const adapterV1 = new PgPersistenceAdapter({ pool: mockPool });
  const storeV1 = new DeployOSStore({ filePath: null, pgAdapter: adapterV1 });
  await storeV1.init();
  assert.equal(ddlExecuted, true);
  assert.equal(storeV1.storageBackend, 'postgres');

  storeV1.claimInitialAdmin('BlueGreen!2026', 'yassine@yassinechouraichi.com');
  const created = storeV1.createClient({
    ...VALID_CLIENT,
    source: 'landing_inline',
  });
  storeV1.updateClient(created.id, { status: 'approved', adminNotes: 'Priority VPS onboarding' }, 'yassine@yassinechouraichi.com');
  storeV1.saveWebhookSettings({ url: 'https://hooks.yassinechouraichi.com/email', notifyOnNewRequest: true }, 'yassine@yassinechouraichi.com');
  storeV1.appendClientEmailLog(created.id, {
    to: created.email,
    subject: 'DeployOS Access Approved',
    messagePreview: 'Your DeployOS invite is ready.',
    template: 'approval_invite',
    status: 'sent',
    httpStatus: 200,
    errorMessage: '',
    sentBy: 'yassine@yassinechouraichi.com',
  });
  await storeV1.close();

  // Container v2 boots fresh with zero local files and hydrates 100% of state from PostgreSQL
  const adapterV2 = new PgPersistenceAdapter({ pool: mockPool });
  const storeV2 = new DeployOSStore({ filePath: null, pgAdapter: adapterV2 });
  await storeV2.init();
  assert.equal(storeV2.storageBackend, 'postgres');
  assert.equal(storeV2.verifyAdminPassword('BlueGreen!2026').valid, true);
  const restored = storeV2.getClientById(created.id);
  assert.ok(restored);
  assert.equal(restored.status, 'approved');
  assert.equal(restored.adminNotes, 'Priority VPS onboarding');
  assert.equal(restored.emailHistory?.length, 1);
  assert.equal(storeV2.getWebhookPublic().url, 'https://hooks.yassinechouraichi.com/email');
  assert.ok(storeV2.getDashboardSummary().recentActivity.length >= 3);
  await storeV2.close();
});


