import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, FileText } from 'lucide-react';
import { Button } from '../components/ui/button';

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[68vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold tracking-wide text-[#2563EB] dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-sky-300">
        <span>HTTP 404</span>
        <span aria-hidden="true">·</span>
        <span>Route Not Found</span>
      </div>

      <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
        Page Not Found
      </h1>

      <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base">
        The requested URL does not exist on DeployOS. Explore the product overview, browse all 16
        official self-hosting and MCP documentation guides, or read our engineering blog.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild variant="brand" size="lg">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Product Overview</span>
          </Link>
        </Button>

        <Button asChild variant="secondaryOrbit" size="lg">
          <Link to="/docs/overview-positioning">
            <BookOpen className="h-4 w-4 text-[#2563EB] dark:text-sky-400" />
            <span>Documentation Portal</span>
          </Link>
        </Button>

        <Button asChild variant="outline" size="lg">
          <Link to="/blog">
            <FileText className="h-4 w-4" />
            <span>Engineering Blog</span>
          </Link>
        </Button>
      </div>
    </main>
  );
}
