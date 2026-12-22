import { validateEnv } from '@/lib/env'
validateEnv()

import type { Metadata } from 'next'
import Script from 'next/script'
import { Inter } from 'next/font/google'
import './globals.css'
import { Header, Footer } from '@/components/shared'
import { getHomepage } from '@/services/homepage'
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
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: SITE_NAME,
  jobTitle: JOB_TITLE,
  description:
      'Experienced DevOps Engineer specializing in cloud infrastructure, automation, and scalable solutions',
  url: SITE_URL,
  sameAs: [
    'https://github.com/abd-saad',
    'https://linkedin.com/in/abdullah-saad-93a0181b3',
  ],
}
const themeScript = `
(function() {
  try {
    const savedTheme = localStorage.getItem('theme');
    const theme =
      savedTheme === 'light' || savedTheme === 'dark'
        ? savedTheme
        : 'dark';

    document.documentElement.dataset.theme = theme;
  } catch (_) {
    document.documentElement.dataset.theme = 'dark';
  }
})();
`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const homepageSections = await getHomepage();
  const navSections = homepageSections
    .filter(s => typeof s.section_type === 'string' && s.section_type !== 'hero')
    .map(s => ({
      section_type: s.section_type as string,
      enabled: s.enabled === true,
    }));

  return (
    <html lang="en" data-theme="dark" data-scroll-behavior="smooth">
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
        <Footer sections={navSections} />
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  )
}