import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { load } from './helpers/load.mjs';

const dependency = createRequire(import.meta.url);
const React = dependency('react');
const { renderToStaticMarkup } = dependency('react-dom/server');
const { slugify, uniqueSlugs } = load('src/helper/slugify.ts');
const { MarkdownContent, headingOutline } = load('src/components/ui/MarkdownContent.tsx', {
  '@/helper/slugify': { slugify, uniqueSlugs },
  '@/lib/highlight': load('src/lib/highlight.ts'),
  './CopyButton': { CopyButton: () => null },
});

// Renders Markdown to HTML without class attributes or the outer wrapper, so
// the assertions read as plain markup.
function html(content) {
  return renderToStaticMarkup(React.createElement(MarkdownContent, { content }))
    .replace(/ class="[^"]*"/g, '')
    .replace(/^<div>|<\/div>$/g, '');
}

test('underscores and asterisks inside words are left alone', () => {
  assert.equal(html('Set SENTRY_AUTH_TOKEN and RESEND_API_KEY first.'), '<p>Set SENTRY_AUTH_TOKEN and RESEND_API_KEY first.</p>');
  assert.equal(html('Compute 2*3 and 4*5 here.'), '<p>Compute 2*3 and 4*5 here.</p>');
  assert.equal(html('A lone * star and a lone _ underscore.'), '<p>A lone * star and a lone _ underscore.</p>');
});

test('emphasis, bold, strikethrough and inline code still work', () => {
  assert.equal(html('An *italic* and _italic_ word.'), '<p>An <em>italic</em> and <em>italic</em> word.</p>');
  assert.equal(html('A **bold** and __bold__ word.'), '<p>A <strong>bold</strong> and <strong>bold</strong> word.</p>');
  assert.equal(html('An ~~old~~ value.'), '<p>An <del>old</del> value.</p>');
  assert.equal(html('Run `kubectl get_pods *` now.'), '<p>Run <code>kubectl get_pods *</code> now.</p>');
  assert.equal(html('**Bold with `code` inside**'), '<p><strong>Bold with <code>code</code> inside</strong></p>');
});

test('a bare URL becomes a link and keeps its underscores', () => {
  assert.equal(
    html('See https://example.com/a_b/c_d now.'),
    '<p>See <a href="https://example.com/a_b/c_d" target="_blank" rel="noopener noreferrer">https://example.com/a_b/c_d</a> now.</p>',
  );
});

test('a link keeps balanced parentheses in its URL', () => {
  assert.equal(
    html('Read [the page](https://en.wikipedia.org/wiki/Raft_(algorithm)) first.'),
    '<p>Read <a href="https://en.wikipedia.org/wiki/Raft_(algorithm)" target="_blank" rel="noopener noreferrer">the page</a> first.</p>',
  );
  assert.equal(html('[Home](/blog)'), '<p><a href="/blog">Home</a></p>');
});

test('a link with an unsafe scheme points nowhere', () => {
  assert.equal(html('[click](javascript:alert(1))'), '<p><a href="#">click</a></p>');
});

test('an image on its own line becomes a figure', () => {
  assert.equal(
    html('![Cluster layout](https://cdn.example.com/a_b.png)'),
    '<figure><img src="https://cdn.example.com/a_b.png" alt="Cluster layout" loading="lazy" decoding="async"/></figure>',
  );
  assert.equal(
    html('![](/images/x.png)'),
    '<figure><img src="/images/x.png" alt="" loading="lazy" decoding="async"/></figure>',
  );
});

test('an image from an address that is not https or this site is not loaded', () => {
  assert.equal(html('![x](http://insecure.example/a.png)'), '<p>x</p>');
  assert.equal(html('![x](javascript:alert(1))'), '<p>x</p>');
  assert.equal(html('![x](//other.example/a.png)'), '<p>x</p>');
});

test('nested list items stay nested', () => {
  assert.equal(
    html('- a\n  - nested\n  - again\n- b'),
    '<ul><li>a<ul><li>nested</li><li>again</li></ul></li><li>b</li></ul>',
  );
  assert.equal(
    html('1. first\n   - detail\n2. second'),
    '<ol><li>first<ul><li>detail</li></ul></li><li>second</li></ol>',
  );
});

