import { JOB_TITLE, SITE_DESCRIPTION, SITE_NAME, SITE_URL, modifiedDate } from '@/lib/site';

// Structured data (schema.org JSON-LD) for every page, built in one place so
// that all pages describe the same person and the same site. Nothing here reads
// the database: pages pass in what they already loaded.

/** The one Person and WebSite that other entries point to instead of repeating them. */
export const PERSON_ID = `${SITE_URL}/#person`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

const CONTEXT = 'https://schema.org';
const person = { '@id': PERSON_ID };
const absolute = (path: string) => (path === '/' ? SITE_URL : `${SITE_URL}${path}`);

/** Removes empty values, so that no property is published as null or as an empty list. */
function compact<T extends Record<string, unknown>>(node: T): T {
  const filled = Object.entries(node).filter(
    ([, value]) => value !== undefined && value !== null && value !== '' && !(Array.isArray(value) && value.length === 0),
  );
  return Object.fromEntries(filled) as T;
}

/** The site and its author, sent with every page. `sameAs` lists the author's profiles elsewhere. */
export function siteGraph(sameAs: string[] = []) {
  return {
    '@context': CONTEXT,
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: SITE_URL,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: 'en',
        publisher: person,
      },
      compact({
        '@type': 'Person',
        '@id': PERSON_ID,
        name: SITE_NAME,
        jobTitle: JOB_TITLE,
        description: SITE_DESCRIPTION,
        url: SITE_URL,
        sameAs,
      }),
    ],
  };
}

type ProfileOptions = {
  skills?: string[];
  certifications?: { name: string; provider?: string | null; url?: string | null }[];
  /** The role held now, if any. */
  currentRole?: { title: string; company: string } | null;
};

/** The home page: a profile of the author with skills, certifications and current employer. */
export function profilePage({ skills = [], certifications = [], currentRole }: ProfileOptions = {}) {
  return {
    '@context': CONTEXT,
    '@type': 'ProfilePage',
    '@id': `${SITE_URL}/#profile`,
    url: SITE_URL,
    name: `${SITE_NAME} | ${JOB_TITLE}`,
    inLanguage: 'en',
    isPartOf: { '@id': WEBSITE_ID },
    mainEntity: compact({
      '@type': 'Person',
      '@id': PERSON_ID,
      name: SITE_NAME,
      jobTitle: currentRole?.title ?? JOB_TITLE,
      knowsAbout: [...new Set(skills.map((skill) => skill.trim()).filter(Boolean))],
      worksFor: currentRole ? { '@type': 'Organization', name: currentRole.company } : undefined,
      hasCredential: certifications.map((certification) =>
        compact({
          '@type': 'EducationalOccupationalCredential',
          name: certification.name,
          credentialCategory: 'certification',
          url: certification.url,
          recognizedBy: certification.provider ? { '@type': 'Organization', name: certification.provider } : undefined,
        }),
      ),
    }),
  };
}

type ArticleOptions = {
  type: 'BlogPosting' | 'TechArticle';
  title: string | null;
  description?: string | null;
  /** Path of the page, e.g. "/blog/my-post". */
  path: string;
  /** Absolute URL of the article's image. */
  image?: string | null;
  published?: string | null;
  updated?: string | null;
  keywords?: string[];
  /** The topic the article is filed under. */
  section?: string | null;
  wordCount?: number;
};

/** One article or case study, written by the site's author. */
export function articleNode({ type, title, description, path, image, published, updated, keywords = [], section, wordCount }: ArticleOptions) {
  const url = absolute(path);
  return compact({
    '@context': CONTEXT,
    '@type': type,
    '@id': `${url}#article`,
    headline: title,
    description,
    datePublished: published,
    dateModified: modifiedDate(published, updated),
    image,
    url,
    mainEntityOfPage: url,
    inLanguage: 'en',
    keywords,
    articleSection: section,
    wordCount: wordCount && wordCount > 0 ? wordCount : undefined,
    author: person,
    publisher: person,
    isPartOf: { '@id': WEBSITE_ID },
  });
}

/** The trail from the home page to this page, first item first. */
export function breadcrumbs(items: { name: string; path: string }[]) {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

/**
 * The text of a JSON-LD script tag. "<" is written as \u003c so that no value,
 * such as a title containing "</script>", can end the tag early.
 */
export const serializeJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');
