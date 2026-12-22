import assert from 'node:assert/strict';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

const { escapeHtml } = load('src/helper/escapeHtml.ts');
const template = load('src/components/ui/EmailTemplate.tsx', { '@/helper/escapeHtml': { escapeHtml } });

test('escapes the five HTML-significant characters', () => {
  assert.equal(escapeHtml(`<a href="x" title='y'>&</a>`), '&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;');
  assert.equal(escapeHtml('plain text'), 'plain text');
});

test('email template renders visitor input as text, never as markup', () => {
  const html = template.EmailTemplate({
    name: '<script>alert(1)</script>',
    email: 'a@b.co',
    company: '"><img src=x onerror=1>',
    message: 'line one\n<b>bold</b> & more',
  });
  assert.doesNotMatch(html, /<script>|<img|<b>bold/);
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes('&quot;&gt;&lt;img src=x onerror=1&gt;'));
  assert.ok(html.includes('line one<br/>&lt;b&gt;bold&lt;/b&gt; &amp; more'));
  assert.ok(html.includes('href="mailto:a@b.co"'));
});

let nextIp = 1;
function setup(t, { sendResult = { error: null } } = {}) {
  const previous = { ...process.env };
  process.env.CONTACT_EMAIL = 'owner@example.test';
  process.env.RESEND_API_KEY = 'test-only-key';
  t.after(() => { process.env = previous; });
  const sent = [];
  const messages = [];
  class Resend {
    constructor() {
      this.emails = { send: async payload => { sent.push(payload); return sendResult; } };
    }
  }
  const route = load('src/app/api/contact/route.ts', {
    resend: { Resend },
    '@sentry/nextjs': { captureMessage: message => messages.push(message) },
    '@/components/ui/EmailTemplate': template,
  });
  const ip = `203.0.113.${nextIp++}`;
  const post = body => route.POST(new Request('https://example.test/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
  return { post, sent, messages };
}

const valid = { name: 'Ada', email: 'ada@example.com', company: 'Acme', message: 'Hello there' };

test('sends a valid message with escaped content and a reply-to address', async t => {
  const { post, sent } = setup(t);
  const response = await post({ ...valid, name: 'Ada <b>' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].replyTo, 'ada@example.com');
  assert.deepEqual(sent[0].to, ['owner@example.test']);
  assert.ok(sent[0].html.includes('Ada &lt;b&gt;'));
});

test('rejects malformed and non-object bodies with 400', async t => {
  // A fresh route (and address) per body keeps the rate limiter out of the way.
  for (const body of ['{not json', '"text"', '[]', 'null']) {
    const { post, sent } = setup(t);
    assert.equal((await post(body)).status, 400, body);
    assert.equal(sent.length, 0);
  }
});

test('rejects invalid fields', async t => {
  for (const body of [
    { ...valid, name: '' },
    { ...valid, name: 'Ada\r\nBcc: x@y.z' },
    { ...valid, name: 'a'.repeat(101) },
    { ...valid, email: 'not-an-email' },
    { ...valid, email: 'a@b.co?subject=x' },
    { ...valid, email: 'a"b@c.co' },
    { ...valid, email: 'a<b>@c.co' },
    { ...valid, company: 'c'.repeat(101) },
    { ...valid, company: 42 },
    { ...valid, message: '   ' },
    { ...valid, message: 'm'.repeat(5001) },
  ]) {
    const { post, sent } = setup(t);
    const response = await post(body);
    assert.equal(response.status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(typeof (await response.json()).error, 'string');
    assert.equal(sent.length, 0);
  }
});

test('a filled honeypot reports success, sends nothing, and is recorded', async t => {
  const { post, sent, messages } = setup(t);
  const response = await post({ ...valid, website: 'https://spam.test' });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { success: true });
  assert.equal(sent.length, 0);
  assert.equal(messages.length, 1);
  assert.doesNotMatch(messages[0], /Hello there|ada@example\.com/);
});

test('limits one address to three requests per window', async t => {
  const { post, sent } = setup(t);
  for (let i = 0; i < 3; i++) assert.equal((await post(valid)).status, 200);
  const blocked = await post(valid);
  assert.equal(blocked.status, 429);
  assert.match((await blocked.json()).error, /Too many requests/);
  assert.equal(sent.length, 3);
});

test('reports a provider failure without leaking it', async t => {
  const { post } = setup(t, { sendResult: { error: { message: 'provider secret detail' } } });
  t.mock.method(console, 'error', () => {});
  const response = await post(valid);
  assert.equal(response.status, 500);
  assert.doesNotMatch(JSON.stringify(await response.json()), /provider secret detail/);
});
