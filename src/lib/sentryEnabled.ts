/**
 * Whether errors are sent to Sentry: only from a Vercel production or preview
 * deployment, so that work on a local machine stays out of the live site's
 * reports. NODE_ENV cannot tell, because a local `pnpm start` is "production"
 * as well. Takes the value of VERCEL_ENV, which Vercel sets.
 */
export const isReportingEnvironment = (vercelEnv: string | undefined) =>
  vercelEnv === 'production' || vercelEnv === 'preview';
