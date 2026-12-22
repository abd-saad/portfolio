import React, { Fragment, type ReactNode } from 'react';
import { slugify } from '@/helper/slugify';
import { highlightCode } from '@/lib/highlight';
import { CopyButton } from './CopyButton';

type MarkdownContentProps = {
  content: string | null | undefined;
  className?: string;
  /**
   * Gives every heading an id and a link to itself. Off by default: a page that
   * renders several pieces of Markdown could otherwise repeat an id.
   */
  headingAnchors?: boolean;
};

export type OutlineEntry = { level: number; text: string; id: string };

type ListBlock = { type: 'list'; ordered: boolean; items: ListItem[] };
type ListItem = { text: string; children: ListBlock[] };

type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'blockquote'; text: string }
  | { type: 'code'; language?: string; text: string }
  | { type: 'image'; src: string; alt: string }
  | { type: 'rule' }
  | ListBlock
  | { type: 'table'; headers: string[]; rows: string[][] };

const safeHref = (href: string) => {
  const value = href.trim();
  if (/^(https?:\/\/|mailto:|\/|#)/i.test(value)) return value;
  return '#';
};

// Images load only over https or from this site. Anything else, including an
// address on another host written as "//host/...", is not loaded.
const safeImageSrc = (src: string) => {
  const value = src.trim();
  return /^(https:\/\/|\/(?!\/))/i.test(value) ? value : '';
};

// A URL may contain one level of balanced parentheses, as Wikipedia links do.
const URL_IN_PARENS = '((?:[^\\s()]|\\([^\\s()]*\\))+)';
const CODE = /`([^`]+)`/y;
const IMAGE = new RegExp(`!\\[([^\\]]*)\\]\\(${URL_IN_PARENS}\\)`, 'y');
const LINK = new RegExp(`\\[([^\\]]+)\\]\\(${URL_IN_PARENS}\\)`, 'y');
const BARE_URL = /https?:\/\/[^\s<>]+/y;
const IMAGE_LINE = new RegExp(`^!\\[([^\\]]*)\\]\\(${URL_IN_PARENS}\\)$`);

const linkClass = 'font-medium text-[var(--text)] underline decoration-[var(--line-strong)] underline-offset-4 hover:text-[var(--accent)]';
const imageClass = 'mx-auto h-auto max-w-full rounded-[14px]';

const isWordChar = (character: string | undefined) => character !== undefined && /\w/.test(character);
const isSpace = (character: string | undefined) => character === undefined || /\s/.test(character);

function matchAt(pattern: RegExp, input: string, index: number) {
  pattern.lastIndex = index;
  return pattern.exec(input);
}

/**
 * Finds where the emphasis that opens at `start` closes, or -1 when the marker
 * is ordinary text.
 *
 * A marker opens only directly before text and closes only directly after it.
 * "_", "__" and "*" must also sit at the edge of a word, so the underscores in
 * SENTRY_AUTH_TOKEN and the asterisks in 2*3 stay as they are.
 */
function findEmphasisEnd(input: string, start: number, marker: string): number {
  const atWordEdge = marker !== '**' && marker !== '~~';
  const single = marker.length === 1;
  const contentStart = start + marker.length;

  if (isSpace(input[contentStart])) return -1;
  if (atWordEdge && isWordChar(input[start - 1])) return -1;

  for (let end = input.indexOf(marker, contentStart + 1); end !== -1; end = input.indexOf(marker, end + 1)) {
    if (isSpace(input[end - 1])) continue;
    if (atWordEdge && isWordChar(input[end + marker.length])) continue;
    // A single marker must not be half of a double one.
    if (single && (input[end - 1] === marker || input[end + 1] === marker)) continue;
    return end;
  }
  return -1;
}

function link(href: string, children: ReactNode) {
  const safe = safeHref(href);
  const external = /^https?:\/\//i.test(safe);
  return (
    <a href={safe} className={linkClass} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}

function renderInline(input: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let text = '';
  let index = 0;

  const push = (node: ReactNode, length: number) => {
    if (text) nodes.push(text);
    text = '';
    nodes.push(node);
    index += length;
  };

  while (index < input.length) {
    const character = input[index];

    if (character === '`') {
      const code = matchAt(CODE, input, index);
      if (code) {
        push(<code className="rounded-md border border-[var(--line)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[.9em] text-[var(--text)]">{code[1]}</code>, code[0].length);
        continue;
      }
    }

    if (character === '!') {
      const image = matchAt(IMAGE, input, index);
      if (image) {
        const src = safeImageSrc(image[2]);
        // An image that may not be loaded is replaced by its description.
        push(src ? <img src={src} alt={image[1]} loading="lazy" decoding="async" className="inline-block h-auto max-w-full" /> : image[1], image[0].length);
        continue;
      }
    }

    if (character === '[') {
      const match = matchAt(LINK, input, index);
      if (match) {
        push(link(match[2], renderInline(match[1])), match[0].length);
        continue;
      }
    }

    if (character === 'h' && !isWordChar(input[index - 1])) {
      const url = matchAt(BARE_URL, input, index);
      if (url) {
        // Punctuation that ends the sentence is not part of the address.
        const address = url[0].replace(/[.,;:!?)]+$/, '');
        push(link(address, address), address.length);
        continue;
      }
    }

    if (character === '*' || character === '_' || character === '~') {
      const double = input[index + 1] === character;
      const marker = double ? character + character : character;
      const end = marker === '~' ? -1 : findEmphasisEnd(input, index, marker);
      if (end !== -1) {
        const inner = renderInline(input.slice(index + marker.length, end));
        const length = end + marker.length - index;
        if (marker === '~~') push(<del>{inner}</del>, length);
        else if (double) push(<strong className="font-semibold text-[var(--text)]">{inner}</strong>, length);
        else push(<em>{inner}</em>, length);
        continue;
      }
      text += marker;
      index += marker.length;
      continue;
    }

    text += character;
    index += 1;
  }

  if (text) nodes.push(text);
  return nodes.map((node, key) => <Fragment key={key}>{node}</Fragment>);
}

