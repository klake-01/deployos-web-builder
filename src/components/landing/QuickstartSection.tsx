import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { ArrowRight, Check, Copy, Lock, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/button';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface QuickstartSectionProps {
  onRequestAccess: () => void;
}

const SIMPLE_STEPS = [
  {
    number: '01',
    title: 'Join the Whitelist',
    description: 'Share your stack and server details so we can issue your private onboarding credentials.',
  },
  {
    number: '02',
    title: 'Launch DeployOS',
    description: 'Run one setup command on any fresh Linux VPS to start your control plane and secure tunnel.',
  },
  {
    number: '03',
    title: 'Connect & Ship',
    description:
      'Open the Web Dashboard, install the Windows Desktop app, or connect your AI agent.',
  },
] as const;

const QUICK_PREVIEW_CMD = `# After whitelist approval, initialize with your private access token
deployos init --token <your_whitelist_token> --admin-email admin@yourdomain.com
docker compose --profile tunnel up -d --build`;

export function QuickstartSection({ onRequestAccess }: QuickstartSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.qs-step-card', {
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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(QUICK_PREVIEW_CMD);
    } catch {
      // Fallback ignored
    }
    setCopied(true);
    toast.success('Onboarding preview copied to clipboard');
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      id="quickstart"
      ref={sectionRef}
      className="border-t border-slate-200/70 bg-[#F8FAFC] py-10 lg:py-13 dark:border-slate-800/70 dark:bg-[#0B101B]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
              Private Onboarding
            </p>
            <h2 className="mt-2 text-3xl sm:text-4xl font-bold tracking-[-0.025em] text-slate-950 dark:text-white">
              Up and running in 3 simple steps.
            </h2>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
              Once your whitelist request is approved, go from a fresh VPS to your first live production app in minutes.
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <Button asChild variant="secondaryOrbit" size="default">
              <Link to="/docs/quickstart">
                <span>Read the Quickstart Guide</span>
                <ArrowRight className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
              </Link>
            </Button>
          </div>
        </div>

        {/* 3 Numbered Visual Steps */}
        <div className="mt-7 grid grid-cols-1 md:grid-cols-3 gap-5">
          {SIMPLE_STEPS.map((step) => (
            <div
              key={step.number}
              className="qs-step-card rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 dark:border-slate-800/80 dark:bg-[#0D1322]"
            >
              <div className="font-mono text-xs font-semibold text-[#2563EB] dark:text-sky-400">
                Step {step.number}
              </div>
              <h3 className="mt-2 text-lg font-semibold text-slate-950 dark:text-white">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {step.description}
              </p>
            </div>
          ))}
        </div>

        {/* Post-Approval Setup Preview */}
        <div className="mt-6 overflow-hidden rounded-2xl border border-[#1E293B] bg-[#0B1120] text-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0E1629] px-5 py-3">
            <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0">
              <Terminal className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span className="truncate">Post approval setup · run on your Linux VPS</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy setup preview commands"
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-800/80 px-3 py-1.5 font-mono text-xs text-slate-200 transition-colors hover:bg-slate-700 hover:text-white cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
              <Button
                type="button"
                variant="brand"
                size="sm"
                onClick={onRequestAccess}
                className="h-8.5 px-3.5 text-xs whitespace-nowrap"
              >
                <Lock className="h-3 w-3" />
                <span>Request Token</span>
              </Button>
            </div>
          </div>
          <div className="p-5 overflow-x-auto">
            <pre className="font-mono text-[13px] leading-relaxed text-slate-200">
              <code>{QUICK_PREVIEW_CMD}</code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
