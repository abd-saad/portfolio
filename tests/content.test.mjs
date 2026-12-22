import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
import { load } from './helpers/load.mjs';

const React = createRequire(import.meta.url)('react');

// A stand-in database: every query on a table resolves to that table's result.
function client(results) {
  return {
    from: table => {
      const query = {
        select: () => query,
        eq: () => query,
        order: () => query,
        limit: () => query,
        maybeSingle: async () => results[table],
        then: (resolve, reject) => Promise.resolve(results[table]).then(resolve, reject),
      };
      return query;
    },
  };
}

function service(file, results, captures = [], wrap = fn => fn) {
  const cached = [];
  const api = load(file, {
    react: { cache: fn => fn },
    'next/cache': { unstable_cache: (fn, keys, options) => { cached.push({ keys, options }); return wrap(fn); } },
    '@sentry/nextjs': { captureException: error => captures.push(error) },
    '@/lib/supabase/public': { createPublicClient: () => client(results) },
    '@/helper/normalizeStringArray': load('src/helper/normalizeStringArray.ts'),
    './listFallback': load('src/services/listFallback.ts', {
      '@sentry/nextjs': { captureException: error => captures.push(error) },
    }),
  });
  return { api, cached };
}

const ok = data => ({ data, error: null });
const failed = { data: null, error: { message: 'database detail that must not leak' } };

test('blog post lookup returns the post with its categories and is cached under the blog tag', async () => {
  const { api, cached } = service('src/services/blog.ts', {
    published_blog_posts: ok({ id: 'p1', slug: 'hello', title: 'Hello' }),
    blog_post_categories: ok([{ blog_categories: { id: 'c1', name: 'Kubernetes' } }, { blog_categories: null }]),
  });
  const post = await api.getBlogPostBySlug('hello');
  assert.equal(post.title, 'Hello');
  assert.deepEqual(post.categories, [{ id: 'c1', name: 'Kubernetes' }]);
  const entry = cached.find(item => item.keys.includes('blog-post'));
  assert.deepEqual(entry.options, { revalidate: 3600, tags: ['blog'] });
});

test('a missing blog post is null, while a database failure is reported and thrown', async () => {
  const missing = service('src/services/blog.ts', { published_blog_posts: ok(null) });
  assert.equal(await missing.api.getBlogPostBySlug('nope'), null);

  for (const results of [
    { published_blog_posts: failed },
    { published_blog_posts: ok({ id: 'p1' }), blog_post_categories: failed },
  ]) {
    const captures = [];
    const { api } = service('src/services/blog.ts', results, captures);
    await assert.rejects(api.getBlogPostBySlug('hello'), error => {
      assert.doesNotMatch(error.message, /must not leak/);
      return true;
    });
    assert.equal(captures.length, 1);
  }
});

test('solution lookup returns sections and technologies and is cached under the solutions tag', async () => {
  const { api, cached } = service('src/services/solutions.ts', {
    published_solutions: ok({ id: 's1', slug: 'platform', title: 'Platform' }),
    solution_sections: ok([{ id: 'a', position: 1 }]),
    solution_technologies: ok([{ technologies: { id: 't1', name: 'Jenkins' } }, { technologies: null }]),
  });
  const solution = await api.getSolutionBySlug('platform');
  assert.equal(solution.title, 'Platform');
  assert.deepEqual(solution.sections, [{ id: 'a', position: 1 }]);
  assert.deepEqual(solution.technologies, [{ id: 't1', name: 'Jenkins' }]);
  const entry = cached.find(item => item.keys.includes('solution'));
  assert.deepEqual(entry.options, { revalidate: 3600, tags: ['solutions'] });
});

