import {
  AUTHOR,
  BLOG_ARTICLES,
  DOCKER_SERVICES,
  DOC_PAGES,
  MCP_TOOLS,
  PROOF_METRICS,
  type BlogArticle,
  type DocBlock,
  type DocPage,
} from '../data/deployos.ts';
import {
  DEFAULT_SITE_ORIGIN,
  resolveSeoRoute,
  type ResolvedRoute,
} from '../utils/seoMeta.ts';

const BLOG_ISO_DATE: Record<string, string> = {
  'safe-16-tool-mcp-server-sha256-two-step-confirmation': '2026-12-04',
  'zero-open-inbound-ports-socketless-traefik-cloudflare-tunnel': '2026-11-26',
  'native-windows-control-center-tauri-v2-rust': '2026-11-12',
  'full-stack-observability-10-dollar-vps-resource-budgeting': '2026-10-18',
};

export function resolvePublicOrigin(envUrl?: string): string {
  const candidate = (envUrl || process.env.SITE_URL || process.env.APP_URL || '')
    .trim()
    .replace(/\/+$/, '');
  if (candidate.startsWith('https://') && !candidate.includes('localhost')) {
    return candidate;
  }
  return DEFAULT_SITE_ORIGIN;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function buildJsonLd(route: ResolvedRoute, origin: string): Record<string, unknown> | null {
  const ogImage = `${origin}/og-image.png`;
  const orgNode = {
    '@type': 'Organization',
    '@id': `${origin}/#organization`,
    name: 'DeployOS',
    url: `${origin}/`,
    logo: `${origin}/favicon.svg`,
    sameAs: [AUTHOR.url],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'technical support',
      url: `${origin}/#request-access`,
    },
    founder: {
      '@type': 'Person',
      name: AUTHOR.name,
      url: AUTHOR.url,
    },
  };

  if (route.kind === 'home') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        orgNode,
        {
          '@type': 'WebSite',
          '@id': `${origin}/#website`,
          name: 'DeployOS',
          url: `${origin}/`,
          publisher: { '@id': `${origin}/#organization` },
        },
        {
          '@type': 'SoftwareApplication',
          name: 'DeployOS',
          applicationCategory: 'DeveloperApplication',
          operatingSystem: 'Linux, Windows',
          url: `${origin}/`,
          image: ogImage,
          description: route.description,
          author: {
            '@type': 'Person',
            name: AUTHOR.name,
            url: AUTHOR.url,
          },
        },
      ],
    };
  }

  if (route.kind === 'doc') {
    const docUrl = `${origin}/docs/${route.doc.slug}`;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'DeployOS', item: `${origin}/` },
            {
              '@type': 'ListItem',
              position: 2,
              name: 'Documentation',
              item: `${origin}/docs/overview-positioning`,
            },
            { '@type': 'ListItem', position: 3, name: route.doc.title, item: docUrl },
          ],
        },
        {
          '@type': 'TechArticle',
          headline: route.doc.title,
          description: route.description,
          image: ogImage,
          datePublished: '2026-11-15',
          dateModified: '2026-12-08',
          mainEntityOfPage: docUrl,
          author: {
            '@type': 'Person',
            name: AUTHOR.name,
            url: AUTHOR.url,
          },
          publisher: orgNode,
        },
      ],
    };
  }

  if (route.kind === 'blog-index') {
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'DeployOS', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Engineering Blog', item: `${origin}/blog` },
          ],
        },
        {
          '@type': 'ItemList',
          name: 'DeployOS Engineering Blog Articles',
          itemListElement: BLOG_ARTICLES.map((post, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: post.title,
            url: `${origin}/blog/${post.slug}`,
          })),
        },
      ],
    };
  }

  if (route.kind === 'blog-post') {
    const postUrl = `${origin}/blog/${route.article.slug}`;
    const isoDate = BLOG_ISO_DATE[route.article.slug] || '2026-11-20';
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'DeployOS', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Engineering Blog', item: `${origin}/blog` },
            { '@type': 'ListItem', position: 3, name: route.article.title, item: postUrl },
          ],
        },
        {
          '@type': 'BlogPosting',
          headline: route.article.title,
          description: route.description,
          image: ogImage,
          datePublished: isoDate,
          dateModified: isoDate,
          mainEntityOfPage: postUrl,
          author: {
            '@type': 'Person',
            name: route.article.author.name,
            url: route.article.author.url,
          },
          publisher: orgNode,
        },
      ],
    };
  }

  return null;
}

