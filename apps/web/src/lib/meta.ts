export type PageMetaInput = {
  title: string;
  description?: string;
  robots?: string;
  canonicalPath?: string;
  ogType?: string;
};

const SITE_ORIGIN = (
  import.meta.env.VITE_PUBLIC_SITE_URL ?? 'https://studentos.app'
).replace(/\/$/, '');

function ensureMeta(selector: string, attrs: Record<string, string>) {
  let tag = document.querySelector(selector) as HTMLMetaElement | null;
  if (!tag) {
    tag = document.createElement('meta');
    document.head.appendChild(tag);
  }
  for (const [key, value] of Object.entries(attrs)) {
    tag.setAttribute(key, value);
  }
  return tag;
}

function ensureLink(rel: string, href: string) {
  let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', rel);
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/** Client-side meta helper. Prerender also injects matching tags into static HTML (D5 Option B). */
export function setPageMeta(input: PageMetaInput) {
  document.title = input.title;

  if (input.description) {
    ensureMeta('meta[name="description"]', { name: 'description', content: input.description });
    ensureMeta('meta[property="og:description"]', {
      property: 'og:description',
      content: input.description,
    });
  }

  ensureMeta('meta[property="og:title"]', { property: 'og:title', content: input.title });
  ensureMeta('meta[property="og:type"]', {
    property: 'og:type',
    content: input.ogType ?? 'website',
  });
  ensureMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary' });

  if (input.robots) {
    ensureMeta('meta[name="robots"]', { name: 'robots', content: input.robots });
  }

  if (input.canonicalPath) {
    const href = `${SITE_ORIGIN}${input.canonicalPath === '/' ? '/' : input.canonicalPath}`;
    ensureLink('canonical', href);
    ensureMeta('meta[property="og:url"]', { property: 'og:url', content: href });
  }
}

export { SITE_ORIGIN };
