'use client';

import { useEffect, useState } from 'react';
import { MarkdownContent } from '@/components/ui/MarkdownContent';
import type { SolutionSection } from '@/services/solutions';

type BlockData = {
  source?: string;
  svg?: string;
  url?: string;
  alt?: string;
  caption?: string;
};

const diagramImageClass = 'mx-auto h-auto max-h-[720px] max-w-full';

// Diagrams are shown through an <img> data URL rather than injected as markup,
// so scripts or event handlers inside a stored SVG can never run on the page.
function svgImage(svg: string) {
  const isSvg = /^\s*(?:<\?xml[^>]*>\s*)?<svg\b/i.test(svg);
  return isSvg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` : '';
}

function getData(section: SolutionSection): BlockData {
  const value = section.data;
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as BlockData) : {};
}

function Figure({ children, caption }: { children: React.ReactNode; caption?: string }) {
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

function ExcalidrawBlock({ data }: { data: BlockData }) {
  const [svg, setSvg] = useState(data.svg ?? '');

  // Without a pre-rendered SVG, draw the stored scene in the browser. The
  // Excalidraw library is large, so it is only downloaded in that case.
  useEffect(() => {
    let active = true;
    if (data.svg || !data.source) return;

    async function render() {
      try {
        const scene = JSON.parse(data.source!);
        const { exportToSvg } = await import('@excalidraw/excalidraw');
        const node = await exportToSvg({
          elements: scene.elements ?? [],
          appState: { ...(scene.appState ?? {}), exportWithDarkMode: false },
          files: scene.files ?? {},
        });
        if (active) setSvg(node.outerHTML);
      } catch {
        if (active) setSvg('');
      }
    }

    void render();
    return () => {
      active = false;
    };
  }, [data.source, data.svg]);

  const src = svgImage(svg);
  if (!src) return <p className="text-sm text-[var(--muted)]">Diagram preview unavailable.</p>;

  return (
    <Figure caption={data.caption}>
      <img src={src} alt={data.caption || 'Excalidraw diagram'} loading="lazy" decoding="async" className={diagramImageClass} />
    </Figure>
  );
}

function getDrawioSvg(data: BlockData) {
  if (data.svg) return data.svg;
  if (!data.source) return '';
  try {
    const stored = JSON.parse(data.source);
    return typeof stored.svg === 'string' ? stored.svg : '';
  } catch {
    return '';
  }
}

function DrawioBlock({ data }: { data: BlockData }) {
  const src = svgImage(getDrawioSvg(data));
  if (!src) {
    return <p className="text-sm text-[var(--muted)]">Draw.io diagram has not been synced for public display yet.</p>;
  }

  return (
    <Figure caption={data.caption}>
      <img src={src} alt={data.caption || 'Draw.io diagram'} loading="lazy" decoding="async" className={diagramImageClass} />
    </Figure>
  );
}

export function SolutionSectionContent({ section }: { section: SolutionSection }) {
  const data = getData(section);

  switch (section.section_type) {
    case 'excalidraw':
      return <ExcalidrawBlock data={data} />;
    case 'drawio':
      return <DrawioBlock data={data} />;
    case 'image':
      if (!data.url) return null;
      return (
        <Figure caption={data.caption}>
          <img src={data.url} alt={data.alt ?? ''} loading="lazy" decoding="async" className={`${diagramImageClass} rounded-[12px]`} />
        </Figure>
      );
    case 'markdown':
    default:
      return <MarkdownContent content={section.content ?? ''} />;
  }
}
