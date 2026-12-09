import {
  AUTHOR,
  BLOG_ARTICLES,
  DOC_PAGES,
  type BlogArticle,
  type DocPage,
} from '../data/deployos.ts';

export const DEFAULT_SITE_ORIGIN = 'https://deployos.yassinechouraichi.com';

export type ResolvedRoute =
  | {
      kind: 'redirect';
      status: 301;
      location: string;
    }
  | {
      kind: 'home';
      status: 200;
      title: string;
      description: string;
      canonicalPath: '/';
      ogType: 'website';
      robots: 'index, follow';
    }
  | {
      kind: 'doc';
      status: 200;
      doc: DocPage;
      title: string;
      description: string;
      canonicalPath: string;
      ogType: 'article';
      robots: 'index, follow';
    }
  | {
      kind: 'blog-index';
      status: 200;
      title: string;
      description: string;
      canonicalPath: '/blog';
      ogType: 'website';
      robots: 'index, follow';
    }
  | {
      kind: 'blog-post';
      status: 200;
      article: BlogArticle;
      title: string;
      description: string;
      canonicalPath: string;
      ogType: 'article';
      robots: 'index, follow';
    }
  | {
      kind: 'admin';
      status: 200;
      title: string;
      description: string;
      canonicalPath: null;
      ogType: 'website';
      robots: 'noindex, nofollow, noarchive';
    }
  | {
      kind: 'not-found';
      status: 404;
      title: string;
      description: string;
      canonicalPath: null;
      ogType: 'website';
      robots: 'noindex, nofollow';
    };

function clampTitle(primary: string, suffix: string): string {
  const full = `${primary} | ${suffix}`;
  if (full.length <= 63) return full;
  const shortSuffix = 'DeployOS';
  const candidate = `${primary} | ${shortSuffix}`;
  if (candidate.length <= 63) return candidate;
  const maxPrimary = 63 - shortSuffix.length - 3;
  const trimmed = primary.slice(0, maxPrimary).replace(/\s+\S*$/, '').trim();
  return `${trimmed || primary.slice(0, maxPrimary)} | ${shortSuffix}`;
}

function normalizeDescription(desc: string, fallbackTail: string): string {
  let out = desc.replace(/\s+/g, ' ').trim();
  if (out.length < 75) {
    out = `${out.replace(/\.$/, '')}. ${fallbackTail}`.trim();
  }
  if (out.length <= 160) return out;
  const sliced = out.slice(0, 157).replace(/\s+\S*$/, '').trim();
  return `${sliced}...`;
}

export function resolveSeoRoute(rawPathname: string): ResolvedRoute {
  const pathname = (rawPathname || '/').split('?')[0].split('#')[0] || '/';

  // 1. Canonical redirects (trailing slashes & known short aliases)
  if (pathname !== '/' && pathname.endsWith('/')) {
    const stripped = pathname.replace(/\/+$/, '') || '/';
    return { kind: 'redirect', status: 301, location: stripped };
  }

  if (pathname === '/docs') {
    return { kind: 'redirect', status: 301, location: '/docs/overview-positioning' };
  }

  if (pathname === '/docs/mcp') {
    return { kind: 'redirect', status: 301, location: '/docs/mcp-16-tool-reference' };
  }

  if (pathname === '/.well-known/llms.txt') {
    return { kind: 'redirect', status: 301, location: '/llms.txt' };
  }

  // 2. Private Admin Operations Console (strictly noindex)
  if (pathname === '/my-admin-deployos' || pathname.startsWith('/my-admin-deployos/')) {
    return {
      kind: 'admin',
      status: 200,
      title: 'DeployOS Operations Console | Private Admin',
      description:
        'Private DeployOS administrator console for whitelist approvals, client communications, and webhook settings.',
      canonicalPath: null,
      ogType: 'website',
      robots: 'noindex, nofollow, noarchive',
    };
  }

  // 3. Product Landing Page
  if (pathname === '/') {
    return {
      kind: 'home',
      status: 200,
      title: 'DeployOS | Self Hosted AI Native Deployment Platform',
      description:
        'Self hosted, AI native deployment and monitoring platform by Yassine CHOURAICHI. Ship apps on your VPS via Web, Windows Desktop, and a 16 tool MCP server.',
      canonicalPath: '/',
      ogType: 'website',
      robots: 'index, follow',
    };
  }

  // 4. Documentation Guides (/docs/:slug)
  if (pathname.startsWith('/docs/')) {
    const slug = pathname.slice('/docs/'.length);
    const doc = DOC_PAGES.find((d) => d.slug === slug);
    if (doc) {
      return {
        kind: 'doc',
        status: 200,
        doc,
        title: clampTitle(doc.title, 'DeployOS Docs'),
        description: normalizeDescription(
          doc.description,
          'Official DeployOS self hosted architecture and AI operations documentation.'
        ),
        canonicalPath: `/docs/${doc.slug}`,
        ogType: 'article',
        robots: 'index, follow',
      };
    }
    return {
      kind: 'not-found',
      status: 404,
      title: 'Documentation Guide Not Found | DeployOS',
      description:
        'The requested DeployOS documentation guide could not be found. Browse all 16 official guides and MCP tool references.',
      canonicalPath: null,
      ogType: 'website',
      robots: 'noindex, nofollow',
    };
  }

  // 5. Engineering Blog Index (/blog)
  if (pathname === '/blog') {
    return {
      kind: 'blog-index',
      status: 200,
      title: 'Engineering Blog | DeployOS Architecture & AI Ops',
      description:
        'Engineering deep dives by Yassine CHOURAICHI on MCP safety protocols, socketless Traefik + Cloudflare Tunnel, Tauri v2 desktop, and $10 VPS observability.',
      canonicalPath: '/blog',
      ogType: 'website',
      robots: 'index, follow',
    };
  }

  // 6. Engineering Blog Articles (/blog/:slug)
  if (pathname.startsWith('/blog/')) {
    const slug = pathname.slice('/blog/'.length);
    const article = BLOG_ARTICLES.find((a) => a.slug === slug);
    if (article) {
      return {
        kind: 'blog-post',
        status: 200,
        article,
        title: clampTitle(article.title, 'DeployOS Blog'),
        description: normalizeDescription(
          article.excerpt,
          `Engineering article by ${AUTHOR.name} on DeployOS.`
        ),
        canonicalPath: `/blog/${article.slug}`,
        ogType: 'article',
        robots: 'index, follow',
      };
    }
    return {
      kind: 'not-found',
      status: 404,
      title: 'Engineering Article Not Found | DeployOS',
      description:
        'The requested DeployOS engineering article could not be found. Explore our architecture, MCP safety, and self hosting articles.',
      canonicalPath: null,
      ogType: 'website',
      robots: 'noindex, nofollow',
    };
  }

  // 7. True HTTP 404 for all other unknown routes
  return {
    kind: 'not-found',
    status: 404,
    title: 'Page Not Found (404) | DeployOS Platform',
    description:
      'The requested page does not exist on DeployOS. Return to the DeployOS product overview, 16-guide documentation portal, or engineering blog.',
    canonicalPath: null,
    ogType: 'website',
    robots: 'noindex, nofollow',
  };
}
