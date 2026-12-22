import { ImageResponse } from 'next/og';
import { JOB_TITLE, SITE_NAME, SITE_URL } from '@/lib/site';

const MAX_TITLE_LENGTH = 110;

// Long titles are cut at a word and drawn smaller, so they always fit the card.
function fitTitle(title: string) {
  const text = title.trim().replace(/\s+/g, ' ');
  if (text.length <= MAX_TITLE_LENGTH) return text;
  return `${text.slice(0, MAX_TITLE_LENGTH).replace(/\s+\S*$/, '')}…`;
}

const titleSize = (length: number) => (length <= 24 ? 104 : length <= 48 ? 80 : length <= 80 ? 64 : 54);

/**
 * The 1200x630 link-preview card. Without a title it is the site's default
 * card (name and job title); with one it is the card of a single article.
 */
export function shareCard(articleTitle?: string) {
  const title = articleTitle ? fitTitle(articleTitle) : SITE_NAME;
  const subtitle = articleTitle ? `${SITE_NAME} · ${JOB_TITLE}` : JOB_TITLE;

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
          <div style={{ fontSize: titleSize(title.length), fontWeight: 700, letterSpacing: articleTitle ? -2 : -4, lineHeight: 1.05 }}>{title}</div>
          <div style={{ marginTop: 28, fontSize: articleTitle ? 32 : 44, color: '#9aa7b3' }}>{subtitle}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 28, color: '#9aa7b3' }}>
          cloud · platform · reliability · automation
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
