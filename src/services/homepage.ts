import 'server-only';
import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import { THomepage, THomepageEnum } from '@/types/homepage';
import { getLatestBlogPosts } from './blog';

export const getHomepage = unstable_cache(
  async (): Promise<THomepage[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('home_sections')
      .select('*')
      .order('sequence', { ascending: true });

    if (error) throw new Error(error.message);
    return data ?? [];
  },
  ['homepage'],
  { revalidate: 3600, tags: ['homepage'] }
);

/**
 * The homepage sections as visitors should see them. While no article is
 * published the blog counts as switched off, so the homepage announces it as
 * "coming soon" and the menu does not lead to an empty page.
 */
export const getVisibleHomepage = async (): Promise<THomepage[]> => {
  // The same query as BlogSection, so it is read from the same cache entry.
  const [homepage, posts] = await Promise.all([getHomepage(), getLatestBlogPosts(3)]);
  if (posts.length > 0) return homepage;
  return homepage.map((section) => (section.section_type === 'blog' ? { ...section, enabled: false } : section));
};

export const isHomepageSectionEnabled = async (sectionType: THomepageEnum) => {
  const homepage = await getHomepage();
  return homepage.some(
    (section) => section.section_type === sectionType && section.enabled === true
  );
};
