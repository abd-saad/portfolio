'use client';

import { useEffect, useState } from 'react';
import { SvgFigure } from './DiagramFigure';

/**
 * Draws a stored Excalidraw scene in the browser. Used only for a diagram that
 * was saved without an image, because the Excalidraw library is large.
 */
export function ExcalidrawBlock({ source, caption }: { source: string; caption?: string }) {
  // null until the drawing is finished; empty when it failed.
  const [svg, setSvg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function render() {
      try {
        const scene = JSON.parse(source);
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
  }, [source]);

  return (
    <SvgFigure
      svg={svg ?? ''}
      alt="Excalidraw diagram"
      caption={caption}
      fallback={svg === null ? 'Loading diagram…' : 'Diagram preview unavailable.'}
    />
  );
}
