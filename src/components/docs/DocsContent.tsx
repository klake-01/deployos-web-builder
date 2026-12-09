import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Database,
  Hash,
  Info,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DOC_PAGES,
  DOCKER_SERVICES,
  MCP_TOOLS,
  POSTGRES_TABLES,
  type DocBlock,
  type DocPage,
  type McpGroup,
} from '../../data/deployos';
import {
  RISK_STYLES,
  estimateDocReadTime,
  filterMcpTools,
  getAdjacentDocs,
} from '../../utils/search';
import { CodeBlock } from '../shared/CodeBlock';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import { cn } from '../../lib/utils';

interface DocsContentProps {
  doc: DocPage;
}

const MCP_GROUPS: ('All' | McpGroup)[] = ['All', 'Shared', 'Deploy', 'Database', 'Env/Ops'];

function CalloutBox({
  variant = 'note',
  title,
  text,
}: {
  variant?: 'note' | 'security' | 'proof';
  title?: string;
  text?: string;
}) {
  const styles = {
    note: {
      box: 'border-blue-200/80 bg-blue-50/45 dark:border-blue-900/50 dark:bg-blue-950/20',
      title: 'text-slate-950 dark:text-blue-100',
      icon: Info,
      iconColor: 'text-[#2563EB] dark:text-sky-400',
    },
    security: {
      box: 'border-amber-200/85 bg-amber-50/45 dark:border-amber-900/50 dark:bg-amber-950/20',
      title: 'text-slate-950 dark:text-amber-100',
      icon: ShieldCheck,
      iconColor: 'text-amber-700 dark:text-amber-400',
    },
    proof: {
      box: 'border-emerald-200/85 bg-emerald-50/45 dark:border-emerald-900/50 dark:bg-emerald-950/20',
      title: 'text-slate-950 dark:text-emerald-100',
      icon: CheckCircle2,
      iconColor: 'text-emerald-700 dark:text-emerald-400',
    },
  }[variant];

  const Icon = styles.icon;

  return (
    <div className={cn('rounded-xl border p-5', styles.box)}>
      <div className="flex items-start gap-3.5">
        <Icon className={cn('h-4 w-4 mt-0.5 shrink-0', styles.iconColor)} />
        <div className="space-y-1.5 min-w-0">
          {title && (
            <div className={cn('text-sm font-semibold leading-snug', styles.title)}>
              {title}
            </div>
          )}
          {text && (
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function InteractiveMcpTable() {
  const [group, setGroup] = useState<'All' | McpGroup>('All');
  const [query, setQuery] = useState('');
  const filtered = filterMcpTools(MCP_TOOLS, group, query);

  return (
    <div className="space-y-4">
      {/* Clean Filter & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Filter MCP tools by category"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-200/90 bg-[#F8FAFC] p-1 dark:border-slate-800 dark:bg-slate-900/70"
        >
          {MCP_GROUPS.map((item) => {
            const active = group === item;
            const count =
              item === 'All'
                ? MCP_TOOLS.length
                : MCP_TOOLS.filter((t) => t.group === item).length;
            return (
              <button
                key={item}
                type="button"
                onClick={() => setGroup(item)}
                aria-pressed={active}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0',
                  active
                    ? 'bg-white text-slate-950 shadow-2xs dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-100'
                )}
              >
                {item}{' '}
                <span className="font-mono text-[11px] opacity-60 tabular-nums">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-52">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tools..."
            aria-label="Search MCP tools"
            className="h-8.5 w-full rounded-lg border border-slate-200/90 bg-white pl-8 pr-7 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-100 dark:focus:border-sky-400"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear tool search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-8 text-center dark:border-slate-800 dark:bg-[#0D1322]">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No MCP tools match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setGroup('All');
              setQuery('');
            }}
            className="mt-3 text-xs font-medium text-[#2563EB] hover:underline dark:text-sky-400 cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="px-3.5 py-2.5">Tool</TableHead>
              <TableHead className="px-3.5 py-2.5">Scope</TableHead>
              <TableHead className="px-3.5 py-2.5">Risk</TableHead>
              <TableHead className="px-3.5 py-2.5">Confirmation</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((tool) => {
              const risk = RISK_STYLES[tool.risk];
              return (
                <TableRow key={tool.name}>
                  <TableCell className="px-3.5 py-3">
                    <div className="font-mono text-xs font-semibold text-slate-950 dark:text-white">
                      {tool.name}
                    </div>
                    <div className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {tool.summary}
                    </div>
                  </TableCell>
                  <TableCell className="px-3.5 py-3 whitespace-nowrap">
                    <div className="font-mono text-xs text-slate-700 dark:text-slate-300">
                      {tool.scope}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">
                      {tool.group}
                    </div>
                  </TableCell>
                  <TableCell className="px-3.5 py-3">
                    <span
                      className={cn(
                        'inline-flex rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap',
                        risk.bg,
                        risk.text,
                        risk.border
                      )}
                    >
                      {risk.label}
                    </span>
                  </TableCell>
                  <TableCell className="px-3.5 py-3 font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {tool.confirmation}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

export function DocsContent({ doc }: DocsContentProps) {
  const { prev, next } = getAdjacentDocs(doc.slug);
  const [copiedHeadingId, setCopiedHeadingId] = useState<string | null>(null);

  const pageIndex = Math.max(
    1,
    DOC_PAGES.findIndex((p) => p.slug === doc.slug) + 1
  );
  const readTime = estimateDocReadTime(doc);

  const handleCopyHeadingAnchor = async (id: string) => {
    const url = `${window.location.origin}${window.location.pathname}#${id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback ignored
    }
    setCopiedHeadingId(id);
    toast.success('Section link copied');
    window.setTimeout(() => setCopiedHeadingId(null), 1600);
  };

  const renderBlock = (block: DocBlock, idx: number) => {
    switch (block.type) {
      case 'paragraph':
        return (
          <p
            key={idx}
            className="text-[15px] sm:text-[15.5px] leading-[1.8] text-slate-600 dark:text-slate-300"
          >
            {block.text}
          </p>
        );

      case 'heading': {
        const Tag = block.level === 3 ? 'h3' : 'h2';
        const isCopied = block.id && copiedHeadingId === block.id;
        return (
          <Tag
            key={idx}
            id={block.id}
            className={cn(
              'group scroll-mt-24 flex items-center gap-2 font-semibold tracking-[-0.02em] text-slate-950 dark:text-white',
              block.level === 3
                ? 'pt-1.5 text-lg'
                : 'pt-5 text-xl sm:text-[22px] border-t border-slate-200/75 dark:border-slate-800/75'
            )}
          >
            <span>{block.text}</span>
            {block.id && (
              <button
                type="button"
                onClick={() => handleCopyHeadingAnchor(block.id!)}
                aria-label={`Copy link to ${block.text}`}
                className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-300 opacity-0 transition-all hover:bg-slate-100 hover:text-[#2563EB] group-hover:opacity-100 focus-visible:opacity-100 dark:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-sky-400 cursor-pointer"
              >
                {isCopied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Hash className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </Tag>
        );
      }

      case 'code':
        return (
          <CodeBlock
            key={idx}
            code={block.code ?? ''}
            filename={block.filename}
            language={block.language}
          />
        );

      case 'callout':
        return (
          <CalloutBox
            key={idx}
            variant={block.variant}
            title={block.title}
            text={block.text}
          />
        );

      case 'list':
        return (
          <ul
            key={idx}
            className="space-y-3 rounded-xl border border-slate-200/75 bg-[#F8FAFC]/60 p-5 dark:border-slate-800/75 dark:bg-[#0D1322]/50"
          >
            {(block.items ?? []).map((item) => {
              const colonIdx = item.indexOf(':');
              const hasLead = colonIdx > 0 && colonIdx < 48;
              return (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[14.5px] leading-relaxed text-slate-600 dark:text-slate-300"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 rounded-full bg-[#2563EB] dark:bg-sky-400 shrink-0"
                  />
                  <span>
                    {hasLead ? (
                      <>
                        <strong className="font-semibold text-slate-900 dark:text-slate-100">
                          {item.slice(0, colonIdx + 1)}
                        </strong>
                        {item.slice(colonIdx + 1)}
                      </>
                    ) : (
                      item
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        );

      case 'mcp-table':
        return <InteractiveMcpTable key={idx} />;

      case 'docker-table':
        return (
          <Table key={idx}>
            <TableHeader>
              <TableRow>
                <TableHead className="px-3.5 py-2.5">Service</TableHead>
                <TableHead className="px-3.5 py-2.5">Runtime</TableHead>
                <TableHead className="px-3.5 py-2.5">CPU Cap</TableHead>
                <TableHead className="px-3.5 py-2.5">RAM Cap</TableHead>
                <TableHead className="px-3.5 py-2.5">Hardening &amp; Role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {DOCKER_SERVICES.map((svc) => (
                <TableRow key={svc.name}>
                  <TableCell className="px-3.5 py-3 font-mono text-xs font-semibold text-slate-950 dark:text-white whitespace-nowrap">
                    {svc.name}
                  </TableCell>
                  <TableCell className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {svc.runtime}
                  </TableCell>
                  <TableCell className="px-3.5 py-3 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {svc.cpuLimit}
                  </TableCell>
                  <TableCell className="px-3.5 py-3 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                    {svc.ramLimit}
                  </TableCell>
                  <TableCell className="px-3.5 py-3 text-xs text-slate-600 dark:text-slate-400">
                    <div>{svc.purpose}</div>
                    <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-500">
                      {svc.hardening}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'postgres-tables':
        return (
          <div key={idx} className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {POSTGRES_TABLES.map((tbl, i) => (
              <div
                key={tbl}
                className="flex items-center gap-2 rounded-lg border border-slate-200/85 bg-[#F8FAFC] px-3 py-2.5 font-mono text-xs text-slate-800 dark:border-slate-800 dark:bg-[#0D1322] dark:text-slate-200"
              >
                <Database className="h-3.5 w-3.5 text-[#2563EB] dark:text-sky-400 shrink-0" />
                <span className="truncate tabular-nums" title={tbl}>
                  {String(i + 1).padStart(2, '0')}. {tbl}
                </span>
              </div>
            ))}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <article className="mx-auto w-full max-w-[740px] pb-4">
      {/* Top Meta Row: Breadcrumb + Quiet Reading Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <nav
          aria-label="Documentation breadcrumb"
          className="flex items-center gap-1.5 min-w-0"
        >
          <Link
            to="/docs/overview-positioning"
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Docs
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
          <span className="whitespace-nowrap shrink-0">{doc.section}</span>
          <ChevronRight className="h-3.5 w-3.5 text-slate-300 dark:text-slate-700 shrink-0" />
          <span className="font-medium text-slate-900 dark:text-slate-200 truncate">
            {doc.title}
          </span>
        </nav>

        <div className="flex items-center gap-2 font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap shrink-0">
          <span>{readTime}</span>
          <span aria-hidden="true">·</span>
          <span>
            {pageIndex} / {DOC_PAGES.length}
          </span>
        </div>
      </div>

      {/* Article Header */}
      <header className="mt-4 pb-5 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="text-xs font-medium text-[#2563EB] dark:text-sky-400">
          {doc.kicker}
        </div>
        <h1 className="mt-2 text-3xl sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.12] text-slate-950 dark:text-white">
          {doc.title}
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {doc.description}
        </p>
      </header>

      {/* Prose & Reference Blocks */}
      <div className="mt-6 space-y-4">
        {doc.blocks.map((block, idx) => renderBlock(block, idx))}
      </div>

      {/* Symmetric Previous / Next Navigation Cards */}
      <nav
        aria-label="Documentation pagination"
        className="mt-9 pt-6 border-t border-slate-200/80 dark:border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-4 items-stretch"
      >
        {prev ? (
          <Link
            to={`/docs/${prev.slug}`}
            className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 transition-colors hover:border-[#2563EB]/50 hover:bg-[#F8FAFC]/70 dark:border-slate-800 dark:bg-[#0D1322] dark:hover:border-sky-400/50"
          >
            <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 shrink-0" />
              <span>Previous</span>
            </div>
            <div className="mt-2.5">
              <div className="text-[11px] text-slate-400">{prev.section}</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-950 group-hover:text-[#2563EB] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                {prev.title}
              </div>
            </div>
          </Link>
        ) : (
          <div className="hidden sm:block" aria-hidden="true" />
        )}

        {next ? (
          <Link
            to={`/docs/${next.slug}`}
            className="group flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 text-right transition-colors hover:border-[#2563EB]/50 hover:bg-[#F8FAFC]/70 dark:border-slate-800 dark:bg-[#0D1322] dark:hover:border-sky-400/50"
          >
            <div className="flex items-center justify-end gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              <span>Next</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 shrink-0" />
            </div>
            <div className="mt-2.5">
              <div className="text-[11px] text-slate-400">{next.section}</div>
              <div className="mt-0.5 text-sm font-semibold text-slate-950 group-hover:text-[#2563EB] dark:text-white dark:group-hover:text-sky-400 transition-colors">
                {next.title}
              </div>
            </div>
          </Link>
        ) : (
          <div className="hidden sm:block" aria-hidden="true" />
        )}
      </nav>
    </article>
  );
}
