import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Search,
  Send,
  Server,
  Trash2,
  User,
  Webhook,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  AdminClientRecord,
  AdminClientStatus,
  AdminWebhookSettings,
} from '../../lib/adminApi';
import { Button } from '../ui/button';
import { Sheet, SheetContent, SheetTitle } from '../ui/sheet';

interface AdminClientsViewProps {
  clients: AdminClientRecord[];
  statusCounts: {
    total: number;
    pending: number;
    approved: number;
    waitlisted: number;
    archived: number;
  };
  webhook: AdminWebhookSettings | null;
  loading: boolean;
  statusFilter: string;
  onStatusFilterChange: (next: string) => void;
  searchQuery: string;
  onSearchQueryChange: (next: string) => void;
  selectedClient: AdminClientRecord | null;
  onSelectClient: (client: AdminClientRecord | null) => void;
  onUpdateClient: (
    id: string,
    patch: { status?: AdminClientStatus; adminNotes?: string }
  ) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
  onSendClientEmail: (
    clientId: string,
    payload: { subject: string; message: string; template: string }
  ) => Promise<void>;
  onOpenWebhookSettings: () => void;
}

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'waitlisted', label: 'Waitlisted' },
  { id: 'archived', label: 'Archived' },
] as const;

const STATUS_OPTIONS: { id: AdminClientStatus; label: string }[] = [
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'waitlisted', label: 'Waitlisted' },
  { id: 'archived', label: 'Archived' },
];

const STATUS_STYLE: Record<AdminClientStatus, string> = {
  pending:
    'text-amber-700 bg-amber-50 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
  approved:
    'text-emerald-700 bg-emerald-50 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60',
  waitlisted:
    'text-[#1D4ED8] bg-blue-50 border-blue-200/80 dark:bg-blue-950/45 dark:text-sky-300 dark:border-blue-900/60',
  archived:
    'text-slate-600 bg-slate-100 border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700/80',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface EmailTemplateDef {
  id: string;
  label: string;
  build: (client: AdminClientRecord) => { subject: string; message: string };
}

const EMAIL_TEMPLATES: EmailTemplateDef[] = [
  {
    id: 'whitelist_approved',
    label: 'Whitelist Approved',
    build: (c) => ({
      subject: `Welcome to DeployOS, ${c.fullName.split(' ')[0]} · Access Approved`,
      message: `Hi ${c.fullName},\n\nYour whitelist request for ${c.company} has been approved.\n\nWe reviewed your target setup (${c.serverSetup}) and AI workflow (${c.aiAgents.join(', ')}), and your private onboarding access is ready.\n\nReply directly to this email with the GitHub username you would like invited to the private release package, and we will send over your setup token and Windows Desktop installer link right away.\n\nBest,\nYassine CHOURAICHI\nDeployOS`,
    }),
  },
  {
    id: 'request_more_info',
    label: 'Request Stack Details',
    build: (c) => ({
      subject: `Quick question about your DeployOS request for ${c.company}`,
      message: `Hi ${c.fullName},\n\nThanks for requesting access to DeployOS for ${c.company}.\n\nBefore we prepare your onboarding credentials for ${c.serverSetup}, could you share which databases and runtime frameworks you plan to deploy first?\n\nOnce confirmed, we can prioritize your setup slot.\n\nBest,\nDeployOS Team`,
    }),
  },
  {
    id: 'waitlist_update',
    label: 'Waitlist Update',
    build: (c) => ({
      subject: `Update on your DeployOS whitelist slot (${c.company})`,
      message: `Hi ${c.fullName},\n\nThank you for your patience while we onboard current cohorts. Your request for ${c.company} is reserved in our next onboarding wave.\n\nWe will follow up as soon as your private access token is ready.\n\nBest,\nDeployOS Team`,
    }),
  },
];

function exportClientsCsv(clients: AdminClientRecord[]) {
  const headers = [
    'ID',
    'Full Name',
    'Email',
    'Company',
    'Role',
    'Use Case',
    'Server Setup',
    'AI Agents',
    'Status',
    'Emails Sent',
    'Submitted At',
    'Notes',
    'Admin Notes',
  ];
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const rows = clients.map((c) =>
    [
      c.id,
      c.fullName,
      c.email,
      c.company,
      c.role,
      c.useCase,
      c.serverSetup,
      c.aiAgents.join('; '),
      c.status,
      String((c.emailHistory ?? []).filter((e) => e.status === 'sent').length),
      c.submittedAt,
      c.notes,
      c.adminNotes,
    ]
      .map(escape)
      .join(',')
  );

  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `deployos-clients-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Exported ${clients.length} client records`);
}

