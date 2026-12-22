import { getBlogPosts } from '@/services';
import { escapeHtml } from '@/helper/escapeHtml';
import { BLOG_FEED_PATH, SITE_NAME, SITE_URL } from '@/lib/site';

const FEED_DESCRIPTION =
  'Technical notes and lessons on cloud infrastructure, Kubernetes, databases, observability, SRE, and production engineering.';

// XML reserves the same five characters as HTML, so the HTML escaper is safe here.
const text = (value: string) => escapeHtml(value);

// Built once and served from cache like the sitemap, instead of running on
// every request. It is rebuilt hourly and whenever the `blog` tag is cleared.
export const dynamic = 'force-static';
export const revalidate = 3600;

// The RSS feed of published articles, newest first. It reads the same cached
// list as the blog page, so publishing a post updates both together.
export async function GET() {
  const posts = await getBlogPosts();

  const items = posts
    .filter((post) => post.slug && post.title)
    .map((post) => {
      const url = `${SITE_URL}/blog/${encodeURIComponent(post.slug!)}`;
      return [
        '    <item>',
        `      <title>${text(post.title!)}</title>`,
        `      <link>${text(url)}</link>`,
        `      <guid isPermaLink="true">${text(url)}</guid>`,
        post.published_at ? `      <pubDate>${new Date(post.published_at).toUTCString()}</pubDate>` : null,
        post.excerpt ? `      <description>${text(post.excerpt)}</description>` : null,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${text(`${SITE_NAME} | Blog`)}</title>`,
    `    <link>${SITE_URL}/blog</link>`,
    `    <description>${text(FEED_DESCRIPTION)}</description>`,
    '    <language>en-us</language>',
    `    <atom:link href="${SITE_URL}${BLOG_FEED_PATH}" rel="self" type="application/rss+xml" />`,
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
