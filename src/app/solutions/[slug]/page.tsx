import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getSolutionBySlug, getSolutions } from '@/services';
import type { SolutionDetail } from '@/services/solutions';
import { isHomepageSectionEnabled } from '@/services/homepage';
import { uniqueSlugs } from '@/helper/slugify';
import { getShareableImageUrl } from '@/helper/storageUrl';
import { SITE_NAME, SITE_URL, pageMetadata } from '@/lib/site';
import { slugParams } from '@/lib/staticParams';
import { ContentsList } from '@/components/ui/ContentsList';
import { SolutionSectionContent } from '@/components/solutions/SolutionSectionContent';

interface SolutionPageProps {
  params: Promise<{ slug: string }>;
}

// Published solutions are built ahead of time; a slug published later is
// rendered on its first visit and then served from cache like the rest.
export async function generateStaticParams() {
  const solutions = await getSolutions();
  return slugParams(solutions.map((solution) => solution.slug));
}

// The case study's own image when other sites can load it, otherwise a card with
// its title, drawn by ./og-image/route.tsx.
const shareImage = (slug: string, solution: SolutionDetail) => {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return (
    getShareableImageUrl(solution.cover_image_url, projectUrl) ??
    getShareableImageUrl(solution.architecture_image_url, projectUrl) ??
    `${SITE_URL}/solutions/${slug}/og-image`
  );
};

export async function generateMetadata({ params }: SolutionPageProps): Promise<Metadata> {
  const enabled = await isHomepageSectionEnabled('solutions');
  if (!enabled) return { title: 'Solutions coming soon', robots: { index: false } };

  const { slug } = await params;
  const solution = await getSolutionBySlug(slug);

  if (!solution) return { title: 'Solution not found', robots: { index: false } };

  const title = solution.title ?? 'Solution';
  const description = solution.excerpt ?? undefined;

  return {
    title,
    description,
    ...pageMetadata({
      title,
      description,
      path: `/solutions/${slug}`,
      image: shareImage(slug, solution),
      article: { publishedTime: solution.published_at, modifiedTime: solution.updated_at },
    }),
  };
}

export default async function SolutionDetailPage({ params }: SolutionPageProps) {
  const enabled = await isHomepageSectionEnabled('solutions');
  if (!enabled) redirect('/#solutions');

  const { slug } = await params;
  const solution = await getSolutionBySlug(slug);
  if (!solution) notFound();

  const ids = uniqueSlugs(solution.sections.map((section) => section.title));
  const contents = solution.sections.map((section, index) => ({ id: ids[index], text: section.title }));

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: solution.title,
    description: solution.excerpt ?? undefined,
    datePublished: solution.published_at ?? undefined,
    dateModified: solution.updated_at ?? solution.published_at ?? undefined,
    image: shareImage(slug, solution),
    url: `${SITE_URL}/solutions/${slug}`,
    mainEntityOfPage: `${SITE_URL}/solutions/${slug}`,
    keywords: solution.technologies.map((technology) => technology.name),
    author: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
  };

  return (
    <article className="proto-section pt-10">
      {/* "<" is written as \u003c so text in a title can never close the script tag. */}
      <script type="application/ld+json">{JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
      <div className="section-shell">
        <header className="max-w-4xl border-b border-[var(--line)] pb-10">
          <p className="proto-kicker">{solution.category ?? 'Solution Case Study'}</p>
          <h1 className="mt-4 text-4xl font-semibold tracking-[-.045em] text-[var(--text)] md:text-6xl">{solution.title}</h1>
          {solution.excerpt && <p className="mt-5 max-w-3xl text-base leading-7 text-[var(--muted)] md:text-lg">{solution.excerpt}</p>}

          {solution.technologies.length > 0 && (
            <div className="mt-7 flex flex-wrap gap-2">
              {solution.technologies.map((technology) => (
                <span key={technology.id} className="rounded-lg border border-[var(--line)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-semibold text-[var(--muted)]">
                  {technology.name}
                </span>
              ))}
            </div>
          )}
        </header>

        <ContentsList label="In this case study" sections={contents} className="mt-10 max-w-4xl" />

        {solution.architecture_image_url && (
          <div className="mt-10 overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-3">
            <img src={solution.architecture_image_url} alt={`${solution.title} architecture`} decoding="async" className="h-auto w-full rounded-[14px]" />
          </div>
        )}

        <div className="mt-12 grid gap-12">
          {solution.sections.map((section, index) => (
            <section key={section.id} className="grid gap-4 border-b border-[var(--line)] pb-10 md:grid-cols-[220px_1fr]">
              <div>
                <h2 id={ids[index]} className="group scroll-mt-[100px] text-xl font-semibold tracking-[-.03em] text-[var(--text)]">
                  {section.title}
                  <a href={`#${ids[index]}`} aria-label="Link to this section" className="ml-2 text-[var(--muted-2)] opacity-0 transition hover:text-[var(--accent)] focus-visible:opacity-100 group-hover:opacity-100">
                    #
                  </a>
                </h2>
              </div>
              <div className="min-w-0">
                <SolutionSectionContent section={section} />
              </div>
            </section>
          ))}
        </div>

        {(solution.github_url || solution.demo_url) && (
          <footer className="mt-10 flex flex-wrap gap-5 text-sm font-bold">
            {solution.github_url && <a href={solution.github_url} target="_blank" rel="noopener noreferrer" className="text-[var(--text)] hover:text-[var(--accent)]">GitHub ↗</a>}
            {solution.demo_url && <a href={solution.demo_url} target="_blank" rel="noopener noreferrer" className="text-[var(--text)] hover:text-[var(--accent)]">Live demo ↗</a>}
          </footer>
        )}
      </div>
    </article>
  );
}
