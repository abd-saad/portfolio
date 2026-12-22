import Link from 'next/link';
import type { BlogIndex } from '@/services/blog';
import { readingTime } from '@/helper/readingTime';

type BlogListProps = {
  posts: BlogIndex['posts'];
  categories: BlogIndex['categories'];
  /** Slug of the category being shown; omitted on the page with every article. */
  activeCategory?: string;
};

const chipClass =
  'rounded-full border border-[var(--line)] px-3 py-1.5 text-[12px] font-semibold text-[var(--muted)] transition hover:border-[var(--line-strong)] hover:text-[var(--text)] aria-[current=page]:border-[var(--accent)] aria-[current=page]:text-[var(--text)]';

/** The category links and article cards shared by /blog and its category pages. */
export function BlogList({ posts, categories, activeCategory }: BlogListProps) {
  return (
    <>
      {categories.length > 0 && (
        <nav aria-label="Categories" className="mb-8 flex flex-wrap gap-2">
          <Link href="/blog" className={chipClass} aria-current={activeCategory ? undefined : 'page'}>
            All
          </Link>
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/blog/category/${category.slug}`}
              className={chipClass}
              aria-current={category.slug === activeCategory ? 'page' : undefined}
            >
              {category.name} <span className="text-[var(--muted-2)]">{category.count}</span>
            </Link>
          ))}
        </nav>
      )}

      {posts.length === 0 ? (
        <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-8 text-sm leading-6 text-[var(--muted)]">
          Articles are being prepared and will appear here once published.
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {posts.map((post) => (
            <article key={post.id} className="flex min-h-[260px] flex-col rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-[24px] transition hover:-translate-y-1 hover:border-[var(--line-strong)]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">
                <span>{post.published_at ? new Date(post.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Article'}</span>
                <span>{readingTime(post.content)} min read</span>
                {post.categories.map((category) => (
                  <span key={category.id}>{category.name}</span>
                ))}
              </div>
              <h2 className="mt-6 text-2xl font-semibold tracking-[-.035em] text-[var(--text)]">{post.title}</h2>
              {post.excerpt && <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">{post.excerpt}</p>}
              <div className="mt-auto border-t border-[var(--line)] pt-5">
                <Link href={`/blog/${post.slug}`} className="text-sm font-bold text-[var(--text)] hover:text-[var(--accent)]">
                  Read article →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
