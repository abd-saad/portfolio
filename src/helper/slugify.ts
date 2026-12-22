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

/** One slug per text, in order. A slug already taken gets "-2", "-3" and so on. */
export function uniqueSlugs(texts: string[]): string[] {
  const used = new Set<string>();
  return texts.map((text) => {
    const base = slugify(text);
    let slug = base;
    for (let count = 2; used.has(slug); count += 1) slug = `${base}-${count}`;
    used.add(slug);
    return slug;
  });
}
