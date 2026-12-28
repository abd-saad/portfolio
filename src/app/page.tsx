import {
  HeroSection,
  SkillsSection,
  ContactSection,
  ExperienceSection,
  ProjectSection,
  CertificationSection,
  WritingSection,
  ComingSoonSection,
} from '@/sections';
import { getVisibleHomepage } from '@/services/writing';
import type { VisibleSection } from '@/types/homepage';
import type { Metadata } from 'next';
import { pageAlternates } from '@/lib/site';
import { profilePage } from '@/lib/structuredData';
import { JsonLd } from '@/components/shared/JsonLd';
import { getCertifications, getExperiences, getSkillCategoriesWithSkills } from '@/services';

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
      <JsonLd data={await profileData(homepage)} />
      {homepage.map((section) => {
        const numbered = section.enabled !== false && section.section_type !== 'hero';
        return renderHomepage(section, numbered ? ++position : undefined);
      })}
    </>
  );
}

const renderHomepage = (homepage: VisibleSection, index?: number) => {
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
    case 'writing':
      return <WritingSection key={homepage.id} content={homepage} index={index} />;
    case 'certifications':
      return <CertificationSection key={homepage.id} content={homepage} index={index} />;
    case 'contact':
      return <ContactSection key={homepage.id} content={homepage} index={index} />;
    default:
      return null;
  }
};


// What search engines are told about the author. Only sections that are shown
// on the page are described: nothing is published as data that a visitor
// cannot read.
async function profileData(homepage: VisibleSection[]) {
  const shown = (type: string) => homepage.some((section) => section.section_type === type && section.enabled !== false);

  const [categories, certifications, experiences] = await Promise.all([
    shown('skills') ? getSkillCategoriesWithSkills() : [],
    shown('certifications') ? getCertifications() : [],
    // Unlike the other two, this one throws when the database cannot be reached.
    shown('experience') ? getExperiences().catch(() => []) : [],
  ]);

  const current = experiences.find((experience) => !experience.end);

  return profilePage({
    skills: categories.flatMap((category) => category.skills.map((skill) => skill.name ?? '')),
    certifications: certifications.map(({ name, provider, credential_url }) => ({ name, provider, url: credentialPage(credential_url) })),
    employer: current?.company,
  });
}

// A link to the credential itself. A bare site address, such as the provider's
// home page, says nothing about this credential and is left out.
function credentialPage(url: string | null) {
  try {
    return url && new URL(url).pathname.length > 1 ? url : null;
  } catch {
    return null;
  }
}
