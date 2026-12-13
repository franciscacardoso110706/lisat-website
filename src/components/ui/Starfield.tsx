'use client'

import { useEffect, useRef } from 'react'

/**
 * A field of small stars that twinkle slowly, for the dark openings. They move
 * away from the pointer as it passes and drift back once it has gone.
 *
 * The stars are placed by a seeded generator, so every visit draws the same
 * sky. It is decorative only; under `prefers-reduced-motion` it is drawn once
 * and stays still.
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

const rand = mulberry32(20240)

const stars = Array.from({ length: 190 }, () => {
  const big = rand() > 0.85
  return {
    x: rand(),
    y: rand(),
    r: big ? 1.3 + rand() * 0.6 : 0.7 + rand() * 0.5,
    o: big ? 0.85 + rand() * 0.15 : 0.5 + rand() * 0.45,
    speed: 0.4 + rand() * 0.9,
    phase: rand() * Math.PI * 2,
    big,
  }
})

/** How far the pointer's push reaches, and how hard it pushes, in px. */
const REACH = 200
const PUSH = 140

export function Starfield({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let w = 0
    let h = 0
    let raf = 0
    let visible = true
    const pointer = { x: -9999, y: -9999 }
    // Where each star is now, as an offset from its home.
    const offset = stars.map(() => ({ x: 0, y: 0 }))

    const resize = () => {
      const box = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = box.width
      h = box.height
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h)
      stars.forEach((s, i) => {
        const hx = s.x * w
        const hy = s.y * h
        const o = offset[i]

        // Where the pointer would send this star, and ease towards it.
        let tx = 0
        let ty = 0
        if (!still) {
          const dx = hx + o.x - pointer.x
          const dy = hy + o.y - pointer.y
          const d = Math.hypot(dx, dy)
          if (d < REACH && d > 0.01) {
            const force = (1 - d / REACH) ** 1.5 * PUSH
            tx = (dx / d) * force
            ty = (dy / d) * force
          }
        }
        o.x += (tx - o.x) * 0.1
        o.y += (ty - o.y) * 0.1

        const twinkle = still
          ? 1
          : 0.6 + 0.4 * Math.sin(time * 0.001 * s.speed + s.phase)
        const x = hx + o.x
        const y = hy + o.y
        if (s.big) {
          ctx.fillStyle = `rgba(190, 215, 255, ${s.o * twinkle * 0.18})`
          ctx.beginPath()
          ctx.arc(x, y, s.r * 3.2, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${s.o * twinkle})`
        ctx.beginPath()
        ctx.arc(x, y, s.r, 0, Math.PI * 2)
        ctx.fill()
      })
      if (!still && visible) raf = requestAnimationFrame(draw)
    }

    const start = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(draw)
    }

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const box = canvas.getBoundingClientRect()
      pointer.x = e.clientX - box.left
      pointer.y = e.clientY - box.top
    }
    const onLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    resize()
    if (still) {
      draw(0)
    } else {
      start()
      window.addEventListener('pointermove', onMove)
      document.addEventListener('pointerleave', onLeave)
    }
    const ro = new ResizeObserver(() => {
      resize()
      if (still) draw(0)
    })
    ro.observe(canvas)
    // Nothing to draw while the opening is scrolled out of sight.
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible && !still) start()
    })
    io.observe(canvas)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className={className} />
}
