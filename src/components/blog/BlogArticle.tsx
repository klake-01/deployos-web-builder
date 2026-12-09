import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Info,
  Link2,
  ShieldCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import { BLOG_ARTICLES, type BlogArticle } from '../../data/deployos';
import { getReadNextPosts } from '../../utils/search';
import { CodeBlock } from '../shared/CodeBlock';
import { cn } from '../../lib/utils';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface BlogArticleViewProps {
  article: BlogArticle;
}

export function BlogArticleView({ article }: BlogArticleViewProps) {
  const articleRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [article.slug]);

  useGSAP(
    () => {
      if (!articleRef.current || !progressRef.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      gsap.fromTo(
        progressRef.current,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: articleRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: reduced ? false : 0.15,
          },
        }
      );
    },
    { dependencies: [article.slug] }
  );

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      // Fallback ignored
    }
    setCopiedLink(true);
    toast.success('Article link copied');
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const readNext = getReadNextPosts(BLOG_ARTICLES, article.slug, 2);

  return (
    <>
      {/* Sleek 2px GSAP Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-16 z-30 h-[2px] bg-slate-200/50 dark:bg-slate-800/50 pointer-events-none"
      >
        <div
          ref={progressRef}
          className="h-full origin-left bg-gradient-to-r from-[#2563EB] to-[#0EA5E9]"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      <article
        ref={articleRef}
        className="mx-auto max-w-3xl px-4 sm:px-6 py-7 lg:py-10"
      >
        {/* Back link */}
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Engineering Blog
        </Link>

        {/* Header */}
        <header className="mt-5 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-medium text-[#2563EB] dark:text-sky-400">
              {article.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{article.date}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{article.readTime}</span>
          </div>

          <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-[-0.03em] leading-[1.14] text-slate-950 dark:text-white">
            {article.title}
          </h1>

          <p className="mt-3 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-400">
            {article.excerpt}
          </p>

          {/* Author Card + Copy Link */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <a
              href={article.author.url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-3"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-[#F8FAFC] font-mono text-xs font-semibold text-[#2563EB] dark:border-slate-800 dark:bg-slate-900 dark:text-sky-400">
                YC
              </div>
              <div>
                <div className="inline-flex items-center gap-1 text-sm font-semibold text-slate-950 group-hover:text-[#2563EB] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                  {article.author.name}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {article.author.role}
                </div>
              </div>
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-200 dark:hover:bg-slate-900 cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  Link Copied
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </button>
          </div>
        </header>

        {/* Article Body */}
        <div className="mt-6 space-y-7">
          {article.sections.map((section) => (
            <section key={section.id} id={section.id} className="space-y-3">
              <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-slate-950 dark:text-white">
                {section.heading}
              </h2>

              {section.paragraphs.map((p, i) => (
                <p
                  key={i}
                  className="text-[15.5px] sm:text-base leading-[1.8] text-slate-700 dark:text-slate-300"
                >
                  {p}
                </p>
              ))}

              {section.code && (
                <div className="pt-2">
                  <CodeBlock
                    code={section.code.content}
                    filename={section.code.filename}
                    language={section.code.language}
                  />
                </div>
              )}

              {section.callout && (
                <div
                  className={cn(
                    'rounded-xl border p-4 sm:p-5',
                    section.callout.variant === 'security'
                      ? 'border-amber-200/80 bg-amber-50/50 dark:border-amber-900/60 dark:bg-amber-950/25'
                      : section.callout.variant === 'proof'
                      ? 'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-900/60 dark:bg-emerald-950/25'
                      : 'border-blue-200/80 bg-blue-50/50 dark:border-blue-900/60 dark:bg-blue-950/25'
                  )}
                >
                  <div className="flex items-start gap-3">
                    {section.callout.variant === 'security' ? (
                      <ShieldCheck className="h-4 w-4 mt-0.5 text-amber-700 dark:text-amber-400 shrink-0" />
                    ) : section.callout.variant === 'proof' ? (
                      <CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <Info className="h-4 w-4 mt-0.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
                    )}
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-950 dark:text-white">
                        {section.callout.title}
                      </div>
                      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                        {section.callout.body}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Read Next */}
        <div className="mt-10 pt-7 border-t border-slate-200 dark:border-slate-800">
          <div className="text-xs font-mono font-medium text-slate-500 dark:text-slate-400">
            Read Next
          </div>
          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {readNext.map((post) => (
              <Link
                key={post.slug}
                to={`/blog/${post.slug}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-[#2563EB]/50 dark:border-slate-800 dark:bg-[#0D1322] dark:hover:border-blue-500/50"
              >
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono text-[#2563EB] dark:text-sky-400">
                    {post.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{post.readTime}</span>
                </div>
                <div className="mt-2 text-sm font-semibold leading-snug text-slate-950 group-hover:text-[#2563EB] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                  {post.title}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </article>
    </>
  );
}
