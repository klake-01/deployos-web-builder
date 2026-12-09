import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import type {
  AuditEntry,
  ClientEmailLog,
  ClientRecord,
  ClientStatus,
  StoredWebhookSettings,
} from './store.ts';

const { Pool } = pg;

export interface PgQueryResult<R = Record<string, unknown>> {
  rows: R[];
  rowCount?: number | null;
}

export interface PgQueryable {
  query<R = Record<string, unknown>>(text: string, values?: unknown[]): Promise<PgQueryResult<R>>;
  end?(): Promise<void>;
}

export interface HydratedPgState {
  admin: {
    email: string;
    salt: string;
    hash: string;
    passwordVersion: number;
    updatedAt: string;
  } | null;
  clients: ClientRecord[];
  audit: AuditEntry[];
  webhook: StoredWebhookSettings | null;
}

function toIsoString(val: unknown, fallback?: string): string {
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'string' && val.length > 0) {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? val : new Date(parsed).toISOString();
  }
  return fallback ?? new Date().toISOString();
}

export class PgPersistenceAdapter {
  private pool: PgQueryable | null;
  private readonly connectionString: string | null;
  private readonly initSqlPath: string;
  private active = false;
  private pendingOps = new Set<Promise<void>>();

  constructor(options?: {
    connectionString?: string | null;
    pool?: PgQueryable;
    initSqlPath?: string;
  }) {
    this.pool = options?.pool ?? null;
    this.connectionString = options?.connectionString?.trim() || null;
    this.initSqlPath =
      options?.initSqlPath ?? path.resolve(process.cwd(), 'docker', 'postgres', 'init.sql');
  }

  get isHealthy(): boolean {
    return this.active && this.pool !== null;
  }

