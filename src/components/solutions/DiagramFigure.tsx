import type { ReactNode } from 'react';

export const diagramImageClass = 'mx-auto h-auto max-h-[720px] max-w-full';

export function Figure({ children, caption }: { children: ReactNode; caption?: string }) {
  return (
    <figure className="overflow-hidden rounded-[18px] border border-[var(--line)] bg-[var(--surface)] p-3">
      {children}
      {caption && (
        <figcaption className="px-2 pb-1 pt-3 text-center text-xs leading-5 text-[var(--muted-2)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * A diagram stored as SVG, or `fallback` when the text is not an SVG.
 *
 * It is shown through an <img> data URL rather than injected as markup, so
 * scripts or event handlers inside a stored SVG can never run on the page.
 */
export function SvgFigure({ svg, alt, caption, fallback }: { svg: string; alt: string; caption?: string; fallback: string }) {
  if (!/^\s*(?:<\?xml[^>]*>\s*)?<svg\b/i.test(svg)) {
    return <p className="text-sm text-[var(--muted)]">{fallback}</p>;
  }

  return (
    <Figure caption={caption}>
      <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt={caption || alt} loading="lazy" decoding="async" className={diagramImageClass} />
    </Figure>
  );
}
