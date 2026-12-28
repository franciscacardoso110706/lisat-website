'use client'

import { useRef } from 'react'
import { useAnimationFrame } from 'framer-motion'
import { useHero } from './HomeMotion'

/**
 * The sky of the Updates cover (components/ui/Starfield.tsx), for the
 * homepage: the same stars over the same blue light, in the letters the hero
 * opens through and behind the photographs of the windows further down.
 *
 * It differs where it has to. The letters show a twentieth of the screen, so
 * there are more stars. They do not flee the pointer: the whole sky drifts,
 * never more than 6px against the letters. And only a few of them twinkle.
 */
function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** One star to this many square pixels. */
const ROOM = 800
/** Pixels of sky past each edge, for it to drift into. */
const EDGE = 16
/** The slow circle it drifts in, in pixels, and how long one takes, in seconds. */
const DRIFT = { radius: 2.6, seconds: 24 }
/** How much of the letters' own drift with the pointer it lags behind by. */
const PARALLAX = 0.3

type Star = { x: number; y: number; r: number; o: number; speed: number; phase: number; big: boolean }

function makeStars(width: number, height: number): Star[] {
  const rand = mulberry32(20240)
  return Array.from({ length: Math.round((width * height) / ROOM) }, () => {
    const big = rand() > 0.85
    return {
      x: rand() * width,
      y: rand() * height,
      r: big ? 1.3 + rand() * 0.6 : 0.7 + rand() * 0.5,
      o: big ? 0.85 + rand() * 0.15 : 0.5 + rand() * 0.45,
      speed: 0.4 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
      big,
    }
  })
}

function drawStar(ctx: CanvasRenderingContext2D, s: Star, light: number) {
  if (s.big) {
    ctx.fillStyle = `rgba(190, 215, 255, ${s.o * light * 0.18})`
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r * 3.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = `rgba(255, 255, 255, ${s.o * light})`
  ctx.beginPath()
  ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
  ctx.fill()
}

/**
 * The stars, drifting and twinkling while `running()` says so, and drawn once
 * otherwise (and again whenever their size changes). `offset()` moves the
 * whole sky, in pixels.
 */
export function StarSky({
  className,
  running,
  offset,
}: {
  className: string
  running: () => boolean
  offset?: () => readonly [number, number]
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  /** The stars that keep still, drawn once, and the few that twinkle. */
  const sky = useRef<{ key: string; still: HTMLCanvasElement; twinkling: Star[] } | null>(null)

  useAnimationFrame((time) => {
    const canvas = ref.current
    // Nothing to draw where it does not show.
    if (!canvas || canvas.clientWidth === 0) return
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const key = `${w} ${h} ${dpr}`
    const fresh = sky.current?.key !== key
    if (!fresh && !running()) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    if (fresh) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      const still = document.createElement('canvas')
      still.width = Math.round((w + EDGE * 2) * dpr)
      still.height = Math.round((h + EDGE * 2) * dpr)
      const stars = makeStars(w + EDGE * 2, h + EDGE * 2)
      const twinkles = (s: Star, i: number) => s.big && i % 3 === 0
      const into = still.getContext('2d')
      if (!into) return
      into.scale(dpr, dpr)
      stars.forEach((s, i) => {
        if (!twinkles(s, i)) drawStar(into, s, 1)
      })
      sky.current = { key, still, twinkling: stars.filter(twinkles) }
    }

    const { still, twinkling } = sky.current!
    const turn = (time / 1000 / DRIFT.seconds) * Math.PI * 2
    const [dx, dy] = offset ? offset() : [0, 0]
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    ctx.translate(Math.cos(turn) * DRIFT.radius + dx - EDGE, Math.sin(turn) * DRIFT.radius + dy - EDGE)
    ctx.drawImage(still, 0, 0, w + EDGE * 2, h + EDGE * 2)
    for (const s of twinkling) {
      drawStar(ctx, s, 0.75 + 0.25 * Math.sin((time / 1000) * s.speed + s.phase))
    }
  })

  return (
    <div className={className} aria-hidden="true">
      <canvas ref={ref} className="h-full w-full" />
    </div>
  )
}

/** The sky in the hero's letters, until the photograph covers it. */
export function HomeStars() {
  const { photo, driftX, driftY } = useHero()
  return (
    <StarSky
      className="hm-hero-sky"
      running={() => photo.get() < 1}
      // The letters move by -drift with the pointer; the sky, by a little less.
      offset={() => [-driftX.get() * (1 - PARALLAX), -driftY.get() * (1 - PARALLAX)]}
    />
  )
}
