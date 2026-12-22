import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== 'production';

// Content Security Policy, sent in report-only mode: the browser logs anything
// that breaks it to the console and to Sentry but blocks nothing. Once no
// reports arrive, change CSP_HEADER below to "Content-Security-Policy" to enforce it.
//
// It has no nonces on purpose. A nonce is different on every request, which
// would stop pages from being served from cache. That is why inline scripts
// (the theme switch and structured data) need 'unsafe-inline'.
//
// Solution pages can draw an Excalidraw diagram in the browser. That library
// uses eval, compiles WebAssembly and downloads its fonts from esm.sh. These
// are allowed on every page, not only on solution pages: moving between pages
// inside the site keeps the policy of the page that was loaded first, so a
// per-page exception would not apply to a visitor who arrived somewhere else.
// Where browsers send a report when a page breaks the policy: the Sentry
// project's security endpoint, built from the DSN. The key in it is the public
// one that the browser bundle already contains. Without a DSN (for example in
// CI) no reporting address is added.
function cspReportUrl(dsn: string | undefined): string | null {
  if (!dsn) return null;
  try {
    const { protocol, host, pathname, username } = new URL(dsn);
    const projectId = pathname.replace(/^\/+|\/+$/g, '');
    if (!username || !projectId) return null;
    return `${protocol}//${host}/api/${projectId}/security/?sentry_key=${username}`;
  } catch {
    return null;
  }
}

const reportUrl = cspReportUrl(process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN);

const contentSecurityPolicy = [
  "default-src 'self'",
  // In development, Vercel Analytics loads a debug script from its own host.
  `script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'${isDev ? ' https://va.vercel-scripts.com' : ''}`,
  "style-src 'self' 'unsafe-inline'",
  // Cover images and badges come from other https hosts; diagrams are data URLs.
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://esm.sh",
  // Sentry goes through the same-origin /monitoring tunnel.
  `connect-src 'self' https://esm.sh${isDev ? ' ws: wss:' : ''}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // "report-uri" is the older form and "report-to" the newer one; browsers
  // that know the newer one use it and ignore the other.
  ...(reportUrl ? [`report-uri ${reportUrl}`, 'report-to csp-endpoint'] : []),
].join('; ');

const CSP_HEADER = 'Content-Security-Policy-Report-Only';

const securityHeaders = [
  // Browsers must not guess a file's type from its content.
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Other sites learn the origin of a visitor coming from here, not the full URL.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // No site may show this one inside a frame (clickjacking).
  { key: 'X-Frame-Options', value: 'DENY' },
  // The site uses none of these device features.
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: CSP_HEADER, value: contentSecurityPolicy },
  // Names the address that "report-to" above refers to.
  ...(reportUrl ? [{ key: 'Reporting-Endpoints', value: `csp-endpoint="${reportUrl}"` }] : []),
];

const nextConfig: NextConfig = {
  // Pages are prerendered as a static shell, and anything that must be read at
  // request time streams into it.
  cacheComponents: true,
  // Off on purpose. With it on, the first visit to a blog or solution address
  // that was not built ahead of time is answered with a loading shell, so the
  // response is already "200 OK" before the page can find out that nothing
  // exists there: unknown addresses stop returning 404. With it off, that
  // first visit waits for the page, gets the right status, and is cached.
  partialPrefetching: false,
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
  // The browser bundle only sees NEXT_PUBLIC_ variables. A Sentry DSN is safe to
  // publish, so fall back to the server's value when no public one is set.
  env: {
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN || '',
  },
  images: {
    formats: ['image/webp'],
    minimumCacheTTL: 3600,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.credly.com",
      },
      {
        protocol: "https",
        hostname: "www.credly.com",
      }
    ]
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "abdullah-saad",

  project: "portfolio",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  },
});
