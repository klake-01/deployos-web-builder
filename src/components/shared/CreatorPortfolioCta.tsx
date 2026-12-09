import { useState, type MouseEvent } from 'react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Button } from '../ui/button';
import { AUTHOR } from '../../data/deployos';

interface CreatorPortfolioCtaProps {
  onRequestAccess: () => void;
}

export function CreatorPortfolioCta({ onRequestAccess }: CreatorPortfolioCtaProps) {
  const [pointer, setPointer] = useState({ x: 72, y: 38, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer({ x, y, active: true });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointer((prev) => ({ ...prev, active: false }))}
      className="group/cta relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white/90 p-5 sm:p-7 shadow-sm shadow-slate-950/[0.03] dark:border-slate-800/90 dark:bg-[#0C1220]/95 dark:shadow-black/30"
    >
      {/* Top Animated Specular Hairline Beam */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] overflow-hidden">
        <div className="animate-cta-beam h-full w-1/3 bg-gradient-to-r from-transparent via-[#2563EB] to-transparent dark:via-sky-400" />
      </div>

      {/* Subtle Architectural Dot Grid with Soft Edge Fade */}
      <div
        aria-hidden="true"
        className="bg-cta-dots pointer-events-none absolute inset-0 opacity-65 dark:opacity-50"
        style={{
          maskImage: 'radial-gradient(ellipse 85% 80% at 50% 45%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 80% at 50% 45%, black 35%, transparent 100%)',
        }}
      />

      {/* Animated Ambient Aurora Mesh Orbs (Electric Blue + Cyan + YC Signature Emerald) */}
      <div
        aria-hidden="true"
        className="animate-cta-aurora-a pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(37,99,235,0.16),rgba(14,165,233,0.06)_50%,transparent_72%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(37,99,235,0.28),rgba(14,165,233,0.1)_50%,transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="animate-cta-aurora-b pointer-events-none absolute -bottom-28 right-8 h-72 w-80 rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.14),rgba(14,165,233,0.08)_48%,transparent_74%)] blur-2xl dark:bg-[radial-gradient(circle,rgba(34,197,94,0.2),rgba(14,165,233,0.12)_48%,transparent_74%)]"
      />

      {/* Interactive Cursor Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-500"
        style={{
          opacity: pointer.active ? 1 : 0,
          background: `radial-gradient(420px circle at ${pointer.x}% ${pointer.y}%, rgba(37, 99, 235, 0.08), rgba(34, 197, 94, 0.04) 40%, transparent 70%)`,
        }}
      />

      {/* Foreground Content */}
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start gap-5 max-w-2xl">
          {/* Attached Official YC Portfolio Logo Tile */}
          <a
            href={AUTHOR.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${AUTHOR.name} Portfolio`}
            className="group/logo relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-0.5 shadow-md shadow-slate-950/10 ring-1 ring-slate-200/90 transition-transform duration-300 hover:scale-[1.04] dark:bg-white dark:ring-white/25 dark:shadow-black/40"
          >
            <img
              src="/assets/aistudio/image_2e68fd80.png"
              alt="Yassine CHOURAICHI Logo"
              className="h-full w-full scale-[1.14] object-contain"
              loading="lazy"
            />
          </a>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
              <span className="text-[#2563EB] dark:text-sky-400">
                Built &amp; Maintained by {AUTHOR.name}
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                ·
              </span>
              <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                yassinechouraichi.com
              </span>
            </div>

            <h2 className="text-2xl sm:text-[26px] font-bold tracking-[-0.03em] text-slate-950 dark:text-white leading-[1.18]">
              Need custom AI native systems or full stack product architecture?
            </h2>

            <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
              Explore shipped platforms, self hosted tools, and engineering case studies on Yassine&apos;s portfolio, or reach out to collaborate on your next production system.
            </p>
          </div>
        </div>

        {/* High-Conversion Bold Primary & Orbiting-Frame Secondary CTAs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <Button
            asChild
            variant="brand"
            size="lg"
            className="px-6 hover:[&_svg]:-translate-y-0.5"
          >
            <a href={AUTHOR.url} target="_blank" rel="noreferrer">
              <span>Visit Portfolio</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </Button>

          <Button
            type="button"
            variant="secondaryOrbit"
            size="lg"
            onClick={onRequestAccess}
            className="px-6"
          >
            <span>Request Access</span>
            <ArrowRight className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
          </Button>
        </div>
      </div>
    </div>
  );
}
