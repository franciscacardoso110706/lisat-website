'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

/**
 * A footer link. Next.js keeps the scroll position when the link points at
 * the page already open, so "Press" clicked at the foot of the Press page
 * would do nothing; here it goes back to the top, as it does from any other
 * page. Links with a #section are left to the browser.
 */
export function FooterLink({
  href,
  className,
  children,
}: {
  href: string
  className?: string
  children: ReactNode
}) {
  const pathname = usePathname()

  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        if (!href.includes('#') && href === pathname) window.scrollTo({ top: 0 })
      }}
    >
      {children}
    </Link>
  )
}
