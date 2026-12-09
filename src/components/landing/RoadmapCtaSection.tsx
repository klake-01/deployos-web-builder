import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import { WhitelistRequestForm } from '../shared/WhitelistRequestDialog';
import { AUTHOR } from '../../data/deployos';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const AVAILABLE_TODAY = [
  'Web Dashboard, Native Windows Desktop App, and AI Agent integration',
  'Zero downtime deployments and instant rollbacks',
  'Built in server monitoring, logs, and traffic protection',
  'Managed databases (Postgres, MySQL, MariaDB, Redis, MongoDB)',
  'Human in the loop approval for sensitive AI actions',
] as const;

const COMING_NEXT = [
  'Native macOS and Linux desktop apps',
  'Automated cloud backups (S3, Cloudflare R2, Backblaze B2)',
  'Multi server scaling from one control plane',
  'Team workspaces & Enterprise SSO',
  'One click self hosted app templates (n8n, Plausible, Ghost, Metabase)',
] as const;

const WHITELIST_BENEFITS = [
  'Private repository access and verified Docker release artifacts',
  'Native Windows Desktop installer synced with your control plane',
  'Direct onboarding notes tailored to your VPS and AI coding workflow',
] as const;

export function RoadmapCtaSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.roadmap-reveal', {
        y: 20,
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

  return (
    <section
      ref={sectionRef}
      className="border-t border-slate-200/70 bg-white py-10 lg:py-13 dark:border-slate-800/70 dark:bg-[#090D16]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10 lg:space-y-12">
        {/* Section 8: Honest Roadmap */}
        <div>
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
              Honest Roadmap
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
              What works today vs. what&apos;s coming next.
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Clear expectations, zero hype. Everything on the left is live in v1.0 today.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            <Card className="roadmap-reveal rounded-2xl border-slate-200/80 bg-[#F8FAFC] dark:border-slate-800/80 dark:bg-[#0B101B]">
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                    Available Today (v1.0)
                  </h3>
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Live Now
                  </span>
                </div>
                <ul className="mt-4 space-y-3">
                  {AVAILABLE_TODAY.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card className="roadmap-reveal rounded-2xl border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0D1322]">
              <CardContent className="p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-semibold text-slate-950 dark:text-white">
                    Coming Next (v2)
                  </h3>
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Planned
                  </span>
                </div>
                <ul className="mt-4 space-y-3">
                  {COMING_NEXT.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-400"
                    >
                      <Clock className="h-4 w-4 text-[#2563EB] dark:text-sky-400 mt-0.5 shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Section 9: Private Whitelist Request Formula */}
        <div
          id="request-access"
          className="roadmap-reveal scroll-mt-24 rounded-2xl border border-slate-200/90 bg-[#F8FAFC] p-5 sm:p-7 lg:p-8 dark:border-slate-800/90 dark:bg-[#0B101B]"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
            {/* Left Context Column */}
            <div className="lg:col-span-5 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
                  Private Access Whitelist
                </p>
                <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.12] text-slate-950 dark:text-white">
                  Request access to DeployOS.
                </h2>
                <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-400">
                  We onboard builders and teams through a curated whitelist rather than open public links so every deployment gets reliable setup guidance.
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-200/80 dark:border-slate-800/80">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  What approved members receive
                </p>
                <ul className="space-y-2.5">
                  {WHITELIST_BENEFITS.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300"
                    >
                      <ShieldCheck className="h-4 w-4 text-[#2563EB] dark:text-sky-400 mt-0.5 shrink-0" />
                      <span className="leading-relaxed">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-white p-4.5 dark:border-slate-800/80 dark:bg-[#0D1322] space-y-2.5">
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Want to see more systems engineered by the creator?
                </p>
                <Button
                  asChild
                  variant="secondaryOrbit"
                  size="sm"
                  className="w-full sm:w-auto px-4 hover:[&_svg]:-translate-y-0.5"
                >
                  <a href={AUTHOR.url} target="_blank" rel="noreferrer">
                    <span>Visit {AUTHOR.name}&apos;s Portfolio</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
                  </a>
                </Button>
              </div>
            </div>

            {/* Right Interactive Whitelist Form */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-7 shadow-xs dark:border-slate-800/90 dark:bg-[#0D1322]">
              <WhitelistRequestForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
