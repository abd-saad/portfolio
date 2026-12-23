'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavigationProps {
  sections: { section_type: string; enabled: boolean }[];
  isMobile?: boolean;
  onItemClick?: () => void;
  id?: string;
}

function capitalize(str: string) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// Sections with a page of their own, and the addresses that belong to them:
// case studies and articles keep their own. Every other section is a part of the
// homepage, and so is one of these while it is switched off.
const SECTION_PAGES: Record<string, string[]> = { writing: ['/writing', '/solutions', '/blog'] };

export const Navigation: React.FC<NavigationProps> = ({ sections, isMobile = false, onItemClick, id }) => {
  const pathname = usePathname();

  const itemClassName = isMobile
    ? 'rounded-[10px] px-3 py-2.5 text-left text-[13px] font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-3)] hover:text-[var(--text)] aria-[current=page]:text-[var(--text)]'
    : 'rounded-[10px] px-[11px] py-2 text-[13px] font-semibold text-[var(--muted)] transition hover:bg-[var(--surface-3)] hover:text-[var(--text)] aria-[current=page]:text-[var(--text)]';

  return (
    <nav
      id={id}
      className={isMobile
        ? 'mx-3 flex flex-col gap-1 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-2.5 shadow-[var(--shadow)]'
        : 'hidden items-center gap-1 md:flex'}
      aria-label="Primary navigation"
    >
      {sections.map((section) => {
        const hasPage = section.enabled && section.section_type in SECTION_PAGES;
        const href = hasPage ? `/${section.section_type}` : `/#${section.section_type}`;
        const current = hasPage && SECTION_PAGES[section.section_type].some((path) => pathname === path || pathname.startsWith(`${path}/`));

        return (
          <Link
            key={section.section_type}
            href={href}
            onClick={onItemClick}
            className={itemClassName}
            title={section.enabled ? undefined : 'Coming soon'}
            aria-current={current ? 'page' : undefined}
          >
            {capitalize(section.section_type)}
          </Link>
        );
      })}
    </nav>
  );
};
