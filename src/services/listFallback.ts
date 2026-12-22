import 'server-only';
import { captureException } from '@sentry/nextjs';

/**
 * Runs a cached list query and falls back to an empty list when it fails.
 *
 * The cached query must throw on a database error, so that the failure is never
 * stored in the cache. The fallback here applies to the current request only:
 * the next request tries the query again.
 */
export async function listOrEmpty<T>(read: () => Promise<T[]>, message: string): Promise<T[]> {
  try {
    return await read();
  } catch {
    // Report a fixed message; the original error may carry database details.
    captureException(new Error(message));
    return [];
  }
}
