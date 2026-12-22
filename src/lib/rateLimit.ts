// Best-effort rate limiter for the contact form: at most 3 requests per IP
// address per 10 minutes. The map lives in one server instance's memory, so the
// limit is per instance and resets on a cold start. It slows down casual abuse;
// it is not a hard guarantee.
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT = 3;
const WINDOW_MS = 10 * 60 * 1000;
// Above this many addresses, entries whose window has passed are removed, so
// the map cannot keep growing for as long as the instance lives.
const SWEEP_ABOVE = 500;

export function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateLimitMap.size > SWEEP_ABOVE) {
    for (const [key, value] of rateLimitMap) {
      if (now > value.resetAt) rateLimitMap.delete(key);
    }
  }
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  if (entry.count >= RATE_LIMIT) return true;
  entry.count++;
  return false;
}

/** Number of addresses being tracked. */
export const rateLimitSize = () => rateLimitMap.size;
