import { ImageResponse } from 'next/og';

// The icon phones use when the site is saved to the home screen: the initials
// in the accent colour on the dark background, the same colours as the
// link-preview card (src/lib/shareCard.tsx). Browser tabs and search results
// use favicon.ico, which already holds 16, 32, 48 and 256px images.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
          fontSize: 90,
          fontWeight: 700,
          letterSpacing: -5,
        }}
      >
        AS
      </div>
    ),
    size,
  );
}
