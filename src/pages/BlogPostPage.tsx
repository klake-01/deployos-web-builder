import { useParams } from 'react-router-dom';
import { BLOG_ARTICLES } from '../data/deployos';
import { BlogArticleView } from '../components/blog/BlogArticle';
import { NotFoundPage } from './NotFoundPage';

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const article = BLOG_ARTICLES.find((a) => a.slug === slug);

  if (!article) {
    return <NotFoundPage />;
  }

  return (
    <main>
      <BlogArticleView article={article} />
    </main>
  );
}
