import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Container } from '@/components/ui/Section'
import { ArticleShare } from '@/components/updates/ArticleShare'
import { categoryLabel } from '@/data/updates'
import { site } from '@/data/site'
import { formatDate, readingTime } from '@/lib/utils'
import type { Update, UpdateImage } from '@/lib/types'

/**
 * The article, set as a page of a magazine: one typeface throughout, thin
 * rules, square photographs and a lot of white.
 *
 * Title and standfirst, then a wide photograph with the facts of the story,
 * then the story itself a passage at a time, each passage beside the
 * photographs that go with it, alternating sides. The pull quote stays where
 * the team put it in the text.
 *
 * Nothing is invented: the text and the photographs are the ones in the news
 * data, kept in their order.
 */

/**
 * Splits a title into a heavy lead and a light remainder, for the two-weight
 * headline, only where the title itself has two parts: a dash ("Bootcamp
 * CubeSat Portugal" / "LISAT Recap") or a colon, which is dropped ("LISAT on Tour" / "Recap").
 * Any other title stays whole, all in the heavy weight.
 */
function splitTitle(title: string): [string, string] {
  const dash = title.match(/^(.+?)\s+[-–—]\s+(.+)$/)
  if (dash) return [dash[1], dash[2]]
  const colon = title.match(/^(.+?):\s+(.+)$/)
  if (colon) return [colon[1], colon[2]]
  return [title, '']
}

/**
 * The pull quote, the same in every article: the words between quotation
 * marks, and on the line below, after a dash, who said it.
 */
function Quote({ text, by }: { text: string; by: string | null }) {
  return (
    <figure className="py-2 text-[0.9375rem] font-medium leading-[1.6] text-fg">
      <blockquote>“{text}”</blockquote>
      {by ? <figcaption>— {by}</figcaption> : null}
    </figure>
  )
}

/** A photograph, square-cornered, filling the box its parent gives it. */
function Photo({
  image,
  sizes,
  priority,
}: {
  image: UpdateImage
  sizes: string
  priority?: boolean
}) {
  return (
    <Image
      src={image.src}
      alt={image.alt}
      fill
      sizes={sizes}
      priority={priority}
      className="object-cover"
      style={image.position ? { objectPosition: image.position } : undefined}
    />
  )
}

type Block = { kind: 'text'; text: string } | { kind: 'quote'; text: string; by: string | null }

/**
 * Cuts the blocks into `parts` runs, in order, each about the same length to
 * read, so no photograph ends up beside one line while another has five.
 */
function splitEvenly(blocks: Block[], parts: number): Block[][] {
  const total = blocks.reduce((n, b) => n + b.text.length, 0)
  const out: Block[][] = [[]]
  let read = 0
  blocks.forEach((block, i) => {
    const left = blocks.length - i
    const open = parts - out.length
    const current = out[out.length - 1]
    // Start a new run once this one has its share, as long as every run
    // still to come will get at least one block.
    if (current.length && open > 0 && (read >= (total * out.length) / parts || left <= open)) {
      out.push([])
    }
    out[out.length - 1].push(block)
    read += block.text.length
  })
  return out
}

const small = 'text-[0.8125rem] leading-[1.6] text-fg-muted'

const rule = 'border-t border-fg/40'