test('a missing solution is null, while a database failure is reported and thrown', async () => {
  const missing = service('src/services/solutions.ts', { published_solutions: ok(null) });
  assert.equal(await missing.api.getSolutionBySlug('nope'), null);

  for (const results of [
    { published_solutions: failed },
    { published_solutions: ok({ id: 's1' }), solution_sections: failed, solution_technologies: ok([]) },
    { published_solutions: ok({ id: 's1' }), solution_sections: ok([]), solution_technologies: failed },
  ]) {
    const captures = [];
    const { api } = service('src/services/solutions.ts', results, captures);
    await assert.rejects(api.getSolutionBySlug('platform'), error => {
      assert.doesNotMatch(error.message, /must not leak/);
      return true;
    });
    assert.equal(captures.length, 1);
  }
});

test('when the cache layer itself fails, the lookup is reported and read directly', async () => {
  const brokenCache = () => async () => { throw new Error('cache entry too large'); };
  const blogCaptures = [];
  const blog = service('src/services/blog.ts', {
    published_blog_posts: ok({ id: 'p1', title: 'Hello' }),
    blog_post_categories: ok([]),
  }, blogCaptures, brokenCache);
  assert.equal((await blog.api.getBlogPostBySlug('hello')).title, 'Hello');
  assert.equal(blogCaptures.length, 1);
  assert.match(blogCaptures[0].message, /cache entry too large/);

  const solutionCaptures = [];
  const solutions = service('src/services/solutions.ts', {
    published_solutions: ok({ id: 's1', title: 'Platform' }),
    solution_sections: ok([]),
    solution_technologies: ok([]),
  }, solutionCaptures, brokenCache);
  assert.equal((await solutions.api.getSolutionBySlug('platform')).title, 'Platform');
  assert.equal(solutionCaptures.length, 1);
});

// Every list query, with the tables it reads. A failure in any one of them must
// reach the cache as a rejection (which is not stored) and the caller as [].
const listQueries = [
  ['src/services/blog.ts', 'getLatestBlogPosts', ['published_blog_posts']],
  ['src/services/blog.ts', 'getBlogPosts', ['published_blog_posts']],
  ['src/services/solutions.ts', 'getFeaturedSolutions', ['published_solutions']],
  ['src/services/solutions.ts', 'getSolutions', ['published_solutions']],
  ['src/services/experience.ts', 'getProjects', ['projects']],
  ['src/services/certifications.ts', 'getCertifications', ['certifications']],
  ['src/services/skills.ts', 'getSkillCategoriesWithSkills', ['skill_categories', 'skills']],
];

test('a failed list query is reported and returns an empty list without being cached', async () => {
  for (const [file, name, tables] of listQueries) {
    for (const failingTable of tables) {
      const results = Object.fromEntries(tables.map(table => [table, table === failingTable ? failed : ok([])]));
      const captures = [];
      const outcomes = [];
      // Stands in for the cache: records whether each cached call resolved or rejected.
      const recordingCache = fn => async (...args) => {
        try {
          const value = await fn(...args);
          outcomes.push('stored');
          return value;
        } catch (error) {
          outcomes.push('rejected');
          throw error;
        }
      };
      const { api } = service(file, results, captures, recordingCache);
      assert.deepEqual(await api[name](), [], `${name} falls back to an empty list`);
      assert.deepEqual(outcomes, ['rejected'], `${name} does not store the failure`);
      assert.equal(captures.length, 1, `${name} reports once`);
      assert.doesNotMatch(captures[0].message, /must not leak/);
    }
  }
});

test('list queries return their rows and keep their cache tags', async () => {
  const blog = service('src/services/blog.ts', { published_blog_posts: ok([{ id: 'p1' }]) });
  assert.deepEqual(await blog.api.getBlogPosts(), [{ id: 'p1' }]);
  assert.deepEqual(await blog.api.getLatestBlogPosts(1), [{ id: 'p1' }]);
  assert.deepEqual(blog.cached.find(item => item.keys.includes('blog-posts')).options, { revalidate: 3600, tags: ['blog'] });

  const skills = service('src/services/skills.ts', {
    skill_categories: ok([{ id: 1, title: 'Cloud' }]),
    skills: ok([{ id: 7, name: 'AWS', category_id: 1 }, { id: 8, name: 'Go', category_id: 2 }]),
  });
  assert.deepEqual(await skills.api.getSkillCategoriesWithSkills(), [
    { id: 1, title: 'Cloud', skills: [{ id: 7, name: 'AWS', category_id: 1 }] },
  ]);
});

