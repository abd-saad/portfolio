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
import { getVisibleHomepage } from '@/services/homepage';
import { THomepage } from '@/types/homepage';
import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/site';

export const metadata: Metadata = {
  alternates: pageAlternates('/'),
};

export default async function Home() {
  const homepage = await getVisibleHomepage();

  // Number the visible sections in the order the database gives them. The hero
  // has no number, and neither does a section that is switched off.
  let position = 0;
  return (
    <>
      {homepage.map((section) => {
        const numbered = section.enabled !== false && section.section_type !== 'hero';
        return renderHomepage(section, numbered ? ++position : undefined);
      })}
    </>
  );
}

const renderHomepage = (homepage: THomepage, index?: number) => {
  if (homepage.enabled === false) {
    return <ComingSoonSection key={homepage.id} content={homepage} />;
  }

  switch (homepage.section_type) {
    case 'hero':
      return <HeroSection key={homepage.id} content={homepage} />;
    case 'skills':
      return <SkillsSection key={homepage.id} content={homepage} index={index} />;
    case 'experience':
      return <ExperienceSection key={homepage.id} content={homepage} index={index} />;
    case 'projects':
      return <ProjectSection key={homepage.id} content={homepage} index={index} />;
    case 'solutions':
      return <SolutionsSection key={homepage.id} content={homepage} index={index} />;
    case 'certifications':
      return <CertificationSection key={homepage.id} content={homepage} index={index} />;
    case 'blog':
      return <BlogSection key={homepage.id} content={homepage} index={index} />;
    case 'contact':
      return <ContactSection key={homepage.id} content={homepage} index={index} />;
    default:
      return null;
  }
};
