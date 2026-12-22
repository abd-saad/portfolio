'use client';

import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Navigation } from './Navigation';

interface HeaderProps {
  sections: { section_type: string; enabled: boolean }[];
}

type Theme = 'dark' | 'light';

const readTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

export const Header: React.FC<HeaderProps> = ({ sections }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  const menuId = useId();
  const menuButton = useRef<HTMLButtonElement>(null);

  // Escape closes the mobile menu and returns focus to the button that opened it.
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsMenuOpen(false);
      menuButton.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isMenuOpen]);
  // The theme lives on the <html> element, where the script in the layout puts
  // it before the page is drawn. Reading it this way lets the server render the
  // dark button and the browser correct it afterwards without a mismatch.
  const theme = useSyncExternalStore<Theme>(subscribeToTheme, readTheme, () => 'dark');

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem('theme', nextTheme);
    } catch {
      // Storage can be blocked; the theme still changes for this visit.
    }
  };

  return (
    <header className="sticky top-0 z-50 py-3.5 backdrop-blur-[18px]">
      <div className="section-shell relative flex items-center justify-between gap-5 rounded-[18px] border border-[var(--line)] bg-[color-mix(in_srgb,var(--surface)_83%,transparent)] py-2.5 pl-[18px] pr-3 shadow-[0_12px_40px_rgba(0,0,0,.12)]">
        <Link
          href="/"
          // A link to the page you are already on does not scroll, so on the
          // homepage the logo returns to the top itself.
          onClick={(event) => {
            if (pathname !== '/') return;
            event.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex items-center gap-2.5 text-sm font-[760] tracking-[-.02em] text-[var(--text)]"
          aria-label="abd_saad.dev, go to homepage"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)] shadow-[0_0_22px_var(--accent)]" />
          abd_saad.dev
        </Link>

        <Navigation sections={sections} />

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="grid h-[38px] w-[38px] place-items-center rounded-[11px] border border-[var(--line)] bg-transparent text-[var(--muted)] transition hover:border-[var(--line-strong)] hover:bg-[var(--surface-3)] hover:text-[var(--text)]"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            className="grid h-[38px] w-[38px] place-items-center rounded-[11px] border border-[var(--line)] bg-transparent text-[var(--muted)] transition hover:border-[var(--line-strong)] hover:bg-[var(--surface-3)] hover:text-[var(--text)] md:hidden"
            onClick={() => setIsMenuOpen((value) => !value)}
            ref={menuButton}
            aria-label={isMenuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isMenuOpen}
            aria-controls={isMenuOpen ? menuId : undefined}
          >
            {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {isMenuOpen && (
          <div className="absolute left-0 right-0 top-[58px] md:hidden">
            <Navigation id={menuId} sections={sections} isMobile onItemClick={() => setIsMenuOpen(false)} />
          </div>
        )}
      </div>
    </header>
  );
};
