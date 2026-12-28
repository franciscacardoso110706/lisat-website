'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { useSeen } from './HomeMotion'

export type SplitPanel = {
  href: string
  /** A next/image with `fill`. */
  image: ReactNode
  title: string
  /** A short sentence under the title. */
  line?: string
  /** A date, shown as a small pill over the title. */
  date?: { iso: string; text: string }
}

/**
 * Windows onto the work, side by side, each a link. The first time they come
 * into view they rise in, once, 80ms apart, and then nothing moves: under the
 * pointer or the keyboard's focus only the title turns blue.
 *
 * On a phone they stand one over another (`stack`) or make a carousel. With
 * reduced motion, or without JavaScript, they are simply there: the windows
 * are only held back for their entrance once this script has run
 * (`data-enter`).
 */
export function SplitPanels({
  panels,
  height,
  phone,
}: {
  panels: SplitPanel[]
  height: 'tall' | 'short'
  phone: 'stack' | 'carousel'
}) {
  const row = useRef<HTMLUListElement>(null)
  /** In the carousel, the window in view. */
  const [shown, setShown] = useState(0)
  /** When the windows came into view, from performance.now(), once. */
  const seen = useSeen(row)

  // Hold the windows back for their entrance only now that the script runs.
  useEffect(() => {
    row.current?.setAttribute('data-enter', '')
  }, [])

  return (
    <div
      className="hm-split"
      data-height={height}
      data-phone={phone}
      style={{ '--count': panels.length } as CSSProperties}
    >
      <ul
        ref={row}
        className="hm-split-row"
        data-seen={seen !== null ? '' : undefined}
        onScroll={(e) => {
          const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget
          const room = scrollWidth - clientWidth
          if (room > 1) setShown(Math.round((scrollLeft / room) * (panels.length - 1)))
        }}
      >
        {panels.map((panel, i) => (
          <li
            key={panel.href}
            className="hm-split-panel"
            style={{ '--i': i } as CSSProperties}
          >
            <Link href={panel.href} className="hm-split-link">
              <span className="hm-split-photo">
                <span className="hm-split-image">{panel.image}</span>
              </span>
              <span className="hm-split-foot">
                <span className="hm-split-text">
                  {panel.date ? (
                    <time dateTime={panel.date.iso} className="hm-split-date">
                      {panel.date.text}
                    </time>
                  ) : null}
                  <span className={panel.date ? 'hm-split-title' : 'hm-split-name'}>
                    {panel.title}
                  </span>
                  {panel.line ? <span className="hm-split-line">{panel.line}</span> : null}
                </span>
                <span className="hm-split-arrow" aria-hidden="true">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {phone === 'carousel' ? (
        <div className="hm-split-dots">
          {panels.map((panel, i) => (
            <button
              key={panel.href}
              type="button"
              aria-label={panel.title}
              aria-current={shown === i ? 'true' : undefined}
              onClick={() => {
                const el = row.current
                if (!el) return
                const room = el.scrollWidth - el.clientWidth
                el.scrollTo({
                  left: (room * i) / (panels.length - 1),
                  behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
                })
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  )
}
