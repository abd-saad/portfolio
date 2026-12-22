/**
 * The Sentry project's address for security reports, built from its DSN. The
 * key in it is the public one that the browser bundle already contains.
 * Returns null without a usable DSN.
 */
export function sentrySecurityUrl(dsn: string | undefined): string | null {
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
