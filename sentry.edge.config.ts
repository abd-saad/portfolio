// This file configures the initialization of Sentry for edge features (middleware, edge routes, and so on).
// The config you add here will be used whenever one of the edge features is loaded.
// Note that this config is unrelated to the Vercel Edge Runtime and is also required when running locally.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { isReportingEnvironment } from "@/lib/sentryEnabled";

// Name fragments of headers, cookies and query parameters that carry an IP
// address or user identity.
const PERSONAL_KEYS = ['forwarded', '-ip', 'remote-', 'via', '-user'];

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  enabled: isReportingEnvironment(process.env.VERCEL_ENV),

  // Share of requests traced for performance monitoring: everything while
  // developing, one in five in production.
  tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1,

  // Collect no more than the previous SDK version did by default: no visitor
  // identity or IP address, no request bodies, no database queries, and none of
  // the headers, cookies or query parameters that can identify a visitor.
  dataCollection: {
    userInfo: false,
    cookies: { deny: PERSONAL_KEYS },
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
