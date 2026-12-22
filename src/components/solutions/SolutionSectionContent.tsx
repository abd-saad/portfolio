import { MarkdownContent } from '@/components/ui/MarkdownContent';
import type { SolutionSection } from '@/services/solutions';
import { Figure, SvgFigure, diagramImageClass } from './DiagramFigure';
import { ExcalidrawBlock } from './ExcalidrawBlock';

type BlockData = {
  source?: string;
  svg?: string;
  url?: string;
  alt?: string;
  caption?: string;
};

function getData(section: SolutionSection): BlockData {
  const value = section.data;
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as BlockData) : {};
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

export function SolutionSectionContent({ section }: { section: SolutionSection }) {
  const data = getData(section);

  switch (section.section_type) {
    case 'excalidraw':
      // The admin app saves an image next to the drawing. A drawing saved
      // without one is turned into an image by the visitor's browser.
      if (!data.svg && data.source) return <ExcalidrawBlock source={data.source} caption={data.caption} />;
      return <SvgFigure svg={data.svg ?? ''} alt="Excalidraw diagram" caption={data.caption} fallback="Diagram preview unavailable." />;
    case 'drawio':
      return (
        <SvgFigure
          svg={getDrawioSvg(data)}
          alt="Draw.io diagram"
          caption={data.caption}
          fallback="Draw.io diagram has not been synced for public display yet."
        />
      );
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
