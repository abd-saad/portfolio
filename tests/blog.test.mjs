import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';
import { writingService } from './helpers/writing.mjs';

test('reading time rounds up at 200 words a minute and is never below one', () => {
  const { readingTime } = load('src/helper/readingTime.ts');
  const words = count => Array.from({ length: count }, () => 'word').join(' ');
  for (const empty of [null, undefined, '', '   \n ']) assert.equal(readingTime(empty), 1);
  assert.equal(readingTime(words(200)), 1);
  assert.equal(readingTime(words(201)), 2);
  assert.equal(readingTime(words(1000)), 5);
  // Any whitespace separates words, including line breaks in Markdown.
  assert.equal(readingTime(words(300).replaceAll(' ', '\n\n')), 2);
});

async function feed(posts, solutions = []) {
  const route = load('src/app/blog/feed.xml/route.ts', {
    '@/services/writing': writingService({ solutions, posts: posts.map(post => ({ categories: [], ...post })) }),
    '@/helper/escapeHtml': load('src/helper/escapeHtml.ts'),
    '@/lib/site': load('src/lib/site.ts'),
  });
  const response = await route.GET();
  return { response, xml: await response.text() };
}

test('feed lists published posts as RSS items with escaped text', async () => {
  const { response, xml } = await feed([
    { slug: 'k8s & you', title: 'Pods <b>&</b> "nodes"', excerpt: 'A < B', published_at: '2026-01-02T00:00:00Z' },
    { slug: 'no-date', title: 'Undated', excerpt: null, published_at: null },
    { slug: null, title: 'No slug' },
    { slug: 'no-title', title: null },
  ]);
  assert.equal(response.headers.get('content-type'), 'application/rss+xml; charset=utf-8');
  assert.match(xml, /^<\?xml version="1.0" encoding="UTF-8"\?>\n<rss version="2.0"/);
  assert.equal(xml.match(/<item>/g).length, 2, 'posts without a slug or title are left out');

  assert.match(xml, /<title>Pods &lt;b&gt;&amp;&lt;\/b&gt; &quot;nodes&quot;<\/title>/);
  assert.match(xml, /<link>https:\/\/abd-saad\.vercel\.app\/blog\/k8s%20%26%20you<\/link>/);
  assert.match(xml, /<pubDate>Fri, 02 Jan 2026 00:00:00 GMT<\/pubDate>/);
  assert.match(xml, /<description>A &lt; B<\/description>/);
  assert.match(xml, /<atom:link href="https:\/\/abd-saad\.vercel\.app\/blog\/feed\.xml" rel="self"/);

  // The undated post has an item but neither a date nor a description.
  const undated = xml.slice(xml.indexOf('<title>Undated'));
  assert.doesNotMatch(undated, /<pubDate>|<description>/);
  // No raw markup from a title survives outside the feed's own tags.
  assert.doesNotMatch(xml, /<b>/);
});

test('the feed also carries case studies, at their own address', async () => {
  const { xml } = await feed([], [{ slug: 'platform', title: 'Platform', published_at: '2026-01-02T00:00:00Z' }]);
  assert.match(xml, /<guid isPermaLink="true">https:\/\/abd-saad\.vercel\.app\/solutions\/platform<\/guid>/);
  assert.match(xml, /<title>Abdullah Saad \| Writing<\/title>\n    <link>https:\/\/abd-saad\.vercel\.app\/writing<\/link>/);
});

test('an empty blog still produces a valid, empty channel', async () => {
  const { xml } = await feed([]);
  assert.match(xml, /<channel>[\s\S]*<\/channel>\n<\/rss>\n$/);
  assert.doesNotMatch(xml, /<item>/);
});

test('every page advertises the feed next to its canonical URL', () => {
  const site = load('src/lib/site.ts');
  const expected = { canonical: '/solutions', types: { 'application/rss+xml': '/blog/feed.xml' } };
  assert.deepEqual(site.pageAlternates('/solutions'), expected);
  assert.deepEqual(site.pageMetadata({ title: 'Solutions', path: '/solutions' }).alternates, expected);
});
