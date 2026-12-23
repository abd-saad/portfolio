import { load } from './load.mjs';

export const ROWS = ['hero', 'solutions', 'certifications', 'blog', 'contact'].map((section_type, index) => ({
  id: index + 1, section_type, title: section_type, enabled: true, sequence: index + 1,
}));

// The writing service over given homepage rows and published content.
export function writingService({ solutions = [], posts = [], categories = [], rows = ROWS } = {}) {
  return load('src/services/writing.ts', {
    './homepage': {
      getHomepage: async () => rows,
      isHomepageSectionEnabled: async type => rows.some(row => row.section_type === type && row.enabled),
    },
    './solutions': { getSolutions: async () => solutions },
    './blog': { getBlogIndex: async () => ({ posts, categories }) },
    '@/helper/readingTime': load('src/helper/readingTime.ts'),
  });
}
