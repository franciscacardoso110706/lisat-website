import { LeaningPhoto } from '@/components/ui/LeaningPhoto'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Container, Section } from '@/components/ui/Section'
import { Reveal } from '@/components/ui/Reveal'
import { categoryLabel } from '@/data/updates'
import { formatDate } from '@/lib/utils'
import type { Update } from '@/lib/types'

/**
 * The first page of the journal: four stories, image first.
 *
 * No containers — the photograph is the object and the page shows through
 * around everything else. Whitespace does the work a card border would
 * otherwise do, which is what keeps this reading as a magazine spread rather
 * than a dashboard.
 *
 * No excerpts either: the point is that a reader can scan all four in a
 * glance and open the one they want.
 */
export function LatestUpdates({ updates }: { updates: Update[] }) {
  if (updates.length === 0) return null

  return (
    <Section tone="paper" join="curve" spacing="none" id="latest" className="py-16 md:py-20">
      <Container wide>
        <h2 className="text-display-md">
          Our latest
          <br />
          updates.
        </h2>

        <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 md:mt-14 md:gap-x-8 xl:grid-cols-4">
          {updates.map((update, i) => (
            <Reveal as="li" key={update.slug} delay={Math.min(i, 3) * 0.07}>
              <Link href={`/updates/${update.slug}`} className="group block">
                {/* The leaning portrait frame of the team pages. The photograph is
                    the clickable object; everything below it is the caption. */}
                <LeaningPhoto
                  src={update.cover.src}
                  alt={update.cover.alt}
                  position={update.cover.position}
                  loading={i < 2 ? undefined : 'lazy'}
                  priority={i < 2}
                  sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 90vw"
                />

                <h3 className="news-title mt-5 text-[1.0625rem] font-medium leading-snug tracking-snug text-fg transition-colors duration-300 group-hover:text-accent md:text-lg">
                  {update.title}
                </h3>

                <p className="eyebrow mt-3 flex flex-wrap items-center gap-2 text-fg-faint">
                  <time dateTime={update.date}>{formatDate(update.date)}</time>
                  <span aria-hidden="true" className="opacity-50">
                    ·
                  </span>
                  <span className="text-accent">
                    {categoryLabel(update.category)}
                  </span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 text-accent opacity-0 transition-[opacity,transform] duration-300 group-hover:translate-x-0.5 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </p>
              </Link>
            </Reveal>
          ))}
        </ul>
      </Container>
    </Section>
  )
}
