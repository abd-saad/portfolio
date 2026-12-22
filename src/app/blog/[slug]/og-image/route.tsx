import { getBlogPostBySlug, getBlogPosts } from '@/services';
import { shareCard } from '@/lib/shareCard';
import { slugParams } from '@/lib/staticParams';

// The link-preview card of an article that has no cover image: its title on
// the site's card. Built ahead of time for published articles, like their pages.
export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return slugParams(posts.map((post) => post.slug));
}

export async function GET(_request: Request, { params }: RouteContext<'/blog/[slug]/og-image'>) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post?.title) return new Response('Not found', { status: 404 });

  return shareCard(post.title);
}
