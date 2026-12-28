import type { MetadataRoute } from 'next';
import { getWriting } from '@/services/writing';
import { SITE_URL, modifiedDate } from '@/lib/site';

const toDate = (value: string | undefined) => (value ? new Date(value) : undefined);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Case studies or articles that are switched off are not in these lists.
  const { entries, categories } = await getWriting();

  const changed = entries.map((entry) => toDate(modifiedDate(entry.published_at, entry.updated_at)));

  // The home page and the list page both show the latest writing, so they last
  // changed when the newest entry did. Never the current time: that would make
  // every request produce a different sitemap, which cannot be cached.
  const times = changed.flatMap((date) => (date ? [date.getTime()] : []));
  const newest = times.length > 0 ? new Date(Math.max(...times)) : undefined;

  return [
    { url: SITE_URL, lastModified: newest, changeFrequency: 'monthly', priority: 1 },
    // Left out while nothing is published: the page has nothing to show yet.
    ...(entries.length > 0
      ? [{ url: `${SITE_URL}/writing`, lastModified: newest, changeFrequency: 'weekly' as const, priority: 0.7 }]
      : []),
    ...categories.map((category) => ({
      url: `${SITE_URL}/blog/category/${category.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
    ...entries.map((entry, index) => ({
      url: `${SITE_URL}${entry.href}`,
      lastModified: changed[index],
    })),
  ];
}
