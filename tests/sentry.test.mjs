import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

const { isReportingEnvironment } = load('src/lib/sentryEnabled.ts');

test('errors are reported from Vercel deployments only, not from a local machine', () => {
  assert.equal(isReportingEnvironment('production'), true);
  assert.equal(isReportingEnvironment('preview'), true);
  assert.equal(isReportingEnvironment('development'), false);
  assert.equal(isReportingEnvironment(undefined), false);
  assert.equal(isReportingEnvironment(''), false);
});

for (const file of ['sentry.server.config.ts', 'sentry.edge.config.ts']) {
  test(`${file} turns reporting on and off with the environment`, t => {
    const previous = process.env.VERCEL_ENV;
    t.after(() => { if (previous === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = previous; });
    const enabled = value => {
      if (value === undefined) delete process.env.VERCEL_ENV; else process.env.VERCEL_ENV = value;
      let options;
      load(file, {
        '@sentry/nextjs': { init: value => { options = value; } },
        '@/lib/sentryEnabled': { isReportingEnvironment },
      });
      return options.enabled;
    };
    assert.equal(enabled('production'), true);
    assert.equal(enabled(undefined), false);
  });
}
