'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { CSSProperties } from 'react'
import { formatDate } from '@/lib/utils'
import type { Update, UpdateCategory } from '@/lib/types'

/**
 * The archive as a lookbook: rounded photographs, one per story, grouped by
 * subject, framing a panel in the middle. Two squares carry a short line in
 * LISAT blue instead of a photograph, as accents in the frame.
 *
 * The photographs rest in black and white. Pointing at one shows its subject
 * in the middle with the story's title and date, and brings every photograph
 * of that subject into colour, so the frame reads as divided by theme.
 * Clicking a photograph opens its story.
 *
 * On a computer the frame is seven squares wide: a full row above, a square
 * either side of the panel on the next two rows, a full row below, and any
 * further stories in full rows underneath. The squares run round the panel in
 * order, so each subject's photographs sit together on one stretch of it.
 * On smaller screens the title sits above a plain grid of the same squares.
 */

/** Squares in the frame around the panel: two rows of seven, and two either side. */
const FRAME = 7 * 2 + 2 * 2
const COLS = 7

/** The subjects, in the order the frame groups them. Mission and engineering
 *  share one, because each has too few stories on its own. */
const THEMES: {
  key: string
  ids: UpdateCategory[]
  label: string
  blurb: string
}[] = [
  {
    key: 'mission',
    ids: ['mission', 'engineering'],
    label: 'Mission & Engineering',
    blurb: 'The milestones, and how the satellite is designed and built.',
  },
  {
    key: 'events',
    ids: ['events'],
    label: 'Events',
    blurb: 'Get to know where to find us.',
  },
  {
    key: 'team',
    ids: ['team'],
    label: 'Team',
    blurb: 'The people behind the mission.',
  },
  {
    key: 'partnerships',
    ids: ['partnerships'],
    label: 'Partnerships',
    blurb: 'Who is helping us reach orbit.',
  },
  {
    key: 'recruitment',
    ids: ['recruitment'],
    label: 'Recruitment',
    blurb: 'How the team grows.',
  },
]

const themeOf = (u: Update) => THEMES.find((t) => t.ids.includes(u.category)) ?? THEMES[0]

/** The lines on the blue squares, used in this order. */
const LINES = [
  'Where LISAT takes shape',
  'Built by students in Lisbon',
  'From Técnico to orbit',
  'Mission log',
  'One story at a time',
  'Lisbon’s new satellite',
]