function blogPage(post, { others = [], outline = [] } = {}) {
  return load('src/app/blog/[slug]/page.tsx', {
    'next/navigation': { notFound: () => { throw new Error('NOT_FOUND'); } },
    '@/services': { getBlogPostBySlug: async () => post, getBlogPosts: async () => (post ? [...others.slice(0, 1), post, { slug: null }, ...others.slice(1)] : []) },
    'next/link': ({ href, children }) => React.createElement('a', { href }, children),
    '@/components/ui/MarkdownContent': { MarkdownContent: ({ content }) => content, headingOutline: () => outline },
    '@/components/ui/ContentsList': load('src/components/ui/ContentsList.tsx'),
    '@/helper/storageUrl': load('src/helper/storageUrl.ts'),
    '@/helper/readingTime': load('src/helper/readingTime.ts'),
    '@/lib/site': load('src/lib/site.ts'),
    '@/lib/staticParams': load('src/lib/staticParams.ts'),
  });
}
const params = Promise.resolve({ slug: 'hello' });
const post = {
  id: 'p1', slug: 'hello', title: 'Closing </script><b>tags</b>', excerpt: 'An excerpt', content: 'Body',
  meta_title: null, meta_description: null, cover_image_url: 'https://cdn.example.com/cover.png',
  published_at: '2026-01-02T00:00:00Z', updated_at: '2026-02-03T00:00:00Z', categories: [],
};

test('blog article metadata has a canonical URL, article card and its own image', async () => {
  const page = blogPage(post);
  assert.deepEqual(await page.generateStaticParams(), [{ slug: 'hello' }]);
  const metadata = await page.generateMetadata({ params });
  assert.equal(metadata.title, post.title);
  assert.equal(metadata.description, 'An excerpt');
  assert.deepEqual(metadata.alternates, {
    canonical: '/blog/hello',
    types: { 'application/rss+xml': '/blog/feed.xml' },
  });
  assert.equal(metadata.openGraph.type, 'article');
  assert.equal(metadata.openGraph.siteName, 'Abdullah Saad');
  assert.equal(metadata.openGraph.publishedTime, '2026-01-02T00:00:00Z');
  assert.equal(metadata.openGraph.images[0].url, 'https://cdn.example.com/cover.png');
  assert.deepEqual(metadata.twitter.images, ['https://cdn.example.com/cover.png']);

  const custom = await blogPage({ ...post, meta_title: 'Custom title', cover_image_url: null }).generateMetadata({ params });
  assert.deepEqual(custom.title, { absolute: 'Custom title' });
  // Without a cover image the article gets a card with its own title.
  assert.equal(custom.openGraph.images[0].url, 'https://abd-saad.vercel.app/blog/hello/og-image');

  const missing = await blogPage(null).generateMetadata({ params });
  assert.deepEqual(missing.robots, { index: false });
});

test('blog article structured data stays valid JSON even with markup in the title', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const html = renderToStaticMarkup(await blogPage(post).default({ params }));
  const scripts = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert.ok(scripts, 'structured data script is present');
  const data = JSON.parse(scripts[1]);
  assert.equal(data['@type'], 'BlogPosting');
  assert.equal(data.headline, post.title);
  assert.equal(data.url, 'https://abd-saad.vercel.app/blog/hello');
  // Exactly one script element: the title did not open or close another.
  assert.equal(html.match(/<script/g).length, 1);
  await assert.rejects(blogPage(null).default({ params }), /NOT_FOUND/);
});

