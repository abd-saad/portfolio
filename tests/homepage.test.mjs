import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';
import { ROWS, writingService } from './helpers/writing.mjs';

const dependency = createRequire(import.meta.url);
const React = dependency('react');
const { renderToStaticMarkup } = dependency('react-dom/server');

const CASE_STUDY = { id: 's1', slug: 'platform', title: 'Platform', featured: true, published_at: null, updated_at: null };

// Each section is drawn as "type:number", or "type:soon" for the placeholder.
async function homepage(content) {
  const marker = type => function Marker({ index }) {
    return React.createElement('p', null, `${type}:${index ?? '-'}`);
  };
  const names = ['Hero', 'Skills', 'Contact', 'Experience', 'Project', 'Certification', 'Writing'];
  const { default: Home } = load('src/app/page.tsx', {
    '@/sections': {
      ...Object.fromEntries(names.map(name => [`${name}Section`, marker(name)])),
      ComingSoonSection: ({ content }) => React.createElement('p', null, `${content.section_type}:soon`),
    },
    '@/services/writing': writingService(content),
    '@/lib/site': load('src/lib/site.ts'),
  });
  return renderToStaticMarkup(await Home()).match(/(?<=<p>)[^<]+/g);
}

test('with nothing published the writing section is announced once and takes no number', async () => {
  assert.deepEqual(await homepage({}), ['Hero:-', 'writing:soon', 'Certification:1', 'Contact:2']);
});

test('one case study is enough to show the writing section, and numbers have no gap', async () => {
  assert.deepEqual(await homepage({ solutions: [CASE_STUDY] }), ['Hero:-', 'Writing:1', 'Certification:2', 'Contact:3']);
});

test('with both rows switched off the section is announced even when content exists', async () => {
  const rows = ROWS.map(row => (['solutions', 'blog'].includes(row.section_type) ? { ...row, enabled: false } : row));
  assert.deepEqual(await homepage({ solutions: [CASE_STUDY], rows }), ['Hero:-', 'writing:soon', 'Certification:1', 'Contact:2']);
});

test('the menu has one writing item, current on the list, case study and article pages', async () => {
  const menu = async (content, pathname = '/') => {
    const { Navigation } = load('src/components/shared/Navigation.tsx', {
      'next/navigation': { usePathname: () => pathname },
      'next/link': ({ href, children, title, 'aria-current': current }) =>
        React.createElement('a', { href, title, 'aria-current': current }, children),
    });
    return renderToStaticMarkup(React.createElement(Navigation, { sections: await writingService(content).getVisibleHomepage() }));
  };
  assert.match(await menu({}), /href="\/#writing" title="Coming soon"/);

  const html = await menu({ solutions: [CASE_STUDY] });
  assert.match(html, /<a href="\/writing">Writing<\/a>/);
  assert.doesNotMatch(html, /Blog|Solutions|aria-current/);

  for (const path of ['/writing', '/solutions/platform', '/blog/post', '/blog/category/sre']) {
    assert.match(await menu({ solutions: [CASE_STUDY] }, path), /href="\/writing" aria-current="page"/, path);
  }
});

test('the sitemap lists the writing page once it has content, and no old list page', async () => {
  const urls = async (solutions, posts = []) => {
    const { default: sitemap } = load('src/app/sitemap.ts', {
      '@/services/writing': writingService({ solutions, posts, categories: posts.length ? [{ slug: 'sre' }] : [] }),
      '@/lib/site': load('src/lib/site.ts'),
    });
    return (await sitemap()).map(entry => entry.url.replace('https://abd-saad.vercel.app', '') || '/');
  };
  assert.deepEqual(await urls([]), ['/']);
  assert.deepEqual(await urls([CASE_STUDY]), ['/', '/writing', '/solutions/platform']);
  const article = { id: 'p1', slug: 'one', title: 'One', content: '', categories: [], published_at: '2026-01-01', updated_at: null };
  assert.deepEqual(await urls([CASE_STUDY], [article]), ['/', '/writing', '/blog/category/sre', '/blog/one', '/solutions/platform']);
});
