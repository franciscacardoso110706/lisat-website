import type { Metadata } from 'next'
import { PressPage } from '@/components/press/PressPage'

export const metadata: Metadata = {
  title: 'Press & media | LISAT',
  description:
    "Articles, radio and news about LISAT and LISAT-01, the satellite we're building at Instituto Superior Técnico.",
  alternates: { canonical: '/press' },
}

/**
 * Press and media: coverage of LISAT, the short version for journalists and
 * the press contact. The whole page is the PressPage component, which starts
 * at the top of the screen behind the header.
 */
export default function Press() {
  return <PressPage />
}
