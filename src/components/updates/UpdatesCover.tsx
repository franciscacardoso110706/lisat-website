'use client'

import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion'
import { Starfield } from '@/components/ui/Starfield'
import { mission } from '@/data/mission'
import { clsx } from '@/lib/utils'
import type { CSSProperties, PointerEvent } from 'react'

/**
 * The journal cover.
 *
 * The two words, one above the other, and a cube of the newest stories beside
 * them. Each of the six faces is one story, so the cover changes by itself
 * whenever the news does: the page hands in the latest updates and this
 * component only draws them.
 *
 * The arrows and the dots turn the cube. So does the mouse: over the cube it
 * follows the pointer, turning right as the mouse moves right and left as it
 * moves left, and rolling over to show its bottom face as the mouse goes down
 * (its top as it goes up). When the mouse leaves it settles on the nearest
 * face. On a
 * touch screen a finger drags it the same way, and up or down towards the
 * bottom and top faces. On a touch screen it also turns by itself until someone
 * uses it. The cube is seen slightly from above and the side, and every
 * face is shaded by how far it turns away from the viewer, so it reads as a
 * solid.
 */

/** What one face of the cube needs; the page builds it from an update. */
export interface CoverFace {
  slug: string
  title: string
  label: string
  src: string
  alt: string
  position?: string
}

/** The resting turn: the right-hand neighbour shows at the edge of the front. */
const BASE_YAW = -28
/** The resting tilt, looking slightly down on the cube. */
const BASE_PITCH = -30
/** How far the cube tips to show its top (or, the other way, its bottom). */
const TOP_PITCH = -60
/** Four faces round the sides, one on top and one underneath. */
const RING = 4
const SIDE_STEP = 360 / RING

type Place = 'side' | 'top' | 'bottom'

/** How far the cube turns, in degrees, for each pixel the hand drags it. */
const DRAG = 0.4
/** How far the hand moves before a press becomes a drag (and not a click). */
const DRAG_START = 6
/** With the mouse: degrees of turn per pixel sideways (a face every 180px). */
const HOVER_TURN = 0.5
/** The tilt past which the cube settles on its bottom face, or its top. */
const SHOW_BOTTOM = 15
const SHOW_TOP = -50

/** The turn and tilt the cube rests at for a given face. Looking at the top or
 *  bottom, it also turns the nearest way round so that face reads upright (a
 *  little off square, to stay in three dimensions). */
function aim(index: number, tip: number): [number, number] {
  const round = BASE_YAW - index * SIDE_STEP
  return [
    tip === 0 ? round : Math.round(round / 360) * 360 - 12,
    tip === 0 ? BASE_PITCH : tip === 1 ? TOP_PITCH : -TOP_PITCH,
  ]
}

/** One face. It is darker the further it turns away from the viewer. */
function Face({
  face,
  place,
  index = 0,
  yaw,
  pitch,
  front,
  priority,
}: {
  face: CoverFace
  place: Place
  index?: number
  yaw: MotionValue<number>
  pitch: MotionValue<number>
  front: boolean
  priority: boolean
}) {
  const rad = Math.PI / 180
  const shade = useTransform([yaw, pitch], ([y, p]: number[]) => {
    let facing: number
    if (place === 'top') facing = Math.cos((p + 90) * rad)
    else if (place === 'bottom') facing = Math.cos((p - 90) * rad)
    else facing = Math.cos((y + index * SIDE_STEP) * rad) * Math.cos(p * rad)
    return 0.62 * (1 - Math.max(0, facing))
  })

  const place3d =
    place === 'top'
      ? 'rotateX(90deg)'
      : place === 'bottom'
        ? 'rotateX(-90deg)'
        : `rotateY(${index * SIDE_STEP}deg)`

  return (
    <div
      className="absolute inset-0 [backface-visibility:hidden]"
      style={
        {
          transform: `${place3d} translateZ(calc(var(--cube) * 0.5))`,
        } as CSSProperties
      }
      aria-hidden={!front}
      {...(front ? {} : { inert: true })}
    >
      <Link
        href={`/updates/${face.slug}`}
        className="group relative block h-full w-full overflow-hidden rounded-[0.35rem] border border-white/20"
      >
        <Image
          src={face.src}
          alt={face.alt}
          fill
          priority={priority}
          sizes="320px"
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
          style={face.position ? { objectPosition: face.position } : undefined}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent"
        />
        <span className="absolute inset-x-0 bottom-0 p-4 text-left text-white">
          <span className="block text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-white/75">
            {face.label}
          </span>
          <span className="mt-1 line-clamp-2 block text-base font-semibold leading-snug">
            {face.title}
          </span>
        </span>
        {/* The shading that makes the turning faces look solid. */}
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#050a14]"
          style={{ opacity: shade }}
        />
      </Link>
    </div>
  )
}

