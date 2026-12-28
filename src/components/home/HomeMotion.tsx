'use client'

import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
  type RefObject,
} from 'react'
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'

/** How far, in pixels, the photograph and the title drift with the pointer. */
const DRIFT = 8

type HeroMotion = {
  /** 0 while the hero is uncovered, 1 once the mission panel hides it. */
  progress: MotionValue<number>
  /** Pixels of scroll that takes. */
  span: MotionValue<number>
  /** 1 on a phone, where the scroll effects are gentler. */
  soft: MotionValue<number>
  driftX: MotionValue<number>
  driftY: MotionValue<number>
  /** In the opening scene, how far the photograph has come in over the stars. */
  photo: MotionValue<number>
  reduced: boolean
}

const HeroContext = createContext<HeroMotion | null>(null)

export function useHero() {
  const hero = useContext(HeroContext)
  if (!hero) throw new Error('Hero parts must be rendered inside HomeHero')
  return hero
}

/** How many times larger the cut-out letters are by the time they are gone. */
const ZOOM = 30

const clamp = (v: number) => Math.min(Math.max(v, 0), 1)
/** How far `v` is from `from` to `to`, between 0 and 1, easing at both ends. */
const part = (v: number, from: number, to: number) => {
  const t = clamp((v - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/**
 * The opening scene at `p`, from 0 (the cover) to 1 (the hero itself), as the
 * opacities globals.css reads. The letters grow from 0 to 0.62, first full of
 * stars; the photograph takes their place from 40% to 75% of the way.
 */
const GROWN = 0.62
const sceneAt = (p: number) => {
  const title = part(p, 0.72, 0.88)
  return {
    '--hm-cover': 1 - part(p, 0.46, 0.62),
    '--hm-photo': part(p, 0.4 * GROWN, 0.75 * GROWN),
    '--hm-edge': 1 - part(p, 0.12, 0.32),
    '--hm-dim': part(p, 0.64, 0.84),
    '--hm-first': Math.max(1 - part(p, 0.02, 0.16), title),
    '--hm-title': title,
    '--hm-late': part(p, 0.78, 0.96),
  }
}

/**
 * The homepage hero. It is sticky: first its opening scene plays with the
 * scroll (see HomeHeroTitle), then the mission panel rises over it. It also
 * measures what its parts need: how far it is covered and where the pointer is.
 * With reduced motion it neither sticks nor moves.
 */
export function HomeHero({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const reduced = Boolean(useReducedMotion())
  const { scrollY } = useScroll()

  const start = useMotionValue(0)
  const span = useMotionValue(0)
  const soft = useMotionValue(0)
  const progress = useTransform([scrollY, start, span], ([y, from, over]: number[]) =>
    reduced || over <= 0 ? 0 : Math.min(Math.max((y - from) / over, 0), 1),
  )

  /**
   * The opening scene: where its scroll starts and how long it is (0 where
   * there is none), the point of the letter A it grows from, how far that is
   * from the middle of the screen, and how far along it was last drawn.
   */
  const scene = useRef({ from: 0, length: 0, x: 0, y: 0, dx: 0, dy: 0, at: -1 })

  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const driftX = useSpring(pointerX, { stiffness: 60, damping: 18 })
  const driftY = useSpring(pointerY, { stiffness: 60, damping: 18 })
  const photo = useMotionValue(0)

  // A hero taller than the window sticks by its foot rather than its head,
  // so nothing in it is covered before it has been seen.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const style = getComputedStyle(el)
      // On a phone the hero is as tall as the screen without the browser's bar.
      const screen = Math.max(window.innerHeight, parseFloat(style.minHeight) || 0)
      const hidden = Math.max(el.offsetHeight - screen, 0)
      // The scroll the scene takes is the hero's bottom margin.
      const length = parseFloat(style.marginBottom) || 0
      el.style.setProperty('--hm-top', `${-hidden}px`)
      start.set(hidden + length)
      span.set(el.offsetHeight - hidden)
      soft.set(window.innerWidth < 768 ? 1 : 0)

      const s = scene.current
      s.from = hidden
      s.length = length
      s.at = -1
      const svg = el.querySelector<SVGSVGElement>('.hm-cover')
      const text = Array.from(el.querySelectorAll<SVGTextElement>('.hm-cover text')).find(
        (t) => t.getClientRects().length > 0 && t.textContent?.includes('A'),
      )
      if (!svg || !text) return
      // From the middle of the A's crossbar, so that it grows into the photograph.
      const letter = text.getExtentOfChar((text.textContent ?? '').indexOf('A'))
      s.x = letter.x + letter.width / 2
      s.y = text.y.baseVal[0].value - parseFloat(getComputedStyle(text).fontSize) * 0.2
      const hero = el.getBoundingClientRect()
      const cover = svg.getBoundingClientRect()
      s.dx = hero.width / 2 - (cover.left - hero.left) - s.x
      s.dy = hidden + screen / 2 - (cover.top - hero.top) - s.y
    }
    measure()
    document.fonts?.ready.then(measure)
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [start, span, soft])

  // The scene follows the scroll, softly, and nothing else.
  useAnimationFrame((_, delta) => {
    const el = ref.current
    const s = scene.current
    if (!el || s.length <= 0) return
    const to = clamp((window.scrollY - s.from) / s.length)
    if (to === s.at) return
    const next = s.at < 0 ? to : s.at + (to - s.at) * (1 - Math.exp(-delta / 90))
    s.at = Math.abs(to - next) < 0.0005 ? to : next

    const look = sceneAt(s.at)
    for (const [name, value] of Object.entries(look)) {
      el.style.setProperty(name, value.toFixed(3))
    }
    photo.set(look['--hm-photo'])
    // Growing by the same share at every step looks steady; the A drifts to
    // the middle of the screen on the way.
    const grown = clamp(s.at / GROWN)
    const scale = ZOOM ** grown
    const centred = grown * grown
    el.querySelectorAll('.hm-cover-zoom').forEach((g) =>
      g.setAttribute(
        'transform',
        `translate(${s.x + s.dx * centred} ${s.y + s.dy * centred}) scale(${scale}) translate(${-s.x} ${-s.y})`,
      ),
    )
    el.toggleAttribute('data-open', s.at > 0.85)
  })

  // Nothing loops behind the panel once the hero is out of sight.
  useMotionValueEvent(progress, 'change', (p) => {
    ref.current?.toggleAttribute('data-covered', p >= 1)
  })

  const onPointerMove = (e: PointerEvent) => {
    if (reduced || e.pointerType !== 'mouse' || window.innerWidth < 1024) return
    pointerX.set(((e.clientX / window.innerWidth) * 2 - 1) * DRIFT)
    pointerY.set(((e.clientY / window.innerHeight) * 2 - 1) * DRIFT)
  }

  const onPointerLeave = () => {
    pointerX.set(0)
    pointerY.set(0)
  }

  return (
    <HeroContext.Provider value={{ progress, span, soft, driftX, driftY, photo, reduced }}>
      <section
        ref={ref}
        className="hm-hero tone-void"
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        // Tabbing to the button before it shows, or while the panel covers it.
        onFocus={(e) => {
          if (!e.target.matches(':focus-visible')) return
          const unseen = scene.current.length > 0 && window.scrollY < start.get()
          if (unseen || progress.get() > 0.2) window.scrollTo({ top: start.get() })
        }}
      >
        {children}
      </section>
    </HeroContext.Provider>
  )
}

/**
 * The photograph. As the panel rises it shrinks to 0.92 (0.96 on a phone),
 * rounds its corners and darkens. It also drifts with the pointer, inside a
 * frame slightly smaller than itself, so its edges never show.
 */
export function HomeHeroPhoto({ children }: { children: ReactNode }) {
  const { progress, soft, driftX, driftY } = useHero()
  const scale = useTransform([progress, soft], ([p, s]: number[]) => 1 - p * (s ? 0.04 : 0.08))
  const clipPath = useTransform(
    [progress, soft],
    ([p, s]: number[]) => `inset(0px round ${p * (s ? 20 : 40)}px)`,
  )
  const shade = useTransform([progress, soft], ([p, s]: number[]) => p * (s ? 0.35 : 0.6))

  return (
    <div className="hm-hero-photo" aria-hidden="true">
      <motion.div className="hm-hero-frame" style={{ scale, clipPath }}>
        <motion.div className="hm-hero-drift" style={{ x: driftX, y: driftY }}>
          {children}
        </motion.div>
        <motion.div className="hm-hero-shade" style={{ opacity: shade }} />
      </motion.div>
    </div>
  )
}

/** The words: they leave faster than the photograph, and drift against it. */
export function HomeHeroLayer({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const { progress, span, soft, driftX, driftY } = useHero()
  const x = useTransform(driftX, (v) => -v)
  const y = useTransform(
    [progress, span, soft, driftY],
    ([p, over, s, drift]: number[]) => -p * over * (s ? 0.12 : 0.25) - drift,
  )

  return (
    <motion.div className={className} style={{ x, y }}>
      {children}
    </motion.div>
  )
}

/** The cover, in pixels from the second line: past the edges of any screen. */
const COVER = { x: -4000, y: -3000, width: 8000, height: 6000 }

/**
 * The hero title: plain text, read once, in its place from the start.
 *
 * Before it, while the hero is pinned, a night-blue cover lies over the
 * stars (HomeStars) with the second line cut out of it, larger. HomeHero makes
 * the cut-out grow with the scroll, and brings in the photograph on the way,
 * until that is all there is. Where
 * there is no such scene (reduced motion, no JavaScript), globals.css leaves
 * the cover out and the title is simply there.
 */
export function HomeHeroTitle({ first, second }: { first: string; second: string }) {
  const large = second.toUpperCase()

  return (
    <div className="hm-hero-heading">
      <svg className="hm-cover" width="1" height="1" aria-hidden="true">
        <mask id="hm-cover-cut" maskUnits="userSpaceOnUse" {...COVER}>
          <rect {...COVER} fill="#fff" />
          <g className="hm-cover-zoom" fill="#000">
            <use href="#hm-cover-letters" />
          </g>
        </mask>
        <rect {...COVER} className="hm-cover-fill" mask="url(#hm-cover-cut)" />
        {/* Cut as well, which leaves the outer half of the line: the font's
            own strokes cross inside the letters. */}
        <g className="hm-cover-edge" mask="url(#hm-cover-cut)">
          <g className="hm-cover-zoom">
            <g id="hm-cover-letters">
              {/* On one line, or on a phone a word to a line. */}
              <text className="hm-cover-wide" y="0.84em">
                {large}
              </text>
              {large.split(' ').map((word, i) => (
                <text key={word} className="hm-cover-tall" y={`${0.84 + i * 0.98}em`}>
                  {word}
                </text>
              ))}
            </g>
          </g>
        </g>
      </svg>
      <h1 className="hm-hero-title">
        <span className="hm-hero-first">{first}</span>{' '}
        <span className="ed-title-blue hm-key hm-hero-second">{second}</span>
      </h1>
    </div>
  )
}

/** A thin blue line running down at the foot of the hero, gone on the first scroll. */
export function HomeScrollCue() {
  const { scrollY } = useScroll()
  const opacity = useTransform(scrollY, [0, 80], [1, 0])

  return (
    <motion.div aria-hidden="true" className="hm-cue" style={{ opacity }}>
      <span className="hm-cue-track">
        <span className="hm-cue-line" />
      </span>
    </motion.div>
  )
}

/**
 * Reading progress for the homepage: a 2px #2E61D3 bar along the foot of the
 * compact header. It sits over the header's own 1px line, so the homepage
 * shows this one alone, and appears once the header has finished shrinking.
 * Hidden with reduced motion, as the header's own bar is.
 */
export function HomeProgress() {
  const reduced = useReducedMotion()
  const { scrollY, scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 40,
    restDelta: 0.001,
  })
  const [on, setOn] = useState(false)

  useMotionValueEvent(scrollY, 'change', (v) => setOn(v > 24))

  if (reduced) return null

  return (
    <motion.div
      aria-hidden="true"
      className="hm-progress"
      data-on={on ? '' : undefined}
      style={{ scaleX }}
    />
  )
}

/** A run of a title line: plain text, or a key word set in the LISAT blue. */
export type TitlePart = string | { key: string }

/**
 * A homepage title, one masked line per entry in `lines`.
 *
 * Key words reuse `ed-title-blue`, set solid #2E61D3 on the homepage (see
 * globals.css), and rise a beat after the rest of their line.
 * Words are never split, so a screen reader reads the title as written; the
 * space between lines is real text for the same reason.
 *
 * The motion is CSS, and plays once the surrounding HomeReveal reports the
 * block in view. The hero has its own title, HomeHeroTitle.
 */
export function HomeTitle({
  lines,
  className,
}: {
  lines: TitlePart[][]
  className?: string
}) {
  return (
    <h2 className={className}>
      {lines.map((line, i) => (
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          <span className="hm-mask">
            <span className="hm-line" style={{ '--i': i } as CSSProperties}>
              {line.map((part, j) =>
                typeof part === 'string' ? (
                  <Fragment key={j}>{part}</Fragment>
                ) : (
                  <span key={j} className="ed-title-blue hm-key">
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

/**
 * Plays a homepage block once, the first time it scrolls into view: label,
 * then title lines, then key words, then the text and links under them.
 *
 * Everything is visible by default. The block is only hidden once JavaScript
 * is running and can bring it back; with reduced motion, or
 * when the block is already on screen at load, it is left as it is.
 */
export function HomeReveal({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const node = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = node.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return

    // Text and links follow 200ms after the title's last line sets off.
    const lines = el.querySelectorAll('.hm-line').length
    el.style.setProperty('--hm-text', `${100 + Math.max(lines - 1, 0) * 90 + 200}ms`)

    el.dataset.hm = 'pending'
    // Read from the scroll: an IntersectionObserver can miss a block that is
    // inside a sticky one when the page jumps straight to it.
    const stop = () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
    const check = () => {
      if (el.getBoundingClientRect().top > window.innerHeight * 0.88) return
      el.dataset.hm = 'shown'
      stop()
    }
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return stop
  }, [])

  return (
    <div ref={node} className={className}>
      {children}
    </div>
  )
}

/**
 * When `ref` first had `share` of itself (or of the window, if it is taller)
 * in view, from performance.now(); null until then. Read from the scroll, as
 * HomeReveal is, so that a jump straight past it is not missed.
 */
export function useSeen(ref: RefObject<HTMLElement | null>, share = 0.25) {
  const [seen, setSeen] = useState<number | null>(null)

  useEffect(() => {
    if (seen !== null) return
    const stop = () => {
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
      cancelAnimationFrame(first)
    }
    const check = () => {
      const el = ref.current
      if (!el) return
      const box = el.getBoundingClientRect()
      const shown = Math.min(box.bottom, window.innerHeight) - Math.max(box.top, 0)
      if (shown < Math.min(box.height, window.innerHeight) * share) return
      stop()
      setSeen(performance.now())
    }
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    // Already in view at load.
    const first = requestAnimationFrame(check)
    return stop
  }, [ref, seen, share])

  return seen
}
