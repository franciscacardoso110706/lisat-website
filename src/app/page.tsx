import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Container, Section } from '@/components/ui/Section'
import { SectionIndex } from '@/components/ui/Technical'
import {
  HomeHero,
  HomeHeroLayer,
  HomeHeroPhoto,
  HomeHeroTitle,
  HomeProgress,
  HomeReveal,
  HomeScrollCue,
  HomeTitle,
} from '@/components/home/HomeMotion'
import { MissionBand } from '@/components/home/MissionBand'
import { HomeStars } from '@/components/home/HomeStars'
import { SplitPanels } from '@/components/home/SplitPanels'
import { latestUpdates } from '@/data/updates'
import { getPartners } from '@/lib/partner-source'
import { mission } from '@/data/mission'
import { formatDate } from '@/lib/utils'

/** The partner strip reads from Sanity, as the Partners page does. */
export const revalidate = 60

/** The partner marks shown on the homepage, in order (ids from data/partners). */
const homeLogos = ['meo', 'oeiras-valley', 'nanosatlab', 'instituto-telecomunicacoes', 'xpand-it']

/** The two ways further into the site, each with a real photograph. */
const routes = [
  {
    href: '/mission/lisat-01',
    title: 'Mission',
    line: 'The satellite, the data, the bigger picture.',
    image: '/images/home/mission-card-montagem.webp',
    alt: 'Gloved hands assembling LISAT-01',
    // The hands and the satellite sit right of centre.
    position: '60% center',
  },
  {
    href: '/departments',
    title: 'About Us',
    line: 'The teams where the mission gets built.',
    image: '/images/updates/cdr-05.jpg',
    alt: 'Team members at their laptops during the Critical Design Review',
  },
]

/**
 * Homepage.
 *
 *   photographic hero
 *   → 01 the mission: LISAT-01 in 3D, turning (MissionBand)
 *   → 02 the ways further in, as windows: mission, departments
 *   → 03 the latest updates, as windows
 *   → 04 the partners, as a strip of their marks
 *
 * Every fact comes from src/data; every photograph is LISAT's own.
 */
export default async function HomePage() {
  const latest = latestUpdates(3)
  const partners = await getPartners()
  // The marks on the homepage, in this order. The Partners page lists them all.
  const strip = homeLogos
    .map((id) => partners.find((p) => p.id === id))
    .filter((p): p is (typeof partners)[number] => p !== undefined)

  return (
    <>
      <HomeProgress />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <HomeHero>
        <HomeStars />
        <HomeHeroPhoto>
          <Image
            src="/images/mission/hero-team.jpg"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-[60%_35%]"
          />
        </HomeHeroPhoto>
        <div className="hm-hero-veil" aria-hidden="true" />

        <HomeHeroLayer className="relative w-full">
          <Container wide className="relative">
            <p className="section-label hm-hero-late text-white/60">{mission.name}</p>
            <HomeHeroTitle first="Lisbon’s" second="New Satellite." />
            <p className="hm-hero-tags hm-hero-late">
              Built by students. For a safer <span className="text-[#2e61d3]">ocean</span>.
            </p>
            <p className="hm-hero-line hm-hero-late">
              A student-built mission to monitor maritime activity from space.
            </p>
            <Link href="/mission/lisat-01" className="hm-hero-cta hm-hero-late">
              Discover the mission
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </Container>
        </HomeHeroLayer>

        <HomeScrollCue />
      </HomeHero>

      {/* ── 01 The mission ───────────────────────────────────────────── */}
      {/* Rises over the hero with its top corners rounded, in front of it
          (.hm-sheet), and lines its words up with the sections below: their 1280px
          (max-w-content) less their gutter, plus the band's own side padding. */}
      <div className="hm-sheet relative -mt-8 rounded-t-[2rem] [--mb-max:calc(1280px_-_2_*_var(--gutter)_+_2_*_clamp(20px,4vw,64px))] md:-mt-12 min-[900px]:rounded-t-feature">
        <MissionBand />
      </div>

      {/* ── 02 Explore LISAT ─────────────────────────────────────────── */}
      <Section tone="paper" spacing="none" className="py-14 md:py-20">
        <Container wide>
          <HomeReveal>
            <SectionIndex label="Explore LISAT" className="hm-label hm-rise" />
            <HomeTitle
              className="ed-title hm-title-md mt-5"
              lines={[['Go ', { key: 'beyond' }], ['the homepage.']]}
            />
            <p className="hm-fade mt-6 max-w-md text-[1.0625rem] leading-relaxed text-[#2e61d3]">
              Discover the people, the technology and the work behind{' '}
              {mission.name}.
            </p>
          </HomeReveal>

          <SplitPanels
            height="tall"
            phone="stack"
            panels={routes.map((r) => ({
              href: r.href,
              title: r.title,
              line: r.line,
              image: (
                // Landscape photographs in tall panels: wider than what shows.
                <Image
                  src={r.image}
                  alt={r.alt}
                  fill
                  sizes="(min-width: 1024px) 65vw, 190vw"
                  style={'position' in r ? { objectPosition: r.position } : undefined}
                />
              ),
            }))}
          />
        </Container>
      </Section>

      {/* ── 03 Latest ────────────────────────────────────────────────── */}
      <Section tone="paper" spacing="none" className="py-14 md:py-20">
        <Container wide>
          <HomeReveal className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
            <div>
              <SectionIndex label="Latest" className="hm-label hm-rise" />
              <HomeTitle
                className="ed-title hm-title-md mt-5"
                lines={[['From LISAT,'], [{ key: 'lately.' }]]}
              />
            </div>
            <Link href="/updates" className="hm-link hm-link-still hm-fade">
              All updates
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </HomeReveal>

          <SplitPanels
            height="short"
            phone="carousel"
            panels={latest.map((u) => ({
              href: `/updates/${u.slug}`,
              title: u.title,
              date: { iso: u.date, text: formatDate(u.date) },
              image: (
                <Image
                  src={u.cover.src}
                  alt={u.cover.alt}
                  fill
                  sizes="(min-width: 1024px) 60vw, 190vw"
                  style={u.cover.position ? { objectPosition: u.cover.position } : undefined}
                />
              ),
            }))}
          />
        </Container>
      </Section>

      {/* ── 04 Partners ──────────────────────────────────────────────── */}
      <Section tone="paper" spacing="none" className="pb-16 pt-10 md:pb-20 md:pt-14">
        <Container wide>
          <div className="border-t border-rule pt-10 md:pt-14">
            <HomeReveal className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <SectionIndex label="Partners" className="hm-label hm-rise" />
                <HomeTitle
                  className="ed-title hm-title-sm mt-5"
                  lines={[['Backed by'], ['a ', { key: 'strong network.' }]]}
                />
                <p className="hm-fade mt-4 text-[0.9375rem] text-[#2e61d3]">
                  {partners.length} organisations supporting our mission.
                </p>
              </div>
              <Link href="/partners" className="hm-link hm-fade">
                Meet our partners
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </HomeReveal>

            <ul className="hm-logos">
              {strip.map((p) => (
                <li key={p.id} data-partner={p.id}>
                  <Image
                    src={p.logo}
                    alt={p.name}
                    width={240}
                    height={110}
                    className="hm-logo"
                  />
                </li>
              ))}
            </ul>
          </div>
        </Container>
      </Section>
    </>
  )
}