test('an article links to its newer and older neighbours and lists its sections', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  const others = [{ slug: 'newer-one', title: 'Newer one' }, { slug: 'older-one', title: 'Older one' }];
  const outline = ['One', 'Two', 'Three'].map((text) => ({ level: 2, text, id: text.toLowerCase() }));
  const html = renderToStaticMarkup(await blogPage(post, { others, outline }).default({ params }));

  assert.match(html, /<nav aria-label="Contents"[\s\S]*href="#one"[\s\S]*href="#three"/);
  assert.match(html, /href="\/blog\/newer-one"[^>]*>.*Newer/);
  // The entry without an address is skipped, so the older link is the next real one.
  assert.match(html, /href="\/blog\/older-one"[^>]*>.*Older/);

  const short = renderToStaticMarkup(await blogPage(post, { outline: outline.slice(0, 2) }).default({ params }));
  assert.doesNotMatch(short, /aria-label="Contents"/);
  assert.doesNotMatch(short, /aria-label="More articles"/);
});

test('the blog index pairs articles with categories and counts the categories in use', async () => {
  const cloud = { id: 'c1', name: 'Cloud', slug: 'cloud' };
  const sre = { id: 'c2', name: 'SRE', slug: 'sre' };
  const blog = service('src/services/blog.ts', {
    published_blog_posts: ok([{ id: 'p1', slug: 'one' }, { id: 'p2', slug: 'two' }, { id: 'p3', slug: 'three' }]),
    blog_post_categories: ok([
      { blog_post_id: 'p1', blog_categories: sre },
      { blog_post_id: 'p1', blog_categories: cloud },
      { blog_post_id: 'p2', blog_categories: cloud },
      // A link to an unpublished article and one with no category are ignored.
      { blog_post_id: 'draft', blog_categories: { id: 'c3', name: 'Drafts', slug: 'drafts' } },
      { blog_post_id: 'p3', blog_categories: null },
    ]),
  });

  const index = await blog.api.getBlogIndex();
  assert.deepEqual(index.posts.map((post) => [post.slug, post.categories.map((category) => category.slug)]), [
    ['one', ['sre', 'cloud']],
    ['two', ['cloud']],
    ['three', []],
  ]);
  assert.deepEqual(index.categories, [{ ...cloud, count: 2 }, { ...sre, count: 1 }]);
});

test('when categories cannot be loaded the articles are still listed', async () => {
  const captures = [];
  const blog = service('src/services/blog.ts', {
    published_blog_posts: ok([{ id: 'p1', slug: 'one' }]),
    blog_post_categories: failed,
  }, captures);

  const index = await blog.api.getBlogIndex();
  assert.deepEqual(index.posts, [{ id: 'p1', slug: 'one', categories: [] }]);
  assert.deepEqual(index.categories, []);
  assert.equal(captures.length, 1);
  assert.equal(captures[0].message, 'Unable to load blog categories');
});

test('static params list real slugs, and one placeholder when there is nothing to list', async () => {
  const { slugParams, PLACEHOLDER_SLUG } = load('src/lib/staticParams.ts');
  assert.deepEqual(slugParams(['a', null, 'b']), [{ slug: 'a' }, { slug: 'b' }]);
  // The build needs at least one page per route, even while the blog is empty.
  assert.deepEqual(slugParams([]), [{ slug: PLACEHOLDER_SLUG }]);
  assert.deepEqual(slugParams([null]), [{ slug: PLACEHOLDER_SLUG }]);

  assert.deepEqual(await blogPage(post).generateStaticParams(), [{ slug: 'hello' }]);
  assert.deepEqual(await blogPage(null).generateStaticParams(), [{ slug: PLACEHOLDER_SLUG }]);
  await assert.rejects(
    blogPage(null).default({ params: Promise.resolve({ slug: PLACEHOLDER_SLUG }) }),
    /NOT_FOUND/,
  );
});
