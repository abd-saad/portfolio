import Link from 'next/link';
import { getHomepageWriting } from '@/services/writing';
import { ENTRY_TEXT } from '@/components/writing/WritingList';
import type { VisibleSection } from '@/types';
import { sectionKicker } from '@/helper/sectionKicker';

interface WritingSectionProps {
  content: VisibleSection;
  /** Position among the numbered homepage sections; omitted when unknown. */
  index?: number;
}

export const WritingSection = async ({ content, index }: WritingSectionProps) => {
  const entries = await getHomepageWriting(3);
  if (entries.length === 0) return null;

  return (
    <section id="writing" className="proto-section">
      <div className="section-shell">
        <div className="proto-section-head">
          <div>
            <p className="proto-kicker">{sectionKicker(index, 'Writing')}</p>
            <h2 className="proto-title">{content.title}</h2>
          </div>
          <p className="proto-intro">{content.subtitle}</p>
        </div>

        <div className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <article key={`${entry.type}-${entry.id}`} className="flex min-h-[300px] flex-col rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-[23px] transition hover:-translate-y-1 hover:border-[var(--line-strong)]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">
                <span className="text-[var(--accent)]">{ENTRY_TEXT[entry.type].label}</span>
                {entry.labels[0] && <span>{entry.labels[0]}</span>}
              </div>

              <h3 className="mt-6 text-xl font-semibold tracking-[-.03em] text-[var(--text)]">{entry.title}</h3>
              {entry.excerpt && <p className="mt-3 text-sm leading-6 text-[var(--muted)]">{entry.excerpt}</p>}

              <div className="mt-auto border-t border-[var(--line)] pt-5">
                <Link href={entry.href} className="text-[13px] font-bold text-[var(--text)] hover:text-[var(--accent)]">
                  {ENTRY_TEXT[entry.type].action}
                </Link>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-8 text-right">
          <Link href="/writing" className="text-sm font-bold text-[var(--text)] hover:text-[var(--accent)]">
            View all writing →
          </Link>
        </div>
      </div>
    </section>
  );
};
