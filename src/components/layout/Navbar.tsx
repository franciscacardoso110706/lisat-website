'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { X } from 'lucide-react'
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion'
import { headerCta, mainNav, opensDark, site } from '@/data/site'
import { clsx } from '@/lib/utils'
import { MobileMenu } from './MobileMenu'
import { ScrollProgress } from './ScrollProgress'

/**
 * Primary navigation, as drawn in Figma.
 *
 * At the top of a page the header is large: the mark on the left, the tagline
 * and "Get involved" along the first line, the page links along the second.
 * Once the page scrolls it shrinks to a single bar, so it does not hold a
 * fifth of the screen while reading. Below 768px the links live behind the
 * three-bar button.
 *
 * It has no surface of its own at the top, so it *reads* the section beneath
 * it and adopts that palette: white type on dark, navy on light.
 *
 * The current page is marked by a blue line under its name. The line is one
 * shared element (`layoutId`), so navigating slides it across.
 */

/**
 * Tracks whether what is *painted* under the header band is dark.
 *
 * An IntersectionObserver is the obvious tool and the wrong one: it reports
 * geometry, not stacking. The homepage hero is sticky, so it keeps
 * intersecting the band long after the light section has been painted over
 * it — the bar went dark on a white background.
 *
 * `elementsFromPoint` returns the hit-test stack in paint order instead, so
 * taking the topmost element that is not part of the header and reading its
 * tone gives what the reader actually sees. It runs at most once per frame
 * while scrolling, and a hit test is cheap.
 */
function useDarkUnderHeader(initial: boolean, route: string) {
  const [dark, setDark] = useState(initial)

  useEffect(() => {
    let frame = 0

    const probe = () => {
      frame = 0
      const y = 40
      const header = document.querySelector('header')
      const points = [window.innerWidth / 2, window.innerWidth * 0.2]

      for (const x of points) {
        const stack = document.elementsFromPoint(x, y)
        const top = stack.find((el) => !header?.contains(el))
        if (!top) continue
        const toned = top.closest('.tone-void, .tone-space, .tone-hull, .tone-paper, .tone-cloud, .tone-ice, .tone-mist')
        if (!toned) continue
        setDark(
          toned.classList.contains('tone-void') ||
            toned.classList.contains('tone-space') ||
            toned.classList.contains('tone-hull'),
        )
        return
      }
      setDark(false)
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(probe)
    }

    schedule()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
    // Re-probes on navigation, where the sections under the bar change.
  }, [route])

  return dark
}

