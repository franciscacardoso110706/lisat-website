'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { createSatellite } from '@/components/home/satellite.js'

/** Horizontal swing of the orbit (at most), and the distance down the page of one full swing. */
const MAX_SWING = 18
const PERIOD = 720
/** Where in the window the satellite rides, as a share of its height. */
const RIDE = 0.42
/** The cube fills about this share of its canvas; the rest is room for it to turn. */
const BODY = 0.62

/**
 * The LISAT-01 CubeSat in the left margin of a department page: the same 3D
 * model as the home page, turning slowly as the reader scrolls. It follows
 * the reader down the page on a gentle orbit and leaves a fine dashed blue
 * trail behind it. Scrolling back up draws the trail in again, so it fades
 * out behind the satellite.
 *
 * Purely decorative: aria-hidden, no pointer events, and it sits behind the
 * text. Positions are written straight to the elements on each animation
 * frame, so scrolling never re-renders React.
 */
export function ScrollSatellite() {
  const layer = useRef<HTMLDivElement>(null)
  const sat = useRef<HTMLDivElement>(null)
  const trailClip = useRef<HTMLDivElement>(null)
  const trailPath = useRef<SVGPathElement>(null)
  const trailSvg = useRef<SVGSVGElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  // No WebGL2, or the context was lost: show the photograph instead.
  const [flat, setFlat] = useState(false)

  // The 3D cube, turned by how far down the page the reader is.
  useEffect(() => {
    const el = canvas.current
    if (!el) return
    const model = createSatellite(el, { faces: '/images/home/lisat-01-faces.webp', onReady: null })
    if (!model) {
      setFlat(true)
      return
    }
    const lose = () => setFlat(true)
    const turn = () => {
      const room = document.documentElement.scrollHeight - window.innerHeight
      model.scroll(room > 0 ? Math.min(Math.max(window.scrollY / room, 0), 1) : 0.5)
    }
    turn()
    el.addEventListener('satellite-lost', lose)
    window.addEventListener('scroll', turn, { passive: true })
    window.addEventListener('resize', turn)
    return () => {
      model.destroy()
      el.removeEventListener('satellite-lost', lose)
      window.removeEventListener('scroll', turn)
      window.removeEventListener('resize', turn)
    }
  }, [])

  useEffect(() => {
    const root = layer.current
    const craft = sat.current
    const clip = trailClip.current
    const path = trailPath.current
    const svg = trailSvg.current
    if (!root || !craft || !clip || !path || !svg) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let height = 0
    let size = 0
    let axis = 0
    let swing = 0
    let shown = 0
    let frame = 0

    const xAt = (y: number) => axis + swing * Math.sin((2 * Math.PI * y) / PERIOD)

    // The orbit the satellite travels, drawn once per layout.
    const layout = () => {
      height = root.offsetHeight
      size = craft.offsetWidth
      axis = root.offsetWidth / 2
      // Narrow column on phones: swing less, so the cube itself stays in it.
      swing = Math.min(MAX_SWING, Math.max((root.offsetWidth - size * BODY) / 2 - 2, 0))
      // Full height of the page section; the clip above shows only the part
      // the satellite has already travelled.
      svg.setAttribute('viewBox', `0 0 ${root.offsetWidth} ${height}`)
      svg.style.height = `${height}px`
      let d = `M${xAt(0).toFixed(1)} 0`
      for (let y = 12; y <= height; y += 12) d += `L${xAt(y).toFixed(1)} ${y}`
      path.setAttribute('d', d)
    }

    const target = () => {
      const top = root.getBoundingClientRect().top
      const y = window.innerHeight * RIDE - top - size / 2
      return Math.min(Math.max(y, 0), Math.max(height - size * 1.3, 0))
    }

    const draw = () => {
      const goal = target()
      // A little lag, so it feels like it is following rather than pinned.
      shown = still ? goal : shown + (goal - shown) * 0.14
      if (Math.abs(goal - shown) < 0.3) shown = goal

      const centre = shown + size / 2
      const slope = (xAt(centre + 1) - xAt(centre - 1)) / 2
      craft.style.transform = `translate(${(xAt(centre) - size / 2).toFixed(1)}px, ${shown.toFixed(1)}px) rotate(${(Math.atan(slope) * -40).toFixed(2)}deg)`
      // The trail ends just behind the cube.
      clip.style.height = `${Math.max(centre - size * BODY * 0.3, 0).toFixed(1)}px`

      frame = shown === goal ? 0 : requestAnimationFrame(draw)
    }

    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw)
    }

    layout()
    shown = target()
    draw()

    const resize = new ResizeObserver(() => {
      layout()
      wake()
    })
    resize.observe(root)
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake)

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener('scroll', wake)
      window.removeEventListener('resize', wake)
    }
  }, [])

  return (
    <div ref={layer} className="dp-sat-layer" aria-hidden="true">
      <div ref={trailClip} className="dp-sat-trail">
        <svg ref={trailSvg}>
          <path ref={trailPath} />
        </svg>
      </div>
      <div ref={sat} className="dp-sat">
        {flat ? (
          <Image src="/images/departments/cubesat.webp" alt="" width={240} height={230} sizes="80px" />
        ) : (
          <canvas ref={canvas} />
        )}
      </div>
    </div>
  )
}
