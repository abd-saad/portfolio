import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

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

function service(file, results, captures = []) {
  const cached = [];
  const api = load(file, {
    react: { cache: fn => fn },
    'next/cache': { unstable_cache: (fn, keys, options) => { cached.push({ keys, options }); return fn; } },
    '@sentry/nextjs': { captureException: error => captures.push(error) },
    '@/lib/supabase/public': { createPublicClient: () => client(results) },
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