export function Navbar() {
  const pathname = usePathname()
  const reduced = useReducedMotion()
  const [scrolled, setScrolled] = useState(false)
  // The open state records which route it was opened on, so a navigation
  // closes the menu without needing an effect to reset it.
  const [menu, setMenu] = useState({ open: false, route: pathname })
  const menuOpen = menu.open && menu.route === pathname

  const onDark = useDarkUnderHeader(
    opensDark(pathname),
    pathname,
  )

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href)

  // The mobile sheet is light, so the bar above it must be too.
  const dark = onDark && !menuOpen
  const compact = scrolled || menuOpen

  const cta = (
    <Link
      href={headerCta.href}
      className={clsx(
        'group inline-flex items-center gap-4 whitespace-nowrap py-2 uppercase text-fg',
        compact
          ? 'text-[0.8125rem]'
          : 'text-[clamp(0.9375rem,1.16vw,1.25rem)]',
      )}
    >
      {headerCta.label}
      <Image
        src="/images/layout/arrow.svg"
        alt=""
        width={53}
        height={22}
        unoptimized
        className={clsx(
          'h-auto transition-transform duration-300 group-hover:translate-x-1',
          compact ? 'w-8' : 'w-[clamp(2.25rem,3.04vw,3.28rem)]',
        )}
      />
    </Link>
  )

  return (
    <>
      <header
        className={clsx(
          'fixed inset-x-0 top-0 z-50 font-display transition-[background-color,border-color] duration-500 ease-out',
          dark && 'tone-void',
          compact
            // Opaque enough to be a bar. At 60% the blur smeared whatever was
            // beneath it, which reads as a dirty rectangle rather than glass
            // whenever the section under the bar contains dark photography.
            ? 'border-b border-rule bg-surface/[0.88] backdrop-blur-lg'
            : 'border-b border-transparent !bg-transparent',
        )}
      >
        {/* A soft wash, only while the bar is transparent over photography.
            Not a rectangle — it has no edge of its own. */}
        {dark && !compact ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[calc(var(--header-height)+3rem)] bg-gradient-to-b from-void/60 via-void/25 to-transparent"
          />
        ) : null}

        {scrolled ? <ScrollProgress /> : null}

        <nav
          aria-label="Main"
          className={clsx(
            'mx-auto flex max-w-[108rem] justify-between pl-[1.625rem] pr-[1.5625rem] transition-[height] duration-500 ease-out md:justify-start md:pl-[1.9%] md:pr-[3.9%]',
            compact
              ? 'h-[var(--nav-height)] items-center'
              : 'h-[var(--header-height)] items-start pt-[1.8125rem] md:pt-[clamp(1.25rem,2.3vw,2.5rem)]',
          )}
        >
          <Link
            href="/"
            className="flex shrink-0 items-center gap-[1.4375rem]"
            aria-label={`${site.name} home`}
          >
            <Image
              src="/images/layout/lisat-logo.svg"
              alt=""
              width={440}
              height={324}
              priority
              unoptimized
              className={clsx(
                'h-auto transition-[width] duration-500 ease-out',
                compact
                  ? 'w-[4.5rem]'
                  : 'w-[5.5rem] md:w-[clamp(7.5rem,10.9vw,11.8125rem)]',
              )}
            />
            <span className="text-sm text-fg md:hidden">{site.tagline}</span>
          </Link>

          <div
            className={clsx(
              'hidden min-w-0 flex-1 md:flex',
              compact
                ? 'items-center pl-4 lg:pl-8'
                : 'h-[clamp(5.5rem,8.05vw,8.6875rem)] flex-col justify-between pl-6',
            )}
          >
            {compact ? null : (
              <div className="flex items-center justify-between">
                <span className="pt-2 text-[clamp(0.9375rem,1.16vw,1.25rem)] text-fg">
                  {site.tagline}
                </span>
                {cta}
              </div>
            )}

            <LayoutGroup id="nav">
              <ul
                className={clsx(
                  'flex items-center justify-between',
                  compact ? 'flex-1' : 'pr-[4%]',
                )}
              >
                {mainNav.map((item) => {
                  const current = isActive(item.href)
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={current ? 'page' : undefined}
                        className={clsx(
                          'relative block py-2 font-bold uppercase text-fg transition-opacity duration-200 hover:opacity-70',
                          compact
                            ? 'text-[0.8125rem]'
                            : 'text-[clamp(0.9375rem,1.16vw,1.25rem)]',
                        )}
                      >
                        {item.label}
                        {current ? (
                          <motion.span
                            layoutId="nav-line"
                            aria-hidden="true"
                            className="absolute inset-x-0 bottom-0 h-0.5 bg-[#2e61d3]"
                            transition={
                              reduced
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 420, damping: 34 }
                            }
                          />
                        ) : null}
                      </Link>
                    </li>
                  )
                })}
                {compact ? <li>{cta}</li> : null}
              </ul>
            </LayoutGroup>
          </div>

          <button
            type="button"
            onClick={() => setMenu({ open: !menuOpen, route: pathname })}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            // 44px to touch; the bars themselves are 21px, as drawn.
            className={clsx(
              '-mr-[0.71875rem] inline-flex h-11 w-11 shrink-0 flex-col items-center justify-center gap-1 text-fg md:hidden',
              !compact && 'mt-2.5',
            )}
          >
            <span className="sr-only">
              {menuOpen ? 'Close menu' : 'Open menu'}
            </span>
            {menuOpen ? (
              <X className="h-6 w-6" aria-hidden="true" />
            ) : (
              [0, 1, 2].map((bar) => (
                <span
                  key={bar}
                  aria-hidden="true"
                  className="h-[5px] w-[21px] rounded-full bg-current"
                />
              ))
            )}
          </button>
        </nav>
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={() => setMenu({ open: false, route: pathname })}
        isActive={isActive}
      />
    </>
  )
}
