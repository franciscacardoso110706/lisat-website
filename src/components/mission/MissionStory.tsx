'use client'

import { Fragment, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'
import { RadioTower, Satellite, Ship } from 'lucide-react'
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionStyle,
  type MotionValue,
} from 'framer-motion'
import { Container, Section } from '@/components/ui/Section'

/** A title line: words, and words in LISAT blue (`{ key }`). */
type Part = string | { key: string }

/**
 * Marks `ref` data-ms="wait" if it is still below the window when the page
 * loads, and "on" once it comes into view, for globals.css to play its
 * entrance once. Read from the scroll, so that a jump straight to it is not
 * missed. With reduced motion, or already in view, nothing is marked.
 */
function useEntrance(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return
    el.dataset.ms = 'wait'
    const stop = () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
    const check = () => {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.85) return
      el.dataset.ms = 'on'
      stop()
    }
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return stop
  }, [ref])
}

/** A chapter's label. */
function Label({ children }: { children: string }) {
  return (
    <p className="section-label text-accent ms-label">
      <span>{children}</span>
    </p>
  )
}

/** A chapter's title, each line rising out of its own mask. */
function Title({ lines, className = '' }: { lines: Part[][]; className?: string }) {
  return (
    <h2 className={`ed-title ms-title ${className}`}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span className="ms-mask">
            <span className="ms-line" style={{ '--i': i } as CSSProperties}>
              {line.map((part, j) =>
                typeof part === 'string' ? (
                  <Fragment key={j}>{part}</Fragment>
                ) : (
                  <span key={j} className="ms-key">
                    {part.key}
                  </span>
                ),
              )}
            </span>
          </span>
        </Fragment>
      ))}
    </h2>
  )
}

/* ── 02 / The idea ──────────────────────────────────────────────────────── */

const STEPS = [
  { icon: Ship, text: 'A ship sends its position.' },
  { icon: Satellite, text: 'LISAT-01 picks it up in orbit.' },
  { icon: RadioTower, text: 'Our ground stations in Portugal receive the data.' },
]

/** The part of the line from step `i` to the next, drawn as the line reaches it. */
function Segment({ i, at }: { i: number; at: MotionValue<number> }) {
  const span = STEPS.length - 1
  const fill = useTransform(at, [i / span, (i + 1) / span], [0, 1])
  return (
    <span className="ms-step-track" aria-hidden="true">
      <motion.span className="ms-step-fill" style={{ '--fill': fill } as unknown as MotionStyle} />
    </span>
  )
}

/**
 * The three steps side by side (one above another on a phone), joined by one
 * blue line that draws with the scroll; each step lights up as the line gets
 * to it. With reduced motion the line is drawn and every step is lit.
 */
function Steps() {
  const root = useRef<HTMLOListElement>(null)
  const still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: root, offset: ['start 0.8', 'end 0.65'] })
  const [reached, setReached] = useState(0)
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setReached(v <= 0.01 ? 0 : Math.floor(v * (STEPS.length - 1) + 0.001) + 1)
  })
  const lit = still ? STEPS.length : reached

  return (
    <ol ref={root} className="ms-steps" data-still={still ? '' : undefined}>
      {STEPS.map(({ icon: Icon, text }, i) => (
        <li key={text} className="ms-step" data-lit={i < lit ? '' : undefined}>
          {i < STEPS.length - 1 ? <Segment i={i} at={scrollYProgress} /> : null}
          <span className="ms-step-icon" aria-hidden="true">
            <Icon className="h-6 w-6" strokeWidth={1.5} />
          </span>
          <p className="ms-text ms-step-text text-[1.0625rem] leading-relaxed">{text}</p>
        </li>
      ))}
    </ol>
  )
}

function Idea() {
  const head = useRef<HTMLDivElement>(null)
  useEntrance(head)

  return (
    <div className="ms-idea">
      <div ref={head} className="ms-idea-head">
        <Label>The idea</Label>
        <Title className="mt-5" lines={[['Ships already say'], [{ key: 'where they are.' }]]} />
        <p className="ms-text ms-fade mt-6 max-w-md text-[1.0625rem] leading-relaxed">
          Many ships carry AIS, a radio system that broadcasts who they are and where
          they&rsquo;re going.
        </p>
      </div>
      <Steps />
    </div>
  )
}

/**
 * Chapter 02 of the mission's story, the idea: ships already say where they
 * are. It follows the opening (MissionOpening, chapter 01) on #FCFCFA, the
 * colour the opening's horizon rises in.
 *
 * Scrolling is the browser's own: nothing here is pinned. Each part comes in
 * once (see `.ms-*` in globals.css), and the line between the steps follows
 * the scroll.
 */
export function MissionStory() {
  return (
    <Section tone="paper" spacing="none" className="ms-after">
      <Container wide>
        <Idea />
      </Container>
    </Section>
  )
}
