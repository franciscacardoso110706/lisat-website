import type { Metadata, Viewport } from 'next'
import { Montserrat } from 'next/font/google'
import { Navbar } from '@/components/layout/Navbar'
import { Footer } from '@/components/layout/Footer'
import { SiteChrome } from '@/components/layout/SiteChrome'
import { site } from '@/data/site'
import './globals.css'

/**
 * One typeface for the whole site: Montserrat, the LISAT identity face.
 * The `sans`, `mono` and `poster` families in the Tailwind config all point
 * at it, so no part of the site can drift to another face.
 */
const display = Montserrat({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  variable: '--font-display',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  /* The homepage tab reads "LISAT"; every other page shows its own title and
     nothing after it ("Team", not "Team · LISAT"). The tagline lives on in
     the share cards below. */
  title: {
    default: site.name,
    template: '%s',
  },
  description: site.description,
  applicationName: site.name,
  keywords: [
    'LISAT',
    'CubeSat',
    'nanosatellite',
    'AIS',
    'Instituto Superior Técnico',
    'Portugal',
    'space engineering',
    'student satellite',
    'CubeSat Portugal',
  ],
  authors: [{ name: site.name, url: site.url }],
  creator: site.name,
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: site.url,
    siteName: site.name,
    title: `${site.name} · ${site.tagline}`,
    description: site.description,
  },
  twitter: {
    card: 'summary_large_image',
    title: `${site.name} · ${site.tagline}`,
    description: site.description,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
  },
  alternates: { canonical: '/' },
}

export const viewport: Viewport = {
  /* Midnight, matching the dark opening of the homepage — the browser chrome
     should continue the hero rather than cut a light band above it. */
  themeColor: '#0C1728',
  /* The document surface is light, so form controls and scrollbars should be. */
  colorScheme: 'light',
}

/** Organisation schema, so search engines understand who LISAT is. */
const organisationJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: site.fullName,
  alternateName: site.name,
  url: site.url,
  description: site.description,
  foundingDate: String(site.founded),
  parentOrganization: { '@type': 'CollegeOrUniversity', name: site.institution },
  address: {
    '@type': 'PostalAddress',
    addressLocality: site.city,
    addressCountry: 'PT',
  },
}

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={display.variable}
    >
      <body className="min-h-screen bg-surface">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organisationJsonLd) }}
        />
        {/* The Studio at /studio is a full application of its own, so the
            site's header, footer and skip link step aside for it. */}
        <SiteChrome>
          <a href="#main" className="skip-link">
            Skip to content
          </a>
          <Navbar />
        </SiteChrome>
        <main id="main">{children}</main>
        <SiteChrome>
          <Footer />
        </SiteChrome>
      </body>
    </html>
  )
}
