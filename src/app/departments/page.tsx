import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { DepartmentSquare } from '@/components/departments/DepartmentSquare'
import { departments, routeSlug, teams } from '@/data/departments'
import { getTeam } from '@/lib/team-source'
import { clsx } from '@/lib/utils'
import { mission } from '@/data/mission'
import { site } from '@/data/site'
import { Container, Section } from '@/components/ui/Section'

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'LISAT is organised into departments covering the payload, the platform, the ground segment and the running of the project. Meet the team behind each one.',
  alternates: { canonical: '/departments' },
}

/** Member counts come from Sanity, as on the Team page. */
export const revalidate = 60

/**
 * Departments and their teams, as a chequerboard: a large title down the left,
 * then the board and each department as two squares, a card and the way to
 * its people.
 * The two swap sides from one row to the next.
 */
export default async function DepartmentsPage() {
  const { members } = await getTeam()
  const counts: Record<string, number> = {}
  for (const m of members) {
    const slug = routeSlug(m.department)
    counts[slug] = (counts[slug] ?? 0) + 1
  }

  return (
    <>
      <section className="tone-paper pt-[var(--header-height)]">
        <div className="mx-auto grid max-w-content gap-8 pb-24 pt-8 gutter min-[930px]:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] md:pb-32">
          <div>
            <div className="flex flex-col gap-5 min-[930px]:sticky min-[930px]:top-[calc(var(--nav-height)+2rem)] min-[930px]:flex-row-reverse min-[930px]:justify-end">
              <h1 className="font-display text-5xl font-bold uppercase leading-[0.95] text-[#2e61d3] min-[930px]:text-[clamp(2.25rem,min(7vw,calc((100svh_-_var(--header-height)_-_3rem)/6.4)),6.5rem)] min-[930px]:whitespace-nowrap min-[930px]:[writing-mode:vertical-rl]">
                Our teams
              </h1>
              <p className="max-w-[14rem] text-base text-[#2e61d3] min-[930px]:self-end">
                {departments.length} departments building {mission.name}.
              </p>
            </div>
          </div>

          <ul id="departments" className="grid grid-cols-2 self-start">
            {teams.map((dept, i) => {
              const flippedRow = i % 2 === 1
              const count = counts[dept.slug] ?? 0
              return (
                <li key={dept.slug} className="col-span-2 grid sm:grid-cols-2">
                  <div className={clsx(flippedRow && 'sm:order-2')}>
                    <DepartmentSquare dept={dept} index={i - 1} count={count} />
                  </div>
                  <Link
                    href={`/departments/${dept.slug}/team`}
                    className="group flex min-h-[11rem] flex-col justify-between gap-6 sm:aspect-square bg-[#eaf1fb] p-4 text-[#2e61d3] transition-colors duration-300 hover:bg-[#2e61d3] hover:text-white md:p-6"
                  >
                    <span className="eyebrow">{dept.abbr}</span>
                    <span className="block">
                      <span className="block font-display text-[clamp(1.25rem,3vw,2.5rem)] font-bold leading-tight">
                        Meet our team
                      </span>
                      <span className="mt-2 hidden text-sm sm:block">
                        {dept.name}
                      </span>
                      <ArrowRight
                        className="mt-3 h-6 w-6 transition-transform duration-300 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {/* ── About, moved here from the former Team page ─────────────── */}
      <Section tone="cloud" join="soft" spacing="none" className="py-20 md:py-28">
        <Container>
          <div className="mx-auto max-w-3xl text-center">
            <p className="section-label text-accent">About {site.name}</p>
            <p className="tm-about mt-7">
              {site.name} is a student-led team at {site.institution}, building{' '}
              {mission.name}, a 1U CubeSat that collects maritime AIS signals
              from orbit. Engineers, designers and managers across{' '}
              {departments.length} departments, designing and building a real
              spacecraft while they study.
            </p>
          </div>
        </Container>
      </Section>
    </>
  )
}
