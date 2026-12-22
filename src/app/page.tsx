import {
  HeroSection,
  SkillsSection,
  ContactSection,
  ExperienceSection,
  ProjectSection,
  CertificationSection,
  SolutionsSection,
  BlogSection,
  ComingSoonSection,
} from '@/sections';
import { getHomepage } from '@/services/homepage';
import { THomepage } from '@/types/homepage';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

export default async function Home() {
  const homepage = await getHomepage();

  return <>{homepage.map((homepageItem) => renderHomepage(homepageItem))}</>;
}

const renderHomepage = (homepage: THomepage) => {
  if (homepage.enabled === false) {
    return <ComingSoonSection key={homepage.id} content={homepage} />;
  }

  switch (homepage.section_type) {
    case 'hero':
      return <HeroSection key={homepage.id} content={homepage} />;
    case 'skills':
      return <SkillsSection key={homepage.id} content={homepage} />;
    case 'experience':
      return <ExperienceSection key={homepage.id} content={homepage} />;
    case 'projects':
      return <ProjectSection key={homepage.id} content={homepage} />;
    case 'solutions':
      return <SolutionsSection key={homepage.id} content={homepage} />;
    case 'certifications':
      return <CertificationSection key={homepage.id} content={homepage} />;
    case 'blog':
      return <BlogSection key={homepage.id} content={homepage} />;
    case 'contact':
      return <ContactSection key={homepage.id} content={homepage} />;
    default:
      return null;
  }
};
