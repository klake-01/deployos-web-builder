import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import {
  ArrowUpRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { DeployOSLogo } from '../components/shared/DeployOSLogo';
import { useTheme } from '../components/shared/ThemeProvider';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '../components/ui/sheet';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { AdminDashboardView } from '../components/admin/AdminDashboardView';
import { AdminClientsView } from '../components/admin/AdminClientsView';
import { AdminSettingsView } from '../components/admin/AdminSettingsView';
import {
  deleteAdminClientApi,
  fetchAdminClients,
  fetchAdminDashboard,
  fetchAdminMe,
  fetchAdminStatus,
  fetchAdminWebhook,
  logoutAdmin,
  sendAdminClientEmail,
  updateAdminClientApi,
  type AdminClientRecord,
  type AdminClientStatus,
  type AdminDashboardData,
  type AdminWebhookSettings,
} from '../lib/adminApi';
import {
  auth,
  deleteWhitelistClientInFirestore,
  listWhitelistClientsFromFirestore,
  signInAdminWithGoogle,
  signOutAdminFirebase,
  updateWhitelistClientInFirestore,
} from '../lib/firebase';

type AdminTab = 'dashboard' | 'clients' | 'settings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'clients', label: 'Clients', icon: Users },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const TAB_HEADER: Record<AdminTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Overview of client whitelist demand, approvals, and recent activity.',
  },
  clients: {
    title: 'Clients List',
    subtitle: 'Review incoming whitelist requests, update approval status, and manage notes.',
  },
  settings: {
    title: 'Settings',
    subtitle: 'Manage administrator password security, cloud sync, and workspace theme.',
  },
};

