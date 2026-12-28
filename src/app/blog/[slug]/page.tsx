import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getBlogPostBySlug, getBlogPosts } from '@/services';
import { MarkdownContent, headingOutline } from '@/components/ui/MarkdownContent';
import { ContentsList } from '@/components/ui/ContentsList';
import { getShareableImageUrl } from '@/helper/storageUrl';
import { readingTime, wordCount } from '@/helper/readingTime';
import { SITE_URL, pageMetadata } from '@/lib/site';
import { articleNode, breadcrumbs } from '@/lib/structuredData';
import { JsonLd } from '@/components/shared/JsonLd';
import { slugParams } from '@/lib/staticParams';

interface BlogPostPageProps {
  params: Promise<{ slug: string }>;
}

// Published posts are built ahead of time; a slug published later is rendered
// on its first visit and then served from cache like the rest.
export async function generateStaticParams() {
  const posts = await getBlogPosts();
  return slugParams(posts.map((post) => post.slug));
}

// The cover image when the article has one that other sites can load, otherwise
// a card with the article's title, drawn by ./og-image/route.tsx.
const shareImage = (slug: string, coverImageUrl: string | null) =>
  getShareableImageUrl(coverImageUrl, process.env.NEXT_PUBLIC_SUPABASE_URL) ?? `${SITE_URL}/blog/${slug}/og-image`;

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
      image: shareImage(slug, post.cover_image_url),
      article: { publishedTime: post.published_at, modifiedTime: post.updated_at },
    }),
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const post = await getBlogPostBySlug(slug);
  if (!post) notFound();

  const sections = headingOutline(post.content).filter((heading) => heading.level === 2);

  // The list is newest first, so the entry before this one is the newer article.
  const posts = (await getBlogPosts()).filter((item) => item.slug);
  const position = posts.findIndex((item) => item.slug === slug);
  const newer = position > 0 ? posts[position - 1] : null;
  const older = position !== -1 && position < posts.length - 1 ? posts[position + 1] : null;

  const path = `/blog/${slug}`;
  const jsonLd = [
    articleNode({
      type: 'BlogPosting',
      title: post.title,
      description: post.meta_description ?? post.excerpt,
      path,
      image: shareImage(slug, post.cover_image_url),
      published: post.published_at,
      updated: post.updated_at,
      keywords: post.categories.map((category) => category.name),
      section: post.categories[0]?.name,
      wordCount: wordCount(post.content),
    }),
    breadcrumbs([
      { name: 'Home', path: '/' },
      { name: 'Writing', path: '/writing' },
      { name: post.title ?? 'Article', path },
    ]),
  ];

  return (
    <article className="proto-section pt-10">
      <JsonLd data={jsonLd} />
      <div className="section-shell">
        <header className="mx-auto max-w-4xl border-b border-[var(--line)] pb-10">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">
            {post.categories.map((category) => (
              <Link key={category.id} href={`/blog/category/${category.slug}`} className="hover:text-[var(--accent)]">{category.name}</Link>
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
          <ContentsList label="In this article" sections={sections} className="mb-10" />

          <MarkdownContent content={post.content} headingAnchors />

          {(newer || older) && (
            <nav aria-label="More articles" className="mt-14 grid gap-3.5 border-t border-[var(--line)] pt-8 sm:grid-cols-2">
              {older ? <AdjacentArticle label="← Older" slug={older.slug} title={older.title} /> : <span />}
              {newer && <AdjacentArticle label="Newer →" slug={newer.slug} title={newer.title} alignEnd />}
            </nav>
          )}
        </div>
      </div>
    </article>
  );
}

function AdjacentArticle({ label, slug, title, alignEnd = false }: { label: string; slug: string | null; title: string | null; alignEnd?: boolean }) {
  return (
    <Link
      href={`/blog/${slug}`}
      className={`rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-5 transition hover:border-[var(--line-strong)] ${alignEnd ? 'sm:text-right' : ''}`}
    >
      <span className="block text-[11px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">{label}</span>
      <span className="mt-2 block text-sm font-semibold text-[var(--text)]">{title}</span>
    </Link>
  );
}
