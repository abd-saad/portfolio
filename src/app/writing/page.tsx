import type { Metadata } from 'next';
import { getWriting } from '@/services/writing';
import { WritingList } from '@/components/writing/WritingList';
import { BLOG_FEED_PATH, pageMetadata } from '@/lib/site';
import { breadcrumbs } from '@/lib/structuredData';
import { JsonLd } from '@/components/shared/JsonLd';

const description = 'Architecture case studies and technical notes on cloud infrastructure, Kubernetes, databases, observability, SRE, and production engineering.';

export const metadata: Metadata = {
  title: 'Writing',
  description,
  ...pageMetadata({ title: 'Writing', description, path: '/writing' }),
};

export default async function WritingPage() {
  const { entries, categories } = await getWriting();

  return (
    <section className="proto-section pt-10">
      <JsonLd data={breadcrumbs([{ name: 'Home', path: '/' }, { name: 'Writing', path: '/writing' }])} />
      <div className="section-shell">
        <div className="proto-section-head">
          <div>
            <p className="proto-kicker">Case Studies / Engineering Notes</p>
            <h1 className="proto-title">Writing</h1>
          </div>
          <div>
            <p className="proto-intro">
              Architecture case studies and notes from operating cloud infrastructure, Kubernetes platforms, databases, observability stacks, and production systems.
            </p>
            <a href={BLOG_FEED_PATH} className="mt-4 inline-block text-[13px] font-bold text-[var(--text)] hover:text-[var(--accent)]">
              Subscribe via RSS →
            </a>
          </div>
        </div>

        <WritingList entries={entries} categories={categories} />
      </div>
    </section>
  );
}
