import { shareCard } from '@/lib/shareCard';

// The default link-preview card, used wherever a page has no image of its own.
// It is a plain route rather than an `opengraph-image` file because file-based
// metadata always wins over a page's own `openGraph.images`, which would stop
// blog posts and solutions from showing their cover image.
export const dynamic = 'force-static';

export function GET() {
  return shareCard();
}
