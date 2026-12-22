import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBlogPostBySlug, getBlogPosts } from '@/services';
import { MarkdownContent } from '@/components/ui/MarkdownContent';
import { getShareableImageUrl } from '@/helper/storageUrl';
import { readingTime } from '@/helper/readingTime';
import { SITE_NAME, SITE_URL, pageMetadata } from '@/lib/site';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// Published posts are built ahead of time; a slug published later is rendered
// on its first visit and then served from cache like the rest.
export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return posts.flatMap((post) => (post.slug ? [{ slug: post.slug }] : []));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);

  if (!post) return { title: 'Article not found', robots: { index: false } };

  const title = post.meta_title ?? post.title ?? 'Article';
  const description = post.meta_description ?? post.excerpt ?? undefined;

  return {
    // A custom meta title is used exactly as written, without the site suffix.
    title: post.meta_title ? { absolute: post.meta_title } : title,
    description,
    ...pageMetadata({
      title,
      description,
      path: `/blog/${slug}`,
      image: getShareableImageUrl(post.cover_image_url, process.env.NEXT_PUBLIC_SUPABASE_URL),
      article: { publishedTime: post.published_at, modifiedTime: post.updated_at },
    }),
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.meta_description ?? post.excerpt ?? undefined,
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at ?? post.published_at ?? undefined,
    image: getShareableImageUrl(post.cover_image_url, process.env.NEXT_PUBLIC_SUPABASE_URL) ?? undefined,
    url: `${SITE_URL}/blog/${slug}`,
    mainEntityOfPage: `${SITE_URL}/blog/${slug}`,
    author: { '@type': 'Person', name: SITE_NAME, url: SITE_URL },
  };

  return (
    <article className="proto-section pt-10">
      {/* "<" is written as \u003c so text in a title can never close the script tag. */}
      <script type="application/ld+json">{JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
      <div className="section-shell">
        <header className="mx-auto max-w-4xl border-b border-[var(--line)] pb-10">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">
            {post.categories.map((category) => (
              <span key={category.id}>{category.name}</span>
            ))}
            {post.published_at && (
              <span>{new Date(post.published_at).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            )}
            <span>{readingTime(post.content)} min read</span>
          </div>

          <h1 className="mt-4 text-4xl font-semibold tracking-[-.045em] text-[var(--text)] md:text-6xl">{post.title}</h1>
          {post.excerpt && <p className="mt-5 text-base leading-7 text-[var(--muted)] md:text-lg">{post.excerpt}</p>}
        </header>

        {post.cover_image_url && (
          <div className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-3">
            <img src={post.cover_image_url} alt={post.title ?? 'Blog cover'} decoding="async" className="h-auto w-full rounded-[14px]" />
          </div>
        )}

        <div className="mx-auto mt-12 max-w-3xl">
          <MarkdownContent content={post.content} />
        </div>
      </div>
    </article>
  );
}
