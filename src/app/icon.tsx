import { siteIcon } from '@/lib/siteIcon';

// 48px: search engines ask for a favicon whose size is a multiple of 48, and
// favicon.ico only holds 16px and 32px images.
export const size = { width: 48, height: 48 };
export const contentType = 'image/png';

export default function Icon() {
  return siteIcon(size.width);
}
