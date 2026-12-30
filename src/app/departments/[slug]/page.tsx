import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowDown, ArrowLeft } from 'lucide-react'
import { Container, Section } from '@/components/ui/Section'
import { SectionIndex } from '@/components/ui/Technical'
import { Reveal } from '@/components/ui/Reveal'
import { RevealLines } from '@/components/ui/RevealLines'
import { ScrollSatellite } from '@/components/departments/ScrollSatellite'
import { NextDepartment } from '@/components/departments/NextDepartment'
import { Testimonials, type Testimonial } from '@/components/departments/Testimonials'
import { departments, getDepartment } from '@/data/departments'
import { membersOfDepartment } from '@/lib/team-source'
import { fetchDepartmentMedia } from '@/sanity/departments'
import { mission } from '@/data/mission'
import type { TeamMember } from '@/lib/types'

/**
 * People and the cover photograph come from Sanity, so published edits
 * appear within a minute without a redeploy.
 */
export const revalidate = 60


export function generateStaticParams() {
  return departments.map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const dept = getDepartment(slug)
  if (!dept) return {}

  return {
    title: dept.name,
    description: dept.summary,
    alternates: { canonical: `/departments/${dept.slug}` },
    openGraph: {
      title: `${dept.name} · ${mission.name}`,
      description: dept.summary,
      url: `/departments/${dept.slug}`,
    },
  }
}

type Cover = {
  src: string
  alt: string
  /** CSS object-position: the part of the photograph to keep in frame. */
  position?: string
}

/** The cover when the Studio has none: the team at work, no text on it. */
const defaultCover: Cover = {
  src: '/images/updates/cdr-03.jpg',
  alt: 'LISAT members at their laptops during the Critical Design Review',
}

/**
 * Each department's own cover, used when the Studio has none (a cover set
 * in the Studio still wins). ADCS keeps the default. `position` keeps the
 * people in frame on wide screens and on phones, where the cover is tall
 * and narrow.
 */
const departmentCovers: Partial<Record<string, Cover>> = {
  cdh: {
    src: '/images/departments/covers/cdh.jpg',
    alt: 'LISAT members at work on a laptop, in team sweatshirts',
    position: '50% 40%',
  },
  communications: {
    src: '/images/departments/covers/communications.jpg',
    alt: 'Two LISAT members at the consoles of the ground station',
    position: '57% 60%',
  },
  hardware: {
    src: '/images/departments/covers/hardware.jpg',
    alt: 'LISAT members in lab coats and hairnets testing hardware in the lab',
    position: '40% 28%',
  },
  'power-systems': {
    src: '/images/departments/covers/power-systems.jpg',
    alt: 'LISAT members in team shirts listening to a briefing',
    position: '58% 45%',
  },
  'structures-thermal': {
    src: '/images/departments/covers/structures-thermal.jpg',
    alt: 'A LISAT member in the audience at a space conference',
    position: '74% 50%',
  },
  'hr-logistics': {
    src: '/images/departments/covers/hr-logistics.jpg',
    alt: 'The LISAT team together on a station platform while travelling',
    position: '50% 58%',
  },
  'marketing-sponsors': {
    src: '/images/departments/covers/marketing-sponsors.jpg',
    alt: 'A LISAT member on stage in a panel of student space teams',
    position: '76% 70%',
  },
}

/**
 * Placeholder testimonials, the same on every department for now. Replace
 * the message and name with what each member wrote.
 */
const testimonials: Testimonial[] = [
  { message: 'mensagem', name: 'nome' },
  { message: 'mensagem', name: 'nome' },
  { message: 'mensagem', name: 'nome' },
]

/**
 * A department, as one page:
 *
 *   cover      a full-width photograph and the name, set large
 *   intro      its part of the mission, in a few short paragraphs
 *   team       everyone in it, photographs from the Studio
 *   voices     three testimonials in a locked box, opened with a key
 *   next       the next department
 */
