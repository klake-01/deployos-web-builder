import { useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../lib/utils';

interface CodeBlockProps {
  code: string;
  filename?: string;
  language?: string;
  className?: string;
}

function highlightLine(line: string, language?: string) {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#') || trimmed.startsWith('//')) {
    return <span className="text-slate-500">{line}</span>;
  }

  if (language === 'json') {
    const match = line.match(/^(\s*)"([^"]+)":(.*)$/);
    if (match) {
      return (
        <>
          <span>{match[1]}</span>
          <span className="text-sky-400">"{match[2]}"</span>
          <span className="text-slate-400">:</span>
          <span className="text-emerald-300">{match[3]}</span>
        </>
      );
    }
  }

  if (language === 'yaml') {
    const match = line.match(/^(\s*)([\w-]+):(.*)$/);
    if (match) {
      return (
        <>
          <span>{match[1]}</span>
          <span className="text-sky-400">{match[2]}</span>
          <span className="text-slate-400">:</span>
          <span className="text-emerald-300">{match[3]}</span>
        </>
      );
    }
  }

  if (language === 'bash' || language === 'sh') {
    const tokens = line.split(/(\s+)/);
    return tokens.map((tok, i) => {
      if (i === 0 && ['git', 'node', 'docker', 'claude', 'echo'].includes(tok)) {
        return (
          <span key={i} className="text-sky-400 font-medium">
            {tok}
          </span>
        );
      }
      if (tok.startsWith('--') || tok.startsWith('-')) {
        return (
          <span key={i} className="text-indigo-300">
            {tok}
          </span>
        );
      }
      if (tok.startsWith('"') || tok.startsWith("'") || tok.startsWith('https://')) {
        return (
          <span key={i} className="text-emerald-300">
            {tok}
          </span>
        );
      }
      return <span key={i}>{tok}</span>;
    });
  }

  return line;
}

export function CodeBlock({ code, filename, language = 'bash', className }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Fallback for restricted clipboard environments
    }
    setCopied(true);
    toast.success('Copied to clipboard');
    window.setTimeout(() => setCopied(false), 1800);
  };

  const lines = code.split('\n');

  return (
    <div
      className={cn(
        'overflow-hidden rounded-xl border border-[#1E293B] bg-[#0B1120] text-slate-100',
        className
      )}
    >
      <div className="flex items-center justify-between border-b border-[#1E293B] px-4 py-2.5 bg-[#0E1629]">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-400 min-w-0">
          <Terminal className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span className="truncate">{filename ?? language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${filename ?? 'code snippet'}`}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-slate-800/70 px-2.5 py-1 text-[11px] font-mono text-slate-300 transition-colors hover:bg-slate-700 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4">
        <pre className="text-[13px] leading-relaxed font-mono text-slate-200">
          <code>
            {lines.map((line, idx) => (
              <div key={idx} className="min-h-[1.35rem]">
                {highlightLine(line, language)}
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
