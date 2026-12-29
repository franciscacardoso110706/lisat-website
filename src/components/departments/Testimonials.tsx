'use client'

import {
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react'

export type Testimonial = { message: string; name: string }

/** How long the cards take to fly back in before the lid shuts, in ms. */
const CLOSE_MS = 700

/**
 * Testimonials from a department's members, kept in a locked box.
 *
 * A small silver key sits beside the title. Hold it and drag it down: as soon
 * as it is over the box, the lock gives, the lid lifts and the postcards fly
 * out of the box into a row. Click the open box and the cards fly back in, the
 * lid shuts, the lock closes and the key returns beside the title. With a
 * keyboard, Enter or Space on the key opens the box, and on the box closes it.
 *
 * The cards fly between the box and wherever the layout puts them (a FLIP:
 * their place in the row is measured, then they start at the box and move
 * there), so the row works at any width.
 */
export function Testimonials({ items }: { items: Testimonial[] }) {
  const [open, setOpen] = useState(false)
  const key = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const lock = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const drag = useRef<{ id: number; x: number; y: number; dx: number; dy: number } | null>(null)
  // Set at once, so a second pointer move or click before the re-render
  // cannot start the same thing twice.
  const busy = useRef<'idle' | 'open' | 'closing'>('idle')

  /** Each card's offset from its place in the row to the middle of the box. */
  const aimCardsAtBox = () => {
    const ul = list.current
    const b = box.current
    if (!ul || !b) return
    const br = b.getBoundingClientRect()
    const bx = br.left + br.width / 2
    const by = br.top + br.height * 0.4
    ul.querySelectorAll<HTMLElement>('.tm-card').forEach((card) => {
      const r = card.getBoundingClientRect()
      card.style.setProperty(
        '--from',
        `translate(${bx - (r.left + r.width / 2)}px, ${by - (r.top + r.height / 2)}px) scale(0.18)`,
      )
    })
  }

  const unlock = () => {
    const k = key.current
    const l = lock.current
    if (busy.current !== 'idle' || !k || !l) return
    busy.current = 'open'
    // The key glides into the lock and fades as the box opens.
    const kr = k.getBoundingClientRect()
    const lr = l.getBoundingClientRect()
    const d = drag.current ?? { dx: 0, dy: 0 }
    const tx = d.dx + (lr.left + lr.width / 2) - (kr.left + kr.width / 2)
    const ty = d.dy + (lr.top + lr.height * 0.62) - (kr.top + kr.height / 2)
    drag.current = null
    k.classList.remove('is-dragging')
    k.style.transform = `translate(${tx}px, ${ty}px) rotate(90deg) scale(0.55)`
    k.classList.add('is-used')
    setOpen(true)
  }

  const close = () => {
    const ul = list.current
    if (busy.current !== 'open' || !ul) return
    busy.current = 'closing'
    // Aim again (the page may have scrolled or resized), then fly back in.
    aimCardsAtBox()
    ul.dataset.closing = 'true'
    delete ul.dataset.out
    window.setTimeout(() => {
      const k = key.current
      if (k) {
        k.classList.remove('is-used')
        k.style.transform = ''
      }
      setOpen(false)
      busy.current = 'idle'
    }, CLOSE_MS)
  }

  // Once the cards are laid out, start each one at the box and let it fly.
  useLayoutEffect(() => {
    const ul = list.current
    if (!open || !ul) return
    aimCardsAtBox()
    // Apply the start positions before the flight begins.
    void ul.offsetHeight
    ul.dataset.out = 'true'
  }, [open])

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (busy.current !== 'idle' || e.button !== 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }
    e.currentTarget.classList.add('is-dragging')
  }

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    const b = box.current
    if (!d || d.id !== e.pointerId || !b) return
    d.dx = e.clientX - d.x
    d.dy = e.clientY - d.y
    e.currentTarget.style.transform = `translate(${d.dx}px, ${d.dy}px) rotate(35deg)`

    // Over the box: the lock gives.
    const kr = e.currentTarget.getBoundingClientRect()
    const br = b.getBoundingClientRect()
    const cx = kr.left + kr.width / 2
    const cy = kr.top + kr.height / 2
    if (cx > br.left && cx < br.right && cy > br.top && cy < br.bottom) unlock()
  }

  const onPointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return
    // Let go before the box: the key returns to its place.
    drag.current = null
    e.currentTarget.classList.remove('is-dragging')
    e.currentTarget.style.transform = ''
  }

  // A keyboard press (Enter or Space) arrives as a click with no detail.
  const onKeyClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) unlock()
  }

  const onBoxKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      close()
    }
  }

  return (
    <div className="tm" data-open={open || undefined}>
      <div className="tm-head">
        <div className="tm-title-row">
          <h2 className="ed-title dp-h2">Testimonials</h2>
          <button
            ref={key}
            type="button"
            className="tm-key"
            aria-label="Key: drag it onto the box below, or press it, to open the testimonials"
            disabled={open}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={onKeyClick}
          >
            <KeyIcon />
          </button>
        </div>
        <p className="tm-lede">Here you can have some insight from members of our departments</p>
      </div>

      <div className="tm-stage">
        {/* Once open, the box itself is the control that closes it. */}
        <div
          ref={box}
          className="tm-box"
          role={open ? 'button' : undefined}
          tabIndex={open ? 0 : undefined}
          aria-label={open ? 'Close the box and put the testimonials back' : undefined}
          onClick={open ? close : undefined}
          onKeyDown={open ? onBoxKey : undefined}
        >
          <div className="tm-box-mouth" aria-hidden="true" />
          <div className="tm-box-body" aria-hidden="true">
            <span className="tm-plate">LISAT · Testimonials</span>
          </div>
          <div className="tm-box-lid" aria-hidden="true">
            <span className="tm-hasp" />
          </div>
          {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
            <span key={c} className={`tm-corner tm-corner--${c}`} aria-hidden="true" />
          ))}
          <div ref={lock} className="tm-lock" aria-hidden="true">
            <LockIcon />
          </div>
        </div>
        <p className="tm-hint" aria-live="polite">
          {open ? 'Click the box to close it.' : 'Drag the key onto the box to open it.'}
        </p>

        {open ? (
          <ul ref={list} className="tm-cards">
            {items.map((t, i) => (
              <li
                key={i}
                className="tm-card"
                style={{ '--i': i, '--r': items.length - 1 - i } as React.CSSProperties}
              >
                <p className="tm-msg">{t.message}</p>
                <p className="tm-name">{t.name}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  )
}

/**
 * A silver pin-tumbler key, drawn bow to tip: a rounded bow with a ring hole
 * and a raised rim, a shoulder, and a grooved blade with its cuts.
 */
function KeyIcon() {
  return (
    <svg viewBox="0 0 96 36" width="72" height="27" aria-hidden="true">
      <defs>
        {/* Lit from above: bright edge, soft middle, darker underside. */}
        <linearGradient id="tm-key-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FDFEFF" />
          <stop offset="0.18" stopColor="#E3E8EE" />
          <stop offset="0.5" stopColor="#B9C1CB" />
          <stop offset="0.78" stopColor="#9AA3AE" />
          <stop offset="1" stopColor="#7D8793" />
        </linearGradient>
        <linearGradient id="tm-key-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Bow, with its ring hole. */}
      <path
        fillRule="evenodd"
        fill="url(#tm-key-metal)"
        stroke="#5E6975"
        strokeWidth="0.9"
        d="M17 3c8.6 0 14 6.4 14 15s-5.4 15-14 15S3 26.6 3 18 8.4 3 17 3Zm-6 15a4 4 0 1 0 8 0 4 4 0 0 0-8 0Z"
      />
      {/* Raised rim and a highlight across the bow. */}
      <path d="M17 7c6.2 0 10 4.6 10 11s-3.8 11-10 11" fill="none" stroke="#7D8793" strokeWidth="0.8" opacity="0.7" />
      <path d="M8 11c2-3.6 5.2-5.4 9-5.4" fill="none" stroke="url(#tm-key-rim)" strokeWidth="2" strokeLinecap="round" />

      {/* Shoulder. */}
      <path d="M30 12.5h6l1.5 1.5v8L36 23.5h-6Z" fill="url(#tm-key-metal)" stroke="#5E6975" strokeWidth="0.9" />

      {/* Blade with its cuts along the lower edge and a rounded tip. */}
      <path
        fill="url(#tm-key-metal)"
        stroke="#5E6975"
        strokeWidth="0.9"
        strokeLinejoin="round"
        d="M37.5 13.5H88l4.5 3.6-4.5 3.4h-3l-2.5 3.5-2.5-3.5h-3.5l-2.5 4-2.5-4H68l-2.5 3-2.5-3h-4l-2.5 4.2-2.5-4.2h-3.5l-2.5 3.2-2.5-3.2h-5.5Z"
      />
      {/* The groove that runs down the blade, and its highlight. */}
      <path d="M40 16.6h46" stroke="#76808C" strokeWidth="1" />
      <path d="M40 14.6h46" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="0.8" />
    </svg>
  )
}

/**
 * A silver padlock: a rounded shackle shaded as a steel bar, a brushed body
 * with a bevelled edge, rivets, and a keyhole set in a ring.
 */
function LockIcon() {
  return (
    <svg viewBox="0 0 48 60" width="42" height="52" aria-hidden="true">
      <defs>
        <linearGradient id="tm-lock-bar" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7D8793" />
          <stop offset="0.3" stopColor="#F4F7FA" />
          <stop offset="0.55" stopColor="#BAC2CC" />
          <stop offset="1" stopColor="#6F7A87" />
        </linearGradient>
        <linearGradient id="tm-lock-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F1F4F8" />
          <stop offset="0.35" stopColor="#CDD3DB" />
          <stop offset="0.7" stopColor="#AAB2BD" />
          <stop offset="1" stopColor="#8A94A0" />
        </linearGradient>
        <linearGradient id="tm-lock-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="tm-lock-hole" cx="0.5" cy="0.4" r="0.6">
          <stop offset="0" stopColor="#1C232C" />
          <stop offset="1" stopColor="#3D4752" />
        </radialGradient>
      </defs>

      {/* Shackle: a bar of steel, lit along one side. */}
      <path
        className="tm-lock-shackle"
        d="M13 27V16a11 11 0 0 1 22 0v11"
        fill="none"
        stroke="url(#tm-lock-bar)"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* Body, its bevel and a sheen across the top. */}
      <rect x="4" y="24" width="40" height="33" rx="6" fill="url(#tm-lock-body)" stroke="#5E6975" strokeWidth="0.9" />
      <rect x="6.5" y="26.5" width="35" height="28" rx="4.5" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="0.8" />
      <rect x="8" y="27.5" width="32" height="5" rx="2.5" fill="url(#tm-lock-shine)" />

      {/* Rivets. */}
      {[
        [10, 31],
        [38, 31],
        [10, 51],
        [38, 51],
      ].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="1.6" fill="#8A94A0" />
          <circle cx={cx - 0.4} cy={cy - 0.4} r="0.7" fill="#FFFFFF" opacity="0.8" />
        </g>
      ))}

      {/* Keyhole in a bevelled ring. */}
      <circle cx="24" cy="38.5" r="6" fill="#9AA3AE" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="0.8" />
      <circle cx="24" cy="37.5" r="2.8" fill="url(#tm-lock-hole)" />
      <path d="M22.6 39h2.8l0.8 6h-4.4Z" fill="url(#tm-lock-hole)" />
    </svg>
  )
}
