import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Check, Minus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const THE_OLD_WAY = [
  {
    title: 'Unpredictable Cloud Bills',
    detail:
      'Bandwidth overages and per seat pricing punish your app the moment it starts growing.',
  },
  {
    title: 'Overwhelming Self Hosting',
    detail:
      'Heavy suites packed with dozens of settings that turn a simple server into a part time DevOps job.',
  },
  {
    title: 'Risky AI Access',
    detail:
      'Giving AI coding agents raw server access is stressful when one bad command can break production.',
  },
];

const THE_DEPLOYOS_WAY = [
  {
    title: 'Flat, Predictable Costs',
    detail:
      'Run your full stack apps and databases on a single $10 to $20 VPS you own and control.',
  },
  {
    title: 'Simple From Day One',
    detail:
      'One setup gives you deployments, live monitoring, logs, and security already wired together.',
  },
  {
    title: 'AI With Guardrails',
    detail:
      'Let Claude Code or Codex deploy, check logs, and diagnose issues while you approve every risky action.',
  },
];

export function PositioningSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.pos-card', {
        y: 24,
        opacity: 0,
        duration: 0.55,
        stagger: 0.1,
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
    <section ref={sectionRef} className="py-10 lg:py-13">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
            Why DeployOS
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
            Built for builders who just want to ship.
          </h2>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            DeployOS isn't trying to be another massive cloud clone. It removes the friction between writing code and running it reliably in production.
          </p>
        </div>

        <div className="mt-7 grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
          {/* Left Card: The Old Way */}
          <Card className="pos-card rounded-2xl border-slate-200/80 bg-[#F8FAFC] dark:border-slate-800/80 dark:bg-[#0B101B]">
            <CardHeader className="p-5 sm:p-6 pb-3 sm:pb-4">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Before
              </div>
              <CardTitle className="text-xl text-slate-950 dark:text-white">
                The Old Way
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 pt-0">
              <ul className="space-y-4">
                {THE_OLD_WAY.map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                      <Minus className="h-3 w-3" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          {/* Right Card: The DeployOS Way */}
          <Card className="pos-card rounded-2xl border-blue-200/90 bg-white dark:border-blue-900/60 dark:bg-[#0D1322]">
            <CardHeader className="p-5 sm:p-6 pb-3 sm:pb-4">
              <div className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
                After
              </div>
              <CardTitle className="text-xl text-slate-950 dark:text-white">
                The DeployOS Way
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 pt-0">
              <ul className="space-y-4">
                {THE_DEPLOYOS_WAY.map((item) => (
                  <li key={item.title} className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#2563EB] text-white">
                      <Check className="h-3 w-3" />
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
}
