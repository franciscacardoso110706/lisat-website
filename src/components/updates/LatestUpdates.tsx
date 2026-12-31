import { ArrowRight } from 'lucide-react'
import { Container, Section } from '@/components/ui/Section'
import { Reveal } from '@/components/ui/Reveal'
import { NewsCard } from '@/components/updates/NewsCard'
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
    <Section tone="paper" join="curve" spacing="none" id="latest" className="pb-8 pt-16 md:pb-10 md:pt-20">
      <Container wide>
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="eyebrow text-fg-muted">Latest</p>
            <h2 className="mt-3 font-display text-[clamp(2rem,4.2vw,3.5rem)] font-extrabold uppercase leading-[1.05] tracking-[0.01em] text-fg">
              From LISAT,
              <br />
              <span className="text-[#2e61d3]">lately.</span>
            </h2>
          </div>
          <a
            href="#archive"
            className="mb-2 inline-flex items-center gap-2 text-sm font-medium text-[#12296b] transition-colors hover:text-[#2e61d3]"
          >
            All updates
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>

        <ul className="mt-10 grid gap-x-6 gap-y-12 sm:grid-cols-2 md:mt-14 md:gap-x-8 xl:grid-cols-4">
          {updates.map((update, i) => (
            <Reveal as="li" key={update.slug} delay={Math.min(i, 3) * 0.07}>
              {/* The container lets the card measure its height from its own width. */}
              <div className="[container-type:inline-size]">
                <NewsCard
                  update={update}
                  loading={i < 2 ? undefined : 'lazy'}
                  priority={i < 2}
                  sizes="(min-width: 1280px) 22vw, (min-width: 640px) 45vw, 90vw"
                />
              </div>
            </Reveal>
          ))}
        </ul>
      </Container>
    </Section>
  )
}
