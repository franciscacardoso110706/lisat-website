'use client'

import { Fragment, useState, type MouseEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight } from 'lucide-react'

/** How long the letters take to run off before the next page opens, in ms. */
const RUN = 480
/** The spread of start times across the name: the last letter leaves first. */
const STAGGER = 220

/**
 * The link to the next department at the foot of a department page. The
 * name has a soft blue shadow; on a click its letters run quickly off
 * toward the arrow, and the next page opens as they go.
 *
 * A click with a modifier key (new tab, new window) is left to the browser,
 * and with reduced motion the link simply opens.
 */
export function NextDepartment({ href, name }: { href: string; name: string }) {
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)

  const words = name.split(' ')
  const letters = name.replace(/ /g, '').length
  let index = 0

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    e.preventDefault()
    if (leaving) return
    setLeaving(true)
    router.prefetch(href)
    window.setTimeout(() => router.push(href), RUN)
  }

  return (
    <Link
      href={href}
      onClick={onClick}
      className="dp-next group"
      data-leaving={leaving || undefined}
    >
      <span>
        <span className="eyebrow text-fg-faint">Next department</span>
        <span className="dp-next-name">
          <span className="sr-only">{name}</span>
          <span aria-hidden="true">
            {words.map((word, w) => (
              <Fragment key={w}>
              <span className="dp-next-word">
                {Array.from(word).map((ch) => {
                  const i = index++
                  // Letters nearer the arrow set off first.
                  const delay = letters > 1 ? ((letters - 1 - i) / (letters - 1)) * STAGGER : 0
                  return (
                    <span
                      key={i}
                      className="dp-next-letter"
                      style={{ animationDelay: `${Math.round(delay)}ms` }}
                    >
                      {ch}
                    </span>
                  )
                })}
              </span>
              {/* Between the words, so the line can still break there. */}
              {w < words.length - 1 ? ' ' : null}
              </Fragment>
            ))}
          </span>
        </span>
      </span>
      <span className="dp-next-go" aria-hidden="true">
        <ArrowRight className="h-5 w-5" />
      </span>
    </Link>
  )
}
