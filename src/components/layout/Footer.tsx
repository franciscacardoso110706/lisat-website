import Image from 'next/image'
import Link from 'next/link'
import { footerCtas, footerNav, site, socials } from '@/data/site'
import { FooterLink } from './FooterLink'

/**
 * The close of every page, as drawn in Figma: the large mark, three short
 * columns and two blue buttons, then the copyright line with the team
 * login. Small screens add the social accounts.
 *
 * The social accounts are icons only. Their names are for screen readers.
 */

const socialIcons: Record<string, string> = {
  Instagram: '/images/layout/instagram.svg',
  LinkedIn: '/images/layout/linkedin.svg',
}

export function Footer() {
  const year = new Date().getFullYear()

  return (
    <footer className="ft tone-void font-display">
      <div className="mx-auto max-w-[108rem] px-7 sm:px-10 md:px-[6.25%]">
        <div className="mx-auto grid max-w-md gap-12 md:max-w-none md:grid-cols-[minmax(0,44fr)_minmax(0,84fr)] md:items-end md:gap-[8%]">
          {/* Identity. The tagline belongs to the small-screen design only. */}
          <Link href="/" className="block px-3 md:px-0">
            <Image
              src="/images/layout/lisat-logo.svg"
              alt={site.name}
              width={440}
              height={324}
              unoptimized
              className="h-auto w-[12.75rem] md:w-[70%] md:max-w-[18rem]"
            />
            <span className="mt-5 block text-sm text-white md:hidden">
              {site.tagline}
            </span>
          </Link>

          <div>
            <div className="grid grid-cols-3 gap-x-4 px-3 md:px-0">
              {footerNav.map((group) => (
                <nav key={group.title} aria-label={group.title}>
                  <h2 className="ft-title">{group.title}</h2>
                  <ul className="mt-3 space-y-3 md:mt-5">
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <FooterLink href={item.href} className="ft-link">
                          {item.label}
                        </FooterLink>
                      </li>
                    ))}
                  </ul>
                </nav>
              ))}
            </div>

            <ul className="mt-12 grid grid-cols-2 gap-5 md:gap-[11%]">
              {footerCtas.map((cta, i) => (
                <li key={cta.href}>
                  {/* "LISAT" is the one bold word in the second button. */}
                  <Link
                    href={cta.href}
                    className={i === 0 ? 'ft-button font-bold' : 'ft-button'}
                  >
                    <span>
                      {cta.label.replace(` ${site.name}`, '')}
                      {cta.label.endsWith(site.name) ? (
                        <strong> {site.name}</strong>
                      ) : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* The social icons are for small screens only; the copyright line and
            the team's way in are on every screen. */}
        <div className="mt-11 flex flex-col items-center gap-9">
          <ul className="flex items-center gap-[3.3125rem] md:hidden">
            {socials.map((s) => {
              const icon = socialIcons[s.label]
              if (!icon) return null
              return (
                <li key={s.href}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="ft-social"
                    aria-label={`${site.name} on ${s.label} (opens in a new tab)`}
                  >
                    <Image src={icon} alt="" width={40} height={40} unoptimized />
                  </a>
                </li>
              )
            })}
          </ul>

          <p className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-center text-xs text-white/60">
            <span>
              © {year} {site.name}. All rights reserved.
            </span>
            {/*
              The way in for the team, kept deliberately quiet: this is a
              public site and a prominent "Log in" would read as something a
              visitor is meant to do. It is not hidden for security; Sanity
              asks who you are and shows nothing to an account outside the
              project.
            */}
            <Link href="/studio" className="transition-colors hover:text-white">
              Team Login
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