function renderNavShell(): string {
  return [
    '<header>',
    '  <nav aria-label="Primary">',
    '    <a href="/">DeployOS</a>',
    '    <a href="/docs/overview-positioning">Documentation</a>',
    '    <a href="/blog">Engineering Blog</a>',
    `    <a href="${escapeHtml(AUTHOR.url)}">${escapeHtml(AUTHOR.name)}</a>`,
    '  </nav>',
    '</header>',
  ].join('\n');
}

function renderDocBlockHtml(block: DocBlock): string {
  if (block.type === 'heading') {
    const tag = block.level === 3 ? 'h3' : 'h2';
    return `<${tag}>${escapeHtml(block.text ?? '')}</${tag}>`;
  }
  if (block.type === 'paragraph') {
    return `<p>${escapeHtml(block.text ?? '')}</p>`;
  }
  if (block.type === 'list') {
    const items = (block.items ?? []).map((i) => `<li>${escapeHtml(i)}</li>`).join('');
    return `<ul>${items}</ul>`;
  }
  if (block.type === 'callout') {
    return `<aside><p><strong>${escapeHtml(block.title ?? 'Note')}:</strong> ${escapeHtml(block.text ?? '')}</p></aside>`;
  }
  if (block.type === 'code') {
    return `<pre><code>${escapeHtml(block.code ?? '')}</code></pre>`;
  }
  if (block.type === 'mcp-table') {
    const items = MCP_TOOLS.map(
      (t) =>
        `<li><code>${escapeHtml(t.name)}</code> (${escapeHtml(t.group)} / ${escapeHtml(t.risk)}): ${escapeHtml(t.summary)}</li>`
    ).join('');
    return `<ul>${items}</ul>`;
  }
  if (block.type === 'docker-table') {
    const items = DOCKER_SERVICES.map(
      (s) =>
        `<li><code>${escapeHtml(s.name)}</code> (${escapeHtml(s.runtime)}): ${escapeHtml(s.purpose)}</li>`
    ).join('');
    return `<ul>${items}</ul>`;
  }
  return '';
}

function renderDocSemanticHtml(doc: DocPage): string {
  const docLinks = DOC_PAGES.map(
    (d) => `<li><a href="/docs/${escapeHtml(d.slug)}">${escapeHtml(d.title)}</a></li>`
  ).join('');

  return [
    renderNavShell(),
    '<main>',
    '  <nav aria-label="Breadcrumb">',
    '    <a href="/">DeployOS</a> / <a href="/docs/overview-positioning">Documentation</a> / ',
    `    <span>${escapeHtml(doc.title)}</span>`,
    '  </nav>',
    '  <article>',
    `    <p>${escapeHtml(doc.section)}</p>`,
    `    <h1>${escapeHtml(doc.title)}</h1>`,
    `    <p>${escapeHtml(doc.description)}</p>`,
    ...doc.blocks.map(renderDocBlockHtml).filter(Boolean),
    '  </article>',
    '  <nav aria-label="All Documentation Guides">',
    '    <h2>DeployOS Documentation Guides</h2>',
    `    <ul>${docLinks}</ul>`,
    '  </nav>',
    '</main>',
  ].join('\n');
}

