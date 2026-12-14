import type { Metadata } from 'next'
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

/** The leaning shape, with 20px corners, shared by every portrait and its blue edge. */
const slant = 'absolute inset-y-0 inset-x-[8%] -skew-x-[6.84deg] rounded-[20px]'

/**
 * One team's people, the board's or a department's: a light blue page, with the names set straight on the page,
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

  const members = await membersOfDepartment(dept.slug)

  return (
    <section className="tone-paper min-h-screen bg-[#dfe7f8] pt-[var(--header-height)]">
      <div className="mx-auto flex max-w-content flex-col gap-8 pb-24 pt-6 gutter md:flex-row">
        <nav aria-label="Department teams" className="md:shrink-0">
          <ul className="flex gap-1 overflow-x-auto md:sticky md:top-[calc(var(--nav-height)+1.5rem)] md:flex-col">
            {teams.map((d) => (
              <li key={d.slug}>
                <Link
                  href={`/departments/${d.slug}/team`}
                  aria-current={d.slug === dept.slug ? 'page' : undefined}
                  title={d.name}
                  className={clsx(
                    // Rounded like the buttons on the rest of the site.
                    'block whitespace-nowrap px-5 py-2.5 font-display text-sm font-bold uppercase italic transition-colors rounded-control md:min-w-[7rem]',
                    d.slug === dept.slug
                      ? 'bg-white text-[#2e61d3] ring-2 ring-inset ring-[#2e61d3]'
                      : 'bg-gradient-to-r from-[#2e61d3] from-45% to-[#dfe7f8] text-white hover:from-[#12296b]',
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
            <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold uppercase italic leading-none text-fg">
              Our team
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base italic text-[#12296b]">
              {dept.name}: {dept.tagline.toLowerCase()}.
            </p>
          </header>

          {members.length ? (
            <ul className="mt-12 flex flex-wrap justify-center gap-x-3 gap-y-10">
              {members.map((m) => (
                <li
                  key={m.id}
                  // Each person grows a little under the pointer.
                  className="relative w-[calc(50%-0.375rem)] transition-transform duration-300 ease-out hover:z-10 hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100 md:w-[calc(25%-0.5625rem)]"
                >
                  <div className="relative aspect-[3/4]">
                    <span
                      aria-hidden="true"
                      className={clsx(
                        'translate-x-3 -translate-y-3 bg-[#eaf1fb]',
                        slant,
                      )}
                    />
                    <div className={clsx('isolate overflow-hidden bg-[#eaf1fb]', slant)}>
                      {/* Leans back, so the person stays upright. The frame
                          leans right at the top, where the face is, so the
                          photograph moves right with it to keep the face on
                          the frame's centre line. Wider than the frame so the
                          shift never opens a gap at a corner. */}
                      <div className="absolute inset-y-0 -inset-x-[16%] translate-x-[4%] skew-x-[6.84deg]">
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
                    </div>
                  </div>

                  <div className="mt-4 flex min-h-[4.25rem] items-center justify-between gap-2 py-2 pl-4 pr-3 italic text-fg">
                    <div className="min-w-0">
                      <h2 className="font-display text-sm font-bold uppercase leading-tight">
                        {m.name}
                      </h2>
                      <p className="mt-0.5 text-xs leading-tight">
                        {m.role}
                      </p>
                    </div>
                    {m.linkedin ? (
                      <a
                        href={m.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${m.name} on LinkedIn`}
                        className="shrink-0 p-1"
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
