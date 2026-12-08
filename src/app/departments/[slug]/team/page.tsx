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

/** The leaning shape shared by every portrait and its blue edge. */
const slant = '[clip-path:polygon(16%_0,100%_0,84%_100%,0_100%)]'

/**
 * One team's people, the board's or a department's: a dark page, leaning portraits with a blue edge,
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
    <section className="tone-void min-h-screen pt-[var(--header-height)]">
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
                    'block whitespace-nowrap px-5 py-2.5 font-display text-sm font-bold uppercase italic text-white transition-colors rounded-control md:min-w-[7rem]',
                    d.slug === dept.slug
                      ? 'bg-[#2e61d3]'
                      : 'bg-gradient-to-r from-[#2e61d3]/60 to-[#2e61d3]/10 hover:from-[#2e61d3]',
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
            className="eyebrow inline-flex items-center gap-2 text-white/70 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All teams
          </Link>

          <header className="mt-6 text-center">
            <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] font-bold uppercase italic leading-none text-[#2e61d3]">
              Our team
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-base italic text-white/80">
              {dept.name}: {dept.tagline.toLowerCase()}.
            </p>
          </header>

          {members.length ? (
            <ul className="mt-12 flex flex-wrap justify-center gap-x-3 gap-y-10">
              {members.map((m) => (
                <li
                  key={m.id}
                  className="w-[calc(50%-0.375rem)] md:w-[calc(25%-0.5625rem)]"
                >
                  <div className="relative aspect-[3/4]">
                    <span
                      aria-hidden="true"
                      className={clsx(
                        'absolute inset-0 -translate-x-2 -translate-y-2 bg-[#2e61d3]',
                        slant,
                      )}
                    />
                    <div className={clsx('absolute inset-0 bg-surface-raised', slant)}>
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
                          className="grid h-full place-items-center font-display text-4xl font-bold text-white/40"
                        >
                          {initials(m.name)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex min-h-[4.25rem] items-center justify-between gap-2 bg-gradient-to-r from-[#2e61d3] to-[#2e61d3]/10 rounded-2xl py-2 pl-4 pr-3 italic text-white">
                    <div className="min-w-0">
                      <h2 className="font-display text-sm font-bold uppercase leading-tight">
                        {m.name}
                      </h2>
                      <p className="mt-0.5 text-xs leading-tight text-white/85">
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
            <p className="mt-12 text-center text-white/70">
              No members published yet.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
