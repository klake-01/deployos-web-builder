import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

export interface EmailWebhookConfig {
  url: string;
  secret: string;
  fromName: string;
  replyTo: string;
  notifyOnNewRequest: boolean;
}

export interface EmailWebhookPayload {
  event: 'client.email.send' | 'whitelist.submitted' | 'webhook.test';
  sentAt: string;
  fromName: string;
  replyTo: string;
  to: string;
  toName: string;
  subject: string;
  message: string;
  template?: string;
  client?: {
    id: string;
    fullName: string;
    email: string;
    company: string;
    role: string;
    useCase: string;
    serverSetup: string;
    aiAgents: string[];
    status: string;
  };
}

export interface WebhookDispatchResult {
  ok: boolean;
  statusCode: number | null;
  error?: string;
  durationMs: number;
}

export type WebhookFetchFn = (
  url: string,
  init: RequestInit
) => Promise<{ ok: boolean; status: number; text: () => Promise<string> }>;

function isBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a >= 224) return true; // multicast & reserved
  return false;
}

function isBlockedIpv6(rawIp: string): boolean {
  const ip = rawIp.toLowerCase().replace(/^\[|\]$/g, '');
  if (ip === '::' || ip === '::1') return true;
  if (ip.startsWith('fc') || ip.startsWith('fd')) return true; // ULA fc00::/7
  if (
    ip.startsWith('fe8') ||
    ip.startsWith('fe9') ||
    ip.startsWith('fea') ||
    ip.startsWith('feb')
  ) {
    return true; // link-local fe80::/10
  }
  if (ip.startsWith('::ffff:')) {
    const mapped = ip.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) {
      return isBlockedIpv4(mapped);
    }
    return true;
  }
  return false;
}

export function isBlockedIpAddress(ip: string): boolean {
  const clean = ip.replace(/^\[|\]$/g, '');
  const version = net.isIP(clean);
  if (version === 4) return isBlockedIpv4(clean);
  if (version === 6) return isBlockedIpv6(clean);
  return false;
}

export function validateWebhookUrl(
  rawUrl: string
): { ok: true; url: string; hostname: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'Webhook URL is required.' };
  }
  if (trimmed.length > 500) {
    return { ok: false, error: 'Webhook URL must be 500 characters or fewer.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Enter a valid HTTPS webhook URL.' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, error: 'Webhook URL must use HTTPS for secure email delivery.' };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Webhook URL must not contain embedded credentials.' };
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal' ||
    host === 'metadata'
  ) {
    return { ok: false, error: 'Private or local network webhook URLs are not permitted.' };
  }

  if (net.isIP(host) !== 0 && isBlockedIpAddress(host)) {
    return { ok: false, error: 'Private, loopback, or metadata IP addresses are not permitted.' };
  }

  if (!host.includes('.') && net.isIP(host) === 0) {
    return { ok: false, error: 'Webhook URL must use a fully qualified public domain name.' };
  }

  return { ok: true, url: parsed.toString(), hostname: host };
}

async function verifyPublicDnsResolution(hostname: string): Promise<boolean> {
  if (net.isIP(hostname) !== 0) {
    return !isBlockedIpAddress(hostname);
  }
  try {
    const records = await dns.lookup(hostname, { all: true });
    if (!records.length) return false;
    return records.every((rec) => !isBlockedIpAddress(rec.address));
  } catch {
    return false;
  }
}

export function signWebhookBody(rawBody: string, secret: string, timestamp: string): string {
  return crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');
}

export async function dispatchEmailWebhook(
  config: EmailWebhookConfig,
  payload: EmailWebhookPayload,
  options?: {
    fetchImpl?: WebhookFetchFn;
    skipDnsCheck?: boolean;
    timeoutMs?: number;
  }
): Promise<WebhookDispatchResult> {
  const startedAt = Date.now();
  const validated = validateWebhookUrl(config.url);
  if (!validated.ok) {
    return {
      ok: false,
      statusCode: null,
      error: validated.error,
      durationMs: Date.now() - startedAt,
    };
  }

  if (!options?.skipDnsCheck) {
    const dnsSafe = await verifyPublicDnsResolution(validated.hostname);
    if (!dnsSafe) {
      return {
        ok: false,
        statusCode: null,
        error: 'Webhook host could not be verified as a public endpoint.',
        durationMs: Date.now() - startedAt,
      };
    }
  }

  const rawBody = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'DeployOS-Webhook/1.0',
    'X-DeployOS-Event': payload.event,
    'X-DeployOS-Timestamp': timestamp,
  };

  if (config.secret.trim().length > 0) {
    headers['X-DeployOS-Signature'] = `sha256=${signWebhookBody(
      rawBody,
      config.secret.trim(),
      timestamp
    )}`;
  }

  const controller = new AbortController();
  const timeoutMs = options?.timeoutMs ?? 8000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const fetchFn =
      options?.fetchImpl ??
      ((url: string, init: RequestInit) => fetch(url, init));

    const res = await fetchFn(validated.url, {
      method: 'POST',
      headers,
      body: rawBody,
      redirect: 'error',
      signal: controller.signal,
    });

    const durationMs = Date.now() - startedAt;
    if (!res.ok) {
      const snippet = (await res.text().catch(() => '')).slice(0, 180).trim();
      return {
        ok: false,
        statusCode: res.status,
        error: snippet
          ? `Webhook responded with HTTP ${res.status}: ${snippet}`
          : `Webhook endpoint responded with HTTP ${res.status}.`,
        durationMs,
      };
    }

    return {
      ok: true,
      statusCode: res.status,
      durationMs,
    };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      statusCode: null,
      error: isAbort
        ? 'Webhook request timed out after 8 seconds.'
        : 'Unable to reach the configured email webhook endpoint.',
      durationMs,
    };
  } finally {
    clearTimeout(timer);
  }
}
