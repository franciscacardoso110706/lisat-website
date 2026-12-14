import { createImageUrlBuilder } from '@sanity/image-url'
import type { Image as SanityImage } from 'sanity'
import { portraitFaces } from '@/data/portrait-faces'
import { dataset, projectId } from './env'

const builder = createImageUrlBuilder({ projectId, dataset })

/** How tall a face is in a portrait, and how much room sits above it. */
const FACE_HEIGHT = 0.28
const FACE_TOP = 0.22

/** The 4:5 window that puts this photograph's face where every other one is. */
function faceRect(source: SanityImage) {
  const ref = (source.asset as { _ref?: string } | undefined)?._ref
  const match = ref?.match(/^image-([0-9a-f]+)-(\d+)x(\d+)-/)
  const face = match && portraitFaces[match[1]]
  if (!match || !face) return null

  const [cx, top, size] = face
  const sourceWidth = Number(match[2])
  const sourceHeight = Number(match[3])
  // Never past the bottom of the photograph: the body has to meet the edge.
  const height = Math.min(size / FACE_HEIGHT, (1 - top) / (1 - FACE_TOP), 1)
  const h = Math.floor(height * sourceHeight)
  const w = Math.min(Math.floor((h * 4) / 5), sourceWidth)
  const clamp = (v: number, max: number) => Math.round(Math.min(Math.max(v, 0), max))

  return {
    left: clamp(cx * sourceWidth - w / 2, sourceWidth - w),
    top: clamp((top - FACE_TOP * height) * sourceHeight, sourceHeight - h),
    width: w,
    height: h,
  }
}

/**
 * Builds a URL for an uploaded image.
 *
 * Team cards are a 4:5 portrait and the current design crops them to the top
 * of the frame. Asking Sanity for that crop rather than letting the browser do
 * it means the file sent down the wire is the size it will be displayed at,
 * and that an editor who drags the hotspot in the Studio actually changes what
 * the website shows.
 *
 * `fit: 'crop'` with a hotspot never squashes a face: Sanity picks the window,
 * it does not stretch the picture.
 */
export function memberPhotoUrl(
  source: SanityImage,
  width: number,
): string | null {
  if (!source?.asset) return null

  const rect = faceRect(source)
  const image = builder.image(source)

  return (rect ? image.rect(rect.left, rect.top, rect.width, rect.height) : image)
    .width(width)
    .height(Math.round((width * 5) / 4))
    .fit('crop')
    // Falls back to the top of the frame when nobody has set a hotspot, which
    // matches `object-top` in the existing card.
    .crop('top')
    .auto('format')
    // Next re-encodes this file again, so compress lightly here.
    .quality(92)
    .url()
}

/**
 * A partner logo. Rasterised to PNG at a fixed width, so an SVG upload
 * arrives as something `next/image` will draw, and transparency survives.
 */
export function partnerLogoUrl(source: SanityImage): string | null {
  if (!source?.asset) return null
  return builder.image(source).width(640).format('png').url()
}

/** A landscape photograph, cropped around the editor's hotspot. */
export function landscapePhotoUrl(
  source: SanityImage,
  width: number,
): string | null {
  if (!source?.asset) return null
  return builder
    .image(source)
    .width(width)
    .height(Math.round((width * 2) / 3))
    .fit('crop')
    .auto('format')
    .quality(92)
    .url()
}
