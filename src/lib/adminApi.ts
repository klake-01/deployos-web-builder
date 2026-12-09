export type AdminClientStatus = 'pending' | 'approved' | 'waitlisted' | 'archived';

export interface AdminClientEmailLog {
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

export interface AdminClientRecord {
  id: string;
  fullName: string;
  email: string;
  company: string;
  role: string;
  useCase: string;
  serverSetup: string;
  aiAgents: string[];
  notes: string;
  status: AdminClientStatus;
  adminNotes: string;
  source: 'landing_inline' | 'modal_dialog' | 'admin_manual';
  submittedAt: string;
  updatedAt: string;
  emailHistory?: AdminClientEmailLog[];
}

export interface AdminWebhookSettings {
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

export interface AdminAuditRecord {
  id: string;
  actorEmail: string;
  action: string;
  targetId: string;
  summary: string;
  createdAt: string;
}

export interface AdminDashboardData {
  counts: {
    total: number;
    pending: number;
    approved: number;
    waitlisted: number;
    archived: number;
  };
  last7Days: number;
  approvalRate: number;
  breakdowns: {
    roles: { label: string; count: number }[];
    useCases: { label: string; count: number }[];
    aiAgents: { label: string; count: number }[];
  };
  recentClients: AdminClientRecord[];
  recentActivity: AdminAuditRecord[];
}

export interface AdminStatusResponse {
  configured: boolean;
  envManaged: boolean;
}

export interface AdminAuthResponse {
  ok: true;
  token: string;
  admin: {
    email: string;
    envManaged: boolean;
  };
}

export interface AdminMeResponse {
  email: string;
  envManaged: boolean;
  passwordUpdatedAt: string | null;
}

async function apiJson<T>(
  path: string,
  options?: {
    method?: string;
    token?: string | null;
    body?: unknown;
  }
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options?.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const res = await fetch(path, {
    method: options?.method ?? 'GET',
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message =
      typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function submitWhitelistToServer(payload: {
  id?: string;
  fullName: string;
  email: string;
  company: string;
  role: string;
  useCase: string;
  serverSetup: string;
  aiAgents: string[];
  notes: string;
  source: 'landing_inline' | 'modal_dialog';
}): Promise<{ ok: true; client: AdminClientRecord }> {
  return apiJson('/api/whitelist', {
    method: 'POST',
    body: payload,
  });
}

export async function fetchAdminStatus(): Promise<AdminStatusResponse> {
  return apiJson('/api/admin/status');
}

export async function setupInitialAdmin(payload: {
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<AdminAuthResponse> {
  return apiJson('/api/admin/setup', {
    method: 'POST',
    body: payload,
  });
}

export async function loginAdmin(password: string): Promise<AdminAuthResponse> {
  return apiJson('/api/admin/login', {
    method: 'POST',
    body: { password },
  });
}

export async function logoutAdmin(token: string): Promise<{ ok: true }> {
  return apiJson('/api/admin/logout', {
    method: 'POST',
    token,
  });
}

export async function fetchAdminMe(token: string): Promise<AdminMeResponse> {
  return apiJson('/api/admin/me', { token });
}

export async function changeAdminPasswordApi(
  token: string,
  payload: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }
): Promise<{ ok: true; token: string; updatedAt: string }> {
  return apiJson('/api/admin/password', {
    method: 'POST',
    token,
    body: payload,
  });
}

export async function fetchAdminDashboard(token: string): Promise<AdminDashboardData> {
  return apiJson('/api/admin/dashboard', { token });
}

export async function fetchAdminClients(
  token: string,
  params?: { status?: string; search?: string }
): Promise<{ clients: AdminClientRecord[]; total: number }> {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'all') qs.set('status', params.status);
  if (params?.search && params.search.trim()) qs.set('search', params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiJson(`/api/admin/clients${suffix}`, { token });
}

export async function updateAdminClientApi(
  token: string,
  id: string,
  patch: { status?: AdminClientStatus; adminNotes?: string }
): Promise<{ ok: true; client: AdminClientRecord }> {
  return apiJson(`/api/admin/clients/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: patch,
  });
}

export async function deleteAdminClientApi(
  token: string,
  id: string
): Promise<{ ok: true }> {
  return apiJson(`/api/admin/clients/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  });
}

export async function fetchAdminWebhook(
  token: string
): Promise<{ webhook: AdminWebhookSettings }> {
  return apiJson('/api/admin/webhook', { token });
}

export async function saveAdminWebhook(
  token: string,
  payload: {
    url: string;
    secret?: string;
    clearSecret?: boolean;
    fromName?: string;
    replyTo?: string;
    notifyOnNewRequest?: boolean;
  }
): Promise<{ ok: true; webhook: AdminWebhookSettings }> {
  return apiJson('/api/admin/webhook', {
    method: 'PUT',
    token,
    body: payload,
  });
}

export async function testAdminWebhook(
  token: string
): Promise<{ ok: true; statusCode: number | null; durationMs: number }> {
  return apiJson('/api/admin/webhook/test', {
    method: 'POST',
    token,
  });
}

export async function sendAdminClientEmail(
  token: string,
  clientId: string,
  payload: {
    subject: string;
    message: string;
    template?: string;
  }
): Promise<{
  ok: true;
  statusCode: number | null;
  durationMs: number;
  client: AdminClientRecord;
  emailLog?: AdminClientEmailLog;
}> {
  return apiJson(`/api/admin/clients/${encodeURIComponent(clientId)}/email`, {
    method: 'POST',
    token,
    body: payload,
  });
}
