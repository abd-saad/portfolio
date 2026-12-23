import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';
import { ROWS, writingService } from './helpers/writing.mjs';

const dependency = createRequire(import.meta.url);
const React = dependency('react');
const { renderToStaticMarkup } = dependency('react-dom/server');

const solution = (id, published_at, extra = {}) => ({ id, slug: id, title: id, excerpt: null, category: null, featured: false, published_at, updated_at: null, ...extra });
const post = (id, published_at, extra = {}) => ({ id, slug: id, title: id, excerpt: null, content: 'Body', featured: false, published_at, updated_at: null, categories: [], ...extra });
const off = type => ROWS.map(row => (row.section_type === type ? { ...row, enabled: false } : row));
const ids = entries => entries.map(entry => entry.id);

test('case studies and articles share one list, newest first, with undated ones last', async () => {
  const { entries } = await writingService({
    solutions: [solution('s-undated', null), solution('s-old', '2026-01-01T00:00:00Z')],
    posts: [post('p-new', '2026-03-01T00:00:00Z'), post('p-mid', '2026-02-01T00:00:00+05:00')],
  }).getWriting();
  assert.deepEqual(ids(entries), ['p-new', 'p-mid', 's-old', 's-undated']);
});

test('each entry keeps its own address and labels, and only articles have a reading time', async () => {
  const { entries } = await writingService({
    solutions: [solution('platform', '2026-02-01', { category: 'CI/CD' })],
    posts: [post('k8s & you', '2026-01-01', { categories: [{ id: 'c1', name: 'Kubernetes' }] })],
  }).getWriting();
  assert.deepEqual(entries.map(({ type, href, labels, minutes }) => ({ type, href, labels, minutes })), [
    { type: 'case-study', href: '/solutions/platform', labels: ['CI/CD'], minutes: undefined },
    { type: 'article', href: '/blog/k8s%20%26%20you', labels: ['Kubernetes'], minutes: 1 },
  ]);
});

test('entries that cannot be linked or named are left out', async () => {
  const { entries } = await writingService({
    solutions: [solution('a', null, { slug: null })], posts: [post('b', null, { title: null })],
  }).getWriting();
  assert.deepEqual(entries, []);
});

test('a type whose section is switched off is left out, with its topics', async () => {
  const content = { solutions: [solution('s', null)], posts: [post('p', null)], categories: [{ id: 'c1' }] };
  const both = await writingService(content).getWriting();
  assert.equal(both.categories.length, 1);
  const noBlog = await writingService({ ...content, rows: off('blog') }).getWriting();
  assert.deepEqual([ids(noBlog.entries), noBlog.categories], [['s'], []]);
  assert.deepEqual(ids((await writingService({ ...content, rows: off('solutions') }).getWriting()).entries), ['p']);
});

test('the homepage shows featured entries first, then the newest of the rest', async () => {
  const service = writingService({
    solutions: [solution('s-featured', '2025-01-01', { featured: true }), solution('s-plain', '2026-02-01')],
    posts: [post('p-newest', '2026-04-01'), post('p-old', '2024-01-01')],
  });
  assert.deepEqual(ids(await service.getHomepageWriting()), ['s-featured', 'p-newest', 's-plain']);
});

test('the two rows become one, placed at the earlier and titled by the blog row', async () => {
  const visible = async rows => (await writingService({ solutions: [solution('s', null)], posts: [post('p', null)], rows }).getVisibleHomepage())
    .map(section => `${section.section_type}:${section.title}:${section.enabled}`);
  assert.deepEqual(await visible(ROWS), ['hero:hero:true', 'writing:blog:true', 'certifications:certifications:true', 'contact:contact:true']);
  assert.deepEqual(await visible(off('blog')), ['hero:hero:true', 'writing:solutions:true', 'certifications:certifications:true', 'contact:contact:true']);
  assert.deepEqual(await visible(off('solutions')), ['hero:hero:true', 'certifications:certifications:true', 'writing:blog:true', 'contact:contact:true']);
  // Without either row there is no such section at all.
  assert.deepEqual(await visible([ROWS[0]]), ['hero:hero:true']);
});

test('the list labels each card, and topics lead back to the full list', () => {
  const { WritingList } = load('src/components/writing/WritingList.tsx', {
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
  });
  const entry = { excerpt: null, published_at: null, featured: false, labels: [] };
  const html = renderToStaticMarkup(React.createElement(WritingList, {
    entries: [
      { ...entry, type: 'case-study', id: '1', href: '/solutions/a', title: 'A' },
      { ...entry, type: 'article', id: '1', href: '/blog/b', title: 'B', minutes: 4 },
    ],
    categories: [{ id: 'c', name: 'SRE', slug: 'sre', count: 1 }],
  }));
  assert.match(html, /Case study[\s\S]*href="\/solutions\/a"[\s\S]*Article[\s\S]*4 min read[\s\S]*href="\/blog\/b"/);
  assert.equal(html.match(/min read/g).length, 1);
  assert.match(html, /href="\/writing"[^>]*>All/);
});

test('only the two old list addresses are redirected', async () => {
  const { default: config } = load('next.config.ts', { '@sentry/nextjs/config': { withSentryConfig: value => value } });
  assert.deepEqual(await config.redirects(), [
    { source: '/blog', destination: '/writing', permanent: true },
    { source: '/solutions', destination: '/writing', permanent: true },
  ]);
});
