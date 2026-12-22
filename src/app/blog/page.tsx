import type { Metadata } from 'next';
import { getBlogIndex } from '@/services';
import { BlogList } from '@/components/blog/BlogList';
import { BLOG_FEED_PATH, pageMetadata } from '@/lib/site';

const description = 'Technical notes and lessons on cloud infrastructure, Kubernetes, databases, observability, SRE, and production engineering.';

export const metadata: Metadata = {
  title: 'Blog',
  description,
  ...pageMetadata({ title: 'Blog', description, path: '/blog' }),
};

export default async function BlogPage() {
  const { posts, categories } = await getBlogIndex();

  return (
    <section className="proto-section pt-10">
      <div className="section-shell">
        <div className="proto-section-head">
          <div>
            <p className="proto-kicker">Engineering Notes</p>
            <h1 className="proto-title">Blog</h1>
          </div>
          <div>
            <p className="proto-intro">
              Notes from operating cloud infrastructure, Kubernetes platforms, databases, observability stacks, and production systems.
            </p>
            <a href={BLOG_FEED_PATH} className="mt-4 inline-block text-[13px] font-bold text-[var(--text)] hover:text-[var(--accent)]">
              Subscribe via RSS →
            </a>
          </div>
        </div>

        <BlogList posts={posts} categories={categories} />
      </div>
    </section>
  );
}
