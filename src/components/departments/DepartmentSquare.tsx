'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { DepartmentGlyph } from './DepartmentGlyph'
import { clsx } from '@/lib/utils'
import type { Department, DepartmentSlug } from '@/lib/types'

/**
 * A department card, small and square.
 *
 * One click turns it from the abbreviation to what the department is; a second
 * click anywhere turns it back. It is lit in the logo blue while the pointer
 * is over it. The face turned away is `inert`, so focus never lands on it.
 */
export function DepartmentSquare({
  dept,
  index,
  count,
}: {
  dept: Pick<Department, 'name' | 'abbr' | 'tagline'> &
    Partial<Pick<Department, 'roleOnLisat01' | 'disciplines'>> & {
      slug: DepartmentSlug
    }
  index: number
  count: number
}) {
  const [flipped, setFlipped] = useState(false)
  const flip = () => setFlipped((v) => !v)

  const face =
    'absolute inset-0 flex flex-col justify-between overflow-hidden p-4 text-left text-white [backface-visibility:hidden] [-webkit-backface-visibility:hidden] md:p-6'
  const light = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[radial-gradient(130%_85%_at_50%_0%,rgb(46_97_211/0.85),rgb(46_97_211/0.28)_50%,transparent_80%)] opacity-0 shadow-[inset_0_0_45px_rgb(46_97_211/0.45)] transition-opacity duration-500 group-hover:opacity-100"
    />
  )

  return (
    <div className="group relative aspect-square [perspective:1200px]">
      <div
        className={clsx(
          'relative h-full transition-transform duration-700 [transform-style:preserve-3d] motion-reduce:transition-none',
          flipped && '[transform:rotateY(180deg)]',
        )}
      >
        <button
          type="button"
          onClick={flip}
          aria-expanded={flipped}
          {...(flipped ? { inert: true } : {})}
          className={clsx(face, 'tone-void')}
        >
          {light}
          <DepartmentGlyph
            slug={dept.slug}
            className="pointer-events-none absolute -right-6 -top-2 h-3/4 w-3/4 text-accent opacity-[0.16]"
          />
          <span className="eyebrow tabular relative flex w-full justify-between gap-2 text-white/60">
            <span>{String(index + 1).padStart(2, '0')}</span>
            <span>
              {count} {count === 1 ? 'member' : 'members'}
            </span>
          </span>
          <span className="relative block font-display text-[clamp(1.75rem,4vw,3.5rem)] font-semibold leading-none">
            {dept.abbr}
          </span>
        </button>

        <div
          {...(flipped ? {} : { inert: true })}
          onClick={(e) => {
            if (!(e.target as Element).closest('a, button')) flip()
          }}
          className={clsx(
            face,
            'tone-void cursor-pointer [transform:rotateY(180deg)]',
          )}
        >
          {light}
          {/* Everything the department card says. Scrolls if a square is too
              small to hold it all. */}
          <div className="relative min-h-0 flex-1 overflow-y-auto">
            <h2 className="font-display text-[clamp(1rem,1.7vw,1.375rem)] font-medium leading-snug">
              {dept.name}
            </h2>
            <p className="mt-2 text-[0.8125rem] leading-relaxed text-white/80">
              {dept.roleOnLisat01 ?? dept.tagline}
            </p>
          </div>
          {dept.disciplines ? (
            <ul className="relative mt-3 flex flex-wrap gap-1.5">
              {dept.disciplines.slice(0, 3).map((d) => (
                <li
                  key={d}
                  className="rounded-control border border-white/25 px-2.5 py-1 text-[0.625rem] font-medium uppercase tracking-wider text-white/80"
                >
                  {d}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="relative mt-3 flex flex-wrap items-center justify-between gap-2">
            {/* The board is not a department, so there is nothing to explore. */}
            {dept.slug === 'board' ? (
              <span />
            ) : (
              <Link
                href={`/departments/${dept.slug}`}
                className="inline-flex items-center gap-1.5 rounded-control bg-[#2e61d3] px-3 py-2 text-xs font-medium md:px-4"
              >
                Explore
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            <button
              type="button"
              onClick={flip}
              className="eyebrow text-white/70 hover:text-white"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
