import { useParams } from 'react-router-dom';
import { DOC_PAGES } from '../data/deployos';
import { getDocBySlug } from '../utils/search';
import { DocsLayout } from '../components/docs/DocsLayout';
import { NotFoundPage } from './NotFoundPage';

export function DocsPage() {
  const { slug } = useParams<{ slug?: string }>();

  if (slug) {
    const resolvedSlug = slug === 'mcp' ? 'mcp-16-tool-reference' : slug;
    const exists = DOC_PAGES.some((doc) => doc.slug === resolvedSlug);
    if (!exists) {
      return <NotFoundPage />;
    }
  }

  const activeDoc = getDocBySlug(slug);

  return (
    <main>
      <DocsLayout activeDoc={activeDoc} />
    </main>
  );
}
