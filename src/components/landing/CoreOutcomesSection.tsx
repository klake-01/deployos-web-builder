import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Activity, ArrowRight, Layers, Rocket } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const OUTCOMES = [
  {
    icon: Rocket,
    title: 'Deploy Without Friction',
    description:
      'Push from GitHub, deploy container images, or ship directly from a local folder. DeployOS detects your stack and handles the rest.',
    accent: 'text-[#2563EB] dark:text-sky-400',
  },
  {
    icon: Activity,
    title: "Know What's Happening Instantly",
    description:
      'Live server health, app uptime, searchable logs, and automatic traffic protection work out of the box without slowing down your server.',
    accent: 'text-[#0EA5E9] dark:text-sky-400',
  },
  {
    icon: Layers,
    title: 'Operate From Anywhere',
    description:
      'Use the clean Web Dashboard, the fast native Windows Desktop app, or your favorite AI coding agent. Everything stays in sync automatically.',
    accent: 'text-[#2563EB] dark:text-sky-400',
  },
] as const;

export function CoreOutcomesSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.outcome-card', {
        y: 22,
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
      className="border-y border-slate-200/70 bg-[#F8FAFC] py-10 lg:py-13 dark:border-slate-800/70 dark:bg-[#0B101B]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
              What You Get
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
              Everything you need to run production, already connected.
            </h2>
          </div>

          <Link
            to="/docs/architecture-overview"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-sky-400 whitespace-nowrap shrink-0"
          >
            See how it works in Docs
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-5">
          {OUTCOMES.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="outcome-card rounded-2xl border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0D1322]"
              >
                <CardContent className="p-5 sm:p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] dark:border-slate-800 dark:bg-slate-900">
                    <Icon className={`h-5 w-5 ${item.accent}`} />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-950 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
