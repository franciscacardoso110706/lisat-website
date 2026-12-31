'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useMotionValueEvent,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useRange, useSectionScroll } from '@/lib/motion'
import { clsx } from '@/lib/utils'
// The same LISAT-01 model that travels along the Mission page timeline.
import { createSatellite } from '@/components/mission/journey-satellite.js'

/**
 * The scroll-driven parts of the Join Us page.
 *
 * Both follow the site's motion rules (`src/lib/motion.ts`): every range
 * starts at its resting value, so the server render is already the finished
 * layout, and under reduced motion every range collapses to a constant.
 * Framer's scroll values write styles outside React, so none of this
 * re-renders while the page moves.
 */

/* ------------------------------------------------------------------ hero */

/**
 * The hero photograph. It settles as the reader scrolls away from it — a
 * slow push-in rather than a parallax, so the frame edge never moves.
 */
export function HeroPhoto({
  src,
  alt,
  position = 'center',
}: {
  src: string
  alt: string
  position?: string
}) {
  const { ref, progress } = useSectionScroll<HTMLDivElement>([
    'start end',
    'end start',
  ])
  const scale = useRange(progress, [1.08, 1])
  const y = useRange(progress, [-24, 24])

  return (
    <div ref={ref} className="jn-hero-photo">
      <motion.div className="absolute -inset-y-8 inset-x-0" style={{ scale, y }}>
        <Image
          src={src}
          alt={alt}
          fill
          priority
          sizes="(min-width: 1280px) 1200px, 100vw"
          className="object-cover"
          style={{ objectPosition: position }}
        />
      </motion.div>
    </div>
  )
}

/* ------------------------------------------------------------ experience */

export interface Moment {
  word: string
  image: string
  alt: string
  /** Real event the photograph is from. */
  caption: string
  /** Its story on the Updates page, where there is one. */
  href?: string
  position?: string
}

/** Full turns the satellite makes from the first stop to the end of the line. */
const TURNS = 2

/**
 * A timeline with a traveller. A small LISAT-01 starts at the first stop and,
 * as the reader scrolls, hops from stop to stop, leaving a blue trail behind
 * it. Each stop lights up when the satellite lands on it.
 */
export function ExperienceMoments({ moments }: { moments: Moment[] }) {
  const { ref, progress } = useSectionScroll<HTMLOListElement>([
    'start 65%',
    'end 85%',
  ])
  const [stops, setStops] = useState<number[]>([0, 0])
  const stopCount = moments.length + 1 // every stop, then the end of the line
  const nodes = useRef<(HTMLLIElement | null)[]>([])
  const n = moments.length

  // Where each stop sits inside the list, re-measured when the layout changes.
  useEffect(() => {
    const list = ref.current
    if (!list) return
    const measure = () => {
      const tops = nodes.current.map((li) => (li ? li.offsetTop + 28 : 0))
      if (tops.length === n) setStops([...tops, list.offsetHeight - 28])
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(list)
    return () => ro.disconnect()
  }, [ref, n])

  const marks = Array.from({ length: stopCount }, (_, i) => i / (stopCount - 1))
  const y = useTransform(progress, marks, stops.length === stopCount ? stops : marks.map(() => 0))
  const trail = useTransform(y, (v) => Math.max(v, 0))
  // The hop: out to the side and bigger between stops, flat on a stop.
  const mid = marks.flatMap((m, i) => {
    const next = marks[i + 1]
    return next === undefined ? [m] : [m, (m + next) / 2]
  })
  const hopX = useTransform(
    progress,
    mid,
    mid.map((_, k) => (k % 2 === 0 ? 0 : k % 4 === 1 ? 34 : -34)),
  )
  const hopScale = useTransform(progress, mid, mid.map((_, k) => (k % 2 === 0 ? 0.625 : 1)))

  // The satellite turns gently, twice over the whole timeline. Without WebGL
  // it shows a still picture.
  const canvas = useRef<HTMLCanvasElement>(null)
  const craft = useRef<ReturnType<typeof createSatellite>>(null)
  const [flat, setFlat] = useState(false)
  useEffect(() => {
    if (!canvas.current) return
    const satellite = createSatellite(canvas.current, {
      faces: '/images/mission/lisat-01-faces-small.webp',
      onReady: undefined,
    })
    if (!satellite) setFlat(true)
    satellite?.scroll(progress.get() * TURNS)
    craft.current = satellite
    return () => satellite?.destroy()
  }, [progress])
  useMotionValueEvent(progress, 'change', (p) => craft.current?.scroll(p * TURNS))

  return (
    <ol ref={ref} className="jx-list">
      <span className="jx-line" aria-hidden="true" />
      <motion.span className="jx-line jx-line--fill" aria-hidden="true" style={{ height: trail, bottom: 'auto' }} />
      <motion.span className="jx-traveller" aria-hidden="true" style={{ y, x: hopX, scale: hopScale }}>
        <canvas ref={canvas} className="jx-craft" />
        {flat && (
          <Image
            src="/images/departments/cubesat.png"
            alt=""
            width={320}
            height={288}
            sizes="96px"
            className="jx-craft object-contain p-8"
          />
        )}
      </motion.span>
      {moments.map((moment, i) => (
        <MomentRow
          key={moment.word}
          moment={moment}
          index={i}
          at={marks[i]}
          progress={progress}
          setRef={(el) => {
            nodes.current[i] = el
          }}
        />
      ))}
    </ol>
  )
}

function MomentRow({
  moment,
  index,
  at,
  progress,
  setRef,
}: {
  moment: Moment
  index: number
  at: number
  progress: MotionValue<number>
  setRef: (el: HTMLLIElement | null) => void
}) {
  const flip = index % 2 === 1
  // The circle only appears when the cube lands on it.
  const arrive = Math.max(at, 0.001)
  const appear = useTransform(progress, [Math.max(arrive - 0.05, 0), arrive], [0, 1])
  const nodeScale = useTransform(appear, [0, 1], [0.4, 1])

  return (
    <li ref={setRef} className={clsx('jx-moment', flip && 'jx-moment--flip')}>
      <motion.span className="jx-node" aria-hidden="true" style={{ opacity: index === 0 ? 1 : appear, scale: index === 0 ? 1 : nodeScale }}>
        {index + 1}
      </motion.span>

      <div className="jx-card">
        <p className="jx-word" aria-hidden="true">
          {moment.word}
        </p>

        <div className="jx-frame">
          <Image
            src={moment.image}
            alt={moment.alt}
            fill
            loading="eager"
            sizes="(min-width: 1024px) 40vw, 90vw"
            className="object-cover"
            style={{ objectPosition: moment.position ?? 'center' }}
          />
        </div>

        <h3 className="sr-only">{moment.word}</h3>
        <p className="jx-caption">{moment.caption}</p>
        {moment.href ? (
          <Link
            href={moment.href}
            className="group mt-3 inline-flex items-center gap-2 font-display text-sm font-semibold text-white transition-colors hover:text-[#9fb8f5]"
          >
            The story
            <ArrowRight
              className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        ) : null}
      </div>
    </li>
  )
}
