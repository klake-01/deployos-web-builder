import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response, type Router } from 'express';
import { createCacheLayer, type CacheLayer } from './cache.ts';
import {
  ALLOWED_AI_AGENTS,
  ALLOWED_ROLES,
  ALLOWED_SERVER_SETUPS,
  ALLOWED_STATUSES,
  ALLOWED_USE_CASES,
  DeployOSStore,
  type ClientStatus,
} from './store.ts';
import {
  dispatchEmailWebhook,
  validateWebhookUrl,
  type WebhookFetchFn,
} from './webhook.ts';

interface SessionPayload {
  jti: string;
  email: string;
  pwdVer: number;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  adminSession?: SessionPayload;
}

const SESSION_TTL_SECONDS = 8 * 60 * 60; // 8 hours
const DASHBOARD_CACHE_KEY = 'cache:admin:dashboard';
const DASHBOARD_CACHE_TTL = 30;
const LOGIN_RATE_WINDOW_SEC = 15 * 60;
const LOGIN_MAX_ATTEMPTS = 12;
const WHITELIST_RATE_WINDOW_SEC = 15 * 60;
const WHITELIST_MAX_SUBMITS = 20;
const EMAIL_RATE_WINDOW_SEC = 15 * 60;
const EMAIL_MAX_SENDS = 30;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(payload: SessionPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string, secret: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (
      !payload ||
      typeof payload.jti !== 'string' ||
      typeof payload.email !== 'string' ||
      typeof payload.pwdVer !== 'number' ||
      typeof payload.exp !== 'number'
    ) {
      return null;
    }
    if (Date.now() >= payload.exp) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return (req.ip || req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function validateWhitelistBody(body: unknown): {
  ok: true;
  data: {
    id?: string;
    fullName: string;
    email: string;
    company: string;
    role: string;
    useCase: string;
    serverSetup: string;
    aiAgents: string[];
    notes: string;
    source: 'landing_inline' | 'modal_dialog' | 'admin_manual';
  };
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Invalid request payload.' };
  }
  const b = body as Record<string, unknown>;

  const fullName = typeof b.fullName === 'string' ? b.fullName.trim() : '';
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const company = typeof b.company === 'string' ? b.company.trim() : '';
  const role = typeof b.role === 'string' ? b.role.trim() : '';
  const useCase = typeof b.useCase === 'string' ? b.useCase.trim() : '';
  const serverSetup = typeof b.serverSetup === 'string' ? b.serverSetup.trim() : '';
  const notes = typeof b.notes === 'string' ? b.notes.trim() : '';
  const aiAgents = Array.isArray(b.aiAgents)
    ? b.aiAgents.filter((x): x is string => typeof x === 'string')
    : [];
  const source =
    b.source === 'modal_dialog' || b.source === 'landing_inline'
      ? b.source
      : 'landing_inline';
  const id = typeof b.id === 'string' ? b.id.trim() : undefined;

  if (fullName.length < 2 || fullName.length > 120) {
    return { ok: false, error: 'Full name must be between 2 and 120 characters.' };
  }
  if (email.length < 5 || email.length > 180 || !EMAIL_RE.test(email)) {
    return { ok: false, error: 'Please provide a valid work email address.' };
  }
  if (company.length < 2 || company.length > 140) {
    return { ok: false, error: 'Company or project name must be between 2 and 140 characters.' };
  }
  if (!(ALLOWED_ROLES as readonly string[]).includes(role)) {
    return { ok: false, error: 'Invalid role selection.' };
  }
  if (!(ALLOWED_USE_CASES as readonly string[]).includes(useCase)) {
    return { ok: false, error: 'Invalid primary use case.' };
  }
  if (!(ALLOWED_SERVER_SETUPS as readonly string[]).includes(serverSetup)) {
    return { ok: false, error: 'Invalid target server setup.' };
  }
  if (
    aiAgents.length < 1 ||
    aiAgents.length > 5 ||
    !aiAgents.every((a) => (ALLOWED_AI_AGENTS as readonly string[]).includes(a))
  ) {
    return { ok: false, error: 'Select between 1 and 5 valid AI coding agents.' };
  }
  if (notes.length < 10 || notes.length > 2000) {
    return { ok: false, error: 'Deployment details must be between 10 and 2000 characters.' };
  }

  return {
    ok: true,
    data: {
      id,
      fullName,
      email,
      company,
      role,
      useCase,
      serverSetup,
      aiAgents,
      notes,
      source,
    },
  };
}

export interface ApiContext {
  router: Router;
  store: DeployOSStore;
  cache: CacheLayer;
}

export function createApiRouter(options?: {
  store?: DeployOSStore;
  cache?: CacheLayer;
  sessionSecret?: string;
  webhookFetch?: WebhookFetchFn;
  skipWebhookDnsCheck?: boolean;
}): ApiContext {
  const store = options?.store ?? new DeployOSStore();
  const cache = options?.cache ?? createCacheLayer();
  const sessionSecret =
    options?.sessionSecret ||
    process.env.ADMIN_SESSION_SECRET ||
    crypto.randomBytes(32).toString('hex');
  const webhookOpts = {
    fetchImpl: options?.webhookFetch,
    skipDnsCheck: options?.skipWebhookDnsCheck,
  };

  const router = express.Router();

  async function issueSession(email: string, pwdVer: number): Promise<string> {
    const jti = crypto.randomBytes(16).toString('hex');
    const payload: SessionPayload = {
      jti,
      email,
      pwdVer,
      exp: Date.now() + SESSION_TTL_SECONDS * 1000,
    };
    await cache.set(`sess:${jti}`, { email, pwdVer }, SESSION_TTL_SECONDS);
    return signToken(payload, sessionSecret);
  }

  async function requireAdmin(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const token = header.slice('Bearer '.length).trim();
    const payload = verifyToken(token, sessionSecret);
    if (!payload) {
      res.status(401).json({ error: 'Invalid or expired admin session.' });
      return;
    }

    const cachedSession = await cache.get<{ email: string; pwdVer: number }>(`sess:${payload.jti}`);
    const currentMeta = store.getAdminMeta();
    if (!cachedSession || payload.pwdVer !== currentMeta.passwordVersion) {
      res.status(401).json({ error: 'Session has been revoked. Please sign in again.' });
      return;
    }

    req.adminSession = payload;
    next();
  }

  // Public health check
  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      status: 'healthy',
      cache: cache.backend,
      storage: store.storageBackend,
      timestamp: new Date().toISOString(),
    });
  });

  // Public whitelist submission endpoint (rate limited + validated)
  router.post('/whitelist', async (req, res) => {
    const ip = getClientIp(req);
    const hits = await cache.incrWithTtl(`rl:whitelist:${ip}`, WHITELIST_RATE_WINDOW_SEC);
    if (hits > WHITELIST_MAX_SUBMITS) {
      res.status(429).json({ error: 'Too many requests. Please wait a few minutes and try again.' });
      return;
    }

    const validated = validateWhitelistBody(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    const record = store.createClient(validated.data);
    await cache.del(DASHBOARD_CACHE_KEY);

    // Optional non-blocking webhook alert on new whitelist submission
    const webhookCfg = store.getWebhookInternal();
    if (webhookCfg.url && webhookCfg.notifyOnNewRequest) {
      void dispatchEmailWebhook(
        webhookCfg,
        {
          event: 'whitelist.submitted',
          sentAt: new Date().toISOString(),
          fromName: webhookCfg.fromName,
          replyTo: webhookCfg.replyTo,
          to: webhookCfg.replyTo,
          toName: webhookCfg.fromName,
          subject: `New DeployOS whitelist request from ${record.company}`,
          message: `${record.fullName} (${record.email}) submitted a whitelist request for ${record.company} (${record.role}).\n\nUse case: ${record.useCase}\nServer setup: ${record.serverSetup}\nAI agents: ${record.aiAgents.join(', ')}\n\nNotes:\n${record.notes}`,
          template: 'whitelist_notification',
          client: {
            id: record.id,
            fullName: record.fullName,
            email: record.email,
            company: record.company,
            role: record.role,
            useCase: record.useCase,
            serverSetup: record.serverSetup,
            aiAgents: record.aiAgents,
            status: record.status,
          },
        },
        webhookOpts
      ).catch(() => {});
    }

    res.status(201).json({
      ok: true,
      client: record,
    });
  });

  // Admin setup status (never exposes secrets or hashes)
  router.get('/admin/status', (_req, res) => {
    const meta = store.getAdminMeta();
    res.json({
      configured: meta.configured,
      envManaged: meta.envManaged,
    });
  });

  // First-run one-time admin password setup (locks itself permanently once claimed)
  router.post('/admin/setup', async (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';
    const email =
      typeof body.email === 'string' && body.email.trim().length > 0
        ? body.email.trim().toLowerCase()
        : 'admin@deployos.local';

    if (store.isAdminConfigured()) {
      res.status(409).json({ error: 'Admin password is already configured.' });
      return;
    }
    if (!EMAIL_RE.test(email) || email.length > 180) {
      res.status(400).json({ error: 'Enter a valid administrator email address.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const result = store.claimInitialAdmin(password, email);
    if (!result.ok) {
      res.status(409).json({ error: result.error });
      return;
    }

    const token = await issueSession(result.email, result.passwordVersion);
    await cache.del(DASHBOARD_CACHE_KEY);

    res.status(201).json({
      ok: true,
      token,
      admin: {
        email: result.email,
        envManaged: false,
      },
    });
  });

  // Admin login (rate-limited via Redis/memory cache + scrypt verified)
  router.post('/admin/login', async (req, res) => {
    const ip = getClientIp(req);
    const attempts = await cache.incrWithTtl(`rl:login:${ip}`, LOGIN_RATE_WINDOW_SEC);
    if (attempts > LOGIN_MAX_ATTEMPTS) {
      res.status(429).json({
        error: 'Too many sign in attempts. Please wait 15 minutes before trying again.',
      });
      return;
    }

    if (!store.isAdminConfigured()) {
      res.status(400).json({ error: 'Set up the initial admin password first.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    const check = store.verifyAdminPassword(password);
    if (!check.valid) {
      res.status(401).json({ error: 'Invalid administrator password.' });
      return;
    }

    // Clear login rate-limit counter on valid login
    await cache.del(`rl:login:${ip}`);
    store.recordLogin(check.email);
    await cache.del(DASHBOARD_CACHE_KEY);

    const token = await issueSession(check.email, check.passwordVersion);
    res.json({
      ok: true,
      token,
      admin: {
        email: check.email,
        envManaged: store.isEnvManagedPassword(),
      },
    });
  });

  // Admin logout (immediately revokes session token in cache)
  router.post('/admin/logout', requireAdmin, async (req: AuthenticatedRequest, res) => {
    if (req.adminSession) {
      await cache.del(`sess:${req.adminSession.jti}`);
    }
    res.json({ ok: true });
  });

  // Admin current session info
  router.get('/admin/me', requireAdmin, (req: AuthenticatedRequest, res) => {
    const meta = store.getAdminMeta();
    res.json({
      email: req.adminSession?.email || meta.email,
      envManaged: meta.envManaged,
      passwordUpdatedAt: meta.updatedAt,
    });
  });

  // Admin password change (verifies current password, rotates hash & revokes old sessions)
  router.post('/admin/password', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    const confirmPassword = typeof body.confirmPassword === 'string' ? body.confirmPassword : '';

    if (!currentPassword || !newPassword || !confirmPassword) {
      res.status(400).json({ error: 'All password fields are required.' });
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be between 8 and 128 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'New password and confirmation do not match.' });
      return;
    }

    const result = store.changeAdminPassword(currentPassword, newPassword);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }

    // Revoke all old session keys and issue a fresh token for the current session
    await cache.delByPrefix('sess:');
    await cache.del(DASHBOARD_CACHE_KEY);

    const email = req.adminSession?.email || store.getAdminMeta().email;
    const freshToken = await issueSession(email, result.passwordVersion);

    res.json({
      ok: true,
      token: freshToken,
      updatedAt: result.updatedAt,
    });
  });

  // Admin Dashboard Summary (cached via Redis/TTL cache layer)
  router.get('/admin/dashboard', requireAdmin, async (_req, res) => {
    const cached = await cache.get<ReturnType<DeployOSStore['getDashboardSummary']>>(
      DASHBOARD_CACHE_KEY
    );
    if (cached) {
      res.json(cached);
      return;
    }

    const summary = store.getDashboardSummary();
    await cache.set(DASHBOARD_CACHE_KEY, summary, DASHBOARD_CACHE_TTL);
    res.json(summary);
  });

  // Admin Clients List (supports search + status filter)
  router.get('/admin/clients', requireAdmin, (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const search = typeof req.query.search === 'string' ? req.query.search : '';

    if (status !== 'all' && !(ALLOWED_STATUSES as readonly string[]).includes(status)) {
      res.status(400).json({ error: 'Invalid status filter.' });
      return;
    }

    const clients = store.listClients({ status, search });
    res.json({
      clients,
      total: clients.length,
    });
  });

  // Admin Update Client (status & internal adminNotes)
  router.patch('/admin/clients/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(id)) {
      res.status(400).json({ error: 'Invalid client ID.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const patch: { status?: ClientStatus; adminNotes?: string } = {};

    if (body.status !== undefined) {
      if (
        typeof body.status !== 'string' ||
        !(ALLOWED_STATUSES as readonly string[]).includes(body.status)
      ) {
        res.status(400).json({ error: 'Invalid client status.' });
        return;
      }
      patch.status = body.status as ClientStatus;
    }

    if (body.adminNotes !== undefined) {
      if (typeof body.adminNotes !== 'string' || body.adminNotes.length > 2000) {
        res.status(400).json({ error: 'Admin notes must be 2000 characters or fewer.' });
        return;
      }
      patch.adminNotes = body.adminNotes.trim();
    }

    if (patch.status === undefined && patch.adminNotes === undefined) {
      res.status(400).json({ error: 'Provide status or adminNotes to update.' });
      return;
    }

    const updated = store.updateClient(id, patch, req.adminSession?.email || 'admin@deployos.local');
    if (!updated) {
      res.status(404).json({ error: 'Client record not found.' });
      return;
    }

    await cache.del(DASHBOARD_CACHE_KEY);
    res.json({ ok: true, client: updated });
  });

  // Admin Delete Client
  router.delete('/admin/clients/:id', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(id)) {
      res.status(400).json({ error: 'Invalid client ID.' });
      return;
    }

    const deleted = store.deleteClient(id, req.adminSession?.email || 'admin@deployos.local');
    if (!deleted) {
      res.status(404).json({ error: 'Client record not found.' });
      return;
    }

    await cache.del(DASHBOARD_CACHE_KEY);
    res.json({ ok: true });
  });

  // Admin Email Contact Webhook configuration (never returns raw secret)
  router.get('/admin/webhook', requireAdmin, (_req, res) => {
    res.json({
      webhook: store.getWebhookPublic(),
    });
  });

  router.put('/admin/webhook', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
    const secret = typeof body.secret === 'string' ? body.secret : undefined;
    const clearSecret = body.clearSecret === true;
    const fromName = typeof body.fromName === 'string' ? body.fromName.trim() : undefined;
    const replyTo = typeof body.replyTo === 'string' ? body.replyTo.trim() : undefined;
    const notifyOnNewRequest =
      typeof body.notifyOnNewRequest === 'boolean' ? body.notifyOnNewRequest : undefined;

    if (rawUrl.length > 0) {
      const checked = validateWebhookUrl(rawUrl);
      if (!checked.ok) {
        res.status(400).json({ error: checked.error });
        return;
      }
    }

    if (fromName !== undefined && (fromName.length < 2 || fromName.length > 80)) {
      res.status(400).json({ error: 'Sender name must be between 2 and 80 characters.' });
      return;
    }

    if (replyTo !== undefined && (!EMAIL_RE.test(replyTo) || replyTo.length > 180)) {
      res.status(400).json({ error: 'Enter a valid reply to email address.' });
      return;
    }

    if (secret !== undefined && secret.length > 256) {
      res.status(400).json({ error: 'Webhook signing secret must be 256 characters or fewer.' });
      return;
    }

    const updated = store.saveWebhookSettings(
      {
        url: rawUrl,
        secret,
        clearSecret,
        fromName,
        replyTo,
        notifyOnNewRequest,
      },
      req.adminSession?.email || 'admin@deployos.local'
    );
    await cache.del(DASHBOARD_CACHE_KEY);

    res.json({
      ok: true,
      webhook: updated,
    });
  });

  // Admin Test Email Webhook Connectivity
  router.post('/admin/webhook/test', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const cfg = store.getWebhookInternal();
    if (!cfg.url) {
      res.status(400).json({ error: 'Save an HTTPS webhook URL before sending a test ping.' });
      return;
    }

    const result = await dispatchEmailWebhook(
      cfg,
      {
        event: 'webhook.test',
        sentAt: new Date().toISOString(),
        fromName: cfg.fromName,
        replyTo: cfg.replyTo,
        to: cfg.replyTo,
        toName: cfg.fromName,
        subject: 'DeployOS Email Webhook Test',
        message:
          'This test event confirms that your DeployOS admin panel can deliver direct client emails through this webhook endpoint.',
        template: 'webhook_test',
      },
      webhookOpts
    );

    if (!result.ok) {
      res.status(502).json({
        ok: false,
        statusCode: result.statusCode,
        durationMs: result.durationMs,
        error: result.error || 'Webhook endpoint test failed.',
      });
      return;
    }

    res.json({
      ok: true,
      statusCode: result.statusCode,
      durationMs: result.durationMs,
      testedBy: req.adminSession?.email || 'admin@deployos.local',
    });
  });

  // Admin Direct Email Send to Client via Configured Contact Webhook
  router.post('/admin/clients/:id/email', requireAdmin, async (req: AuthenticatedRequest, res) => {
    const id = req.params.id;
    if (!/^[a-zA-Z0-9_-]{3,128}$/.test(id)) {
      res.status(400).json({ error: 'Invalid client ID.' });
      return;
    }

    const ip = getClientIp(req);
    const sentCount = await cache.incrWithTtl(`rl:admin-email:${ip}`, EMAIL_RATE_WINDOW_SEC);
    if (sentCount > EMAIL_MAX_SENDS) {
      res.status(429).json({
        error: 'Email send rate limit reached. Please wait a few minutes before sending more messages.',
      });
      return;
    }

    const client = store.getClientById(id);
    if (!client) {
      res.status(404).json({ error: 'Client record not found.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const template =
      typeof body.template === 'string' && body.template.trim().length > 0
        ? body.template.trim().slice(0, 60)
        : 'custom';

    if (subject.length < 2 || subject.length > 160) {
      res.status(400).json({ error: 'Email subject must be between 2 and 160 characters.' });
      return;
    }
    if (message.length < 10 || message.length > 4000) {
      res.status(400).json({ error: 'Email message must be between 10 and 4000 characters.' });
      return;
    }

    const cfg = store.getWebhookInternal();
    if (!cfg.url) {
      res.status(400).json({
        error: 'Configure an Email Contact Webhook URL in Settings before sending direct emails.',
      });
      return;
    }

    const dispatch = await dispatchEmailWebhook(
      cfg,
      {
        event: 'client.email.send',
        sentAt: new Date().toISOString(),
        fromName: cfg.fromName,
        replyTo: cfg.replyTo,
        to: client.email,
        toName: client.fullName,
        subject,
        message,
        template,
        client: {
          id: client.id,
          fullName: client.fullName,
          email: client.email,
          company: client.company,
          role: client.role,
          useCase: client.useCase,
          serverSetup: client.serverSetup,
          aiAgents: client.aiAgents,
          status: client.status,
        },
      },
      webhookOpts
    );

    const actor = req.adminSession?.email || 'admin@deployos.local';
    const logged = store.appendClientEmailLog(client.id, {
      to: client.email,
      subject,
      messagePreview: message.slice(0, 180),
      template,
      status: dispatch.ok ? 'sent' : 'failed',
      httpStatus: dispatch.statusCode,
      errorMessage: dispatch.error || '',
      sentBy: actor,
    });
    await cache.del(DASHBOARD_CACHE_KEY);

    if (!dispatch.ok) {
      res.status(502).json({
        ok: false,
        error: dispatch.error || 'Webhook failed to deliver email.',
        statusCode: dispatch.statusCode,
        durationMs: dispatch.durationMs,
        client: logged?.client ?? client,
        emailLog: logged?.entry,
      });
      return;
    }

    res.json({
      ok: true,
      statusCode: dispatch.statusCode,
      durationMs: dispatch.durationMs,
      client: logged?.client ?? client,
      emailLog: logged?.entry,
    });
  });

  // Return structured JSON 404 for unknown API paths
  router.use((_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return { router, store, cache };
}
