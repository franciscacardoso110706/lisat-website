'use client'

import { useEffect, useRef } from 'react'
import Image from 'next/image'
import { useScroll } from 'framer-motion'
import { Container, Section } from '@/components/ui/Section'
import { SectionIndex } from '@/components/ui/Technical'
import { phases } from '@/data/mission'

/**
 * The mission, in orbit.
 *
 * The milestones ride a glowing ellipse seen from a little above: the ones on
 * the far side are small, dim and soft, the one in front is large and sharp.
 * Scrolling turns the ring, so each milestone comes round from the back to
 * the front in turn, and a small blue cube rides the ring between them.
 *
 * The section is as tall as the journey needs and the stage sticks to the
 * screen while the ring turns. Every milestone is in the markup in order, so
 * without script they are simply a list.
 */

const TAU = Math.PI * 2

export function MissionJourney() {
  const track = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const ring = useRef<SVGEllipseElement>(null)
  const trail = useRef<SVGPathElement>(null)
  const cube = useRef<HTMLSpanElement>(null)
  const cubeBody = useRef<HTMLSpanElement>(null)
  const items = useRef<(HTMLLIElement | null)[]>([])
  const n = phases.length

  const { scrollYProgress } = useScroll({
    target: track,
    offset: ['start start', 'end end'],
  })

  useEffect(() => {
    const stageEl = stage.current
    const ringEl = ring.current
    const trailEl = trail.current
    const cubeEl = cube.current
    const bodyEl = cubeBody.current
    if (!stageEl || !ringEl || !trailEl || !cubeEl || !bodyEl) return

    let rx = 400
    let ry = 80
    let cx = 0
    let cy = 0
    // Half the height of a photograph: each card hangs from its photo's centre.
    let pc = 100
    // Where the cube waits on the ring: at the right edge of the front photograph.
    let cubeAngle = 0.3

    const render = (raw: number) => {
      const p = Math.min(Math.max(raw, 0), 1)
      // Milestone k is in front when progress is k / (n - 1).
      const turn = p * (n - 1) * (TAU / n)

      // Where the cube waits, across from the middle of the ring.
      const cubeX = Math.sin(cubeAngle) * rx
      let touching = 0
      items.current.forEach((li, i) => {
        if (!li) return
        // The ring turns so the photographs slide right to left under the
        // cube: against them, the cube travels left to right.
        const a = i * (TAU / n) - turn
        const t = (Math.cos(a) + 1) / 2 // 1 in front, 0 at the back
        const x = Math.sin(a) * rx
        const y = Math.cos(a) * ry
        li.style.transformOrigin = `50% ${pc}px`
        li.style.transform = `translate(-50%, ${-pc}px) translate(${x}px, ${y}px) scale(${0.46 + 0.54 * t})`
        // A milestone appears as the ring brings it round, not before.
        const reveal = Math.min(Math.max((p * (n - 1) - (i - 1.7)) / 0.8, 0), 1)
        li.style.opacity = `${reveal}`
        // Dimmed with brightness, not opacity, so the photograph stays solid
        // and the line never shows through it.
        const shade = 0.35 + 0.65 * t ** 1.3
        li.style.zIndex = `${2 + Math.round(t * 100)}`
        li.style.filter = `brightness(${shade.toFixed(3)})${t < 0.6 ? ` blur(${((0.6 - t) * 2.2).toFixed(2)}px)` : ''}`
        // When the cube reaches a photograph it vanishes into it, and the
        // photograph takes on its glow.
        const halfW = (li.offsetWidth * (0.46 + 0.54 * t)) / 2
        const reach = Math.min(cubeX - (x - halfW), x + halfW - cubeX)
        let touch = t > 0.8 ? Math.min(Math.max(reach / 36, 0), 1) : 0
        // The first photograph starts out already lit: the cube is in it.
        if (i === 0) touch = Math.max(touch, Math.min(Math.max(1 - (p * (n - 1)) / 0.3, 0), 1))
        touching = Math.max(touching, touch)
        li.style.setProperty('--touch', `${touch}`)
        li.style.setProperty('--detail', `${Math.min(Math.max((t - 0.9) / 0.1, 0), 1)}`)
        li.style.pointerEvents = t > 0.85 ? 'auto' : 'none'
      })

      // The cube stays in view at the front of the ring, right against the
      // photograph; the ring turns under it and the line it lays slides away
      // with the photographs, from right to left.
      const a0 = cubeAngle
      const sweep = p * (n - 1) * (TAU / n)
      const ca = a0
      let d = ''
      const steps = Math.max(2, Math.ceil(sweep / 0.06))
      for (let k = 0; k <= steps; k += 1) {
        const ak = a0 - sweep + (sweep * k) / steps
        d += `${k ? 'L' : 'M'} ${(cx + Math.sin(ak) * rx).toFixed(1)} ${(cy + Math.cos(ak) * ry).toFixed(1)} `
      }
      trailEl.setAttribute('d', d)
      const ct = (Math.cos(ca) + 1) / 2
      cubeEl.style.transform = `translate(${Math.sin(ca) * rx}px, ${Math.cos(ca) * ry}px) scale(${0.7 + 0.6 * ct})`
      cubeEl.style.opacity = `${1 - touching}`
      bodyEl.style.transform = `rotateX(-28deg) rotateY(${-sweep * 3}rad)`
    }

    const measure = () => {
      const w = stageEl.clientWidth
      rx = Math.min(w * (w < 640 ? 0.85 : 0.62), 1100)
      ry = w < 640 ? 80 : 150
      cx = w / 2
      const photo = items.current[0]?.querySelector<HTMLElement>('.mo-photo') ?? null
      if (photo) pc = photo.offsetHeight / 2
      const half = (items.current[0]?.offsetWidth ?? 300) / 2 + 36
      cubeAngle = Math.asin(Math.min(half / rx, 0.95))
      cy = ry + 36
      items.current.forEach((li) => {
        if (li) li.style.top = `${cy}px`
      })
      ringEl.setAttribute('cx', `${w / 2}`)
      ringEl.setAttribute('cy', `${cy}`)
      ringEl.setAttribute('rx', `${rx}`)
      ringEl.setAttribute('ry', `${ry}`)
      cubeEl.style.left = `${w / 2}px`
      cubeEl.style.top = `${cy}px`
      render(scrollYProgress.get())
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(stageEl)
    const off = scrollYProgress.on('change', render)
    return () => {
      ro.disconnect()
      off()
    }
  }, [scrollYProgress, n])

  return (
    <Section tone="void" spacing="none" id="journey" clip={false} className="pb-24 pt-0 md:pb-32">
      <Container wide className="pb-0 pt-24 md:pt-32">
        <div className="max-w-2xl">
          <SectionIndex index="03" label="Journey" />
          <h2 className="mt-9 text-display-md">From an idea to orbit.</h2>
        </div>
      </Container>

      <div ref={track} className="mo-track" style={{ height: `${n * 55 + 60}vh` }}>
        <div className="mo-sticky">
          <div ref={stage} className="mo-stage">
            <svg className="mo-svg" aria-hidden="true">
              <defs>
                <linearGradient id="mo-ring" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#2e61d3" stopOpacity="0.15" />
                  <stop offset="1" stopColor="#6f96f0" stopOpacity="0.95" />
                </linearGradient>
              </defs>
              <ellipse ref={ring} className="mo-ring" fill="none" />
            </svg>

            <svg className="mo-svg mo-svg--top" aria-hidden="true">
              <path ref={trail} className="mo-trail" fill="none" />
            </svg>

            <span ref={cube} className="mo-cube" aria-hidden="true">
              <span ref={cubeBody} className="jx-cube">
                {[
                  'jx-cube-face--f',
                  'jx-cube-face--b',
                  'jx-cube-face--l',
                  'jx-cube-face--r',
                  'jx-cube-face--t',
                  'jx-cube-face--u',
                ].map((face) => (
                  <span key={face} className={`jx-cube-face ${face}`} />
                ))}
              </span>
            </span>

            <ol className="contents">
              {phases.map((phase, i) => (
                <li
                  key={phase.id}
                  ref={(el) => {
                    items.current[i] = el
                  }}
                  className="mo-card"
                >
                  {phase.image ? (
                    <div className="mo-photo relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-surface-raised">
                      <Image
                        src={phase.image}
                        alt={phase.imageAlt ?? ''}
                        fill
                        sizes="(min-width: 640px) 26rem, 16rem"
                        className="object-cover"
                        style={phase.imagePosition ? { objectPosition: phase.imagePosition } : undefined}
                      />
                    </div>
                  ) : (
                    <div className="mo-photo aspect-[16/10] w-full rounded-[20px] border border-white/15 bg-white/5" />
                  )}
                  <div className="mo-detail">
                    <p className="eyebrow tabular mt-4 text-accent">{phase.period}</p>
                    <h3 className="mt-1.5 text-[clamp(1.125rem,1.6vw,1.5rem)] font-semibold leading-tight tracking-tightest text-chalk">
                      {phase.name}
                    </h3>
                    <p className="mt-2 text-[0.875rem] leading-relaxed text-chalk-muted">
                      {phase.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </Section>
  )
}
