import type { Metadata } from 'next'
import { MissionOpening } from '@/components/mission/MissionOpening'
import { MissionSpacecraft } from '@/components/mission/MissionSpacecraft'
import { MissionStory } from '@/components/mission/MissionStory'
import { MissionJourney } from '@/components/mission/MissionJourney'
import { MissionCompetition } from '@/components/mission/MissionCompetition'
import { mission } from '@/data/mission'

export const metadata: Metadata = {
  // Short in the tab; the headline stays on the share card below.
  title: mission.name,
  description: mission.summary,
  alternates: { canonical: '/mission/lisat-01' },
  openGraph: {
    title: `${mission.name} · ${mission.headline}`,
    description: mission.summary,
    url: '/mission/lisat-01',
  },
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'CreativeWork',
  name: mission.name,
  description: mission.summary,
  about: 'Maritime domain awareness using a 1U CubeSat with an AIS payload',
}

export default function MissionPage() {
  return (
    <>
      {/*
        Chapter 01, the opening: the Earth at night from orbit, full width
        and from the very top, behind the header (its tone-void class gives
        the header its white type, as over the Updates cover). It holds
        while it plays, so nothing above it may clip it (no overflow hidden).
        The page's one h1 is its title.
      */}
      <MissionOpening />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Chapter 02, the idea, straight after it on the same #FCFCFA. */}
      <MissionStory />

      {/* The spacecraft, then the road to flying it. */}
      <MissionSpacecraft />
      <MissionJourney />
      <MissionCompetition />
    </>
  )
}
