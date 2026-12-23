import { validateEnv } from '@/lib/env'
validateEnv()

import type { Metadata } from 'next'
import Script from 'next/script'
import { Inter } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/shared'
import { Footer } from '@/components/shared/Footer'
import { getVisibleHomepage } from '@/services/writing'
import { fetchSocialLinks } from '@/services/socialLinks'
import { profileLinks } from '@/helper/profileLinks'
import { JOB_TITLE, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, pageMetadata } from '@/lib/site'
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

const inter = Inter({ subsets: ['latin'] })

// Site-wide defaults. Canonical URLs are set per page: anything placed here is
// inherited, and an inherited canonical would mark every page as a copy of the
// homepage.
const { openGraph, twitter } = pageMetadata({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: '/' })

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: 'DevOps Engineer, Cloud Architecture, AWS, Kubernetes, CI/CD, Infrastructure as Code, Docker, Terraform',
  authors: [{ name: SITE_NAME }],
  openGraph,
  twitter,
}
const person = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE_NAME,
  jobTitle: JOB_TITLE,
  description:
      'Experienced DevOps Engineer specializing in cloud infrastructure, automation, and scalable solutions',
  url: SITE_URL,
}
// Runs before the page is drawn: a saved choice wins, then the system setting,
// then dark.
const themeScript = `
(function() {
  var theme = 'dark';
  try {
    var saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') theme = saved;
    else if (window.matchMedia('(prefers-color-scheme: light)').matches) theme = 'light';
  } catch (_) {}
  document.documentElement.dataset.theme = theme;
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [homepageSections, socialLinks] = await Promise.all([getVisibleHomepage(), fetchSocialLinks()]);
  // The profiles search engines should connect to this person: the same links
  // the site shows, so there is one list to keep up to date.
  const sameAs = profileLinks(socialLinks);
  const jsonLd = sameAs.length > 0 ? { ...person, sameAs } : person;
  const navSections = homepageSections
    .filter(s => typeof s.section_type === 'string' && s.section_type !== 'hero')
    .map(s => ({
      section_type: s.section_type as string,
      enabled: s.enabled === true,
    }));

  return (
    // data-theme is set by the script below, not here: an attribute written by
    // React would be reset to the server's value when the page loads.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script type="application/ld+json">
          {JSON.stringify(jsonLd)}
        </script>
      </head>
      <body className={inter.className}>
        <a href="#main" className="skip-link">Skip to content</a>
        <Script
            id="theme-init"
            strategy="beforeInteractive"
        >
          {themeScript}
        </Script>
        <Header sections={navSections} />
        <main id="main" className="min-h-screen">
          {children}
        </main>
        <Footer />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  )
}