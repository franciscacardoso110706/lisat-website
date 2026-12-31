import type { Metadata } from 'next'
import { Container, Section } from '@/components/ui/Section'
import { CtaBand } from '@/components/ui/CtaBand'
import { UpdatesCover } from '@/components/updates/UpdatesCover'
import { LatestUpdates } from '@/components/updates/LatestUpdates'
import { ArchiveLookbook } from '@/components/updates/ArchiveLookbook'
import { categoryLabel, updates } from '@/data/updates'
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
const archiveYears = archive.map((u) => u.date.slice(0, 4)).sort()
const archiveSpan =
  archiveYears[0] === archiveYears[archiveYears.length - 1]
    ? archiveYears[0]
    : `${archiveYears[0]} — ${archiveYears[archiveYears.length - 1]}`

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

      {/* The rest of the stories, as a lookbook of their photographs grouped
          by theme. Its title sits in the middle of the frame. */}
      <Section
        tone="paper"
        spacing="none"
        clip={false}
        id="archive"
        className="pb-12 pt-4 md:pb-16 md:pt-6"
      >
        <Container wide>
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 text-xs uppercase tracking-[0.2em] text-fg-muted">
            <p className="eyebrow">Archive</p>
            <p>
              {archiveSpan} <span aria-hidden="true">/</span> {archive.length} stories
            </p>
          </div>
          <ArchiveLookbook updates={archive} />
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
