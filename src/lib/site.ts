import type { Metadata } from 'next';

// The public address, without a trailing slash. Canonical URLs, the sitemap, the
// feed and structured data are all built from it, so moving to another domain
// means setting NEXT_PUBLIC_SITE_URL and nothing else.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://abd-saad.vercel.app').replace(/\/+$/, '');
export const SITE_NAME = 'Abdullah Saad';
export const JOB_TITLE = 'Senior DevOps Engineer';
export const SITE_TITLE = `${SITE_NAME} | ${JOB_TITLE}`;
export const SITE_DESCRIPTION =
  'Senior DevOps Engineer building cloud platforms on AWS and Kubernetes with Terraform and CI/CD. Architecture case studies and notes from production.';

/** The RSS feed of case studies and articles, served by src/app/blog/feed.xml/route.ts. */
export const BLOG_FEED_PATH = '/blog/feed.xml';

/**
 * Canonical URL of a page plus the link that lets feed readers find the blog
 * feed. Pages replace `alternates` as a whole, so both must be set together.
 */
export const pageAlternates = (path: string) => ({
  canonical: path,
  types: { 'application/rss+xml': BLOG_FEED_PATH },
});

/** The generated card served by src/app/og-image/route.tsx. */
export const DEFAULT_SHARE_IMAGE = {
  url: '/og-image',
  width: 1200,
  height: 630,
  alt: SITE_TITLE,
};

/**
 * When a page last changed: the later of its two dates. An edit made before
 * publishing leaves "updated" earlier than "published", and a page must never
 * claim to have been modified before it existed.
 */
export function modifiedDate(published?: string | null, updated?: string | null): string | undefined {
  if (!published || !updated) return updated ?? published ?? undefined;
  return Date.parse(updated) >= Date.parse(published) ? updated : published;
}

type SocialOptions = {
  title: string;
  description?: string;
  /** Path of the page, e.g. "/blog/my-post". Also used as its canonical URL. */
  path: string;
  /** Absolute URL of a page-specific image; the default card is used without one. */
  image?: string | null;
  article?: { publishedTime?: string | null; modifiedTime?: string | null };
};

/**
 * Canonical URL, feed link, plus Open Graph and Twitter card for one page.
 *
 * Next.js replaces nested metadata objects instead of merging them, so a page
 * that sets `openGraph` loses whatever the layout set. Building the complete
 * objects here keeps the site name and share image on every page.
 */
export function pageMetadata({ title, description, path, image, article }: SocialOptions): Pick<Metadata, 'alternates' | 'openGraph' | 'twitter'> {
  const images = image ? [{ url: image, alt: title }] : [DEFAULT_SHARE_IMAGE];

  return {
    alternates: pageAlternates(path),
    openGraph: {
      siteName: SITE_NAME,
      locale: 'en_US',
      title,
      description,
      url: path,
      images,
      ...(article
        ? {
            type: 'article' as const,
            authors: [SITE_NAME],
            publishedTime: article.publishedTime ?? undefined,
            modifiedTime: modifiedDate(article.publishedTime, article.modifiedTime),
          }
        : { type: 'website' as const }),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: images.map((item) => item.url),
    },
  };
}
