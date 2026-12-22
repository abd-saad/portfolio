import { sentrySecurityUrl } from '@/lib/cspReport';

// Browsers post Content Security Policy reports here and this route passes
// them on to Sentry. The policy could name Sentry's address directly, but ad
// blockers that block that host would also stop the reports. Errors take the
// same kind of detour through /monitoring.

// "application/csp-report" is the older report-uri format, and
// "application/reports+json" the newer Reporting API one.
const REPORT_TYPES = new Set(['application/csp-report', 'application/reports+json', 'application/json']);

// A report is a few hundred bytes; a batch of them stays far below this.
const MAX_BYTES = 16 * 1024;

const done = (status = 204) => new Response(null, { status });

export async function POST(request: Request) {
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() ?? '';
  if (!REPORT_TYPES.has(contentType)) return done(415);
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return done(413);

  const body = await request.text();
  if (new TextEncoder().encode(body).length > MAX_BYTES) return done(413);
  if (body.trim().length === 0) return done(400);

  const target = sentrySecurityUrl(process.env.SENTRY_DSN || process.env.NEXT_PUBLIC_SENTRY_DSN);
  // Without Sentry (for example in a local build) the report is dropped.
  if (!target) return done();

  try {
    // Only the report and the browser's name are passed on, not the visitor's
    // address or cookies.
    const response = await fetch(target, {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'User-Agent': request.headers.get('user-agent') ?? '',
      },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    // Logged, because the browser gets 204 either way: without this, reports
    // that never arrive look the same as a policy nothing breaks.
    if (!response.ok) console.warn(`CSP report was not accepted by Sentry (status ${response.status})`);
  } catch {
    console.warn('CSP report could not be sent to Sentry');
  }
  // The browser ignores the answer, so it gets the same one either way.
  return done();
}