export default async function DepartmentPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const dept = getDepartment(slug)
  if (!dept) notFound()

  const [members, media] = await Promise.all([
    membersOfDepartment(dept.slug),
    fetchDepartmentMedia(dept.slug, dept.name),
  ])
  const cover: Cover = media.hero ?? departmentCovers[dept.slug] ?? defaultCover

  const deptIndex = departments.findIndex((d) => d.slug === dept.slug)
  const next = departments[(deptIndex + 1) % departments.length]

  return (
    <div className="dp-v2">
      {/* ── Cover: full width, the name set large ────────────────────── */}
      <section className="dp-hero tone-void">
        <div className="dp-hero-photo" aria-hidden="true">
          <Image
            src={cover.src}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
            style={cover.position ? { objectPosition: cover.position } : undefined}
          />
        </div>
        <div className="dp-hero-veil" aria-hidden="true" />

        <Container wide className="relative">
          <Link href="/departments" className="dp-back enter-fade">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All departments
          </Link>

          <div className="dp-hero-text">
            <p className="dp-hero-id section-label enter-fade" style={{ animationDelay: '60ms' }}>
              {dept.abbr}
            </p>
            <h1 className="dp-title">
              <span className="block overflow-hidden pb-[0.1em] -mb-[0.1em]">
                <span className="enter-up block" style={{ animationDelay: '120ms' }}>
                  {dept.name}
                </span>
              </span>
            </h1>
            <p className="dp-tagline enter-fade" style={{ animationDelay: '320ms' }}>
              {dept.summary}
            </p>
            {members.length ? (
              <div className="dp-actions enter-fade" style={{ animationDelay: '440ms' }}>
                <a href="#team" className="dp-btn dp-btn--ghost">
                  Meet the team
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            ) : null}
          </div>
        </Container>
      </section>

      {/* Everything below the cover: one surface that curves up into the
          cover and carries the orbital lines, so they run on from section
          to section without a break. */}
      <div className="dp-orbits rounded-t-feature -mt-8 md:-mt-12">
      <ScrollSatellite />

      {/* ── Intro: the department's part of the mission ───────────────── */}
      <Section tone="paper" spacing="none" className="pb-16 pt-20 md:pb-24 md:pt-28">
        <Container wide>
          <div className="dp-intro">
            <Reveal>
              <SectionIndex label={dept.abbr} />
              <h2 className="ed-title dp-h2 dp-intro-title mt-5">
                Our part of <span className="ed-title-blue">the mission.</span>
              </h2>
            </Reveal>
            <Reveal className="dp-intro-copy" delay={0.08}>
              {dept.description.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </Reveal>
          </div>
        </Container>
      </Section>

      {/* ── Team ─────────────────────────────────────────────────────── */}
      {members.length ? (
        <Section
          tone="paper"
          spacing="none"
          id="team"
          className="scroll-mt-[var(--nav-height)] py-16 md:py-24"
        >
          <Container wide>
            <div className="dp-head">
              <div>
                <SectionIndex label="Team" />
                <RevealLines
                  as="h2"
                  className="ed-title dp-h2 mt-5"
                  lines={['The people', { text: `behind ${dept.abbr}.`, className: 'ed-title-blue' }]}
                />
              </div>
              <p className="dp-head-note">
                {members.length} {members.length === 1 ? 'person' : 'people'} building{' '}
                {dept.name}.
              </p>
            </div>

            <ul className="dp-people">
              {members.map((m, i) => (
                <Reveal as="li" key={m.id} delay={Math.min(i, 7) * 0.05}>
                  <Person member={m} />
                </Reveal>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {/* ── Testimonials: a locked box the reader opens with the key ──── */}
      {/* Not clipped, so the key can be dragged freely over the section. */}
      <Section tone="paper" spacing="none" clip={false} className="py-16 md:py-24">
        <Container wide>
          <Testimonials items={testimonials} />
        </Container>
      </Section>

      {/* ── The next department ─────────────────────────────────────── */}
      <Section tone="paper" spacing="none" className="pb-24 md:pb-32">
        <Container wide>
          <NextDepartment href={`/departments/${next.slug}`} name={next.name} />
        </Container>
      </Section>
      </div>
    </div>
  )
}

/**
 * One person: an upright rectangular photograph that darkens a little under
 * the pointer, with "Team member" (or "Department leader" for a lead) set in
 * its lower left corner. Only the name sits beneath it.
 */
function Person({ member }: { member: TeamMember }) {
  const badge = member.rank === 'lead' ? 'Department leader' : 'Team member'
  const initials = member.name
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')

  const card = (
    <>
      <span className="dp-person-photo">
        {member.photo ? (
          <Image
            src={member.photo}
            alt={member.photoAlt ?? member.name}
            fill
            sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw"
            className="dp-person-img"
          />
        ) : (
          <span className="dp-person-mono" aria-hidden="true">
            {initials}
          </span>
        )}
        <span className="dp-person-badge" aria-hidden="true">
          {badge}
        </span>
      </span>
      <span className="dp-person-name">{member.name}</span>
    </>
  )

  return member.linkedin ? (
    <a
      href={member.linkedin}
      target="_blank"
      rel="noreferrer noopener"
      className="dp-person"
      aria-label={`${member.name}, ${member.role}. LinkedIn (opens in a new tab)`}
    >
      {card}
    </a>
  ) : (
    <div className="dp-person">{card}</div>
  )
}