function renderBlogIndexSemanticHtml(): string {
  const cards = BLOG_ARTICLES.map(
    (post) =>
      `<li><article><h2><a href="/blog/${escapeHtml(post.slug)}">${escapeHtml(post.title)}</a></h2><p>${escapeHtml(post.category)} · ${escapeHtml(post.date)} · ${escapeHtml(post.readTime)}</p><p>${escapeHtml(post.excerpt)}</p></article></li>`
  ).join('');

  return [
    renderNavShell(),
    '<main>',
    '  <nav aria-label="Breadcrumb"><a href="/">DeployOS</a> / <span>Engineering Blog</span></nav>',
    '  <h1>DeployOS Engineering Blog</h1>',
    '  <p>Architecture deep dives on safe MCP AI agent tooling, zero open inbound port VPS networking, Tauri v2 Rust desktop apps, and $10 VPS observability.</p>',
    `  <ul>${cards}</ul>`,
    '</main>',
  ].join('\n');
}

function renderBlogPostSemanticHtml(article: BlogArticle): string {
  const sections = article.sections
    .map((s) => {
      const paras = s.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
      const code = s.code ? `<pre><code>${escapeHtml(s.code.content)}</code></pre>` : '';
      return `<section><h2>${escapeHtml(s.heading)}</h2>${paras}${code}</section>`;
    })
    .join('');

  const moreLinks = BLOG_ARTICLES.filter((b) => b.slug !== article.slug)
    .map((b) => `<li><a href="/blog/${escapeHtml(b.slug)}">${escapeHtml(b.title)}</a></li>`)
    .join('');

  return [
    renderNavShell(),
    '<main>',
    '  <nav aria-label="Breadcrumb">',
    '    <a href="/">DeployOS</a> / <a href="/blog">Engineering Blog</a> / ',
    `    <span>${escapeHtml(article.title)}</span>`,
    '  </nav>',
    '  <article>',
    `    <h1>${escapeHtml(article.title)}</h1>`,
    `    <p>By ${escapeHtml(article.author.name)} · ${escapeHtml(article.date)} · ${escapeHtml(article.readTime)}</p>`,
    `    <p>${escapeHtml(article.excerpt)}</p>`,
    sections,
    '  </article>',
    '  <aside><h2>More Engineering Articles</h2>',
    `    <ul>${moreLinks}</ul>`,
    '  </aside>',
    '</main>',
  ].join('\n');
}

function renderHomeSemanticHtml(): string {
  const metrics = PROOF_METRICS.map(
    (m) => `<li><strong>${m.value}${escapeHtml(m.suffix)} ${escapeHtml(m.label)}:</strong> ${escapeHtml(m.detail)}</li>`
  ).join('');
  const topDocs = DOC_PAGES.slice(0, 8)
    .map((d) => `<li><a href="/docs/${escapeHtml(d.slug)}">${escapeHtml(d.title)}</a></li>`)
    .join('');
  const posts = BLOG_ARTICLES.map(
    (p) => `<li><a href="/blog/${escapeHtml(p.slug)}">${escapeHtml(p.title)}</a></li>`
  ).join('');

  return [
    renderNavShell(),
    '<main>',
    '  <section>',
    '    <h1>Simple, Self Hosted, AI Native Deployment and Monitoring</h1>',
    `    <p>DeployOS is a self-hosted deployment and observability control plane created by ${escapeHtml(AUTHOR.name)}. Ship zero-downtime blue-green releases on your own Linux VPS via the Web Control Plane, native Windows Desktop app, and a 16-tool MCP server with SHA-256 two-step human confirmation.</p>`,
    `    <ul>${metrics}</ul>`,
    '  </section>',
    '  <section>',
    '    <h2>Technical Documentation Portal</h2>',
    `    <ul>${topDocs}</ul>`,
    '  </section>',
    '  <section>',
    '    <h2>Engineering Blog</h2>',
    `    <ul>${posts}</ul>`,
    '  </section>',
    '</main>',
  ].join('\n');
}

