'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { NewsCard } from '@/components/updates/NewsCard'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Update, UpdateCategory } from '@/lib/types'

/**
 * The rest of the journal, one row for each subject.
 *
 * Each row has the subject above, and under it a strip of cards that slides
 * sideways, three at a time on a wide screen. A new story appears in the right row by itself,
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
      className="border-t border-rule py-12 first:border-t-0 first:pt-0 last:pb-0 lg:py-14"
    >
      {/* The subject sits above its photographs, with the arrows to move along. */}
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">
          <h2 className="font-display text-[clamp(1.375rem,2vw,1.875rem)] font-bold uppercase leading-[1.1] tracking-[0.14em] [overflow-wrap:anywhere] text-fg">
            {label}
          </h2>
          <p className="mt-3 text-base text-fg-muted">
            {description ? `${description} ` : ''}
            <span className="text-sm text-fg-faint">
              · {items.length} {items.length === 1 ? 'story' : 'stories'}
            </span>
          </p>
        </div>

        {dots > 1 ? (
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => go(Math.max(0, at - 1))}
              disabled={at === 0}
              aria-label={`Previous ${label} stories`}
              className="grid h-11 w-11 place-items-center rounded-full bg-[#2e61d3]/10 text-fg transition-colors hover:bg-[#2e61d3]/25 disabled:opacity-40"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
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

      <ul
        ref={strip}
        onScroll={measure}
        className="mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-1 [scrollbar-width:none] md:gap-8 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((u) => (
          <li
            key={u.slug}
            className="w-[78%] shrink-0 snap-start sm:w-[calc(50%-0.625rem)] md:w-[calc(50%-1rem)] lg:w-[calc((100%-4rem)/3)]"
          >
            <div className="[container-type:inline-size]">
              <NewsCard
                update={u}
                sizes="(min-width: 1024px) 30vw, (min-width: 640px) 44vw, 80vw"
              />
            </div>
          </li>
        ))}
      </ul>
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
