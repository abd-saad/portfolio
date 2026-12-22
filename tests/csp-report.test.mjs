import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

const lib = load('src/lib/cspReport.ts');
const DSN = 'https://publickey@o1.ingest.example.test/42';
const TARGET = 'https://o1.ingest.example.test/api/42/security/?sentry_key=publickey';

// Loads the route with a stand-in for the network and a chosen DSN.
function setup(t, { dsn = DSN, fetchImpl } = {}) {
  const previous = { ...process.env };
  delete process.env.SENTRY_DSN;
  delete process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (dsn) process.env.SENTRY_DSN = dsn;
  t.after(() => { process.env = previous; });

  const forwarded = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    forwarded.push({ url, options });
    if (fetchImpl) return fetchImpl();
    return new Response(null, { status: 200 });
  });

  const route = load('src/app/api/csp-report/route.ts', { '@/lib/cspReport': lib });
  const post = (body, headers = {}) => route.POST(new Request('https://example.test/api/csp-report', {
    method: 'POST',
    headers: { 'content-type': 'application/csp-report', 'user-agent': 'TestBrowser/1.0', cookie: 'session=secret', 'x-forwarded-for': '203.0.113.9', ...headers },
    body,
  }));
  return { post, forwarded };
}

const report = JSON.stringify({ 'csp-report': { 'blocked-uri': 'https://example.com/x.js', 'violated-directive': 'script-src-elem' } });

test('the Sentry address is built from the DSN, and a bad DSN gives none', () => {
  assert.equal(lib.sentrySecurityUrl(DSN), TARGET);
  assert.equal(lib.sentrySecurityUrl(undefined), null);
  assert.equal(lib.sentrySecurityUrl('not a url'), null);
  assert.equal(lib.sentrySecurityUrl('https://o1.ingest.example.test/42'), null);
  assert.equal(lib.sentrySecurityUrl('https://publickey@o1.ingest.example.test/'), null);
});

test('a report is passed on unchanged, with the browser name but no visitor details', async t => {
  const { post, forwarded } = setup(t);
  const response = await post(report);
  assert.equal(response.status, 204);
  assert.equal(forwarded.length, 1);
  assert.equal(forwarded[0].url, TARGET);
  assert.equal(forwarded[0].options.method, 'POST');
  assert.equal(forwarded[0].options.body, report);
  assert.deepEqual(forwarded[0].options.headers, { 'Content-Type': 'application/csp-report', 'User-Agent': 'TestBrowser/1.0' });
});

test('the newer Reporting API format keeps its content type', async t => {
  const { post, forwarded } = setup(t);
  const batch = JSON.stringify([{ type: 'csp-violation', body: { blockedURL: 'https://example.com/x.js' } }]);
  const response = await post(batch, { 'content-type': 'application/reports+json; charset=utf-8' });
  assert.equal(response.status, 204);
  assert.equal(forwarded[0].options.headers['Content-Type'], 'application/reports+json');
  assert.equal(forwarded[0].options.body, batch);
});

test('other content types, empty bodies and oversized bodies are refused and not passed on', async t => {
  const { post, forwarded } = setup(t);
  assert.equal((await post(report, { 'content-type': 'text/plain' })).status, 415);
  assert.equal((await post('   ')).status, 400);
  assert.equal((await post('x'.repeat(16 * 1024 + 1))).status, 413);
  assert.equal(forwarded.length, 0);
});

test('without a DSN the report is dropped quietly', async t => {
  const { post, forwarded } = setup(t, { dsn: null });
  assert.equal((await post(report)).status, 204);
  assert.equal(forwarded.length, 0);
});

test('a failure to reach Sentry still answers 204 and is logged', async t => {
  const warnings = [];
  t.mock.method(console, 'warn', message => warnings.push(message));
  const { post, forwarded } = setup(t, { fetchImpl: () => { throw new Error('network down'); } });
  assert.equal((await post(report)).status, 204);
  assert.equal(forwarded.length, 1);
  assert.deepEqual(warnings, ['CSP report could not be sent to Sentry']);
});

test('a report that Sentry refuses still answers 204 and is logged', async t => {
  const warnings = [];
  t.mock.method(console, 'warn', message => warnings.push(message));
  const { post } = setup(t, { fetchImpl: () => new Response(null, { status: 429 }) });
  assert.equal((await post(report)).status, 204);
  assert.deepEqual(warnings, ['CSP report was not accepted by Sentry (status 429)']);
});

test('an accepted report logs nothing', async t => {
  const warnings = [];
  t.mock.method(console, 'warn', message => warnings.push(message));
  const { post } = setup(t);
  await post(report);
  assert.deepEqual(warnings, []);
});
