import { Hero } from '../components/home/Hero'
import { UpcomingEvent } from '../components/home/UpcomingEvent'
import { StatsTicker } from '../components/home/StatsTicker'
import { RecentEvents } from '../components/home/RecentEvents'
import { AboutSection } from '../components/home/AboutSection'
import { ResourcesSection } from '../components/home/ResourcesSection'
import { SocialSection } from '../components/home/SocialSection'
import { ErrorState } from '../components/ui/States'
import { useHome } from '../lib/queries'

/**
 * Homepage — section order is fixed by the spec:
 * Hero → Upcoming event → Stats → Recent events → Intro → What we do → Vision & mission → Resources → Social → Footer.
 */
export function HomePage() {
  const home = useHome()
  const d = home.data
  const whatsapp = d?.social.find((s) => s.platform === 'whatsapp')?.url
  return (
    <>
      <Hero announcement={d?.announcements[0]} />
      {home.isError ? (
        <ErrorState error={home.error} onRetry={() => home.refetch()} />
      ) : (
        <>
          <UpcomingEvent event={d?.upcoming} loading={home.isLoading} joinUrl={whatsapp} />
          <StatsTicker stats={d?.stats ?? []} />
          <RecentEvents events={d?.recent ?? []} loading={home.isLoading} />
        </>
      )}
      <AboutSection />
      <ResourcesSection resources={d?.resources ?? []} />
      <SocialSection links={d?.social ?? []} />
    </>
  )
}
