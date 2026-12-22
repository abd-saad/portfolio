import React from 'react';
import { cacheLife } from 'next/cache';
import { fetchSocialLinks } from '@/services/socialLinks';
import { SITE_NAME } from '@/lib/site';

// The year in the copyright line. Reading the clock is not allowed while a page
// is prerendered, so the value is cached and refreshed daily.
async function getCurrentYear() {
  'use cache';
  cacheLife('days');
  return new Date().getFullYear();
}

// Imported directly by the layout rather than through ./index: it reads the
// database, and the index is also loaded by pages that run in the browser.
export const Footer = async () => {
  const [links, currentYear] = await Promise.all([fetchSocialLinks(), getCurrentYear()]);

  return (
    <footer className="pb-12 pt-8">
      <div className="section-shell flex flex-col gap-5 border-t border-[var(--line)] pt-6 text-xs text-[var(--muted-2)] sm:flex-row sm:items-center sm:justify-between">
        <div>© {currentYear} {SITE_NAME}. Built around reliability, clarity, and craft.</div>
        {links.length > 0 && (
          <div className="flex flex-wrap gap-4">
            {links.map((link) => {
              const external = /^https?:\/\//i.test(link.href);
              return (
                <a
                  key={link.id}
                  href={link.href}
                  className="transition hover:text-[var(--text)]"
                  {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                >
                  {link.label}
                </a>
              );
            })}
          </div>
        )}
      </div>
    </footer>
  );
};
