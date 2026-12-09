import { useEffect } from 'react';
import { BlogIndex } from '../components/blog/BlogIndex';

export function BlogPage() {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  return (
    <main>
      <BlogIndex />
    </main>
  );
}
