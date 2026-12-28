import { siteIcon } from '@/lib/siteIcon';

// The icon phones use when the site is saved to the home screen.
export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return siteIcon(size.width);
}
