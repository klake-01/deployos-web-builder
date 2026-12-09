import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { DeployOSLogo } from './DeployOSLogo';
import { CreatorPortfolioCta } from './CreatorPortfolioCta';
import { AUTHOR } from '../../data/deployos';

interface FooterProps {
  onRequestAccess: () => void;
}

export function Footer({ onRequestAccess }: FooterProps) {
  return (
    <footer className="relative overflow-hidden border-t border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#090D16]">
      {/* True Background Brand Watermark Behind the Footer Content */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-5 z-0 flex select-none items-end justify-center overflow-hidden px-4"
      >
        <div className="footer-watermark-font text-center font-extrabold tracking-[-0.05em] leading-[0.95] whitespace-nowrap text-[clamp(4.4rem,16.8vw,14.8rem)]">
          <span className="footer-watermark-deploy">Deploy</span>
          <span className="footer-watermark-os">OS</span>
        </div>
      </div>

      {/* Subtle Soft Radial Glow Anchored Behind Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 mx-auto h-64 max-w-4xl bg-[radial-gradient(ellipse_at_bottom,rgba(37,99,235,0.055),transparent_72%)] dark:bg-[radial-gradient(ellipse_at_bottom,rgba(37,99,235,0.12),transparent_72%)]"
      />

      {/* Foreground Footer Content Layered Cleanly Over the Background Watermark */}
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-8">
        {/* Animated Creator & Portfolio Conversion CTA */}
        <CreatorPortfolioCta onRequestAccess={onRequestAccess} />

        {/* Symmetric Footer Navigation Grid */}
        <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link to="/" aria-label="DeployOS Home" className="inline-block">
              <DeployOSLogo size="md" showWordmark />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Simple, self hosted, AI native deployment and monitoring for solo builders, indie SaaS founders, and small engineering teams.
            </p>
            <div>
              <button
                type="button"
                onClick={onRequestAccess}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] transition-colors hover:text-blue-700 dark:text-sky-400 dark:hover:text-sky-300 cursor-pointer"
              >
                <span>Request Whitelist Access</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* 3 Balanced Navigation Columns */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-950 dark:text-slate-100">
                Product
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link to="/" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link to="/#ai-workflows" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    AI Agent Workflows
                  </Link>
                </li>
                <li>
                  <Link to="/#peace-of-mind" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Reliability &amp; Safety
                  </Link>
                </li>
                <li>
                  <Link to="/#request-access" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Private Whitelist
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-950 dark:text-slate-100">
                Documentation
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <Link to="/docs/quickstart" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Quickstart Guide
                  </Link>
                </li>
                <li>
                  <Link to="/docs/mcp-16-tool-reference" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    AI Tool Reference
                  </Link>
                </li>
                <li>
                  <Link to="/docs/defense-in-depth" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Security Deep Dive
                  </Link>
                </li>
                <li>
                  <Link to="/docs/architecture-overview" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Architecture
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-slate-950 dark:text-slate-100">
                Creator &amp; Resources
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
                <li>
                  <a
                    href={AUTHOR.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap"
                  >
                    <span>{AUTHOR.name}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </li>
                <li>
                  <Link to="/blog" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Engineering Blog
                  </Link>
                </li>
                <li>
                  <Link to="/docs/windows-desktop" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Windows Desktop
                  </Link>
                </li>
                <li>
                  <Link to="/docs/disaster-recovery" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Backups &amp; Recovery
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Attribution Bar */}
        <div className="mt-9 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-slate-200/80 pt-5 text-xs text-slate-500 dark:border-slate-800/80 dark:text-slate-400">
          <span>
            © {new Date().getFullYear()} DeployOS. Simple self hosting, built for the AI era.
          </span>
          <a
            href={AUTHOR.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 transition-colors"
          >
            <span>Built by {AUTHOR.name} · yassinechouraichi.com</span>
            <ArrowUpRight className="h-3 w-3 shrink-0" />
          </a>
        </div>
      </div>
    </footer>
  );
}
