import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Cloud,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Moon,
  Send,
  ShieldCheck,
  Sun,
  Webhook,
} from 'lucide-react';
import { toast } from 'sonner';
import { useTheme } from '../shared/ThemeProvider';
import { Button } from '../ui/button';
import {
  changeAdminPasswordApi,
  saveAdminWebhook,
  testAdminWebhook,
  type AdminWebhookSettings,
} from '../../lib/adminApi';

interface AdminSettingsViewProps {
  token: string;
  adminEmail: string;
  envManaged: boolean;
  passwordUpdatedAt: string | null;
  firebaseEmail: string | null;
  webhook: AdminWebhookSettings | null;
  onPasswordRotated: (freshToken: string, updatedAt: string) => void;
  onWebhookUpdated: (next: AdminWebhookSettings) => void;
  onConnectCloudSync: () => Promise<void>;
  onDisconnectCloudSync: () => Promise<void>;
}

function getPasswordStrength(value: string): { label: string; level: 0 | 1 | 2 | 3 } {
  if (!value) return { label: '', level: 0 };
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/[0-9]/.test(value) && /[^A-Za-z0-9]/.test(value)) score += 1;
  if (score <= 1) return { label: 'Weak', level: 1 };
  if (score <= 2) return { label: 'Good', level: 2 };
  return { label: 'Strong', level: 3 };
}

const SAMPLE_WEBHOOK_PAYLOAD = `{
  "event": "client.email.send",
  "sentAt": "2026-12-09T15:30:00.000Z",
  "fromName": "DeployOS Team",
  "replyTo": "yassine@yassinechouraichi.com",
  "to": "maya@orbitstack.io",
  "toName": "Maya Lin",
  "subject": "Welcome to DeployOS · Access Approved",
  "message": "Hi Maya, your whitelist request is approved...",
  "template": "whitelist_approved",
  "client": {
    "id": "WL_2026_ABCD",
    "company": "OrbitStack",
    "role": "Indie Founder",
    "status": "approved"
  }
}`;

