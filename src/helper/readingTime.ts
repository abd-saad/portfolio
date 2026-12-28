const WORDS_PER_MINUTE = 200;

/** Number of words in a piece of Markdown. */
export function wordCount(markdown: string | null | undefined): number {
  return (markdown ?? '').trim().split(/\s+/).filter(Boolean).length;
}

/** Estimated minutes to read a piece of Markdown, rounded up, never below 1. */
export function readingTime(markdown: string | null | undefined): number {
  return Math.max(1, Math.ceil(wordCount(markdown) / WORDS_PER_MINUTE));
}
