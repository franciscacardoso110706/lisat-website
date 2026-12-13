'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { LeaningPhoto } from '@/components/ui/LeaningPhoto'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { formatDate, clsx } from '@/lib/utils'
import type { Update, UpdateCategory } from '@/lib/types'

/**
 * The rest of the journal, one row for each subject.
 *
 * Each row has the subject on the left (it stays in view while you read
 * down the page, so you always know whether you are in Mission, Events, and
 * so on) and a strip of cards on the right that slides sideways, two at a
 * time on a wide screen. A new story appears in the right row by itself,
 * because the rows are built from the news data.
 */

/** A line under each subject. A subject without one simply has no line. */
const blurb: Partial<Record<UpdateCategory, string>> = {
  mission: 'The milestones on the road to LISAT-01.',
  engineering: 'How the satellite is designed and built.',
  events: 'Get to know where to find us.',
  team: 'The people behind the mission.',
  partnerships: 'Who is helping us reach orbit.',
  recruitment: 'How the team grows.',
}

function Row({
  label,
  description,
  items,
}: {
  label: string
  description?: string
  items: Update[]
}) {
  const strip = useRef<HTMLUListElement>(null)
  const [dots, setDots] = useState(1)
  const [at, setAt] = useState(0)

  /** How many positions the strip has, and which one it is on. */
  const measure = useCallback(() => {
    const el = strip.current
    if (!el) return
    const first = el.children[0] as HTMLElement | undefined
    if (!first) return
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    const step = first.offsetWidth + gap
    const visible = Math.max(1, Math.round((el.clientWidth + gap) / step))
    setDots(Math.max(1, items.length - visible + 1))
    setAt(Math.min(items.length - visible, Math.round(el.scrollLeft / step)))
  }, [items.length])

  useEffect(() => {
    measure()
    const el = strip.current
    if (!el) return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure])

  const go = (to: number) => {
    const el = strip.current
    const first = el?.children[0] as HTMLElement | undefined
    if (!el || !first) return
    const gap = parseFloat(getComputedStyle(el).columnGap) || 0
    el.scrollTo({ left: to * (first.offsetWidth + gap), behavior: 'smooth' })
  }

  return (
    <section
      aria-label={label}
      className="grid gap-8 border-t border-rule py-12 first:border-t-0 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.3fr)] lg:gap-14 lg:py-16"
    >
      {/* The subject. Sticks while its row is on screen. */}
      <div className="lg:sticky lg:top-[calc(var(--nav-height)+2rem)] lg:self-start">
        <h2 className="font-display text-[clamp(1.375rem,2vw,1.875rem)] font-bold uppercase leading-[1.1] tracking-[0.14em] [overflow-wrap:anywhere] text-fg">
          {label}
        </h2>
        {description ? (
          <p className="mt-5 text-lg text-fg-muted">{description}</p>
        ) : null}
        <p className="mt-3 text-sm text-fg-faint">
          {items.length} {items.length === 1 ? 'story' : 'stories'}
        </p>
      </div>

      <div className="min-w-0">
        <ul
          ref={strip}
          onScroll={measure}
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] md:gap-8 [&::-webkit-scrollbar]:hidden"
        >
          {items.map((u) => (
            <li
              key={u.slug}
              className="w-[78%] shrink-0 snap-start sm:w-[calc(50%-0.625rem)] md:w-[calc(50%-1rem)]"
            >
              <Link href={`/updates/${u.slug}`} className="group block">
                <LeaningPhoto
                  straight
                  src={u.cover.src}
                  alt={u.cover.alt}
                  position={u.cover.position}
                  sizes="(min-width: 1024px) 30vw, (min-width: 640px) 44vw, 80vw"
                />
                <span className="mt-4 block px-1">
                  <span className="line-clamp-2 block text-lg font-bold leading-snug text-fg transition-colors group-hover:text-accent">
                    {u.title}
                  </span>
                  <time dateTime={u.date} className="mt-1 block text-sm text-fg-muted">
                    {formatDate(u.date)}
                  </time>
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {dots > 1 ? (
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => go(Math.max(0, at - 1))}
              disabled={at === 0}
              aria-label={`Previous ${label} stories`}
              className="grid h-11 w-11 place-items-center rounded-full bg-[#2e61d3]/10 text-fg transition-colors hover:bg-[#2e61d3]/25 disabled:opacity-40"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            {Array.from({ length: dots }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`Show stories from position ${i + 1}`}
                aria-current={i === at ? 'true' : undefined}
                className={clsx(
                  'h-3 w-3 rounded-full transition-colors',
                  i === at ? 'bg-[#2e61d3]' : 'bg-[#2e61d3]/25 hover:bg-[#2e61d3]/50',
                )}
              />
            ))}
            <button
              type="button"
              onClick={() => go(Math.min(dots - 1, at + 1))}
              disabled={at >= dots - 1}
              aria-label={`Next ${label} stories`}
              className="grid h-11 w-11 place-items-center rounded-full bg-[#2e61d3]/10 text-fg transition-colors hover:bg-[#2e61d3]/25 disabled:opacity-40"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  )
}

/** Subjects that share one row, because each has too few stories on its own. */
const merged: { ids: UpdateCategory[]; label: string; description: string }[] = [
  {
    ids: ['mission', 'engineering'],
    label: 'Mission & Engineering',
    description: 'The milestones, and how the satellite is designed and built.',
  },
]

export function UpdatesByCategory({
  updates,
  categories,
}: {
  updates: Update[]
  categories: { id: UpdateCategory; label: string }[]
}) {
  const done = new Set<UpdateCategory>()
  const rows: { key: string; label: string; description?: string; items: Update[] }[] = []

  for (const c of categories) {
    if (done.has(c.id)) continue
    const group = merged.find((m) => m.ids.includes(c.id))
    if (group) {
      group.ids.forEach((id) => done.add(id))
      rows.push({
        key: group.ids.join('-'),
        label: group.label,
        description: group.description,
        items: updates.filter((u) => group.ids.includes(u.category)),
      })
    } else {
      done.add(c.id)
      rows.push({
        key: c.id,
        label: c.label,
        description: blurb[c.id],
        items: updates.filter((u) => u.category === c.id),
      })
    }
  }

  return (
    <div>
      {rows.map((r) =>
        r.items.length ? (
          <Row key={r.key} label={r.label} description={r.description} items={r.items} />
        ) : null,
      )}
    </div>
  )
}