function renderSemanticBody(route: ResolvedRoute): string {
  switch (route.kind) {
    case 'home':
      return renderHomeSemanticHtml();
    case 'doc':
      return renderDocSemanticHtml(route.doc);
    case 'blog-index':
      return renderBlogIndexSemanticHtml();
    case 'blog-post':
      return renderBlogPostSemanticHtml(route.article);
    case 'admin':
      return '<main><h1>DeployOS Operations Console</h1><p>Administrator authentication required.</p></main>';
    case 'not-found':
      return [
        renderNavShell(),
        '<main>',
        '  <h1>Page Not Found (404)</h1>',
        '  <p>The requested page does not exist on DeployOS. Return to the <a href="/">product overview</a>, <a href="/docs/overview-positioning">documentation portal</a>, or <a href="/blog">engineering blog</a>.</p>',
        '</main>',
      ].join('\n');
    default:
      return '';
  }
}

export interface RenderedSeoResponse {
  kind: ResolvedRoute['kind'];
  status: 200 | 301 | 404;
  redirectLocation?: string;
  headers: Record<string, string>;
  html?: string;
}

export function renderSeoHtmlResponse(
  rawPathname: string,
  templateHtml: string,
  origin = resolvePublicOrigin()
): RenderedSeoResponse {
  const route = resolveSeoRoute(rawPathname);

  if (route.kind === 'redirect') {
    return {
      kind: 'redirect',
      status: 301,
      redirectLocation: route.location,
      headers: {
        'Cache-Control': 'public, max-age=3600',
      },
    };
  }

  const canonicalUrl =
    route.canonicalPath !== null
      ? route.canonicalPath === '/'
        ? `${origin}/`
        : `${origin}${route.canonicalPath}`
      : null;
  const ogImage = `${origin}/og-image.png`;
  const jsonLd = buildJsonLd(route, origin);

  const headTags: string[] = [
    `<title>${escapeHtml(route.title)}</title>`,
    `<meta name="description" content="${escapeHtml(route.description)}" />`,
    `<meta name="robots" content="${escapeHtml(route.robots)}" />`,
    `<meta name="author" content="${escapeHtml(AUTHOR.name)}" />`,
    ...(canonicalUrl ? [`<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`] : []),
    `<meta property="og:site_name" content="DeployOS" />`,
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`,
    `<meta property="og:type" content="${route.ogType}" />`,
    ...(canonicalUrl ? [`<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`] : []),
    `<meta property="og:image" content="${escapeHtml(ogImage)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="DeployOS - Self Hosted AI Native Deployment & Monitoring" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(route.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(route.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`,
    ...(jsonLd ? [`<script type="application/ld+json">${safeJsonLd(jsonLd)}</script>`] : []),
  ];

  const headBlock = headTags.map((line) => `    ${line}`).join('\n');
  let html = templateHtml;

  if (html.includes('<!--SEO_HEAD_START-->') && html.includes('<!--SEO_HEAD_END-->')) {
    html = html.replace(
      /<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/,
      `<!--SEO_HEAD_START-->\n${headBlock}\n    <!--SEO_HEAD_END-->`
    );
  } else {
    html = html.replace('</head>', `${headBlock}\n  </head>`);
  }

  const semanticBody = renderSemanticBody(route);
  html = html.replace('<div id="root"></div>', `<div id="root">${semanticBody}</div>`);

  const headers: Record<string, string> = {
    'Content-Type': 'text/html; charset=utf-8',
  };

  if (route.kind === 'admin') {
    headers['X-Robots-Tag'] = 'noindex, nofollow, noarchive';
    headers['Cache-Control'] = 'no-store';
  } else if (route.kind === 'not-found') {
    headers['X-Robots-Tag'] = 'noindex, nofollow';
    headers['Cache-Control'] = 'no-cache';
  } else {
    headers['Cache-Control'] = 'public, max-age=0, must-revalidate';
  }

  return {
    kind: route.kind,
    status: route.status,
    headers,
    html,
  };
}
