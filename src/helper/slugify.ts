/**
 * Turns text into the part of a URL after "#": lowercase words joined by
 * hyphens. Text with no letters or digits becomes "section".
 */
export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'section';
}
