import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileSearch,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';

gsap.registerPlugin(ScrollTrigger, useGSAP);

type WorkflowTab = 'ship' | 'debug' | 'data' | 'control';

export function AiWorkflowSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<WorkflowTab>('ship');

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.ai-section-reveal', {
        y: 24,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 85%',
          once: true,
        },
      });
    },
    { scope: sectionRef }
  );

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || !panelRef.current) return;

      gsap.fromTo(
        panelRef.current,
        { opacity: 0.45, y: 8 },
        { opacity: 1, y: 0, duration: 0.35, ease: 'power3.out', clearProps: 'transform,opacity' }
      );
    },
    { dependencies: [tab] }
  );

  return (
    <section id="ai-workflows" ref={sectionRef} className="py-10 lg:py-13">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="ai-section-reveal max-w-2xl">
          <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
            AI Native, Human Approved
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
            Give your AI coding agent real operational superpowers without the risk.
          </h2>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Connect Claude Code or Codex in one command. Your agent can deploy code, diagnose slow endpoints, and inspect data safely while you keep final say over sensitive changes.
          </p>
        </div>

        <div className="ai-section-reveal mt-7">
          <Tabs
            value={tab}
            onValueChange={(v) => setTab(v as WorkflowTab)}
            className="w-full"
          >
            <TabsList
              aria-label="AI agent workflows"
              className="w-full justify-start overflow-x-auto sm:w-auto"
            >
              <TabsTrigger value="ship">
                <Rocket className="h-3.5 w-3.5 shrink-0" />
                Ship From Your Editor
              </TabsTrigger>
              <TabsTrigger value="debug">
                <FileSearch className="h-3.5 w-3.5 shrink-0" />
                Fix Outages Faster
              </TabsTrigger>
              <TabsTrigger value="data">
                <Database className="h-3.5 w-3.5 shrink-0" />
                Query Your Data Safely
              </TabsTrigger>
              <TabsTrigger value="control">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                You Stay in Control
              </TabsTrigger>
            </TabsList>

            <div ref={panelRef} className="mt-5">
              {/* Tab 1: Ship From Your Editor */}
              <TabsContent value="ship" className="mt-0">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0D1322] items-center">
                  <div className="lg:col-span-5 space-y-3">
                    <h3 className="text-xl font-semibold text-slate-950 dark:text-white">
                      Ship From Your Editor
                    </h3>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Ask your AI agent to deploy your latest code directly from your local machine or GitHub. DeployOS builds, verifies app health, and switches traffic smoothly while you stay in flow.
                    </p>
                  </div>
                  <div className="lg:col-span-7 rounded-xl border border-[#1E293B] bg-[#0B1120] p-5 text-slate-100 space-y-3.5">
                    <div className="text-xs text-slate-400">You</div>
                    <div className="rounded-lg bg-slate-800/80 px-3.5 py-2.5 text-sm text-white">
                      "Ship my current checkout_fix branch to staging and confirm it's healthy."
                    </div>
                    <div className="text-xs text-sky-400">AI Agent via DeployOS</div>
                    <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 px-4 py-3 text-sm text-slate-200 space-y-1.5">
                      <div className="flex items-center gap-2 font-medium text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Staging build live in 21 seconds</span>
                      </div>
                      <p className="text-xs text-slate-300">
                        Health check passed (200 OK). Previous version kept ready for one click rollback.
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 2: Fix Outages Faster */}
              <TabsContent value="debug" className="mt-0">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0D1322] items-center">
                  <div className="lg:col-span-5 space-y-3">
                    <h3 className="text-xl font-semibold text-slate-950 dark:text-white">
                      Fix Outages Faster
                    </h3>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Ask <em>"Why is the API slow?"</em> Your agent inspects live logs, checks app health, and pinpoints the root cause in seconds with no manual server SSH required.
                    </p>
                  </div>
                  <div className="lg:col-span-7 rounded-xl border border-[#1E293B] bg-[#0B1120] p-5 text-slate-100 space-y-3.5">
                    <div className="text-xs text-slate-400">You</div>
                    <div className="rounded-lg bg-slate-800/80 px-3.5 py-2.5 text-sm text-white">
                      "Why is the API slow right now?"
                    </div>
                    <div className="text-xs text-sky-400">AI Agent via DeployOS</div>
                    <div className="rounded-lg border border-slate-700/80 bg-[#0E1629] px-4 py-3.5 text-sm text-slate-200 space-y-2">
                      <p className="leading-relaxed">
                        I checked live server metrics and the last 15 minutes of application logs:
                      </p>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc pl-4">
                        <li>Server CPU is healthy (24%), so hardware isn't the bottleneck.</li>
                        <li>Found 18 slow webhook retries timing out on <code className="font-mono text-sky-300">/api/invoices</code>.</li>
                        <li>Ready to patch the timeout or roll back to the previous release.</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 3: Query Your Data Safely */}
              <TabsContent value="data" className="mt-0">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0D1322] items-center">
                  <div className="lg:col-span-5 space-y-3">
                    <h3 className="text-xl font-semibold text-slate-950 dark:text-white">
                      Query Your Data Safely
                    </h3>
                    <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Let your agent inspect schemas or run read only queries to debug customer issues without ever handing over root database passwords or risking accidental writes.
                    </p>
                  </div>
                  <div className="lg:col-span-7 rounded-xl border border-[#1E293B] bg-[#0B1120] p-5 text-slate-100 space-y-3.5">
                    <div className="text-xs text-slate-400">You</div>
                    <div className="rounded-lg bg-slate-800/80 px-3.5 py-2.5 text-sm text-white">
                      "Check why workspace #402 didn't receive their onboarding email."
                    </div>
                    <div className="text-xs text-sky-400">AI Agent via DeployOS · Read Only Access</div>
                    <div className="rounded-lg border border-slate-700/80 bg-[#0E1629] px-4 py-3.5 text-sm text-slate-200 space-y-1.5">
                      <p className="text-xs text-emerald-400 font-medium">
                        Read only check completed · Credentials stayed encrypted on server
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Workspace #402's welcome job is still queued due to an invalid reply address. No production records were modified.
                      </p>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Tab 4: You Stay in Control (3 Step Human Approval Flow) */}
              <TabsContent value="control" className="mt-0">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-[#0D1322]">
                  <div className="max-w-2xl">
                    <h3 className="text-xl font-semibold text-slate-950 dark:text-white">
                      You Stay in Control (Human Approval)
                    </h3>
                    <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
                      Read only checks happen immediately so your agent stays fast. Any sensitive or high impact change pauses automatically until you approve it.
                    </p>
                  </div>

                  <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      {
                        step: '01',
                        title: 'Agent Proposes Action',
                        detail:
                          'When your agent wants to run a database change, update secrets, or push to production, DeployOS prepares a clear preview instead of running it blindly.',
                      },
                      {
                        step: '02',
                        title: 'You Review & Approve',
                        detail:
                          'Review the exact change in one click inside the Web Dashboard or from a native Windows Desktop notification.',
                      },
                      {
                        step: '03',
                        title: 'Safe Execution & Audit Trail',
                        detail:
                          'Once approved, DeployOS executes the exact action you reviewed and records who approved it in your activity log.',
                      },
                    ].map((item) => (
                      <div
                        key={item.step}
                        className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 dark:border-slate-800 dark:bg-[#090D16]"
                      >
                        <div className="font-mono text-xs font-semibold text-[#2563EB] dark:text-sky-400">
                          Step {item.step}
                        </div>
                        <div className="mt-2 text-base font-semibold text-slate-950 dark:text-white">
                          {item.title}
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>

          <div className="mt-4 flex justify-end">
            <Link
              to="/docs/mcp-16-tool-reference"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] hover:text-[#1D4ED8] dark:text-sky-400 dark:hover:text-sky-300 transition-colors"
            >
              Explore all 16 AI tools &amp; schemas in the Documentation
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
