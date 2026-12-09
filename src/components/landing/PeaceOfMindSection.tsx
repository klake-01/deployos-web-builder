import { useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, Eye, Lock, RefreshCw, RotateCcw } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const PEACE_OF_MIND = [
  {
    icon: RefreshCw,
    title: 'Zero Downtime Updates',
    description:
      'New versions are built and health checked before a single user sees them. If a build fails, your live app stays untouched.',
  },
  {
    icon: RotateCcw,
    title: 'Instant One Click Rollback',
    description:
      'Bad release? Switch back to a previous working version in seconds without waiting for a rebuild.',
  },
  {
    icon: Lock,
    title: 'Private by Default',
    description:
      'Your server stays locked down with zero open inbound ports and encrypted secrets from the very first boot.',
  },
  {
    icon: Eye,
    title: 'Full Visibility',
    description:
      'Every deployment, login, and AI action is recorded in a clear activity log so you always know what changed.',
  },
] as const;

export function PeaceOfMindSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.pom-card', {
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
      id="peace-of-mind"
      ref={sectionRef}
      className="border-y border-slate-200/70 bg-[#F8FAFC] py-10 lg:py-13 dark:border-slate-800/70 dark:bg-[#0B101B]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
              Reliability &amp; Peace of Mind
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
              Sleep easy in production.
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Safe rollouts, instant recovery, and locked down server defaults come built in so shipping on a Friday afternoon feels calm.
            </p>
          </div>

          <Link
            to="/docs/defense-in-depth"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-sky-400 whitespace-nowrap shrink-0"
          >
            Read the full Security &amp; Architecture deep dive
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {PEACE_OF_MIND.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="pom-card rounded-2xl border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0D1322]"
              >
                <CardContent className="p-5 sm:p-6 flex items-start gap-4">
                  <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-[#2563EB] dark:border-slate-800 dark:bg-slate-900 dark:text-sky-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-950 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
