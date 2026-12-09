import {
  BLOG_ARTICLES,
  DOC_PAGES,
  MCP_TOOLS,
  type BlogArticle,
  type BlogCategory,
  type DocPage,
  type McpGroup,
  type McpTool,
  type RiskLevel,
} from '../data/deployos';

export interface SearchResultItem {
  id: string;
  kind: 'doc' | 'mcp' | 'blog';
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
}

export function filterMcpTools(
  tools: McpTool[],
  group: 'All' | McpGroup,
  query = ''
): McpTool[] {
  const normalized = query.trim().toLowerCase();
  return tools.filter((tool) => {
    const groupMatch = group === 'All' || tool.group === group;
    if (!groupMatch) return false;
    if (!normalized) return true;
    return (
      tool.name.toLowerCase().includes(normalized) ||
      tool.scope.toLowerCase().includes(normalized) ||
      tool.risk.toLowerCase().includes(normalized) ||
      tool.summary.toLowerCase().includes(normalized) ||
      tool.confirmation.toLowerCase().includes(normalized)
    );
  });
}

export function filterBlogPosts(
  posts: BlogArticle[],
  category: 'All' | BlogCategory
): BlogArticle[] {
  if (category === 'All') return posts;
  return posts.filter((post) => post.category === category);
}

export function getReadNextPosts(
  posts: BlogArticle[],
  currentSlug: string,
  limit = 2
): BlogArticle[] {
  const current = posts.find((p) => p.slug === currentSlug);
  const others = posts.filter((p) => p.slug !== currentSlug);
  if (!current) return others.slice(0, limit);
  const sorted = [...others].sort((a, b) => {
    const aSame = a.category === current.category ? 0 : 1;
    const bSame = b.category === current.category ? 0 : 1;
    return aSame - bSame;
  });
  return sorted.slice(0, limit);
}

export function getDocBySlug(slug?: string): DocPage {
  if (!slug) return DOC_PAGES[0];
  const resolvedSlug = slug === 'mcp' ? 'mcp-16-tool-reference' : slug;
  return DOC_PAGES.find((doc) => doc.slug === resolvedSlug) ?? DOC_PAGES[0];
}

export function getAdjacentDocs(slug: string): {
  prev: DocPage | null;
  next: DocPage | null;
} {
  const idx = DOC_PAGES.findIndex((doc) => doc.slug === slug);
  if (idx === -1) return { prev: null, next: DOC_PAGES[1] ?? null };
  return {
    prev: idx > 0 ? DOC_PAGES[idx - 1] : null,
    next: idx < DOC_PAGES.length - 1 ? DOC_PAGES[idx + 1] : null,
  };
}

export function getDocHeadings(doc: DocPage): { id: string; text: string; level: 2 | 3 }[] {
  return doc.blocks
    .filter((b): b is Required<Pick<typeof b, 'id' | 'text' | 'level'>> & typeof b =>
      b.type === 'heading' && Boolean(b.id) && Boolean(b.text)
    )
    .map((b) => ({
      id: b.id,
      text: b.text,
      level: b.level ?? 2,
    }));
}

export function filterDocPagesByQuery(pages: DocPage[], query: string): DocPage[] {
  const q = query.trim().toLowerCase();
  if (!q) return pages;
  return pages.filter((doc) => {
    const blockText = doc.blocks
      .map((b) => `${b.text ?? ''} ${b.title ?? ''} ${(b.items ?? []).join(' ')}`)
      .join(' ')
      .toLowerCase();
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.section.toLowerCase().includes(q) ||
      doc.description.toLowerCase().includes(q) ||
      blockText.includes(q)
    );
  });
}

export function estimateDocReadTime(doc: DocPage): string {
  const words = [
    doc.title,
    doc.description,
    ...doc.blocks.flatMap((b) => [b.text ?? '', b.title ?? '', ...(b.items ?? [])]),
  ]
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 180));
  return `${minutes} min read`;
}

export function searchDeployOS(query: string): {
  docs: SearchResultItem[];
  mcp: SearchResultItem[];
  blog: SearchResultItem[];
} {
  const q = query.trim().toLowerCase();

  const docs: SearchResultItem[] = DOC_PAGES.filter((doc) => {
    if (!q) return true;
    const blockText = doc.blocks
      .map((b) => `${b.text ?? ''} ${b.title ?? ''} ${(b.items ?? []).join(' ')}`)
      .join(' ')
      .toLowerCase();
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.section.toLowerCase().includes(q) ||
      doc.description.toLowerCase().includes(q) ||
      blockText.includes(q)
    );
  }).map((doc) => ({
    id: `doc-${doc.slug}`,
    kind: 'doc',
    title: doc.title,
    subtitle: `${doc.section} · ${doc.description}`,
    href: `/docs/${doc.slug}`,
    badge: doc.section,
  }));

  const mcp: SearchResultItem[] = filterMcpTools(MCP_TOOLS, 'All', q).map((tool) => ({
    id: `mcp-${tool.name}`,
    kind: 'mcp',
    title: tool.name,
    subtitle: `${tool.scope} · ${tool.summary}`,
    href: `/docs/mcp-16-tool-reference`,
    badge: tool.risk,
  }));

  const blog: SearchResultItem[] = BLOG_ARTICLES.filter((post) => {
    if (!q) return true;
    const bodyText = post.sections
      .map((s) => `${s.heading} ${s.paragraphs.join(' ')}`)
      .join(' ')
      .toLowerCase();
    return (
      post.title.toLowerCase().includes(q) ||
      post.category.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q) ||
      bodyText.includes(q)
    );
  }).map((post) => ({
    id: `blog-${post.slug}`,
    kind: 'blog',
    title: post.title,
    subtitle: `${post.category} · ${post.readTime}`,
    href: `/blog/${post.slug}`,
    badge: post.category,
  }));

  return { docs, mcp, blog };
}

export const RISK_STYLES: Record<
  RiskLevel,
  { bg: string; text: string; border: string; label: string }
> = {
  READ: {
    bg: 'bg-[#ECFDF5] dark:bg-emerald-950/60',
    text: 'text-[#047857] dark:text-emerald-300',
    border: 'border-emerald-200/80 dark:border-emerald-800/60',
    label: 'READ',
  },
  DEPLOY: {
    bg: 'bg-[#EFF6FF] dark:bg-blue-950/60',
    text: 'text-[#1D4ED8] dark:text-blue-300',
    border: 'border-blue-200/80 dark:border-blue-800/60',
    label: 'DEPLOY',
  },
  WRITE: {
    bg: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
    text: 'text-[#4338CA] dark:text-indigo-300',
    border: 'border-indigo-200/80 dark:border-indigo-800/60',
    label: 'WRITE',
  },
  SENSITIVE: {
    bg: 'bg-[#FFFBEB] dark:bg-amber-950/60',
    text: 'text-[#B45309] dark:text-amber-300',
    border: 'border-amber-200/80 dark:border-amber-800/60',
    label: 'SENSITIVE',
  },
  DESTRUCTIVE: {
    bg: 'bg-[#FFF1F2] dark:bg-rose-950/60',
    text: 'text-[#BE123C] dark:text-rose-300',
    border: 'border-rose-200/80 dark:border-rose-800/60',
    label: 'DESTRUCTIVE',
  },
};
