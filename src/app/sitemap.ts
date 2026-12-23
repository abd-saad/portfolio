import type { MetadataRoute } from 'next';
import { getWriting } from '@/services/writing';
import { SITE_URL } from '@/lib/site';

const lastModified = (...dates: (string | null)[]) => {
  const value = dates.find(Boolean);
  return value ? new Date(value) : undefined;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Case studies or articles that are switched off are not in these lists.
  const { entries, categories } = await getWriting();

  return [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    // Left out while nothing is published: the page has nothing to show yet.
    ...(entries.length > 0
      ? [{ url: `${SITE_URL}/writing`, changeFrequency: 'weekly' as const, priority: 0.7 }]
      : []),
    ...categories.map((category) => ({
      url: `${SITE_URL}/blog/category/${category.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
    ...entries.map((entry) => ({
      url: `${SITE_URL}${entry.href}`,
      lastModified: lastModified(entry.updated_at, entry.published_at),
    })),
  ];
}
