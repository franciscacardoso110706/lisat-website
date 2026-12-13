import Image from 'next/image'

/**
 * A portrait photograph with a rounded frame and a rectangle of the same shape
 * behind it, in the pale blue of the About Us tiles. It fills a 3:4 box, so the
 * caller only decides how wide it is.
 *
 * By default the frame leans to the left; the photograph inside is skewed back,
 * so the picture itself stays upright while its edges lean. With `straight` the
 * frame is square on.
 */
export function LeaningPhoto({
  src,
  alt,
  position,
  sizes,
  priority,
  loading,
  straight = false,
}: {
  src: string
  alt: string
  position?: string
  sizes: string
  priority?: boolean
  loading?: 'lazy'
  straight?: boolean
}) {
  // One shape for both the photograph and the rectangle behind it, so the
  // corners are the same on each.
  const lean = 'absolute inset-y-0 inset-x-[8%] skew-x-[6.84deg] rounded-[20px]'
  const image = (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loading={loading}
      className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
      style={position ? { objectPosition: position } : undefined}
    />
  )

  if (straight) {
    return (
      <div className="relative aspect-[3/4]">
        <span
          aria-hidden="true"
          className="absolute bottom-3 left-3 right-0 top-0 rounded-[20px] bg-[#eaf1fb]"
        />
        <div className="absolute bottom-0 left-0 right-3 top-3 isolate overflow-hidden rounded-[20px] bg-[#eaf1fb]">
          {image}
        </div>
      </div>
    )
  }

  return (
    <div className="relative aspect-[3/4]">
      <span
        aria-hidden="true"
        className={`${lean} translate-x-3 -translate-y-3 bg-[#eaf1fb]`}
      />
      <div className={`${lean} isolate overflow-hidden bg-[#eaf1fb]`}>
        <div className="absolute inset-y-0 -inset-x-[10%] -skew-x-[6.84deg]">
          {image}
        </div>
      </div>
    </div>
  )
}