/** A line of text that arrives a letter at a time, each rising out of a mask. */
function Rise({ text }: { text: string }) {
  let n = 0
  return (
    <span aria-label={text}>
      {text.split(' ').map((word, w) => (
        <span key={w} aria-hidden="true">
          {w > 0 ? ' ' : null}
          <span className="lb-word">
            {[...word].map((ch, c) => (
              <span key={c} className="lb-char" style={{ '--i': n++ } as CSSProperties}>
                {ch}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  )
}

type Tile = { kind: 'story'; update: Update } | { kind: 'line'; text: string }

function tilesFor(stories: Update[]): Tile[] {
  // The blue squares fill the frame when there are too few stories, or round
  // off the last full row when there are many; always at least one.
  const base = stories.length + 1
  const extra = base <= FRAME ? FRAME - base : (COLS - ((base - FRAME) % COLS)) % COLS
  const lines = Array.from({ length: 1 + extra }, (_, i) => LINES[i % LINES.length])

  // Each subject's stories stay together, and the blue squares go in the gaps
  // between subjects, spread as evenly round the frame as the gaps allow.
  const groups = THEMES.map((t) => stories.filter((u) => t.ids.includes(u.category))).filter(
    (g) => g.length > 0,
  )
  const gaps: number[] = []
  groups.slice(0, -1).reduce((at, g) => (gaps.push(at + g.length), at + g.length), 0)
  const total = stories.length + lines.length
  const chosen = new Set<number>()
  lines.forEach((_, j) => {
    const want = ((j + 0.5) * total) / lines.length - j
    const free = gaps.filter((g) => !chosen.has(g))
    if (free.length)
      chosen.add(free.reduce((x, y) => (Math.abs(y - want) < Math.abs(x - want) ? y : x)))
  })

  const tiles: Tile[] = []
  let line = 0
  stories.forEach((update, i) => {
    if (chosen.has(i)) tiles.push({ kind: 'line', text: lines[line++] })
    tiles.push({ kind: 'story', update })
  })
  while (line < lines.length) tiles.push({ kind: 'line', text: lines[line++] })
  return tiles
}

/** On a computer the first squares run round the panel like a ring: along the
 *  top, down the right, back along the bottom and up the left, so a subject's
 *  photographs stay side by side. Squares after the ring fill rows below. */
const RING = [
  'lg:row-start-1 lg:col-start-1',
  'lg:row-start-1 lg:col-start-2',
  'lg:row-start-1 lg:col-start-3',
  'lg:row-start-1 lg:col-start-4',
  'lg:row-start-1 lg:col-start-5',
  'lg:row-start-1 lg:col-start-6',
  'lg:row-start-1 lg:col-start-7',
  'lg:row-start-2 lg:col-start-7',
  'lg:row-start-3 lg:col-start-7',
  'lg:row-start-4 lg:col-start-7',
  'lg:row-start-4 lg:col-start-6',
  'lg:row-start-4 lg:col-start-5',
  'lg:row-start-4 lg:col-start-4',
  'lg:row-start-4 lg:col-start-3',
  'lg:row-start-4 lg:col-start-2',
  'lg:row-start-4 lg:col-start-1',
  'lg:row-start-3 lg:col-start-1',
  'lg:row-start-2 lg:col-start-1',
]

export function ArchiveLookbook({ updates }: { updates: Update[] }) {
  // Grouped by subject, newest first within each.
  const stories = THEMES.flatMap((t) => updates.filter((u) => t.ids.includes(u.category)))
  const tiles = tilesFor(stories)

  // The story under the pointer, if any.
  const [hovered, setHovered] = useState<Update | null>(null)

  // Leaving a photograph waits a moment before letting go, so crossing the gap
  // to the next one does not flash the section title in between.
  const leaving = useRef<ReturnType<typeof setTimeout>>(undefined)
  const show = (update: Update) => {
    clearTimeout(leaving.current)
    setHovered(update)
  }
  const hide = () => {
    leaving.current = setTimeout(() => setHovered(null), 220)
  }

  const story = hovered
  const theme = story ? themeOf(story) : null
  const inTheme = theme ? stories.filter((u) => theme.ids.includes(u.category)) : []
  // Where the change starts, so the photographs dim and light up in a ripple
  // spreading out from it.
  const origin = story
    ? tiles.findIndex((t) => t.kind === 'story' && t.update.slug === story.slug)
    : 0

  return (
    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-7 lg:gap-2">
      {/* The panel in the middle of the frame. */}
      <div className="relative col-span-full bg-paper lg:col-span-5 lg:col-start-2 lg:row-span-2 lg:row-start-2">
        <div className="flex flex-col justify-center pb-5 pt-3 md:min-h-[13rem] md:px-5 md:py-6 lg:absolute lg:inset-0 lg:min-h-0 lg:overflow-hidden lg:px-12 lg:py-3">
          {theme ? (
            <div key={theme.key} aria-live="polite">
              <p className="lb-in eyebrow text-fg-muted">
                Theme <span aria-hidden="true">·</span> {inTheme.length}{' '}
                {inTheme.length === 1 ? 'story' : 'stories'}
              </p>
              {/* The theme holds still between photographs of the same subject;
                only the story below is keyed by story and arrives again. */}
              <p className="mt-2 font-display text-[clamp(1.75rem,4vw,3.75rem)] lg:mt-1 lg:text-[clamp(1.5rem,3.4vw,3.5rem)] font-extrabold uppercase leading-[0.95] text-[#2e61d3]">
                <Rise text={theme.label} />
              </p>
              <p
                className="lb-in mt-3 max-w-md text-sm text-fg-muted lg:mt-1 lg:hidden xl:block"
                style={{ '--d': '220ms' } as CSSProperties}
              >
                {theme.blurb}
              </p>
              {story ? (
                <div
                  key={story.slug}
                  className="lb-in mt-5 border-t border-fg/15 pt-4 lg:mt-3 lg:pt-3"
                  style={{ '--d': '80ms' } as CSSProperties}
                >
                  <div className="min-w-0">
                    <p className="text-base font-bold leading-snug text-fg lg:text-lg">
                      {story.title}
                    </p>
                    <p className="mt-1 text-xs text-fg-muted">{formatDate(story.date)}</p>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <div>
              <h2 className="font-display text-[clamp(2rem,9vw,3.75rem)] lg:text-[clamp(1.75rem,4vw,3.75rem)] font-extrabold uppercase leading-[0.95] text-fg">
                <Rise text="More from" />
                <br />
                <span className="text-[#2e61d3]">
                  <Rise text="the mission." />
                </span>
              </h2>
            </div>
          )}
        </div>
      </div>

      {tiles.map((tile, i) =>
        tile.kind === 'line' ? (
          <div
            key={`line-${i}`}
            aria-hidden="true"
            className={`relative aspect-square rounded-xl bg-[#2e61d3] lg:aspect-auto lg:h-[min(8.875rem,9.85vw)] lg:rounded-2xl p-3 sm:p-4 ${RING[i] ?? ''}`}
          >
            <p className="max-w-[9ch] font-display text-[clamp(0.75rem,1.15vw,1.0625rem)] font-medium uppercase leading-[1.1] text-white">
              {tile.text}
            </p>
          </div>
        ) : (
          <Link
            key={tile.update.slug}
            href={`/updates/${tile.update.slug}`}
            onMouseEnter={() => show(tile.update)}
            onMouseLeave={hide}
            onFocus={() => show(tile.update)}
            onBlur={hide}
            aria-label={tile.update.title}
            className={`group relative block aspect-square overflow-hidden rounded-xl bg-[#0c1728] lg:aspect-auto lg:h-[min(8.875rem,9.85vw)] lg:rounded-2xl ${RING[i] ?? ''}`}
            style={
              {
                '--ripple': `${Math.min(Math.abs(i - origin), 14) * 30}ms`,
              } as CSSProperties
            }
          >
            <Image
              src={tile.update.cover.src}
              alt=""
              fill
              sizes="(min-width: 1024px) 15vw, (min-width: 768px) 20vw, (min-width: 640px) 25vw, 33vw"
              className={
                'object-cover transition-[opacity,filter,transform] duration-500 ease-out [transition-delay:var(--ripple),var(--ripple),0ms] group-hover:scale-[1.08] active:grayscale-0 motion-reduce:transition-none ' +
                (!theme
                  ? 'grayscale'
                  : theme.ids.includes(tile.update.category)
                    ? 'grayscale-0'
                    : 'opacity-50 grayscale')
              }
              style={
                tile.update.cover.position
                  ? { objectPosition: tile.update.cover.position }
                  : undefined
              }
            />
            {/* The story's theme slides up along the foot of the photograph. */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-[#2e61d3] px-3 py-2 text-left text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-white transition-transform duration-300 ease-out group-hover:translate-y-0 motion-reduce:transition-none"
            >
              {themeOf(tile.update).label}
            </span>
          </Link>
        ),
      )}
    </div>
  )
}
