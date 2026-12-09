import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { AdminClientRecord, AdminDashboardData } from '../../lib/adminApi';
import { Button } from '../ui/button';

interface AdminDashboardViewProps {
  data: AdminDashboardData | null;
  loading: boolean;
  onOpenClients: (statusFilter?: string) => void;
  onSelectClient: (client: AdminClientRecord) => void;
}

const STATUS_STYLE: Record<AdminClientRecord['status'], string> = {
  pending:
    'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-900/60',
  approved:
    'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900/60',
  waitlisted:
    'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-900/60',
  archived:
    'bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-slate-800/80 dark:text-slate-400 dark:border-slate-700/80',
};

function formatRelativeDate(iso: string): string {
  const diffMs = Date.now() - Date.parse(iso);
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function AdminDashboardView({
  data,
  loading,
  onOpenClients,
  onSelectClient,
}: AdminDashboardViewProps) {
  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 rounded-2xl border border-slate-200/80 bg-white/70 p-5 animate-pulse dark:border-slate-800/80 dark:bg-[#0D1322]/70"
            />
          ))}
        </div>
        <div className="h-72 rounded-2xl border border-slate-200/80 bg-white/70 animate-pulse dark:border-slate-800/80 dark:bg-[#0D1322]/70" />
      </div>
    );
  }

  const counts = data?.counts ?? { total: 0, pending: 0, approved: 0, waitlisted: 0, archived: 0 };
  const recentClients = data?.recentClients ?? [];
  const recentActivity = data?.recentActivity ?? [];
  const topAgents = data?.breakdowns.aiAgents.slice(0, 4) ?? [];
  const topRoles = data?.breakdowns.roles.slice(0, 4) ?? [];

  const kpis = [
    {
      label: 'Total Requests',
      value: counts.total,
      meta: `${data?.last7Days ?? 0} in the last 7 days`,
      icon: Users,
      accent: 'text-[#2563EB] dark:text-sky-400',
      onClick: () => onOpenClients('all'),
    },
    {
      label: 'Pending Review',
      value: counts.pending,
      meta: counts.pending > 0 ? 'Waiting for review' : 'All caught up',
      icon: Clock,
      accent: 'text-amber-600 dark:text-amber-400',
      onClick: () => onOpenClients('pending'),
    },
    {
      label: 'Approved Clients',
      value: counts.approved,
      meta: `${data?.approvalRate ?? 0}% approval rate`,
      icon: CheckCircle2,
      accent: 'text-emerald-600 dark:text-emerald-400',
      onClick: () => onOpenClients('approved'),
    },
    {
      label: 'Waitlisted',
      value: counts.waitlisted,
      meta: `${counts.archived} archived`,
      icon: TrendingUp,
      accent: 'text-indigo-600 dark:text-indigo-400',
      onClick: () => onOpenClients('waitlisted'),
    },
  ] as const;

  return (
    <div className="space-y-6">
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="group rounded-2xl border border-slate-200/85 bg-white p-5 text-left transition-all hover:border-[#2563EB]/40 hover:shadow-sm dark:border-slate-800/85 dark:bg-[#0D1322] dark:hover:border-sky-400/40 cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </span>
                <Icon className={`h-4 w-4 ${item.accent}`} />
              </div>
              <div className="mt-3 text-3xl font-bold tracking-[-0.03em] tabular-nums text-slate-950 dark:text-white">
                {item.value}
              </div>
              <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{item.meta}</div>
            </button>
          );
        })}
      </div>

      {/* Main Content Split: Recent Clients & Stack Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Recent Whitelist Requests */}
        <div className="lg:col-span-8 rounded-2xl border border-slate-200/85 bg-white dark:border-slate-800/85 dark:bg-[#0D1322] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800/80">
            <div>
              <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
                Recent Client Requests
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest whitelist submissions awaiting onboarding review
              </p>
            </div>
            <Button
              type="button"
              variant="secondaryOrbit"
              size="sm"
              onClick={() => onOpenClients('all')}
            >
              <span>View All Clients</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400" />
            </Button>
          </div>

          {recentClients.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-[#0B1120]">
                <Users className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                No whitelist requests yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                New requests submitted on the DeployOS landing page will appear here immediately.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {recentClients.map((client) => (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => onSelectClient(client)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-900/50 cursor-pointer"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-slate-950 dark:text-white">
                        {client.fullName}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                        ·
                      </span>
                      <span className="truncate text-xs text-slate-600 dark:text-slate-400">
                        {client.company}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">{client.email}</span>
                      <span aria-hidden="true">·</span>
                      <span>{client.role}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${STATUS_STYLE[client.status]}`}
                    >
                      {client.status}
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-slate-400 tabular-nums">
                      {formatRelativeDate(client.submittedAt)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Insights Column */}
        <div className="lg:col-span-4 space-y-6">
          {/* AI Agents & Role Distribution */}
          <div className="rounded-2xl border border-slate-200/85 bg-white p-5 dark:border-slate-800/85 dark:bg-[#0D1322] space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
                Demand Breakdown
              </h2>
              <Sparkles className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
            </div>

            <div className="space-y-3">
              <div className="text-[11px] font-medium text-slate-400">Top AI Coding Agents</div>
              {topAgents.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Insights populate as requests arrive.
                </p>
              ) : (
                topAgents.map((item) => {
                  const pct = counts.total > 0 ? Math.round((item.count / counts.total) * 100) : 0;
                  return (
                    <div key={item.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {item.label}
                        </span>
                        <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                          {item.count}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#0EA5E9]"
                          style={{ width: `${Math.max(8, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {topRoles.length > 0 && (
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800/80 space-y-2.5">
                <div className="text-[11px] font-medium text-slate-400">Client Roles</div>
                {topRoles.map((role) => (
                  <div
                    key={role.label}
                    className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400"
                  >
                    <span>{role.label}</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-200 tabular-nums">
                      {role.count}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Admin Activity */}
          <div className="rounded-2xl border border-slate-200/85 bg-white p-5 dark:border-slate-800/85 dark:bg-[#0D1322]">
            <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
              Recent Activity
            </h2>
            {recentActivity.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Admin actions will appear here.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {recentActivity.slice(0, 5).map((entry) => (
                  <li key={entry.id} className="space-y-0.5 text-xs">
                    <p className="leading-snug text-slate-700 dark:text-slate-300">
                      {entry.summary}
                    </p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {formatRelativeDate(entry.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
