import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Linkedin } from 'lucide-react'
import { teams } from '@/data/departments'
import { initials } from '@/data/team'
import { membersOfDepartment } from '@/lib/team-source'
import { clsx } from '@/lib/utils'

/** People and photographs come from Sanity. */
export const revalidate = 60

export function generateStaticParams() {
  return teams.map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const dept = teams.find((t) => t.slug === slug)
  if (!dept) return {}
  return {
    title: `${dept.name} team`,
    description: `The people in ${dept.name} at LISAT.`,
    alternates: { canonical: `/departments/${dept.slug}/team` },
  }
}

/** The portrait's shape: upright, with 20px corners. */
const frame = 'absolute inset-0 rounded-[20px]'

/**
 * One team's people, the board's or a department's: a white page, with the names set straight on the page,
 * and a rail to move between departments.
 */
export default async function DepartmentTeamPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const dept = teams.find((t) => t.slug === slug)
  if (!dept) notFound()

  // Students only: advisors (the professors who guide the team) are not listed here.
  const members = (await membersOfDepartment(dept.slug)).filter((m) => m.rank !== 'advisor')

  return (
    <section className="tone-paper min-h-screen bg-white pt-[var(--header-height)]">
      <div className="mx-auto flex max-w-[90rem] flex-col gap-8 pb-24 pt-6 gutter md:flex-row md:gap-10">
        <nav aria-label="Department teams" className="md:shrink-0">
          {/* A slim light blue rail with a soft shadow, a round button for each
              team. The page's own team, and the one under the pointer, turns
              blue and slides half out of the rail to the right, ringed in the page colour
              so it sits in a notch cut out of the rail. */}
          <ul className="flex items-center gap-2 overflow-x-auto rounded-full bg-[#dfe7f8] p-2 shadow-[0_10px_30px_rgb(18_41_107/0.14)] md:sticky md:top-[calc(var(--nav-height)+1.5rem)] md:flex-col md:overflow-visible md:px-2 md:py-3">
            {teams.map((d) => (
              // The hover belongs to the place in the rail, which stays put, not to
              // the button that slides out of it, so the button never slides out
              // from under the pointer and back again.
              <li key={d.slug} className="group shrink-0">
                <Link
                  href={`/departments/${d.slug}/team`}
                  aria-current={d.slug === dept.slug ? 'page' : undefined}
                  title={d.name}
                  className={clsx(
                    'grid h-[3.25rem] w-[3.25rem] place-items-center rounded-full font-display text-[0.625rem] font-bold uppercase tracking-[0.02em] ring-white transition-[transform,background-color,color,box-shadow] duration-300 ease-out group-hover:bg-[#2e61d3] group-hover:text-white group-hover:ring-[6px] md:group-hover:translate-x-7 motion-reduce:transition-none',
                    d.slug === dept.slug
                      ? 'bg-[#2e61d3] text-white ring-[6px] md:translate-x-7'
                      : 'text-fg',
                  )}
                >
                  {d.abbr}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0 flex-1">
          <Link
            href="/departments"
            className="eyebrow inline-flex items-center gap-2 text-[#12296b] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All teams
          </Link>

          <header className="mt-6 text-center">
            <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold uppercase leading-none text-fg">
              Our <span className="text-[#2e61d3]">team</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base text-[#12296b] lg:max-w-none lg:whitespace-nowrap">
              {dept.name}: {dept.tagline.toLowerCase()}.
            </p>
          </header>

          {members.length ? (
            // Every portrait is the same size on every team: a fifth of the page
            // width on a computer. Up to five people share one row; a larger team
            // takes two rows, the longer one first (seven: four and three). The
            // block of photos is centred, and the rows inside it line up on the
            // left, so every photo sits in a column.
            <ul
              className="mx-auto mt-12 flex flex-wrap gap-x-6 lg:w-[calc(var(--cols)*(100%-6rem)/5+(var(--cols)-1)*1.5rem)]"
              style={{ '--cols': members.length > 5 ? Math.ceil(members.length / 2) : members.length } as CSSProperties}
            >
              {members.map((m) => (
                <li
                  key={m.id}
                  // Each portrait darkens a little under the pointer.
                  className="group relative mb-10 w-[calc(50%-0.75rem)] shrink-0 md:w-[calc((100%-3rem)/3)] lg:w-[calc((100%-(var(--cols)-1)*1.5rem)/var(--cols))]"
                >
                  <div className="relative aspect-[4/5]">
                    <div className={clsx('isolate overflow-hidden bg-[#eaf1fb]', frame)}>
                      <div className="absolute inset-0">
                        {m.photo ? (
                          <Image
                            src={m.photo}
                            alt={m.photoAlt ?? m.name}
                            fill
                            sizes="(min-width: 768px) 280px, 50vw"
                            className="object-cover object-top"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="grid h-full place-items-center font-display text-4xl font-bold text-white"
                          >
                            {initials(m.name)}
                          </span>
                        )}
                      </div>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[#050a14] opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-40 motion-reduce:transition-none"
                      />
                      {/* The role rises over the foot of the photograph under the
                          pointer. Touch screens have no pointer to hover, so
                          there it simply stays in place. */}
                      {m.role ? (
                        <p className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-[#0b1a3a]/85 to-transparent px-4 pb-4 pt-10 font-display text-[0.6875rem] uppercase tracking-[0.12em] text-white opacity-0 transition-[opacity,transform] duration-500 ease-out group-hover:translate-y-0 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
                          {m.role}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 flex min-h-[2.5rem] items-start justify-between gap-2 px-4 text-fg">
                    <div className="min-w-0">
                      <h2 className="font-display text-sm font-bold uppercase leading-tight">
                        {m.name}
                      </h2>
                    </div>
                    {m.linkedin ? (
                      <a
                        href={m.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${m.name} on LinkedIn`}
                        className="-m-1 shrink-0 p-1"
                      >
                        <Linkedin className="h-4 w-4" aria-hidden="true" />
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-12 text-center text-[#12296b]">
              No members published yet.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
