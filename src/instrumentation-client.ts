// This file configures the initialization of Sentry on the client.
// The added config here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

// Name fragments of headers, cookies and query parameters that carry an IP
// address or user identity.
const PERSONAL_KEYS = ['forwarded', '-ip', 'remote-', 'via', '-user'];

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Add optional integrations for additional features
  integrations: [Sentry.replayIntegration()],

  // Share of requests traced for performance monitoring: everything while
  // developing, one in five in production.
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1,

  // Record session replays only for sessions that hit an error.
  replaysSessionSampleRate: 0,

  // Define how likely Replay events are sampled when an error occurs.
  replaysOnErrorSampleRate: 1.0,

  // Collect no more than the previous SDK version did by default: no visitor
  // identity or IP address, no request bodies, no database queries, and none of
  // the headers, cookies or query parameters that can identify a visitor.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: { request: { deny: PERSONAL_KEYS }, response: { deny: PERSONAL_KEYS } },
    httpBodies: [],
    urlQueryParams: { deny: PERSONAL_KEYS },
    genAI: { inputs: false, outputs: false },
    databaseQueryData: false,
    queues: false,
    graphQL: { document: true, variables: false },
    frameContextLines: 7,
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
