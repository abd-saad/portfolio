import { serializeJsonLd } from '@/lib/structuredData';

/** Structured data for search engines, as one or more JSON-LD script tags. */
export function JsonLd({ data }: { data: unknown | unknown[] }) {
  const items = Array.isArray(data) ? data : [data];
  return (
    <>
      {items.map((item, index) => (
        <script key={index} type="application/ld+json">{serializeJsonLd(item)}</script>
      ))}
    </>
  );
}
