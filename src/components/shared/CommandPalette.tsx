import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Cpu, FileText, ArrowRight } from 'lucide-react';
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '../ui/command';
import { RISK_STYLES, searchDeployOS } from '../../utils/search';
import type { RiskLevel } from '../../data/deployos';
import { cn } from '../../lib/utils';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onOpenChange]);

  const results = searchDeployOS(query);
  const totalCount = results.docs.length + results.mcp.length + results.blog.length;

  const handleSelect = (href: string) => {
    onOpenChange(false);
    setQuery('');
    navigate(href);
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Search documentation, 16 MCP tools, or blog articles..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {totalCount === 0 && (
          <CommandEmpty>No matching documentation, MCP tools, or articles found.</CommandEmpty>
        )}

        {results.docs.length > 0 && (
          <CommandGroup heading={`Documentation (${results.docs.length})`}>
            {results.docs.slice(0, 6).map((item) => (
              <CommandItem
                key={item.id}
                value={item.id}
                onSelect={() => handleSelect(item.href)}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{item.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {results.mcp.length > 0 && (
          <CommandGroup heading={`MCP AI Tools (${results.mcp.length})`}>
            {results.mcp.slice(0, 6).map((item) => {
              const risk = item.badge as RiskLevel | undefined;
              const style = risk ? RISK_STYLES[risk] : undefined;
              return (
                <CommandItem
                  key={item.id}
                  value={item.id}
                  onSelect={() => handleSelect(item.href)}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Cpu className="h-4 w-4 text-sky-600 dark:text-sky-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-medium truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>
                  {style && (
                    <span
                      className={cn(
                        'rounded border px-1.5 py-0.5 text-[10px] font-mono font-medium shrink-0',
                        style.bg,
                        style.text,
                        style.border
                      )}
                    >
                      {style.label}
                    </span>
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}

        {results.blog.length > 0 && (
          <CommandGroup heading={`Engineering Blog (${results.blog.length})`}>
            {results.blog.map((item) => (
              <CommandItem
                key={item.id}
                value={item.id}
                onSelect={() => handleSelect(item.href)}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 text-slate-500 dark:text-slate-400 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{item.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
      <div className="flex items-center justify-between border-t border-slate-200 px-3.5 py-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>Navigate across Docs, 16 MCP Tools &amp; Blog</span>
        <span className="font-mono">ESC to close</span>
      </div>
    </CommandDialog>
  );
}
