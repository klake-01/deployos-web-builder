import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PgPersistenceAdapter } from './pgAdapter.ts';

export type ClientStatus = 'pending' | 'approved' | 'waitlisted' | 'archived';

export interface ClientEmailLog {
  id: string;
  to: string;
  subject: string;
  messagePreview: string;
  template: string;
  status: 'sent' | 'failed';
  httpStatus: number | null;
  errorMessage: string;
  sentAt: string;
  sentBy: string;
}

export interface ClientRecord {
  id: string;
  fullName: string;
  email: string;
  company: string;
  role: string;
  useCase: string;
  serverSetup: string;
  aiAgents: string[];
  notes: string;
  status: ClientStatus;
  adminNotes: string;
  source: 'landing_inline' | 'modal_dialog' | 'admin_manual';
  submittedAt: string;
  updatedAt: string;
  emailHistory?: ClientEmailLog[];
}

export interface AuditEntry {
  id: string;
  actorEmail: string;
  action:
    | 'client_status_updated'
    | 'client_notes_updated'
    | 'client_deleted'
    | 'client_email_sent'
    | 'webhook_updated'
    | 'password_changed'
    | 'admin_login'
    | 'client_exported';
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface StoredWebhookSettings {
  url: string;
  secret: string;
  fromName: string;
  replyTo: string;
  notifyOnNewRequest: boolean;
  updatedAt: string | null;
}

export interface PublicWebhookSettings {
  url: string;
  fromName: string;
  replyTo: string;
  notifyOnNewRequest: boolean;
  configured: boolean;
  hasSecret: boolean;
  envManagedUrl: boolean;
  envManagedSecret: boolean;
  updatedAt: string | null;
}

interface AdminCredentialHash {
  email: string;
  salt: string;
  hash: string;
  passwordVersion: number;
  updatedAt: string;
}

interface PersistedState {
  admin: AdminCredentialHash | null;
  clients: ClientRecord[];
  audit: AuditEntry[];
  webhook?: StoredWebhookSettings;
}

export const ALLOWED_ROLES = [
  'Solo Builder',
  'Indie Founder',
  'Engineering Lead',
  'Agency / Studio',
  'Platform Engineer',
] as const;

export const ALLOWED_USE_CASES = [
  'Single VPS Production Apps',
  'AI Agent Assisted Deployments',
  'Client Apps & Managed Databases',
  'Monitoring & Zero Downtime Rollouts',
] as const;

export const ALLOWED_SERVER_SETUPS = [
  'Linux VPS ($10 to $20/mo)',
  'Dedicated Bare Metal Server',
  'Multiple Client Servers',
  'Evaluating Setup First',
] as const;

export const ALLOWED_AI_AGENTS = [
  'Claude Code',
  'OpenAI Codex',
  'Cursor',
  'Custom MCP Client',
  'Not using AI agents yet',
] as const;

export const ALLOWED_STATUSES: readonly ClientStatus[] = [
  'pending',
  'approved',
  'waitlisted',
  'archived',
];

export function hashPassword(password: string, existingSalt?: string): { salt: string; hash: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64);
  return { salt, hash: derived.toString('hex') };
}

