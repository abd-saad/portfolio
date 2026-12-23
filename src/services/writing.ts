import 'server-only';
import { readingTime } from '@/helper/readingTime';
import type { THomepage, VisibleSection } from '@/types/homepage';
import { getBlogIndex, type BlogIndex, type BlogIndexPost } from './blog';
import { getHomepage, isHomepageSectionEnabled } from './homepage';
import { getSolutions, type PublishedSolution } from './solutions';

/** A published case study or article, as shown in the combined "Writing" lists. */
export type WritingEntry = {
  type: 'case-study' | 'article';
  id: string;
  href: string;
  title: string;
  excerpt: string | null;
  published_at: string | null;
  updated_at: string | null;
  featured: boolean;
  /** The case study's category, or the article's topics. */
  labels: string[];
  /** Reading time. Articles only: the list of case studies comes without text. */
  minutes?: number;
};

export type Writing = {
  entries: WritingEntry[];
  /** Article topics in use, each with its own page. */
  categories: BlogIndex['categories'];
};

// An entry without an address or a title cannot be shown and gives null.
function toEntry(
  type: WritingEntry['type'],
  item: PublishedSolution | BlogIndexPost,
  details: Pick<WritingEntry, 'labels' | 'minutes'>,
): WritingEntry | null {
  if (!item.slug || !item.title) return null;
  return {
    type,
    id: item.id ?? item.slug,
    href: `/${type === 'article' ? 'blog' : 'solutions'}/${encodeURIComponent(item.slug)}`,
    title: item.title,
    excerpt: item.excerpt,
    published_at: item.published_at,
    updated_at: item.updated_at,
    featured: item.featured === true,
    ...details,
  };
}

const isEntry = (entry: WritingEntry | null): entry is WritingEntry => entry !== null;

export const articleEntries = (posts: BlogIndexPost[]): WritingEntry[] =>
  posts
    .map((post) =>
      toEntry('article', post, {
        labels: post.categories.map((category) => category.name),
        minutes: readingTime(post.content),
      }),
    )
    .filter(isEntry);

const caseStudyEntries = (solutions: PublishedSolution[]): WritingEntry[] =>
  solutions
    .map((solution) => toEntry('case-study', solution, { labels: solution.category ? [solution.category] : [] }))
    .filter(isEntry);

// Entries without a date sort as the oldest.
const publishedTime = (entry: WritingEntry) => (entry.published_at ? Date.parse(entry.published_at) : 0);

/**
 * Case studies and articles in one list, newest first. The `solutions` and
 * `blog` rows of `home_sections` each decide whether their type is included.
 *
 * Nothing is cached here: the queries underneath are, each under its own tag,
 * so publishing either type refreshes every page that shows this list.
 */
export async function getWriting(): Promise<Writing> {
  const [showSolutions, showBlog] = await Promise.all([
    isHomepageSectionEnabled('solutions'),
    isHomepageSectionEnabled('blog'),
  ]);
  const [solutions, blog] = await Promise.all([
    showSolutions ? getSolutions() : [],
    showBlog ? getBlogIndex() : { posts: [], categories: [] },
  ]);

  return {
    entries: [...caseStudyEntries(solutions), ...articleEntries(blog.posts)].sort(
      (a, b) => publishedTime(b) - publishedTime(a),
    ),
    categories: blog.categories,
  };
}

/** The entries for the homepage: featured ones first, then the newest of the rest. */
export async function getHomepageWriting(limit = 3): Promise<WritingEntry[]> {
  const { entries } = await getWriting();
  return [...entries.filter((entry) => entry.featured), ...entries.filter((entry) => !entry.featured)].slice(0, limit);
}

const isWritingRow = (section: THomepage) => section.section_type === 'solutions' || section.section_type === 'blog';

/**
 * The homepage sections as visitors should see them, with the `solutions` and
 * `blog` rows merged into one `writing` section. It takes the place of the first
 * row that is switched on, and the texts of the `blog` row when that one is on.
 * With both rows off, or nothing published, it counts as switched off: the
 * homepage announces it as "coming soon" and the menu does not lead to an empty page.
 */
export async function getVisibleHomepage(): Promise<VisibleSection[]> {
  const [homepage, { entries }] = await Promise.all([getHomepage(), getWriting()]);

  const rows = homepage.filter(isWritingRow);
  const switchedOn = rows.filter((row) => row.enabled === true);
  const candidates = switchedOn.length > 0 ? switchedOn : rows;
  const place = candidates[0];
  const texts = candidates.find((row) => row.section_type === 'blog') ?? place;

  return homepage.flatMap((section): VisibleSection[] => {
    if (!isWritingRow(section)) return [section];
    if (section !== place) return [];
    return [{ ...texts, section_type: 'writing', enabled: entries.length > 0 }];
  });
}