export function AdminClientsView({
  clients,
  statusCounts,
  webhook,
  loading,
  statusFilter,
  onStatusFilterChange,
  searchQuery,
  onSearchQueryChange,
  selectedClient,
  onSelectClient,
  onUpdateClient,
  onDeleteClient,
  onSendClientEmail,
  onOpenWebhookSettings,
}: AdminClientsViewProps) {
  const [drawerTab, setDrawerTab] = useState<'overview' | 'email'>('overview');
  const [draftStatus, setDraftStatus] = useState<AdminClientStatus>('pending');
  const [draftNotes, setDraftNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Direct email composer state
  const [emailTemplate, setEmailTemplate] = useState<string>('whitelist_approved');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSentBanner, setEmailSentBanner] = useState(false);

  useEffect(() => {
    if (selectedClient) {
      setDraftStatus(selectedClient.status);
      setDraftNotes(selectedClient.adminNotes);
      setConfirmDelete(false);
      setEmailError(null);
      setEmailSentBanner(false);
      const defaultTpl = EMAIL_TEMPLATES[0].build(selectedClient);
      setEmailTemplate(EMAIL_TEMPLATES[0].id);
      setEmailSubject(defaultTpl.subject);
      setEmailMessage(defaultTpl.message);
    }
  }, [selectedClient?.id]);

  const tabCountFor = useMemo(
    () => ({
      all: statusCounts.total,
      pending: statusCounts.pending,
      approved: statusCounts.approved,
      waitlisted: statusCounts.waitlisted,
      archived: statusCounts.archived,
    }),
    [statusCounts]
  );

  const openClient = (client: AdminClientRecord, tab: 'overview' | 'email') => {
    setDrawerTab(tab);
    onSelectClient(client);
  };

  const applyTemplate = (tpl: EmailTemplateDef) => {
    if (!selectedClient) return;
    const built = tpl.build(selectedClient);
    setEmailTemplate(tpl.id);
    setEmailSubject(built.subject);
    setEmailMessage(built.message);
    setEmailError(null);
    setEmailSentBanner(false);
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Ignore clipboard failures
    }
    setCopiedEmail(true);
    toast.success('Client email copied');
    window.setTimeout(() => setCopiedEmail(false), 1600);
  };

  const handleSaveDetails = async () => {
    if (!selectedClient || saving) return;
    setSaving(true);
    try {
      await onUpdateClient(selectedClient.id, {
        status: draftStatus,
        adminNotes: draftNotes,
      });
      toast.success(`Updated ${selectedClient.company}`);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedClient || saving) return;
    setSaving(true);
    try {
      await onDeleteClient(selectedClient.id);
      onSelectClient(null);
      toast.success('Client record removed');
    } finally {
      setSaving(false);
    }
  };

  const handleSendEmail = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedClient || sendingEmail) return;
    setEmailError(null);
    setEmailSentBanner(false);

    if (emailSubject.trim().length < 2) {
      setEmailError('Enter an email subject (at least 2 characters).');
      return;
    }
    if (emailMessage.trim().length < 10) {
      setEmailError('Enter an email message (at least 10 characters).');
      return;
    }

    setSendingEmail(true);
    try {
      await onSendClientEmail(selectedClient.id, {
        subject: emailSubject.trim(),
        message: emailMessage.trim(),
        template: emailTemplate,
      });
      setEmailSentBanner(true);
      toast.success(`Email dispatched to ${selectedClient.email}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send email through webhook.';
      setEmailError(msg);
      toast.error(msg);
    } finally {
      setSendingEmail(false);
    }
  };

  const mailtoHref = selectedClient
    ? `mailto:${encodeURIComponent(selectedClient.email)}?subject=${encodeURIComponent(
        emailSubject
      )}&body=${encodeURIComponent(emailMessage)}`
    : '#';

  const webhookConfigured = Boolean(webhook?.configured);

  return (
    <div className="space-y-5">
      {/* Top Filter & Utility Bar */}
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div
          role="tablist"
          aria-label="Filter clients by status"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/90 bg-slate-50/90 p-1 dark:border-slate-800 dark:bg-[#0D1322]"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const count = tabCountFor[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onStatusFilterChange(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-[#2563EB] dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search name, email, company..."
              aria-label="Search clients"
              className="h-9.5 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-100 dark:focus:border-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenWebhookSettings}
              className={`inline-flex h-9.5 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                webhookConfigured
                  ? 'border-emerald-200/90 bg-emerald-50/70 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-[#2563EB]/40 hover:text-[#2563EB] dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-300 dark:hover:border-sky-400/40 dark:hover:text-sky-400'
              }`}
            >
              <Webhook className="h-3.5 w-3.5 shrink-0" />
              <span>{webhookConfigured ? 'Email Webhook Ready' : 'Setup Email Webhook'}</span>
            </button>

            <Button
              type="button"
              variant="secondaryOrbit"
              size="sm"
              disabled={clients.length === 0}
              onClick={() => exportClientsCsv(clients)}
              className="h-9.5 px-3.5 shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
              <span>Export CSV</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Desktop Data Table */}
      <div className="hidden md:block overflow-hidden rounded-2xl border border-slate-200/85 bg-white dark:border-slate-800/85 dark:bg-[#0D1322]">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/70 text-[11px] font-semibold text-slate-500 dark:border-slate-800/80 dark:bg-[#0B1120] dark:text-slate-400">
                <th className="px-5 py-3.5">Client</th>
                <th className="px-5 py-3.5">Company &amp; Role</th>
                <th className="px-5 py-3.5">Server &amp; AI Stack</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Submitted</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {loading && clients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-xs text-slate-500">
                    Loading client records...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      No matching clients found
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Try clearing your filter or search query to view all whitelist requests.
                    </p>
                  </td>
                </tr>
              ) : (
                clients.map((client) => {
                  const sentCount = (client.emailHistory ?? []).filter(
                    (e) => e.status === 'sent'
                  ).length;
                  return (
                    <tr
                      key={client.id}
                      onClick={() => openClient(client, 'overview')}
                      className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-900/45 cursor-pointer"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            aria-hidden="true"
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 font-mono text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300"
                          >
                            {getInitials(client.fullName)}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-semibold text-slate-950 dark:text-white">
                              {client.fullName}
                            </div>
                            <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {client.email}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="font-medium text-slate-800 dark:text-slate-200">
                          {client.company}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {client.role}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {client.serverSetup}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {client.aiAgents.join(' · ')}
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[client.status]}`}
                          >
                            {client.status}
                          </span>
                          {sentCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              <Mail className="h-3 w-3 text-[#2563EB] dark:text-sky-400" />
                              <span>
                                {sentCount} {sentCount === 1 ? 'email sent' : 'emails sent'}
                              </span>
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                        {new Date(client.submittedAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </td>

                      <td
                        className="px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openClient(client, 'email')}
                            aria-label={`Email ${client.fullName}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-[#2563EB]/45 hover:bg-blue-50/70 hover:text-[#2563EB] dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300 dark:hover:border-sky-400/45 dark:hover:bg-blue-950/40 dark:hover:text-sky-300 cursor-pointer"
                          >
                            <Send className="h-3 w-3" />
                            <span>Email</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openClient(client, 'overview')}
                            aria-label={`Review ${client.fullName}`}
                            className="inline-flex h-8 items-center rounded-lg px-2.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-50/70 dark:text-sky-400 dark:hover:bg-blue-950/40 cursor-pointer"
                          >
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile & Compact Card List */}
      <div className="md:hidden space-y-3">
        {loading && clients.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/85 bg-white p-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0D1322]">
            Loading client records...
          </div>
        ) : clients.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/85 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#0D1322]">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              No matching clients found
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Try clearing your filter or search query.
            </p>
          </div>
        ) : (
          clients.map((client) => {
            const sentCount = (client.emailHistory ?? []).filter(
              (e) => e.status === 'sent'
            ).length;
            return (
              <div
                key={client.id}
                className="rounded-2xl border border-slate-200/85 bg-white p-4 space-y-3 dark:border-slate-800/85 dark:bg-[#0D1322]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-slate-50 font-mono text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-300"
                    >
                      {getInitials(client.fullName)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                        {client.fullName}
                      </div>
                      <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                        {client.email}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[client.status]}`}
                  >
                    {client.status}
                  </span>
                </div>

                <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1">
                  <div>
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {client.company}
                    </span>{' '}
                    · {client.role}
                  </div>
                  <div>
                    {client.serverSetup} · {client.aiAgents.join(', ')}
                  </div>
                  {sentCount > 0 && (
                    <div className="inline-flex items-center gap-1 text-[#2563EB] dark:text-sky-400 tabular-nums">
                      <Mail className="h-3 w-3" />
                      <span>
                        {sentCount} {sentCount === 1 ? 'email sent' : 'emails sent'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => openClient(client, 'email')}
                    className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-800 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-200 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
                    <span>Send Email</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openClient(client, 'overview')}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-50/90 text-xs font-semibold text-[#1D4ED8] dark:bg-blue-950/50 dark:text-sky-300 cursor-pointer"
                  >
                    Review Details
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Client Detail & Direct Email Slide-over Drawer */}
      <Sheet open={!!selectedClient} onOpenChange={(open) => !open && onSelectClient(null)}>
        <SheetContent
          side="right"
          className="flex h-full w-full sm:max-w-xl flex-col gap-0 p-0 overflow-hidden"
        >
          {selectedClient && (
            <>
              {/* Pinned Drawer Header */}
              <div className="shrink-0 border-b border-slate-200/85 px-5 sm:px-6 pt-5 pb-4 dark:border-slate-800/85">
                <div className="flex items-start gap-3.5 pr-8">
                  <div
                    aria-hidden="true"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-50/70 font-mono text-sm font-bold text-[#2563EB] dark:border-blue-900/60 dark:bg-blue-950/45 dark:text-sky-400"
                  >
                    {getInitials(selectedClient.fullName)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-[#2563EB] dark:text-sky-400">
                        {selectedClient.id}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-medium capitalize ${STATUS_STYLE[selectedClient.status]}`}
                      >
                        {selectedClient.status}
                      </span>
                    </div>
                    <SheetTitle className="mt-0.5 truncate text-lg sm:text-xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
                      {selectedClient.fullName}
                    </SheetTitle>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {selectedClient.company} · {selectedClient.role}
                    </p>
                  </div>
                </div>

                {/* Drawer Segmented Tabs */}
                <div
                  role="tablist"
                  aria-label="Client drawer sections"
                  className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-slate-200/85 bg-slate-50/90 p-1 dark:border-slate-800 dark:bg-[#0B1120]"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={drawerTab === 'overview'}
                    onClick={() => setDrawerTab('overview')}
                    className={`rounded-lg py-2 text-xs font-medium transition-all cursor-pointer ${
                      drawerTab === 'overview'
                        ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    Overview &amp; Review
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={drawerTab === 'email'}
                    onClick={() => setDrawerTab('email')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-all cursor-pointer ${
                      drawerTab === 'email'
                        ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    <Send className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
                    <span>Direct Email</span>
                    {(selectedClient.emailHistory?.length ?? 0) > 0 && (
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {selectedClient.emailHistory?.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Scrollable Drawer Body */}
              <div className="subtle-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 py-5">
                {drawerTab === 'overview' ? (
                  <div className="space-y-5">
                    {/* Profile Metadata Card */}
                    <div className="rounded-xl border border-slate-200/85 bg-slate-50/70 p-4 space-y-2.5 text-xs dark:border-slate-800/85 dark:bg-[#0B1120]">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300 min-w-0">
                          <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="font-medium truncate">{selectedClient.email}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyEmail(selectedClient.email)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-white hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white cursor-pointer"
                        >
                          {copiedEmail ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                        <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          {selectedClient.company} · {selectedClient.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                        <Server className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>
                          {selectedClient.serverSetup} · {selectedClient.useCase}
                        </span>
                      </div>
                      <div className="flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                        <User className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>AI Agents: {selectedClient.aiAgents.join(', ')}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-200/70 dark:border-slate-800/70">
                        <Clock className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          Submitted{' '}
                          {new Date(selectedClient.submittedAt).toLocaleString('en-US', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Client Deployment Plan */}
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Deployment Plan
                      </div>
                      <div className="rounded-xl border border-slate-200/85 bg-white p-3.5 text-sm leading-relaxed text-slate-700 dark:border-slate-800/85 dark:bg-[#0B1120] dark:text-slate-300">
                        {selectedClient.notes}
                      </div>
                    </div>

                    {/* Quick Onboarding Status Selector */}
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Onboarding Status
                      </div>
                      <div
                        role="radiogroup"
                        aria-label="Onboarding Status"
                        className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                      >
                        {STATUS_OPTIONS.map((opt) => {
                          const active = draftStatus === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              onClick={() => setDraftStatus(opt.id)}
                              className={`h-9 rounded-xl border text-xs font-medium transition-all cursor-pointer ${
                                active
                                  ? 'border-[#2563EB] bg-blue-50/90 text-[#1D4ED8] shadow-2xs dark:border-sky-400 dark:bg-blue-950/60 dark:text-sky-300'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Internal Admin Notes */}
                    <div className="space-y-2">
                      <label
                        htmlFor="client-admin-notes"
                        className="block text-xs font-semibold text-slate-900 dark:text-slate-100"
                      >
                        Internal Admin Notes
                      </label>
                      <textarea
                        id="client-admin-notes"
                        rows={4}
                        value={draftNotes}
                        onChange={(e) => setDraftNotes(e.target.value)}
                        placeholder="Record onboarding token status, server notes, or follow up details..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400 resize-none"
                      />
                    </div>

                    {/* Save & Safe Delete */}
                    <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                      <Button
                        type="button"
                        variant="brand"
                        size="lg"
                        disabled={saving}
                        onClick={handleSaveDetails}
                        className="w-full"
                      >
                        <Check className="h-4 w-4" />
                        <span>{saving ? 'Saving changes...' : 'Save Changes'}</span>
                      </Button>

                      {!confirmDelete ? (
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(true)}
                          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-rose-200/80 bg-rose-50/40 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-900/60 dark:bg-rose-950/20 dark:text-rose-300 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete Client Record</span>
                        </button>
                      ) : (
                        <div className="rounded-xl border border-rose-300 bg-rose-50/80 p-3.5 dark:border-rose-900/70 dark:bg-rose-950/40 space-y-2.5">
                          <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
                            Permanently remove {selectedClient.fullName} from the client list?
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={handleConfirmDelete}
                              className="flex-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete(false)}
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Direct Email Composer Tab */
                  <div className="space-y-5">
                    {!webhookConfigured && (
                      <div className="rounded-xl border border-amber-200/90 bg-amber-50/75 p-4 dark:border-amber-900/60 dark:bg-amber-950/30 space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <Webhook className="h-4 w-4 shrink-0 mt-0.5 text-amber-700 dark:text-amber-300" />
                          <div className="text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                            Connect your HTTPS email webhook (n8n, Make, Zapier, Resend, or SMTP bridge) in Settings to send emails directly from this console.
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectClient(null);
                            onOpenWebhookSettings();
                          }}
                          className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-amber-900 px-3 text-xs font-semibold text-white hover:bg-amber-800 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300 cursor-pointer"
                        >
                          <Webhook className="h-3.5 w-3.5" />
                          <span>Configure Email Webhook</span>
                        </button>
                      </div>
                    )}

                    {/* Quick Templates */}
                    <div className="space-y-2">
                      <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                        Quick Templates
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {EMAIL_TEMPLATES.map((tpl) => {
                          const active = emailTemplate === tpl.id;
                          return (
                            <button
                              key={tpl.id}
                              type="button"
                              onClick={() => applyTemplate(tpl)}
                              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                                active
                                  ? 'border-[#2563EB] bg-blue-50 text-[#1D4ED8] dark:border-sky-400 dark:bg-blue-950/60 dark:text-sky-300'
                                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-400 dark:hover:text-white'
                              }`}
                            >
                              {tpl.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <form onSubmit={handleSendEmail} noValidate className="space-y-4">
                      <div className="rounded-xl border border-slate-200/85 bg-slate-50/70 px-3.5 py-2.5 text-xs flex items-center justify-between gap-2 dark:border-slate-800 dark:bg-[#0B1120]">
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">To</span>
                        <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {selectedClient.fullName} &lt;{selectedClient.email}&gt;
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="direct-email-subject"
                          className="block text-xs font-semibold text-slate-900 dark:text-slate-100"
                        >
                          Subject
                        </label>
                        <input
                          id="direct-email-subject"
                          type="text"
                          value={emailSubject}
                          onChange={(e) => {
                            setEmailSubject(e.target.value);
                            setEmailTemplate('custom');
                          }}
                          placeholder="Welcome to DeployOS"
                          className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 text-sm text-slate-950 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="direct-email-message"
                          className="block text-xs font-semibold text-slate-900 dark:text-slate-100"
                        >
                          Message
                        </label>
                        <textarea
                          id="direct-email-message"
                          rows={7}
                          value={emailMessage}
                          onChange={(e) => setEmailMessage(e.target.value)}
                          placeholder="Write your message to this client..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-sm leading-relaxed text-slate-950 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-slate-800 dark:bg-[#0B1120] dark:text-slate-100 dark:focus:border-sky-400 resize-y"
                        />
                      </div>

                      {emailError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/35 dark:text-rose-300"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>{emailError}</span>
                        </div>
                      )}

                      {emailSentBanner && (
                        <div
                          role="status"
                          className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/80 px-3.5 py-2.5 text-xs text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-300"
                        >
                          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                          <span>Email dispatched via webhook and logged in delivery history.</span>
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
                        <Button
                          type="submit"
                          variant="brand"
                          size="lg"
                          disabled={sendingEmail || !webhookConfigured}
                          className="flex-1"
                        >
                          <Send className="h-4 w-4" />
                          <span>
                            {sendingEmail ? 'Sending email...' : 'Send Email via Webhook'}
                          </span>
                        </Button>

                        <Button asChild variant="secondaryOrbit" size="sm" className="h-11 px-4">
                          <a href={mailtoHref}>
                            <span>Mail App</span>
                            <ExternalLink className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
                          </a>
                        </Button>
                      </div>
                    </form>

                    {/* Delivery History */}
                    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          Email Delivery History
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {selectedClient.emailHistory?.length ?? 0} total
                        </span>
                      </div>

                      {!selectedClient.emailHistory || selectedClient.emailHistory.length === 0 ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          No emails dispatched to this client yet.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {selectedClient.emailHistory.map((log) => (
                            <div
                              key={log.id}
                              className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 text-xs space-y-1 dark:border-slate-800 dark:bg-[#0B1120]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {log.subject}
                                </span>
                                <span
                                  className={`shrink-0 font-mono text-[10px] font-semibold uppercase ${
                                    log.status === 'sent'
                                      ? 'text-emerald-600 dark:text-emerald-400'
                                      : 'text-rose-600 dark:text-rose-400'
                                  }`}
                                >
                                  {log.status}
                                  {log.httpStatus ? ` (${log.httpStatus})` : ''}
                                </span>
                              </div>
                              <p className="text-slate-500 dark:text-slate-400 line-clamp-2">
                                {log.errorMessage || log.messagePreview}
                              </p>
                              <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                                {new Date(log.sentAt).toLocaleString('en-US', {
                                  dateStyle: 'medium',
                                  timeStyle: 'short',
                                })}{' '}
                                · {log.sentBy}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