export function AdminSettingsView({
  token,
  adminEmail,
  envManaged,
  passwordUpdatedAt,
  firebaseEmail,
  webhook,
  onPasswordRotated,
  onWebhookUpdated,
  onConnectCloudSync,
  onDisconnectCloudSync,
}: AdminSettingsViewProps) {
  const { theme, toggleTheme } = useTheme();

  // Password rotation state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);
  const [syncBusy, setSyncBusy] = useState(false);

  // Email Contact Webhook state
  const [webhookUrl, setWebhookUrl] = useState(webhook?.url ?? '');
  const [webhookSecret, setWebhookSecret] = useState('');
  const [clearSecret, setClearSecret] = useState(false);
  const [fromName, setFromName] = useState(webhook?.fromName ?? 'DeployOS Team');
  const [replyTo, setReplyTo] = useState(webhook?.replyTo ?? 'yassine@yassinechouraichi.com');
  const [notifyOnNewRequest, setNotifyOnNewRequest] = useState(
    webhook?.notifyOnNewRequest ?? false
  );
  const [savingWebhook, setSavingWebhook] = useState(false);
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [webhookSuccess, setWebhookSuccess] = useState<string | null>(null);
  const [showPayloadSchema, setShowPayloadSchema] = useState(false);

  useEffect(() => {
    if (webhook) {
      setWebhookUrl(webhook.url);
      setFromName(webhook.fromName);
      setReplyTo(webhook.replyTo);
      setNotifyOnNewRequest(webhook.notifyOnNewRequest);
    }
  }, [webhook]);

  const strength = getPasswordStrength(newPassword);

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setError(null);
    setSavedBanner(false);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError('Complete all three password fields.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choose a new password that differs from your current password.');
      return;
    }

    setSaving(true);
    try {
      const res = await changeAdminPasswordApi(token, {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      onPasswordRotated(res.token, res.updatedAt);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSavedBanner(true);
      toast.success('Admin password updated and prior sessions revoked');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to update password.';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWebhook = async (e: FormEvent) => {
    e.preventDefault();
    if (savingWebhook) return;
    setWebhookError(null);
    setWebhookSuccess(null);

    setSavingWebhook(true);
    try {
      const res = await saveAdminWebhook(token, {
        url: webhookUrl.trim(),
        secret: webhookSecret.trim() || undefined,
        clearSecret,
        fromName: fromName.trim(),
        replyTo: replyTo.trim(),
        notifyOnNewRequest,
      });
      onWebhookUpdated(res.webhook);
      setWebhookSecret('');
      setClearSecret(false);
      setWebhookSuccess(
        res.webhook.configured
          ? 'Email contact webhook saved. You can now send direct emails from the Clients section.'
          : 'Webhook endpoint cleared.'
      );
      toast.success('Email webhook settings saved');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to save webhook settings.';
      setWebhookError(message);
    } finally {
      setSavingWebhook(false);
    }
  };

  const handleTestWebhook = async () => {
    if (testingWebhook) return;
    setWebhookError(null);
    setWebhookSuccess(null);
    setTestingWebhook(true);
    try {
      const res = await testAdminWebhook(token);
      setWebhookSuccess(
        `Test webhook delivered successfully (HTTP ${res.statusCode ?? 200} in ${res.durationMs} ms).`
      );
      toast.success('Test email webhook delivered');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Webhook test failed.';
      setWebhookError(message);
      toast.error(message);
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleCloudAction = async () => {
    setSyncBusy(true);
    try {
      if (firebaseEmail) {
        await onDisconnectCloudSync();
      } else {
        await onConnectCloudSync();
      }
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Email Contact Webhook & Change Admin Password */}
      <div className="lg:col-span-7 space-y-6">
        {/* Email Contact Webhook Configuration Card */}
        <section
          id="email-webhook-settings"
          className="rounded-2xl border border-slate-200/85 bg-white p-6 sm:p-7 dark:border-slate-800/85 dark:bg-[#0D1322]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50/70 text-[#2563EB] dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-sky-400">
                <Webhook className="h-4.5 w-4.5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                    Email Contact Webhook
                  </h2>
                  {webhook?.configured && (
                    <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                      · Active
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Connect an HTTPS endpoint (n8n, Make, Zapier, Resend, or custom SMTP bridge) to send direct emails to clients from the admin panel.
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveWebhook} noValidate className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="settings-webhook-url"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                HTTPS Webhook Endpoint URL
              </label>
              <input
                id="settings-webhook-url"
                type="url"
                value={webhookUrl}
                disabled={Boolean(webhook?.envManagedUrl)}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://hooks.yourdomain.com/deployos-email"
                className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 font-mono text-xs text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:opacity-60 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
              />
              {webhook?.envManagedUrl && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  Managed via server secret EMAIL_WEBHOOK_URL.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-webhook-from"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Sender Name
                </label>
                <input
                  id="settings-webhook-from"
                  type="text"
                  value={fromName}
                  onChange={(e) => setFromName(e.target.value)}
                  placeholder="DeployOS Team"
                  className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-webhook-replyto"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Reply To Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="settings-webhook-replyto"
                    type="email"
                    value={replyTo}
                    onChange={(e) => setReplyTo(e.target.value)}
                    placeholder="you@yourdomain.com"
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="settings-webhook-secret"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Signing Secret (Optional)
                </label>
                {webhook?.hasSecret && !clearSecret && (
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    Secret saved · Sent as X-DeployOS-Signature
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="settings-webhook-secret"
                  type="password"
                  value={webhookSecret}
                  disabled={Boolean(webhook?.envManagedSecret)}
                  onChange={(e) => {
                    setWebhookSecret(e.target.value);
                    setClearSecret(false);
                  }}
                  placeholder={
                    webhook?.hasSecret
                      ? 'Leave blank to keep existing signing secret'
                      : 'Optional HMAC SHA256 signing key'
                  }
                  className="h-10.5 flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 disabled:opacity-60 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
                />
                {webhook?.hasSecret && !webhook.envManagedSecret && (
                  <button
                    type="button"
                    onClick={() => {
                      setClearSecret((prev) => !prev);
                      setWebhookSecret('');
                    }}
                    className={`h-10.5 rounded-xl border px-3 text-xs font-medium transition-colors cursor-pointer ${
                      clearSecret
                        ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:text-slate-950 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {clearSecret ? 'Will clear' : 'Clear'}
                  </button>
                )}
              </div>
            </div>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/85 bg-slate-50/60 px-3.5 py-3 text-xs cursor-pointer dark:border-slate-800 dark:bg-[#0B1120]">
              <div>
                <div className="font-medium text-slate-900 dark:text-slate-100">
                  Auto notify on new whitelist request
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Trigger a webhook event automatically whenever a new client applies.
                </div>
              </div>
              <input
                type="checkbox"
                checked={notifyOnNewRequest}
                onChange={(e) => setNotifyOnNewRequest(e.target.checked)}
                className="h-4 w-4 rounded accent-[#2563EB] cursor-pointer"
              />
            </label>

            {/* Collapsible JSON Payload Preview */}
            <div className="rounded-xl border border-slate-200/80 dark:border-slate-800/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowPayloadSchema((prev) => !prev)}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:text-slate-400 dark:hover:bg-slate-900/40 cursor-pointer"
              >
                <span>Inspect JSON payload sent to your webhook</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showPayloadSchema ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {showPayloadSchema && (
                <pre className="subtle-scrollbar overflow-x-auto border-t border-slate-200/80 bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-200 dark:border-slate-800">
                  {SAMPLE_WEBHOOK_PAYLOAD}
                </pre>
              )}
            </div>

            {webhookError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-300"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{webhookError}</span>
              </div>
            )}

            {webhookSuccess && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-300"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{webhookSuccess}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/80">
              <Button
                type="button"
                variant="secondaryOrbit"
                size="sm"
                disabled={testingWebhook || !webhook?.configured}
                onClick={handleTestWebhook}
                className="h-10 px-4"
              >
                <Send className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
                <span>{testingWebhook ? 'Testing...' : 'Send Test Ping'}</span>
              </Button>

              <Button type="submit" variant="brand" size="sm" disabled={savingWebhook} className="h-10 px-5">
                <span>{savingWebhook ? 'Saving...' : 'Save Webhook'}</span>
              </Button>
            </div>
          </form>
        </section>

        {/* Primary Security Card: Change Admin Password */}
        <section className="rounded-2xl border border-slate-200/85 bg-white p-6 sm:p-7 dark:border-slate-800/85 dark:bg-[#0D1322]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50/70 text-[#2563EB] dark:border-blue-900/70 dark:bg-blue-950/50 dark:text-sky-400">
                <KeyRound className="h-4.5 w-4.5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                  Change Admin Password
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Rotate your administrator password. All other active sessions are immediately invalidated.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowPasswords((prev) => !prev)}
              aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
              className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:text-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              {showPasswords ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {envManaged ? (
            <div className="mt-6 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              This deployment currently enforces the server environment secret{' '}
              <code className="font-mono font-semibold">ADMIN_PASSWORD</code>. Update that secret in your hosting environment to rotate access.
            </div>
          ) : (
            <form onSubmit={handlePasswordChange} noValidate className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="settings-current-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Current Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="settings-current-password"
                    type={showPasswords ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter your current password"
                    autoComplete="current-password"
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-new-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="settings-new-password"
                    type={showPasswords ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    autoComplete="new-password"
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
                  />
                </div>

                {newPassword.length > 0 && (
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex gap-1.5 flex-1 max-w-[160px]">
                      {[1, 2, 3].map((step) => (
                        <span
                          key={step}
                          className={`h-1 flex-1 rounded-full transition-colors ${
                            strength.level >= step
                              ? strength.level === 3
                                ? 'bg-emerald-500'
                                : strength.level === 2
                                ? 'bg-[#2563EB]'
                                : 'bg-amber-500'
                              : 'bg-slate-200 dark:bg-slate-800'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {strength.label}
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="settings-confirm-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="settings-confirm-password"
                    type={showPasswords ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re enter your new password"
                    autoComplete="new-password"
                    className="h-10.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3.5 text-sm text-slate-950 placeholder:text-slate-400 transition-all hover:border-slate-300 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {savedBanner && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-300"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>Password updated successfully. Your active session has been refreshed.</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {passwordUpdatedAt
                    ? `Last changed ${new Date(passwordUpdatedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}`
                    : 'Salted scrypt credential storage'}
                </span>

                <Button type="submit" variant="brand" size="lg" disabled={saving}>
                  <span>{saving ? 'Updating...' : 'Update Password'}</span>
                </Button>
              </div>
            </form>
          )}
        </section>
      </div>

      {/* Right Column: Account Info, Cloud Sync & Appearance */}
      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-2xl border border-slate-200/85 bg-white p-6 dark:border-slate-800/85 dark:bg-[#0D1322] space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4.5 w-4.5 text-[#2563EB] dark:text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
              Admin Account
            </h3>
          </div>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800/80">
              <span className="text-slate-500 dark:text-slate-400">Signed in as</span>
              <span className="font-medium text-slate-900 dark:text-slate-100">{adminEmail}</span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-slate-500 dark:text-slate-400">Console Route</span>
              <span className="font-mono text-slate-700 dark:text-slate-300">
                /my-admin-deployos
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-6 dark:border-slate-800/85 dark:bg-[#0D1322] space-y-3.5">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-4.5 w-4.5 text-[#2563EB] dark:text-sky-400" />
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">
              Cloud Database Sync
            </h3>
          </div>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {firebaseEmail
              ? `Connected to Firestore as ${firebaseEmail}. Updates sync automatically with cloud storage.`
              : 'Connect your verified Google administrator account to synchronize whitelist records directly with cloud Firestore.'}
          </p>
          <Button
            type="button"
            variant="secondaryOrbit"
            size="sm"
            disabled={syncBusy}
            onClick={handleCloudAction}
            className="w-full"
          >
            <span>
              {syncBusy
                ? 'Connecting...'
                : firebaseEmail
                ? 'Disconnect Cloud Sync'
                : 'Connect Google Cloud Sync'}
            </span>
          </Button>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-6 dark:border-slate-800/85 dark:bg-[#0D1322] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-950 dark:text-white">Appearance</h3>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Currently using {theme === 'dark' ? 'Dark' : 'Light'} workspace theme
            </p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
