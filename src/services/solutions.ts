import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { captureException } from '@sentry/nextjs';
import { createPublicClient } from '@/lib/supabase/public';
import type { Tables } from '@/types/supabase';
import { listOrEmpty } from './listFallback';

export type PublishedSolution = Tables<'published_solutions'>;
export type SolutionSection = Tables<'solution_sections'>;
export type Technology = Tables<'technologies'>;

export type SolutionDetail = PublishedSolution & {
  sections: SolutionSection[];
  technologies: Technology[];
};

// The list queries throw on a database error so that an empty list is never
// stored in the cache; the exported functions fall back per request instead.
const getCachedFeaturedSolutions = unstable_cache(
  async (limit: number): Promise<PublishedSolution[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('published_solutions')
      .select('*')
      .eq('featured', true)
      .order('published_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error('Unable to load featured solutions');
    return data ?? [];
  },
  ['featured-solutions'],
  { revalidate: 3600, tags: ['solutions'] }
);

export const getFeaturedSolutions = (limit = 3) =>
  listOrEmpty(() => getCachedFeaturedSolutions(limit), 'Unable to load featured solutions');

const getCachedSolutions = unstable_cache(
  async (): Promise<PublishedSolution[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('published_solutions')
      .select('*')
      .order('published_at', { ascending: false });

    if (error) throw new Error('Unable to load solutions');
    return data ?? [];
  },
  ['solutions'],
  { revalidate: 3600, tags: ['solutions'] }
);

export const getSolutions = () => listOrEmpty(() => getCachedSolutions(), 'Unable to load solutions');

// Marks a failed database query, as opposed to a failure of the cache itself.
class ContentQueryError extends Error {}

// Throws on a database error so that a failure is never stored in the cache.
// "No such solution" is a normal result and returns null.
async function querySolutionBySlug(slug: string): Promise<SolutionDetail | null> {
  const supabase = createPublicClient();

  const { data: solution, error: solutionError } = await supabase
    .from('published_solutions')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (solutionError) throw new ContentQueryError('Unable to load solution');
  if (!solution?.id) return null;

  const [{ data: sections, error: sectionsError }, { data: links, error: linksError }] =
    await Promise.all([
      supabase
        .from('solution_sections')
        .select('*')
        .eq('solution_id', solution.id)
        .order('position', { ascending: true }),
      supabase
        .from('solution_technologies')
        .select('technologies(*)')
        .eq('solution_id', solution.id),
    ]);

  if (sectionsError || linksError) throw new ContentQueryError('Unable to load solution details');

  const technologies =
    links
      ?.map((item) => item.technologies)
      .filter((item): item is Technology => Boolean(item)) ?? [];

  return {
    ...solution,
    sections: sections ?? [],
    technologies,
  };
}

// Cached per slug for an hour and cleared with every other solutions query when
// the `solutions` tag is revalidated. A missing solution is cached too: that
// ties the 404 page to the tag, so it is rebuilt once the solution is published.
const getCachedSolutionBySlug = unstable_cache(querySolutionBySlug, ['solution'], {
  revalidate: 3600,
  tags: ['solutions'],
});

// `cache` shares one lookup between generateMetadata and the page in a request.
// A failed lookup is reported and rethrown, so the visitor gets the error page
// instead of a "not found" page that could then be stored for the slug.
export const getSolutionBySlug = cache(async (slug: string): Promise<SolutionDetail | null> => {
  try {
    return await getCachedSolutionBySlug(slug);
  } catch (error) {
    // Anything other than a database error means the cache layer itself failed
    // (for example an entry too large to store). Report it and read directly.
    if (!(error instanceof ContentQueryError)) {
      captureException(error);
      try {
        return await querySolutionBySlug(slug);
      } catch {
        // Fall through to the reported failure below.
      }
    }
    const failure = new Error('Unable to load solution');
    captureException(failure);
    throw failure;
  }
});
