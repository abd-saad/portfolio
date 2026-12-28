import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';
import { seoModules, structuredData } from './helpers/seo.mjs';

const dependency = createRequire(import.meta.url);
const React = dependency('react');
const { renderToStaticMarkup } = dependency('react-dom/server');

const params = Promise.resolve({ slug: 'platform' });
const solution = {
  id: 's1', slug: 'platform', title: 'Platform', excerpt: 'An excerpt', category: 'CI/CD',
  cover_image_url: null, architecture_image_url: null, github_url: null, demo_url: null,
  published_at: '2026-01-02T00:00:00Z', updated_at: '2026-02-03T00:00:00Z', technologies: [],
  sections: [
    { id: 1, section_type: 'markdown', title: 'Problem', content: 'Text', data: {} },
    { id: 2, section_type: 'excalidraw', title: 'Architecture', content: '', data: {} },
  ],
};

function solutionPage(value) {
  return load('src/app/solutions/[slug]/page.tsx', {
    'next/navigation': {
      notFound: () => { throw new Error('NOT_FOUND'); },
      redirect: () => { throw new Error('REDIRECT'); },
    },
    '@/services': { getSolutionBySlug: async () => value, getSolutions: async () => (value ? [value] : []) },
    '@/services/homepage': { isHomepageSectionEnabled: async () => true },
    '@/helper/slugify': load('src/helper/slugify.ts'),
    '@/components/ui/ContentsList': load('src/components/ui/ContentsList.tsx'),
    '@/helper/storageUrl': load('src/helper/storageUrl.ts'),
    ...seoModules(),
    '@/lib/staticParams': load('src/lib/staticParams.ts'),
    '@/components/solutions/SolutionSectionContent': { SolutionSectionContent: () => 'content' },
  });
}

const render = async value => renderToStaticMarkup(await solutionPage(value).default({ params }));

test('a case study shows its section titles without the internal block types', async () => {
  const html = await render(solution);
  assert.match(html, />Problem</);
  assert.match(html, />Architecture</);
  assert.doesNotMatch(html, /markdown|excalidraw/i);
});

const withTitles = titles => ({
  ...solution,
  sections: titles.map((title, id) => ({ id, section_type: 'markdown', title, content: 'Text', data: {} })),
});

test('a case study lists its sections, and repeated titles lead to different places', async () => {
  const html = await render(withTitles(['Problem', 'Architecture', 'Architecture']));
  const contents = html.match(/<nav aria-label="Contents"[\s\S]*?<\/nav>/)[0];
  const targets = [...contents.matchAll(/href="#([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(targets, ['problem', 'architecture', 'architecture-2']);
  for (const id of targets) assert.equal(html.split(` id="${id}"`).length, 2, `${id} exists once`);

  // Too short to need a list.
  assert.doesNotMatch(await render(withTitles(['One', 'Two'])), /aria-label="Contents"/);
});

test('case study structured data stays valid JSON even with markup in the title', async () => {
  const title = 'Closing </script><b>tags</b>';
  const html = await render({ ...solution, title, technologies: [{ id: 't1', name: 'Jenkins' }] });
  const [data, trail] = structuredData(html);
  assert.equal(trail['@type'], 'BreadcrumbList');
  assert.equal(data.articleSection, 'CI/CD');
  assert.equal(data['@type'], 'TechArticle');
  assert.equal(data.headline, title);
  assert.equal(data.url, 'https://abd-saad.vercel.app/solutions/platform');
  assert.equal(data.datePublished, '2026-01-02T00:00:00Z');
  assert.deepEqual(data.keywords, ['Jenkins']);
  assert.equal(html.match(/<script/g).length, 2);
});

test('a case study is shared with its own image, or a card with its title', async () => {
  const image = async value => (await solutionPage(value).generateMetadata({ params })).openGraph.images[0].url;
  assert.equal(await image(solution), 'https://abd-saad.vercel.app/solutions/platform/og-image');
  assert.equal(await image({ ...solution, cover_image_url: 'https://cdn.example.com/c.png' }), 'https://cdn.example.com/c.png');
  assert.equal(await image({ ...solution, architecture_image_url: 'https://cdn.example.com/a.png' }), 'https://cdn.example.com/a.png');
});

test('the share card carries the title, and is 404 for unknown or switched-off case studies', async () => {
  const card = (value, enabled = true) => load('src/app/solutions/[slug]/og-image/route.tsx', {
    '@/services': { getSolutionBySlug: async () => value, getSolutions: async () => [] },
    '@/services/homepage': { isHomepageSectionEnabled: async () => enabled },
    '@/lib/shareCard': { shareCard: title => new Response(title) },
    '@/lib/staticParams': load('src/lib/staticParams.ts'),
  }).GET(new Request('https://example.com'), { params });

  assert.equal(await (await card(solution)).text(), 'Platform');
  assert.equal((await card(null)).status, 404);
  assert.equal((await card(solution, false)).status, 404);
});

function block(section) {
  const figure = load('src/components/solutions/DiagramFigure.tsx');
  const { SolutionSectionContent } = load('src/components/solutions/SolutionSectionContent.tsx', {
    '@/components/ui/MarkdownContent': { MarkdownContent: ({ content }) => content },
    './DiagramFigure': figure,
    // Stands for the part that downloads the drawing library.
    './ExcalidrawBlock': { ExcalidrawBlock: () => 'DRAWN IN BROWSER' },
  });
  return renderToStaticMarkup(React.createElement(SolutionSectionContent, { section }));
}

test('a diagram saved as an image is shown without the drawing library', () => {
  const html = block({ section_type: 'excalidraw', data: { svg: '<svg></svg>', source: '{}', caption: 'Flow' } });
  assert.match(html, /<img src="data:image\/svg\+xml;charset=utf-8,%3Csvg%3E%3C%2Fsvg%3E" alt="Flow"/);
  assert.doesNotMatch(html, /DRAWN IN BROWSER/);
});

test('a diagram without a saved image is drawn in the browser, and one without a drawing says so', () => {
  assert.equal(block({ section_type: 'excalidraw', data: { source: '{}', svg: '' } }), 'DRAWN IN BROWSER');
  assert.match(block({ section_type: 'excalidraw', data: {} }), /Diagram preview unavailable/);
});

test('until the browser has drawn a diagram, the page says it is loading', () => {
  const { ExcalidrawBlock } = load('src/components/solutions/ExcalidrawBlock.tsx', {
    './DiagramFigure': load('src/components/solutions/DiagramFigure.tsx'),
  });
  const html = renderToStaticMarkup(React.createElement(ExcalidrawBlock, { source: '{}' }));
  assert.match(html, /Loading diagram…/);
  assert.doesNotMatch(html, /unavailable/);
});
