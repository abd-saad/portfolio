import type { Metadata } from 'next'
import { ErrorState } from '@/components/shared'

// Next.js adds "noindex" to every page answered with 404 by itself. `robots` is
// still set here, to replace the layout's "index, follow" instead of sending
// both.
export const metadata: Metadata = {
  title: 'Page not found',
  description: 'The page you are looking for does not exist or has moved.',
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return <ErrorState code={404} />
}
