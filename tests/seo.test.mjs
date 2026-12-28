import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

const site = load('src/lib/site.ts');
const { PERSON_ID, WEBSITE_ID, articleNode, breadcrumbs, profilePage, serializeJsonLd, siteGraph } = load('src/lib/structuredData.ts', { '@/lib/site': site });
const { SITE_URL, modifiedDate, pageMetadata } = site;

const EARLY = '2026-09-25T14:33:00+00:00';
const LATE = '2026-09-25T14:33:04+00:00';

test('a page was last modified at the later of its two dates', () => {
  assert.equal(modifiedDate(LATE, EARLY), LATE);
  assert.equal(modifiedDate(EARLY, LATE), LATE);
  assert.equal(modifiedDate(EARLY, null), EARLY);
  assert.equal(modifiedDate(null, LATE), LATE);
  assert.equal(modifiedDate(null, undefined), undefined);
});

test('the share metadata never dates an edit before the publication', () => {
  const { openGraph } = pageMetadata({ title: 'T', path: '/blog/t', article: { publishedTime: LATE, modifiedTime: EARLY } });
  assert.equal(openGraph.modifiedTime, LATE);
});

test('the site address can be moved with one setting and has no trailing slash', () => {
  const before = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = 'https://example.dev/';
  try {
    assert.equal(load('src/lib/site.ts').SITE_URL, 'https://example.dev');
  } finally {
    if (before === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = before;
  }
});

test('structured data cannot close its own script tag', () => {
  const data = { headline: 'Why </script><script>alert(1)</script> matters' };
  const text = serializeJsonLd(data);
  assert.ok(!text.includes('<'));
  assert.deepEqual(JSON.parse(text), data);
});

test('an article points to the one author and is never modified before it is published', () => {
  const article = articleNode({ type: 'TechArticle', title: 'Platform', path: '/solutions/platform', published: LATE, updated: EARLY, keywords: ['AWS'], section: null, description: null });
  assert.deepEqual(article.author, { '@id': PERSON_ID });
  assert.deepEqual(article.isPartOf, { '@id': WEBSITE_ID });
  assert.equal(article.url, `${SITE_URL}/solutions/platform`);
  assert.equal(article.datePublished, LATE);
  assert.equal(article.dateModified, LATE);
  // Values that are missing are left out, not published as null.
  assert.ok(!('articleSection' in article) && !('description' in article) && !('wordCount' in article));
});

test('the site graph defines the person and the site that articles point to', () => {
  const graph = siteGraph(['https://github.com/someone'])['@graph'];
  assert.deepEqual(graph.map((node) => node['@id']), [WEBSITE_ID, PERSON_ID]);
  assert.deepEqual(graph[1].sameAs, ['https://github.com/someone']);
  assert.ok(!('sameAs' in siteGraph()['@graph'][1]));
});

test('the profile lists each skill once and leaves out what is not known', () => {
  const { mainEntity } = profilePage({
    skills: ['AWS', ' AWS ', '', 'Terraform'],
    certifications: [{ name: 'CKA', provider: 'CNCF', url: null }],
    currentRole: { title: 'Senior DevOps Engineer', company: 'Acme' },
  });
  assert.deepEqual(mainEntity.knowsAbout, ['AWS', 'Terraform']);
  assert.deepEqual(mainEntity.worksFor, { '@type': 'Organization', name: 'Acme' });
  assert.ok(!('url' in mainEntity.hasCredential[0]));
  assert.equal(mainEntity.hasCredential[0].recognizedBy.name, 'CNCF');

  const empty = profilePage().mainEntity;
  assert.ok(!('knowsAbout' in empty) && !('worksFor' in empty) && !('hasCredential' in empty));
});

test('breadcrumbs are numbered from 1 and use full addresses', () => {
  const { itemListElement } = breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Writing', path: '/writing' }]);
  assert.deepEqual(itemListElement.map(({ position, item }) => ({ position, item })), [
    { position: 1, item: SITE_URL },
    { position: 2, item: `${SITE_URL}/writing` },
  ]);
});
