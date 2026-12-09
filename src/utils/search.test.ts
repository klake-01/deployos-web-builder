import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AUTHOR,
  BLOG_ARTICLES,
  DOCKER_SERVICES,
  DOC_PAGES,
  MCP_TOOLS,
  POSTGRES_TABLES,
  SECURITY_LAYERS,
} from '../data/deployos';
import {
  estimateDocReadTime,
  filterBlogPosts,
  filterDocPagesByQuery,
  filterMcpTools,
  getAdjacentDocs,
  getDocBySlug,
  getDocHeadings,
  getReadNextPosts,
  searchDeployOS,
} from './search';

test('verified product counts match source of truth', () => {
  assert.equal(MCP_TOOLS.length, 16);
  assert.equal(DOCKER_SERVICES.length, 11);
  assert.equal(POSTGRES_TABLES.length, 20);
  assert.equal(SECURITY_LAYERS.length, 6);
  assert.equal(BLOG_ARTICLES.length, 4);
  assert.equal(AUTHOR.name, 'Yassine CHOURAICHI');
  assert.equal(AUTHOR.url, 'https://www.yassinechouraichi.com');
});

test('MCP tool filtering splits accurately across 4 groups and queries', () => {
  assert.equal(filterMcpTools(MCP_TOOLS, 'Shared').length, 4);
  assert.equal(filterMcpTools(MCP_TOOLS, 'Deploy').length, 4);
  assert.equal(filterMcpTools(MCP_TOOLS, 'Database').length, 4);
  assert.equal(filterMcpTools(MCP_TOOLS, 'Env/Ops').length, 4);

  const mutateResults = filterMcpTools(MCP_TOOLS, 'All', 'mutate_database');
  assert.equal(mutateResults.length, 1);
  assert.equal(mutateResults[0].risk, 'DESTRUCTIVE');
  assert.equal(mutateResults[0].confirmation, 'SHA-256 Two Step');
});

test('unified command palette search matches docs, MCP tools, and blog articles', () => {
  const res = searchDeployOS('SHA-256');
  assert.ok(res.docs.some((d) => d.href === '/docs/sha256-safety-protocol'));
  assert.ok(res.mcp.length >= 4);
  assert.ok(res.blog.some((b) => b.href.includes('safe-16-tool-mcp-server')));
});

test('blog category filter and read-next selection work deterministically', () => {
  const securityPosts = filterBlogPosts(BLOG_ARTICLES, 'Security');
  assert.equal(securityPosts.length, 1);
  assert.match(securityPosts[0].title, /Traefik v3\.6/);

  const nextPosts = getReadNextPosts(BLOG_ARTICLES, BLOG_ARTICLES[0].slug, 2);
  assert.equal(nextPosts.length, 2);
  assert.ok(nextPosts.every((p) => p.slug !== BLOG_ARTICLES[0].slug));
});

test('documentation navigation and TOC heading extraction work cleanly', () => {
  const first = getDocBySlug(undefined);
  assert.equal(first.slug, DOC_PAGES[0].slug);

  const mcpAlias = getDocBySlug('mcp');
  assert.equal(mcpAlias.slug, 'mcp-16-tool-reference');

  const adjFirst = getAdjacentDocs(first.slug);
  assert.equal(adjFirst.prev, null);
  assert.equal(adjFirst.next?.slug, DOC_PAGES[1].slug);

  const headings = getDocHeadings(getDocBySlug('quickstart'));
  assert.ok(headings.length >= 3);
  assert.equal(headings[0].id, 'prerequisites');

  const filtered = filterDocPagesByQuery(DOC_PAGES, 'Security');
  assert.ok(filtered.some((d) => d.slug === 'defense-in-depth'));
  assert.equal(filterDocPagesByQuery(DOC_PAGES, '').length, DOC_PAGES.length);

  const readTime = estimateDocReadTime(getDocBySlug('defense-in-depth'));
  assert.match(readTime, /^\d+ min read$/);
});

test('all docs, blog, and MCP prose content is free of em-dashes and en-dashes', () => {
  const allCopy: string[] = [
    ...MCP_TOOLS.map((t) => `${t.summary} ${t.confirmation}`),
    ...SECURITY_LAYERS.map((l) => `${l.title} ${l.mechanism} ${l.detail}`),
    ...DOC_PAGES.flatMap((d) => [
      d.section,
      d.title,
      d.kicker,
      d.description,
      ...d.blocks.flatMap((b) => [b.text ?? '', b.title ?? '', ...(b.items ?? [])]),
    ]),
    ...BLOG_ARTICLES.flatMap((a) => [
      a.title,
      a.excerpt,
      ...a.sections.flatMap((s) => [
        s.heading,
        ...s.paragraphs,
        s.callout?.title ?? '',
        s.callout?.body ?? '',
      ]),
    ]),
  ];

  for (const text of allCopy) {
    assert.equal(/[—–]/.test(text), false, `Found dash in copy: ${text}`);
  }
});