function splitTableRow(line: string) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.trim());
}

function isTableDivider(line: string) {
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

// Three or more "-", "*" or "_" alone on a line, with or without spaces between.
function isRule(line: string) {
  return /^\s*([-*_])(\s*\1){2,}\s*$/.test(line);
}

// An image alone on its line is shown as a figure. One that may not be loaded
// is left to the paragraph, which prints its description.
function blockImage(line: string): Extract<Block, { type: 'image' }> | null {
  const match = line.trim().match(IMAGE_LINE);
  const src = match ? safeImageSrc(match[2]) : '';
  return match && src ? { type: 'image', src, alt: match[1] } : null;
}

type ListLine = { indent: number; ordered: boolean; text: string };

function parseListLine(line: string | undefined): ListLine | null {
  const match = line?.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
  if (!match) return null;
  return {
    indent: match[1].replace(/\t/g, '    ').length,
    ordered: /\d/.test(match[2]),
    text: match[3].trim(),
  };
}

// Turns list lines into lists. A line indented at least two spaces further
// than the item above it belongs to that item as a nested list.
function buildLists(lines: ListLine[]): ListBlock[] {
  const lists: ListBlock[] = [];
  const base = Math.min(...lines.map((line) => line.indent));
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const nested: ListLine[] = [];
    index += 1;
    while (index < lines.length && lines[index].indent >= base + 2) {
      nested.push(lines[index]);
      index += 1;
    }

    const item: ListItem = { text: line.text, children: nested.length > 0 ? buildLists(nested) : [] };
    const last = lists[lists.length - 1];
    if (last && last.ordered === line.ordered) last.items.push(item);
    else lists.push({ type: 'list', ordered: line.ordered, items: [item] });
  }

  return lists;
}

function parseBlocks(content: string): Block[] {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];

    if (!line.trim()) {
      index += 1;
      continue;
    }

    const fence = line.match(/^```\s*([\w-]+)?\s*$/);
    if (fence) {
      const code: string[] = [];
      index += 1;
      while (index < lines.length && !/^```\s*$/.test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      blocks.push({ type: 'code', language: fence[1], text: code.join('\n') });
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
      index += 1;
      continue;
    }

    if (line.trimStart().startsWith('> ')) {
      const quote: string[] = [];
      while (index < lines.length && lines[index].trimStart().startsWith('> ')) {
        quote.push(lines[index].trimStart().slice(2));
        index += 1;
      }
      blocks.push({ type: 'blockquote', text: quote.join('\n') });
      continue;
    }

    if (isRule(line)) {
      blocks.push({ type: 'rule' });
      index += 1;
      continue;
    }

    const image = blockImage(line);
    if (image) {
      blocks.push(image);
      index += 1;
      continue;
    }

    if (parseListLine(line)) {
      const listLines: ListLine[] = [];
      for (let item = parseListLine(lines[index]); item; item = parseListLine(lines[index])) {
        listLines.push(item);
        index += 1;
        if (index >= lines.length || isRule(lines[index])) break;
      }
      blocks.push(...buildLists(listLines));
      continue;
    }

    if (line.includes('|') && index + 1 < lines.length && isTableDivider(lines[index + 1])) {
      const headers = splitTableRow(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length && lines[index].includes('|') && lines[index].trim()) {
        rows.push(splitTableRow(lines[index]));
        index += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    const paragraph: string[] = [line.trim()];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^```/.test(lines[index]) &&
      !/^(#{1,6})\s+/.test(lines[index]) &&
      !isRule(lines[index]) &&
      !blockImage(lines[index]) &&
      !parseListLine(lines[index]) &&
      !lines[index].trimStart().startsWith('> ') &&
      !(lines[index].includes('|') && index + 1 < lines.length && isTableDivider(lines[index + 1]))
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push({ type: 'paragraph', text: paragraph.join(' ') });
  }

  return blocks;
}

// The text of a heading without its Markdown markers.
function plainText(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`|\*\*|__|~~/g, '')
    .replace(/(^|\W)[*_](?=\S)/g, '$1')
    .replace(/(\S)[*_](?=\W|$)/g, '$1')
    .trim();
}