export function ArticleBody({ update, url }: { update: Update; url: string }) {
  const minutes = update.readingMinutes ?? readingTime(update.body)
  const [lead, rest] = splitTitle(update.title)

  // The body in reading order: paragraphs, and the pull quote (with the line
  // that signs it) exactly where the team put it.
  const blocks: Block[] = []
  update.body.forEach((p, i) => {
    if (p.startsWith('—')) return
    if (p.startsWith('“')) {
      const next = update.body[i + 1]
      blocks.push({
        kind: 'quote',
        text: p.replace(/^“/, '').replace(/”$/, ''),
        by: next?.startsWith('—') ? next.replace(/^—\s*/, '') : null,
      })
    } else {
      blocks.push({ kind: 'text', text: p })
    }
  })

  // The text is shared out between the photographs, in order, so that each
  // photograph sits beside the part of the story it belongs to. A passage is
  // about a photograph's height of text (roughly 700 characters), so neither
  // side is left with a gap; a passage gets one or two photographs, and any
  // still left over close the article in a row of their own.
  const photos = update.gallery ?? []
  const chars = blocks.reduce((n, b) => n + b.text.length, 0)
  const count = photos.length
    ? Math.max(1, Math.min(photos.length, blocks.length, Math.max(2, Math.round(chars / 700))))
    : 1
  const passages = splitEvenly(blocks, count)
  const shares = passages.map((_, i) =>
    Math.min(
      2,
      Math.floor(photos.length / passages.length) + (i < photos.length % passages.length ? 1 : 0),
    ),
  )
  const starts = shares.map((_, i) => shares.slice(0, i).reduce((n, k) => n + k, 0))
  const spreads = passages.map((chunk, i) => ({
    chunk,
    photos: photos.slice(starts[i], starts[i] + shares[i]),
    length: chunk.reduce((n, b) => n + b.text.length, 0),
  }))
  const leftover = photos.slice(shares.reduce((n, k) => n + k, 0))

  const [day, month, year] = new Date(`${update.date}T12:00:00Z`)
    .toLocaleDateString('en-GB', { timeZone: 'UTC' })
    .split('/')


  return (
    <div className="tone-paper bg-paper pt-[var(--header-height)] font-display text-fg">
      <Container wide>
        {/* The thin bar at the top of the page. */}
        <div className="flex items-center justify-between pb-3 pt-4">
          <Link
            href="/updates"
            className="inline-flex items-center gap-2 text-xs font-medium hover:text-[#2e61d3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Updates
          </Link>
          <span className="text-xs text-fg-muted">{categoryLabel(update.category)}</span>
        </div>
        <div className={rule} />

        {/* Title, and the standfirst beside it. */}
        <div className="grid gap-8 pb-8 pt-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-16 lg:pb-10 lg:pt-8">
          <h1 className="text-[clamp(1.75rem,3.6vw,3.25rem)] uppercase leading-[1.1] tracking-[0.01em]">
            <span className="block font-extrabold">{lead}</span>
            {rest ? <span className="block font-light">{rest}</span> : null}
          </h1>
          {update.lead ? <p className={`${small} lg:max-w-sm lg:pt-2`}>{update.lead}</p> : null}
        </div>

        {/* A wide photograph, and the facts of the story under it. */}
        <div className="relative aspect-[16/9] w-full sm:aspect-[2.4/1] lg:aspect-[3/1]">
          <Photo image={update.cover} sizes="(min-width: 1280px) 1200px, 100vw" priority />
        </div>
        {/* Who wrote it, when, how long it takes, and the subject; the ways to
            pass it on, on the right. */}
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 pb-10 pt-5 lg:pb-12">
          <p className="ar-meta">
            <span>
              By <strong>{site.name} Team</strong>
            </span>
            <span aria-hidden="true" className="ar-sep" />
            <time dateTime={update.date}>{formatDate(update.date)}</time>
            <span aria-hidden="true" className="ar-sep" />
            <span>{minutes} min read</span>
            <span aria-hidden="true" className="ar-sep" />
            <span className="text-[#2e61d3]">{categoryLabel(update.category)}</span>
          </p>
          <ArticleShare url={url} title={update.title} />
        </div>

        {/* The story, a passage at a time, each beside its photographs. */}
        {spreads.map(({ chunk, photos: shown, length }, i) => {
          const photoFirst = i % 2 === 0
          if (!shown.length) {
            return (
              <div key={i} className="pb-12 lg:pb-16">
                <div className={rule} />
                {i === 0 ? (
                  <h2 className="mt-8 text-[clamp(1.5rem,2.6vw,2.25rem)] font-extrabold uppercase leading-none">
                    {categoryLabel(update.category)}
                  </h2>
                ) : null}
                {/* Two columns that read down, then across, like a newspaper. */}
                <div className="mt-8 gap-12 lg:columns-2">
                  {chunk.map((block, k) =>
                    block.kind === 'text' ? (
                      <p key={k} className={`mb-5 break-inside-avoid ${small}`}>
                        {block.text}
                      </p>
                    ) : (
                      <div key={k} className="mb-5 break-inside-avoid">
                        <Quote text={block.text} by={block.by} />
                      </div>
                    ),
                  )}
                </div>
              </div>
            )
          }
          return (
            <div
              key={i}
              className="grid items-center gap-10 pb-12 lg:grid-cols-2 lg:gap-12 lg:pb-16"
            >
              <div
                className={
                  photoFirst ? '' : 'lg:order-2'
                }
              >
                {shown.length === 1 ? (
                  // As wide as its column, so it lines up with the text and the
                  // rules; taller beside a long passage, shorter beside a short one.
                  <div
                    className={`relative w-full ${length > 900 ? 'h-[22rem] lg:h-[27.5rem]' : 'h-[16rem] lg:h-[19.5rem]'}`}
                  >
                    <Photo image={shown[0]} sizes="(min-width: 1024px) 45vw, 90vw" />
                  </div>
                ) : shown.length > 1 ? (
                  <div className="grid w-full grid-cols-2 gap-3">
                    {shown.map((img) => (
                      <div key={img.src} className="relative h-[14rem] lg:h-[17rem]">
                        <Photo image={img} sizes="(min-width: 1024px) 22vw, 45vw" />
                      </div>
                    ))}
                  </div>
                ) : null}

                <div
                  className={`flex w-full items-end justify-between gap-6 ${shown.length ? 'mt-4' : ''}`}
                >
                  {i === 0 ? (
                    <p className="shrink-0 whitespace-nowrap text-[clamp(1.25rem,2vw,1.75rem)] font-semibold leading-none tabular-nums">
                      {day}/{month}/{year}
                    </p>
                  ) : null}
                  <p className="ml-auto max-w-[10rem] text-right text-[0.6875rem] leading-snug text-fg-muted">
                    {shown[0]?.alt}
                  </p>
                </div>
              </div>

              <div className={photoFirst ? '' : 'lg:order-1'}>
                <div className={rule} />
                {i === 0 ? (
                  <h2 className="mt-8 text-[clamp(1.5rem,2.6vw,2.25rem)] font-extrabold uppercase leading-none">
                    {categoryLabel(update.category)}
                  </h2>
                ) : null}
                <div className="mt-8 max-w-md space-y-5">
                  {chunk.map((block, k) =>
                    block.kind === 'text' ? (
                      <p key={k} className={small}>
                        {block.text}
                      </p>
                    ) : (
                      <Quote key={k} text={block.text} by={block.by} />
                    ),
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {leftover.length > 0 ? (
          <div
            className={`grid gap-3 pb-12 lg:pb-16 ${leftover.length === 1 ? '' : leftover.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'}`}
          >
            {leftover.map((img) => (
              <div
                key={img.src}
                className={`relative ${leftover.length === 1 ? 'aspect-[16/9] lg:aspect-[3/1]' : 'aspect-[4/3]'}`}
              >
                <Photo image={img} sizes="(min-width: 1024px) 40vw, 90vw" />
              </div>
            ))}
          </div>
        ) : null}
      </Container>
    </div>
  )
}
