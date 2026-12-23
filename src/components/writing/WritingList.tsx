import Link from 'next/link';
import type { Writing, WritingEntry } from '@/services/writing';

type WritingListProps = {
  entries: WritingEntry[];
  categories: Writing['categories'];
  /** Slug of the topic being shown; omitted on the page with every entry. */
  activeCategory?: string;
};

export const ENTRY_TEXT: Record<WritingEntry['type'], { label: string; action: string }> = {
  'case-study': { label: 'Case study', action: 'View case study →' },
  article: { label: 'Article', action: 'Read article →' },
};

const chipClass =
  'rounded-full border border-[var(--line)] px-3 py-1.5 text-[12px] font-semibold text-[var(--muted)] transition hover:border-[var(--line-strong)] hover:text-[var(--text)] aria-[current=page]:border-[var(--accent)] aria-[current=page]:text-[var(--text)]';

/** The topic links and cards shared by /writing and the topic pages. */
export function WritingList({ entries, categories, activeCategory }: WritingListProps) {
  return (
    <>
      {categories.length > 0 && (
        <nav aria-label="Topics" className="mb-8 flex flex-wrap gap-2">
          <Link href="/writing" className={chipClass} aria-current={activeCategory ? undefined : 'page'}>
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

      {entries.length === 0 ? (
        <div className="rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-8 text-sm leading-6 text-[var(--muted)]">
          Case studies and articles are being prepared and will appear here once published.
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {entries.map((entry) => (
            <article key={`${entry.type}-${entry.id}`} className="flex min-h-[260px] flex-col rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-[24px] transition hover:-translate-y-1 hover:border-[var(--line-strong)]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">
                <span className="text-[var(--accent)]">{ENTRY_TEXT[entry.type].label}</span>
                {entry.published_at && (
                  <span>{new Date(entry.published_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                )}
                {entry.minutes !== undefined && <span>{entry.minutes} min read</span>}
                {entry.labels.map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <h2 className="mt-6 text-2xl font-semibold tracking-[-.035em] text-[var(--text)]">{entry.title}</h2>
              {entry.excerpt && <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">{entry.excerpt}</p>}
              <div className="mt-auto border-t border-[var(--line)] pt-5">
                <Link href={entry.href} className="text-sm font-bold text-[var(--text)] hover:text-[var(--accent)]">
                  {ENTRY_TEXT[entry.type].action}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
