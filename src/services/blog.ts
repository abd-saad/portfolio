import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { captureException } from '@sentry/nextjs';
import { createPublicClient } from '@/lib/supabase/public';
import type { Tables } from '@/types/supabase';
import { listOrEmpty } from './listFallback';

export type PublishedBlogPost = Tables<'published_blog_posts'>;
export type BlogCategory = Tables<'blog_categories'>;

export type BlogPostDetail = PublishedBlogPost & {
  categories: BlogCategory[];
};

// The list queries throw on a database error so that an empty list is never
// stored in the cache; the exported functions fall back per request instead.
const getCachedLatestBlogPosts = unstable_cache(
  async (limit: number): Promise<PublishedBlogPost[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('published_blog_posts')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error('Unable to load latest blog posts');
    return data ?? [];
  },
  ['latest-blog-posts'],
  { revalidate: 3600, tags: ['blog'] }
);

export const getLatestBlogPosts = (limit = 3) =>
  listOrEmpty(() => getCachedLatestBlogPosts(limit), 'Unable to load latest blog posts');

const getCachedBlogPosts = unstable_cache(
  async (): Promise<PublishedBlogPost[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('published_blog_posts')
      .select('*')
      .order('published_at', { ascending: false });

    if (error) throw new Error('Unable to load blog posts');
    return data ?? [];
  },
  ['blog-posts'],
  { revalidate: 3600, tags: ['blog'] }
);

export const getBlogPosts = () => listOrEmpty(() => getCachedBlogPosts(), 'Unable to load blog posts');

// Marks a failed database query, as opposed to a failure of the cache itself.
class ContentQueryError extends Error {}

// Throws on a database error so that a failure is never stored in the cache.
// "No such post" is a normal result and returns null.
async function queryBlogPostBySlug(slug: string): Promise<BlogPostDetail | null> {
  const supabase = createPublicClient();

  const { data: post, error: postError } = await supabase
    .from('published_blog_posts')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (postError) throw new ContentQueryError('Unable to load blog post');
  if (!post?.id) return null;

  const { data: links, error: linksError } = await supabase
    .from('blog_post_categories')
    .select('blog_categories(*)')
    .eq('blog_post_id', post.id);

  if (linksError) throw new ContentQueryError('Unable to load blog post categories');

  const categories =
    links
      ?.map((item) => item.blog_categories)
      .filter((item): item is BlogCategory => Boolean(item)) ?? [];

  return {
    ...post,
    categories,
  };
}

// Cached per slug for an hour and cleared with every other blog query when the
// `blog` tag is revalidated. A missing post is cached too: that ties the 404
// page to the tag, so it is rebuilt as soon as the post is published.
const getCachedBlogPostBySlug = unstable_cache(queryBlogPostBySlug, ['blog-post'], {
  revalidate: 3600,
  tags: ['blog'],
});

// `cache` shares one lookup between generateMetadata and the page in a request.
// A failed lookup is reported and rethrown, so the visitor gets the error page
// instead of a "not found" page that could then be stored for the slug.
export const getBlogPostBySlug = cache(async (slug: string): Promise<BlogPostDetail | null> => {
  try {
    return await getCachedBlogPostBySlug(slug);
  } catch (error) {
    // Anything other than a database error means the cache layer itself failed
    // (for example an entry too large to store). Report it and read directly.
    if (!(error instanceof ContentQueryError)) {
      captureException(error);
      try {
        return await queryBlogPostBySlug(slug);
      } catch {
        // Fall through to the reported failure below.
      }
    }
    const failure = new Error('Unable to load blog post');
    captureException(failure);
    throw failure;
  }
});
