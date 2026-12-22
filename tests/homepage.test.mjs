import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

const dependency = createRequire(import.meta.url);
const React = dependency('react');
const { renderToStaticMarkup } = dependency('react-dom/server');

const SECTIONS = ['hero', 'certifications', 'blog', 'contact'].map((section_type, index) => ({
  id: index + 1, section_type, title: section_type, enabled: true, sequence: index + 1,
}));

function homepageService(posts, sections = SECTIONS) {
  return load('src/services/homepage.ts', {
    'next/cache': { unstable_cache: fn => fn },
    '@/lib/supabase/public': {
      createPublicClient: () => ({
        from: () => ({ select: () => ({ order: async () => ({ data: sections, error: null }) }) }),
      }),
    },
    './blog': { getLatestBlogPosts: async () => posts },
  });
}

// Each section is drawn as "type:number", or "type:soon" for the placeholder.
async function homepage(posts) {
  const marker = type => function Marker({ index }) {
    return React.createElement('p', null, `${type}:${index ?? '-'}`);
  };
  const names = ['Hero', 'Skills', 'Contact', 'Experience', 'Project', 'Certification', 'Solutions', 'Blog'];
  const { default: Home } = load('src/app/page.tsx', {
    '@/sections': {
      ...Object.fromEntries(names.map(name => [`${name}Section`, marker(name)])),
      ComingSoonSection: ({ content }) => React.createElement('p', null, `${content.section_type}:soon`),
    },
    '@/services/homepage': homepageService(posts),
    '@/lib/site': load('src/lib/site.ts'),
  });
  return renderToStaticMarkup(await Home()).match(/(?<=<p>)[^<]+/g);
}

test('while there are no articles the blog section is announced and takes no number', async () => {
  assert.deepEqual(await homepage([]), ['Hero:-', 'Certification:1', 'blog:soon', 'Contact:2']);
});

test('with an article the blog section is shown and numbered', async () => {
  assert.deepEqual(await homepage([{ id: 'p1' }]), ['Hero:-', 'Certification:1', 'Blog:2', 'Contact:3']);
});

test('only the blog section depends on articles, and a section switched off stays off', async () => {
  const enabled = async (posts, sections) =>
    (await homepageService(posts, sections).getVisibleHomepage()).map(section => section.enabled);
  assert.deepEqual(await enabled([]), [true, true, false, true]);
  const off = SECTIONS.map(section => ({ ...section, enabled: false }));
  assert.deepEqual(await enabled([{ id: 'p1' }], off), [false, false, false, false]);
});

test('the menu points at the homepage block while the blog is empty, and at its page afterwards', async () => {
  const { Navigation } = load('src/components/shared/Navigation.tsx', {
    'next/navigation': { usePathname: () => '/' },
    'next/link': ({ href, children, title }) => React.createElement('a', { href, title }, children),
  });
  const menu = async posts => renderToStaticMarkup(
    React.createElement(Navigation, { sections: await homepageService(posts).getVisibleHomepage() }),
  );
  assert.match(await menu([]), /href="\/#blog" title="Coming soon"/);
  assert.match(await menu([{ id: 'p1' }]), /href="\/blog"/);
});

test('the sitemap lists the blog only once it has an article', async () => {
  const urls = async posts => {
    const { default: sitemap } = load('src/app/sitemap.ts', {
      '@/services': { getBlogIndex: async () => ({ posts, categories: [] }), getSolutions: async () => [] },
      '@/services/homepage': { isHomepageSectionEnabled: async () => true },
      '@/lib/site': load('src/lib/site.ts'),
    });
    return (await sitemap()).map(entry => entry.url.replace('https://abd-saad.vercel.app', '') || '/');
  };
  assert.deepEqual(await urls([]), ['/', '/solutions']);
  assert.deepEqual(await urls([{ slug: 'one', updated_at: null, published_at: null }]), ['/', '/blog', '/solutions', '/blog/one']);
});
