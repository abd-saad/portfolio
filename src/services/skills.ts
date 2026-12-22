import 'server-only';
import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import { listOrEmpty } from './listFallback';

export type SkillCategoryWithSkills = {
  id: number;
  title: string | null;
  type: string | null;
  skills: {
    id: number;
    name: string | null;
    level: string | null;
  }[];
};

// Throws when either query fails, so that neither an empty list nor categories
// without their skills are stored in the cache.
const getCachedSkillCategoriesWithSkills = unstable_cache(
  async (): Promise<SkillCategoryWithSkills[]> => {
    const supabase = createPublicClient();

    const { data: categories, error: catError } = await supabase
      .from('skill_categories')
      .select('*')
      .order('id', { ascending: true });

    if (catError) throw new Error('Unable to load skill categories');
    if (!categories) return [];

    const { data: skills, error: skillError } = await supabase
      .from('skills')
      .select('*')
      .eq('enabled', true);

    if (skillError) throw new Error('Unable to load skills');

    return categories.map((cat) => ({
      ...cat,
      skills: (skills ?? []).filter((skill) => skill.category_id === cat.id),
    }));
  },
  ['skills'],
  { revalidate: 3600, tags: ['skills'] }
);

export const getSkillCategoriesWithSkills = () =>
  listOrEmpty(() => getCachedSkillCategoriesWithSkills(), 'Unable to load skills');
