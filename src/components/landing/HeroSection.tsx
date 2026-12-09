import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import {
  Activity,
  ArrowRight,
  Bell,
  CheckCircle2,
  Globe,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { DeployOSLogo } from '../shared/DeployOSLogo';
import { cn } from '../../lib/utils';

gsap.registerPlugin(useGSAP);

interface AppItem {
  id: string;
  name: string;
  url: string;
  status: 'Healthy' | 'Rolled back';
  version: string;
  previousVersion: string;
  responseTime: string;
}

const INITIAL_APPS: AppItem[] = [
  {
    id: 'app-1',
    name: 'Acme Billing API',
    url: 'api.acme.app',
    status: 'Healthy',
    version: 'v2.14 · Live 2m ago',
    previousVersion: 'v2.13',
    responseTime: '38 ms',
  },
  {
    id: 'app-2',
    name: 'Storefront Web',
    url: 'acme.app',
    status: 'Healthy',
    version: 'v2.14 · Live 18m ago',
    previousVersion: 'v2.13',
    responseTime: '24 ms',
  },
  {
    id: 'app-3',
    name: 'Customer Portal',
    url: 'portal.acme.app',
    status: 'Healthy',
    version: 'v1.9 · Live 3h ago',
    previousVersion: 'v1.8',
    responseTime: '41 ms',
  },
  {
    id: 'app-4',
    name: 'Background Worker',
    url: 'Internal queue',
    status: 'Healthy',
    version: 'v1.4 · Live 1d ago',
    previousVersion: 'v1.3',
    responseTime: '12 ms',
  },
];

interface HeroSectionProps {
  onRequestAccess: () => void;
}

export function HeroSection({ onRequestAccess }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement>(null);
  const previewBodyRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'web' | 'desktop' | 'agent'>('web');
  const [apps, setApps] = useState<AppItem[]>(INITIAL_APPS);
  const [desktopApproved, setDesktopApproved] = useState(false);
  const [agentApproved, setAgentApproved] = useState(false);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.hero-stagger', {
        y: 20,
        opacity: 0,
        duration: 0.6,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: heroRef }
  );

  // Smooth GSAP tab transition inside preview frame
  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || !previewBodyRef.current) return;

      gsap.fromTo(
        previewBodyRef.current,
        { opacity: 0.4, y: 8 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    },
    { dependencies: [activeTab] }
  );

  const handleRollback = (appId: string) => {
    setApps((prev) =>
      prev.map((app) => {
        if (app.id !== appId) return app;
        const isRolledBack = app.status === 'Rolled back';
        if (isRolledBack) {
          toast.success(`${app.name} restored to latest release`);
          return {
            ...app,
            status: 'Healthy',
            version: 'v2.14 · Live just now',
          };
        }
        toast.success(`${app.name} rolled back to ${app.previousVersion} in 0.4s`);
        return {
          ...app,
          status: 'Rolled back',
          version: `${app.previousVersion} · Restored`,
        };
      })
    );
  };

  return (
    <section
      ref={heroRef}
      className="relative overflow-hidden border-b border-slate-200/70 dark:border-slate-800/70 bg-arch-grid"
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-[420px] max-w-4xl rounded-full bg-[radial-gradient(ellipse_at_center,rgba(37,99,235,0.10),rgba(14,165,233,0.04)_45%,transparent_70%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(37,99,235,0.20),rgba(14,165,233,0.07)_45%,transparent_70%)]"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-9 pb-11 lg:pt-12 lg:pb-14">
        {/* Centered Hero Copy */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="hero-stagger inline-flex max-w-full items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-3 py-1.5 text-[11px] sm:text-xs font-medium text-slate-700 shadow-2xs dark:border-slate-800 dark:bg-[#0D1322]/90 dark:text-slate-300">
            <DeployOSLogo size="sm" showWordmark={false} />
            <span className="font-medium text-[#2563EB] dark:text-sky-400 whitespace-nowrap shrink-0">
              v1.0 Live
            </span>
            <span className="text-slate-300 dark:text-slate-700 shrink-0" aria-hidden="true">
              ·
            </span>
            <span className="truncate">Web, Windows Desktop &amp; AI Agents</span>
          </div>

          <h1 className="hero-stagger mt-4 text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-[-0.03em] leading-[1.08] text-slate-950 dark:text-white">
            Ship and monitor production apps on your own server in minutes.
          </h1>

          <p className="hero-stagger mx-auto mt-3.5 max-w-2xl text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            Stop paying metered cloud bills or wrestling with bloated self hosting tools. DeployOS gives you one calm control plane across your browser, a native Windows desktop app, and your AI coding agent.
          </p>

          <div className="hero-stagger mt-6 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Button
              type="button"
              variant="brand"
              size="lg"
              onClick={onRequestAccess}
              className="w-full sm:w-auto px-7"
            >
              <span>Request Whitelist Access</span>
              <ArrowRight className="h-4 w-4" />
            </Button>

            <Button
              asChild
              variant="secondaryOrbit"
              size="lg"
              className="w-full sm:w-auto px-7"
            >
              <Link to="/docs/overview-positioning">
                <span>Read the Docs</span>
                <ArrowRight className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Simplified Interactive 3-Surface Preview */}
        <div className="hero-stagger mt-8 lg:mt-10">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as 'web' | 'desktop' | 'agent')}
            className="w-full"
          >
            <div className="flex justify-center">
              <TabsList
                aria-label="DeployOS surfaces preview"
                className="max-w-full overflow-x-auto"
              >
                <TabsTrigger value="web" className="px-3 text-xs">
                  <Globe className="h-3.5 w-3.5 shrink-0" />
                  Web Dashboard
                </TabsTrigger>
                <TabsTrigger value="desktop" className="px-3 text-xs">
                  <Monitor className="h-3.5 w-3.5 shrink-0" />
                  Windows Desktop
                </TabsTrigger>
                <TabsTrigger value="agent" className="px-3 text-xs">
                  <Terminal className="h-3.5 w-3.5 shrink-0" />
                  AI Agent
                </TabsTrigger>
              </TabsList>
            </div>

            <div ref={previewBodyRef}>
              {/* Tab 1: Web Dashboard */}
              <TabsContent value="web" className="mt-5">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0D1322]">
                  {/* Clean Browser Header */}
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-[#F8FAFC] px-4 sm:px-5 py-3 dark:border-slate-800 dark:bg-[#0B101C]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700 shrink-0" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700 shrink-0" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700 shrink-0" />
                      <span className="ml-2 text-xs font-medium text-slate-600 dark:text-slate-300 truncate">
                        DeployOS · Production Server
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      All 4 apps healthy
                    </span>
                  </div>

                  <div className="p-5 sm:p-7 space-y-6">
                    {/* Calm Glance Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-[#090D16]">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>App Status</span>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-950 dark:text-white">
                          All 4 apps healthy
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          100% uptime over the last 30 days
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-[#090D16]">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>Server Load</span>
                          <Activity className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
                        </div>
                        <div className="mt-2 flex items-baseline gap-2">
                          <span className="text-2xl font-semibold tracking-tight tabular-nums text-slate-950 dark:text-white">
                            22% CPU
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            · 41% Memory
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Plenty of headroom on your $12/mo VPS
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-[#090D16]">
                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                          <span>Live Traffic &amp; Protection</span>
                          <ShieldCheck className="h-4 w-4 text-[#0EA5E9]" />
                        </div>
                        <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-slate-950 dark:text-white">
                          14.2k req/hr
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Private tunnel active · 43 threats blocked today
                        </p>
                      </div>
                    </div>

                    {/* Running Apps List with 1-Click Rollback */}
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                      <div className="flex items-center justify-between border-b border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300">
                        <span>Running Applications</span>
                        <span className="text-slate-400">Instant one click recovery</span>
                      </div>
                      <div className="divide-y divide-slate-200/80 dark:divide-slate-800/80">
                        {apps.map((app) => (
                          <div
                            key={app.id}
                            className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3.5"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2.5">
                                <span className="text-sm font-semibold text-slate-950 dark:text-white truncate">
                                  {app.name}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {app.url}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                                <span
                                  className={cn(
                                    'font-medium',
                                    app.status === 'Rolled back'
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-emerald-700 dark:text-emerald-400'
                                  )}
                                >
                                  {app.status}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{app.version}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{app.responseTime}</span>
                              </div>
                            </div>

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRollback(app.id)}
                              className="h-8 text-xs shrink-0"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              {app.status === 'Rolled back' ? 'Restore Latest' : 'Rollback'}
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 2: Windows Desktop */}
              <TabsContent value="desktop" className="mt-5">
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1120] text-slate-100 shadow-xl shadow-slate-900/10 dark:border-slate-800">
                  {/* Native Windows Window Header */}
                  <div className="flex items-center justify-between border-b border-[#1E293B] bg-[#0E1629] px-4 sm:px-5 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <DeployOSLogo size="sm" showWordmark={false} />
                      <span className="text-xs font-medium text-white truncate">
                        DeployOS for Windows
                      </span>
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                      Fast native desktop workspace
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    {/* Sidebar */}
                    <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#1E293B] p-5 space-y-4">
                      <div className="text-xs font-medium text-slate-400">Workspace</div>
                      <div className="space-y-1.5">
                        {[
                          { label: 'Server Overview', meta: 'Healthy' },
                          { label: 'Live Notifications', meta: desktopApproved ? 'All clear' : '1 pending', active: true },
                          { label: 'App Logs', meta: 'Live' },
                          { label: 'Managed Databases', meta: '3 active' },
                        ].map((nav) => (
                          <div
                            key={nav.label}
                            className={cn(
                              'flex items-center justify-between rounded-lg px-3 py-2 text-xs',
                              nav.active
                                ? 'bg-blue-600/20 text-sky-300 border border-blue-500/30 font-medium'
                                : 'text-slate-400'
                            )}
                          >
                            <span>{nav.label}</span>
                            <span className="text-[11px] opacity-80">{nav.meta}</span>
                          </div>
                        ))}
                      </div>
                      <p className="pt-2 text-xs leading-relaxed text-slate-400">
                        Always one click away in your Windows taskbar, with no more hunting through open browser tabs during a release.
                      </p>
                    </div>

                    {/* Desktop Notifications Feed */}
                    <div className="lg:col-span-8 p-5 sm:p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          <Bell className="h-4 w-4 text-sky-400" />
                          <span>Instant Desktop Notifications</span>
                        </div>
                        <span className="text-xs text-slate-400">Synced with your server</span>
                      </div>

                      {/* Notification 1: Needs Attention / Approval */}
                      <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-amber-300">
                            {desktopApproved ? 'Approved · Completed' : 'Action Needed · AI Agent Request'}
                          </span>
                          <span className="text-[11px] text-slate-400">Just now</span>
                        </div>
                        <p className="text-sm text-slate-200 leading-relaxed">
                          Your AI coding agent wants to add a <code className="font-mono text-xs text-sky-300">tax_rate</code> column to the production billing database.
                        </p>
                        <div className="flex items-center gap-2.5">
                          {desktopApproved ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
                              <CheckCircle2 className="h-4 w-4" />
                              Approved from Windows Desktop and recorded in Activity Log
                            </span>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="brand"
                              onClick={() => {
                                setDesktopApproved(true);
                                toast.success('Database update approved from Windows Desktop');
                              }}
                              className="h-8 text-xs"
                            >
                              Approve Change
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Notification 2: Deploy Completed */}
                      <div className="rounded-xl border border-[#1E293B] bg-[#0E1629] p-4 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Deploy Succeeded</span>
                          </div>
                          <p className="text-sm text-slate-200">
                            Storefront Web v2.14 passed health checks and is now live with zero downtime.
                          </p>
                        </div>
                        <span className="text-[11px] text-slate-500 whitespace-nowrap shrink-0">
                          18m ago
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 3: AI Agent */}
              <TabsContent value="agent" className="mt-5">
                <div className="overflow-hidden rounded-2xl border border-[#1E293B] bg-[#0B1120] text-slate-100 shadow-xl shadow-slate-900/10">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0E1629] px-5 py-3">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                      <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                      <span>Claude Code / Codex · Connected to DeployOS</span>
                    </div>
                    <span className="text-xs text-slate-400">Human approved production safety</span>
                  </div>

                  <div className="p-5 sm:p-7 space-y-5 max-w-3xl mx-auto">
                    {/* User Prompt */}
                    <div className="flex justify-end">
                      <div className="rounded-2xl rounded-tr-sm bg-[#2563EB] px-4 py-3 text-sm text-white max-w-md">
                        Deploy the latest build to production
                      </div>
                    </div>

                    {/* Agent Response Card */}
                    <div className="rounded-2xl border border-[#1E293B] bg-[#0E1629] p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="font-medium text-sky-400">AI Coding Agent</span>
                        <span>Acme Billing API · main branch</span>
                      </div>

                      <p className="text-sm sm:text-[15px] leading-relaxed text-slate-200">
                        {agentApproved
                          ? 'Approved! Your new release built cleanly, passed all live health checks, and is now serving production traffic.'
                          : 'I verified your latest commits and prepared the production build. Ready to deploy. Waiting for your one click approval.'}
                      </p>

                      {agentApproved ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-4 py-3">
                          <span className="inline-flex items-center gap-2 text-xs font-medium text-emerald-300">
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            Production live · Zero downtime · Logged in activity feed
                          </span>
                          <button
                            type="button"
                            onClick={() => setAgentApproved(false)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Replay
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-950/20 px-4 py-3">
                          <span className="text-xs text-amber-200">
                            Waiting for your confirmation before switching live traffic
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="brand"
                            onClick={() => {
                              setAgentApproved(true);
                              toast.success('Deployment approved and shipped with zero downtime');
                            }}
                            className="h-8 text-xs"
                          >
                            Approve &amp; Deploy
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </section>
  );
}
