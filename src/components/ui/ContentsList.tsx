type ContentsListProps = {
  label: string;
  /** The sections of the page, each with the id its heading carries. */
  sections: { id: string; text: string }[];
  className?: string;
};

// Shorter pages do not need a contents list.
const MIN_SECTIONS = 3;
// Longer lists are set in two columns where there is room.
const TWO_COLUMNS_ABOVE = 6;

/** Links to the sections of a page, or nothing when there are only a few. */
export function ContentsList({ label, sections, className = '' }: ContentsListProps) {
  if (sections.length < MIN_SECTIONS) return null;

  return (
    <nav aria-label="Contents" className={`rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-5 ${className}`.trim()}>
      <p className="text-[11px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">{label}</p>
      <ol className={`mt-3 -mb-2 list-none p-0 text-sm ${sections.length > TWO_COLUMNS_ABOVE ? 'sm:columns-2' : ''}`.trim()}>
        {sections.map((section) => (
          <li key={section.id} className="break-inside-avoid pb-2">
            <a href={`#${section.id}`} className="text-[var(--muted)] hover:text-[var(--accent)]">{section.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
