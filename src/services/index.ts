import 'server-only';
import { getHomepage } from './homepage';
import { getExperiences } from './experience';
import { getProjects } from './experience';
import { getSkillCategoriesWithSkills } from './skills';
import { fetchSocialLinks } from './socialLinks';
import { getCertifications } from './certifications';
import { getSolutions, getSolutionBySlug } from './solutions';
import { getBlogPosts, getBlogPostBySlug, getBlogIndex } from './blog';

export {
  getHomepage,
  getExperiences,
  getProjects,
  getSkillCategoriesWithSkills,
  fetchSocialLinks,
  getCertifications,
  getSolutions,
  getSolutionBySlug,
  getBlogPosts,
  getBlogPostBySlug,
  getBlogIndex,
};