test('flat lists are unchanged', () => {
  assert.equal(html('- a\n- b'), '<ul><li>a</li><li>b</li></ul>');
  assert.equal(html('1. a\n2. b'), '<ol><li>a</li><li>b</li></ol>');
});

test('three dashes on a line draw a rule', () => {
  assert.equal(html('Above\n\n---\n\nBelow'), '<p>Above</p><hr/><p>Below</p>');
});

test('markup written in the text is shown as text', () => {
  assert.equal(html('<script>alert(1)</script>'), '<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>');
  // In a language without colours the code is printed as it is.
  assert.equal(html('```text\n<b>*hi*</b>\n```').includes('<code>&lt;b&gt;*hi*&lt;/b&gt;</code>'), true);
});

test('code in a known language is coloured and its markup stays text', () => {
  const yaml = html('```yaml\nreplicas: 3 # <script>alert(1)</script>\n```');
  assert.match(yaml, /<span[^>]*>replicas:<\/span>/);
  assert.match(yaml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(yaml, /<script/);

  const markup = html('```html\n<img src=x onerror="alert(1)">\n```');
  assert.doesNotMatch(markup, /<img/);
  assert.match(markup, /&lt;/);

  // "sh" is a short name for bash; an unknown name falls back to plain text.
  assert.match(html('```sh\necho "hi"\n```'), /<code>.*<span/);
  assert.match(html('```terraform\nresource "x" "y" {}\n```'), /<code>resource /);
});

test('headings, quotes and tables still render', () => {
  assert.equal(html('## Title with `code`'), '<h2>Title with <code>code</code></h2>');
  assert.equal(html('> quoted _text_'), '<blockquote>quoted <em>text</em></blockquote>');
  assert.equal(
    html('| A | B |\n| --- | --- |\n| 1 | 2 |'),
    '<div><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div>',
  );
});

function htmlWithAnchors(content) {
  return renderToStaticMarkup(React.createElement(MarkdownContent, { content, headingAnchors: true }))
    .replace(/ class="[^"]*"/g, '')
    .replace(/^<div>|<\/div>$/g, '');
}

test('a heading becomes a readable address', () => {
  assert.equal(slugify('Why Kubernetes?'), 'why-kubernetes');
  assert.equal(slugify('  CI/CD & GitOps: part 2  '), 'ci-cd-gitops-part-2');
  assert.equal(slugify('!!!'), 'section');
});

test('repeated titles get different addresses, even next to a title that already ends in a number', () => {
  assert.deepEqual(uniqueSlugs(['Architecture', 'Security', 'Architecture']), ['architecture', 'security', 'architecture-2']);
  assert.deepEqual(uniqueSlugs(['Setup 2', 'Setup', 'Setup']), ['setup-2', 'setup', 'setup-3']);
});

test('the outline lists headings as plain text with unique addresses', () => {
  assert.deepEqual(
    headingOutline('# Top\n\n## Setup\n\ntext\n\n## The `kubectl` *way*\n\n### Detail\n\n## Setup\n\n```\n## not a heading\n```'),
    [
      { level: 1, text: 'Top', id: 'top' },
      { level: 2, text: 'Setup', id: 'setup' },
      { level: 2, text: 'The kubectl way', id: 'the-kubectl-way' },
      { level: 3, text: 'Detail', id: 'detail' },
      { level: 2, text: 'Setup', id: 'setup-2' },
    ],
  );
});

test('with anchors on, each heading carries its address and a link to itself', () => {
  assert.equal(
    htmlWithAnchors('## Setup\n\n## Setup'),
    '<h2 id="setup">Setup<a href="#setup" aria-label="Link to this section">#</a></h2>' +
      '<h2 id="setup-2">Setup<a href="#setup-2" aria-label="Link to this section">#</a></h2>',
  );
});

test('without anchors, headings have no address', () => {
  assert.equal(html('## Setup'), '<h2>Setup</h2>');
});
