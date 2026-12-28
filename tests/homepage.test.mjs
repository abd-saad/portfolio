import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';
import { ROWS, writingService } from './helpers/writing.mjs';
import { seoModules, structuredData } from './helpers/seo.mjs';

const dependency = createRequire(import.meta.url);
const React = dependency('react');
const { renderToStaticMarkup } = dependency('react-dom/server');

const CASE_STUDY = { id: 's1', slug: 'platform', title: 'Platform', featured: true, published_at: null, updated_at: null };

// Each section is drawn as "type:number", or "type:soon" for the placeholder.
async function homepageHtml(content) {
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
    '@/services': {
      getSkillCategoriesWithSkills: async () => [{ id: 1, skills: [{ id: 1, name: 'AWS' }] }],
      getCertifications: async () => [
        { name: 'CKA', provider: 'CNCF', credential_url: 'https://www.credly.com/', credential_id: 'abc-123' },
        { name: 'No id', provider: 'CNCF', credential_url: 'https://www.credly.com', credential_id: null },
      ],
      getExperiences: async () => { throw new Error('database unreachable'); },
    },
    '@/helper/credentialLink': load('src/helper/credentialLink.ts'),
    ...seoModules(),
  });
  return renderToStaticMarkup(await Home());
}
const sections = async content => (await homepageHtml(content)).match(/(?<=<p>)[^<]+/g);

test('with nothing published the writing section is announced once and takes no number', async () => {
  assert.deepEqual(await sections({}), ['Hero:-', 'writing:soon', 'Certification:1', 'Contact:2']);
});

test('one case study is enough to show the writing section, and numbers have no gap', async () => {
  assert.deepEqual(await sections({ solutions: [CASE_STUDY] }), ['Hero:-', 'Writing:1', 'Certification:2', 'Contact:3']);
});

test('with both rows switched off the section is announced even when content exists', async () => {
  const rows = ROWS.map(row => (['solutions', 'blog'].includes(row.section_type) ? { ...row, enabled: false } : row));
  assert.deepEqual(await sections({ solutions: [CASE_STUDY], rows }), ['Hero:-', 'writing:soon', 'Certification:1', 'Contact:2']);
});

test('the home page describes only the sections it shows', async () => {
  // The test rows show certifications but have no skills or experience section.
  const [profile] = structuredData(await homepageHtml({}));
  assert.equal(profile['@type'], 'ProfilePage');
  const [cka, noId] = profile.mainEntity.hasCredential;
  assert.equal(cka.url, 'https://www.credly.com/badges/abc-123');
  // Without an id there is only the issuer's address, which is not a link to this credential.
  assert.ok(!('url' in noId));
  assert.ok(!('knowsAbout' in profile.mainEntity));

  // With those sections on, skills are listed, and experience that cannot be
  // loaded does not break the page.
  const rows = [...ROWS, ...['skills', 'experience'].map((section_type, index) => ({ id: 10 + index, section_type, enabled: true, sequence: 10 + index }))];
  const [full] = structuredData(await homepageHtml({ rows }));
  assert.deepEqual(full.mainEntity.knowsAbout, ['AWS']);
  assert.ok(!('worksFor' in full.mainEntity));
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

// The hero and contact sections, drawn with their child components left out.
async function section(file, name, content) {
  const empty = () => null;
  const sections = load(file, {
    '@/components/ui': { ScrollButtons: empty, SocialLinks: empty, ContactForm: empty },
    '@/helper/sectionKicker': load('src/helper/sectionKicker.ts'),
  });
  return renderToStaticMarkup(await sections[name]({ content }));
}

test('the hero badge is the text stored with the section, and is left out when there is none', async () => {
  const hero = content => section('src/sections/HeroSection.tsx', 'HeroSection', { title: 'Name', subtitle: 'Role', ...content });
  assert.match(await hero({ badge: 'Open to platform roles' }), />Open to platform roles<\/div>/);
  for (const badge of [undefined, null, '', '   ']) {
    assert.doesNotMatch(await hero({ badge }), /Available|rounded-full border/, JSON.stringify(badge));
  }
});

test('the contact paragraph and badge are the text stored with the section, each left out when empty', async () => {
  const contact = content =>
    section('src/sections/ContactSection.tsx', 'ContactSection', { title: 'Talk', subtitle: 'Say hello', ...content });

  const html = await contact({ body: 'Write to me about <platforms>.', badge: 'Taking on projects' });
  assert.match(html, /<p class="mt-6[^"]*">Write to me about &lt;platforms&gt;\.<\/p>/);
  assert.match(html, />Taking on projects<\/div>/);

  const bare = await contact({ body: ' ', badge: null });
  assert.doesNotMatch(bare, /always interested|Available|class="mt-6|inline-flex/);
  assert.match(bare, /Say hello/);
});

test('structured data names only web profiles, and none when the list is empty', () => {
  const { profileLinks } = load('src/helper/profileLinks.ts');
  const links = [
    { href: 'https://github.com/abd-saad' },
    { href: 'mailto:someone@example.com' },
    { href: ' https://linkedin.com/in/someone ' },
    { href: 'https://github.com/abd-saad' },
    { href: 'javascript:alert(1)' },
    { href: 'not a link' },
  ];
  assert.deepEqual(profileLinks(links), ['https://github.com/abd-saad', 'https://linkedin.com/in/someone']);
  assert.deepEqual(profileLinks([]), []);
});