export function UpdatesCover({ faces }: { faces: CoverFace[] }) {
  // Six faces. With fewer than six stories, the first ones come round again.
  const all: CoverFace[] =
    faces.length === 0 ? [] : Array.from({ length: 6 }, (_, i) => faces[i % faces.length])
  const ring = all.slice(0, RING)
  const top = all[4]
  const bottom = all[5]

  const [index, setIndex] = useState(0)
  // 0: round the sides, 1: looking at the top, -1: looking at the bottom.
  const [tip, setTip] = useState(0)
  const turns = ((index % RING) + RING) % RING
  // The drag in progress: where it started, the cube's turn and tilt then,
  // and which way it is going once the hand has moved far enough to tell.
  const drag = useRef<{
    id: number
    x: number
    y: number
    yaw: number
    pitch: number
    axis: 'x' | 'y' | null
  } | null>(null)
  // Set when a drag ends, so the release does not also open the story.
  const dragged = useRef(false)
  // The mouse over the cube: where it came in, and the cube's turn then. While
  // it is there the cube follows it, not the resting position.
  const hover = useRef<{ x: number; yaw: number } | null>(null)
  // On a touch screen the cube turns by itself until someone uses it. (On a
  // mouse it never does, so this flag is simply unused.)
  const [auto, setAuto] = useState(true)

  // Where the cube is heading, followed with a spring, plus the pointer's
  // small push on top.
  const yawTarget = useMotionValue(BASE_YAW)
  const pitchTarget = useMotionValue(BASE_PITCH)
  const yaw = useSpring(yawTarget, { stiffness: 70, damping: 16, mass: 0.9 })
  const pitch = useSpring(pitchTarget, { stiffness: 70, damping: 16, mass: 0.9 })
  useEffect(() => {
    // Never square on: the top and bottom are shown from a corner, so the
    // cube always reads as a solid. While the mouse is turning it, it is left
    // where the mouse puts it.
    if (hover.current) return
    const [y, p] = aim(index, tip)
    yawTarget.set(y)
    pitchTarget.set(p)
  }, [index, tip, yawTarget, pitchTarget])

  useEffect(() => {
    if (!auto) return
    const touch = window.matchMedia('(pointer: coarse)').matches
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!touch || still) return
    const t = setInterval(() => {
      setTip(0)
      setIndex((i) => i + 1)
    }, 4500)
    return () => clearInterval(t)
  }, [auto])

  /** One step to the side. If the cube is on its top or bottom, it first
   *  comes back round the sides. */
  const side = (by: number) => {
    setAuto(false)
    if (tip !== 0) setTip(0)
    else setIndex((i) => i + by)
  }

  /** One step up or down: towards the top (1) or the bottom (-1). */
  const upDown = (by: number) => {
    setAuto(false)
    setTip((t) => Math.max(-1, Math.min(1, t + by)))
  }

  /** The face nearest to the viewer for a given turn of the cube, and the
   *  resting turn nearest to it. */
  const faceAt = (y: number) => Math.round(-y / SIDE_STEP)
  const restAt = (y: number) => Math.round((BASE_YAW - y) / SIDE_STEP)

  /** Which way a tilt shows: the bottom (-1), the top (1) or the sides (0). */
  const tipAt = (p: number) => (p >= SHOW_BOTTOM ? -1 : p <= SHOW_TOP ? 1 : 0)

  /** The mouse over the cube turns it with the pointer: right as it moves
   *  right, left as it moves left. Up and down, it tips the cube by where the
   *  pointer is: in the middle the cube sits as it rests, towards the bottom
   *  it rolls over to show its bottom face, towards the top its top face. The
   *  face that comes round to the front is the one a click opens. */
  const onHover = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return
    if (!hover.current) {
      setAuto(false)
      hover.current = { x: e.clientX, yaw: yawTarget.get() }
    }
    const h = hover.current
    const box = e.currentTarget.getBoundingClientRect()
    const down = Math.max(-1, Math.min(1, (e.clientY - (box.top + box.height / 2)) / (box.height / 2)))
    const y = h.yaw + (e.clientX - h.x) * HOVER_TURN
    const p = down > 0 ? BASE_PITCH + down * (-TOP_PITCH - BASE_PITCH) : BASE_PITCH + down * (BASE_PITCH - TOP_PITCH)
    yawTarget.set(y)
    pitchTarget.set(p)
    const t = tipAt(p)
    if (t !== tip) setTip(t)
    const near = faceAt(y)
    if (t === 0 && near !== index) setIndex(near)
  }

  /** The mouse leaves: the cube settles on the face nearest the front, its
   *  bottom or its top if it was tipped far enough to show them. */
  const onHoverEnd = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !hover.current) return
    hover.current = null
    const t = tipAt(pitchTarget.get())
    const near = t === 0 ? restAt(yawTarget.get()) : index
    setIndex(near)
    setTip(t)
    const [y, p] = aim(near, t)
    yawTarget.set(y)
    pitchTarget.set(p)
  }

  /** A finger on the cube: nothing moves until it does. */
  const onDragStart = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' || e.button !== 0) return
    dragged.current = false
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      yaw: yawTarget.get(),
      pitch: pitchTarget.get(),
      axis: null,
    }
  }

  /** The cube follows the finger, one way at a time: round the sides, or over
   *  towards the top or bottom (never further than showing them). */
  const onDragMove = (e: PointerEvent<HTMLDivElement>) => {
    onHover(e)
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.axis) {
      if (Math.hypot(dx, dy) < DRAG_START) return
      d.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      setAuto(false)
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (d.axis === 'x') yawTarget.set(d.yaw + dx * DRAG)
    else pitchTarget.set(Math.max(TOP_PITCH, Math.min(-TOP_PITCH, d.pitch - dy * DRAG)))
  }

  /** Letting go: the cube settles on the face nearest to where it was left
   *  (a short flick is enough to move on by one). */
  const onDragEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    drag.current = null
    if (!d.axis) return
    dragged.current = true
    let nextIndex = index
    let nextTip = tip
    if (d.axis === 'x') {
      const moved = (e.clientX - d.x) * DRAG
      let steps = -Math.round(moved / SIDE_STEP)
      if (steps === 0 && Math.abs(moved) > 16) steps = moved < 0 ? 1 : -1
      if (tip !== 0) nextTip = 0
      else nextIndex = index + steps
    } else {
      const moved = (e.clientY - d.y) * DRAG
      if (Math.abs(moved) > 16) nextTip = Math.max(-1, Math.min(1, tip + (moved > 0 ? 1 : -1)))
    }
    setIndex(nextIndex)
    setTip(nextTip)
    const [y, p] = aim(nextIndex, nextTip)
    yawTarget.set(y)
    pitchTarget.set(p)
  }

  /** The dots, in order: the four sides, the top, the bottom. */
  const show = (i: number) => {
    setAuto(false)
    if (i < RING) {
      setTip(0)
      setIndex((cur) => cur + (i - turns))
    } else {
      setTip(i === 4 ? 1 : -1)
    }
  }
  const activeDot = tip === 1 ? 4 : tip === -1 ? 5 : turns

  return (
    <section
      className="tone-void relative isolate flex min-h-[64svh] flex-col justify-center overflow-hidden pb-16 pt-[calc(var(--header-height)+1.5rem)] md:pb-20"
    >
      {/* A LISAT presentation, blurred into atmosphere behind the cover, as
          on the Partners hero. The extra bottom padding is the room the next
          section's curve rises into. */}
      <div className="blur-hero-photo" aria-hidden="true">
        <Image
          src="/images/updates/jornadasdomar-05.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-[50%_35%]"
        />
      </div>
      <div className="blur-hero-veil" aria-hidden="true" />
      {/* A further layer of night over the photograph, to keep the cover dark. */}
      <div aria-hidden="true" className="absolute inset-0 -z-[1] bg-[#030812]/55" />
      {/* The blue light of the department cards, behind the cube and from
          the top, and a sky of stars over it. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-[1] bg-[radial-gradient(55%_75%_at_72%_52%,rgb(46_97_211/0.34),rgb(46_97_211/0.1)_50%,transparent_75%),radial-gradient(130%_85%_at_50%_0%,rgb(46_97_211/0.26),rgb(46_97_211/0.07)_50%,transparent_80%)] shadow-[inset_0_0_90px_rgb(46_97_211/0.15)]"
      />
      <Starfield className="absolute inset-0 -z-[1] h-full w-full" />

      {/* The cover itself */}
      <div className="relative mx-auto w-full max-w-content gutter">
        <div className="grid items-center gap-12 py-6 lg:grid-cols-[1.15fr_1fr] lg:gap-6 lg:py-10">
          {/* The one place on the site set in Anton. It is a condensed
              poster face, so it takes a larger size, no synthetic weight and
              open rather than tight tracking — all three of which would be
              wrong for the heading face used everywhere else. */}
          <h1 className="flex flex-col text-center font-poster text-[clamp(3rem,11.5vw,8.5rem)] font-bold uppercase leading-[0.95] tracking-[0.07em] text-fg lg:text-left lg:text-[clamp(3.5rem,6.6vw,7.25rem)]">
            <span className="enter-fade block">Mission</span>
            <span
              className="enter-fade block"
              style={{ animationDelay: '120ms' }}
            >
              Updates
            </span>
          </h1>

          {all.length ? (
            <div
              className="flex flex-col items-center justify-center translate-y-8 [--cube:12rem] sm:[--cube:14rem] lg:[--cube:16.5rem]"
            >
              <div
                className="relative -m-12 select-none p-12 [perspective:1100px]"
                // The padding makes the area that turns the cube as big as the cube
                // looks, tipped and turning. On a touch screen, drags in any
                // direction belong to the cube, not the page.
                style={{ touchAction: 'none' }}
                onPointerDown={onDragStart}
                onPointerMove={onDragMove}
                onPointerUp={onDragEnd}
                onPointerCancel={onDragEnd}
                onPointerLeave={onHoverEnd}
                onDragStart={(e) => e.preventDefault()}
                onClickCapture={(e) => {
                  if (dragged.current) {
                    e.preventDefault()
                    e.stopPropagation()
                    dragged.current = false
                  }
                }}
              >
                {/* A soft shadow on the "floor" under the cube. */}
                <span
                  aria-hidden="true"
                  className="absolute bottom-2 left-1/2 h-8 w-[calc((100%-6rem)*0.95)] -translate-x-1/2 rounded-[50%] bg-black/55 blur-2xl"
                />
                <motion.div
                  className="relative [transform-style:preserve-3d]"
                  style={{
                    width: 'var(--cube)',
                    height: 'var(--cube)',
                    rotateX: pitch,
                    rotateY: yaw,
                  }}
                >
                  {ring.map((face, i) => (
                    <Face
                      key={`side-${i}`}
                      face={face}
                      place="side"
                      index={i}
                      yaw={yaw}
                      pitch={pitch}
                      front={tip === 0 && i === turns}
                      priority={i < 2}
                    />
                  ))}
                  <Face
                    face={top}
                    place="top"
                    yaw={yaw}
                    pitch={pitch}
                    front={tip === 1}
                    priority={false}
                  />
                  <Face
                    face={bottom}
                    place="bottom"
                    yaw={yaw}
                    pitch={pitch}
                    front={tip === -1}
                    priority={false}
                  />
                </motion.div>
              </div>

              {/* Dots: pick any of the six faces, and the way in without a
                  mouse. */}
              <div className="mt-24 flex items-center gap-2 lg:mt-28">
                <button
                  type="button"
                  onClick={() => side(-1)}
                  aria-label="Previous story"
                  className="mr-2 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => upDown(1)}
                  disabled={tip === 1}
                  aria-label="Show the top face"
                  className="mr-2 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 disabled:opacity-35"
                >
                  <ChevronUp className="h-5 w-5" aria-hidden="true" />
                </button>
                {all.map((face, i) => (
                  <button
                    key={`dot-${i}`}
                    type="button"
                    onClick={() => show(i)}
                    aria-label={`Show: ${face.title}`}
                    aria-current={i === activeDot ? 'true' : undefined}
                    className={clsx(
                      'h-2 rounded-full transition-all duration-300',
                      i === activeDot ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/70',
                    )}
                  />
                ))}
                <button
                  type="button"
                  onClick={() => upDown(-1)}
                  disabled={tip === -1}
                  aria-label="Show the bottom face"
                  className="ml-2 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25 disabled:opacity-35"
                >
                  <ChevronDown className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => side(1)}
                  aria-label="Next story"
                  className="ml-2 grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/25"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      {/* Foot of the cover. Deliberately sparse. */}
      <div className="relative mx-auto mt-4 w-full max-w-content gutter pb-4 md:mt-6 md:pb-6">
        <p className="max-w-sm text-[0.9375rem] leading-relaxed text-fg-muted">
          Follow the people, milestones and moments behind {mission.name}.
        </p>
      </div>
    </section>
  )
}
