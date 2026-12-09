import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Menu, Moon, Sun } from 'lucide-react';
import { DeployOSLogo } from './DeployOSLogo';
import { Button } from '../ui/button';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '../ui/sheet';
import { useTheme } from './ThemeProvider';
import { AUTHOR } from '../../data/deployos';
import { cn } from '../../lib/utils';

interface NavbarProps {
  onRequestAccess: () => void;
}

const NAV_LINKS = [
  { label: 'Product', to: '/' },
  { label: 'Documentation', to: '/docs/overview-positioning' },
  { label: 'Blog', to: '/blog' },
] as const;

export function Navbar({ onRequestAccess }: NavbarProps) {
  const location = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navRef = useRef<HTMLElement>(null);
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [indicator, setIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  const hasMeasuredRef = useRef(false);
  const [enableTransition, setEnableTransition] = useState(false);

  const isActive = useCallback(
    (to: string) => {
      if (to === '/') return location.pathname === '/';
      if (to.startsWith('/docs')) return location.pathname.startsWith('/docs');
      return location.pathname.startsWith(to);
    },
    [location.pathname]
  );

  const activeRoute = NAV_LINKS.find((link) => isActive(link.to))?.to ?? null;

  const updateIndicator = useCallback(() => {
    if (!activeRoute) {
      setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }
    const navEl = navRef.current;
    const linkEl = linkRefs.current[activeRoute];
    if (!navEl || !linkEl) return;

    const navRect = navEl.getBoundingClientRect();
    const linkRect = linkEl.getBoundingClientRect();
    const left = Math.round((linkRect.left - navRect.left) * 10) / 10;
    const width = Math.round(linkRect.width * 10) / 10;
    setIndicator({ left, width, visible: width > 0 });
    if (!hasMeasuredRef.current && width > 0) {
      hasMeasuredRef.current = true;
      window.requestAnimationFrame(() => setEnableTransition(true));
    }
  }, [activeRoute]);

  useEffect(() => {
    let active = true;
    const runUpdate = () => {
      if (active) updateIndicator();
    };
    const raf = window.requestAnimationFrame(runUpdate);
    window.addEventListener('resize', runUpdate);
    document.fonts?.ready.then(() => {
      window.requestAnimationFrame(runUpdate);
    });
    document.fonts?.addEventListener?.('loadingdone', runUpdate);

    const navEl = navRef.current;
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => runUpdate())
        : null;
    if (ro && navEl) {
      ro.observe(navEl);
      for (const link of Object.values(linkRefs.current)) {
        if (link) ro.observe(link);
      }
    }
    return () => {
      active = false;
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', runUpdate);
      document.fonts?.removeEventListener?.('loadingdone', runUpdate);
      ro?.disconnect();
    };
  }, [updateIndicator]);

  const handleMobileRequestAccess = () => {
    setMobileOpen(false);
    onRequestAccess();
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/85 bg-white/90 backdrop-blur-md dark:border-slate-800/85 dark:bg-[#090D16]/90">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        {/* Zone 1: Brand Identity */}
        <Link
          to="/"
          aria-label="DeployOS Home"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] rounded-md shrink-0"
        >
          <DeployOSLogo size="md" showWordmark />
        </Link>

        {/* Zone 2: Minimalist Centered Navigation */}
        <nav
          ref={navRef}
          aria-label="Main navigation"
          className="relative hidden md:flex h-full items-center gap-8 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => {
            const active = isActive(link.to);
            return (
              <Link
                key={link.to}
                ref={(el) => {
                  linkRefs.current[link.to] = el;
                }}
                to={link.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex h-full items-center transition-colors whitespace-nowrap shrink-0',
                  active
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-white'
                )}
              >
                <span>{link.label}</span>
              </Link>
            );
          })}

          <a
            href={AUTHOR.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-full items-center gap-1 text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white whitespace-nowrap shrink-0"
          >
            <span>Portfolio</span>
            <ArrowUpRight className="h-3.5 w-3.5 opacity-70 shrink-0" />
          </a>

          {/* Smooth sliding active indicator anchored flush inside the header frame */}
          <span
            aria-hidden="true"
            data-testid="navbar-active-indicator"
            className={cn(
              'pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-t-full bg-[#2563EB] dark:bg-sky-400',
              enableTransition &&
                'transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
              indicator.visible ? 'opacity-100' : 'opacity-0'
            )}
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
          />
        </nav>

        {/* Zone 3: Theme Toggle & Primary Whitelist Conversion CTA */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-slate-800/80 dark:hover:text-white cursor-pointer"
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <Button
            type="button"
            variant="brand"
            size="sm"
            onClick={onRequestAccess}
            className="hidden md:inline-flex h-9.5 px-4.5 text-[13px] whitespace-nowrap"
          >
            <span>Request Access</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>

          {/* Mobile Navigation Drawer */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open mobile navigation"
                className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-900 cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetTitle className="mb-6">
                <DeployOSLogo size="sm" showWordmark />
              </SheetTitle>

              <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <SheetClose asChild key={link.to}>
                    <Link
                      to={link.to}
                      className={cn(
                        'rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive(link.to)
                          ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      )}
                    >
                      {link.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>

              <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-3">
                <Button
                  type="button"
                  variant="brand"
                  size="lg"
                  className="w-full"
                  onClick={handleMobileRequestAccess}
                >
                  <span>Request Whitelist Access</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  asChild
                  variant="secondaryOrbit"
                  size="lg"
                  className="w-full hover:[&_svg]:-translate-y-0.5"
                >
                  <a href={AUTHOR.url} target="_blank" rel="noreferrer">
                    <span>Visit Creator Portfolio</span>
                    <ArrowUpRight className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
                  </a>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