export function AdminPage() {
  const { theme, toggleTheme } = useTheme();
  const [statusLoading, setStatusLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('admin@deployos.local');
  const [envManaged, setEnvManaged] = useState(false);
  const [passwordUpdatedAt, setPasswordUpdatedAt] = useState<string | null>(null);
  const [firebaseEmail, setFirebaseEmail] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [clients, setClients] = useState<AdminClientRecord[]>([]);
  const [webhook, setWebhook] = useState<AdminWebhookSettings | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClient, setSelectedClient] = useState<AdminClientRecord | null>(null);

  useEffect(() => {
    document.title = 'DeployOS Admin · Operations Console';
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseEmail(user?.emailVerified ? user.email ?? null : null);
    });
    return unsub;
  }, []);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const status = await fetchAdminStatus();
      setConfigured(status.configured);
      setEnvManaged(status.envManaged);
    } catch {
      toast.error('Unable to reach the DeployOS admin API.');
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const loadWorkspaceData = useCallback(
    async (authToken: string, opts?: { status?: string; search?: string }) => {
      setLoadingData(true);
      try {
        const [meRes, dashRes, clientsRes, webhookRes] = await Promise.all([
          fetchAdminMe(authToken),
          fetchAdminDashboard(authToken),
          fetchAdminClients(authToken, {
            status: opts?.status ?? statusFilter,
            search: opts?.search ?? searchQuery,
          }),
          fetchAdminWebhook(authToken),
        ]);
        setAdminEmail(meRes.email);
        setEnvManaged(meRes.envManaged);
        setPasswordUpdatedAt(meRes.passwordUpdatedAt);
        setDashboard(dashRes);
        setWebhook(webhookRes.webhook);

        let mergedClients = clientsRes.clients;
        if (auth.currentUser?.emailVerified) {
          try {
            const cloudRows = await listWhitelistClientsFromFirestore(100);
            const seen = new Set(mergedClients.map((c) => c.id));
            const extras = cloudRows.filter((row) => !seen.has(row.id));
            if (extras.length > 0) {
              mergedClients = [...mergedClients, ...extras].sort((a, b) =>
                b.submittedAt.localeCompare(a.submittedAt)
              );
            }
          } catch {
            // Firestore sync is optional when not signed in as verified cloud admin
          }
        }
        setClients(mergedClients);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Session expired.';
        if (msg.toLowerCase().includes('session') || msg.toLowerCase().includes('auth')) {
          setToken(null);
          toast.error('Your admin session expired. Please sign in again.');
        } else {
          toast.error(msg);
        }
      } finally {
        setLoadingData(false);
      }
    },
    [statusFilter, searchQuery]
  );

  useEffect(() => {
    if (!token) return;
    void loadWorkspaceData(token);
  }, [token, loadWorkspaceData]);

  const handleAuthenticated = (freshToken: string, email: string, isEnvManaged: boolean) => {
    setConfigured(true);
    setAdminEmail(email);
    setEnvManaged(isEnvManaged);
    setToken(freshToken);
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await logoutAdmin(token);
      } catch {
        // Ignore network errors on sign out
      }
    }
    setToken(null);
    setDashboard(null);
    setClients([]);
    setSelectedClient(null);
    setActiveTab('dashboard');
    toast.success('Signed out of DeployOS Admin');
    void loadStatus();
  };

  const handleUpdateClient = async (
    id: string,
    patch: { status?: AdminClientStatus; adminNotes?: string }
  ) => {
    if (!token) return;
    const res = await updateAdminClientApi(token, id, patch);
    if (auth.currentUser?.emailVerified) {
      void updateWhitelistClientInFirestore(id, patch).catch(() => {});
    }
    setSelectedClient(res.client);
    await loadWorkspaceData(token);
  };

  const handleDeleteClient = async (id: string) => {
    if (!token) return;
    await deleteAdminClientApi(token, id);
    if (auth.currentUser?.emailVerified) {
      void deleteWhitelistClientInFirestore(id).catch(() => {});
    }
    await loadWorkspaceData(token);
  };

  const handleSendClientEmail = async (
    clientId: string,
    payload: { subject: string; message: string; template: string }
  ) => {
    if (!token) return;
    const res = await sendAdminClientEmail(token, clientId, payload);
    setSelectedClient(res.client);
    await loadWorkspaceData(token);
  };

  const handleConnectCloudSync = async () => {
    try {
      const cred = await signInAdminWithGoogle();
      setFirebaseEmail(cred.user.email ?? null);
      toast.success('Connected to cloud Firestore');
      if (token) {
        await loadWorkspaceData(token);
      }
    } catch {
      toast.error('Google cloud sign in was cancelled or unavailable.');
    }
  };

  const handleDisconnectCloudSync = async () => {
    await signOutAdminFirebase();
    setFirebaseEmail(null);
    toast.success('Disconnected cloud sync');
  };

  const openClientsWithFilter = (filter?: string) => {
    if (filter) setStatusFilter(filter);
    setActiveTab('clients');
  };

  const openClientDetailFromDashboard = (client: AdminClientRecord) => {
    setSelectedClient(client);
    setActiveTab('clients');
  };

  if (statusLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-[#090D16]">
        <div className="flex flex-col items-center gap-3">
          <DeployOSLogo size="md" showWordmark />
          <p className="text-xs text-slate-500 dark:text-slate-400">Loading admin console...</p>
        </div>
      </div>
    );
  }

  if (!token) {
    return <AdminAuthGate configured={configured} onAuthenticated={handleAuthenticated} />;
  }

  const pendingCount = dashboard?.counts.pending ?? 0;

  const renderNavLinks = (mobile = false) => (
    <nav aria-label="Admin sections" className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        const button = (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setActiveTab(item.id);
              if (mobile) setMobileNavOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
              active
                ? 'bg-blue-50/90 text-[#1D4ED8] dark:bg-blue-950/50 dark:text-sky-400'
                : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white'
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </span>
            {item.id === 'clients' && pendingCount > 0 && (
              <span className="rounded-md bg-[#2563EB]/12 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#2563EB] dark:bg-sky-400/15 dark:text-sky-400 tabular-nums">
                {pendingCount}
              </span>
            )}
          </button>
        );
        return mobile ? (
          <SheetClose asChild key={item.id}>
            {button}
          </SheetClose>
        ) : (
          button
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* Desktop Left Sidebar Rail */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200/85 bg-white dark:border-slate-800/85 dark:bg-[#0B101B]">
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-5 dark:border-slate-800/80">
          <Link to="/my-admin-deployos" className="inline-flex items-center gap-2.5">
            <DeployOSLogo size="sm" showWordmark />
            <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Admin
            </span>
          </Link>
        </div>

        <div className="flex-1 px-3 py-5">{renderNavLinks(false)}</div>

        <div className="border-t border-slate-200/80 p-4 space-y-3 dark:border-slate-800/80">
          <div className="px-2">
            <div className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
              {adminEmail}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Administrator</div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <span>Site</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-300 dark:hover:border-rose-900/60 dark:hover:bg-rose-950/30 dark:hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/85 bg-white/90 px-4 sm:px-8 backdrop-blur-md dark:border-slate-800/85 dark:bg-[#090D16]/90">
          <div className="flex items-center gap-3 min-w-0">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Open admin menu"
                  className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <Menu className="h-4 w-4" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetTitle className="mb-6 flex items-center gap-2">
                  <DeployOSLogo size="sm" showWordmark />
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                    Admin
                  </span>
                </SheetTitle>
                {renderNavLinks(true)}
                <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-2">
                  <Link
                    to="/"
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-700 dark:border-slate-800 dark:text-slate-200"
                  >
                    <span>Open Public Website</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:text-rose-300 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </SheetContent>
            </Sheet>

            <div className="min-w-0">
              <h1 className="truncate text-base sm:text-lg font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
                {TAB_HEADER[activeTab].title}
              </h1>
              <p className="hidden sm:block truncate text-xs text-slate-500 dark:text-slate-400">
                {TAB_HEADER[activeTab].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => token && void loadWorkspaceData(token)}
              aria-label="Refresh admin data"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/90 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-950 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-400 dark:hover:text-white cursor-pointer"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Active Section Body */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8 py-7">
          {activeTab === 'dashboard' && (
            <AdminDashboardView
              data={dashboard}
              loading={loadingData}
              onOpenClients={openClientsWithFilter}
              onSelectClient={openClientDetailFromDashboard}
            />
          )}

          {activeTab === 'clients' && (
            <AdminClientsView
              clients={clients}
              statusCounts={
                dashboard?.counts ?? {
                  total: clients.length,
                  pending: clients.filter((c) => c.status === 'pending').length,
                  approved: clients.filter((c) => c.status === 'approved').length,
                  waitlisted: clients.filter((c) => c.status === 'waitlisted').length,
                  archived: clients.filter((c) => c.status === 'archived').length,
                }
              }
              webhook={webhook}
              loading={loadingData}
              statusFilter={statusFilter}
              onStatusFilterChange={setStatusFilter}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              selectedClient={selectedClient}
              onSelectClient={setSelectedClient}
              onUpdateClient={handleUpdateClient}
              onDeleteClient={handleDeleteClient}
              onSendClientEmail={handleSendClientEmail}
              onOpenWebhookSettings={() => setActiveTab('settings')}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsView
              token={token}
              adminEmail={adminEmail}
              envManaged={envManaged}
              passwordUpdatedAt={passwordUpdatedAt}
              firebaseEmail={firebaseEmail}
              webhook={webhook}
              onPasswordRotated={(freshToken, updatedAt) => {
                setToken(freshToken);
                setPasswordUpdatedAt(updatedAt);
              }}
              onWebhookUpdated={setWebhook}
              onConnectCloudSync={handleConnectCloudSync}
              onDisconnectCloudSync={handleDisconnectCloudSync}
            />
          )}
        </main>
      </div>
    </div>
  );
}
