import { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Building2, Sparkles, User } from 'lucide-react';
import { Card, CardContent } from '../ui/card';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const AUDIENCES = [
  {
    icon: User,
    title: 'Solo Builders & Indie SaaS',
    description:
      'Ship full stack apps and databases on a $10 to $20 server without worrying about surprise bills.',
  },
  {
    icon: Sparkles,
    title: 'AI First Dev Teams',
    description:
      'Give your coding agents safe, structured access to deploy and debug production.',
  },
  {
    icon: Building2,
    title: 'Agencies & Small Teams',
    description:
      'Monitor client apps, check logs, and manage backups from one calm desktop workspace.',
  },
] as const;

export function AudienceSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.audience-card', {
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
    <section ref={sectionRef} className="py-10 lg:py-13">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
            Who DeployOS Is Built For
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
            Made for small teams who own their stack.
          </h2>
        </div>

        <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-5">
          {AUDIENCES.map((item) => {
            const Icon = item.icon;
            return (
              <Card
                key={item.title}
                className="audience-card rounded-2xl border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0D1322]"
              >
                <CardContent className="p-5 sm:p-6">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F8FAFC] text-[#2563EB] dark:border-slate-800 dark:bg-slate-900 dark:text-sky-400">
                    <Icon className="h-5 w-5" />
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
