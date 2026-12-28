import { validateEnv } from '@/lib/env'
validateEnv()

import type { Metadata } from 'next'
import Script from 'next/script'
import { Inter } from 'next/font/google'
import './globals.css'
import { Header, JsonLd } from '@/components/shared'
import { Footer } from '@/components/shared/Footer'
import { getVisibleHomepage } from '@/services/writing'
import { fetchSocialLinks } from '@/services/socialLinks'
import { profileLinks } from '@/helper/profileLinks'
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL, pageMetadata } from '@/lib/site'
import { siteGraph } from '@/lib/structuredData'
import { Analytics } from "@vercel/analytics/next"
import { SpeedInsights } from "@vercel/speed-insights/next"

const inter = Inter({ subsets: ['latin'] })

// Site-wide defaults. Canonical URLs are set per page: anything placed here is
// inherited, and an inherited canonical would mark every page as a copy of the
// homepage.
const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim()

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
  // Search results may show full-size image previews and snippets of any
  // length. A page that sets its own `robots` (a missing article, say) replaces
  // all of this.
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 },
  },
  // Proves ownership of the site to Google Search Console. Sent only when the
  // token is set, so the site works the same without one.
  ...(googleVerification ? { verification: { google: googleVerification } } : {}),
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
        <JsonLd data={siteGraph(sameAs)} />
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