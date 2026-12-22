const REQUIRED_ENV_VARS = [
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_SECRET_KEY',
  'CONTACT_EMAIL',
  'RESEND_API_KEY',
  'SENTRY_DSN',
] as const;
// SENTRY_AUTH_TOKEN is not listed: only the build uses it, to upload source
// maps, and the site runs without it.

export function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}