  async init(): Promise<HydratedPgState | null> {
    if (!this.pool) {
      if (!this.connectionString) return null;
      this.pool = new Pool({
        connectionString: this.connectionString,
        max: 10,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 3_000,
      });
    }

    try {
      await this.pool.query('SELECT 1');

      if (fs.existsSync(this.initSqlPath)) {
        const ddl = fs.readFileSync(this.initSqlPath, 'utf8');
        await this.pool.query(ddl);
      }

      const hydrated = await this.loadAll();
      this.active = true;
      return hydrated;
    } catch (err) {
      this.active = false;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[DeployOSStore] PostgreSQL unavailable (${msg}); falling back to local store.`);
      if (this.pool?.end) {
        try {
          await this.pool.end();
        } catch {
          // Ignore cleanup errors
        }
      }
      this.pool = null;
      return null;
    }
  }

  private enqueue(task: (db: PgQueryable) => Promise<void>): void {
    if (!this.active || !this.pool) return;
    const db = this.pool;
    const p = task(db)
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        console.error(`[DeployOSStore] PostgreSQL write failed: ${msg}`);
      })
      .finally(() => {
        this.pendingOps.delete(p);
      });
    this.pendingOps.add(p);
  }

  async flush(): Promise<void> {
    if (this.pendingOps.size === 0) return;
    await Promise.allSettled([...this.pendingOps]);
  }

  async close(): Promise<void> {
    await this.flush();
    this.active = false;
    if (this.pool?.end) {
      try {
        await this.pool.end();
      } catch {
        // Ignore shutdown errors
      }
    }
    this.pool = null;
  }

  private async loadAll(): Promise<HydratedPgState> {
    if (!this.pool) {
      return { admin: null, clients: [], audit: [], webhook: null };
    }

    const [adminRes, clientsRes, logsRes, webhookRes, auditRes] = await Promise.all([
      this.pool.query<{
        email: string;
        password_salt: string;
        password_hash: string;
        password_version: number;
        updated_at: unknown;
      }>('SELECT email, password_salt, password_hash, password_version, updated_at FROM admins ORDER BY updated_at DESC LIMIT 1'),
      this.pool.query<{
        id: string;
        full_name: string;
        email: string;
        company: string;
        role: string;
        use_case: string;
        server_setup: string;
        ai_agents: unknown;
        notes: string;
        status: ClientStatus;
        admin_notes: string;
        source: 'landing_inline' | 'modal_dialog' | 'admin_manual';
        submitted_at: unknown;
        updated_at: unknown;
      }>('SELECT * FROM whitelist_requests ORDER BY submitted_at DESC'),
      this.pool.query<{
        id: string;
        client_id: string;
        recipient_email: string;
        subject: string;
        message_preview: string;
        template: string;
        status: 'sent' | 'failed';
        http_status: number | null;
        error_message: string;
        sent_by: string;
        sent_at: unknown;
      }>('SELECT * FROM client_email_logs ORDER BY sent_at DESC'),
      this.pool.query<{
        url: string;
        signing_secret: string;
        from_name: string;
        reply_to: string;
        notify_on_new_request: boolean;
        updated_at: unknown;
      }>('SELECT * FROM email_webhook_settings WHERE id = 1 LIMIT 1'),
      this.pool.query<{
        id: string;
        actor_email: string;
        action: AuditEntry['action'];
        target_id: string;
        summary: string;
        created_at: unknown;
      }>('SELECT * FROM admin_audit ORDER BY created_at DESC LIMIT 100'),
    ]);

    const logsByClient = new Map<string, ClientEmailLog[]>();
    for (const row of logsRes.rows) {
      const list = logsByClient.get(row.client_id) ?? [];
      if (list.length < 30) {
        list.push({
          id: row.id,
          to: row.recipient_email,
          subject: row.subject,
          messagePreview: row.message_preview,
          template: row.template,
          status: row.status,
          httpStatus: row.http_status,
          errorMessage: row.error_message || '',
          sentBy: row.sent_by,
          sentAt: toIsoString(row.sent_at),
        });
        logsByClient.set(row.client_id, list);
      }
    }

    const clients: ClientRecord[] = clientsRes.rows.map((r) => ({
      id: r.id,
      fullName: r.full_name,
      email: r.email,
      company: r.company,
      role: r.role,
      useCase: r.use_case,
      serverSetup: r.server_setup,
      aiAgents: Array.isArray(r.ai_agents)
        ? r.ai_agents.filter((x): x is string => typeof x === 'string')
        : [],
      notes: r.notes,
      status: r.status,
      adminNotes: r.admin_notes || '',
      source: r.source,
      submittedAt: toIsoString(r.submitted_at),
      updatedAt: toIsoString(r.updated_at),
      emailHistory: logsByClient.get(r.id) ?? [],
    }));

    const adminRow = adminRes.rows[0];
    const admin = adminRow
      ? {
          email: adminRow.email,
          salt: adminRow.password_salt,
          hash: adminRow.password_hash,
          passwordVersion: Number(adminRow.password_version) || 1,
          updatedAt: toIsoString(adminRow.updated_at),
        }
      : null;

    const whRow = webhookRes.rows[0];
    const webhook: StoredWebhookSettings | null = whRow
      ? {
          url: whRow.url || '',
          secret: whRow.signing_secret || '',
          fromName: whRow.from_name || 'DeployOS Team',
          replyTo: whRow.reply_to || 'yassine@yassinechouraichi.com',
          notifyOnNewRequest: Boolean(whRow.notify_on_new_request),
          updatedAt: whRow.url || whRow.signing_secret ? toIsoString(whRow.updated_at) : null,
        }
      : null;

    const audit: AuditEntry[] = auditRes.rows.map((a) => ({
      id: a.id,
      actorEmail: a.actor_email,
      action: a.action,
      targetId: a.target_id,
      summary: a.summary,
      createdAt: toIsoString(a.created_at),
    }));

    return { admin, clients, audit, webhook };
  }

  upsertAdmin(admin: {
    email: string;
    salt: string;
    hash: string;
    passwordVersion: number;
    updatedAt: string;
  }): void {
    this.enqueue(async (db) => {
      await db.query(
        `INSERT INTO admins (id, email, display_name, role, password_salt, password_hash, password_version, updated_at)
         VALUES ('admin_primary', $1, 'Administrator', 'super_admin', $2, $3, $4, $5)
         ON CONFLICT (id) DO UPDATE SET
           email = EXCLUDED.email,
           password_salt = EXCLUDED.password_salt,
           password_hash = EXCLUDED.password_hash,
           password_version = EXCLUDED.password_version,
           updated_at = EXCLUDED.updated_at`,
        [admin.email, admin.salt, admin.hash, admin.passwordVersion, admin.updatedAt]
      );
    });
  }

  upsertClient(client: ClientRecord): void {
    this.enqueue(async (db) => {
      await db.query(
        `INSERT INTO whitelist_requests (
           id, full_name, email, company, role, use_case, server_setup,
           ai_agents, notes, status, admin_notes, source, submitted_at, updated_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           admin_notes = EXCLUDED.admin_notes,
           updated_at = EXCLUDED.updated_at`,
        [
          client.id,
          client.fullName,
          client.email,
          client.company,
          client.role,
          client.useCase,
          client.serverSetup,
          JSON.stringify(client.aiAgents),
          client.notes,
          client.status,
          client.adminNotes,
          client.source,
          client.submittedAt,
          client.updatedAt,
        ]
      );
    });
  }

  removeClient(id: string): void {
    this.enqueue(async (db) => {
      await db.query('DELETE FROM whitelist_requests WHERE id = $1', [id]);
    });
  }

  insertEmailLog(clientId: string, entry: ClientEmailLog): void {
    this.enqueue(async (db) => {
      await db.query(
        `INSERT INTO client_email_logs (
           id, client_id, recipient_email, subject, message_preview,
           template, status, http_status, error_message, sent_by, sent_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         ON CONFLICT (id) DO NOTHING`,
        [
          entry.id,
          clientId,
          entry.to,
          entry.subject.slice(0, 160),
          entry.messagePreview.slice(0, 200),
          entry.template.slice(0, 60),
          entry.status,
          entry.httpStatus,
          entry.errorMessage,
          entry.sentBy,
          entry.sentAt,
        ]
      );
    });
  }

  upsertWebhook(webhook: StoredWebhookSettings): void {
    this.enqueue(async (db) => {
      await db.query(
        `INSERT INTO email_webhook_settings (id, url, signing_secret, from_name, reply_to, notify_on_new_request, updated_at)
         VALUES (1, $1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           url = EXCLUDED.url,
           signing_secret = EXCLUDED.signing_secret,
           from_name = EXCLUDED.from_name,
           reply_to = EXCLUDED.reply_to,
           notify_on_new_request = EXCLUDED.notify_on_new_request,
           updated_at = EXCLUDED.updated_at`,
        [
          webhook.url,
          webhook.secret,
          webhook.fromName,
          webhook.replyTo,
          webhook.notifyOnNewRequest,
          webhook.updatedAt ?? new Date().toISOString(),
        ]
      );
    });
  }

  insertAudit(entry: AuditEntry): void {
    this.enqueue(async (db) => {
      await db.query(
        `INSERT INTO admin_audit (id, actor_email, action, target_id, summary, created_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO NOTHING`,
        [
          entry.id,
          entry.actorEmail,
          entry.action,
          entry.targetId,
          entry.summary.slice(0, 400),
          entry.createdAt,
        ]
      );
    });
  }
}
