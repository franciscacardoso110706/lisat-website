import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import type { Update } from '@/lib/types'

/**
 * A story as a photograph with its words on it: the date in a small pill, the
 * headline in white, and an arrow, over a blue shade that rises from the
 * bottom of the picture.
 *
 * The card keeps its width and gets shorter on a short screen, so the whole
 * card is always in view at once. Put it inside an element with
 * `container-type: inline-size`, so it can measure its height from its width.
 */
export function NewsCard({
  update,
  sizes,
  priority,
  loading,
}: {
  update: Update
  sizes: string
  priority?: boolean
  loading?: 'lazy'
}) {
  return (
    <Link
      href={`/updates/${update.slug}`}
      className="group relative isolate block h-[min(88cqw,26rem)] overflow-hidden sm:h-[min(118cqw,max(15rem,calc(100svh-17rem)))] rounded-[20px] bg-[#0c1728]"
    >
      <Image
        src={update.cover.src}
        alt={update.cover.alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={loading}
        className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
        style={update.cover.position ? { objectPosition: update.cover.position } : undefined}
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[#0b2a6b]/70 via-[#0b2a6b]/30 to-transparent to-60%"
      />

      <span className="absolute inset-x-0 bottom-0 flex flex-col items-start p-5">
        <time
          dateTime={update.date}
          className="rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#12296b]"
        >
          {formatDate(update.date)}
        </time>
        <span className="mt-3 block text-lg font-bold leading-snug text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.45)]">
          {update.title}
        </span>
        <span className="mt-4 grid h-9 w-9 place-items-center rounded-full border border-white/70 text-white transition-colors group-hover:bg-white group-hover:text-[#12296b]">
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </span>
      </span>
    </Link>
  )
}
