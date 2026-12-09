import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import {
  AUTHOR,
  BLOG_ARTICLES,
  type BlogCategory,
} from '../../data/deployos';
import { filterBlogPosts } from '../../utils/search';
import { cn } from '../../lib/utils';

gsap.registerPlugin(useGSAP);

const CATEGORIES: ('All' | BlogCategory)[] = [
  'All',
  'Architecture',
  'AI & MCP',
  'Security',
  'Desktop & Rust',
];

export function BlogIndex() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState<'All' | BlogCategory>('All');

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) return;

      gsap.from('.blog-card-anim', {
        y: 22,
        opacity: 0,
        duration: 0.55,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: containerRef, dependencies: [category] }
  );

  const visiblePosts = filterBlogPosts(BLOG_ARTICLES, category);
  const featuredPost =
    category === 'All'
      ? visiblePosts.find((p) => p.featured) ?? visiblePosts[0]
      : null;
  const gridPosts = featuredPost
    ? visiblePosts.filter((p) => p.slug !== featuredPost.slug)
    : visiblePosts;

  return (
    <div ref={containerRef} className="mx-auto max-w-6xl px-4 sm:px-6 py-8 lg:py-11">
      {/* Editorial Header */}
      <div className="max-w-2xl">
        <p className="text-xs font-mono font-medium text-[#2563EB] dark:text-sky-400">
          Engineering &amp; Product Blog
        </p>
        <h1 className="mt-2 text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-slate-950 dark:text-white">
          Architecture notes from building DeployOS.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          Deep dives into cryptographic AI safety, socketless edge routing, Rust desktop engineering, and resource budgeted observability by{' '}
          <a
            href={AUTHOR.url}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 hover:text-[#2563EB] dark:text-slate-200 dark:decoration-slate-700 dark:hover:text-sky-400"
          >
            {AUTHOR.name}
          </a>
          .
        </p>
      </div>

      {/* Category Filter Buttons */}
      <div
        role="group"
        aria-label="Filter articles by category"
        className="mt-6 inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/90 p-1.5 dark:border-slate-800 dark:bg-slate-900/70"
      >
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            aria-pressed={category === cat}
            className={cn(
              'rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0',
              category === cat
                ? 'bg-white text-slate-950 shadow-xs dark:bg-slate-800 dark:text-white'
                : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Featured Editorial Post */}
      {featuredPost && (
        <article className="blog-card-anim mt-6">
          <Link
            to={`/blog/${featuredPost.slug}`}
            className="group block rounded-2xl border border-slate-200 bg-white p-6 sm:p-7 transition-all hover:border-[#2563EB]/45 hover:shadow-lg hover:shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0D1322] dark:hover:border-blue-500/50"
          >
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-medium text-[#2563EB] dark:text-sky-400">
                Featured · {featuredPost.category}
              </span>
              <span aria-hidden="true">·</span>
              <span>{featuredPost.date}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{featuredPost.readTime}</span>
            </div>

            <h2 className="mt-4 max-w-3xl text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-slate-950 transition-colors group-hover:text-[#2563EB] dark:text-white dark:group-hover:text-sky-400">
              {featuredPost.title}
            </h2>

            <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
              {featuredPost.excerpt}
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4 dark:border-slate-800/80">
              <div className="text-xs text-slate-600 dark:text-slate-400">
                By <span className="font-semibold text-slate-900 dark:text-slate-200">{featuredPost.author.name}</span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2563EB] dark:text-sky-400">
                Read article
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </div>
          </Link>
        </article>
      )}

      {/* 2-Column Article Grid */}
      <div
        data-testid="blog-posts-grid"
        className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5"
      >
        {gridPosts.map((post) => (
          <article key={post.slug} className="blog-card-anim flex">
            <Link
              to={`/blog/${post.slug}`}
              className="group flex flex-1 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 transition-all hover:border-[#2563EB]/45 hover:shadow-md hover:shadow-slate-900/5 dark:border-slate-800 dark:bg-[#0D1322] dark:hover:border-blue-500/50"
            >
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-mono font-medium text-[#2563EB] dark:text-sky-400">
                    {post.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{post.date}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{post.readTime}</span>
                </div>

                <h2 className="mt-3 text-xl font-semibold tracking-[-0.02em] leading-snug text-slate-950 transition-colors group-hover:text-[#2563EB] dark:text-white dark:group-hover:text-sky-400">
                  {post.title}
                </h2>

                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {post.excerpt}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs dark:border-slate-800/80">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {post.author.name}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-slate-900 group-hover:text-[#2563EB] dark:text-slate-200 dark:group-hover:text-sky-400">
                  Read
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
