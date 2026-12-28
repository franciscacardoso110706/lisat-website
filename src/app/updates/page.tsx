import type { Metadata } from 'next'
import { Container, Section } from '@/components/ui/Section'
import { CtaBand } from '@/components/ui/CtaBand'
import { UpdatesCover } from '@/components/updates/UpdatesCover'
import { LatestUpdates } from '@/components/updates/LatestUpdates'
import { UpdatesByCategory } from '@/components/updates/UpdatesByCategory'
import { activeCategories, categoryLabel, updates } from '@/data/updates'
import { socials } from '@/data/site'

export const metadata: Metadata = {
  title: 'Updates',
  description:
    'Mission milestones, team news, events and partnerships from LISAT, written by the team as LISAT-01 develops.',
  alternates: { canonical: '/updates' },
}

const instagram = socials.find((s) => s.label === 'Instagram')

const latest = updates.slice(0, 4)
const coverSource = updates.slice(0, 6)
/**
 * The faces of the cube on the cover: the six newest stories, taken
 * from the data, so editing the news changes the cube with it.
 */
const coverFaces = coverSource.map((u) => ({
  slug: u.slug,
  title: u.title,
  label: categoryLabel(u.category),
  src: u.cover.src,
  alt: u.cover.alt,
  position: u.cover.position,
}))
/**
 * The archive picks up where the spread above leaves off, so no post appears
 * twice on the page.
 */
const archive = updates.slice(4)

/**
 * The mission journal.
 *
 * A dark typographic cover, then a hard cut to off-white for the four newest
 * stories — that contrast is the point of the page, and it only lands because
 * everything after it stays light. The filterable archive below carries the
 * rest on the next rung down.
 */
export default function UpdatesPage() {
  return (
    // .upd sets the journal's labels and headlines in the header face.
    <div className="upd">
      <UpdatesCover faces={coverFaces} />

      <LatestUpdates updates={latest} />

      {/* The heading sits on the white page, above the pale blue panel. */}
      <Section tone="paper" spacing="none" id="archive" className="pb-12 pt-20 md:pb-16 md:pt-24">
        <Container wide>
          <p className="eyebrow text-fg-muted">Archive</p>
          <h2 className="mt-3 font-display text-[clamp(2rem,4.2vw,3.5rem)] font-extrabold uppercase leading-[1.05] tracking-[0.01em] text-fg">
            More from
            <br />
            <span className="text-[#2e61d3]">the mission.</span>
          </h2>
        </Container>
      </Section>

      <Section tone="cloud" spacing="none" clip={false} className="pb-4 pt-12 md:pb-6 md:pt-16">
        <Container wide className="relative">
          <UpdatesByCategory updates={archive} categories={activeCategories} />
        </Container>
      </Section>

      <CtaBand
        eyebrow="Follow along"
        title="Keep up with the mission."
        primary={
          instagram
            ? { label: 'Follow on Instagram', href: instagram.href, external: true }
            : { label: 'Get in touch', href: '/contact' }
        }
        secondary={{ label: 'About LISAT-01', href: '/mission/lisat-01' }}
        tone="void"
        lit
        tight
      />
    </div>
  )
}
