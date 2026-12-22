// Loaded on its own by src/instrumentation-client.ts. Importing only this one
// name lets the bundler put Session Replay in a separate file and leave the
// rest of the Sentry SDK out of it.
export { replayIntegration } from '@sentry/nextjs';
