import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_SITE_ORIGIN, resolveSeoRoute } from '../../utils/seoMeta';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function RouteSeoHead() {
  const { pathname } = useLocation();

  useEffect(() => {
    const resolved = resolveSeoRoute(pathname);
    if (resolved.kind === 'redirect') return;

    document.title = resolved.title;
    upsertMeta('name', 'description', resolved.description);
    upsertMeta('name', 'robots', resolved.robots);
    upsertMeta('property', 'og:title', resolved.title);
    upsertMeta('property', 'og:description', resolved.description);
    upsertMeta('property', 'og:type', resolved.ogType);
    upsertMeta('name', 'twitter:title', resolved.title);
    upsertMeta('name', 'twitter:description', resolved.description);

    const existingCanonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (resolved.canonicalPath !== null) {
      const canonicalHref =
        resolved.canonicalPath === '/'
          ? `${DEFAULT_SITE_ORIGIN}/`
          : `${DEFAULT_SITE_ORIGIN}${resolved.canonicalPath}`;
      if (existingCanonical) {
        existingCanonical.setAttribute('href', canonicalHref);
      } else {
        const link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        link.setAttribute('href', canonicalHref);
        document.head.appendChild(link);
      }
      upsertMeta('property', 'og:url', canonicalHref);
    } else if (existingCanonical) {
      existingCanonical.remove();
    }
  }, [pathname]);

  return null;
}
