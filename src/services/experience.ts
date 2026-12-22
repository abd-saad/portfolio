import 'server-only';
import { unstable_cache } from 'next/cache';
import { createPublicClient } from '@/lib/supabase/public';
import { captureException } from '@sentry/nextjs';
import { normalizeStringArray } from '@/helper/normalizeStringArray';
import { listOrEmpty } from './listFallback';

export type Experience = {
  id: number;
  title: string;
  company: string;
  location: string;
  period: string;
  start: string | null;
  end: string | null;
  type: string;
  achievements: string[];
  technologies: string[];
};

export type Project = {
  id: number;
  title: string;
  description: string;
  technologies: string[];
  highlights: string[];
  github: string;
  demo: string;
  sequence: number;
};

export const getExperiences = unstable_cache(
  async (): Promise<Experience[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('experiences')
      .select('*')
      .order('end', { ascending: false });

    if (error) {
      const failure = new Error('Failed to load experiences', { cause: error });
      captureException(failure);
      throw failure;
    }
    return (data ?? []).map((exp) => ({
      ...exp,
      location: exp.location ?? '',
      period: exp.period ?? '',
      type: exp.type ?? '',
      achievements: normalizeStringArray(exp.achievements),
      technologies: normalizeStringArray(exp.technologies),
    }));
  },
  ['experiences'],
  { revalidate: 3600, tags: ['experiences'] }
);

// Throws on a database error so that an empty list is never stored in the cache.
const getCachedProjects = unstable_cache(
  async (): Promise<Project[]> => {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('sequence', { ascending: true });

    if (error) throw new Error('Unable to load projects');
    return (data ?? []).map((proj) => ({
      ...proj,
      description: proj.description ?? '',
      sequence: proj.sequence ?? 0,
      github: proj.github ?? '',
      demo: proj.demo ?? '',
      technologies: normalizeStringArray(proj.technologies),
      highlights: normalizeStringArray(proj.highlights),
    }));
  },
  ['projects'],
  { revalidate: 3600, tags: ['projects'] }
);

export const getProjects = () => listOrEmpty(() => getCachedProjects(), 'Unable to load projects');
