import type { Metadata } from 'next';

export const SITE_URL = 'https://abd-saad.vercel.app';
export const SITE_NAME = 'Abdullah Saad';
export const JOB_TITLE = 'Senior DevOps Engineer';
export const SITE_TITLE = `${SITE_NAME} | ${JOB_TITLE}`;
export const SITE_DESCRIPTION =
  'Professional DevOps Engineer specializing in cloud infrastructure, automation solutions, and scalable system architecture.';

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
            modifiedTime: article.modifiedTime ?? undefined,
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
