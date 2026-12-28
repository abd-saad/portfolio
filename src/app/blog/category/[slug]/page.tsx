import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getBlogIndex } from '@/services';
import { articleEntries } from '@/services/writing';
import { WritingList } from '@/components/writing/WritingList';
import { pageMetadata } from '@/lib/site';
import { breadcrumbs } from '@/lib/structuredData';
import { JsonLd } from '@/components/shared/JsonLd';
import { slugParams } from '@/lib/staticParams';

interface BlogCategoryPageProps {
  params: Promise<{ slug: string }>;
}

// One page per category in use, built ahead of time. A category that gets its
// first article later is rendered on its first visit.
export async function generateStaticParams() {
  const { categories } = await getBlogIndex();
  return slugParams(categories.map((category) => category.slug));
}

export async function generateMetadata({ params }: BlogCategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { categories } = await getBlogIndex();
  const category = categories.find((item) => item.slug === slug);

  if (!category) return { title: 'Category not found', robots: { index: false } };

  const title = `${category.name} articles`;
  const description = `Articles about ${category.name}: notes and lessons from operating production systems.`;
  return { title, description, ...pageMetadata({ title, description, path: `/blog/category/${slug}` }) };
}

export default async function BlogCategoryPage({ params }: BlogCategoryPageProps) {
  const { slug } = await params;
  const { posts, categories } = await getBlogIndex();
  const category = categories.find((item) => item.slug === slug);
  if (!category) notFound();

  const inCategory = posts.filter((post) => post.categories.some((item) => item.id === category.id));

  return (
    <section className="proto-section pt-10">
      <JsonLd
        data={breadcrumbs([
          { name: 'Home', path: '/' },
          { name: 'Writing', path: '/writing' },
          { name: category.name, path: `/blog/category/${slug}` },
        ])}
      />
      <div className="section-shell">
        <div className="proto-section-head">
          <div>
            <p className="proto-kicker">Engineering Notes</p>
            <h1 className="proto-title">{category.name}</h1>
          </div>
          <p className="proto-intro">
            {inCategory.length === 1 ? 'One article' : `${inCategory.length} articles`} in this category.
          </p>
        </div>

        <WritingList entries={articleEntries(inCategory)} categories={categories} activeCategory={slug} />
      </div>
    </section>
  );
}
