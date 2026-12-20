import { Hero } from '../components/home/Hero'
import { UpcomingEvent } from '../components/home/UpcomingEvent'
import { RecentEvents } from '../components/home/RecentEvents'
import { AboutSection } from '../components/home/AboutSection'
import { SocialSection } from '../components/home/SocialSection'

export function HomePage() {
  return (
    <>
      <Hero />
      <UpcomingEvent />
      <RecentEvents />
      <AboutSection />
      <SocialSection />
    </>
  )
}
