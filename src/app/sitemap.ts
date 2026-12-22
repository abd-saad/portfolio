import type { MetadataRoute } from 'next';
import { getBlogIndex, getSolutions } from '@/services';
import { isHomepageSectionEnabled } from '@/services/homepage';
import { SITE_URL } from '@/lib/site';

const lastModified = (...dates: (string | null)[]) => {
  const value = dates.find(Boolean);
  return value ? new Date(value) : undefined;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // While the solutions section is switched off its pages redirect to the
  // homepage, so they are left out.
  const solutionsEnabled = await isHomepageSectionEnabled('solutions');
  const [{ posts, categories }, solutions] = await Promise.all([
    getBlogIndex(),
    solutionsEnabled ? getSolutions() : [],
  ]);

  return [
    { url: SITE_URL, changeFrequency: 'monthly', priority: 1 },
    // Left out while there is no article: the page has nothing to show yet.
    ...(posts.length > 0
      ? [{ url: `${SITE_URL}/blog`, changeFrequency: 'weekly' as const, priority: 0.7 }]
      : []),
    ...(solutionsEnabled
      ? [{ url: `${SITE_URL}/solutions`, changeFrequency: 'monthly' as const, priority: 0.7 }]
      : []),
    ...categories.map((category) => ({
      url: `${SITE_URL}/blog/category/${category.slug}`,
      changeFrequency: 'weekly' as const,
      priority: 0.5,
    })),
    ...posts
      .filter((post) => post.slug)
      .map((post) => ({
        url: `${SITE_URL}/blog/${post.slug}`,
        lastModified: lastModified(post.updated_at, post.published_at),
      })),
    ...solutions
      .filter((solution) => solution.slug)
      .map((solution) => ({
        url: `${SITE_URL}/solutions/${solution.slug}`,
        lastModified: lastModified(solution.updated_at, solution.published_at),
      })),
  ];
}
