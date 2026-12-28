import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Container, Section } from '@/components/ui/Section'
import { NewsCard } from '@/components/updates/NewsCard'
import { ArticleBody } from '@/components/updates/ArticleBody'
import {
  getUpdate,
  relatedUpdates,
  updates,
} from '@/data/updates'
import { site } from '@/data/site'

export function generateStaticParams() {
  return updates.map((u) => ({ slug: u.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const update = getUpdate(slug)
  if (!update) return {}

  return {
    title: update.title,
    description: update.excerpt,
    alternates: { canonical: `/updates/${update.slug}` },
    openGraph: {
      type: 'article',
      title: update.title,
      description: update.excerpt,
      url: `/updates/${update.slug}`,
      publishedTime: update.date,
      images: [{ url: update.cover.src, alt: update.cover.alt }],
    },
  }
}

export default async function UpdatePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const update = getUpdate(slug)
  if (!update) notFound()

  const related = relatedUpdates(update.slug)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: update.title,
    description: update.excerpt,
    datePublished: update.date,
    image: [new URL(update.cover.src, site.url).toString()],
    author: { '@type': 'Organization', name: site.fullName },
    publisher: { '@type': 'Organization', name: site.fullName },
  }

  const url = new URL(`/updates/${update.slug}`, site.url).toString()

  return (
    <div className="upd">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <article className="ar">
        <ArticleBody update={update} url={url} />
      </article>

      {/* Related */}
      {related.length > 0 ? (
        <Section tone="cloud" join="soft" spacing="default">
          <Container wide>
            <h2 className="ar-related-title">Related articles</h2>
            <ul className="mt-9 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.slug} className="[container-type:inline-size]">
                  <NewsCard update={item} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" />
                </li>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}
    </div>
  )
}
