import { getSolutionBySlug, getSolutions } from '@/services';
import { isHomepageSectionEnabled } from '@/services/homepage';
import { shareCard } from '@/lib/shareCard';
import { slugParams } from '@/lib/staticParams';

// The link-preview card of a case study that has no image of its own: its title
// on the site's card. Built ahead of time for published ones, like their pages.
export async function generateStaticParams() {
  const solutions = await getSolutions();
  return slugParams(solutions.map((solution) => solution.slug));
}

export async function GET(_request: Request, { params }: RouteContext<'/solutions/[slug]/og-image'>) {
  const { slug } = await params;
  const enabled = await isHomepageSectionEnabled('solutions');
  const solution = enabled ? await getSolutionBySlug(slug) : null;
  if (!solution?.title) return new Response('Not found', { status: 404 });

  return shareCard(solution.title);
}
