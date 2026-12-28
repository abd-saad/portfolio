import { load } from './load.mjs';

// The real site settings, structured data builders and script component, for
// tests of pages that publish structured data.
export function seoModules() {
  const site = load('src/lib/site.ts');
  const structuredData = load('src/lib/structuredData.ts', { '@/lib/site': site });
  return {
    '@/lib/site': site,
    '@/lib/structuredData': structuredData,
    '@/components/shared/JsonLd': load('src/components/shared/JsonLd.tsx', { '@/lib/structuredData': structuredData }),
  };
}

/** Every structured data entry in a page's HTML, parsed. */
export const structuredData = html =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