export function verifyPassword(password: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeCompareString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export class DeployOSStore {
  private readonly filePath: string | null;
  private readonly pgAdapter: PgPersistenceAdapter | null;
  private state: PersistedState;

  constructor(options?: {
    filePath?: string | null;
    databaseUrl?: string | null;
    pgAdapter?: PgPersistenceAdapter | null;
  }) {
    this.filePath =
      options && 'filePath' in options
        ? options.filePath ?? null
        : path.resolve(process.cwd(), 'data', 'deployos-store.json');

    if (options && 'pgAdapter' in options) {
      this.pgAdapter = options.pgAdapter ?? null;
    } else if (options && 'databaseUrl' in options) {
      this.pgAdapter = options.databaseUrl
        ? new PgPersistenceAdapter({ connectionString: options.databaseUrl })
        : null;
    } else if (options && 'filePath' in options) {
      this.pgAdapter = null;
    } else {
      const envDbUrl = (process.env.DATABASE_URL || '').trim();
      this.pgAdapter = envDbUrl
        ? new PgPersistenceAdapter({ connectionString: envDbUrl })
        : null;
    }

    this.state = this.loadState();
  }

  get storageBackend(): 'postgres' | 'file' | 'memory' {
    if (this.pgAdapter?.isHealthy) return 'postgres';
    return this.filePath ? 'file' : 'memory';
  }

  async init(): Promise<void> {
    if (!this.pgAdapter) return;
    const hydrated = await this.pgAdapter.init();
    if (!hydrated) return;

    const pgHasData =
      hydrated.admin !== null ||
      hydrated.clients.length > 0 ||
      hydrated.audit.length > 0 ||
      Boolean(hydrated.webhook?.url || hydrated.webhook?.secret);

    if (pgHasData) {
      this.state = {
        admin: hydrated.admin,
        clients: hydrated.clients,
        audit: hydrated.audit,
        webhook: {
          ...this.defaultWebhook(),
          ...(hydrated.webhook ?? {}),
        },
      };
      this.persist();
      return;
    }

    if (this.state.admin) {
      this.pgAdapter.upsertAdmin(this.state.admin);
    }
    for (const client of this.state.clients) {
      this.pgAdapter.upsertClient(client);
      for (const log of client.emailHistory ?? []) {
        this.pgAdapter.insertEmailLog(client.id, log);
      }
    }
    if (this.state.webhook && (this.state.webhook.url || this.state.webhook.secret)) {
      this.pgAdapter.upsertWebhook(this.state.webhook);
    }
    for (const aud of this.state.audit) {
      this.pgAdapter.insertAudit(aud);
    }
    await this.pgAdapter.flush();
  }

  async flush(): Promise<void> {
    if (this.pgAdapter) {
      await this.pgAdapter.flush();
    }
  }

  async close(): Promise<void> {
    if (this.pgAdapter) {
      await this.pgAdapter.close();
    }
  }

  private defaultWebhook(): StoredWebhookSettings {
    return {
      url: '',
      secret: '',
      fromName: 'DeployOS Team',
      replyTo: 'yassine@yassinechouraichi.com',
      notifyOnNewRequest: false,
      updatedAt: null,
    };
  }

  private loadState(): PersistedState {
    if (!this.filePath) {
      return { admin: null, clients: [], audit: [], webhook: this.defaultWebhook() };
    }
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        return {
          admin: parsed.admin ?? null,
          clients: Array.isArray(parsed.clients)
            ? parsed.clients.map((c) => ({
                ...c,
                emailHistory: Array.isArray(c.emailHistory) ? c.emailHistory : [],
              }))
            : [],
          audit: Array.isArray(parsed.audit) ? parsed.audit : [],
          webhook: {
            ...this.defaultWebhook(),
            ...(parsed.webhook ?? {}),
          },
        };
      }
    } catch {
      // Fall through to clean state
    }
    return { admin: null, clients: [], audit: [], webhook: this.defaultWebhook() };
  }

  private persist(): void {
    if (!this.filePath) return;
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const tmp = `${this.filePath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), { mode: 0o600 });
      fs.renameSync(tmp, this.filePath);
    } catch {
      // Ignore write failures in read-only environments
    }
  }

  private getEnvPassword(): string {
    return (process.env.ADMIN_PASSWORD || '').trim();
  }

  isAdminConfigured(): boolean {
    return this.getEnvPassword().length > 0 || this.state.admin !== null;
  }

  isEnvManagedPassword(): boolean {
    return this.getEnvPassword().length > 0;
  }

  getAdminMeta(): {
    configured: boolean;
    envManaged: boolean;
    email: string;
    passwordVersion: number;
    updatedAt: string | null;
  } {
    const envManaged = this.isEnvManagedPassword();
    return {
      configured: this.isAdminConfigured(),
      envManaged,
      email: this.state.admin?.email || 'admin@deployos.local',
      passwordVersion: this.state.admin?.passwordVersion ?? 1,
      updatedAt: this.state.admin?.updatedAt ?? null,
    };
  }

  claimInitialAdmin(password: string, email: string): { ok: true; email: string; passwordVersion: number } | { ok: false; error: string } {
    if (this.isAdminConfigured()) {
      return { ok: false, error: 'Admin access is already configured.' };
    }
    const { salt, hash } = hashPassword(password);
    const now = new Date().toISOString();
    this.state.admin = {
      email: email.trim().toLowerCase(),
      salt,
      hash,
      passwordVersion: 1,
      updatedAt: now,
    };
    this.pgAdapter?.upsertAdmin(this.state.admin);
    this.appendAuditInternal({
      actorEmail: this.state.admin.email,
      action: 'admin_login',
      targetId: 'admin-setup',
      summary: 'Initial administrator password claimed and secured.',
    });
    this.persist();
    return { ok: true, email: this.state.admin.email, passwordVersion: 1 };
  }

  verifyAdminPassword(candidatePassword: string): { valid: boolean; email: string; passwordVersion: number } {
    const envPass = this.getEnvPassword();
    if (envPass.length > 0) {
      return {
        valid: safeCompareString(candidatePassword, envPass),
        email: this.state.admin?.email || 'admin@deployos.local',
        passwordVersion: this.state.admin?.passwordVersion ?? 1,
      };
    }

    if (!this.state.admin) {
      return { valid: false, email: '', passwordVersion: 0 };
    }

    const valid = verifyPassword(candidatePassword, this.state.admin.salt, this.state.admin.hash);
    return {
      valid,
      email: this.state.admin.email,
      passwordVersion: this.state.admin.passwordVersion,
    };
  }

  changeAdminPassword(
    currentPassword: string,
    newPassword: string
  ): { ok: true; passwordVersion: number; updatedAt: string } | { ok: false; error: string; status: number } {
    if (this.isEnvManagedPassword()) {
      return {
        ok: false,
        status: 409,
        error: 'Admin password is managed by the server environment secret (ADMIN_PASSWORD). Update it in your environment settings.',
      };
    }

    if (!this.state.admin) {
      return { ok: false, status: 400, error: 'Admin password has not been configured yet.' };
    }

    const verified = verifyPassword(currentPassword, this.state.admin.salt, this.state.admin.hash);
    if (!verified) {
      return { ok: false, status: 401, error: 'Current password is incorrect.' };
    }

    if (currentPassword === newPassword) {
      return { ok: false, status: 400, error: 'New password must be different from your current password.' };
    }

    const { salt, hash } = hashPassword(newPassword);
    const now = new Date().toISOString();
    const nextVersion = this.state.admin.passwordVersion + 1;
    this.state.admin = {
      ...this.state.admin,
      salt,
      hash,
      passwordVersion: nextVersion,
      updatedAt: now,
    };

    this.pgAdapter?.upsertAdmin(this.state.admin);
    this.appendAuditInternal({
      actorEmail: this.state.admin.email,
      action: 'password_changed',
      targetId: 'admin-settings',
      summary: 'Administrator password updated and prior sessions rotated.',
    });
    this.persist();
    return { ok: true, passwordVersion: nextVersion, updatedAt: now };
  }

  createClient(input: Omit<ClientRecord, 'id' | 'status' | 'adminNotes' | 'submittedAt' | 'updatedAt'> & { id?: string }): ClientRecord {
    const now = new Date().toISOString();
    const cleanId =
      input.id && /^[a-zA-Z0-9_-]{3,128}$/.test(input.id)
        ? input.id
        : `wl_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`;

    const record: ClientRecord = {
      id: cleanId,
      fullName: input.fullName.trim(),
      email: input.email.trim().toLowerCase(),
      company: input.company.trim(),
      role: input.role,
      useCase: input.useCase,
      serverSetup: input.serverSetup,
      aiAgents: [...input.aiAgents],
      notes: input.notes.trim(),
      status: 'pending',
      adminNotes: '',
      source: input.source,
      submittedAt: now,
      updatedAt: now,
      emailHistory: [],
    };

    this.state.clients = [record, ...this.state.clients.filter((c) => c.id !== record.id)];
    this.pgAdapter?.upsertClient(record);
    this.persist();
    return record;
  }

  listClients(filters?: { status?: string; search?: string }): ClientRecord[] {
    let list = [...this.state.clients];

    if (filters?.status && filters.status !== 'all') {
      list = list.filter((c) => c.status === filters.status);
    }

    if (filters?.search && filters.search.trim().length > 0) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.company.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q) ||
          c.useCase.toLowerCase().includes(q) ||
          c.aiAgents.some((a) => a.toLowerCase().includes(q))
      );
    }

    return list.sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  }

  getClientById(id: string): ClientRecord | null {
    return this.state.clients.find((c) => c.id === id) ?? null;
  }

  updateClient(
    id: string,
    patch: { status?: ClientStatus; adminNotes?: string },
    actorEmail: string
  ): ClientRecord | null {
    const idx = this.state.clients.findIndex((c) => c.id === id);
    if (idx === -1) return null;

    const current = this.state.clients[idx];
    const now = new Date().toISOString();
    const updated: ClientRecord = {
      ...current,
      status: patch.status ?? current.status,
      adminNotes: patch.adminNotes !== undefined ? patch.adminNotes : current.adminNotes,
      updatedAt: now,
    };
    this.state.clients[idx] = updated;

    if (patch.status && patch.status !== current.status) {
      this.appendAuditInternal({
        actorEmail,
        action: 'client_status_updated',
        targetId: id,
        summary: `Moved ${current.company} (${current.fullName}) from ${current.status} to ${patch.status}.`,
      });
    } else if (patch.adminNotes !== undefined) {
      this.appendAuditInternal({
        actorEmail,
        action: 'client_notes_updated',
        targetId: id,
        summary: `Updated internal review notes for ${current.company}.`,
      });
    }

    this.pgAdapter?.upsertClient(updated);
    this.persist();
    return updated;
  }

  deleteClient(id: string, actorEmail: string): boolean {
    const existing = this.getClientById(id);
    if (!existing) return false;

    this.state.clients = this.state.clients.filter((c) => c.id !== id);
    this.pgAdapter?.removeClient(id);
    this.appendAuditInternal({
      actorEmail,
      action: 'client_deleted',
      targetId: id,
      summary: `Removed whitelist request for ${existing.company} (${existing.email}).`,
    });
    this.persist();
    return true;
  }

  recordLogin(actorEmail: string): void {
    this.appendAuditInternal({
      actorEmail,
      action: 'admin_login',
      targetId: 'admin-session',
      summary: `Signed in to /my-admin-deployos.`,
    });
    this.persist();
  }

  getWebhookInternal(): StoredWebhookSettings {
    const saved = this.state.webhook ?? this.defaultWebhook();
    const envUrl = (process.env.EMAIL_WEBHOOK_URL || '').trim();
    const envSecret = (process.env.EMAIL_WEBHOOK_SECRET || '').trim();
    return {
      url: envUrl || saved.url,
      secret: envSecret || saved.secret,
      fromName: saved.fromName || 'DeployOS Team',
      replyTo: saved.replyTo || 'yassine@yassinechouraichi.com',
      notifyOnNewRequest: Boolean(saved.notifyOnNewRequest),
      updatedAt: saved.updatedAt,
    };
  }

  getWebhookPublic(): PublicWebhookSettings {
    const internal = this.getWebhookInternal();
    const envUrl = (process.env.EMAIL_WEBHOOK_URL || '').trim();
    const envSecret = (process.env.EMAIL_WEBHOOK_SECRET || '').trim();
    return {
      url: internal.url,
      fromName: internal.fromName,
      replyTo: internal.replyTo,
      notifyOnNewRequest: internal.notifyOnNewRequest,
      configured: internal.url.length > 0,
      hasSecret: internal.secret.length > 0,
      envManagedUrl: envUrl.length > 0,
      envManagedSecret: envSecret.length > 0,
      updatedAt: internal.updatedAt,
    };
  }

  saveWebhookSettings(
    patch: {
      url?: string;
      secret?: string;
      clearSecret?: boolean;
      fromName?: string;
      replyTo?: string;
      notifyOnNewRequest?: boolean;
    },
    actorEmail: string
  ): PublicWebhookSettings {
    const current = this.state.webhook ?? this.defaultWebhook();
    const now = new Date().toISOString();
    const nextSecret = patch.clearSecret
      ? ''
      : typeof patch.secret === 'string' && patch.secret.trim().length > 0
      ? patch.secret.trim()
      : current.secret;

    this.state.webhook = {
      url: patch.url !== undefined ? patch.url.trim() : current.url,
      secret: nextSecret,
      fromName:
        patch.fromName !== undefined && patch.fromName.trim().length > 0
          ? patch.fromName.trim()
          : current.fromName,
      replyTo:
        patch.replyTo !== undefined && patch.replyTo.trim().length > 0
          ? patch.replyTo.trim()
          : current.replyTo,
      notifyOnNewRequest:
        patch.notifyOnNewRequest !== undefined
          ? Boolean(patch.notifyOnNewRequest)
          : current.notifyOnNewRequest,
      updatedAt: now,
    };

    this.pgAdapter?.upsertWebhook(this.state.webhook);
    this.appendAuditInternal({
      actorEmail,
      action: 'webhook_updated',
      targetId: 'email-webhook',
      summary: this.state.webhook.url
        ? 'Updated email contact webhook configuration.'
        : 'Cleared email contact webhook endpoint.',
    });
    this.persist();
    return this.getWebhookPublic();
  }

  appendClientEmailLog(
    clientId: string,
    log: Omit<ClientEmailLog, 'id' | 'sentAt'>
  ): { client: ClientRecord; entry: ClientEmailLog } | null {
    const idx = this.state.clients.findIndex((c) => c.id === clientId);
    if (idx === -1) return null;

    const current = this.state.clients[idx];
    const now = new Date().toISOString();
    const entry: ClientEmailLog = {
      id: `eml_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
      ...log,
      sentAt: now,
    };
    const history = [entry, ...(current.emailHistory ?? [])].slice(0, 30);
    const updated: ClientRecord = {
      ...current,
      updatedAt: now,
      emailHistory: history,
    };
    this.state.clients[idx] = updated;
    this.pgAdapter?.upsertClient(updated);
    this.pgAdapter?.insertEmailLog(clientId, entry);

    this.appendAuditInternal({
      actorEmail: log.sentBy,
      action: 'client_email_sent',
      targetId: clientId,
      summary:
        log.status === 'sent'
          ? `Sent email "${log.subject.slice(0, 60)}" to ${current.fullName} (${current.email}).`
          : `Email delivery failed for ${current.fullName} (${current.email}).`,
    });
    this.persist();
    return { client: updated, entry };
  }

  getDashboardSummary() {
    const clients = this.listClients();
    const counts = {
      total: clients.length,
      pending: 0,
      approved: 0,
      waitlisted: 0,
      archived: 0,
    };

    const byRole: Record<string, number> = {};
    const byUseCase: Record<string, number> = {};
    const byAgent: Record<string, number> = {};

    const nowMs = Date.now();
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    let last7Days = 0;

    for (const c of clients) {
      counts[c.status] = (counts[c.status] || 0) + 1;
      byRole[c.role] = (byRole[c.role] || 0) + 1;
      byUseCase[c.useCase] = (byUseCase[c.useCase] || 0) + 1;
      for (const agent of c.aiAgents) {
        byAgent[agent] = (byAgent[agent] || 0) + 1;
      }
      if (nowMs - Date.parse(c.submittedAt) <= sevenDaysMs) {
        last7Days += 1;
      }
    }

    const approvalRate =
      counts.total > 0 ? Math.round((counts.approved / counts.total) * 100) : 0;

    return {
      counts,
      last7Days,
      approvalRate,
      breakdowns: {
        roles: Object.entries(byRole)
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count),
        useCases: Object.entries(byUseCase)
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count),
        aiAgents: Object.entries(byAgent)
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count),
      },
      recentClients: clients.slice(0, 6),
      recentActivity: this.state.audit.slice(0, 10),
    };
  }

  private appendAuditInternal(entry: Omit<AuditEntry, 'id' | 'createdAt'>): void {
    const item: AuditEntry = {
      id: `aud_${Date.now().toString(36)}_${crypto.randomBytes(2).toString('hex')}`,
      ...entry,
      createdAt: new Date().toISOString(),
    };
    this.state.audit = [item, ...this.state.audit].slice(0, 100);
    this.pgAdapter?.insertAudit(item);
  }
}
