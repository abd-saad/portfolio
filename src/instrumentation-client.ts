// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Add optional integrations for additional features
  integrations: [Sentry.replayIntegration()],

  // Share of requests traced for performance monitoring: everything while
  // developing, one in five in production.
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1,
  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Record session replays only for sessions that hit an error.
  replaysSessionSampleRate: 0,

  // Define how likely Replay events are sampled when an error occurs.
  replaysOnErrorSampleRate: 1.0,

  // Do not attach visitor IP addresses, cookies or request bodies to events.
  sendDefaultPii: false,
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
