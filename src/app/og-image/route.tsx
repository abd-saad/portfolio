import { ImageResponse } from 'next/og';
import { JOB_TITLE, SITE_NAME, SITE_URL } from '@/lib/site';

// The default link-preview card, used wherever a page has no image of its own.
// It is a plain route rather than an `opengraph-image` file because file-based
// metadata always wins over a page's own `openGraph.images`, which would stop
// blog posts and solutions from showing their cover image.
export const dynamic = 'force-static';

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: 80,
          background: '#080b10',
          color: '#f2f6f8',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', fontSize: 28, color: '#79f2c0' }}>
          <div style={{ width: 14, height: 14, borderRadius: 14, background: '#79f2c0', marginRight: 16 }} />
          {new URL(SITE_URL).host}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 104, fontWeight: 700, letterSpacing: -4, lineHeight: 1 }}>{SITE_NAME}</div>
          <div style={{ marginTop: 28, fontSize: 44, color: '#9aa7b3' }}>{JOB_TITLE}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#9aa7b3' }}>
          cloud · platform · reliability · automation
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
