import { getWriting } from '@/services/writing';
import { escapeHtml } from '@/helper/escapeHtml';
import { BLOG_FEED_PATH, SITE_NAME, SITE_URL } from '@/lib/site';

const FEED_DESCRIPTION =
  'Architecture case studies and technical notes on cloud infrastructure, Kubernetes, databases, observability, SRE, and production engineering.';

// XML reserves the same five characters as HTML, so the HTML escaper is safe here.
const text = (value: string) => escapeHtml(value);

// The RSS feed of published case studies and articles, newest first. It reads the
// same list as /writing, so publishing either updates both together.
export async function GET() {
  const { entries } = await getWriting();

  const items = entries.map((entry) => {
    const url = `${SITE_URL}${entry.href}`;
    return [
      '    <item>',
      `      <title>${text(entry.title)}</title>`,
      `      <link>${text(url)}</link>`,
      `      <guid isPermaLink="true">${text(url)}</guid>`,
      entry.published_at ? `      <pubDate>${new Date(entry.published_at).toUTCString()}</pubDate>` : null,
      entry.excerpt ? `      <description>${text(entry.excerpt)}</description>` : null,
      '    </item>',
    ]
      .filter(Boolean)
      .join('\n');
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${text(`${SITE_NAME} | Writing`)}</title>`,
    `    <link>${SITE_URL}/writing</link>`,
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
