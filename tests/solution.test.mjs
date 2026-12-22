import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

const dependency = createRequire(import.meta.url);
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
    '@/helper/storageUrl': load('src/helper/storageUrl.ts'),
    '@/lib/site': load('src/lib/site.ts'),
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
