import { ImageResponse } from 'next/og';

/**
 * The site's icon at a given size: the initials in the accent colour on the
 * dark background, the same colours as the link-preview card (shareCard.tsx).
 * Used by app/icon.tsx and app/apple-icon.tsx.
 */
export function siteIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#080b10',
          color: '#79f2c0',
          fontSize: Math.round(size * 0.5),
          fontWeight: 700,
          letterSpacing: -size * 0.03,
        }}
      >
        AS
      </div>
    ),
    { width: size, height: size },
  );
}
