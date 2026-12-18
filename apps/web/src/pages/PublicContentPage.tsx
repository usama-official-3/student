import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { getPublicPage } from '../content/publicPages';
import { setPageMeta } from '../lib/meta';

export function PublicContentPage({ path }: { path: string }) {
  const page = getPublicPage(path);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!page) return;
    setPageMeta({
      title: page.title,
      description: page.description,
      robots: page.robots ?? 'index,follow',
      canonicalPath: page.path,
    });
  }, [page]);

  if (!page) {
    return (
      <section className="panel">
        <h1>Page missing</h1>
        <p className="muted">Content registry has no entry for this path.</p>
      </section>
    );
  }

  return (
    <motion.div
      className="public-content section-stack"
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={reduce ? { duration: 0 } : { duration: 0.22, ease: 'easeOut' }}
      // Shared with prerender HTML (D5 Option B) — keep copy in publicPages.ts / prerender.mjs.
      dangerouslySetInnerHTML={{ __html: page.bodyHtml }}
    />
  );
}
