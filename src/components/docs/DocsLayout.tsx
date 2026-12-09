import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  Compass,
  Cpu,
  FileDown,
  Layers,
  Link2,
  Menu,
  Search,
  ShieldCheck,
  Workflow,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AUTHOR,
  DOC_PAGES,
  DOC_SECTIONS,
  type DocPage,
} from '../../data/deployos';
import { filterDocPagesByQuery, getDocHeadings } from '../../utils/search';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '../ui/sheet';
import { ScrollArea } from '../ui/scroll-area';
import { DeployOSLogo } from '../shared/DeployOSLogo';
import { DocsContent } from './DocsContent';
import { cn } from '../../lib/utils';

interface DocsLayoutProps {
  activeDoc: DocPage;
}

const SECTION_ICONS: Record<string, typeof Compass> = {
  'Getting Started': Compass,
  Interfaces: Layers,
  'AI Native Operations': Cpu,
  'Core Engine': Workflow,
  'Platform & Security': ShieldCheck,
};

export function DocsLayout({ activeDoc }: DocsLayoutProps) {
  const headings = useMemo(() => getDocHeadings(activeDoc), [activeDoc]);
  const [activeHeading, setActiveHeading] = useState<string>(headings[0]?.id ?? '');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [readProgress, setReadProgress] = useState(0);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const filteredPages = useMemo(
    () => filterDocPagesByQuery(DOC_PAGES, sidebarQuery),
    [sidebarQuery]
  );

  // Reset scroll position and heading spy when active documentation page changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setActiveHeading(headings[0]?.id ?? '');
    setReadProgress(0);
  }, [activeDoc.slug, headings]);

  // Ensure the active document's section is always expanded when navigating
  useEffect(() => {
    setCollapsedSections((prev) => {
      if (!prev[activeDoc.section]) return prev;
      return { ...prev, [activeDoc.section]: false };
    });
  }, [activeDoc.section]);

  // Smooth reading progress and active heading scroll spy
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setReadProgress(100);
      } else {
        setReadProgress(Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))));
      }

      if (headings.length === 0) return;

      // Pick the last heading whose top passed the header threshold
      let current = headings[0].id;
      for (const h of headings) {
        const el = document.getElementById(h.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 136) {
          current = h.id;
        }
      }
      setActiveHeading(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeDoc.slug, headings]);

  const toggleSection = (section: string) => {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const handleCopyPageLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Fallback ignored
    }
    setCopiedUrl(true);
    toast.success('Documentation link copied');
    window.setTimeout(() => setCopiedUrl(false), 1800);
  };

  const handleDownloadSpec = () => {
    const specText = [
      'DeployOS v1.0 Official Technical Specification',
      `Author: ${AUTHOR.name} (${AUTHOR.url})`,
      '',
      `Section: ${activeDoc.section} | ${activeDoc.title}`,
      activeDoc.description,
      '',
      'Verified Metrics:',
      '• 3 Unified Interfaces (Web 16 views, Windows Desktop Tauri v2 12 views, MCP Server)',
      '• 16 Zod validated MCP AI Tools with SHA-256 two step confirmation (10 minute TTL)',
      '• 11 Hardened Docker Services (~1.6 vCPU / 1.5 GB RAM observability budget)',
      '• 20 PostgreSQL Tables + 12 JSONB Collections + 5 Managed DB Engines',
      '• 39/39 Vitest backend & security tests passing; 4/4 Rust desktop unit tests passing',
    ].join('\n');

    const blob = new Blob([specText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DeployOS-v1.0-Spec-${activeDoc.slug}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Specification summary downloaded');
  };

  const renderFilterInput = () => {
    const hasQuery = sidebarQuery.trim().length > 0;
    return (
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          value={sidebarQuery}
          onChange={(e) => setSidebarQuery(e.target.value)}
          placeholder="Filter guides..."
          aria-label="Filter documentation guides"
          className="h-9 w-full rounded-lg border border-slate-200/90 bg-slate-50/70 pl-8.5 pr-8 text-xs text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400 dark:focus:bg-[#0D1322]"
        />
        {hasQuery && (
          <button
            type="button"
            onClick={() => setSidebarQuery('')}
            aria-label="Clear filter"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  };

  const renderChaptersNav = (closeOnClick = false) => {
    const hasQuery = sidebarQuery.trim().length > 0;
    const sectionsWithPages = DOC_SECTIONS.map((section) => ({
      section,
      pages: filteredPages.filter((p) => p.section === section),
    })).filter((group) => group.pages.length > 0);

    if (sectionsWithPages.length === 0) {
      return (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-center dark:border-slate-800 dark:bg-slate-900/50">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            No guides match "{sidebarQuery.trim()}".
          </p>
          <button
            type="button"
            onClick={() => setSidebarQuery('')}
            className="mt-2.5 text-xs font-medium text-[#2563EB] hover:underline dark:text-sky-400 cursor-pointer"
          >
            Clear filter
          </button>
        </div>
      );
    }

    return (
      <nav aria-label="Documentation chapters" className="space-y-5">
        {sectionsWithPages.map(({ section, pages }) => {
          const Icon = SECTION_ICONS[section] ?? BookOpen;
          const isCollapsed = !hasQuery && Boolean(collapsedSections[section]);

          return (
            <div key={section}>
              <button
                type="button"
                onClick={() => toggleSection(section)}
                aria-expanded={!isCollapsed}
                className="group flex w-full items-center justify-between gap-2 py-1 text-left cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#2563EB] dark:group-hover:text-sky-400 transition-colors shrink-0" />
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {section}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    'h-3.5 w-3.5 text-slate-400 transition-transform duration-150 shrink-0',
                    isCollapsed ? '-rotate-90' : 'rotate-0'
                  )}
                />
              </button>

              {!isCollapsed && (
                <ul className="mt-1.5 ml-1.5 border-l border-slate-200/85 pl-3 space-y-0.5 dark:border-slate-800/85">
                  {pages.map((page) => {
                    const isCurrent = page.slug === activeDoc.slug;
                    const linkNode = (
                      <Link
                        to={`/docs/${page.slug}`}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={cn(
                          'relative block rounded-md px-2.5 py-1.5 text-[13px] leading-snug transition-colors',
                          isCurrent
                            ? 'bg-blue-50/90 font-medium text-[#2563EB] dark:bg-blue-950/55 dark:text-sky-400'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-100'
                        )}
                      >
                        {isCurrent && (
                          <span
                            aria-hidden="true"
                            className="absolute -left-[13px] top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#2563EB] dark:bg-sky-400"
                          />
                        )}
                        {page.title}
                      </Link>
                    );

                    return (
                      <li key={page.slug}>
                        {closeOnClick ? (
                          <SheetClose asChild>{linkNode}</SheetClose>
                        ) : (
                          linkNode
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>
    );
  };

  return (
    <div className="bg-white dark:bg-[#090D16]">
      {/* Mobile Compact Navigation Bar */}
      <div className="lg:hidden border-b border-slate-200/85 bg-[#F8FAFC]/80 dark:border-slate-800/85 dark:bg-[#0B101B]/80">
        <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6 py-2.5">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 min-w-0">
            <BookOpen className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
            <span className="text-slate-400 dark:text-slate-500 whitespace-nowrap shrink-0">
              {activeDoc.section}
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
              /
            </span>
            <span className="truncate font-medium text-slate-900 dark:text-slate-100">
              {activeDoc.title}
            </span>
          </div>

          <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-200 dark:hover:bg-slate-900 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Menu className="h-3.5 w-3.5" />
                Contents
              </button>
            </SheetTrigger>
            <SheetContent side="left" className="subtle-scrollbar overflow-y-auto">
              <SheetTitle className="mb-5 flex items-center justify-between pr-6">
                <DeployOSLogo size="sm" showWordmark />
                <span className="font-mono text-[11px] text-slate-400">v1.0</span>
              </SheetTitle>
              <div className="space-y-5">
                {renderFilterInput()}
                {renderChaptersNav(true)}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Symmetric 3-Column Documentation Shell (248px | 1fr | 248px) */}
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="lg:grid lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)_248px] items-stretch">
          {/* Left Architectural Rail (248px) with Pinned Header + Radix ScrollArea */}
          <aside
            aria-label="Documentation navigation"
            className="hidden lg:block border-r border-slate-200/80 dark:border-slate-800/80"
          >
            <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col">
              {/* Pinned Sidebar Header & Filter */}
              <div className="shrink-0 pt-5 pb-3.5 pr-5 space-y-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-950 dark:text-white">
                    Documentation
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    v1.0 · {DOC_PAGES.length} guides
                  </span>
                </div>
                {renderFilterInput()}
              </div>

              {/* Smooth Scrolled Chapter Tree with Edge Fades */}
              <div className="relative min-h-0 flex-1">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 z-10 h-4 bg-gradient-to-b from-white to-transparent dark:from-[#090D16]"
                />
                <ScrollArea className="h-full" viewportClassName="overscroll-contain">
                  <div className="pt-2 pb-10 pr-5">
                    {renderChaptersNav(false)}
                  </div>
                </ScrollArea>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-[#090D16] dark:via-[#090D16]/80"
                />
              </div>
            </div>
          </aside>

          {/* Center Reading Canvas (Balanced, Centered Measure) */}
          <div className="min-w-0 py-6 lg:py-7 lg:px-10 xl:px-14">
            <DocsContent doc={activeDoc} />
          </div>

          {/* Right Architectural Rail (Symmetric 248px) */}
          <aside
            aria-label="On this page"
            className="hidden xl:block border-l border-slate-200/80 dark:border-slate-800/80"
          >
            <div className="sticky top-16 h-[calc(100vh-4rem)]">
              <ScrollArea className="h-full" viewportClassName="overscroll-contain">
                <div className="py-6 pl-6 pr-2 space-y-5">
                  {/* Section Outline + Subtle Reading Progress */}
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-950 dark:text-white">
                        On This Page
                      </span>
                      <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                        {readProgress}%
                      </span>
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-2.5 h-[2px] w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800/80"
                    >
                      <div
                        className="h-full bg-[#2563EB] dark:bg-sky-400 transition-[width] duration-150"
                        style={{ width: `${readProgress}%` }}
                      />
                    </div>

                    {headings.length > 0 ? (
                      <ul className="mt-4 space-y-1 border-l border-slate-200/85 dark:border-slate-800/85">
                        {headings.map((h) => {
                          const isActive = activeHeading === h.id;
                          return (
                            <li key={h.id}>
                              <a
                                href={`#${h.id}`}
                                onClick={() => setActiveHeading(h.id)}
                                className={cn(
                                  'relative block py-1.5 pl-3.5 text-xs leading-snug transition-colors',
                                  h.level === 3 && 'pl-6',
                                  isActive
                                    ? 'font-medium text-[#2563EB] dark:text-sky-400'
                                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                                )}
                              >
                                {isActive && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute -left-px top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#2563EB] dark:bg-sky-400"
                                  />
                                )}
                                {h.text}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-3 text-xs text-slate-400">Overview guide</p>
                    )}
                  </div>

                  {/* Clean Page Utilities */}
                  <div className="border-t border-slate-200/80 pt-5 dark:border-slate-800/80 space-y-2.5 text-xs">
                    <div className="text-[11px] font-medium text-slate-400">
                      Page Actions
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyPageLink}
                      className="flex w-full items-center gap-2 py-0.5 text-slate-600 transition-colors hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-sky-400 cursor-pointer"
                    >
                      {copiedUrl ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <Link2 className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span>{copiedUrl ? 'Link Copied' : 'Copy page link'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSpec}
                      className="flex w-full items-center gap-2 py-0.5 text-slate-600 transition-colors hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-sky-400 cursor-pointer"
                    >
                      <FileDown className="h-3.5 w-3.5 shrink-0" />
                      <span>Export v1.0 Spec Summary</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                      className="flex w-full items-center gap-2 py-0.5 text-slate-600 transition-colors hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-sky-400 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5 shrink-0" />
                      <span>Back to top</span>
                    </button>
                  </div>

                  <div className="border-t border-slate-200/80 pt-5 dark:border-slate-800/80 text-xs">
                    <a
                      href={AUTHOR.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-slate-500 transition-colors hover:text-[#2563EB] dark:text-slate-400 dark:hover:text-sky-400 whitespace-nowrap"
                    >
                      <span>By {AUTHOR.name}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </div>
                </div>
              </ScrollArea>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
