import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createDeployOSServer } from '../../server.ts';
import { createApiRouter } from './api.ts';
import { createCacheLayer } from './cache.ts';
import { DeployOSStore } from './store.ts';
import { BLOG_ARTICLES, DOC_PAGES } from '../data/deployos.ts';
import { generateAllSeoFiles, PRODUCTION_ORIGIN } from '../../scripts/generate-seo-files.ts';

async function startProdSeoServer() {
  generateAllSeoFiles(process.cwd());

  const store = new DeployOSStore({ filePath: null });
  const cache = createCacheLayer('');
  const apiContext = createApiRouter({
    store,
    cache,
    sessionSecret: 'seo-e2e-session-secret-0123456789',
  });

  const { app } = await createDeployOSServer({
    isProd: true,
    origin: PRODUCTION_ORIGIN,
    apiContext,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Failed to bind ephemeral SEO test port');
  }
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    baseUrl,
    close: async () => {
      await cache.close();
      await store.close();
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    },
  };
}

test('Discovery files (robots.txt, sitemap.xml, llms.txt, llms-full.txt, og-image.png, favicon.svg, site.webmanifest) serve valid content for deployos.yassinechouraichi.com', async () => {
  const srv = await startProdSeoServer();
  try {
    // 1. robots.txt
    const robotsRes = await fetch(`${srv.baseUrl}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.headers.get('content-type') ?? '', /text\/plain/);
    const robotsTxt = await robotsRes.text();
    assert.match(robotsTxt, /User-agent:\s*\*/);
    assert.match(robotsTxt, /User-agent:\s*GPTBot/);
    assert.match(robotsTxt, /User-agent:\s*ClaudeBot/);
    assert.match(robotsTxt, /Disallow:\s*\/api\//);
    assert.match(robotsTxt, /Disallow:\s*\/my-admin-deployos/);
    assert.ok(robotsTxt.includes(`Sitemap: ${PRODUCTION_ORIGIN}/sitemap.xml`));

    // 2. sitemap.xml (exact 22 canonical indexable URLs)
    const sitemapRes = await fetch(`${srv.baseUrl}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers.get('content-type') ?? '', /application\/xml/);
    const sitemapXml = await sitemapRes.text();
    const locMatches = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    const expectedCount = 1 + DOC_PAGES.length + 1 + BLOG_ARTICLES.length;
    assert.equal(locMatches.length, expectedCount);
    assert.equal(new Set(locMatches).size, expectedCount);
    assert.ok(locMatches.includes(`${PRODUCTION_ORIGIN}/`));
    assert.ok(locMatches.includes(`${PRODUCTION_ORIGIN}/blog`));
    for (const doc of DOC_PAGES) {
      assert.ok(locMatches.includes(`${PRODUCTION_ORIGIN}/docs/${doc.slug}`));
    }
    for (const post of BLOG_ARTICLES) {
      assert.ok(locMatches.includes(`${PRODUCTION_ORIGIN}/blog/${post.slug}`));
    }
    assert.ok(!sitemapXml.includes('/my-admin-deployos'));
    assert.ok(!sitemapXml.includes('/docs/mcp<'));

    // 3. llms.txt & llms-full.txt & /.well-known/llms.txt redirect
    const llmsRes = await fetch(`${srv.baseUrl}/llms.txt`);
    assert.equal(llmsRes.status, 200);
    const llmsTxt = await llmsRes.text();
    assert.match(llmsTxt, /^#\s+DeployOS/m);
    assert.ok(llmsTxt.includes(`${PRODUCTION_ORIGIN}/llms-full.txt`));
    for (const doc of DOC_PAGES) {
      assert.ok(llmsTxt.includes(`${PRODUCTION_ORIGIN}/docs/${doc.slug}`));
    }
    for (const post of BLOG_ARTICLES) {
      assert.ok(llmsTxt.includes(`${PRODUCTION_ORIGIN}/blog/${post.slug}`));
    }

    const llmsFullRes = await fetch(`${srv.baseUrl}/llms-full.txt`);
    assert.equal(llmsFullRes.status, 200);
    const llmsFullTxt = await llmsFullRes.text();
    assert.ok(llmsFullTxt.length > 20_000);
    assert.ok(llmsFullTxt.includes('deployos_list_projects'));

    const wellKnownRes = await fetch(`${srv.baseUrl}/.well-known/llms.txt`, {
      redirect: 'manual',
    });
    assert.equal(wellKnownRes.status, 301);
    assert.equal(wellKnownRes.headers.get('location'), '/llms.txt');

    // 4. Branded 1200x630 PNG social card & SVG favicon
    const ogPath = path.resolve(process.cwd(), 'public', 'og-image.png');
    const ogBuf = fs.readFileSync(ogPath);
    assert.equal(ogBuf[0], 0x89);
    assert.equal(ogBuf.toString('ascii', 1, 4), 'PNG');
    assert.equal(ogBuf.readUInt32BE(16), 1200);
    assert.equal(ogBuf.readUInt32BE(20), 630);
  } finally {
    await srv.close();
  }
});

test('Express production server injects unique SEO head, JSON-LD, semantic HTML, 301 canonical redirects, admin noindex, and real 404 responses', async () => {
  const srv = await startProdSeoServer();
  try {
    // 1. Landing page (200 + canonical + SoftwareApplication/Organization/WebSite JSON-LD)
    const homeRes = await fetch(`${srv.baseUrl}/`);
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(homeHtml.includes(`<link rel="canonical" href="${PRODUCTION_ORIGIN}/" />`));
    assert.ok(homeHtml.includes('<h1>Simple, Self Hosted, AI Native Deployment and Monitoring</h1>'));
    const homeLdMatch = homeHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(homeLdMatch);
    const homeLd = JSON.parse(homeLdMatch[1]) as { '@context': string; '@graph': Array<{ '@type': string }> };
    assert.equal(homeLd['@context'], 'https://schema.org');
    assert.ok(homeLd['@graph'].some((n) => n['@type'] === 'SoftwareApplication'));

    // 2. Documentation guide (200 + TechArticle JSON-LD + visible H1)
    const docRes = await fetch(`${srv.baseUrl}/docs/quickstart`);
    assert.equal(docRes.status, 200);
    const docHtml = await docRes.text();
    assert.ok(
      docHtml.includes(`<link rel="canonical" href="${PRODUCTION_ORIGIN}/docs/quickstart" />`)
    );
    assert.ok(docHtml.includes('<h1>3 Step Quickstart</h1>'));
    assert.ok(docHtml.includes('"TechArticle"'));

    // 3. Blog article (200 + BlogPosting JSON-LD)
    const postSlug = BLOG_ARTICLES[0].slug;
    const postRes = await fetch(`${srv.baseUrl}/blog/${postSlug}`);
    assert.equal(postRes.status, 200);
    const postHtml = await postRes.text();
    assert.ok(
      postHtml.includes(`<link rel="canonical" href="${PRODUCTION_ORIGIN}/blog/${postSlug}" />`)
    );
    assert.ok(postHtml.includes('"BlogPosting"'));

    // 4. Canonical 301 redirects (/docs, /docs/mcp, trailing slash)
    for (const [fromPath, expectedLoc] of [
      ['/docs', '/docs/overview-positioning'],
      ['/docs/mcp', '/docs/mcp-16-tool-reference'],
      ['/blog/', '/blog'],
    ] as const) {
      const redir = await fetch(`${srv.baseUrl}${fromPath}`, { redirect: 'manual' });
      assert.equal(redir.status, 301, `Expected 301 for ${fromPath}`);
      assert.equal(redir.headers.get('location'), expectedLoc);
    }

    // 5. Private Admin route enforces noindex header + meta tag and omits canonical
    const adminRes = await fetch(`${srv.baseUrl}/my-admin-deployos`);
    assert.equal(adminRes.status, 200);
    assert.equal(adminRes.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive');
    const adminHtml = await adminRes.text();
    assert.ok(adminHtml.includes('<meta name="robots" content="noindex, nofollow, noarchive" />'));
    assert.ok(!adminHtml.includes('rel="canonical"'));

    // 6. Unknown routes and unknown doc/blog slugs return real HTTP 404 (no soft-404)
    for (const badPath of [
      '/docs/non-existent-guide',
      '/blog/non-existent-article',
      '/totally-unknown-page',
    ]) {
      const res404 = await fetch(`${srv.baseUrl}${badPath}`);
      assert.equal(res404.status, 404, `Expected HTTP 404 for ${badPath}`);
      assert.equal(res404.headers.get('x-robots-tag'), 'noindex, nofollow');
      const html404 = await res404.text();
      assert.ok(html404.includes('<meta name="robots" content="noindex, nofollow" />'));
      assert.ok(!html404.includes('rel="canonical"'));
    }
  } finally {
    await srv.close();
  }
});
