const WORDS_PER_MINUTE = 200;

/** Estimated minutes to read a piece of Markdown, rounded up, never below 1. */
export function readingTime(markdown: string | null | undefined): number {
  const words = (markdown ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
