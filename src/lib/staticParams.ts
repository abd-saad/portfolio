/**
 * A slug that no content uses. `generateStaticParams` returns it when its list
 * is empty, because the build needs at least one page of every route to check.
 * The page finds nothing under this slug and answers "not found".
 */
export const PLACEHOLDER_SLUG = '__placeholder__';

export const slugParams = (slugs: (string | null)[]): { slug: string }[] => {
  const params = slugs.flatMap((slug) => (slug ? [{ slug }] : []));
  return params.length > 0 ? params : [{ slug: PLACEHOLDER_SLUG }];
};