function outlineOf(blocks: Block[]): OutlineEntry[] {
  const used = new Map<string, number>();
  return blocks.flatMap((block) => {
    if (block.type !== 'heading') return [];
    const text = plainText(block.text);
    const base = slugify(text);
    const count = (used.get(base) ?? 0) + 1;
    used.set(base, count);
    return [{ level: block.level, text, id: count === 1 ? base : `${base}-${count}` }];
  });
}

/**
 * The headings of a piece of Markdown, in order, each with the id that
 * `MarkdownContent` gives it when `headingAnchors` is on.
 */
export function headingOutline(content: string | null | undefined): OutlineEntry[] {
  return content?.trim() ? outlineOf(parseBlocks(content)) : [];
}

const headingClass = (level: number) => {
  if (level === 1) return 'text-3xl md:text-4xl';
  if (level === 2) return 'text-2xl md:text-3xl';
  if (level === 3) return 'text-xl md:text-2xl';
  return 'text-lg md:text-xl';
};

function List({ list, nested = false }: { list: ListBlock; nested?: boolean }) {
  const Tag = list.ordered ? 'ol' : 'ul';
  const className = list.ordered
    ? 'grid list-decimal gap-2 pl-6 marker:font-semibold marker:text-[var(--accent)]'
    : 'grid list-disc gap-2 pl-6 marker:text-[var(--accent)]';

  return (
    <Tag className={nested ? `${className} mt-2` : className}>
      {list.items.map((item, index) => (
        <li key={index}>
          {renderInline(item.text)}
          {item.children.map((child, childIndex) => (
            <List key={childIndex} list={child} nested />
          ))}
        </li>
      ))}
    </Tag>
  );
}

export function MarkdownContent({ content, className = '', headingAnchors = false }: MarkdownContentProps) {
  if (!content?.trim()) return null;

  const blocks = parseBlocks(content);
  const outline = headingAnchors ? outlineOf(blocks) : [];
  let headingIndex = 0;

  return (
    <div className={`markdown-content grid gap-5 text-[15px] leading-8 text-[var(--muted)] md:text-base ${className}`.trim()}>
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading': {
            const Tag = `h${Math.min(block.level, 6)}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
            const id = headingAnchors ? outline[headingIndex++]?.id : undefined;
            return (
              <Tag key={index} id={id} className={`${headingClass(block.level)} group mt-2 scroll-mt-[100px] font-semibold tracking-[-.03em] text-[var(--text)]`}>
                {renderInline(block.text)}
                {id && (
                  <a href={`#${id}`} aria-label="Link to this section" className="ml-2 text-[var(--muted-2)] opacity-0 transition hover:text-[var(--accent)] focus-visible:opacity-100 group-hover:opacity-100">
                    #
                  </a>
                )}
              </Tag>
            );
          }
          case 'paragraph':
            return <p key={index}>{renderInline(block.text)}</p>;
          case 'blockquote':
            return (
              <blockquote key={index} className="border-l-2 border-[var(--accent)] pl-5 italic text-[var(--muted)]">
                {renderInline(block.text)}
              </blockquote>
            );
          case 'code': {
            const highlighted = highlightCode(block.text, block.language);
            return (
              <div key={index} className="overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--surface-2)]">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-[.08em] text-[var(--muted-2)]">{block.language ?? 'code'}</span>
                  <CopyButton text={block.text} />
                </div>
                <pre className="overflow-x-auto p-4 text-sm leading-6 text-[var(--text)]">
                  {highlighted !== null ? (
                    // Built by highlightCode, which escapes the code itself.
                    <code className="code-colors" dangerouslySetInnerHTML={{ __html: highlighted }} />
                  ) : (
                    <code>{block.text}</code>
                  )}
                </pre>
              </div>
            );
          }
          case 'image':
            return (
              <figure key={index} className="overflow-hidden rounded-[18px] border border-[var(--line)] bg-[var(--surface)] p-3">
                <img src={block.src} alt={block.alt} loading="lazy" decoding="async" className={imageClass} />
              </figure>
            );
          case 'rule':
            return <hr key={index} className="border-0 border-t border-[var(--line)]" />;
          case 'list':
            return <List key={index} list={block} />;
          case 'table':
            return (
              <div key={index} className="overflow-x-auto rounded-[16px] border border-[var(--line)]">
                <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                  <thead className="bg-[var(--surface-2)] text-[var(--text)]">
                    <tr>{block.headers.map((header, cellIndex) => <th key={cellIndex} className="border-b border-[var(--line)] px-4 py-3 font-semibold">{renderInline(header)}</th>)}</tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-b border-[var(--line)] last:border-0">
                        {block.headers.map((_, cellIndex) => <td key={cellIndex} className="px-4 py-3 align-top">{renderInline(row[cellIndex] ?? '')}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </div>
  );
}
